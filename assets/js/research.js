/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Ғылыми зерттеу академиясының 12 құралы (tools/academy/research.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Зерттеу паспортын» белгілейді.
   Есептер нақты формулалармен: Кокрен (іріктеме көлемі), сипаттамалық статистика (SD n-1, квартильдер 7-түр, Тьюки шекаралары),
   Уэлч t-тесті (p-мән толық емес бета-функциямен), Коэннің d-сы. Кездейсоқ бөлу тұқымды (mulberry32), сондықтан қайталанады.
   Барлық есеп браузерде, дерек ешқайда жіберілмейді. */
(function () {
  "use strict";
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/\s/g, "")); return isFinite(x) ? x : d; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const f2 = (x) => String(+(+x).toFixed(2)).replace(".", ",");   // оқырманға шығатын бөлшек: үтірмен
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const tokens = (s) => String(s || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const lines = (s) => String(s || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const list = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);

  // ---------------------------------------------------------------- статистика
  // Үтірдің екі мағынасы: «16,7 14,2» - ондық бөлшек (сандарды бос орын, «;» не жаңа жол бөледі), «12, 15, 18» мен «12,15,18» - тізім.
  function parseNums(s) {
    const t = String(s || "").replace(/^[\s,;]+|[\s,;]+$/g, ""), dec = /[\s;]/.test(t);
    return t.split(/[\s;]+/).map((x) => x.replace(/^,+|,+$/g, ""))
      .flatMap((x) => (dec && /^[-+]?\d+,\d+$/.test(x) ? [x.replace(",", ".")] : x.split(",")))
      .filter((x) => /^[-+]?\d+(\.\d+)?$/.test(x)).map(Number);
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const variance = (a) => { const m = mean(a); return a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1); };
  function quant(sorted, p) {   // 7-түр (Excel, R әдепкі): h = (n - 1) p
    const hh = (sorted.length - 1) * p, lo = Math.floor(hh);
    return lo + 1 < sorted.length ? sorted[lo] + (hh - lo) * (sorted[lo + 1] - sorted[lo]) : sorted[lo];
  }
  function describe(a) {
    const s = a.slice().sort((x, y) => x - y), n = s.length;
    if (!n) return null;
    const q1 = quant(s, 0.25), q3 = quant(s, 0.75), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
    return { n, mean: mean(s), med: quant(s, 0.5), sd: n > 1 ? Math.sqrt(variance(s)) : 0, min: s[0], max: s[n - 1], q1, q3, iqr, lo, hi, out: s.filter((x) => x < lo || x > hi), sorted: s };
  }
  // ln Γ(x) (Ланцош) және регуляризацияланған толық емес бета-функция (үздіксіз бөлшек)
  function lgamma(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5, s = 1.000000000190015;
    t -= (x + 0.5) * Math.log(t);
    for (const v of c) s += v / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function betacf(a, b, x) {
    const TINY = 1e-300, qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < TINY) d = TINY;
    d = 1 / d;
    let hh = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d; hh *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      const del = d * c;
      hh *= del;
      if (Math.abs(del - 1) < 3e-14) break;
    }
    return hh;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const pT = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5);   // екі жақты p-мән
  function tCrit(df, alpha) {   // pT(t) = alpha болатын t (екіге бөлу әдісі)
    let lo = 0, hi = 1000;
    for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (pT(mid, df) > alpha) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  function welch(a, b) {
    const na = a.length, nb = b.length;
    if (na < 2 || nb < 2) return null;
    const ma = mean(a), mb = mean(b), va = variance(a), vb = variance(b), sa = va / na, sb = vb / nb, se = Math.sqrt(sa + sb);
    if (!se) return null;
    const t = (ma - mb) / se, df = (sa + sb) * (sa + sb) / (sa * sa / (na - 1) + sb * sb / (nb - 1));
    const sp = Math.sqrt(((na - 1) * va + (nb - 1) * vb) / (na + nb - 2)), tc = tCrit(df, 0.05);
    return { na, nb, ma, mb, sda: Math.sqrt(va), sdb: Math.sqrt(vb), diff: ma - mb, se, t, df, p: pT(Math.abs(t), df), d: sp ? (ma - mb) / sp : 0, lo: ma - mb - tc * se, hi: ma - mb + tc * se };
  }
  const fp = (p) => (p < 0.001 ? "p < 0,001" : `p = ${p.toFixed(3).replace(".", ",")}`);

  // Тұқымды кездейсоқ сандар (mulberry32) және Фишер-Йейтс араластыруы
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(arr, seed) {
    const r = rng(seed), a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function niceStep(raw) {
    if (!(raw > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }

  // ================================================================ 1. Зерттеу сұрағы
  T.rq = (root, h) => {
    const D = h.DATA, FI = D.finer || [];
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("q", "Зерттеу сұрағың", "Үзілісте 10 минут желдету 10-сынып оқушыларының зейін тестіндегі дұрыс жауап санына әсер ете ме?", "area")}
      <fieldset class="mk-hq"><legend>FINER: сұрағың қай шартқа сай?</legend>${FI.map(([k, t]) => `<label class="mk-chk"><input type="checkbox" name="${k}"> ${h.esc(t)}</label>`).join("")}</fieldset></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-t></p><ul class="mk-res" data-r></ul><p class="mk-note" data-n></p></div></div>`;
    h.fillForm(root, h.get("rq", null));
    const HINT = { causal: "Себеп-салдар сұрағына эксперимент керек: бақылау тобы мен кездейсоқ бөлу (5-сабақ).", compare: "Екі топты салыстыру: орталар мен t-тест (9-сабақ).",
      relation: "Байланыс: нүктелі график. Есте сақта: байланыс себепті дәлелдемейді.", descr: "Сипаттау: сауалнама мен сипаттамалық статистика (7-8-сабақ)." };
    const draw = () => {
      const v = h.readForm(root), q = String(v.q || "").trim(), tk = tokens(q), low = q.toLowerCase(), n = h.words(q);
      const vague = (D.vague || []).filter((w) => tk.some((t) => t.startsWith(w)));
      const type = (D.types || []).find(([, , ws]) => ws.some((w) => low.includes(w)));
      const fin = FI.filter(([k]) => v[k]).length;
      root.querySelector("[data-s]").innerHTML = `FINER: <b>${fin} / ${FI.length}</b>`;
      root.querySelector("[data-t]").innerHTML = q ? `Сұрақтың түрі: <b>${type ? h.esc(type[1]) : "анықталмады"}</b>` : "Сұрағыңды жаз.";
      root.querySelector("[data-n]").textContent = type ? HINT[type[0]] || "" : "";
      const res = [
        ["Сұрақ белгісімен аяқталады", /[?？]$/.test(q), "Тақырып емес, сұрақ жаз: соңында «?» болсын."],
        ["Ұзындығы 8-30 сөз", n >= 8 && n <= 30, n < 8 ? "Тым қысқа: кім, не және немен өлшенетінін қос." : "Тым ұзын: бір сұрақта бір ой болсын."],
        ["Бұлыңғыр сөз жоқ", !vague.length, `Өлшенетін нәрсемен ауыстыр: ${vague.join(", ")}.`],
        ["Өлшем бар (сан, балл, уақыт, үлес)", /\d|сан|балл|бал[ыі]|уақыт|пайыз|%|минут|секунд|score|time|number|rate/i.test(q), "Нәтиже немен өлшенетінін жаз: «дұрыс жауап саны», «минут», «пайыз»."],
        ["Сұрақтың түрі анықталды", !!type, "«әсер ете ме», «айырма бар ма», «байланыс бар ма» не «қанша» деп сұра."],
      ];
      root.querySelector("[data-r]").innerHTML = q ? checks(h, res) : "";
      h.put("rq", Object.assign({}, v, { score: q ? fin : 0, ok: !!q && res.every((x) => x[1]) }));
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 2. Іздеу сұрауы
  T.search = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("c1", "1-ұғым және синонимдері (үтірмен)", "желдету, ventilation, air quality, CO2")}
      ${h.field("c2", "2-ұғым", "зейін, attention, concentration")}${h.field("c3", "3-ұғым (міндетті емес)", "school, classroom")}
      <div class="mk-row">${h.field("ex", "Алып тастау (үтірмен)", "covid")}${h.field("yr", "Осы жылдан бастап", "2015", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><pre class="mk-pre" data-q tabindex="0" aria-label="Іздеу сұрауы"></pre>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button><a class="btn secondary" data-go target="_blank" rel="noopener noreferrer">Google Scholar-да ашу</a></div>
      <ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("search", null));
    let q = "";
    const term = (t) => (/\s/.test(t) ? `"${t.replace(/"/g, "")}"` : t);
    const draw = () => {
      const v = h.readForm(root), groups = ["c1", "c2", "c3"].map((k) => list(v[k])).filter((g) => g.length);
      const parts = groups.map((g) => (g.length > 1 ? `(${g.map(term).join(" OR ")})` : term(g[0])));
      q = parts.join(" AND ") + list(v.ex).map((t) => ` -${term(t)}`).join("");
      const yr = Math.round(num(v.yr, 0)), nw = q.split(/\s+/).filter((w) => w && !/^(AND|OR)$/.test(w.replace(/[()]/g, ""))).length;
      root.querySelector("[data-q]").textContent = q || "Ұғымдарды жаз: сұрау осында құрастырылады.";
      root.querySelector("[data-s]").innerHTML = `Ұғымдар: <b>${groups.length}</b>, синонимдер: <b>${groups.reduce((s, g) => s + g.length, 0)}</b>`;
      const go = root.querySelector("[data-go]");
      go.href = "https://scholar.google.com/scholar?q=" + encodeURIComponent(q) + (yr > 1900 ? `&as_ylo=${yr}` : "");
      go.hidden = !q;
      const res = [
        ["Кемінде екі ұғым (AND)", groups.length >= 2, "Сұрағыңды 2-3 ұғымға бөл: не әсер етеді және неге әсер етеді."],
        ["Әр ұғымда кемінде екі синоним (OR)", groups.length > 0 && groups.every((g) => g.length >= 2), "Синоним қос, әсіресе ағылшынша."],
        ["Ағылшынша термин бар", /[a-z]/i.test(groups.flat().join(" ")), "Ғылыми мақалалардың көбі ағылшын тілінде: ventilation, attention."],
        ["Сұрау 32 сөзден аспайды", nw <= 32, "Google сұраудағы 32 сөзге дейін ескереді: синонимдерді азайт."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("search", Object.assign({}, v, { q, n: groups.length }));
    };
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => q);
    draw();
  };

  // ================================================================ 3. CRAAP
  T.craap = (root, h) => {
    const C = h.DATA.c || [];
    const sel = (k) => `<select name="${k}">${[1, 2, 3, 4, 5].map((x) => `<option value="${x}"${x === 3 ? " selected" : ""}>${x}</option>`).join("")}</select>`;
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("t", "Дереккөз (атауы не сілтемесі)", "Желдету мен зейін туралы журнал мақаласы")}
      ${C.map(([k, t, en, q]) => `<label class="mk-f"><span>${h.esc(t)} <span lang="en">(${h.esc(en)})</span>: ${h.esc(q)}</span>${sel(k)}</label>`).join("")}
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-add>Тізімге қосу</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-v></p><p class="mk-note" data-m></p><h3 class="mk-tone-h">Бағаланған дереккөздер</h3><ol class="mk-wl" data-l></ol></div></div>`;
    const st = h.get("craap", null) || {};
    let L = Array.isArray(st.list) ? st.list.slice(0, 20) : [];
    h.fillForm(root, st.draft);
    const verdict = (s) => (s >= 20 ? "Сенімді: дәлел ретінде қолдануға болады." : s >= 13 ? "Сақтықпен: басқа дереккөзбен тексер." : "Дәлел ретінде қолданба.");
    const score = () => { const v = h.readForm(root); return C.reduce((s, [k]) => s + clamp(Math.round(num(v[k], 3)), 1, 5), 0); };
    const save = () => h.put("craap", { list: L, draft: h.readForm(root) });
    const draw = () => {
      const s = score();
      root.querySelector("[data-s]").innerHTML = `CRAAP: <b>${s} / ${C.length * 5}</b>`;
      root.querySelector("[data-v]").textContent = verdict(s);
      root.querySelector("[data-l]").innerHTML = L.length ? L.map((x, i) => `<li><span>${h.esc(x.t)}: <b>${x.s} / 25</b></span><button type="button" class="mk-x" data-del="${i}" aria-label="${h.esc(x.t)}: алып тастау">×</button></li>`).join("") : "<li><span>Әзірге бос.</span></li>";
      save();
    };
    root.addEventListener("input", (e) => { if (e.target.name) { root.querySelector("[data-m]").textContent = ""; draw(); } });
    root.addEventListener("change", (e) => { if (e.target.tagName === "SELECT") draw(); });
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { L.splice(+d.dataset.del, 1); draw(); return; }
      if (!e.target.closest("[data-add]")) return;
      const t = String(h.readForm(root).t || "").trim(), m = root.querySelector("[data-m]");
      if (!t) { m.textContent = "Дереккөздің атауын жаз."; return; }
      if (L.length >= 20) { m.textContent = "Тізімде 20 дереккөз: біреуін алып таста."; return; }
      L.push({ t, s: score() }); m.textContent = `Қосылды: ${t}.`; draw();
    });
    draw();
  };

  // ================================================================ 4. Гипотеза
  T.hypo = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("iv", "Тәуелсіз айнымалы: сен не өзгертесің (Егер ...)", "үзілісте 10 минут желдетсе")}
      ${h.field("dv", "Тәуелді айнымалы: не өлшейсің", "зейін тестіндегі дұрыс жауап саны")}
      <label class="mk-f"><span>Болжам бағыты</span><select name="dir"><option value="up">артады</option><option value="down">азаяды</option><option value="diff">өзгереді</option></select></label>
      ${h.field("why", "Себебі", "ауадағы CO2 азаяды")}${h.field("ctrl", "Бақыланатын айнымалылар (үтірмен)", "тест уақыты, тапсырма түрі, сынып")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-pitch" data-h1></p><p class="mk-pitch" data-h0></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("hypo", null));
    const DIR = { up: "артады", down: "азаяды", diff: "өзгереді" };
    const draw = () => {
      const v = h.readForm(root), iv = String(v.iv || "").trim(), dv = String(v.dv || "").trim(), why = String(v.why || "").trim(), ctrl = list(v.ctrl);
      const h1 = iv && dv ? `Егер ${iv}, онда ${dv} ${DIR[v.dir] || DIR.up}${why ? `, себебі ${why}` : ""}.` : "";
      const h0 = iv && dv ? `Тәуелсіз айнымалы («${iv}») тәуелді айнымалыға («${dv}») әсер етпейді: топтардың айырмасы кездейсоқтықтан.` : "";
      root.querySelector("[data-h1]").innerHTML = h1 ? `<b>H1:</b> ${h.esc(h1)}` : "Айнымалыларды толтыр: гипотеза осында құрастырылады.";
      root.querySelector("[data-h0]").innerHTML = h0 ? `<b>H0:</b> ${h.esc(h0)}` : "";
      const res = [
        ["Тәуелсіз айнымалы жазылған", !!iv, "Сен не өзгертесің?"],
        ["Тәуелді айнымалы санмен өлшенеді", /\d|сан|балл|бал[ыі]|уақыт|пайыз|%|минут|секунд|см|кг|score|time|number/i.test(dv), "Өлшемін жаз: «дұрыс жауап саны», «секунд», «пайыз»."],
        ["Екі айнымалы әр түрлі", !!iv && iv.toLowerCase() !== dv.toLowerCase(), "Өзгертетін нәрсе мен өлшейтін нәрсе бөлек болсын."],
        ["Себебі жазылған", !!why, "Неге солай болады деп ойлайсың? Әдебиеттен дәлел тап."],
        ["Кемінде екі бақыланатын айнымалы", ctrl.length >= 2, "Нәтижеге тағы не әсер етуі мүмкін? Оны тұрақты ұста."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("hypo", Object.assign({}, v, { h1, ok: res.every((x) => x[1]) }));
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 5. Кездейсоқ бөлу және этика
  T.groups = (root, h) => {
    const ETH = h.DATA.ethics || [];
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("ids", "Қатысушылардың коды (әр жолға біреу)", "Қ1\nҚ2\nҚ3", "area")}
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Топ саны</span><select name="k"><option>2</option><option>3</option><option>4</option></select></label>
      <label class="mk-f mk-f-s"><span>Бастапқы сан (seed)</span><input type="number" name="seed" min="1" max="999999" value="2024"></label></div>
      <div class="mk-row"><button type="button" class="btn secondary" data-ex>Мысал: 24 код</button><button type="button" class="btn secondary" data-new>Жаңа бастапқы сан</button></div>
      <fieldset class="mk-hq"><legend>Этика: алты талап</legend>${ETH.map(([k, t]) => `<label class="mk-chk"><input type="checkbox" name="e_${k}"> ${h.esc(t)}</label>`).join("")}</fieldset></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><div class="mk-grp" data-g></div><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("groups", null));
    const draw = () => {
      const v = h.readForm(root), ids = [...new Set(lines(v.ids))].slice(0, 200), k = clamp(Math.round(num(v.k, 2)), 2, 4), seed = clamp(Math.round(num(v.seed, 2024)), 1, 999999);
      const G = Array.from({ length: k }, () => []);
      shuffle(ids, seed).forEach((x, i) => G[i % k].push(x));
      root.querySelector("[data-s]").innerHTML = ids.length ? `<b>${ids.length}</b> қатысушы, <b>${k}</b> топ, бастапқы сан <b>${seed}</b>` : "Қатысушылардың кодын жаз.";
      root.querySelector("[data-g]").innerHTML = ids.length ? G.map((g, i) => `<section><h3>${i + 1}-топ (${g.length})</h3><ol>${g.map((x) => `<li>${h.esc(x)}</li>`).join("")}</ol></section>`).join("") : "";
      const eth = ETH.filter(([key]) => v["e_" + key]).length;
      const res = [
        ["Әр топта кемінде 2 қатысушы", ids.length >= 2 * k, `${k} топқа кемінде ${2 * k} қатысушы керек.`],
        ["Атының орнына код", ids.length > 0 && ids.every((x) => /\d/.test(x)), "Құпиялылық: Қ1, Қ2 сияқты код жаз, аты-жөнін емес."],
        [`Этика: ${eth} / ${ETH.length} талап`, eth === ETH.length, "Барлық талап орындалмайынша зерттеуді бастама."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("groups", Object.assign({}, v, { n: ids.length, k, seed, ok: res.every((x) => x[1]) }));
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-ex]")) { root.querySelector("[name=ids]").value = Array.from({ length: 24 }, (_, i) => `Қ${i + 1}`).join("\n"); draw(); }
      if (e.target.closest("[data-new]")) { root.querySelector("[name=seed]").value = 1 + Math.floor(Math.random() * 99999); draw(); }
    });
    draw();
  };

  // ================================================================ 6. Іріктеме көлемі
  const Z = { 90: 1.645, 95: 1.96, 99: 2.576 };
  function sampleSize(conf, e, p, N, rr) {
    const z = Z[conf] || 1.96, n0 = z * z * p * (1 - p) / (e * e), n = N > 0 ? n0 / (1 + (n0 - 1) / N) : n0, need = Math.ceil(n - 1e-9);
    return { z, n0, nAdj: n, n: need, inv: Math.ceil(need / rr - 1e-9) };
  }
  T.sample = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">
      <label class="mk-f mk-f-s"><span>Сенімділік деңгейі</span><select name="conf"><option value="90">90%</option><option value="95" selected>95%</option><option value="99">99%</option></select></label>
      <label class="mk-f mk-f-s"><span>Қателік шегі, %</span><input type="number" name="e" min="1" max="20" step="0.5" value="5"></label>
      <label class="mk-f mk-f-s"><span>Күтілетін үлес, %</span><input type="number" name="p" min="1" max="99" value="50"></label>
      <label class="mk-f mk-f-s"><span>Бас жиынтық N (белгісіз болса бос)</span><input type="number" name="N" min="1" placeholder="600"></label>
      <label class="mk-f mk-f-s"><span>Жауап беру үлесі, %</span><input type="number" name="rr" min="1" max="100" value="100"></label></div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("sample", null));
    const draw = () => {
      const v = h.readForm(root), conf = String(v.conf || "95"), e = clamp(num(v.e, 5), 0.1, 50) / 100, p = clamp(num(v.p, 50), 1, 99) / 100;
      const N = Math.round(num(v.N, 0)), rr = clamp(num(v.rr, 100), 1, 100) / 100, R = sampleSize(conf, e, p, N, rr);
      root.querySelector("[data-s]").innerHTML = `Керек жауап: <b>${R.n}</b>`;
      const st = [`n0 = z² × p × (1 - p) / e² = ${R.z}² × ${f2(p)} × ${f2(1 - p)} / ${f2(e)}² = <b>${f2(R.n0)}</b>`];
      if (N > 0) st.push(`Шағын бас жиынтыққа түзету: ${f2(R.n0)} / (1 + ${f2(R.n0 - 1)} / ${N}) = <b>${f2(R.nAdj)}</b> → <b>${R.n}</b>`);
      else st.push(`Бас жиынтық үлкен не белгісіз: ${f2(R.n0)} → <b>${R.n}</b>`);
      if (rr < 1) st.push(`Жауап беру ${Math.round(rr * 100)}%: ${R.n} / ${f2(rr)} → сауалнаманы <b>${R.inv}</b> адамға жібер`);
      root.querySelector("[data-st]").innerHTML = st.map((x) => `<li>${x}</li>`).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Қателік шегі 10%-дан аспайды", e <= 0.1, "Қателік 10%-дан үлкен болса, нәтиже тым бұлыңғыр."],
        ["Іріктеме бас жиынтықтан кіші", !(N > 0) || R.n < N, "Іріктеме бас жиынтыққа тең: барлығын сұраған дұрыс (толық санақ)."],
        ["Жауап беру үлесі ескерілді", rr < 1, "Бәрі жауап бермейді: тәжірибеде 50-80% деп ал."],
      ]);
      h.put("sample", Object.assign({}, v, { n: R.n, inv: R.inv, n0: +R.n0.toFixed(2) }));
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 7. Сауалнама сұрағы
  function surveyFlags(q, F) {
    const low = " " + String(q || "").toLowerCase().replace(/[?!.,;:«»"]/g, " ").replace(/\s+/g, " ") + " ", tk = tokens(q);
    const negs = (F.neg || []).reduce((s, w) => s + (low.split(w).length - 1), 0);
    return {
      leading: (F.leading || []).some((w) => low.includes(" " + w)),
      double: (F.double || []).some((w) => low.includes(w)),
      absolute: (F.absolute || []).some((w) => tk.some((t) => t === w || t.startsWith(w))),
      neg: negs >= 2,
    };
  }
  T.survey = (root, h) => {
    const F = h.DATA.flags || {}, LK = h.DATA.likert || {};
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("q", "Сұрақ", "Сабақ кезінде кабинеттегі ауаны қалай бағалайсыз?")}
      <label class="mk-f"><span>Жауап шкаласы</span><select name="sc"><option value="5">Лайкерт, 5 балл (келісу)</option><option value="7">Лайкерт, 7 балл (келісу)</option><option value="f">Жиілік, 5 балл</option></select></label>
      <ol class="mk-lk" data-lk aria-label="Шкаланың нұсқалары"></ol>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-add>Сауалнамаға қосу</button></p><p class="mk-note" data-m></p></div>
      <div class="mk-out" aria-live="polite"><ul class="mk-res" data-r></ul><h3 class="mk-tone-h">Сауалнама</h3><ol class="mk-wl" data-l></ol>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    const st = h.get("survey", null) || {};
    let L = Array.isArray(st.list) ? st.list.slice(0, 15) : [];
    h.fillForm(root, st.draft);
    let ok = false;
    const res = (q) => {
      const f = surveyFlags(q, F), n = h.words(q);
      return [
        ["Бағыттаушы емес", !f.leading, "«...келісесіз бе?», «...емес пе?» жауапқа итермелейді: «қалай бағалайсыз?» деп сұра."],
        ["Бір сұрақта бір нәрсе", !f.double, "«және», «әрі» екі нәрсені біріктіреді: екі сұраққа бөл."],
        ["Үзілді-кесілді сөз жоқ", !f.absolute, "«әрқашан», «ешқашан», «барлық» орнына шкаланы қолдан."],
        ["Қос терістеу жоқ", !f.neg, "Сұрақты болымды етіп жаз."],
        ["Сұрақ белгісімен аяқталады, 20 сөзге дейін", /[?？]$/.test(q.trim()) && n > 0 && n <= 20, "Қысқа, нақты сұрақ жаз."],
      ];
    };
    const draw = () => {
      const v = h.readForm(root), q = String(v.q || "").trim(), R = res(q);
      ok = !!q && R.every((x) => x[1]);
      root.querySelector("[data-r]").innerHTML = q ? checks(h, R) : "";
      root.querySelector("[data-lk]").innerHTML = (LK[v.sc] || LK["5"] || []).map((t, i) => `<li><b>${i + 1}</b> ${h.esc(t)}</li>`).join("");
      root.querySelector("[data-l]").innerHTML = L.length ? L.map((x, i) => `<li><span>${h.esc(x.q)}</span><button type="button" class="mk-x" data-del="${i}" aria-label="${i + 1}-сұрақ: алып тастау">×</button></li>`).join("") : "<li><span>Әзірге бос.</span></li>";
      h.put("survey", { list: L, draft: v });
    };
    root.addEventListener("input", () => { root.querySelector("[data-m]").textContent = ""; draw(); });
    root.addEventListener("change", draw);
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { L.splice(+d.dataset.del, 1); draw(); return; }
      if (!e.target.closest("[data-add]")) return;
      const v = h.readForm(root), m = root.querySelector("[data-m]");
      if (!ok) { m.textContent = "Алдымен сұрақты түзет: барлық тексеріс ✓ болсын."; return; }
      if (L.length >= 15) { m.textContent = "Сауалнамада 15 сұрақ: қысқа сауалнамаға көбірек адам жауап береді."; return; }
      L.push({ q: String(v.q).trim(), sc: v.sc }); root.querySelector("[name=q]").value = ""; draw(); m.textContent = `Қосылды: ${L.length}-сұрақ.`;
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => L.map((x, i) => `${i + 1}. ${x.q}\n   ${(LK[x.sc] || LK["5"] || []).map((t, j) => `(${j + 1}) ${t}`).join("  ")}`).join("\n"));
    draw();
  };

  // ================================================================ 8. Сипаттамалық статистика
  function histSvg(s, esc) {
    const n = s.n, k = Math.max(1, Math.ceil(Math.log2(n)) + 1), w = (s.max - s.min) / k || 1, bins = Array(k).fill(0);
    s.sorted.forEach((x) => { bins[Math.min(k - 1, Math.floor((x - s.min) / w))]++; });
    const W = 480, H = 200, L = 36, B = 30, top = Math.max(...bins), bw = (W - L - 8) / k;
    let g = `<line class="ax" x1="${L}" y1="${H - B}" x2="${W - 4}" y2="${H - B}"/>`;
    bins.forEach((c, i) => {
      const bh = top ? (H - B - 12) * c / top : 0, x = L + i * bw;
      g += `<rect x="${(x + 1).toFixed(1)}" y="${(H - B - bh).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${bh.toFixed(1)}"/>`;
      if (c) g += `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - B - bh - 3).toFixed(1)}" text-anchor="middle">${c}</text>`;
    });
    for (let i = 0; i <= k; i++) g += `<text class="mt" x="${(L + i * bw).toFixed(1)}" y="${H - B + 14}" text-anchor="middle">${f2(s.min + i * w)}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(`Гистограмма: ${k} аралық, жиіліктері ${bins.join(", ")}`)}">${g}</svg>`;
  }
  T.stats = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("x", "Сандар (бос орын не жаңа жол арқылы; бөлшек: 16,7 не 16.7)", "12 14 15 15 16 17 17 18 19 20 21 35", "area")}
      <label class="mk-chk"><input type="checkbox" name="rm"> Шеткі мәндерсіз есепте (себебін есепте жаз)</label></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="Статистика кестесі" data-t></div>
      <div class="mk-hist" data-hg></div><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("stats", null));
    const draw = () => {
      const v = h.readForm(root), all = parseNums(v.x), s0 = describe(all), out = s0 ? s0.out : [];
      const s = s0 && v.rm && out.length && all.length - out.length >= 2 ? describe(all.filter((x) => !out.includes(x))) : s0;
      if (!s) {
        root.querySelector("[data-s]").textContent = "Сандарды енгіз.";
        ["[data-t]", "[data-hg]", "[data-r]"].forEach((q) => { root.querySelector(q).innerHTML = ""; });
        h.put("stats", Object.assign({}, v, { n: 0 })); return;
      }
      root.querySelector("[data-s]").innerHTML = `n = <b>${s.n}</b>, орта = <b>${f2(s.mean)}</b>, SD = <b>${f2(s.sd)}</b>`;
      const rows = [["Мән саны (n)", s.n], ["Арифметикалық орта", f2(s.mean)], ["Медиана", f2(s.med)], ["Стандартты ауытқу (n - 1)", f2(s.sd)], ["Ең кіші / ең үлкен", `${f2(s.min)} / ${f2(s.max)}`],
        ["Q1 / Q3", `${f2(s.q1)} / ${f2(s.q3)}`], ["IQR = Q3 - Q1", f2(s.iqr)], ["Тьюки шекаралары", `${f2(s.lo)} … ${f2(s.hi)}`], ["Шеткі мәндер", s0.out.length ? s0.out.map(f2).join("; ") + (v.rm && s !== s0 ? " (алынды)" : "") : "жоқ"]];
      root.querySelector("[data-t]").innerHTML = `<table class="mk-tab"><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${h.esc(a)}</th><td>${h.esc(b)}</td></tr>`).join("")}</tbody></table>`;
      root.querySelector("[data-hg]").innerHTML = s.n >= 2 && s.max > s.min ? histSvg(s, h.esc) : "";
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Кемінде 5 мән", s.n >= 5, "Статистика үшін дерек тым аз."],
        ["Шеткі мәндер тексерілді", !s0.out.length || !!v.rm, `Шеткі мән: ${s0.out.map(f2).join(", ")}. Себебін тексер: қате ме, әлде шын ерекше жағдай ма?`],
        ["Орта мен медиана жақын", Math.abs(s.mean - s.med) <= 0.25 * (s.sd || 1), "Орта медианадан алыс: таралу бір жаққа созылған, медиананы да көрсет."],
      ]);
      h.put("stats", Object.assign({}, v, { n: s.n, mean: +s.mean.toFixed(2), sd: +s.sd.toFixed(2), med: +s.med.toFixed(2) }));
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 9. Уэлч t-тесті
  T.ttest = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("la", "1-топтың атауы", "Желдетілген")}${h.field("lb", "2-топтың атауы", "Жабық")}</div>
      ${h.field("a", "1-топтың сандары", "12 14 15 15 16 17 17 18 19 20 21", "area")}${h.field("b", "2-топтың сандары", "11 12 13 13 14 14 14 15 15 16 16 17", "area")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="Топтардың статистикасы" data-t></div>
      <p class="mk-score" data-p></p><p class="mk-note" data-i></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("ttest", null));
    const draw = () => {
      const v = h.readForm(root), a = parseNums(v.a), b = parseNums(v.b), la = String(v.la || "").trim() || "1-топ", lb = String(v.lb || "").trim() || "2-топ", R = welch(a, b);
      if (!R) {
        root.querySelector("[data-s]").textContent = "Әр топқа кемінде екі әр түрлі сан енгіз.";
        ["[data-t]", "[data-p]", "[data-i]", "[data-r]"].forEach((q) => { root.querySelector(q).innerHTML = ""; });
        h.put("ttest", Object.assign({}, v, { p: null })); return;
      }
      root.querySelector("[data-s]").innerHTML = `t = <b>${f2(R.t)}</b>, ${fp(R.p).replace(/([\d.]+)$/, "<b>$1</b>")}`;
      root.querySelector("[data-t]").innerHTML = `<table class="mk-tab"><thead><tr><th scope="col">Топ</th><th scope="col">n</th><th scope="col">Орта</th><th scope="col">SD</th></tr></thead><tbody>
        <tr><th scope="row">${h.esc(la)}</th><td>${R.na}</td><td>${f2(R.ma)}</td><td>${f2(R.sda)}</td></tr><tr><th scope="row">${h.esc(lb)}</th><td>${R.nb}</td><td>${f2(R.mb)}</td><td>${f2(R.sdb)}</td></tr></tbody></table>`;
      const ad = Math.abs(R.d), size = ad < 0.2 ? "өте кіші" : ad < 0.5 ? "кіші" : ad < 0.8 ? "орташа" : "үлкен";
      root.querySelector("[data-p]").innerHTML = `Айырма: <b>${f2(R.diff)}</b> (95% сенім аралығы ${f2(R.lo)} … ${f2(R.hi)}), df = ${f2(R.df)}, Коэннің d = <b>${f2(R.d)}</b> (${size} әсер)`;
      root.querySelector("[data-i]").textContent = R.p < 0.05
        ? `Айырма статистикалық мәнді (p < 0,05): егер шын мәнінде айырма жоқ болса, мұндай айырма сирек шығар еді. Есепте «дерек гипотезаны қолдайды» деп жаз.`
        : `Айырма статистикалық мәнді емес: бұл әсердің жоқтығын дәлелдемейді. Мүмкін, іріктеме тым кіші.`;
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Әр топта кемінде 10 мән", R.na >= 10 && R.nb >= 10, "Шағын іріктеме: нәтижені сақ түсіндір, шектеу ретінде жаз."],
        ["Топтардың көлемі жақын", Math.max(R.na, R.nb) <= 1.5 * Math.min(R.na, R.nb), "Топтар тым әр түрлі: кездейсоқ бөлуді тексер."],
      ]);
      h.put("ttest", Object.assign({}, v, { t: +R.t.toFixed(2), df: +R.df.toFixed(2), p: +R.p.toFixed(4), d: +R.d.toFixed(2), ma: +R.ma.toFixed(2), mb: +R.mb.toFixed(2), na: R.na, nb: R.nb }));
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 10. График
  function parseRows(s) {
    return lines(s).map((l) => l.match(/^(.*?)[,;\t]\s*([-+]?\d+(?:[.,]\d+)?)\s*$/)).filter(Boolean).map((m) => [m[1].trim(), +m[2].replace(",", ".")]).slice(0, 24);   // «Желдетілген, 16,7» - 16,7
  }
  function chartSvg(rows, o, esc) {
    const W = 480, H = 280, L = 52, R = 12, TP = 14, B = 52, vals = rows.map((r) => r[1]);
    const mx = Math.max(...vals), mn = Math.min(...vals), zero = !!o.y0;
    let lo, hi, step;
    if (zero) { step = niceStep((Math.max(mx, 0) - Math.min(mn, 0)) / 5 || 1); lo = Math.floor(Math.min(mn, 0) / step) * step; hi = Math.ceil(Math.max(mx, 0) / step) * step || step; }
    else { step = niceStep((mx - mn) / 5 || Math.abs(mx) / 5 || 1); lo = Math.floor(mn / step) * step; hi = Math.ceil(mx / step) * step; if (hi === lo) hi = lo + step; }
    const y = (v) => TP + (H - TP - B) * (1 - (v - lo) / (hi - lo)), pw = (W - L - R) / rows.length;
    let g = "";
    for (let t = lo; t <= hi + step / 2; t += step) g += `<line class="gl" x1="${L}" y1="${y(t).toFixed(1)}" x2="${W - R}" y2="${y(t).toFixed(1)}"/><text class="mt" x="${L - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${f2(t)}</text>`;
    if (o.type === "line") {
      const pts = rows.map((r, i) => `${(L + pw * (i + 0.5)).toFixed(1)},${y(r[1]).toFixed(1)}`);
      g += `<polyline class="pl" points="${pts.join(" ")}"/>` + pts.map((p) => `<circle class="pt" cx="${p.split(",")[0]}" cy="${p.split(",")[1]}" r="4"/>`).join("");
    } else {
      const base = y(Math.max(lo, Math.min(0, hi)));
      rows.forEach((r, i) => { const yy = y(r[1]), x = L + pw * i + pw * 0.18; g += `<rect x="${x.toFixed(1)}" y="${Math.min(yy, base).toFixed(1)}" width="${(pw * 0.64).toFixed(1)}" height="${Math.abs(base - yy).toFixed(1)}"/>`; });
    }
    rows.forEach((r, i) => { g += `<text x="${(L + pw * (i + 0.5)).toFixed(1)}" y="${(y(r[1]) - 7).toFixed(1)}" text-anchor="middle">${f2(r[1])}</text><text class="mt" x="${(L + pw * (i + 0.5)).toFixed(1)}" y="${H - B + 16}" text-anchor="middle">${esc(r[0].slice(0, 16))}</text>`; });
    g += `<line class="ax" x1="${L}" y1="${TP}" x2="${L}" y2="${H - B}"/><line class="ax" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/>`;
    if (o.yl) g += `<text class="mt" transform="translate(13 ${((H - B + TP) / 2).toFixed(0)}) rotate(-90)" text-anchor="middle">${esc(o.yl.slice(0, 40))}</text>`;
    if (o.src) g += `<text class="mt" x="${L}" y="${H - 8}">Дереккөз: ${esc(o.src.slice(0, 60))}</text>`;
    const label = `${o.t || "График"}. ${rows.map((r) => `${r[0]}: ${f2(r[1])}`).join("; ")}`;
    return { svg: `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(label)}">${g}</svg>`, lo };
  }
  T.chart = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("d", "Дерек: «атау, мән» әр жолға біреу", "Желдетілген, 16.7\nЖабық, 14.2", "area")}
      ${h.field("t", "Графиктің атауы", "Зейін тесті: орташа дұрыс жауап саны (n = 23)")}${h.field("yl", "Мән осі және өлшем бірлігі", "Дұрыс жауап, дана")}${h.field("src", "Дереккөз", "Әсемнің эксперименті, 2026")}
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Түрі</span><select name="type"><option value="bar">Бағаналы</option><option value="line">Сызықтық</option></select></label></div>
      <label class="mk-chk"><input type="checkbox" name="y0" checked> Ось нөлден басталады</label></div>
      <div class="mk-out" aria-live="polite"><p class="mk-tone-h" data-h></p><div class="mk-ch" data-c></div><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("chart", null));
    const draw = () => {
      const v = h.readForm(root), rows = parseRows(v.d), t = String(v.t || "").trim(), yl = String(v.yl || "").trim(), src = String(v.src || "").trim(), type = v.type === "line" ? "line" : "bar";
      root.querySelector("[data-h]").textContent = t;
      const c = rows.length ? chartSvg(rows, { type, y0: !!v.y0, t, yl, src }, h.esc) : null;
      root.querySelector("[data-c]").innerHTML = c ? c.svg : '<p class="mk-note">Деректі «атау, мән» түрінде жаз.</p>';
      const res = [
        ["Атауы бар", !!t, "Оқырман графикті мәтінсіз түсінуі керек."],
        ["Ось пен өлшем бірлігі бар", !!yl, "Мысалы: «Дұрыс жауап, дана», «Температура, °C»."],
        ["Дереккөз көрсетілген", !!src, "Дерек кімдікі, қашан жиналды?"],
        ["Бағаналы графиктің осі нөлден басталады", type === "line" || !c || c.lo <= 0, "Нөлден басталмаса, кішкентай айырма үлкен болып көрінеді."],
        ["Түрі дерекке сай", type === "bar" ? rows.length >= 2 && rows.length <= 12 : rows.length >= 3, type === "bar" ? "Бағаналыға 2-12 санат." : "Сызықтық уақыт қатарына: кемінде 3 нүкте."],
      ];
      const n = res.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${res.length}</b> ереже орындалды.`;
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("chart", Object.assign({}, v, { score: n }));
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 11. APA 7 сілтеме
  function apaName(line) {
    const [fam, given] = line.split(",").map((x) => x.trim());
    if (!given) return { fam: fam, full: fam };   // ұйым
    const ini = given.split(/\s+/).filter(Boolean).map((g) => g.split("-").map((p) => p.charAt(0).toUpperCase() + ".").join("-")).join(" ");
    return { fam, full: `${fam}, ${ini}` };
  }
  function apa(v) {
    const A = lines(v.au).slice(0, 40).map(apaName), yr = String(v.yr || "").trim() || "n.d.";
    let au = "";
    if (!A.length) au = "";
    else if (A.length === 1) au = A[0].full;
    else if (A.length === 2) au = `${A[0].full}, & ${A[1].full}`;
    else if (A.length <= 20) au = A.slice(0, -1).map((a) => a.full).join(", ") + `, & ${A[A.length - 1].full}`;
    else au = A.slice(0, 19).map((a) => a.full).join(", ") + `, . . . ${A[A.length - 1].full}`;
    const head = au ? `${au}${au.endsWith(".") ? "" : "."} (${yr}).` : "";
    const ti = String(v.ti || "").trim().replace(/\.$/, ""), doi = String(v.doi || "").trim(), link = /^10\.\d{4,}\//.test(doi) ? "https://doi.org/" + doi : doi;
    const pg = String(v.pg || "").trim().replace(/-/g, "–");
    let it = "", pl = "";   // курсивпен (HTML) және жай мәтін
    if (v.ty === "book") {
      const ed = String(v.ed || "").trim(), pub = String(v.pub || "").trim();
      it = `<i>${ti}</i>${ed ? ` (${ed})` : ""}.${pub ? ` ${pub}.` : ""}`; pl = `${ti}${ed ? ` (${ed})` : ""}.${pub ? ` ${pub}.` : ""}`;
    } else if (v.ty === "web") {
      const site = String(v.site || "").trim();
      it = `<i>${ti}</i>.${site ? ` ${site}.` : ""}`; pl = `${ti}.${site ? ` ${site}.` : ""}`;
    } else {
      const jn = String(v.jn || "").trim(), vol = String(v.vol || "").trim(), iss = String(v.iss || "").trim();
      const tail = `${vol ? `, <i>${vol}</i>` : ""}${iss ? `(${iss})` : ""}${pg ? `, ${pg}` : ""}.`, tailP = `${vol ? `, ${vol}` : ""}${iss ? `(${iss})` : ""}${pg ? `, ${pg}` : ""}.`;
      it = `${ti}. <i>${jn}</i>${tail}`; pl = `${ti}. ${jn}${tailP}`;
    }
    const intext = A.length ? `(${A.length === 1 ? A[0].fam : A.length === 2 ? `${A[0].fam} & ${A[1].fam}` : `${A[0].fam} et al.`}, ${yr})` : "";
    return { A, yr, ti, html: `${head} ${it}${link ? ` ${link}` : ""}`.trim(), text: `${head} ${pl}${link ? ` ${link}` : ""}`.trim(), intext, sort: au.toLowerCase() };
  }
  T.cite = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Дереккөздің түрі</span><select name="ty"><option value="journal">Журнал мақаласы</option><option value="book">Кітап</option><option value="web">Веб-бет</option></select></label>
      ${h.field("au", "Авторлар: «Тегі, Аты» әр жолға біреу (ұйым болса, жай атауы)", "Смағұлова, Айгүл Бекқызы\nLee, Min-Jun", "area")}
      <div class="mk-row">${h.field("yr", "Жылы", "2021")}${h.field("doi", "DOI не URL", "10.1000/xyz123")}</div>${h.field("ti", "Атауы", "Classroom ventilation and attention")}
      <div data-for="journal"><div class="mk-row">${h.field("jn", "Журнал", "Journal of School Health")}${h.field("vol", "Том", "91")}${h.field("iss", "Нөмір", "4")}${h.field("pg", "Беттер", "201-210")}</div></div>
      <div data-for="book"><div class="mk-row">${h.field("ed", "Басылым (міндетті емес)", "2nd ed.")}${h.field("pub", "Баспа", "Мектеп")}</div></div>
      <div data-for="web">${h.field("site", "Сайттың атауы", "Қазақстан Республикасының Ұлттық статистика бюросы")}</div>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-add>Тізімге қосу</button></p><p class="mk-note" data-m></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-pitch mk-ref" data-o></p><p class="mk-score" data-in></p><ul class="mk-res" data-r></ul>
      <h3 class="mk-tone-h">Әдебиеттер тізімі (әліпби ретімен)</h3><ol class="mk-refs" data-l></ol><div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    const st = h.get("cite", null) || {};
    let L = Array.isArray(st.list) ? st.list.slice(0, 30) : [], cur = null;
    h.fillForm(root, st.draft);
    const draw = () => {
      const v = h.readForm(root);
      root.querySelectorAll("[data-for]").forEach((d) => { d.hidden = d.dataset.for !== (v.ty || "journal"); });
      cur = apa(v);
      root.querySelector("[data-o]").innerHTML = cur.A.length || cur.ti ? h.esc(cur.html).replace(/&lt;(\/?)i&gt;/g, "<$1i>") : "Өрістерді толтыр: сілтеме осында құрастырылады.";
      root.querySelector("[data-in]").innerHTML = cur.intext ? `Мәтін ішінде: <b>${h.esc(cur.intext)}</b>` : "";
      const res = [
        ["Автор бар", cur.A.length > 0, "Автор жоқ болса, ұйымның атын жаз."],
        ["Жылы көрсетілген", /^\d{4}[a-z]?$|^n\.d\.$/.test(String(v.yr || "").trim()), "Жылын жаз (жоқ болса n.d.)."],
        ["Атауы бар", !!cur.ti, "Мақаланың не кітаптың атауын жаз."],
        v.ty === "book" ? ["Баспасы бар", !!String(v.pub || "").trim(), "Кітаптың баспасын жаз."] : v.ty === "web" ? ["URL бар", /^https?:\/\//.test(String(v.doi || "").trim()), "Веб-беттің толық сілтемесін жаз."]
          : ["Журнал мен том бар", !!String(v.jn || "").trim() && !!String(v.vol || "").trim(), "Журналдың атауы мен томын жаз."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      cur.ok = res.every((x) => x[1]);
      L.sort((a, b) => a.sort.localeCompare(b.sort, "kk"));
      root.querySelector("[data-l]").innerHTML = L.length ? L.map((x, i) => `<li><span>${h.esc(x.html).replace(/&lt;(\/?)i&gt;/g, "<$1i>")}</span><button type="button" class="mk-x" data-del="${i}" aria-label="${i + 1}-дереккөз: алып тастау">×</button></li>`).join("") : "<li><span>Әзірге бос.</span></li>";
      h.put("cite", { list: L, draft: v });
    };
    root.addEventListener("input", () => { root.querySelector("[data-m]").textContent = ""; draw(); });
    root.addEventListener("change", draw);
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { L.splice(+d.dataset.del, 1); draw(); return; }
      if (!e.target.closest("[data-add]")) return;
      const m = root.querySelector("[data-m]");
      if (!cur || !cur.ok) { m.textContent = "Алдымен барлық тексерісті ✓ ет."; return; }
      if (L.some((x) => x.text === cur.text)) { m.textContent = "Бұл дереккөз тізімде бар."; return; }
      if (L.length >= 30) { m.textContent = "Тізімде 30 дереккөз."; return; }
      L.push({ html: cur.html, text: cur.text, intext: cur.intext, sort: cur.sort }); draw(); m.textContent = `Қосылды: тізімде ${L.length} дереккөз.`;
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => L.map((x) => x.text).join("\n"));
    draw();
  };

  // ================================================================ 12. Аннотация
  T.abstract = (root, h) => {
    const OV = h.DATA.over || [];
    const S = [["intro", "Кіріспе: мәселе мен мақсат"], ["meth", "Әдіс: кім, не, қалай"], ["res", "Нәтиже: сандар"], ["disc", "Талқылау: не білдіреді, шектеулер"]];
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-note mk-proj" data-pj></div>${S.map(([k, l]) => h.field(k, l, "", "area")).join("")}
      <div class="mk-row">${h.field("kw", "Кілт сөздер (үтірмен, 3-6)", "желдету, зейін, мектеп, эксперимент")}
      <label class="mk-f mk-f-s"><span>Сөз шегі</span><select name="lim"><option>150</option><option>200</option><option selected>250</option><option>300</option></select></label></div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ul class="mk-res" data-r></ul><div class="mk-abs" data-o></div>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button><button type="button" class="btn secondary" data-print>Басып шығару</button></div></div></div>`;
    h.fillForm(root, h.get("abstract", null));
    // Алдыңғы сабақтардың нәтижесі: аннотацияға керек сандар
    const P = [], rq = h.get("rq", {}), hy = h.get("hypo", {}), sa = h.get("sample", {}), stt = h.get("stats", {}), tt = h.get("ttest", {}), ci = h.get("cite", {});
    if (rq.q) P.push(`Зерттеу сұрағы: ${rq.q}`);
    if (hy.h1) P.push(`Гипотеза: ${hy.h1}`);
    if (sa.n) P.push(`Іріктеме көлемі: n = ${sa.n}`);
    if (stt.n) P.push(`Статистика: n = ${stt.n}, орта = ${f2(stt.mean)}, SD = ${f2(stt.sd)}`);
    if (tt.p != null && tt.t != null) P.push(`t-тест: ${tt.na} мен ${tt.nb} адам, орталар ${f2(tt.ma)} және ${f2(tt.mb)}, t = ${f2(tt.t)}, ${fp(tt.p)}, d = ${f2(tt.d)}`);
    if ((ci.list || []).length) P.push(`Дереккөздер: ${ci.list.length}`);
    root.querySelector("[data-pj]").innerHTML = P.length ? `<b>Жобаңнан (алдыңғы сабақтар):</b><ul>${P.map((x) => `<li>${h.esc(x)}</li>`).join("")}</ul>` : "Алдыңғы сабақтардың құралдарын толтырсаң, аннотацияға керек сандар осында шығады.";
    let text = "";
    const draw = () => {
      const v = h.readForm(root), lim = clamp(Math.round(num(v.lim, 250)), 100, 400), kw = list(v.kw);
      const parts = S.map(([k, l]) => [l.split(":")[0], String(v[k] || "").trim()]);
      const all = parts.map((p) => p[1]).join(" "), n = h.words(all), low = all.toLowerCase();
      const over = OV.filter((w) => low.includes(w));
      text = parts.filter((p) => p[1]).map(([l, t]) => `${l}. ${t}`).join("\n") + (kw.length ? `\nКілт сөздер: ${kw.join(", ")}` : "");
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${lim}</b> сөз`;
      root.querySelector("[data-o]").innerHTML = parts.filter((p) => p[1]).map(([l, t]) => `<p><b>${h.esc(l)}.</b> ${h.esc(t)}</p>`).join("") + (kw.length ? `<p><b>Кілт сөздер:</b> ${h.esc(kw.join(", "))}</p>` : "");
      const res = [
        ["Төрт бөлім де толтырылған (IMRaD)", parts.every((p) => p[1]), "Кіріспе, әдіс, нәтиже, талқылау: әрқайсысынан бір-екі сөйлем."],
        [`Сөз саны шектен аспайды (${lim})`, n > 0 && n <= lim, `Тағы ${Math.max(0, n - lim)} сөзді қысқарт: кіріспеден бастап қысқарт.`],
        ["Әдісте қатысушы саны бар", /\d/.test(parts[1][1]), "Қанша адам қатысты және қалай бөлінді?"],
        ["Нәтижеде сан бар", /\d/.test(parts[2][1]), "«Жақсарды» емес, орталар мен p-мәнді жаз."],
        ["Қорытынды деректен аспайды", !over.length, `«${over.join("», «")}» орнына «дерек ... болжамды қолдайды» деп жаз.`],
        ["3-6 кілт сөз", kw.length >= 3 && kw.length <= 6, "Кілт сөздер іздеуде мақалаңды табуға көмектеседі."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("abstract", Object.assign({}, v, { words: n, ok: res.every((x) => x[1]) }));
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => text);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
    draw();
  };

  // ================================================================ «Зерттеу паспорты»
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    rq: (s) => ((s.rq || {}).score || 0) >= 4,
    hypo: (s) => !!(s.hypo || {}).ok,
    sample: (s) => ((s.sample || {}).n || 0) > 0,
    stats: (s) => ((s.stats || {}).n || 0) >= 5,
    cite: (s) => ((s.cite || {}).list || []).length >= 3,
    abstract: (s) => !!(s.abstract || {}).ok,
  });
  window.AO17Research = { describe, welch, pT, tCrit, sampleSize, shuffle, apa, surveyFlags, parseNums, parseRows };   // тесттер үшін
})();
