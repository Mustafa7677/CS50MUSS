/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Акциялар академиясының (бонус) 10 құралы (tools/academy/stocks.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Инвестордың бір беттік жоспарын» белгілейді.
   Модельдер тұқымды (mulberry32, Бокс-Мюллер), сондықтан нәтиже қайталанады; табыс пен тербеліс шартты, нақты нарықтың болжамы емес.
   Сан өрістері мәтін түрінде (strict, reader): шектен шыққан сан үнсіз қысылмайды. «Сынап көр» тапсырмалары - h.tries.
   Брокерге сілтеме, нақты сауда және желіге сұраныс жоқ. Дерек тек осы құрылғыда: localStorage «ao17:stocks». Бұл - білім беру, қаржылық кеңес емес. */
(function (G) {
  "use strict";
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  /* Сан жазу: үтір, мыңдық арасында бос орын, «−» таңбасы; «−0» болмайды. nf0(x, d) - ең көбі d таңба, p2 - баға (екі таңба), pct - пайыз (0,1 -> 10%),
     ps - таңбасы ашық жазылған пайыз (10 -> +10%), big - «10 млрд» */
  const NF = {};
  const nfx = (x, lo, hi) => { const y = Math.round(x * 10 ** hi + Number.EPSILON) / 10 ** hi || 0, k = `${lo}|${hi}`; return (NF[k] = NF[k] || new Intl.NumberFormat("ru-RU", { minimumFractionDigits: lo, maximumFractionDigits: hi })).format(y).replace("-", "−"); };
  const nf0 = (x, d) => nfx(x, 0, d == null ? 1 : d);
  const p2 = (x) => nfx(x, 2, Math.abs(x) < 1 ? 4 : 2);
  const pct = (x, d) => nf0(x * 100, d) + "%";
  const ps = (x, d) => { const t = nf0(x, d); return (x > 0 && t !== "0" ? "+" : "") + t + "%"; };
  const big = (x) => { const [k, u] = x >= 0.999995e12 ? [1e12, "\u00a0трлн"] : x >= 0.999995e9 ? [1e9, "\u00a0млрд"] : x >= 0.999995e6 ? [1e6, "\u00a0млн"] : [1, ""]; return nf0(x / k, 2) + u; };
  // Үлес: аз сан ғылыми жазуға («1e-7») айналмайды, 100%-ға жетпеген үлес «100%» болып дөңгелектенбейді
  const share = (x) => (x >= 0.01 ? nf0(Math.floor(x * 1e4 + 1e-9) / 100, 2) : new Intl.NumberFormat("ru-RU", { maximumSignificantDigits: 3, maximumFractionDigits: 20 }).format(x * 100)) + "%";
  /* Өрістегі сан: «1 000 000», «1,5», «1.5», «1.000.000», «1,000.50», «10 жыл». Сан емес мәтін - NaN («12abc» 12 болып кетпейді).
     th - бүтін ақша мен дана: «5.000» пен «5,000» бес мың деп оқылады */
  function strict(v, th) {
    let t = String(v == null ? "" : v).toLowerCase().replace(/[\s₸$%]/g, "").replace(/(?:теңге|тг|жыл|дана)$/, "").replace(/[−–]/g, "-");
    const a = t.lastIndexOf(","), b = t.lastIndexOf(".");
    if (a >= 0 && b >= 0) t = a > b ? t.replace(/\./g, "") : t.replace(/,/g, "");
    if (/^[-+]?\d{1,3}([.,]\d{3}){2,}$/.test(t) || (th && /^[-+]?[1-9]\d{0,2}[.,]\d{3}$/.test(t))) t = t.replace(/[.,]/g, "");
    t = t.replace(",", ".");
    return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN;
  }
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
  // Дивиденд: жылына баға g өседі, жыл соңында құнның y бөлігі төленеді; қайта салса - құнға қосылады. Бір жылда екі жол тең
  function divPaths(V, y, g, years) {
    let spend = V, paid = 0, re = V; const rows = [{ t: 0, spend, paid, re }];
    for (let t = 1; t <= years; t++) { spend *= 1 + g; paid += spend * y; re *= 1 + g; re += re * y; rows.push({ t, spend, paid, re }); }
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
  G.AO17Stocks = { rng, fullCost, divPaths, indexMove, basketSim, horizonLoss, strict, fmt: { nf0, p2, pct, ps, big, share } };
  if (!G.document) return;   // Node: тек таза функциялар

  const T = G.AO17SkillTools = G.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const tg = (x) => `${nf0(x, Math.abs(x) < 10 ? 2 : 0)}\u00a0₸`;
  const WARN = '<p class="mk-note" data-w role="status"></p>';   // қате енгізу мен шектелген сан осында айтылады
  const WAIT = "Барлық өріске сан жазылса, есеп шығады.";
  // Сан өрісі: мәтін түрінде, «2,5» пен «2.5» бірдей оқылады
  const nf = (h, name, label, v, small) => `<label class="mk-f${small ? " mk-f-s" : ""}"><span>${h.esc(label)}</span><input name="${name}" type="text" inputmode="decimal" value="${v}" autocomplete="off"></label>`;
  const cell = (h, name, label, v) => `<td><input name="${name}" type="text" inputmode="decimal" value="${nf0(v, 3)}" aria-label="${h.esc(label)}" autocomplete="off" style="min-width:4.4rem"></td>`;
  const live = (root, f) => { root.addEventListener("input", f); root.addEventListener("change", f); f(); };
  const rngIn = (h, name, label, min, max, st, v, unit) => `<label class="mk-rng"><span>${h.esc(label)}</span><input type="range" name="${name}" min="${min}" max="${max}" step="${st}" value="${v}"><output data-u="${unit || ""}" style="min-width:3.7em">${v}${unit || ""}</output></label>`;
  const outs = (root) => root.querySelectorAll(".mk-rng").forEach((r) => { const i = r.querySelector("input"), o = r.querySelector("output"), t = nf0(+i.value) + (o.dataset.u || ""); o.textContent = t; i.setAttribute("aria-valuetext", t); });
  const rv = (v, d, a, b) => { const x = strict(v); return clamp(Number.isNaN(x) ? d : x, a, b); };   // жүгірткінің мәні
  const bar = (t, val, x, max) => `<li><span>${t}</span><b>${val}</b><span class="mk-bar" aria-hidden="true"><i style="width:${clamp(x / (max || 1) * 100, 0, 100).toFixed(1)}%"></i></span></li>`;
  const tips = (xs) => xs.filter(Boolean).map((x) => `<li>${x}</li>`).join("");
  // Құрылғыдағы жазба бүлінсе де, құрал ашылады: мәтін, сан не белгі емес мән алынып тасталады
  const kept = (h, k) => { const v = h.get(k, null); return v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => ["string", "number", "boolean"].includes(typeof x))) : {}; };
  const clear = (root, sels) => sels.forEach((x) => { root.querySelector(x).innerHTML = ""; });
  const memo = (f) => { const M = new Map(); return (...a) => { const k = a.join("|"); if (!M.has(k)) M.set(k, f(...a)); return M.get(k); }; };
  /* Өрістерді оқу: spec = {name: [атауы, ең азы, ең көбі, {int, th}]}. Қайтаратыны: {v: пішіннің өзі, n: сандар, miss: сан жазылмаған өрістер}.
     Шектен шыққан сан үнсіз қысылмайды: не алынғаны [data-w] жолында жазылады, өріс aria-invalid белгісін алады. */
  function reader(root, h, tool, spec) {
    const w = root.querySelector("[data-w]"); w.id = `st-w-${tool}`;
    return () => {
      const v = h.readForm(root), n = {}, miss = [], note = [];
      for (const k in spec) {
        const [label, lo, hi, o] = spec[k], f = root.querySelector(`[name=${k}]`);
        let x = strict(v[k], o && o.th), bad = false;
        if (Number.isNaN(x)) { miss.push(label); bad = String(v[k]).trim() !== ""; }
        else {
          let y = x;
          if (o && o.int && y !== Math.floor(y)) { y = Math.floor(y); if (y >= lo && y <= hi) note.push(`${label}: бүтін сан керек, есепте ${nf0(y, 0)} алынды.`); }
          if (y < lo) { y = lo; note.push(`${label}: ең азы ${nf0(lo, 4)}, есепте осы сан алынды.`); }
          if (y > hi) { y = hi; note.push(`${label}: ең көбі ${nf0(hi, 3)}, есепте осы сан алынды.`); }
          bad = y !== x; x = y;
        }
        n[k] = x;
        if (bad) { f.setAttribute("aria-invalid", "true"); f.setAttribute("aria-describedby", w.id); } else { f.removeAttribute("aria-invalid"); f.removeAttribute("aria-describedby"); }
      }
      const t = (miss.length ? [`Мына өрістерге сан жаз: ${miss.join("; ")}.`] : []).concat(note).join(" ");
      if (w.textContent !== t) w.textContent = t;
      return { v, n, miss };
    };
  }
  // Таңдау жаттығуы (нарық түрі, брокер): cases = [[мәтін, жауап, ...]], opts = [[мән, атауы]], why(c) - түсіндірме, list - «Сынап көр» тапсырмалары
  function choiceDrill(root, h, key, cases, opts, answer, why, pass, list) {
    const st = h.get(key, null) || {}, saved = Array.isArray(st.ans) ? st.ans : [];
    root.innerHTML = `<form class="tr-cases" data-f novalidate>${cases.map((c, k) => `<fieldset class="mk-q tr-case" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> ${h.esc(c[0])}</legend>
      <div class="tr-opts">${opts.map(([v, t]) => `<label class="mk-opt"><input type="radio" name="c${k}" value="${v}"> <span>${h.esc(t)}</span></label>`).join("")}</div><p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>`;
    const tried = h.tries(root, key, list), form = root.querySelector("[data-f]"), say = root.querySelector("[data-s]"), box = (k) => form.querySelector(`[data-k="${k}"]`);
    const picks = () => cases.map((c, k) => { const p = box(k).querySelector("input:checked"); return p ? p.value : null; });
    const todo = () => { const n = picks().filter((x) => x != null).length; say.textContent = n < cases.length ? `Таңдалғаны: ${n} / ${cases.length}. Болған соң «Тексеру» батырмасын бас.` : "Бәрі таңдалды: енді тексер."; };
    const grade = () => {
      const ans = picks(), good = cases.map((c, k) => ans[k] === answer(c)), ok = good.filter(Boolean).length, empty = ans.filter((x) => x == null).length;
      cases.forEach((c, k) => {
        const fs = box(k), p = ans[k] != null, w = fs.querySelector(".mk-why");
        fs.classList.toggle("is-ok", good[k]); fs.classList.toggle("is-bad", p && !good[k]);
        fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.toggle("is-right", p && o.querySelector("input").value === answer(c)));
        w.hidden = !p; w.textContent = why(c);
      });
      say.textContent = `Дұрысы: ${ok} / ${cases.length}.` + (empty ? ` Жауапсыз: ${empty}.` : ok === cases.length ? " Бәрі дұрыс ✓" : ok >= pass ? " Жақсы ✓ Қателескен жеріңнің түсіндірмесін оқы." : " Түсіндірмелерді оқып, қайта қара.");
      return { ans, good, ok };
    };
    saved.forEach((a, k) => { const i = a != null && form.querySelector(`input[name=c${k}][value="${String(a).replace(/\W/g, "")}"]`); if (i) i.checked = true; });
    if (picks().some((x) => x != null)) grade(); else todo();
    // Жауап ауысса, ескі баға оған енді қатысты емес
    form.addEventListener("change", (e) => { const fs = e.target.closest("[data-k]"); if (!fs) return; fs.classList.remove("is-ok", "is-bad"); fs.querySelectorAll(".is-right").forEach((o) => o.classList.remove("is-right")); fs.querySelector(".mk-why").hidden = true; todo(); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const R = grade();
      h.put(key, { ans: R.ans, score: R.ok });
      // only(жауап): осы жауапқа жататын жағдайлардың бәрі табылды, артығы жоқ; at(re): мәтінінде осы сөз бар жағдайлар түгел дұрыс
      tried({ ...R, wrong: R.good.filter((x, k) => !x && R.ans[k] != null).length, right: cases.map(answer), only: (a) => cases.every((c, k) => (answer(c) === a) === (R.ans[k] === a)), at: (re) => cases.some((c) => re.test(c[0])) && cases.every((c, k) => !re.test(c[0]) || R.good[k]) });
    });
  }

  // ================================================================ 1. Үлес
  T.own = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "p", "Акцияның бағасы, ₸", "5 000")}${nf(h, "n", "Компанияның акция саны", "2 000 000")}</div>
      <div class="mk-row">${nf(h, "q", "Сенің акцияларың", 20)}</div>${WARN}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-m></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, kept(h, "own"));
    const tried = h.tries(root, "own", [
      ["Салымың 1 000 000 ₸-ден ассын, бірақ иелік үлесің бастапқы 0,001% күйінде қалсын.", (x) => x.ok && x.p * x.q > 1e6 && share(x.q / x.n) === "0,001%", "Көбірек ақша салу көбірек иелік деген сөз емес: үлесің салған сомаңа емес, компанияның неше акциясы сенде екеніне байланысты."],
      ["Акцияларың да (20), олардың бағасы да (5 000 ₸) өзгермесін, ал үлесің кемінде екі есе азайсын.", (x) => x.ok && x.q === 20 && x.p === 5000 && x.q / x.n <= 0.5e-5 + 1e-15, "Компания жаңа акция шығарса, осындай болады: акцияң орнында, бірақ ол енді бүтіннің кішірек бөлігі. Мұны сұйылу дейді."],
      ["1\u00a0млн\u00a0₸-ден аз ақшаға компанияның жартысынан көбін ал.", (x) => x.ok && x.q > 0 && x.p * x.q < 1e6 && x.q / x.n > 0.5, "Шағын компанияда бақылау үлесі арзан тұрады. Алып компанияда сол ақша пайыздың мыңнан бірі де болмауы мүмкін."],
    ]);
    const read = reader(root, h, "own", { p: ["Акцияның бағасы", 0.01, 1e6, { th: true }], n: ["Компанияның акция саны", 1, 1e11, { int: true, th: true }], q: ["Сенің акцияларың", 0, 1e11, { int: true, th: true }] });
    live(root, () => {
      const { v, n: N, miss } = read(), { p, n, q } = N, full = !miss.length, ok = full && q <= n, x = q / n, all = ["[data-m]", "[data-st]", "[data-r]"];
      h.put("own", Object.assign({}, v, { ok: ok && q > 0 }));
      if (!full) { root.querySelector("[data-s]").textContent = WAIT; clear(root, all); return; }
      root.querySelector("[data-s]").innerHTML = ok ? `Сенің үлесің: <b>${share(x)}</b> · компанияның құны <b>${big(p * n)}\u00a0₸</b>` : "Мұндай үлес болмайды: акцияң компанияның барлық акциясынан көп.";
      root.querySelector("[data-m]").textContent = !ok ? "" : !q ? "Акцияң жоқ: әзірге компанияның құнын ғана көріп тұрсың." : q === n ? "Компания түгел сенікі." : x > 0.5 ? "Бұл - бақылау үлесі: дауыс берсең, шешімді өзің аласың."
        : x >= 0.05 ? "Ірі акционерсің: дауысың жиналыста айқын сезіледі, бірақ шешімді жалғыз өзің қабылдамайсың." : "Дауысың компанияның шешімін өзгертуге жетпейді, бірақ компания дивиденд төлесе, одан дәл осындай үлес аласың.";
      root.querySelector("[data-st]").innerHTML = ok ? tips([`Салымың: ${nf0(q, 0)} × ${tg(p)} = ${tg(p * q)}`, `Нарықтық құн: ${tg(p)} × ${nf0(n, 0)} = ${tg(p * n)}`,
        q ? `Компания 10% қымбаттаса, үлесіңнің құны ${tg(p * q * 0.1)} өседі; 10% арзандаса - сонша кемиді` : ""]) : "";
      root.querySelector("[data-r]").innerHTML = checks(h, [["Акция саны компанияның жалпы санынан аспайды", ok, "Өз акцияларыңды азайт не компанияның акция санын көбейт."]]);
      tried({ ok, p, n, q });
    });
  };

  // ================================================================ 2. Бастапқы ма, қайталама ма
  T.market = (root, h) => {
    const C = h.DATA.cases || [], L = { primary: "Бастапқы нарық: ақша компанияға", secondary: "Қайталама нарық: ақша басқа инвесторға" };
    choiceDrill(root, h, "market", C, Object.entries(L), (c) => c[1], (c) => `${L[c[1]]}. ${c[2]}`, 5, [
      ["Мәтінінде «биржа» сөзі бар жағдайлардың бәрін тауып, бірде-бірінде қателеспе.", (x) => x.at(/биржа/i), "Сөз алдамшы: біреуінде биржаға жаңа акция шықты, қалғандарында бұрыннан бар акция қолдан қолға өтті."],
      ["Ақшасы компанияның өзіне түскен жағдайлардың бәрін тап, артық ештеңе қоспа.", (x) => x.only("primary"), "Үшеуінің ортақ белгісі - жаңа акция. Компания оны бірінші рет сатты, сондықтан ақша да соған келді."],
      ["Кері ойын: барлық жағдайға әдейі қате жауап бер. Бір де дұрыс жауап болмасын.", (x) => x.wrong === x.ans.length, "Бәрінен бірдей қателесу үшін де ережені толық білу керек. Енді жауаптарды дұрысына қайтар."],
    ]);
  };

  // ================================================================ 3. Индекс
  T.index = (root, h) => {
    const C0 = h.DATA.cos || [];
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Индекстің компаниялары"><table class="mk-tab st-idx"><caption class="sr-only">Шартты индекстің бес компаниясы</caption>
      <thead><tr><th scope="col">Компания</th><th scope="col">Нарықтық құн, млрд ₸</th><th scope="col">Бағаның өзгерісі, %</th><th scope="col">Салмағы</th></tr></thead>
      <tbody>${C0.map(([n, cap, ch], k) => `<tr><th scope="row">${h.esc(n)}</th>${cell(h, "c" + k, `${n}: нарықтық құн, млрд ₸`, cap)}${cell(h, "d" + k, `${n}: бағаның өзгерісі, %`, ch)}<td data-wt="${k}"></td></tr>`).join("")}</tbody></table></div>${WARN}
      <div class="mk-out" aria-live="polite" style="margin-top:12px"><p class="mk-big" data-s></p><p data-m></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div>`;
    h.fillForm(root, kept(h, "index"));
    const tried = h.tries(root, "index", [
      ["Бағалардың өзгерісіне тиме: тек нарықтық құндарды ауыстырып, салмақталған индексті минусқа түсір.", (x) => x.cos.every((c, k) => c[2] === C0[k][2]) && x.I.cap < -0.005, "Бағалардың өзгерісі сол күйі, тек салмақ ауысты: бір күннің өзін индекс әрқалай суреттей алады."],
      ["Төрт компания қымбаттасын, бірақ салмақталған индекс бәрібір түссін.", (x) => x.cos.filter((c) => c[2] > 0).length >= 4 && x.I.cap < -0.005, "Индекс қымбаттағандарды санамайды: төрт өсімді бір компанияның құлауы басып кетті."],
      ["Екі индекстің айырмасы 0,1 пункттен аз, ал ең үлкен мен ең кіші өзгерістің арасы кемінде 5 пункт болсын.", (x) => Math.abs(x.I.cap - x.I.eq) < 0.1 && Math.max(...x.cos.map((c) => c[2])) - Math.min(...x.cos.map((c) => c[2])) >= 5 - 1e-9, "Ірілер мен кішілер орта есеппен бірдей қозғалса не құндары теңелсе, қай есепті алсаң да бәрібір."],
    ]);
    const read = reader(root, h, "index", Object.fromEntries(C0.flatMap(([n], k) => [["c" + k, [`${n}, құны`, 0, 1e6, { th: true }]], ["d" + k, [`${n}, өзгерісі`, -100, 1000]]])));
    live(root, () => {
      const { v, n, miss } = read(), cos = C0.map(([t], k) => [t, n["c" + k], n["d" + k]]), cap = cos.reduce((s, c) => s + c[1], 0), out = ["[data-m]", "[data-st]", "[data-r]"];
      const no = miss.length ? WAIT : cap > 0 ? "" : "Кемінде бір компанияның нарықтық құны нөлден үлкен болсын.";
      cos.forEach((c, k) => { root.querySelector(`[data-wt="${k}"]`).textContent = no ? "" : pct(c[1] / cap); });
      h.put("index", Object.assign({}, v, { done: true }));
      if (no) { root.querySelector("[data-s]").textContent = no; clear(root, out); return; }
      const I = indexMove(cos), up = cos.filter((c) => c[2] > 0).length, dn = cos.filter((c) => c[2] < 0).length, big1 = cos.slice().sort((a, b) => b[1] - a[1])[0], mv = cos.slice().sort((a, b) => Math.abs(b[1] * b[2]) - Math.abs(a[1] * a[2]))[0], d = I.cap - I.eq;
      const br = (x) => (x < 0 ? `(${nf0(x, 2)}%)` : `${nf0(x, 2)}%`);
      root.querySelector("[data-s]").innerHTML = `Құнмен салмақталған индекс: <b>${ps(I.cap, 2)}</b> · тең салмақты: <b>${ps(I.eq, 2)}</b>`;
      root.querySelector("[data-m]").textContent = !up && !dn ? "Ешқандай баға өзгерген жоқ, индекс те орнында." : I.cap > 0.005 && dn > up ? "Арзандағаны көп, бірақ индекс өсті: ол компания санын емес, өзгерістердің көлемі мен салмағын есепке алады."
        : I.cap < -0.005 && up > dn ? "Қымбаттағаны көп, бірақ индекс түсті: ол компания санын емес, өзгерістердің көлемі мен салмағын есепке алады."
          : Math.abs(d) < 0.05 ? "Екі есеп бірдей дерлік: ірі компаниялар қалғандарынан ерекше қозғалған жоқ." : d > 0 ? "Ірі компаниялар қалғандарынан жақсырақ жүрді, сондықтан құнмен салмақталған индекс жоғары." : "Ірі компаниялар қалғандарынан нашар жүрді, сондықтан құнмен салмақталған индекс төмен.";
      root.querySelector("[data-st]").innerHTML = tips([`Құнмен салмақтап: ${cos.map((c) => `${pct(c[1] / cap)} × ${br(c[2])}`).join(" + ")} = ${ps(I.cap, 2)}`, `Тең салмақпен: бес өзгерістің орташасы ${ps(I.eq, 2)}`,
        mv[1] * mv[2] ? `Индексті ең көп қозғаған: ${h.esc(mv[0])}, оның әсері ${ps(mv[1] / cap * mv[2], 2).replace("%", "")} пункт` : ""]);
      root.querySelector("[data-r]").innerHTML = checks(h, [["Бір компанияның салмағы 40%-дан аспайды", big1[1] / cap <= 0.4 + 1e-12, `Ең ірісі - ${big1[0]}, салмағы ${pct(big1[1] / cap)}: индекс осы бір компанияға тым тәуелді.`]]);
      tried({ cos, I });
    });
  };

  // ================================================================ 4. Брокер ме, алаяқ па
  T.broker = (root, h) => {
    const C = h.DATA.cases || [], F = h.DATA.flags || {};
    choiceDrill(root, h, "broker", C, [["0", "Қалыпты"], ["1", "Алаяқтық белгісі бар"]], (c) => c[1] ? "1" : "0",
      (c) => (c[1] ? `Белгілері: ${c[2].map((x) => F[x] || x).join("; ")}. ` : "") + c[3], 7, [
        ["Реттеуші аталған екі ұсыныстың қайсысы қалыпты, қайсысы күмәнді екенін ажырат.", (x) => x.at(/реттеуші/i), "Екеуінде де реттеушінің тізімі аталған, бірақ біреуінде брокер сол тізімде бар, екіншісінде жоқ."],
        ["Қалыпты ұсыныстардың бәрін тап, бірақ бірде-бір алаяқты олардың қатарына қоспа.", (x) => x.only("0"), "Қалыпты ұсыныста табысқа уәде жоқ: шығындар мен тәуекел ашық айтылады, асықтырмайды."],
        ["Дәл бір қате жібер, бірақ ол сені ақшаңнан айырмайтын қате болсын. Қалған жауаптардың бәрі дұрыс болсын.", (x) => x.wrong === 1 && x.ok === x.ans.length - 1 && x.right.every((r, k) => r === "0" || x.ans[k] === "1"), "Қалыпты ұсыныстан бас тартсаң, жоғалтатының - бір мүмкіндік. Алаяққа сенсең, бар ақшаң. Екі қатенің бағасы бірдей емес."],
      ]);
  };

  // ================================================================ 5. Толық баға
  T.fees = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "p", "Акцияның бағасы, $", 10)}${nf(h, "q", "Саны", 10)}</div>
      <div class="mk-row">${nf(h, "fx", "Бағам, ₸ / $", 500)}${nf(h, "m", "Айырбас үстемесі, %", 1, true)}</div>
      <div class="mk-row">${nf(h, "c", "Комиссия, %", "0,2", true)}${nf(h, "f", "Тіркелген ақы, ₸", 300)}</div>${WARN}
      <p class="mk-note">Сандар шартты: нақты брокердің тарифі әртүрлі. Салық бұл есепте жоқ.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-m></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, kept(h, "fees"));
    const same = (x) => Math.abs(x.m - 0.01) < 1e-9 && Math.abs(x.c - 0.002) < 1e-9 && x.f === 300;
    const tried = h.tries(root, "fees", [
      ["Үстеме (1%), комиссия (0,2%) мен тіркелген ақыға (300 ₸) тимей, шығынды төлемнің 1,3%-ынан төмен түсір.", (x) => same(x) && x.sh < 0.013, "Тіркелген ақының салмағы сома өскенде жеңілдейді, ал үстеме мен комиссия сомамен бірге өсе береді: олардан қашып құтылмайсың."],
      ["Сол тарифпен (1%, 0,2%, 300 ₸) бір акция ал, бірақ шығынсыз сату үшін бағаның 3%-дан аз өскені жетсін.", (x) => same(x) && x.q === 1 && x.be / x.P < 1.03, "Шығынның үлесін акция саны емес, салымның сомасы шешеді: бір қымбат акция алғанда ол он арзан акциядағыдан аз болуы мүмкін."],
      ["Комиссия да, тіркелген ақы да 0 болсын, сонда да шығынсыздық бағасы алған бағаңнан 5%-дан артық жоғары шықсын.", (x) => x.c === 0 && x.f === 0 && x.be / x.P > 1.05, "«Комиссия 0» тегін деген сөз емес: айырбастың үстемесі екі рет ұсталады, алғанда да, сатқанда да."],
    ]);
    const read = reader(root, h, "fees", { p: ["Акцияның бағасы", 0.01, 1e6], q: ["Саны", 1, 1e5, { int: true, th: true }], fx: ["Бағам", 0.01, 1e4], m: ["Айырбас үстемесі", 0, 10], c: ["Комиссия", 0, 5], f: ["Тіркелген ақы", 0, 1e6, { th: true }] });
    live(root, () => {
      const { v, n, miss } = read(), old = kept(h, "fees");
      if (miss.length) { root.querySelector("[data-s]").textContent = WAIT; clear(root, ["[data-m]", "[data-st]", "[data-r]"]); h.put("fees", Object.assign({}, old, v)); return; }
      const P = n.p, { q, fx, f } = n, m = n.m / 100, c = n.c / 100, R = fullCost(P, q, fx, m, c, f), over = P * q * fx * m, cost = over + R.fee, sh = cost / R.total, up = R.be / P - 1;
      const top = [["айырбас үстемесі", over], ["пайыздық комиссия", R.gross * c], ["тіркелген ақы", f]].sort((a, b) => b[1] - a[1])[0];
      root.querySelector("[data-s]").innerHTML = `Толық баға: <b>${tg(R.total)}</b> · шығынсыздық бағасы <b>${p2(R.be)}\u00a0$</b>`;
      root.querySelector("[data-m]").textContent = cost ? `Төлеген ақшаңның ${pct(sh, 2)}-ы акцияға емес, шығынға кетті: ${tg(cost)}. Ең ірі бөлігі - ${top[0]}: ${tg(top[1])}.` : "Ешқандай шығын жоқ: мұндай тариф нақты өмірде сирек, бағамның ішіне жасырылмағанын тексер.";
      root.querySelector("[data-st]").innerHTML = tips([`Доллардың саған түсетін бағасы: ${nf0(fx, 4)} ₸ × ${nf0(1 + m, 4)} = ${nf0(fx * (1 + m), 4)} ₸`, `Акциялар: ${nf0(P, 4)} $ × ${nf0(q, 0)} × ${nf0(fx * (1 + m), 4)} ₸ = ${tg(R.gross)}`, `Комиссия: ${tg(R.gross)} × ${pct(c, 3)} + ${tg(f)} = ${tg(R.fee)}`,
        cost && `Шығынсыз сату үшін баға ${p2(R.be)} $-ға дейін өсуі керек (${ps(up * 100, 1)}): сатқандағы айырбас пен комиссия қосылған, бағам өзгермейді деп алынған`]);
      root.querySelector("[data-r]").innerHTML = checks(h, [["Шығындар төлемнің 1%-ынан аспайды", sh <= 0.01, "Тіркелген ақы, үстеме мен комиссияны бөлек-бөлек өзгертіп көр: қайсысы сенің сомаңа қаттырақ әсер етеді?"]]);
      h.put("fees", Object.assign({}, v, { done: true }));
      tried({ P, q, fx, m, c, f, sh, be: R.be });
    });
  };

  // ================================================================ 6. Дивиденд
  T.div = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${nf(h, "v", "Салым, ₸", "500 000")}${WARN}${rngIn(h, "y", "Дивидендтік кірістілік", 0, 10, 0.5, 4, "%")}${rngIn(h, "g", "Бағаның жылдық өзгерісі", -5, 10, 0.5, 3, "%")}${rngIn(h, "t", "Мерзімі", 1, 40, 1, 20, " жыл")}
      <p class="mk-note">Сандар шартты: дивиденд жыл соңында төленеді деп алынған. Нақты дивиденд пен өсу тұрақсыз, салық есептелмейді.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-m></p><ol class="mk-bars" data-c></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, kept(h, "div"));
    const tried = h.tries(root, "div", [
      ["Салым (500 000 ₸), кірістілік (4%) мен өсу (3%) өзгермесін: қайта салу жұмсаудан 2 000 000 ₸ артық берсін.", (x) => x.V === 500000 && x.y === 0.04 && x.g === 0.03 && x.gain >= 2e6, "Айырма біркелкі өспейді: алғашқы жылдарда білінбейді, ең үлкен бөлігі соңғы жылдарда жиналады."],
      ["Баға жыл сайын арзандасын, бірақ дивидендті қайта салған адам бәрібір салымынан көп ақшамен шықсын.", (x) => x.g < 0 && x.L.re > x.V * 1.001, "Дивиденд бағаның арзандауынан көп болса, көбейген акция саны шығынды жабады. Бірақ нақты өмірде дивиденд тұрақты емес."],
      ["Қайта салу жұмсаудан ұтылатын жағдайды тап: кірістілік 0 болмасын.", (x) => x.y > 0 && x.gain <= -1, "Баға дивидендтен тезірек арзандаса, қайта салған ақшаң да онымен бірге кемиді: «қайта сал» деген ереже әрдайым ұтпайды."],
    ]);
    const read = reader(root, h, "div", { v: ["Салым", 1000, 1e12, { th: true }] });
    live(root, () => {
      outs(root);
      const { v, n, miss } = read(), old = kept(h, "div"), V = n.v, y = rv(v.y, 4, 0, 10) / 100, g = rv(v.g, 3, -5, 10) / 100, t = Math.round(rv(v.t, 20, 1, 40));
      if (miss.length) { root.querySelector("[data-s]").textContent = WAIT; clear(root, ["[data-m]", "[data-c]", "[data-r]"]); h.put("div", Object.assign({}, old, v)); return; }
      const rows = divPaths(V, y, g, t), L = rows[rows.length - 1], sum = L.spend + L.paid, gain = L.re - sum, mx = Math.max(L.re, sum, 1), eq = Math.abs(gain) < 1;
      root.querySelector("[data-s]").innerHTML = `Мерзімі ${t} жыл, дивидендті қайта салсаң: <b>${tg(L.re)}</b>`;
      root.querySelector("[data-m]").textContent = !y ? "Кірістілік 0: дивиденд жоқ, сондықтан екі жолдың айырмасы да жоқ." : t === 1 ? "Бір жылда екі жол тең: қайта салынған дивиденд әлі өсіп үлгерген жоқ." : eq ? "Екі жол тең шықты: баға қанша арзандаса, дивиденд сонша қосты."
        : gain > 0 ? `Қайта салу ${tg(gain)} артық берді` + (gain / sum < 0.0005 ? "." : `: жұмсаудан ${pct(gain / sum, gain / sum < 0.1 ? 1 : 0)} көп.`) : `Бұл жолы жұмсаған ұтты, айырмасы ${tg(-gain)}: баға арзандаған сайын қайта салынған ақша да кеміді.`;
      root.querySelector("[data-c]").innerHTML = bar("Жұмсасаң: акциялардың құны", tg(L.spend), L.spend, mx) + bar("Жұмсасаң: алынған дивидендтер", tg(L.paid), L.paid, mx) + bar("Жұмсасаң: барлығы", tg(sum), sum, mx) + bar("Қайта салсаң: акциялардың құны", tg(L.re), L.re, mx);
      root.querySelector("[data-r]").innerHTML = checks(h, [["Кірістілік 8%-дан аспайды", y <= 0.08, "Мұндай кірістілікті ұзақ жылдар бойы сақтау қиын: компанияның есебін мұқият қара."]]);
      h.put("div", Object.assign({}, v, { done: true }));
      tried({ V, y, g, t, L, gain });
    });
  };

  // ================================================================ 7. P/E
  T.pe = (root, h) => {
    const C0 = h.DATA.cos || [], eps = (x) => (x && Math.abs(x) < 0.01 ? (x < 0 ? "−" : "") + share(Math.abs(x) / 100).slice(0, -1) : nf0(x, 2));
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Компаниялар"><table class="mk-tab st-idx"><caption class="sr-only">Үш шартты компания</caption>
      <thead><tr><th scope="col">Компания</th><th scope="col">Баға, ₸</th><th scope="col">Таза пайда, млн ₸</th><th scope="col">Акция, млн</th><th scope="col">EPS, ₸</th><th scope="col">P/E</th></tr></thead>
      <tbody>${C0.map(([n, p, e, s], k) => `<tr><th scope="row">${h.esc(n)}</th>${cell(h, "p" + k, `${n}: баға, ₸`, p)}${cell(h, "e" + k, `${n}: таза пайда, млн ₸`, e)}${cell(h, "s" + k, `${n}: акция саны, млн`, s)}
      <td data-eps="${k}"></td><td data-pe="${k}"></td></tr>`).join("")}</tbody></table></div>${WARN}
      <div class="mk-out" aria-live="polite" style="margin-top:12px"><p class="mk-big" data-s></p><p data-m></p><ol class="mk-bars" data-c></ol></div>`;
    h.fillForm(root, kept(h, "pe"));
    const tried = h.tries(root, "pe", [
      ["Бағалардың ешқайсысына тимей, «Көк Код» акциясын P/E бойынша ең төмен қыл.", (x) => x.R.every((r, k) => r.p === C0[k][1] && (k === 1 || r.pe == null || r.pe > x.R[1].pe)) && x.R[1].pe != null, "Акциясы бәрінен қымбат, бірақ әр теңге пайдасы үшін бәрінен аз төлейсің."],
      ["«Шаңырақ Құрылыс» компаниясының таза пайдасы сол күйі (400 млн) қалсын, ал EPS кемінде екі есе өссін.", (x) => x.R[2].e === C0[2][2] && x.R[2].eps >= 2 * C0[2][2] / C0[2][3] - 1e-9, "Компания бір теңге де артық тапқан жоқ. Өз акцияларын кері сатып алып, санын азайтса, EPS осылай «өсіп» көрінеді."],
      ["«Дала Нан» акциясының P/E-ін 50-ден асыр, бірақ бағасын көтерме.", (x) => x.R[0].p <= C0[0][1] && x.R[0].pe > 50, "Жоғары P/E-нің артында үлкен үміт те, құлаған пайда да тұруы мүмкін: коэффициенттің өзі екеуін ажыратпайды."],
    ]);
    const read = reader(root, h, "pe", Object.fromEntries(C0.flatMap(([n], k) => [["p" + k, [`${n}, баға`, 0.01, 1e7, { th: true }]], ["e" + k, [`${n}, таза пайда`, -1e7, 1e7, { th: true }]], ["s" + k, [`${n}, акция саны`, 0.001, 1e6]]])));
    live(root, () => {
      const { v, n, miss } = read(), wait = (k) => ["p", "e", "s"].some((x) => Number.isNaN(n[x + k]));
      const R = C0.map(([t], k) => { const p = n["p" + k], e = n["e" + k], s = n["s" + k], eps = e / s; return { n: t, p, e, s, eps, pe: eps > 0 ? p / eps : null }; });
      R.forEach((r, k) => { root.querySelector(`[data-eps="${k}"]`).textContent = wait(k) ? "" : eps(r.eps); root.querySelector(`[data-pe="${k}"]`).textContent = wait(k) ? "" : r.pe == null ? "жоқ" : nf0(r.pe, 1); });
      h.put("pe", Object.assign({}, v, { done: true }));
      if (miss.length) { root.querySelector("[data-s]").textContent = WAIT; clear(root, ["[data-m]", "[data-c]"]); return; }
      const ok = R.filter((r) => r.pe != null).sort((a, b) => a.pe - b.pe), lo = ok[0], hi = ok[ok.length - 1], cheap = R.slice().sort((a, b) => a.p - b.p)[0], bad = R.filter((r) => r.pe == null), q = (r) => `«${h.esc(r.n)}»`;
      root.querySelector("[data-s]").innerHTML = lo ? `Ең төмен P/E: <b>${q(lo)}</b> (${nf0(lo.pe, 1)}) · бағасы ең төмен: <b>${q(cheap)}</b>` : "Үш компанияның ешқайсысында пайда жоқ: P/E есептелмейді.";
      root.querySelector("[data-m]").innerHTML = (ok.length < 2 ? "" : hi.pe - lo.pe < 0.05 ? "Пайдаға шаққанда бағалары бірдей дерлік. " : `Жылдық пайданың әр теңгесі үшін ${q(lo)} акциясында ${nf0(lo.pe, 1)} ₸, ${q(hi)} акциясында ${nf0(hi.pe, 1)} ₸ төлейсің. Айырманың себебін бұл екі сан айтпайды. ` + (ok.some((r) => r.p === cheap.p && r.pe - lo.pe < 0.05) ? "" : "Бағасы ең төмен акция пайдасына шаққанда ең арзаны емес. "))
        + (bad.length ? `Пайдасы жоқ не шығында: ${bad.map(q).join(", ")}. Мұндайда P/E-нің мағынасы жоқ, басқа көрсеткіш керек.` : "");
      // Телефонда кестенің соңғы бағаны сыртта қалады: P/E осы жерде де көрінеді
      root.querySelector("[data-c]").innerHTML = ok.map((r) => bar(`P/E: ${q(r)}`, nf0(r.pe, 1), r.pe, hi.pe)).join("");
      tried({ R });
    });
  };

  // ================================================================ 8. Себет
  T.basket = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${rngIn(h, "n", "Портфельдегі акция саны", 1, 30, 1, 1, "")}${rngIn(h, "y", "Мерзімі", 1, 30, 1, 10, " жыл")}
      <div class="mk-row" style="margin:12px 0"><button type="button" class="btn secondary" data-n="1">1 акция</button><button type="button" class="btn secondary" data-n="5">5 акция</button><button type="button" class="btn secondary" data-n="20">20 акция</button></div>
      <p class="mk-note">Модель шартты: орта табыс жылына 7%, бүкіл нарықтың тербелісі 16%, жеке компанияның қосымша тербелісі 32%, жылына 1% ықтималдықпен банкрот. Инвестор саны 1 000, әрқайсысы 100-ден салды.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-m></p><ol class="mk-bars" data-c></ol><ul class="mk-res" data-r></ul></div></div>`;
    const raw = h.get("basket", null), st = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}, sim = memo((n, y) => basketSim(n, y, 1000, 71));
    h.fillForm(root, kept(h, "basket"));
    const tried = h.tries(root, "basket", [
      ["10 жылдық мерзімде «Ең нашар 10%» жолағы 50-ден төмен түспейтін ең аз акция санын тап.", (x) => x.y === 10 && x.n > 1 && x.S.p10 >= 50 && sim(x.n - 1, 10).p10 < 50, "Тәуекелдің үлкен бөлігі алғашқы бірнеше компаниямен-ақ кетеді, кейін әр жаңа акцияның көмегі кішірейе береді."],
      ["Акция санын 30-ға жеткіз де, шығынға шыққандар бәрібір үштен бірден асатын мерзімді тап.", (x) => x.n === 30 && x.S.loss > 1 / 3, "Отыз компания да бірге арзандайтын жылдар болады: қысқа мерзімде компания санының көптігі одан қорғамайды."],
      ["Жалғыз акцияда шығынға шыққандар 60%-дан асатын мерзімді тап.", (x) => x.n === 1 && x.S.loss > 0.6, "Уақыт жалғыз акцияны емдемейді: жыл өткен сайын банкрот болу не қатты құлау қаупі жиналады."],
    ]);
    const draw = () => {
      outs(root);
      const v = h.readForm(root), n = Math.round(rv(v.n, 1, 1, 30)), y = Math.round(rv(v.y, 10, 1, 30)), S = sim(n, y), mx = Math.max(S.p90, 100), k = S.p90 / S.p10, times = nf0(k < 10 ? Math.floor(k * 10) / 10 : Math.floor(k), 1), f = (x) => nf0(x, x < 10 ? 1 : 0);
      root.querySelector("[data-s]").innerHTML = `${n} акция, ${y} жыл: шығынға шыққандар <b>${pct(S.loss, 0)}</b>`;
      root.querySelector("[data-m]").textContent = S.p10 < 1 ? "Ең нашар 10% салымын түгел дерлік жоғалтты, ал сәті түскендер бірнеше есе байыды: мұнда бәрін бір компанияның тағдыры шешеді."
        : `Сәті түскендердің нәтижесі сәтсіздердікінен кемінде ${times} есе үлкен` + (k > 15 ? ": бәрін дерлік сәттілік шешіп тұр." : S.p10 >= 100 ? ". Осы модельде шығынға шыққандар 10%-дан аспайды, бірақ бұл - кепіл емес." : k > 5 ? (n < 5 ? ": компания аз, бір сәтсіздік бүкіл портфельді өзгертеді." : ": компания саны тәуекелді азайтты, бірақ шашырау әлі үлкен.") : n < 5 ? ": мерзім қысқа, айырма әлі ашылып үлгерген жоқ." : ": нәтижелер бір-біріне жақындады, дегенмен шығынға шыққандар бар.");
      root.querySelector("[data-c]").innerHTML = bar("Ең нашар 10%: ең көп дегенде", f(S.p10), S.p10, mx) + bar("Ортадағы инвестор (медиана)", f(S.med), S.med, mx) + bar("Ең жақсы 10%: ең аз дегенде", f(S.p90), S.p90, mx) + bar("Бастапқы сома", "100", 100, mx);
      root.querySelector("[data-r]").innerHTML = checks(h, [["Ең нашар 10%-дың шегі салымның жартысынан төмен түспеді", S.p10 >= 50, "Акция санын не мерзімді өзгертіп, шектің қалай жылжитынын байқа."]]);
      const was = Array.isArray(st.tried) ? st.tried : [];
      st.tried = was.includes(n) ? was : was.concat(n).slice(-30);
      h.put("basket", Object.assign({}, v, { tried: st.tried, done: st.tried.some((x) => x === 1) && st.tried.some((x) => x >= 20) }));
      tried({ n, y, S });
    };
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-n]"); if (b) { root.querySelector("[name=n]").value = b.dataset.n; draw(); } });
    live(root, draw);
  };

  // ================================================================ 9. Мерзім
  T.horizon = (root, h) => {
    const FEE = 0.003;
    root.innerHTML = `<div class="mk-grid2"><div>${rngIn(h, "mu", "Орта жылдық табыс", 0, 12, 0.5, 7, "%")}${rngIn(h, "sd", "Жылдық тербеліс", 5, 40, 1, 18, "%")}${rngIn(h, "k", "Жылына мәміле саны", 0, 200, 5, 0, "")}
      <p class="mk-note">Әр мәміле портфельдің 0,3%-ын алады деп есептеледі (комиссия мен спред). Модель шартты: 2 000 инвестор, нақты нарықтың болжамы емес.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-m></p><ol class="mk-bars" data-c></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, kept(h, "horizon"));
    const Y = [1, 3, 5, 10, 20], sim = memo((mu, sd, k) => horizonLoss(mu / 100, sd / 100, k, FEE, Y, 2000, 83));
    const tried = h.tries(root, "horizon", [
      ["Табыс (7%) пен тербеліске (18%) тимей, 20 жылдағы шығынға шығу ықтималдығын 1 жылдағыдан асыр.", (x) => x.mu === 7 && x.sd === 18 && x.L[20] > x.L[1], "Сауда шығыны орта табыстың басым бөлігін не бәрін алды: енді уақыт саған қарсы жұмыс істейді."],
      ["Мәміле саны 0 болсын. 20 жылдан кейін де әр үшінші инвестор шығында қалатын нарық тап.", (x) => x.k === 0 && Math.round(x.L[20] * 100) >= 33, "«Ұзақ ұстасаң болды» деген ереже шартты: тербеліс тым күшті не табыс тым аз болса, 20 жыл да жетпейді."],
      ["Жылына кемінде 10 мәміле жаса, бірақ 10 жылда шығынға шығу ықтималдығы 18%-дан аспасын.", (x) => x.k >= 10 && Math.round(x.L[10] * 100) <= 18, "Мәміленің шығынын жабу үшін нарықтың өзін жақсартуға тура келді. Нақты өмірде нарықты таңдай алмайсың, мәміле санын таңдайсың."],
    ]);
    live(root, () => {
      outs(root);
      const v = h.readForm(root), mu = rv(v.mu, 7, 0, 12), sd = rv(v.sd, 18, 5, 40), k = Math.round(rv(v.k, 0, 0, 200)), L = sim(mu, sd, k), cost = 1 - (1 - FEE) ** k, less = L[20] < L[1], pp = (x) => (x < 0.001 ? "&lt;0,1%" : x > 0.999 ? "&gt;99,9%" : pct(x, x < 0.01 || x > 0.99 ? 1 : 0));
      root.querySelector("[data-s]").innerHTML = `Шығынға шығу ықтималдығы: 1 жылда <b>${pp(L[1])}</b>, 10 жылда <b>${pp(L[10])}</b>`;
      root.querySelector("[data-m]").textContent = k ? `Сауда жылына портфельдің ${pct(cost)}-ын алады, ал орта табыс ${nf0(mu)}%: ` + (less ? "артылғанын уақыт жинап үлгереді." : cost * 100 >= mu ? "уақыт жинайтын ештеңе қалмады." : "артылған аз өсімді тербеліс жеп қояды.")
        : !mu ? "Орта табыс 0%: уақыт жинайтын ештеңе жоқ, қалғанын тербеліс шешеді." : less ? "Сауда шығыны жоқ: орта табыс жылдар бойы жиналып, тербелістен алшақтайды." : "Сауда шығыны жоқ, бірақ ұзақ мерзім бәрібір көмектеспеді: тербелісі күшті, табысы аз нарық.";
      root.querySelector("[data-c]").innerHTML = Y.map((y) => bar(`${y} жыл`, pp(L[y]), L[y], 1)).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["20 жылда ықтималдық 1 жылдағыдан төмен", less, k && cost * 100 >= mu ? "Жиі сауда орта табысты түгел алып тұр: мәміле санын азайт." : "Орта табысты, тербелісті не мәміле санын өзгертіп көр: қайсысы бұл белгіні қайтарады?"],
        ["Сауданың жылдық шығыны орта табыстан аспайды", cost * 100 <= mu, "Мәміле тым көп: портфель өссе де, өсімі шығынға кетеді."],
      ]);
      h.put("horizon", Object.assign({}, v, { done: true }));
      tried({ mu, sd, k, L });
    });
  };

  // ================================================================ 10. Инвестор жоспары
  const IP = [["goal", "Мақсат: не үшін", "Пәтерге алғашқы жарнаның бір бөлігі", "text"], ["yrs", "Мерзімі, жыл", "10", "number"],
    ["mon", "Ай сайын, ₸", "20 000", "number"], ["share", "Акцияның үлесі, %", "70", "number"], ["how", "Тәсіл және әртараптандыру", "Әртараптандырылған индекстік қор; қалғаны тәуекелі төмен құралда", "area"],
    ["fall", "Нарық 20% түскенде ережем", "Сатпаймын, ай сайынғы соманы өзгертпеймін, жоспарды қайта оқимын", "area"], ["rev", "Қашан қараймын", "Жылына бір рет, қаңтарда", "text"]];
  // Ережедегі өз саны: цифрмен не сөзбен («30 күн», «үш ай»). Нарықтың 20%-ы саналмайды: ол өрістің атында тұр
  const ownNum = (t) => /(?<![\p{L}\d])(?:\d+(?:[.,]\d+)?|бір|екі|үш|төрт|бес|алты|жеті|сегіз|тоғыз|он|жиырма|отыз|қырық|елу|алпыс|жетпіс|сексен|тоқсан|жүз|жарты)[\s-]*(?:%|₸|(?:күн|апта|ай|жыл|пайыз|теңге|мың|млн|сағат|рет))/iu.test(t.replace(/(?<![\d-])20\s*(?:%|пайыз)|жиырма\s+пайыз/giu, " "));
  const CK = ["cush", "debt", "lic"];
  T.iplan = (root, h) => {
    const vague = h.DATA.vague || [], tx = (x) => String(x || "").trim();
    root.innerHTML = `<div class="mk-grid2"><div><p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Мысалды толтыру (Дәуреннің жоспары)</button></p><p class="mk-note" data-m role="status">Мысал тек бос өрістерге жазылады: өз мәтінің өшпейді.</p>
      ${IP.map(([k, t, ph, ty]) => h.field(k, t, ph, ty)).join("")}
      <fieldset class="mk-cks"><legend>Негіз</legend><label class="mk-opt"><input type="checkbox" name="cush"> <span>Қаржы жастығы (3-6 айлық шығын) бөлек бар</span></label>
      <label class="mk-opt"><input type="checkbox" name="debt"> <span>Жоғары пайызды қарыз жоқ</span></label>
      <label class="mk-opt"><input type="checkbox" name="lic"> <span>Брокердің лицензиясын реттеушінің ресми тізімінен тексеремін</span></label></fieldset></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-sum></p><ul class="mk-res" data-r></ul><div class="tr-plan" data-o style="overflow-wrap:anywhere"></div>
      <p class="mk-qa"><button type="button" class="btn secondary" data-copy>Көшіру</button> <button type="button" class="btn secondary" data-print>Басып шығару</button></p></div></div>`;
    h.fillForm(root, kept(h, "iplan"));
    const tried = h.tries(root, "iplan", [
      ["Айына 5 000 ₸-ден асырма, бірақ өзің салған ақша 1\u00a0млн\u00a0₸-ге жететін мерзімді тап.", (x) => x.mon > 0 && x.mon <= 5000 && x.yrs > 0 && x.yrs <= 60 && x.mon * 12 * x.yrs >= 1e6, "Бұл есепте табыс жоқ, тек тәртіп пен уақыт бар. Шағын соманың мәні ұзақтығында."],
      ["Құлау ережеңе өз саныңды қос (20%-дан бөлек): неше күн, неше ай не қанша пайыз? Бұлыңғыр сөз болмасын.", (x) => ownNum(x.fall) && !x.bad.length, "«Біраз күтемін» дегенді қорқыныш өзгертіп жібереді, ал саны бар ережені орындадың ба, жоқ па - бірден көрінеді."],
      ["Ақша 5 жылдан ерте керек болсын, сонда да құралдың барлық белгісі ✓ болып шықсын.", (x) => x.all && x.yrs < 5, "Акция үлесі 0% болған жоспар да - толыққанды жоспар: ол жақында керек ақшаны нарықтың құлауынан сақтайды."],
    ]);
    let text = "";
    // «30 күннен кейін», «25%-дан көп» - нақты шарт, бұлыңғыр сөз емес
    const vg = (s, skip) => { const w = tx(s).toLowerCase().replace(/(?:дан|ден|тан|тен|нан|нен)\s+(?:кейін|көп|аз)(?!\p{L})/gu, " ").match(/\p{L}+/gu) || []; return vague.filter((x) => w.includes(x) && !(skip || []).includes(x)); };
    const draw = () => {
      const v = h.readForm(root), yrs = strict(v.yrs), mon = strict(v.mon, true), sh = strict(v.share), badF = vg(v.fall), badR = vg(v.rev), badH = vg(v.how, ["көп", "аз"]), filled = IP.filter(([k]) => tx(v[k])).length, any = filled || CK.some((k) => v[k]);
      const yOk = yrs > 0 && yrs <= 60, mOk = mon >= 0 && mon <= 1e9, sOk = sh >= 0 && sh <= 100;
      const res = [
        ["Барлық 7 тармақ толтырылды", filled === IP.length, "Бос тармақ - шешімді сол сәттегі көңіл күй қабылдайтын жер."],
        ["Мерзімі, сома және үлес дұрыс санмен жазылған", yOk && mOk && sOk, "Мерзімі 60 жылға дейін, ай сайынғы сома нөлден кем емес, үлес 0-100% болсын."],
        ["Мерзім мен акция үлесі үйлеседі", yOk && sOk && (yrs >= 5 || sh === 0), "Акция кемінде 5 жыл қозғамайтын ақшаға сай келеді. Не мерзімді, не акция үлесін өзгерт."],
        ["Қаржы жастығы бар және жоғары пайызды қарыз жоқ", !!v.cush && !!v.debt, "Алдымен жастық пен қарыз (Қаржылық сауаттылық академиясы)."],
        ["Нарық құлағандағы ереже мен қарау уақыты нақты", h.words(v.fall) >= 2 && !badF.length && tx(v.rev) !== "" && !badR.length, badF.length || badR.length ? `Ауыстыр: ${badF.concat(badR).join(", ")}. Басқа адам да дәл солай орындай алатындай жаз.` : "Нарық 20% түскенде не істейтініңді және жоспарды қашан қарайтыныңды жаз."],
        ["Тәсіл нақты жазылған", h.words(v.how) >= 2 && !badH.length, badH.length ? `Ауыстыр: ${badH.join(", ")}.` : "Ақшаны неге және қалай бөлетініңді жаз: қор ма, бірнеше компания ма, қалғаны қайда?"],
        ["Брокердің лицензиясын тексеремін", !!v.lic, "Лицензияны компанияның сөзінен емес, реттеушінің ресми тізімінен тексер."],
      ], good = res.filter((x) => x[1]).length, all = good === res.length;
      const unit = { yrs: [yrs, (x) => `${nf0(x)} жыл`, yOk], mon: [mon, tg, mOk], share: [sh, (x) => `${nf0(x, 2)}%`, sOk] };
      Object.entries(unit).forEach(([k, u]) => { const f = root.querySelector(`[name=${k}]`); if (tx(v[k]) && !u[2]) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid"); });
      root.querySelector("[data-s]").innerHTML = !any ? "Жоспар әлі бос. Мысалды толтырып көр не бірден өз мақсатыңды жаз." : `Белгілер: <b>${good} / ${res.length}</b>. ` + (all ? "Жоспар дайын: оны нарық тыныш кезде сақтап қой." : "✗ тұрған тармақтарды толықтыр.");
      root.querySelector("[data-sum]").textContent = yOk && mOk && sOk && mon > 0 ? `Айына ${tg(mon * sh / 100)} акцияға, ${tg(mon * (1 - sh / 100))} тәуекелі төмен құралға. Осы мерзімде өзің салатын ақша: ${tg(mon * 12 * yrs)} (табыс та, шығын да қосылмаған).` : "";
      root.querySelector("[data-r]").innerHTML = any ? checks(h, res) : "";
      const lab = { yrs: "Мерзімі", mon: "Ай сайын", share: "Акцияның үлесі" };
      const lines = IP.filter(([k]) => tx(v[k])).map(([k, t]) => [lab[k] || t, unit[k] && unit[k][2] ? unit[k][1](unit[k][0]) : tx(v[k])]);
      if (any) lines.push(["Негіз", [v.cush ? "жастық бар" : "жастық жоқ", v.debt ? "қымбат қарыз жоқ" : "қымбат қарыз бар не тексерілмеген", v.lic ? "лицензияны тексеремін" : "лицензия туралы ереже жоқ"].join("; ")]);
      root.querySelector("[data-o]").innerHTML = "<h3>Инвестор жоспары</h3>" + (any ? `<dl>${lines.map(([k, x]) => `<dt>${h.esc(k)}</dt><dd>${h.esc(x)}</dd>`).join("")}</dl>` : "<p>Жоспар осында құрастырылады.</p>") + `<p class="mk-note">Бұл - білім беру, қаржылық кеңес емес.</p>`;
      text = "Инвестор жоспары\n" + lines.map(([k, x]) => `${k}: ${x}`).join("\n");
      h.put("iplan", Object.assign({}, v, { ok: all }));
      tried({ yrs, mon, sh, fall: tx(v.fall), bad: badF, all });
    };
    root.querySelector("[data-ex]").addEventListener("click", () => {
      const v = h.readForm(root), o = {}; let had = 0;
      IP.forEach(([k, , ph]) => { if (tx(v[k])) had++; else o[k] = ph; });
      if (!had && !CK.some((k) => v[k])) CK.forEach((k) => { o[k] = true; });   // негіз туралы белгіні оқушының орнына қоймаймыз
      h.fillForm(root, o);
      root.querySelector("[data-m]").textContent = had === IP.length ? "Барлық өріс толы: мысал ештеңені өзгертпеді." : had ? "Мысал тек бос өрістерге жазылды." : "Мысал толтырылды. Енді әр тармақты өз жоспарыңа ауыстыр.";
      draw();
    });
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
