/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Акциялар академиясының (бонус) 10 құралы (tools/academy/stocks.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Инвестордың бір беттік жоспарын» белгілейді.
   Модельдер тұқымды (mulberry32, Бокс-Мюллер), сондықтан нәтиже қайталанады; табыс пен тербеліс шартты, нақты нарықтың болжамы емес.
   Брокерге сілтеме, нақты сауда және желіге сұраныс жоқ. Дерек тек осы құрылғыда: localStorage «ao17:stocks». Бұл - білім беру, қаржылық кеңес емес. */
(function (G) {
  "use strict";
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/[\s ₸$]/g, "")); return isFinite(x) ? x : d; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const pct = (x, d) => (x * 100).toFixed(d == null ? 1 : d).replace(".", ",") + "%";
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const gaussOf = (R) => () => { let u = 0; while (u === 0) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R()); };

  // ================================================================ формулалар
  // Толық баға: акция валютада, айырбас үстемесі m, комиссия c (үлес) + тіркелген ақы f (₸). Шығынсыздық: сатудағы айырбас пен комиссияны қоса.
  function fullCost(P, q, fx, m, c, f) {
    const gross = P * q * fx * (1 + m), fee = gross * c + f, total = gross + fee;
    const be = q > 0 && fx > 0 ? (total + f) / (q * fx * (1 - m) * (1 - c)) : 0;
    return { gross, fee, total, be };
  }
  // Дивиденд: жылына баға g өседі, дивиденд = ағымдағы құн × y; қайта салса - құнға қосылады
  function divPaths(V, y, g, years) {
    let spend = V, paid = 0, re = V; const rows = [{ t: 0, spend, paid, re }];
    for (let t = 1; t <= years; t++) { paid += spend * y; spend *= 1 + g; re *= 1 + g; re += re * y; rows.push({ t, spend, paid, re }); }
    return rows;
  }
  // Индекс: құнмен салмақталған және тең салмақты өзгеріс
  function indexMove(cos) {
    const cap = cos.reduce((s, c) => s + Math.max(0, c[1]), 0) || 1;
    return { cap: cos.reduce((s, c) => s + Math.max(0, c[1]) / cap * c[2], 0), eq: cos.reduce((s, c) => s + c[2], 0) / (cos.length || 1) };
  }
  // Себет: әр жылы нарық факторы M ~ N(0, 0.16), әр акция r = 0.07 + M + e, e ~ N(0, 0.32); 1% ықтималдықпен компания банкрот (-100%).
  // Портфель тең салмақты, жыл сайын қалпына келтіріледі. N инвестор, бастапқы сома 100 (пайыз ретінде).
  function basketSim(n, years, N, seed) {
    const R = rng(seed == null ? 71 : seed), g = gaussOf(R), fin = [];
    for (let k = 0; k < N; k++) {
      let v = 100;
      for (let y = 0; y < years; y++) {
        const M = 0.16 * g(); let r = 0;
        for (let i = 0; i < n; i++) r += R() < 0.01 ? -1 : Math.max(-0.95, 0.07 + M + 0.32 * g());
        v *= 1 + r / n;
      }
      fin.push(v);
    }
    fin.sort((a, b) => a - b);
    const q = (x) => fin[clamp(Math.floor(x * N), 0, N - 1)];
    return { p10: q(0.1), med: q(0.5), p90: q(0.9), loss: fin.filter((v) => v < 100).length / N };
  }
  // Мерзім: жылдық табыс ~ N(mu, sd) (логнормал), жылына k мәміле, әр мәміле портфельдің cost үлесін алады
  function horizonLoss(mu, sd, k, cost, years, N, seed) {
    const R = rng(seed == null ? 83 : seed), g = gaussOf(R), m = Math.log(1 + mu) - sd * sd / 2, out = {};
    years.forEach((Y) => {
      let loss = 0;
      for (let s = 0; s < N; s++) { let lv = 0; for (let y = 0; y < Y; y++) lv += m + sd * g() + k * Math.log(1 - cost); if (lv < 0) loss++; }
      out[Y] = loss / N;
    });
    return out;
  }
  G.AO17Stocks = { rng, fullCost, divPaths, indexMove, basketSim, horizonLoss };
  if (!G.document) return;   // Node: тек таза функциялар

  const T = G.AO17SkillTools = G.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const tg = (h, x) => `${h.fmt(x)} ₸`;
  const nf = (h, name, label, v, step) => `<label class="mk-f"><span>${h.esc(label)}</span><input name="${name}" type="number" min="0" step="${step || "any"}" value="${v}" autocomplete="off"></label>`;
  const live = (root, f) => { root.addEventListener("input", f); root.addEventListener("change", f); f(); };
  const rngIn = (h, name, label, min, max, st, v, unit) => `<label class="mk-rng"><span>${h.esc(label)}</span><input type="range" name="${name}" min="${min}" max="${max}" step="${st}" value="${v}"><output data-u="${unit || ""}">${v}${unit || ""}</output></label>`;
  const outs = (root) => root.querySelectorAll(".mk-rng").forEach((r) => { const i = r.querySelector("input"), u = r.querySelector("output").dataset.u || ""; r.querySelector("output").textContent = String(i.value).replace(".", ",") + u; i.setAttribute("aria-valuetext", i.value + u); });
  const bar = (t, val, x, max) => `<li><span>${t}</span><b>${val}</b><span class="mk-bar" aria-hidden="true"><i style="width:${clamp(x / (max || 1) * 100, 0, 100).toFixed(1)}%"></i></span></li>`;
  const tips = (xs) => xs.map((x) => `<li>${x}</li>`).join("");
  // Таңдау жаттығуы (нарық түрі, брокер): cases = [[мәтін, жауап, ...]], opts = [[мән, атауы]], why(c) - түсіндірме
  function choiceDrill(root, h, key, cases, opts, answer, why, pass) {
    const st = h.get(key, null) || {};
    root.innerHTML = `<form class="tr-cases" data-f novalidate>${cases.map((c, k) => `<fieldset class="mk-q tr-case" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> ${h.esc(c[0])}</legend>
      <div class="tr-opts">${opts.map(([v, t]) => `<label class="mk-opt"><input type="radio" name="c${k}" value="${v}"> <span>${h.esc(t)}</span></label>`).join("")}</div><p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>`;
    const form = root.querySelector("[data-f]");
    (st.ans || []).forEach((a, k) => { const i = a != null && form.querySelector(`input[name=c${k}][value="${a}"]`); if (i) i.checked = true; });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = 0, empty = 0;
      const ans = cases.map((c, k) => {
        const fs = form.querySelector(`[data-k="${k}"]`), p = fs.querySelector("input:checked"), right = answer(c), good = p && p.value === right;
        fs.classList.toggle("is-ok", !!good); fs.classList.toggle("is-bad", !!p && !good);
        fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.toggle("is-right", !!p && o.querySelector("input").value === right));
        const w = fs.querySelector(".mk-why"); w.hidden = !p; w.textContent = why(c);
        if (good) ok++; if (!p) empty++;
        return p ? p.value : null;
      });
      root.querySelector("[data-s]").textContent = `${ok} / ${cases.length} дұрыс.` + (empty ? ` Жауапсыз: ${empty}.` : ok >= pass ? " Тамаша ✓" : " Түсіндірмені оқып, қайта қара.");
      h.put(key, { ans, score: ok });
    });
  }

  // ================================================================ 1. Үлес
  T.own = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "p", "Акцияның бағасы, ₸", 5000)}${nf(h, "n", "Компанияның акция саны", 2000000, 1)}</div>
      <div class="mk-row">${nf(h, "q", "Сенің акцияларың", 20, 1)}</div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("own", null));
    live(root, () => {
      const v = h.readForm(root), p = num(v.p, 0), n = Math.floor(num(v.n, 0)), q = Math.floor(num(v.q, 0)), ok = p > 0 && n > 0 && q >= 0 && q <= n;
      root.querySelector("[data-s]").innerHTML = ok ? `Сенің үлесің: <b>${(q / n * 100).toPrecision(2).replace(".", ",")}%</b> · компанияның құны <b>${tg(h, p * n)}</b>` : "Бағаны, акция санын және өз акцияларыңды жаз.";
      root.querySelector("[data-st]").innerHTML = ok ? tips([`Салымың: ${h.fmt(q)} × ${tg(h, p)} = ${tg(h, p * q)}`, `Нарықтық құн: ${tg(h, p)} × ${h.fmt(n)} = ${tg(h, p * n)}`,
        `Компания 10% қымбаттаса, үлесің ${tg(h, p * q * 0.1)} өседі; 10% арзандаса - сонша азаяды`]) : "";
      root.querySelector("[data-r]").innerHTML = checks(h, [["Акция саны компанияның жалпы санынан аспайды", ok, "Сенің акцияларың компанияның барлық акциясынан көп бола алмайды."]]);
      h.put("own", Object.assign({}, v, { ok: ok && q > 0 }));
    });
  };

  // ================================================================ 2. Бастапқы ма, қайталама ма
  T.market = (root, h) => {
    const C = h.DATA.cases || [], L = { primary: "Бастапқы нарық: ақша компанияға", secondary: "Қайталама нарық: ақша басқа инвесторға" };
    choiceDrill(root, h, "market", C, Object.entries(L), (c) => c[1], (c) => `${L[c[1]]}. ${c[2]}`, 5);
  };

  // ================================================================ 3. Индекс
  T.index = (root, h) => {
    const C0 = h.DATA.cos || [];
    const st = h.get("index", null) || {};
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Индекстің компаниялары"><table class="mk-tab st-idx"><caption class="sr-only">Шартты индекстің бес компаниясы</caption>
      <thead><tr><th scope="col">Компания</th><th scope="col">Нарықтық құн, млрд ₸</th><th scope="col">Бағаның өзгерісі, %</th><th scope="col">Салмағы</th></tr></thead>
      <tbody>${C0.map(([n, cap, ch], k) => `<tr><th scope="row">${h.esc(n)}</th><td><input name="c${k}" type="number" min="0" value="${cap}" aria-label="${h.esc(n)}: нарықтық құн"></td>
      <td><input name="d${k}" type="number" step="0.5" value="${ch}" aria-label="${h.esc(n)}: өзгеріс"></td><td data-w="${k}"></td></tr>`).join("")}</tbody></table></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div>`;
    h.fillForm(root, st);
    live(root, () => {
      const v = h.readForm(root), cos = C0.map(([n], k) => [n, Math.max(0, num(v["c" + k], 0)), num(v["d" + k], 0)]), I = indexMove(cos), cap = cos.reduce((s, c) => s + c[1], 0) || 1;
      cos.forEach((c, k) => { root.querySelector(`[data-w="${k}"]`).textContent = pct(c[1] / cap, 0); });
      const f = (x) => (x >= 0 ? "+" : "") + x.toFixed(2).replace(".", ",") + "%";
      root.querySelector("[data-s]").innerHTML = `Құнмен салмақталған индекс: <b>${f(I.cap)}</b> · тең салмақты: <b>${f(I.eq)}</b>`;
      const big = cos.slice().sort((a, b) => b[1] - a[1])[0];
      root.querySelector("[data-st]").innerHTML = tips([`Құнмен: әр өзгеріс × салмағы, қосындысы ${f(I.cap)}`, `Тең салмақпен: бес өзгерістің орташасы ${f(I.eq)}`,
        big ? `Ең үлкен салмақ: ${h.esc(big[0])} (${pct(big[1] / cap, 0)}) - индекстің өзгерісін ол көбірек анықтайды` : ""]);
      root.querySelector("[data-r]").innerHTML = checks(h, [["Бір компанияның салмағы 40%-дан аспайды", big && big[1] / cap <= 0.4, "Бір компания тым үлкен: индекс сол компанияның тағдырына тәуелді."]]);
      h.put("index", Object.assign({}, v, { done: true }));
    });
  };

  // ================================================================ 4. Брокер ме, алаяқ па
  T.broker = (root, h) => {
    const C = h.DATA.cases || [], F = h.DATA.flags || {};
    choiceDrill(root, h, "broker", C, [["0", "Қалыпты"], ["1", "Алаяқтық белгісі бар"]], (c) => c[1] ? "1" : "0",
      (c) => (c[1] ? `Белгілері: ${c[2].map((x) => F[x] || x).join("; ")}. ` : "") + c[3], 7);
  };

  // ================================================================ 5. Толық баға
  T.fees = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "p", "Акцияның бағасы, $", 10)}${nf(h, "q", "Саны", 10, 1)}</div>
      <div class="mk-row">${nf(h, "fx", "Бағам, ₸ / $", 500)}<label class="mk-f mk-f-s"><span>Айырбас үстемесі, %</span><input type="number" name="m" min="0" max="10" step="0.1" value="1"></label></div>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Комиссия, %</span><input type="number" name="c" min="0" max="5" step="0.05" value="0.2"></label>${nf(h, "f", "Тіркелген ақы, ₸", 300)}</div>
      <p class="mk-note">Сандар шартты: нақты брокердің тарифі әр түрлі. Салық бұл есепте жоқ.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("fees", null));
    live(root, () => {
      const v = h.readForm(root), P = num(v.p, 0), q = Math.floor(num(v.q, 0)), fx = num(v.fx, 0), m = clamp(num(v.m, 0), 0, 10) / 100, c = clamp(num(v.c, 0), 0, 5) / 100, f = Math.max(0, num(v.f, 0));
      const R = fullCost(P, q, fx, m, c, f), ok = P > 0 && q > 0 && fx > 0, sh = ok ? R.fee / R.total + m / (1 + m) : 0;
      root.querySelector("[data-s]").innerHTML = ok ? `Толық баға: <b>${tg(h, R.total)}</b> · шығынсыздық бағасы <b>${R.be.toFixed(2).replace(".", ",")} $</b>` : "Бағаны, санын және бағамды жаз.";
      root.querySelector("[data-st]").innerHTML = ok ? tips([`Акциялар: ${P} $ × ${q} × ${fx} ₸ × (1 + ${pct(m)}) = ${tg(h, R.gross)}`, `Комиссия: ${tg(h, R.gross)} × ${pct(c, 2)} + ${tg(h, f)} = ${tg(h, R.fee)}`,
        `Шығынсыз сату үшін баға ${R.be.toFixed(2).replace(".", ",")} $-ға дейін өсуі керек (+${pct(R.be / P - 1)}), бағам өзгермесе`]) : "";
      root.querySelector("[data-r]").innerHTML = ok ? checks(h, [["Шығындар салымның 1%-ынан аспайды", sh <= 0.01, "Аз сомаға тіркелген ақы қымбат: сирек және үлкенірек сомамен сатып алу тиімдірек болуы мүмкін."]]) : "";
      h.put("fees", Object.assign({}, v, { done: ok }));
    });
  };

  // ================================================================ 6. Дивиденд
  T.div = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${nf(h, "v", "Салым, ₸", 500000)}${rngIn(h, "y", "Дивидендтік кірістілік", 0, 10, 0.5, 4, "%")}${rngIn(h, "g", "Бағаның жылдық өсуі", -5, 10, 0.5, 3, "%")}${rngIn(h, "t", "Мерзімі", 1, 40, 1, 20, " жыл")}
      <p class="mk-note">Сандар шартты: нақты дивиденд пен өсу тұрақсыз, салық есептелмейді.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-bars" data-c></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("div", null));
    live(root, () => {
      outs(root);
      const v = h.readForm(root), V = Math.max(0, num(v.v, 0)), y = clamp(num(v.y, 4), 0, 20) / 100, g = clamp(num(v.g, 3), -20, 20) / 100, t = clamp(Math.round(num(v.t, 20)), 1, 60);
      const rows = divPaths(V, y, g, t), L = rows[rows.length - 1], mx = Math.max(L.re, L.spend + L.paid, 1);
      root.querySelector("[data-s]").innerHTML = V ? `${t} жылдан кейін қайта салсаң: <b>${tg(h, L.re)}</b>` : "Салымды жаз.";
      root.querySelector("[data-c]").innerHTML = bar("Жұмсасаң: акциялардың құны", tg(h, L.spend), L.spend, mx) + bar("Жұмсасаң: + алынған дивидендтер", tg(h, L.spend + L.paid), L.spend + L.paid, mx) + bar("Қайта салсаң", tg(h, L.re), L.re, mx);
      root.querySelector("[data-r]").innerHTML = checks(h, [["Кірістілік 8%-дан аспайды", y <= 0.08, "Өте жоғары кірістілік кейде компанияның қиындығының белгісі: дивиденд қысқаруы мүмкін."]]);
      h.put("div", Object.assign({}, v, { done: V > 0 }));
    });
  };

  // ================================================================ 7. P/E
  T.pe = (root, h) => {
    const C0 = h.DATA.cos || [];
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Компаниялар"><table class="mk-tab st-idx"><caption class="sr-only">Үш шартты компания</caption>
      <thead><tr><th scope="col">Компания</th><th scope="col">Баға, ₸</th><th scope="col">Таза пайда, млн ₸</th><th scope="col">Акция, млн</th><th scope="col">EPS, ₸</th><th scope="col">P/E</th></tr></thead>
      <tbody>${C0.map(([n, p, e, s], k) => `<tr><th scope="row">${h.esc(n)}</th><td><input name="p${k}" type="number" min="0" value="${p}" aria-label="${h.esc(n)}: баға"></td>
      <td><input name="e${k}" type="number" value="${e}" aria-label="${h.esc(n)}: таза пайда"></td><td><input name="s${k}" type="number" min="0" step="0.1" value="${s}" aria-label="${h.esc(n)}: акция саны"></td>
      <td data-eps="${k}"></td><td data-pe="${k}"></td></tr>`).join("")}</tbody></table></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ul class="mk-res" data-r></ul></div>`;
    h.fillForm(root, h.get("pe", null));
    live(root, () => {
      const v = h.readForm(root);
      const R = C0.map(([n], k) => { const p = num(v["p" + k], 0), e = num(v["e" + k], 0), s = num(v["s" + k], 0), eps = s > 0 ? e / s : 0; return { n, p, eps, pe: eps > 0 ? p / eps : null }; });
      R.forEach((r, k) => { root.querySelector(`[data-eps="${k}"]`).textContent = h.fmt(r.eps); root.querySelector(`[data-pe="${k}"]`).textContent = r.pe == null ? "шығын" : r.pe.toFixed(1).replace(".", ","); });
      const ok = R.filter((r) => r.pe != null), lo = ok.slice().sort((a, b) => a.pe - b.pe)[0], cheap = R.slice().sort((a, b) => a.p - b.p)[0];
      root.querySelector("[data-s]").innerHTML = lo ? `Ең төмен P/E: <b>${h.esc(lo.n)}</b> (${lo.pe.toFixed(1).replace(".", ",")}) · бағасы ең төмен: <b>${h.esc(cheap.n)}</b>` : "Пайданы жаз.";
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Бағасы ең төмен акция P/E бойынша да ең арзан", !!lo && lo.n === cheap.n, "Баға жалғыз өзі ештеңе айтпайды: пайдамен салыстыр."],
        ["Пайдасы теріс компанияда P/E мағынасыз", true],
      ]);
      h.put("pe", Object.assign({}, v, { done: true }));
    });
  };

  // ================================================================ 8. Себет
  T.basket = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${rngIn(h, "n", "Портфельдегі акциялар саны", 1, 30, 1, 1, "")}${rngIn(h, "y", "Мерзімі", 1, 30, 1, 10, " жыл")}
      <div class="mk-row"><button type="button" class="btn secondary" data-n="1">1 акция</button><button type="button" class="btn secondary" data-n="5">5 акция</button><button type="button" class="btn secondary" data-n="20">20 акция</button></div>
      <p class="mk-note">Модель шартты: орта табыс жылына 7%, бүкіл нарықтың тербелісі 16%, жеке компанияның қосымша тербелісі 32%, жылына 1% ықтималдықпен банкрот. 1000 инвестор, бастапқы сома 100.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-bars" data-c></ol><ul class="mk-res" data-r></ul></div></div>`;
    const st = h.get("basket", null) || {};
    h.fillForm(root, st);
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-n]"); if (b) { root.querySelector("[name=n]").value = b.dataset.n; draw(); } });
    const draw = () => {
      outs(root);
      const v = h.readForm(root), n = clamp(Math.round(num(v.n, 1)), 1, 30), y = clamp(Math.round(num(v.y, 10)), 1, 30), S = basketSim(n, y, 1000, 71), mx = Math.max(S.p90, 100);
      const f = (x) => h.fmt(x);
      root.querySelector("[data-s]").innerHTML = `${n} акция, ${y} жыл: шығынға шыққандар <b>${pct(S.loss, 0)}</b>`;
      root.querySelector("[data-c]").innerHTML = bar("Нашар 10% инвестор", f(S.p10), S.p10, mx) + bar("Медиана", f(S.med), S.med, mx) + bar("Жақсы 10% инвестор", f(S.p90), S.p90, mx) + bar("Бастапқы сома", "100", 100, mx);
      root.querySelector("[data-r]").innerHTML = checks(h, [["Нашар 10% инвестор салымының жартысынан көбін сақтады", S.p10 >= 50, "Бір-екі компанияда тәуекел тым шоғырланған: акция санын көбейт не индекстік қорды қарастыр."]]);
      const tried = st.tried || [];
      st.tried = tried.includes(n) ? tried : tried.concat(n).slice(-30);
      h.put("basket", Object.assign({}, v, { tried: st.tried, done: st.tried.some((x) => x === 1) && st.tried.some((x) => x >= 20) }));
    };
    live(root, draw);
  };

  // ================================================================ 9. Мерзім
  T.horizon = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${rngIn(h, "mu", "Орта жылдық табыс", 0, 12, 0.5, 7, "%")}${rngIn(h, "sd", "Жылдық тербеліс", 5, 40, 1, 18, "%")}${rngIn(h, "k", "Жылына мәміле саны", 0, 200, 5, 0, "")}
      <p class="mk-note">Әр мәміле портфельдің 0,3%-ын алады деп есептеледі (комиссия мен спред). Модель шартты: 2000 инвестор, нақты нарықтың болжамы емес.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-bars" data-c></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("horizon", null));
    live(root, () => {
      outs(root);
      const v = h.readForm(root), mu = clamp(num(v.mu, 7), -20, 30) / 100, sd = clamp(num(v.sd, 18), 1, 80) / 100, k = clamp(Math.round(num(v.k, 0)), 0, 500), Y = [1, 3, 5, 10, 20];
      const L = horizonLoss(mu, sd, k, 0.003, Y, 2000, 83);
      root.querySelector("[data-s]").innerHTML = `Шығынға шығу ықтималдығы: 1 жылда <b>${pct(L[1], 0)}</b>, 10 жылда <b>${pct(L[10], 0)}</b>`;
      root.querySelector("[data-c]").innerHTML = Y.map((y) => bar(`${y} жыл`, pct(L[y], 0), L[y], 1)).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Ұзақ мерзімде ықтималдық азаяды", L[20] < L[1], "Шығын не жиі сауда табысты жеп қойса, уақыт та көмектеспейді."],
        ["Жиі сауданың шығыны табыстан аз", k * 0.003 < mu, "Жылына мәміле көп: шығын орта табыстан асады."],
      ]);
      h.put("horizon", Object.assign({}, v, { done: true }));
    });
  };

  // ================================================================ 10. Инвестор жоспары
  const IP = [["goal", "Мақсат: не үшін", "Пәтерге алғашқы жарнаның бір бөлігі", "text"], ["yrs", "Мерзімі, жыл", "10", "number"],
    ["mon", "Ай сайын, ₸", "20000", "number"], ["share", "Акцияның үлесі, %", "70", "number"], ["how", "Тәсіл және әртараптандыру", "Әртараптандырылған индекстік қор; қалғаны тәуекелі төмен құралда", "area"],
    ["fall", "Нарық 20% түскенде ережем", "Сатпаймын, ай сайынғы соманы өзгертпеймін, жоспарды қайта оқимын", "area"], ["rev", "Қашан қараймын", "Жылына бір рет, қаңтарда", "text"]];
  T.iplan = (root, h) => {
    const vague = h.DATA.vague || [];
    root.innerHTML = `<div class="mk-grid2"><div>${IP.map(([k, t, ph, ty]) => h.field(k, t, ph, ty)).join("")}
      <fieldset class="mk-cks"><legend>Негіз</legend><label class="mk-opt"><input type="checkbox" name="cush"> <span>Қаржы жастығы (3-6 айлық шығын) бөлек бар</span></label>
      <label class="mk-opt"><input type="checkbox" name="debt"> <span>Жоғары пайызды қарыз жоқ</span></label>
      <label class="mk-opt"><input type="checkbox" name="lic"> <span>Брокердің лицензиясын реттеушінің ресми тізімінен тексеремін</span></label></fieldset>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Дәуреннің мысалы</button></p></div>
      <div class="mk-out" aria-live="polite"><ul class="mk-res" data-r></ul><div class="tr-plan" data-o></div>
      <p class="mk-qa"><button type="button" class="btn secondary" data-copy>Көшіру</button> <button type="button" class="btn secondary" data-print>Басып шығару</button></p></div></div>`;
    h.fillForm(root, h.get("iplan", null));
    root.querySelector("[data-ex]").addEventListener("click", () => { const o = { cush: true, debt: true, lic: true }; IP.forEach(([k, , ph]) => { o[k] = ph; }); h.fillForm(root, o); draw(); });
    let text = "";
    const vg = (s) => { const w = String(s || "").toLowerCase().match(/[\p{L}]+/gu) || []; return vague.filter((x) => w.includes(x)); };
    const draw = () => {
      const v = h.readForm(root), yrs = num(v.yrs, 0), sh = num(v.share, -1), bad = vg(v.fall).concat(vg(v.how));
      const res = [
        ["Мақсат пен мерзім бар", !!String(v.goal || "").trim() && yrs > 0, "Не үшін және қашанға."],
        ["Мерзімі кемінде 5 жыл", yrs >= 5, "5 жылдан қысқа мерзімге керек ақшаны тәуекелі төмен құралда ұстаған дұрыс."],
        ["Қаржы жастығы бар және жоғары пайызды қарыз жоқ", !!v.cush && !!v.debt, "Алдымен жастық пен қарыз (Қаржылық сауаттылық академиясы)."],
        ["Акцияның үлесі 0-100%", sh >= 0 && sh <= 100, "Үлесті санмен жаз."],
        ["Нарық құлағандағы ереже нақты", !!String(v.fall || "").trim() && !bad.length, bad.length ? `Ауыстыр: ${bad.join(", ")}.` : "Нарық 20% түскенде не істейтініңді жаз."],
        ["Брокердің лицензиясын тексеремін", !!v.lic, "Лицензияны компанияның сөзінен емес, реттеушінің ресми тізімінен тексер."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      const lines = IP.filter(([k]) => String(v[k] || "").trim()).map(([k, t]) => [t, String(v[k]).trim()]);
      lines.push(["Негіз", [v.cush ? "жастық бар" : "жастық жоқ", v.debt ? "қымбат қарыз жоқ" : "қымбат қарыз бар", v.lic ? "лицензияны тексеремін" : "лицензия тексерілмеген"].join("; ")]);
      root.querySelector("[data-o]").innerHTML = `<h3>Инвестор жоспары</h3><dl>${lines.map(([k, x]) => `<dt>${h.esc(k)}</dt><dd>${h.esc(x)}</dd>`).join("")}</dl><p class="mk-note">Бұл - білім беру, қаржылық кеңес емес.</p>`;
      text = "Инвестор жоспары\n" + lines.map(([k, x]) => `${k}: ${x}`).join("\n");
      h.put("iplan", Object.assign({}, v, { ok: res.every((x) => x[1]) }));
    };
    live(root, draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => text);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
  };

  // ================================================================ «Инвестордың бір беттік жоспары»
  G.AO17SkillPack = Object.assign(G.AO17SkillPack || {}, {
    own: (s) => !!(s.own || {}).ok,
    broker: (s) => ((s.broker || {}).score || 0) >= 7,
    div: (s) => !!(s.div || {}).done,
    basket: (s) => !!(s.basket || {}).done,
    horizon: (s) => !!(s.horizon || {}).done,
    iplan: (s) => !!(s.iplan || {}).ok,
  });
})(typeof window !== "undefined" ? window : globalThis);
