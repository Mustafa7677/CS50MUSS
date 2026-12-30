/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Robotics & Autonomous Systems академиясының 8 симуляторы (tools/academy/robotics.py). Қозғалтқыш - assets/js/career.js
   (window.AO17SkillTools, window.AO17SkillPack). Барлық есеп браузерде және robotics_content.py-дағы Python есебімен бірдей:
   сенсор сүзгісі, PID, кері кинематика, BFS / A* / ашкөз іздеу. Деректер ойдан алынған, бетке #mk-data ішінде келеді.
   Дерек тек осы құрылғыда (localStorage «ao17:robotics»): sensor, pid, arm, plan.
   2-модуль (robotics_m2.py, ортақ көмекші assets/js/fsim.js): odo, kalman; 3-модуль (robotics_m3.py): conv, detect. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  // Экрандағы сан: ондық үтір, мыңдықтың арасында бос орын, нақты минус (1933.7 -> «1 933,7», -0.8 -> «−0,8»)
  const dec = (x, d) => {
    const v = Number(x), t = Math.abs(v).toFixed(d), [a, b] = t.split(".");
    return (v < 0 && Number(t) !== 0 ? "−" : "") + a.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (b ? "," + b : "");
  };
  const un = (x, d, u) => dec(x, d) + "\u00a0" + u;   // сан мен бірлігі екі жолға бөлінбейді
  // Сурет тақырып (жарық, түнгі) не экран ені ауысқанда қайта сызылады: түсі мен қарпі соған қарай
  const live = (redraw) => {
    new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("resize", redraw);
  };
  const CV = (w, hh, label) => `<canvas class="fs-cv" style="touch-action:auto" width="${w}" height="${hh}" role="img" aria-label="${label}"></canvas>`;
  function canvas(cv) {
    const r = window.devicePixelRatio || 1, W = cv.width, H = cv.height;
    if (!cv.dataset.dpr) { cv.width = W * r; cv.height = H * r; cv.dataset.dpr = r; cv.dataset.w = W; cv.dataset.h = H; }
    const g = cv.getContext("2d");
    g.setTransform(+cv.dataset.dpr, 0, 0, +cv.dataset.dpr, 0, 0);
    const cs = getComputedStyle(cv), px = Math.round(Math.max(12, Math.min(19, 11 * +cv.dataset.w / (cv.clientWidth || +cv.dataset.w))));   // телефонда да оқылатын әріп
    return { g, px, W: +cv.dataset.w, H: +cv.dataset.h, ink: cs.color || "#222", acc: cs.getPropertyValue("--a2").trim() || "#c2410c", soft: cs.getPropertyValue("--a").trim() || "#fdba74" };
  }
  const frame = (g, P, W, H, ink, px) => { g.clearRect(0, 0, W, H); g.lineWidth = 1; g.strokeStyle = ink; g.globalAlpha = 0.35; g.strokeRect(P, P, W - 2 * P, H - 2 * P); g.globalAlpha = 1; g.fillStyle = ink; g.font = px + "px Inter, sans-serif"; };
  // Осьтің сандары: ys - [[мән, y]], xs - [[мән, x]]
  const axes = (g, P, W, H, ys, xs) => {
    g.textAlign = "right"; ys.forEach(([t, y]) => { g.globalAlpha = 0.15; g.beginPath(); g.moveTo(P, y); g.lineTo(W - P, y); g.stroke(); g.globalAlpha = 1; g.fillText(t, P - 5, y + 4); });
    g.textAlign = "center"; xs.forEach(([t, x]) => g.fillText(t, x, H - P + 18)); g.textAlign = "left";
  };

  // ================================================================ 1. Сенсор сүзгісі
  T.sensor = (root, h) => {
    const D = h.DATA, M = D.meas || [], TR = D.true || [], F = D.filters || [], goal = D.goal || [5, 10];
    let st = h.get("sensor", null);
    if (!st || typeof st !== "object") st = { k: "none", p: 0, ok: false };
    root.innerHTML = `<div class="fs-lab"><div>${CV(520, 320, "Сенсор өлшемдері, шын қашықтық және сүзгі нәтижесі")}
      <p class="mk-note">Нүктелер - өлшем, жіңішке сызық - шын қашықтық, қалың сызық - сүзгінің нәтижесі. Сұр аймақтағы алғашқы ${D.warm} өлшем есепке кірмейді.</p></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: ${D.warm}-өлшемнен кейін RMSE ≤\u00a0${un(goal[0], 0, "см")} және ең үлкен қате ≤\u00a0${un(goal[1], 0, "см")}</p>
        <label><span>Сүзгі</span><select name="k">${F.map((f) => `<option value="${f.k}">${h.esc(f.t)}</option>`).join("")}</select></label>
        <label><span>Параметр</span><select name="p"></select></label>
        <p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-msg aria-live="polite"></p></div></div>`;
    const cv = root.querySelector("canvas"), sk = root.querySelector("[name=k]"), sp = root.querySelector("[name=p]");
    const coarse = new Set(), avgs = new Set();
    const tried = h.tries(root, "sensor", [
      ["Жылжымалы орташаның төрт терезесін де байқап шық, сосын RMSE-сі ең азын қайта таңда.", (x) => { if (x.k === "avg") avgs.add(x.p); return x.k === "avg" && avgs.size === x.n && x.rmse <= x.best + 1e-9; }, "N = 3-те де, N = 9-да да қате үлкенірек: орташаның терезесін тек өсіре беру де, тек қысқарта беру де көмектеспейді."],
      ["Медиананы таңда да, терезесін ғана өзгертіп, ең үлкен қатені 10 см-ден асыр.", (x) => x.k === "med" && x.mx > 10, "Секірістің өзі нәтижеге кірген жоқ. Ұзын терезеде медиана ескі өлшемді береді, ал робот сол кезде алға кетіп қалды: қатенің көбі - кешігу."],
      ["Сүзгі қосулы болса да RMSE 15 см-ден асатын екі түрлі сүзгіні тап.", (x) => { if (x.k !== "none" && x.rmse > 15) coarse.add(x.k); return coarse.size > 1; }, "Бірі тым баяу, екіншісі сенсорға тым сенгіш: қателерінің шамасы ұқсас, ал себебі қарама-қарсы."],
    ]);
    const rate = (f) => { const e = f.slice(D.warm).map((v, i) => v - TR[i + D.warm]); return Math.sqrt(e.reduce((a, x) => a + x * x, 0) / e.length); };
    const filt = (k, p) => {
      const out = [];
      M.forEach((m, t) => {
        if (k === "none") out.push(m);
        else if (k === "avg" || k === "med") {
          const w = M.slice(Math.max(0, t - p + 1), t + 1);
          if (k === "avg") out.push(w.reduce((a, b) => a + b, 0) / w.length);
          else { const s = w.slice().sort((a, b) => a - b), n = s.length; out.push(n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2); }
        } else out.push(t === 0 ? m : p * m + (1 - p) * out[t - 1]);
      });
      return out;
    };
    const fillP = () => {
      const f = F.find((x) => x.k === sk.value) || F[0];
      sp.innerHTML = f.p.map((v) => `<option value="${v}">${f.k === "exp" ? "α = " + dec(v, 1) : f.k === "none" ? "жоқ" : "N = " + v}</option>`).join("");
      sp.disabled = f.k === "none";
    };
    const run = (save) => {
      const k = sk.value, p = Number(sp.value), f = filt(k, p);
      const err = f.slice(D.warm).map((v, i) => v - TR[i + D.warm]);
      const rmse = rate(f), mx = Math.max(...err.map(Math.abs)), at = D.warm + 1 + err.findIndex((e) => Math.abs(e) === mx), mean = err.reduce((a, e) => a + e, 0) / err.length;
      const ok = rmse <= goal[0] && mx <= goal[1];
      const { g, W, H, ink, acc, px } = canvas(cv), P = 44, lo = 50, hi = 250;
      const sx = (t) => P + t / (M.length - 1) * (W - 2 * P), sy = (y) => H - P - (y - lo) / (hi - lo) * (H - 2 * P);
      frame(g, P, W, H, ink, px); g.fillText("см", 6, P - 12); g.fillText("өлшем №", P, H - 5);
      axes(g, P, W, H, [50, 100, 150, 200, 250].map((y) => [String(y), sy(y)]), [1, 10, 20, 30, 40].filter((t) => t <= M.length).map((t) => [String(t), sx(t - 1)]));
      g.globalAlpha = 0.12; g.fillRect(P, P, sx(D.warm - 0.5) - P, H - 2 * P); g.globalAlpha = 1;
      g.lineWidth = 1; g.beginPath(); TR.forEach((y, t) => (t ? g.lineTo(sx(t), sy(y)) : g.moveTo(sx(t), sy(y)))); g.stroke();
      M.forEach((y, t) => { g.beginPath(); g.arc(sx(t), sy(y), 3, 0, 7); g.fill(); });
      g.strokeStyle = acc; g.lineWidth = 3; g.beginPath(); f.forEach((y, t) => (t ? g.lineTo(sx(t), sy(y)) : g.moveTo(sx(t), sy(y)))); g.stroke();
      root.querySelector("[data-st]").innerHTML = `RMSE <span class="${rmse <= goal[0] ? "fs-ok" : "fs-no"}">${un(rmse, 2, "см")}</span> · ең үлкен қате <span class="${mx <= goal[1] ? "fs-ok" : "fs-no"}">${un(mx, 1, "см")}</span>`;
      const late = mean > 5 ? ` Оған кешігу қосылады: қабырға орта есеппен ${un(mean, 1, "см")} алысырақ көрінеді.` : "";
      const why = { none: "бұл - сенсордың секірісі. Сүзгі қосылмаған, сондықтан ол нәтижеге сол күйі өтті.", avg: `бір секіріс қатарынан ${p} нәтижеге жайылып кетеді.` + late, exp: `жаңа өлшемнің салмағы ${dec(p * 100, 0)}%, секірістің сондай бөлігі нәтижеге бірден өтті.` + late,
        med: `секіріс еленбеді, бірақ сүзгі кешігеді: қабырғаны орта есеппен ${un(mean, 1, "см")} алысырақ көрсетеді.` };
      root.querySelector("[data-msg]").textContent = ok ? "Мақсатқа жеттің: бұл сүзгі осы сенсордың секірісін елемейді." : `Әлі емес. Ең үлкен қате ${at}-өлшемде: ${why[k] || "графиктен қара."}`;
      if (save) h.put("sensor", { k, p, ok: !!st.ok || ok });
      st = h.get("sensor", null) || st;
      const N = (F.find((x) => x.k === "avg") || {}).p || [];
      tried({ k, p, rmse, mx, n: N.length, best: Math.min(...N.map((n) => rate(filt("avg", n)))) });
    };
    sk.value = F.some((f) => f.k === st.k) ? st.k : F[0].k; fillP();
    if ([...sp.options].some((o) => Number(o.value) === st.p)) sp.value = String(st.p);
    sk.addEventListener("change", () => { fillP(); run(true); });
    sp.addEventListener("change", () => run(true));
    run(false); live(() => run(false));
  };

  // ================================================================ 2. PID
  T.pid = (root, h) => {
    const D = h.DATA, P = D.p || {}, goal = D.goal || [0.1, 4, 0.02];
    let st = h.get("pid", null);
    if (!st || typeof st.runs !== "object" || !st.runs) st = { runs: {}, ok: false };
    st.k = ["kp", "ki", "kd"].map((n, i) => (Array.isArray(st.k) && (D[n] || []).includes(st.k[i]) ? st.k[i] : [20, 0, 0][i]));   // соңғы іске қосылған жиынтық: бет жаңарғанда орнында тұрады
    const sel = (n, arr, lab) => `<label><span><b>${lab}</b></span><select name="${n}">${arr.map((v) => `<option value="${v}">${v}</option>`).join("")}</select></label>`;
    root.innerHTML = `<div class="fs-lab"><div>${CV(520, 320, "Арбаның орны уақыт бойынша")}
      <p class="mk-note">Қалың сызық - арбаның орны. Үзік сызықтар - мақсат (${un(P.target, 0, "м")}) пен орнығуға берілген уақыт (${un(goal[1], 0, "с")}).</p></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: асып кету ≤\u00a0${dec(goal[0] * 100, 0)}%, орнығу ≤\u00a0${un(goal[1], 0, "с")}, соңғы қате ≤\u00a0${un(goal[2] * 100, 0, "см")}</p>
        ${sel("kp", D.kp || [], "K<sub>p</sub>")}${sel("ki", D.ki || [], "K<sub>i</sub>")}${sel("kd", D.kd || [], "K<sub>d</sub>")}
        <p class="mk-cta"><button type="button" class="btn gold" data-run>Іске қосу</button></p>
        <p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-msg aria-live="polite"></p>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Сенің тәжірибелерің"><table class="mk-tab fs-tab"><caption>Сенің тәжірибелерің</caption><thead><tr><th scope="col">K<sub>p</sub> / K<sub>i</sub> / K<sub>d</sub></th><th scope="col" style="white-space:normal">Асып кету</th><th scope="col">Орнығу</th><th scope="col" style="white-space:normal">Соңғы қате</th></tr></thead><tbody data-runs></tbody></table></div></div></div>`;
    const cv = root.querySelector("canvas");
    const tried = h.tries(root, "pid", [
      ["Арба орнынан мүлде қозғалмайтын Kp, Ki, Kd жиынтығын тап.", (x) => x.top < 0.01, "Kp · e = 2 · 1 = 2 Н: бұл еңістің кедергісіне дәл тең. Мотор итеріп тұр, ал арба қозғалмайды."],
      ["Ki = 0 болсын. Соңғы қатені 6 см-ден, асып кетуді 25%-дан төмен түсір.", (x) => x.ki === 0 && x.s.fin < 0.06 && x.s.over < 0.25, "Kp екі есе өскенде соңғы қате екі есе кішірейді, бірақ нөлге жеткен жоқ: Kp шексіз өсе алмайды."],
      ["Kd ең үлкен мәнінде тұрса да, арба мақсаттан 60%-дан артық асып кететін жағдай тап.", (x) => x.kd === Math.max(...D.kd) && x.s.over > 0.6, "P әлсіз, I күшті болса, жиналған күш кеш қайтады: үлкен Kd де оны тежеп үлгермейді."],
    ]);
    const sim = (kp, ki, kd) => {
      let x = 0, v = 0, integ = 0, prev = P.target;
      const xs = [];
      for (let k = 0; k < P.n; k++) {
        const e = P.target - x;
        integ += e * P.dt;
        const d = k ? (e - prev) / P.dt : 0;
        prev = e;
        const u = Math.max(-P.umax, Math.min(P.umax, kp * e + ki * integ + kd * d));
        v += (u - P.c * v - P.fd) / P.m * P.dt;
        x += v * P.dt;
        xs.push(x);
      }
      return xs;
    };
    const score = (xs) => {
      const t = P.target, over = Math.max(0, Math.max(...xs) - t) / t;
      let settle = null;
      for (let k = 0; k < xs.length && settle === null; k++) if (xs.slice(k).every((x) => Math.abs(t - x) <= goal[2])) settle = (k + 1) * P.dt;
      return { over, settle, fin: Math.abs(t - xs[xs.length - 1]) };
    };
    const okOf = (s) => s.over <= goal[0] && s.settle !== null && s.settle <= goal[1] + 1e-9 && s.fin <= goal[2];
    const draw = (xs) => {
      // шкала ең биік шыңға қарай созылады: график төбесінен кесілмейді
      const { g, W, H, ink, acc, soft, px } = canvas(cv), Pd = 44, tmax = P.n * P.dt, top = Math.max(...xs), low = Math.min(...xs), st1 = [0.5, 1, 2, 5, 10].find((q) => (Math.max(top, 1.5) - Math.min(low, 0)) / q <= 6) || 20;
      const lo = Math.min(-0.1, Math.floor(low / st1 + 1e-6) * st1), hi = Math.max(1.6, Math.ceil(top / st1) * st1), ty = [];
      for (let y = Math.ceil(lo / st1) * st1; y <= hi + 1e-9; y += st1) ty.push(y);
      const sx = (k) => Pd + (k + 1) * P.dt / tmax * (W - 2 * Pd), sy = (y) => H - Pd - (y - lo) / (hi - lo) * (H - 2 * Pd);
      frame(g, Pd, W, H, ink, px); g.fillText("м", 8, Pd - 12); g.fillText("уақыт, с", Pd, H - 5);
      axes(g, Pd, W, H, ty.map((y) => [dec(y, st1 < 1 ? 1 : 0), sy(y)]), [0, 2, 4, 6].map((t) => [String(t), sx(t / P.dt - 1)]));
      g.fillStyle = soft; g.globalAlpha = 0.35; g.fillRect(Pd, sy(P.target + goal[2]), W - 2 * Pd, sy(P.target - goal[2]) - sy(P.target + goal[2])); g.globalAlpha = 1;
      g.strokeStyle = ink; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(Pd, sy(P.target)); g.lineTo(W - Pd, sy(P.target)); g.stroke();
      g.beginPath(); g.moveTo(sx(goal[1] / P.dt - 1), Pd); g.lineTo(sx(goal[1] / P.dt - 1), H - Pd); g.stroke(); g.setLineDash([]);
      g.strokeStyle = acc; g.lineWidth = 3; g.beginPath(); xs.forEach((y, k) => (k ? g.lineTo(sx(k), sy(y)) : g.moveTo(sx(k), sy(y)))); g.stroke();
    };
    const table = () => {
      root.querySelector("[data-runs]").innerHTML = Object.keys(st.runs).filter((k) => { const s = st.runs[k]; return s && Number.isFinite(s.over) && Number.isFinite(s.fin) && (s.settle === null || Number.isFinite(s.settle)); }).slice(-8).map((k) => {
        const s = st.runs[k];
        return `<tr class="${okOf(s) ? "is-ok" : ""}"><td>${h.esc(k)}</td><td>${dec(s.over * 100, 1)}%</td><td>${s.settle === null ? "жоқ" : un(s.settle, 2, "с")}</td><td>${un(s.fin * 100, 1, "см")}</td></tr>`;
      }).join("") || '<tr><td colspan="4" style="white-space:normal">Әзірге бос: коэффициенттерді таңдап, «Іске қосу» батырмасын бас.</td></tr>';
    };
    const run = (save) => {
      const kp = Number(root.querySelector("[name=kp]").value), ki = Number(root.querySelector("[name=ki]").value), kd = Number(root.querySelector("[name=kd]").value);
      const xs = sim(kp, ki, kd), s = score(xs), ok = okOf(s);
      draw(xs);
      root.querySelector("[data-st]").innerHTML = `асып кету <span class="${s.over <= goal[0] ? "fs-ok" : "fs-no"}">${dec(s.over * 100, 1)}%</span> · орнығу <span class="${s.settle !== null && s.settle <= goal[1] + 1e-9 ? "fs-ok" : "fs-no"}">${s.settle === null ? "жоқ" : un(s.settle, 2, "с")}</span> · соңғы қате <span class="${s.fin <= goal[2] ? "fs-ok" : "fs-no"}">${un(s.fin * 100, 1, "см")}</span>`;
      const last = xs.slice(-Math.round(1.5 / P.dt)), swing = Math.max(...last) - Math.min(...last) > 0.05 && last.some((x) => x > P.target) && last.some((x) => x < P.target);
      root.querySelector("[data-msg]").textContent = ok ? "Мақсатқа жеттің: робот дәл әрі уақытында тоқтайды." :
        Math.max(...xs) < 0.01 ? "Арба орнынан қозғалған жоқ: мотордың күші еңістің кедергісінен аспады." :
        s.over > 1 ? "Арба мақсаттан екі еседен де алысқа ұшып кетті: мұндай баптау роботқа қауіпті. Графиктің шкаласына қара." :
        swing && s.settle !== null && s.over > goal[0] ? `Арба ұзақ тербелді: қатесі ${un(goal[2] * 100, 0, "см")} шекке алтыншы секундта ғана сыйды.` :
        swing && s.settle === null ? "Арба әлі тұрақтаған жоқ: соңғы секундтарда да мақсаттың екі жағына ауытқып жүр." :
        ki === 0 && s.fin > goal[2] ? `Соңғы қате қалды: еңістің кедергісін тек P жеңе алмайды. Арба тынышталғанда ол e = ${dec(P.fd, 0)} / Kp = ${un(P.fd / kp * 100, 0, "см")} болады.` :
        s.fin > goal[2] ? xs[xs.length - 1] > P.target ? "Алты секундтың соңында арба мақсаттан ары тұр: жиналған I күші әлі қайтып үлгермеді." :
          s.over > goal[0] ? "Арба мақсаттан асып барып, кері қайтты, бірақ алты секундтың соңында әлі дәл орнына келген жоқ." : "Алты секундтың соңында арба мақсатқа дәл жетпеді: бұл жиынтық тым баяу." :
        s.over > goal[0] ? "Арба соңында дәл тұрды, бірақ жолда мақсаттан тым көп асып кетті." : "Дәл тұрды, бірақ баяу: қате шекке кеш кірді.";
      if (save) {
        const key = `${kp} / ${ki} / ${kd}`; delete st.runs[key];   // қайта жіберілгені кестенің соңына түседі
        st.runs[key] = s; st.k = [kp, ki, kd]; st.ok = st.ok || ok;
        const keys = Object.keys(st.runs); if (keys.length > 40) delete st.runs[keys[0]];
        h.put("pid", st); table();
        tried({ kp, ki, kd, s, top: Math.max(...xs) });
      }
    };
    ["kp", "ki", "kd"].forEach((n, i) => { root.querySelector(`[name=${n}]`).value = String(st.k[i]); });
    root.querySelector("[data-run]").addEventListener("click", () => run(true));
    table(); run(false);
    live(() => draw(sim(...st.k)));
  };

  // ================================================================ 3. Манипулятор
  T.arm = (root, h) => {
    const D = h.DATA, L = D.l || [1, 0.7], TG = D.targets || [], tol = D.tol || 0.03;
    let st = h.get("arm", null);
    if (!st || typeof st.got !== "object" || !st.got) st = { got: {}, no: {}, t1: 30, t2: 60, ok: false };
    if (typeof st.no !== "object" || !st.no) st.no = {};
    [["t1", 30], ["t2", 60]].forEach(([n, d]) => { if (!(typeof st[n] === "number" && Math.abs(st[n]) <= 180)) st[n] = d; });
    const rng = (n, v, lab) => `<label><span>${lab} <output data-o="${n}"></output></span><input type="range" name="${n}" min="-180" max="180" step="1" value="${v}"></label>
        <label class="mk-f"><span>${lab}, градус</span><input type="text" name="${n}n" inputmode="decimal" autocomplete="off"></label>`;
    root.innerHTML = `<div class="fs-lab"><div>${CV(460, 400, "Екі буынды қол, жұмыс аймағы және қораптар")}
      <p class="mk-note">Боялған сақина - қолдың жұмыс аймағы, шаршылар - қораптар.</p></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: 3 қорапқа ${un(tol * 100, 0, "см")} дәлдікпен жет және жетпейтін 2 қорапты белгіле</p>
        ${rng("t1", st.t1, "θ₁ (иық)")}${rng("t2", st.t2, "θ₂ (шынтақ)")}
        <p class="mk-note" data-lim role="status"></p><p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-near aria-live="polite"></p>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Қораптар (метр)"><table class="mk-tab fs-tab"><caption>Қораптар (метр)</caption><thead><tr><th scope="col">№</th><th scope="col">x; y</th><th scope="col">Алу</th><th scope="col" style="white-space:normal">Қол жетпейді</th></tr></thead>
          <tbody>${TG.map((t, i) => `<tr data-i="${i}"><td>${i + 1}</td><td>${dec(t.x, 1)}; ${dec(t.y, 1)}</td><td><button type="button" class="btn" style="white-space:normal;padding:8px 10px" data-grab="${i}" aria-label="${i + 1}-қорап: осы бұрышпен алу">Осы бұрышпен алу</button></td>
            <td><label><input type="checkbox" data-no="${i}"> <span class="sr-only">${i + 1}-қорапқа қол жетпейді</span></label></td></tr>`).join("")}</tbody></table></div>
        <p class="mk-note" data-msg aria-live="polite"></p></div></div>`;
    const cv = root.querySelector("canvas");
    const fk = (a, b) => { const r1 = a * Math.PI / 180, r2 = (a + b) * Math.PI / 180; return [L[0] * Math.cos(r1) + L[1] * Math.cos(r2), L[0] * Math.sin(r1) + L[1] * Math.sin(r2), L[0] * Math.cos(r1), L[0] * Math.sin(r1)]; };
    const ang = () => [st.t1, st.t2], full = L[0] + L[1];
    const tried = h.tries(root, "arm", [
      [`θ₁-ді бастапқы 30°-тан кемінде 90° бұр, бірақ ұшынан иыққа дейін сол ${dec(Math.hypot(...fk(30, 60).slice(0, 2)), 3)} м қалсын.`, (x) => Math.abs(x.a - 30) >= 90 && Math.abs(x.d - Math.hypot(...fk(30, 60).slice(0, 2))) < 0.005, "Қашықтықты тек шынтақтың бұрышы белгілейді, ал иық ұшын шеңбер бойымен айналдырады."],
      ["Ұшын иықтың дәл үстіне, 1 м биіктікке қой: қатесі 3 см-ден аспасын.", (x) => Math.hypot(x.x, x.y - 1) <= 0.03, "Реті осындай: алдымен қашықтыққа қарап θ₂-ні, сосын бағытқа қарап θ₁-ді табасың. Кері кинематика да солай есептейді."],
      [`Шынтақты кемінде 15° бүк, бірақ ұшынан иыққа дейін ${dec(full - 0.03, 2)} м-ден кем болмасын.`, (x) => Math.abs(x.b) >= 15 && x.d >= full - 0.03, "Түзу созылған қолдың шынтағын едәуір бүксең де, ұшы болар-болмас жақындайды. Қолдың осындай түзу қалпы сингуляр деп аталады."],
    ]);
    const draw = () => {
      const [a, b] = ang(), [x, y, ex, ey] = fk(a, b);
      const { g, W, H, ink, acc, soft, px: fpx } = canvas(cv), S = 105, ox = W / 2, oy = H / 2 + 8;
      const px = (u) => ox + u * S, py = (v) => oy - v * S;
      g.clearRect(0, 0, W, H);
      g.fillStyle = soft; g.globalAlpha = 0.25; g.beginPath(); g.arc(ox, oy, full * S, 0, 2 * Math.PI); g.closePath(); g.moveTo(ox + Math.abs(L[0] - L[1]) * S, oy); g.arc(ox, oy, Math.abs(L[0] - L[1]) * S, 0, 2 * Math.PI, true); g.closePath(); g.fill(); g.globalAlpha = 1;
      g.lineWidth = 1; g.strokeStyle = ink; g.globalAlpha = 0.3; g.beginPath(); g.moveTo(0, oy); g.lineTo(W, oy); g.moveTo(ox, 0); g.lineTo(ox, H); g.stroke(); g.globalAlpha = 1;
      g.font = `700 ${fpx}px Inter, sans-serif`;
      const boxes = () => TG.forEach((t, i) => {
        g.fillStyle = st.got[i] ? acc : ink; g.globalAlpha = st.got[i] ? 1 : 0.75;
        g.fillRect(px(t.x) - 7, py(t.y) - 7, 14, 14); g.globalAlpha = 1; g.fillStyle = ink; g.fillText(String(i + 1), Math.min(px(t.x) + 10, W - 14), py(t.y) - 8);
      });
      g.strokeStyle = acc; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(ox, oy); g.lineTo(px(ex), py(ey)); g.lineTo(px(x), py(y)); g.stroke();
      g.fillStyle = ink; [[ox, oy], [px(ex), py(ey)]].forEach(([u, v]) => { g.beginPath(); g.arc(u, v, 6, 0, 7); g.fill(); });
      g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.arc(px(x), py(y), 8, 0, 7); g.stroke();
      boxes();
      const d = Math.hypot(x, y), near = TG.map((t, i) => [Math.hypot(x - t.x, y - t.y), i]).sort((p, q) => p[0] - q[0])[0];
      root.querySelector("[data-st]").textContent = `Ұшы: x = ${un(x, 3, "м")}, y = ${un(y, 3, "м")}. Иыққа дейін ${un(d, 3, "м")}`;
      root.querySelector("[data-near]").textContent = !near ? "" : near[0] <= tol + 1e-9 ? `Ұшы ${near[1] + 1}-қораптың үстінде тұр: ${st.got[near[1]] ? "бұл қорапты алдың." : "енді сол жолдағы «Осы бұрышпен алу» батырмасын бас."}`
        : `Ең жақыны - ${near[1] + 1}-қорап, оған дейін ${un(near[0] * 100, 1, "см")}.` + (st.t2 === 0 ? " Қол түзу созылып тұр: ұшы иықтан бұдан алысқа бара алмайды." : "");
      root.querySelectorAll("[data-o]").forEach((o) => { const v = dec(st[o.dataset.o], st[o.dataset.o] % 1 ? 1 : 0) + "°"; o.textContent = v; root.querySelector(`[name=${o.dataset.o}]`).setAttribute("aria-valuetext", v); });
      tried({ a, b, x, y, d });
    };
    const summary = (save) => {
      const need = TG.map((t, i) => i).filter((i) => TG[i].r), bad = TG.map((t, i) => i).filter((i) => !TG[i].r);
      const got = need.filter((i) => st.got[i]).length, noRight = bad.filter((i) => st.no[i]).length, noWrong = need.filter((i) => st.no[i]).length;
      const ok = got === need.length && noRight === bad.length && noWrong === 0;
      root.querySelector("[data-msg]").textContent = `Алынған қорап: ${got} / ${need.length}. Қол жетпейді деп белгіленгені: ${noRight + noWrong}` +
        (noWrong ? ". Қате белгі бар: ол қораптың иықтан қашықтығын қайта есепте" : "") + (ok ? ". Миссия орындалды." : ".");
      root.querySelectorAll("[data-grab]").forEach((b) => b.closest("tr").classList.toggle("is-ok", !!st.got[b.dataset.grab]));
      if (save) h.put("arm", Object.assign(st, { ok: !!(h.get("arm", null) || {}).ok || ok }));
    };
    const lim = (t) => { root.querySelector("[data-lim]").textContent = t; };
    // бұрыш: үтір де, нүкте де, «-» де, «−» да жарайды; 0,1°-қа дейін дөңгелектенеді. Қате мән үнсіз ауыстырылмайды
    const read = (raw) => { const t = String(raw).trim().replace(/[−–]/g, "-").replace(",", ".").replace(/\s|°/g, ""); return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Math.round(Number(t) * 10) / 10 : null; };
    const put = (n) => { root.querySelector(`[name=${n}n]`).value = dec(st[n], st[n] % 1 ? 1 : 0); };
    const sync = (n, v) => { st[n] = v; root.querySelector(`[name=${n}]`).value = v; draw(); };
    ["t1", "t2"].forEach((n, i) => {
      const s1 = root.querySelector(`[name=${n}]`), box = root.querySelector(`[name=${n}n]`), lab = ["θ₁", "θ₂"][i];
      s1.addEventListener("input", () => { lim(""); sync(n, Number(s1.value)); put(n); });
      s1.addEventListener("change", () => h.put("arm", st));
      box.addEventListener("input", () => { const v = read(box.value); if (v !== null && Math.abs(v) <= 180) { lim(""); sync(n, v); } });
      box.addEventListener("change", () => {
        const v = read(box.value);
        if (v === null) lim(`${lab}: градусты санмен жаз. Қол бұрынғы бұрышта қалды: ${dec(st[n], st[n] % 1 ? 1 : 0)}°.`);
        else if (Math.abs(v) > 180) { lim(`${lab}: бұрыш −180° мен 180° аралығында болады. Шеткі мәні алынды.`); sync(n, 180 * Math.sign(v)); } else { lim(""); sync(n, v); }
        put(n); h.put("arm", st);
      });
      put(n); s1.value = st[n];
    });
    root.querySelectorAll("[data-grab]").forEach((b) => b.addEventListener("click", () => {
      const i = +b.dataset.grab, t = TG[i], [a, c] = ang(), [x, y] = fk(a, c), d = Math.hypot(x - t.x, y - t.y);
      if (d <= tol + 1e-9) st.got[i] = true;
      else root.querySelector("[data-msg]").textContent = `${i + 1}-қорапқа дейін ${un(d * 100, 1, "см")} қалды: рұқсат етілген қате ${un(tol * 100, 0, "см")}.`;
      draw(); if (d <= tol + 1e-9) summary(true); else h.put("arm", st);
    }));
    root.querySelectorAll("[data-no]").forEach((c) => {
      c.checked = !!st.no[c.dataset.no];
      c.addEventListener("change", () => { st.no[c.dataset.no] = c.checked; summary(true); });
    });
    draw(); summary(false); live(draw);
  };

  // ================================================================ 4. Жол табу
  T.plan = (root, h) => {
    const G0 = (h.DATA.grid || []).map((r) => r.split("")), HH = G0.length, WW = G0[0] ? G0[0].length : 0;
    let S = [0, 0], GL = [0, 0];
    G0.forEach((r, y) => r.forEach((c, x) => { if (c === "S") S = [x, y]; if (c === "G") GL = [x, y]; }));
    const base = G0.map((r) => r.map((c) => c === "#"));
    let st = h.get("plan", null);
    const back = !!(st && Array.isArray(st.walls));   // оқушы бұрын жұмыс істеген: соңғы картаның нәтижесі бірден көрінеді
    if (!back) st = { walls: null, len: "", lenOk: false, counter: false, ok: false };
    let walls = Array.isArray(st.walls) && st.walls.length === HH && st.walls.every((r) => Array.isArray(r) && r.length === WW) ? st.walls.map((r, y) => r.map((c, x) => c === true && !(x === S[0] && y === S[1]) && !(x === GL[0] && y === GL[1]))) : base.map((r) => r.slice());
    let view = "astar", res = null;
    root.innerHTML = `<div class="fs-lab"><div><div class="fs-grid" style="grid-template-columns:repeat(${WW},1fr)" role="group" aria-label="Қойма картасы: ұяшықты басып, қорап қой не ал. Көрсеткі пернелермен көрші ұяшыққа өтесің"></div>
        <div class="fs-btns" role="group" aria-label="Қай алгоритмнің ізі көрінсін">${[["bfs", "BFS"], ["astar", "A*"], ["greedy", "Ашкөз"]].map(([k, t]) => `<button type="button" data-view="${k}" aria-pressed="false">${t}</button>`).join("")}</div>
        <p class="fs-leg">${[["#334155", "қорап"], ["color-mix(in srgb, var(--a) 22%, var(--surface))", "ашылған түйін"], ["color-mix(in srgb, var(--a) 70%, transparent)", "табылған жол"]].map(([c, t]) => `<span><i style="width:12px;height:12px;border:0;border-radius:3px;background:${c}"></i>${t}</span>`).join("")}</p></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: бастапқы картадағы ең қысқа жолдың ұзындығын тап және ашкөз іздеу ең қысқа жолдан ұзын жол табатын картаны жаса</p>
        <p class="mk-cta"><button type="button" class="btn gold" data-run>Іздеу</button> <button type="button" class="btn" data-reset>Бастапқы карта</button></p>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Нәтиже (осы карта)"><table class="mk-tab fs-tab"><caption>Нәтиже (осы карта)</caption><thead><tr><th scope="col">Алгоритм</th><th scope="col">Ашылған түйін</th><th scope="col">Жол</th></tr></thead><tbody data-res></tbody></table></div>
        <label class="mk-f"><span>Бастапқы картадағы ең қысқа жол, қадам</span><input name="len" inputmode="numeric" autocomplete="off"></label>
        <p class="mk-cta"><button type="button" class="btn" data-check>Тексеру</button></p>
        <p class="mk-note" data-msg aria-live="polite"></p></div></div>`;
    const grid = root.querySelector(".fs-grid"), say = (t) => { root.querySelector("[data-msg]").textContent = t; };
    const tried = h.tries(root, "plan", [
      ["Бастапқы картадан бір ғана қорапты алып таста: A* ашатын түйін саны 20-дан аз болсын.", (x) => x.cut === 1 && x.add === 0 && x.astar.n < 20, "Тұйықтың түбі ашылса, A* түзу өтіп кетеді. Түйін санын мақсаттың алыстығы емес, жолдағы тұйық көбейткен екен."],
      ["Ашкөз іздеудің жолы ең қысқа жолдан 4 не одан да көп қадамға ұзын болатын карта жаса.", (x) => x.bfs.len !== null && x.greedy.len - x.bfs.len >= 4, "Мақсатқа жақын көрінген ұяшық айналма жолға апарды: ашкөз іздеу неше қадам кеткенін есептемейді."],
      ["A* BFS-ке қарағанда бір түйін де үнемдей алмайтын карта жаса.", (x) => x.astar.n >= x.bfs.n, "Эвристика таңдау бар жерде ғана көмектеседі. Мақсатқа жол жабық болса, екеуі де жете алатын ұяшықтың бәрін ашып шығады."],
    ]);
    const EMPTY = [["BFS"], ["A*"], ["Ашкөз іздеу"]].map(([t]) => `<tr><td>${t}</td><td>-</td><td>-</td></tr>`).join("");
    const search = (kind, wl) => {
      const hh = (p) => Math.abs(p[0] - GL[0]) + Math.abs(p[1] - GL[1]), id = (p) => p[1] * WW + p[0];
      const open = [[S, 0, 0]], g = new Map([[id(S), 0]]), par = new Map([[id(S), -1]]), closed = new Set(), order = [];
      let cnt = 1;
      const key = (it) => kind === "bfs" ? [it[2]] : kind === "astar" ? [it[1] + hh(it[0]), hh(it[0]), it[2]] : [hh(it[0]), it[2]];
      const less = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
      while (open.length) {
        let bi = 0; for (let i = 1; i < open.length; i++) if (less(key(open[i]), key(open[bi]))) bi = i;
        const [p, gp] = open.splice(bi, 1)[0];
        if (closed.has(id(p))) continue;
        closed.add(id(p)); order.push(id(p));
        if (p[0] === GL[0] && p[1] === GL[1]) break;
        for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const q = [p[0] + dx, p[1] + dy];
          if (q[0] < 0 || q[1] < 0 || q[0] >= WW || q[1] >= HH || wl[q[1]][q[0]] || closed.has(id(q))) continue;
          const ng = gp + 1;
          if (kind === "greedy") { if (g.has(id(q))) continue; } else if (g.has(id(q)) && g.get(id(q)) <= ng) continue;
          g.set(id(q), ng); par.set(id(q), id(p)); open.push([q, ng, cnt++]);
        }
      }
      const path = [];
      if (par.has(id(GL))) for (let c = id(GL); c !== -1; c = par.get(c)) path.push(c);
      return { n: order.length, len: path.length ? path.length - 1 : null, seen: new Set(order), path: new Set(path) };
    };
    let at = [0, 0];   // пернетақтада карта бір ғана Tab аялдамасы: ішінде көрсеткілермен жүреді
    const draw = () => {
      const r = res && res[view];
      grid.innerHTML = walls.map((row, y) => row.map((w, x) => {
        const isS = x === S[0] && y === S[1], isG = x === GL[0] && y === GL[1], c = y * WW + x;
        const cls = isS ? "s" : isG ? "g" : w ? "w" : r && r.path.has(c) ? "p" : r && r.seen.has(c) ? "v" : "";
        const lab = isS ? "S, бастау" : isG ? "G, мақсат" : `${x + 1}-баған, ${y + 1}-қатар: ${w ? "қорап" : "бос"}${cls === "p" ? ", табылған жолда" : cls === "v" ? ", ашылған түйін" : ""}`;
        return `<button type="button" class="${cls}" data-x="${x}" data-y="${y}" tabindex="${x === at[0] && y === at[1] ? 0 : -1}" aria-label="${lab}"${isS || isG ? ' disabled style="opacity:1"' : ""}>${isS ? "S" : isG ? "G" : ""}</button>`;
      }).join("")).join("");
      root.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    };
    const save = () => { st.walls = walls; st.ok = st.ok || (st.lenOk && st.counter); h.put("plan", st); };
    const run = (user) => {
      res = { bfs: search("bfs", walls), astar: search("astar", walls), greedy: search("greedy", walls) };
      root.querySelector("[data-res]").innerHTML = [["bfs", "BFS"], ["astar", "A*"], ["greedy", "Ашкөз іздеу"]].map(([k, t]) =>
        `<tr><td>${t}</td><td>${res[k].n}</td><td>${res[k].len === null ? "жол жоқ" : un(res[k].len, 0, "қадам")}</td></tr>`).join("");
      const b = res.bfs.len, gr = res.greedy.len, n = `Ашылған түйін: BFS ${res.bfs.n}, A* ${res.astar.n}, ашкөз іздеу ${res.greedy.n}.`;
      if (b !== null && gr !== null && gr > b) {
        if (user) st.counter = true;
        say(`Қарсы мысал табылды: ашкөз іздеу ${gr} қадам, ал ең қысқа жол ${b} қадам.` + (st.lenOk ? " Миссия орындалды." : " Енді бастапқы картадағы ең қысқа жолдың ұзындығын енгіз."));
      } else say(b === null ? "Бұл картада S-тен G-ге жол жоқ: үш алгоритм де жете алатын ұяшықтарын ашып шығып, тоқтады."
        : `Бұл картада ашкөз іздеу де ең қысқа жолды тапты. ${n}` + (res.bfs.n !== res.astar.n || res.astar.n !== res.greedy.n ? " Бірдей жолға кеткен жұмыс әртүрлі." : ""));
      draw();
      if (!user) return;
      save();
      const flat = (f) => walls.reduce((a, r, y) => a + r.filter((w, x) => f(w, base[y][x])).length, 0);
      tried({ ...res, cut: flat((w, o) => o && !w), add: flat((w, o) => w && !o) });
    };
    const clear = (t) => { res = null; root.querySelector("[data-res]").innerHTML = EMPTY; say(t); draw(); save(); };
    grid.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-x]"); if (!b || b.disabled) return;
      const x = +b.dataset.x, y = +b.dataset.y; walls[y][x] = !walls[y][x]; at = [x, y];
      clear("Карта өзгерді: енді «Іздеу» батырмасын бас.");
      const nb = grid.querySelector(`[data-x="${x}"][data-y="${y}"]`); if (nb) nb.focus();
    });
    grid.addEventListener("keydown", (e) => {
      const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key], b = e.target.closest("button[data-x]");
      if (!d || !b) return;
      e.preventDefault();
      for (let x = +b.dataset.x + d[0], y = +b.dataset.y + d[1]; x >= 0 && y >= 0 && x < WW && y < HH; x += d[0], y += d[1]) {
        const nb = grid.querySelector(`[data-x="${x}"][data-y="${y}"]`);
        if (nb.disabled) continue;   // S пен G басылмайды: үстінен аттап өтеді
        b.tabIndex = -1; nb.tabIndex = 0; at = [x, y]; nb.focus(); return;
      }
    });
    root.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => { view = b.dataset.view; draw(); }));
    root.querySelector("[data-run]").addEventListener("click", () => run(true));
    root.querySelector("[data-reset]").addEventListener("click", () => { walls = base.map((r) => r.slice()); clear("Бастапқы карта қайтты: «Іздеу» батырмасын бас."); });
    const inp = root.querySelector("[name=len]");
    inp.value = typeof st.len === "string" ? st.len : "";
    root.querySelector("[data-check]").addEventListener("click", () => {
      const want = search("bfs", base).len, t = String(inp.value).trim();
      if (!/^\d{1,4}$/.test(t)) { inp.closest(".mk-f").classList.remove("is-ok", "is-no"); say(t ? "Бүтін санмен жаз: S-тен G-ге дейін неше қадам?" : "Алдымен қадам санын жаз."); inp.focus(); return; }
      const ok = Number(t) === want; st.len = String(inp.value).slice(0, 6); st.lenOk = st.lenOk || ok;
      inp.closest(".mk-f").classList.remove("is-ok", "is-no"); inp.closest(".mk-f").classList.add(ok ? "is-ok" : "is-no");
      say(ok ? (st.counter ? "Дұрыс. Миссия орындалды." : "Дұрыс. Енді ашкөз іздеудің қарсы мысалын жаса.") : "Әлі емес: «Бастапқы карта» батырмасын, сосын «Іздеу» батырмасын басып, BFS-тің жолына қара.");
      save();
    });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") root.querySelector("[data-check]").click(); });
    root.querySelector("[data-res]").innerHTML = EMPTY;
    if (back) run(false);
    else { draw(); say(`Тосқауыл болмаса, S-тен G-ге тік жол ${Math.abs(GL[0] - S[0]) + Math.abs(GL[1] - S[1])} қадам болар еді. «Іздеу» батырмасын бас: кесе тәрізді тосқауыл оны қанша ұзартады?`); }
  };

  // ================================================================ 2-модуль (robotics_m2.py): одометрия және Калман сүзгісі
  const S = window.AO17Sim;
  // екінші қатардың түсі: академияның қызғылт сары түсінен көк анық ажырайды, --text арқылы екі тақырыпта да оқылады
  const TWO = '<div class="fs-lab" style="--fs-b:color-mix(in srgb, #2563eb 70%, var(--text))">';
  // Жүгірткінің мәні бірлігімен бірге жазылады («0,40 м/с»), экран оқығыш та соны айтады
  const show = (root, i, t) => { root.querySelector(`[data-o="${i.name}"]`).textContent = t; i.setAttribute("aria-valuetext", t); };
  T.odo = (root, h) => {
    const L = h.DATA.L || 0.3, B = { vl: 0.4, vr: 0.6, t: 3, e: 0 };
    const F = [["vl", "Сол дөңгелек", -0.6, 0.6, 0.05, "м/с"], ["vr", "Оң дөңгелек", -0.6, 0.6, 0.05, "м/с"], ["t", "Уақыт", 1, 30, 1, "с"], ["e", "Оң дөңгелектің қатесі", 0, 3, 0.5, "%"]];
    const st0 = h.get("odo", null), sv = st0 && st0.v && typeof st0.v === "object" ? st0.v : {}, v = Object.assign({}, B);
    F.forEach(([k, , a, b]) => { const x = Number(sv[k]); if (isFinite(x) && x >= a && x <= b) v[k] = x; });
    // доғаның дәл формуласы (robotics_m2.odo-мен бірдей)
    const pose = (vl, vr, t) => {
      const u = (vr + vl) / 2, w = (vr - vl) / L;
      if (Math.abs(w) < 1e-12) return [u * t, 0, 0];
      return [u / w * Math.sin(w * t), -u / w * (Math.cos(w * t) - 1), w * t];
    };
    root.innerHTML = `${TWO}<div><p class="fs-leg"><b>Роботтың жолы, үстінен қарағанда (метр)</b></p><div data-chart></div><div data-leg></div></div><div class="fs-ctl">
        ${F.map(([k, t, a, b, s, u]) => S.range(k, t, a, b, s, v[k], "")).join("")}
        <p class="fs-btns"><button type="button" data-base>Мысалдағы қозғалыс</button></p><p class="mk-note" data-msg aria-live="polite"></p><ul class="fs-kv" data-kv></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const tried = h.tries(root, "odo", [
      ["Қате 0%. Екі дөңгелек те алға айналсын: робот кемінде 1 м жүріп, бастапқы нүктеге 10 см-ден жақын қайтсын.", (x) => x.e === 0 && x.vl > 0 && x.vr > 0 && Math.hypot(x.p[0], x.p[1]) < 0.1 && x.u * x.t > 1 - 1e-9, "Толық айналымның уақыты екі жылдамдықтың айырмасына ғана байланысты. Айырма сол күйі қалса, екеуін бірдей өсіру тек шеңбердің радиусын үлкейтеді."],
      ["Дөңгелектің қатесі небәрі 0,5%, ал орын қатесі 1 м-ден асатын жағдайды тап.", (x) => x.e === 0.5 && x.pe > 1, "Көзге көрінбейтін жарты пайыз роботты көрші сөреге апаруға жетеді екен."],
      ["Қате 3%, уақыт 30 с, оң дөңгелек айналып тұр. Сонда да орын қатесін 10 см-ден асырма.", (x) => x.e === 3 && x.t === 30 && x.vr !== 0 && x.pe <= 0.1, "Кішкентай орын қатесі алдап тұр: робот алысқа бармады. Бағытының қатесіне қара, ол келесі түзу жолда шығады."],
    ]);
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); show(root, i, un(v[i.name], i.name === "t" ? 0 : i.name === "e" ? 1 : 2, F.find((f) => f[0] === i.name)[5]).replace("\u00a0%", "%")); });
      const vr2 = v.vr * (1 + v.e / 100), A = [], Rl = [];
      // робот бір шеңберді қайталай берсе, соңғы айналымы ғана сызылады: шеңбер тегіс шығады, үзік сызық үзік күйінде қалады
      const from = (vr) => Math.max(0, v.t - 2 * Math.PI * L / (Math.abs(vr - v.vl) || 1e-9)), a0 = from(v.vr), r0 = from(vr2);
      for (let k = 0; k <= 120; k++) { const p = pose(v.vl, v.vr, a0 + (v.t - a0) * k / 120), q = pose(v.vl, vr2, r0 + (v.t - r0) * k / 120); A.push([p[0], p[1]]); Rl.push([q[0], q[1]]); }
      const all = A.concat(Rl), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
      let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const pad = Math.max((x1 - x0) / 2, y1 - y0, 0.4) * 0.08;   // осьтердің масштабын S.chart теңестіреді (eq)
      x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: A, cls: "a" }, { d: Rl, cls: "b" }, { d: [A[A.length - 1]], cls: "a", dots: true }, { d: [Rl[Rl.length - 1]], cls: "b", dots: true }],
        { x0, x1, y0, y1, eq: true }, "Роботтың жолы: одометрия ойлаған және шын, метрмен",
        (sx, sy) => `<circle class="c" cx="${sx(0)}" cy="${sy(0)}" r="5"/>`);
      root.querySelector("[data-leg]").innerHTML = S.legend([["a", "Одометрия ойлаған жол"], ["b", "Шын жол (дөңгелектің қатесімен)"], ["c", "Бастапқы нүкте", "dot"]]);
      const u = (v.vr + v.vl) / 2, w = (v.vr - v.vl) / L, p = pose(v.vl, v.vr, v.t), q = pose(v.vl, vr2, v.t), pe = Math.hypot(q[0] - p[0], q[1] - p[1]), he = Math.abs(q[2] - p[2]) * 180 / Math.PI;
      root.querySelector("[data-msg]").textContent = (!v.vl && !v.vr ? "Екі дөңгелек те тұр: робот қозғалмайды." : !w ? `Дөңгелектерге бірдей жылдамдық берілді: одометрия роботты түзу ${u > 0 ? "алға" : "артқа"} жүр деп ойлайды.` : !u ? "Дөңгелектер қарама-қарсы айналады: робот орнында бұрылады."
        : `${Math.abs(v.vr) > Math.abs(v.vl) ? "Оң" : "Сол"} дөңгелек тезірек айналады: робот ${u < 0 ? "артқа жүріп, " : ""}${w > 0 ? "сағат тіліне қарсы" : "сағат тілімен"} доға сызады.`)
        + (!v.e ? " Дөңгелектің қатесі 0%, сондықтан екі жол бір сызыққа түсті." : !v.vr ? " Оң дөңгелек айналмаса, оның қатесі де білінбейді." : pe < 0.005 ? ` Шын робот та дерлік сол жерде, бірақ бағыты ${dec(he, 1)}° қате.` : ` Ал шын робот басқа жерде: орны ${un(pe, 2, "м")}, бағыты ${dec(he, 1)}° қате.`);
      root.querySelector("[data-kv]").innerHTML = [["v, м/с", dec(u, 3)], ["ω, рад/с", dec(w, 3)], ["R, м", Math.abs(w) < 1e-12 ? (u ? "∞ (түзу)" : "робот тұр") : dec(u / w, 3)],
        ["Одометрия: x, y, θ°", `${dec(p[0], 3)}; ${dec(p[1], 3)}; ${dec(p[2] * 180 / Math.PI, 1)}`], ["Шын: x, y, θ°", `${dec(q[0], 3)}; ${dec(q[1], 3)}; ${dec(q[2] * 180 / Math.PI, 1)}`],
        ["Орын қатесі, м", dec(pe, 3)], ["Бағыт қатесі, °", dec(he, 1)]].map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
      h.put("odo", Object.assign(h.get("odo", {}) || {}, { v: Object.assign({}, v) }));
      tried({ ...v, u, w, p, pe, he });
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = B[i.name]; }); calc(); });
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "odo", h.DATA.tasks || [], { hint: "формуланы, радианды және бірлікті тексер", done: "Дрейф түсіндірілді" });
  };

  T.kalman = (root, h) => {
    const Z = h.DATA.z || [], QS = h.DATA.qs || [], RS = h.DATA.rs || [], G = h.DATA.goal || 1, TR = Z.map((_, i) => i + 1);
    const st0 = h.get("kalman", null), st = st0 && typeof st0 === "object" ? st0 : {};
    const EX = [QS[2], RS[3]];   // сабақтың мысалы: q = 0,1, r = 4
    let q = QS.includes(st.q) ? st.q : 1, r = RS.includes(st.r) ? st.r : 1;   // бастапқы жұп мақсатқа жетпейді: баптайтын нәрсе бар
    const run = (qq, rr) => { let x = h.DATA.x0 || 0, P = h.DATA.p0 || 10; return Z.map((z) => { x += h.DATA.u || 1; P += qq; const K = P / (P + rr); x += K * (z - x); P *= 1 - K; return [x, K]; }); };
    const rmse = (e) => Math.sqrt(e.reduce((s, x, i) => s + (x - TR[i]) ** 2, 0) / e.length);
    root.innerHTML = `${TWO}<div><p class="fs-leg"><b>Роботтың орны, метр (көлденеңінен - қадам)</b></p><div data-chart></div><div data-leg></div><p class="fs-leg"><b>Калман коэффициенті K, қадам сайын</b></p><div data-k></div></div><div class="fs-ctl">
        <p><b>q</b> - қозғалыс моделінің шуы (м²)</p><div class="fs-btns" role="group" aria-label="q">${QS.map((x) => `<button type="button" data-q="${x}">${dec(x, x < 0.1 ? 2 : x < 1 ? 1 : 0)}</button>`).join("")}</div>
        <p><b>r</b> - өлшемнің шуы (м²)</p><div class="fs-btns" role="group" aria-label="r">${RS.map((x) => `<button type="button" data-r="${x}">${dec(x, x < 1 ? 1 : 0)}</button>`).join("")}</div>
        <p class="fs-btns"><button type="button" data-ex>Мысалдағы q мен r</button></p><p class="mk-note" data-msg aria-live="polite"></p><ul class="fs-kv" data-kv></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const kEx = run(...EX)[Z.length - 1][1];   // 0,146: 3-сынақтың нысанасы
    const tried = h.tries(root, "kalman", [
      ["r ең кіші мәнінде тұрсын. Сонда да мақсатқа жет: RMSE 1,0 м-ден аспасын.", (x) => x.r === Math.min(...RS) && x.e <= G, "Маякқа сенім жоғары болса да, модельге одан да көп сенсең, сызық тегіс шығады: екеуі бір-бірімен салыстырылады."],
      ["Сүзгіні әдейі нашар бапта: RMSE-сі өлшемнің RMSE-сінен ең көбі 0,25 м ғана аз болсын.", (x) => x.raw - x.e <= 0.25, "Модельдің шуын үлкен, өлшемнің шуын кіші деп жазсаң, сүзгі маяктың әр секірісінің соңынан ереді."],
      [`Мысалдағы жұпта (q = ${dec(EX[0], 1)}, r = ${dec(EX[1], 0)}) K₃₀ = ${dec(kEx, 3)}. q-ды да, r-ды да өзгертіп, дәл осы K₃₀-ды қайта шығар.`, (x) => x.q !== EX[0] && x.r !== EX[1] && Math.abs(x.k - kEx) < 0.0005, "Соңғы K-ны q мен r-дың өздері емес, қатынасы анықтайды: екеуін бірдей есе өзгертсең, K сол күйі қалады."],
    ]);
    const draw = () => {
      root.querySelectorAll("[data-q]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.q) === q)));
      root.querySelectorAll("button[data-r]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.r) === r)));
      const out = run(q, r), est = out.map((o) => o[0]), e = rmse(est), raw = rmse(Z), ok = e <= G;
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: TR.map((x, i) => [i + 1, x]), cls: "c" }, { d: Z.map((z, i) => [i + 1, z]), cls: "b", dots: true }, { d: est.map((x, i) => [i + 1, x]), cls: "a" }],
        { x0: 0, x1: 32, y0: -5, y1: 35 }, "Шын орын, өлшемдер және сүзгінің бағасы, метр; көлденеңінен - қадам");
      root.querySelector("[data-leg]").innerHTML = S.legend([["c", "Шын орын"], ["b", "Маяктың өлшемі", "dot"], ["a", "Калман бағасы"]]);
      root.querySelector("[data-k]").innerHTML = S.chart([{ d: out.map((o, i) => [i + 1, o[1]]), cls: "a" }], { x0: 0, x1: 32, y0: 0, y1: 1 }, "Калман коэффициенті K қадамдармен");
      root.querySelector("[data-kv]").innerHTML = [["Өлшемнің RMSE-сі", dec(raw, 3) + " м"], ["Сүзгінің RMSE-сі", dec(e, 3) + " м"], ["K₁ және K₃₀", dec(out[0][1], 3) + " → " + dec(out[out.length - 1][1], 3)],
        ["Мақсат (RMSE ≤ " + dec(G, 1) + ")", ok ? "орындалды ✓" : "әлі емес"]].map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
      const kk = out[out.length - 1][1];
      root.querySelector("[data-msg]").textContent = (kk > 0.6 ? "K үлкен: сүзгі маякқа қатты сенеді, сондықтан оның шуын да қайталап тұр." : kk > 0.25 ? "K орташа: сүзгі маяк пен өз болжамын араластырып отыр." : "K кіші: сүзгі көбіне өз болжамына сүйенеді, сызық тегіс.")
        + (ok ? ` RMSE өлшемдегі ${un(raw, 2, "м")} орнына ${un(e, 2, "м")}.` + (q <= 0.05 ? " Бірақ робот тайғанап кетсе, мұндай сүзгі шындыққа баяу жетеді." : "") : ` Мақсатқа жету үшін RMSE-ні тағы ${un(e - G, e - G < 0.01 ? 3 : 2, "м")} азайту керек.`);
      const s = h.get("kalman", {}) || {};
      h.put("kalman", Object.assign(s, { q, r, goal: !!s.goal || ok }));
      tried({ q, r, e, raw, k: kk });
    };
    root.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => { q = Number(b.dataset.q); draw(); }));
    root.querySelectorAll("button[data-r]").forEach((b) => b.addEventListener("click", () => { r = Number(b.dataset.r); draw(); }));
    root.querySelector("[data-ex]").addEventListener("click", () => { [q, r] = EX; draw(); });
    draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "kalman", h.DATA.tasks || [], { hint: "болжам мен түзету қадамының ретін тексер", done: "Сүзгі бапталды" });
  };

  // ================================================================ 3-модуль (robotics_m3.py): конволюция және объектіні табу
  const kvs = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
  // robotics_m3.conv: толтырусыз, қадамы 1 корреляция
  const conv3 = (img, k) => {
    const n = img.length - 2, out = [];
    for (let i = 0; i < n; i++) { const row = []; for (let j = 0; j < n; j++) { let s = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += k[a][b] * img[i + a][j + b]; row.push(s); } out.push(row); }
    return out;
  };
  T.conv = (root, h) => {
    const D = h.DATA, IMG = D.img || [], KS = D.kernels || [], n = IMG.length - 2;
    const KM = {}; KS.forEach(([k, , m]) => { KM[k] = m; });
    const modes = KS.map(([k, t]) => [k, t]).concat([["mag", "Градиент модулі |G|"]]);
    const st0 = h.get("conv", null), sv = st0 && st0.v && typeof st0.v === "object" ? st0.v : {};
    let mode = modes.some((m) => m[0] === sv.mode) ? sv.mode : "sx";
    const v = { i: 3, j: 1, th: D.th || 200 };
    ["i", "j", "th"].forEach((k) => { if (typeof sv[k] === "number" && isFinite(sv[k])) v[k] = sv[k]; });
    const gx = conv3(IMG, KM.sx), gy = conv3(IMG, KM.sy), mag = gx.map((r, i) => r.map((x, j) => Math.hypot(x, gy[i][j])));
    const F = [["i", "Шығыс жолы", 1, n, 1, ""], ["j", "Шығыс бағаны", 1, n, 1, ""], ["th", "|G| шегі (тек модуль режимінде)", 0, 400, 10, ""]];
    root.innerHTML = `<div class="fs-lab"><div>
        <div class="fs-btns" role="group" aria-label="Ядро">${modes.map(([k, t]) => `<button type="button" data-k="${k}">${h.esc(t)}</button>`).join("")}</div>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Кіріс сурет 8×8 (белгіленгені - ядроның терезесі)"><table class="fs-tab"><caption>Кіріс сурет 8×8 (белгіленгені - ядроның терезесі)</caption><tbody data-in></tbody></table></div>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: шығыс карта"><table class="fs-tab"><caption data-cap></caption><tbody data-out></tbody></table></div></div>
      <div class="fs-ctl">${F.map(([k, t, a, b, s2, u]) => S.range(k, t, a, b, s2, v[k], u)).join("")}<p class="mk-note" data-msg aria-live="polite"></p><ul class="fs-kv" data-kv></ul></div></div>
      <h3>Зертхана: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const tried = h.tries(root, "conv", [
      ["Собель нәтижесі 0, ал терезесінде әртүрлі сандар тұрған пиксель тап.", (x) => (x.mode === "sx" || x.mode === "sy") && Math.abs(x.y) < 1e-9 && new Set(x.win).size > 1, "Нөл әрқашан «біркелкі» деген сөз емес: бір Собель екінші бағыттағы жиекті көрмейді."],
      ["Суреттің ең ашық пикселі 80. Айқындау ядросымен 200-ден асатын нәтиже шығар.", (x) => x.mode === "sharp" && x.y > 200, "Қораптың бұрышында айырма екі жақтан қосылады. Мұндай суретті экранға шығарғанда 100-ден асқан мән 100-ге теңестіріледі."],
      ["Модуль режимінің шегін көтер: белгіленген пиксель үшеуден аспасын, бірақ біреуі болса да қалсын.", (x) => x.mode === "mag" && x.over > 0 && x.over <= 3, "Ең күштілері қораптың бұрыштарында қалды: ол жерде Gx те, Gy те нөл емес, сондықтан модуль екеуінен де үлкен."],
    ]);
    const fmt = (x) => (mode === "blur" || mode === "mag" ? dec(x, 1) : dec(x, 0));
    const draw = () => {
      ins.forEach((el) => { v[el.name] = Number(el.value); show(root, el, String(v[el.name])); if (el.name === "th") el.disabled = mode !== "mag"; });
      root.querySelectorAll("[data-k]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === mode)));
      const I = v.i - 1, J = v.j - 1, out = mode === "mag" ? mag : conv3(IMG, KM[mode]);
      root.querySelector("[data-in]").innerHTML = IMG.map((r, y) => "<tr>" + r.map((x, c) => {
        const inW = y >= I && y < I + 3 && c >= J && c < J + 3;
        return `<td>${inW ? "<mark>" + x + "</mark>" : x}</td>`;
      }).join("") + "</tr>").join("");
      const title = (modes.find((m) => m[0] === mode) || ["", ""])[1];
      root.querySelector("[data-cap]").textContent = `Шығыс карта ${n}×${n}: ${title}` + (mode === "mag" ? ` (белгіленгені - |G|\u00a0≥\u00a0${v.th})` : "");
      root.querySelector("[data-out]").innerHTML = out.map((r, y) => "<tr>" + r.map((x, c) => {
        let t = fmt(x);
        if (mode === "mag" && x >= v.th) t = "<mark>" + t + "</mark>";
        if (y === I && c === J) t = "<b>[" + t + "]</b>";
        return `<td>${t}</td>`;
      }).join("") + "</tr>").join("");
      const rows = [["Таңдалған пиксель", `<span style="white-space:nowrap">${v.i}-жол,</span> <span style="white-space:nowrap">${v.j}-баған</span>`]];
      if (mode === "mag") rows.push(["Gx", dec(gx[I][J], 0)], ["Gy", dec(gy[I][J], 0)], ["|G| = √(Gx² + Gy²)", dec(mag[I][J], 1)],
        ["|G| ≥ шек", mag.reduce((a, r) => a + r.filter((x) => x >= v.th).length, 0) + " / " + n * n + " пиксель"]);
      else {
        const k = KM[mode], terms = [];
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (k[a][b] !== 0) terms.push((mode === "blur" ? "" : dec(k[a][b], 0) + "·") + IMG[I + a][J + b]);
        rows.push([mode === "blur" ? "(Қосынды) / 9" : "Σ салмақ·пиксель", terms.join(" + ").replace(/\+ −/g, "− ")], ["Нәтиже", fmt(out[I][J])]);
      }
      root.querySelector("[data-kv]").innerHTML = kvs(rows);
      const win = [0, 1, 2].flatMap((a) => IMG[I + a].slice(J, J + 3)), y = out[I][J], c = win[4], flat = new Set(win).size === 1, side = (a, b) => (y > 0 ? `Терезенің ${a} жағы ашығырақ` : `Терезенің ${b} жағы ашығырақ`);
      root.querySelector("[data-msg]").textContent = mode === "mag" ? (!v.th ? "Шек 0 болса, бүкіл сурет белгіленеді: тіпті біркелкі фон да «жиек» болып шығады." : !y ? "Gx те, Gy те нөл: бұл жерде жиек жоқ." : y >= v.th ? "Модуль шектен өтті: робот бұл пикселді жиек деп белгілейді." : "Модуль шекке жетпеді: робот мұны жиек деп санамайды.")
        : flat ? "Терезедегі тоғыз сан бірдей: " + (mode === "sx" || mode === "sy" ? "өзгеріс жоқ, сондықтан Собель нөл береді." : "ядро ортаңғы пикселді өзгертпеді.")
        : mode === "sx" ? (y ? side("оң", "сол") + ": мұнда тік жиек бар, шамасы - күші, таңбасы - бағыты." : "Терезенің сол және оң жағы тең: Собель X тік жиек таппады.")
        : mode === "sy" ? (y ? side("төменгі", "жоғарғы") + ": мұнда көлденең жиек бар, шамасы - күші, таңбасы - бағыты." : "Терезенің жоғарғы және төменгі жағы тең: Собель Y көлденең жиек таппады.")
        : mode === "blur" ? `Ортаңғы пиксель ${c} еді, көршілерімен орташасы ${dec(y, 1)}: сурет осы жерде жұмсарды.`
        : `Ортаңғы пиксель ${c} еді, айқындаудан кейін ${dec(y, 0)}: ` + (Math.abs(y - c) < 1e-9 ? "төрт көршісінің орташасына тең болғандықтан өзгермеді." : `төрт көршісінің орташасынан ${y > c ? "ашық" : "күңгірт"} болатын, енді бұл айырма бес есе үлкейді.`);
      h.put("conv", Object.assign(h.get("conv", {}) || {}, { v: { mode, i: v.i, j: v.j, th: v.th } }));
      tried({ mode, y, win, over: mag.reduce((a, r) => a + r.filter((x) => x >= v.th).length, 0) });
    };
    ins.forEach((el) => el.addEventListener("input", draw));
    root.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.k; draw(); }));
    draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "conv", h.DATA.tasks || [], { hint: "терезені және ядроның таңбасын тексер", done: "Роботтың көзі түсінікті" });
  };

  // robotics_m3.iou, nms, evaluate
  const iouB = (a, b) => {
    const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), hh = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), it = Math.max(0, w) * Math.max(0, hh);
    return it / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - it);
  };
  T.detect = (root, h) => {
    const D = h.DATA, GT = D.gt || [], P = D.pred || [], FR = D.frame || [160, 100], B = D.base || {}, Z = 3;
    const st0 = h.get("detect", null), sv = st0 && st0.v && typeof st0.v === "object" ? st0.v : {};
    const v = { score: B.score, nms: B.nms, match: B.match };
    ["score", "nms", "match"].forEach((k) => { if (typeof sv[k] === "number" && isFinite(sv[k])) v[k] = sv[k]; });
    const F = [["score", "Сенімділік шегі", 0, 1, 0.05, ""], ["nms", "NMS шегі (IoU)", 0.1, 1, 0.05, ""], ["match", "Сәйкестік шегі (IoU)", 0.1, 0.9, 0.05, ""]];
    root.innerHTML = `${TWO}<div><div data-svg></div><p class="fs-leg"><span><i class="b"></i>шын рамка (белгілеуші)</span><span><i class="a"></i>детекция: өтті</span><span><i class="c"></i>өшті не шектен төмен</span></p>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Детектордың алты рамкасы"><table class="fs-tab"><caption>Детектордың алты рамкасы</caption><thead><tr><th scope="col">Рамка</th><th scope="col">Сенімділік</th>
        <th scope="col">Ең жақсы IoU</th><th scope="col">Күйі</th></tr></thead><tbody data-tb></tbody></table></div></div>
      <div class="fs-ctl">${F.map(([k, t, a, b, s2, u]) => S.range(k, t, a, b, s2, v[k], u)).join("")}<p class="mk-note" data-msg aria-live="polite"></p><ul class="fs-kv" data-kv></ul></div></div>
      <h3>Жоба: алты есеп</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    const tried = h.tries(root, "detect", [
      ["Сәйкестік шегі 0,50-де тұрсын. F1-ді 75%-дан асыр.", (x) => near(x.match, 0.5) && x.f1 > 75, "Жалған дабыл берген рамка кетті, ал табылған қораптар орнында қалды: осы суретке бұл шек тиімдірек."],
      ["Дәлдік 100% болсын, бірақ сол кезде толықтық 40%-ға да жетпесін.", (x) => x.nd > 0 && x.fp === 0 && x.rec < 40, "Детектор қателескен жоқ, өйткені тәуекелге бармады: екі қорап сөреде қалды. Бір санмен сапаны өлшеуге болмайды."],
      ["Сенімділік шегі 0,40 не одан төмен, сәйкестік 0,50 болсын. Сонда да дәлдікті 60%-дан асыр.", (x) => x.score <= 0.4 + 1e-9 && near(x.match, 0.5) && x.nd > 0 && x.prec > 60, "NMS 2-қораптың қайталанған рамкасын да басты. Бірақ қораптар тығыз тұрса, мұндай қатал шек дұрыс рамканы да өшіреді."],
    ]);
    const HALO = "font-size:14px;paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round", LAB = P.map((p, i) => (P.some((q, j) => j < i && Math.abs(q[0][0] - p[0][0]) < 20 && Math.abs(q[0][1] - p[0][1]) < 10) ? -5 : 16));
    const box = (b, cls) => `<path class="${cls}" d="M${b[0] * Z} ${b[1] * Z}H${b[2] * Z}V${b[3] * Z}H${b[0] * Z}Z"/>`;
    const draw = () => {
      ins.forEach((el) => { v[el.name] = Number(el.value); show(root, el, dec(v[el.name], 2)); });
      const order = P.map((_, i) => i).sort((a, b) => P[b][1] - P[a][1]), keep = [];
      order.forEach((i) => { if (keep.every((k) => iouB(P[i][0], P[k][0]) <= v.nms)) keep.push(i); });
      const used = new Set(), state = {};
      let tp = 0, nd = 0;
      keep.forEach((i) => {
        if (P[i][1] < v.score) { state[i] = "шектен төмен"; return; }
        nd++;
        const free = GT.map((_, g) => g).filter((g) => !used.has(g));
        let g = -1, bi = -1;
        free.forEach((x) => { const u = iouB(P[i][0], GT[x]); if (u > bi) { bi = u; g = x; } });
        if (g >= 0 && bi >= v.match) { used.add(g); tp++; state[i] = `TP (${g + 1}-қорап)`; } else state[i] = "FP";
      });
      P.forEach((_, i) => { if (!(i in state)) state[i] = "NMS өшірді"; });
      const shown = (i) => state[i] === "FP" || state[i].startsWith("TP");
      root.querySelector("[data-svg]").innerHTML = `<svg class="fs-svg" viewBox="0 0 ${FR[0] * Z} ${FR[1] * Z}" role="img" aria-label="Камераның кадры: шын рамкалар және детектордың рамкалары">` +
        GT.map((b) => box(b, "b")).join("") + P.map((p, i) => box(p[0], shown(i) ? "a" : "c")).join("") +
        // жазулар сызықтардың үстінде, астына фон түсі жағылған: қиылысқан рамкалар оларды жаппайды
        GT.map((b, g) => `<text style="${HALO}" x="${b[0] * Z + 6}" y="${b[3] * Z - 8}">${g + 1}-қорап</text>`).join("") +
        P.map((p, i) => `<text style="${HALO};font-weight:700" x="${p[0][0] * Z + 5}" y="${p[0][1] * Z + LAB[i]}">${i + 1}: ${dec(p[1], 2)}</text>`).join("") + "</svg>";
      root.querySelector("[data-tb]").innerHTML = P.map((p, i) => `<tr><td>${i + 1}</td><td>${dec(p[1], 2)}</td><td>${dec(Math.max(...GT.map((g) => iouB(p[0], g))), 2)}</td><td>${state[i]}</td></tr>`).join("");
      const prec = nd ? 100 * tp / nd : 0, rec = 100 * tp / GT.length, f1 = prec + rec ? 2 * prec * rec / (prec + rec) : 0;
      root.querySelector("[data-kv]").innerHTML = kvs([["NMS-тен кейін", un(keep.length, 0, "рамка")], ["Детекция (шектен өткен)", String(nd)], ["TP / FP / FN", `${tp} / ${nd - tp} / ${GT.length - tp}`],
        ["Дәлдік", nd ? dec(prec, 2) + "%" : "есептелмейді (0 / 0)"], ["Толықтық", dec(rec, 2) + "%"], ["F1", dec(f1, 2) + "%"]]);
      const fp = nd - tp, fn = GT.length - tp;
      root.querySelector("[data-msg]").textContent = !nd ? "Шектен бірде-бір рамка өтпеді: қателесетін ештеңе жоқ, бірақ робот бір қорап та таппады."
        : !fp && !fn ? "Барлық қорап табылды, жалған дабыл жоқ." : !fp ? "Жалған дабыл жоқ, бірақ робот сөреде қорап қалдырып кетеді."
        : !fn ? "Барлық қорап табылды, бірақ артық рамка бар: робот жоқ қорапқа қол созады." : "Екі қате де бар: робот жоқ қорапқа қол созады әрі шын қорапты сөреде қалдырады.";
      h.put("detect", Object.assign(h.get("detect", {}) || {}, { v: { score: v.score, nms: v.nms, match: v.match } }));
      tried({ ...v, nd, fp, prec, rec, f1 });
    };
    ins.forEach((el) => el.addEventListener("input", draw));
    draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "detect", h.DATA.tasks || [], { hint: "қиылысу мен бірігудің ауданын тексер", done: "Детектордың есебі дайын" });
  };

  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    sensor: (s) => !!(s.sensor && s.sensor.ok),
    pid: (s) => !!(s.pid && s.pid.ok),
    arm: (s) => !!(s.arm && s.arm.ok),
    plan: (s) => !!(s.plan && s.plan.ok),
    odo: (s) => !!(s.odo && s.odo.ok),
    kalman: (s) => !!(s.kalman && s.kalman.ok && s.kalman.goal),
    conv: (s) => !!(s.conv && s.conv.ok),
    detect: (s) => !!(s.detect && s.detect.ok),
  });
})();
