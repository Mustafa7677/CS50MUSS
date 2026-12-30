/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Қаржылық сауаттылық академиясының 12 құралы (tools/academy/finance.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Жеке қаржы жоспарын» белгілейді.
   Есептер нақты формулалармен: аннуитет пен сараланған төлем, күрделі пайыз (жарна ай сайын, капиталдандыру m рет), Фишер теңдеуі,
   жылдық тиімді мөлшерлеме (ішкі табыс нормасы, бисекция), портфельдің тұқымды Монте-Карло моделі (mulberry32, Бокс-Мюллер), сондықтан қайталанады.
   Барлық есеп браузерде, дерек ешқайда жіберілмейді: localStorage «ao17:finance». Алаяқтықты тексеретін хабарламаның мәтіні сақталмайды. */
(function () {
  "use strict";
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const eq = (a, b, e) => Math.abs(a - b) < (e || 1e-6);
  // Сан: «1 200 000», «2,5», «2.5», «600 ₸»; ақша өрісінде (money) «270.000» мен «270,000» - мыңдық. Сан болмаса - NaN: «12abc» 12 деп оқылмайды
  const parse = (v, money) => {
    const t = String(v == null ? "" : v).replace(/[\s\u00a0\u202f]/g, "").replace(/(₸|теңге|тг|%)$/i, "").replace(/^[−–]/, "-");
    if (/^-?\d{1,3}([.,]\d{3}){2,}$/.test(t) || (money && /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(t))) return +t.replace(/[.,]/g, "");
    return /^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(t) ? parseFloat(t.replace(",", ".")) : NaN;
  };
  const num = (v, d, money) => { const x = parse(v, money); return isFinite(x) ? x : d; };
  // Оқырманға арналған сан: үтір, мыңдықтың арасында бос орын, теріс санда «−», «-0» болмайды
  const sign = (s) => s.replace(/^-(?=0(?:,0+)?$)/, "").replace(/^-/, "−");
  const dec = (h, x, d) => sign(h.dec(x, d == null ? 1 : d));
  const fmt = (h, x) => (Math.abs(x) >= 1e12 ? `${dec(h, x / 1e12)}\u00a0трлн` : sign(h.fmt(x)));
  const tg = (h, x) => `${fmt(h, x)}\u00a0₸`;
  const pct = (h, x, d) => `${dec(h, x * 100, d)}%`;
  const cut = (s, n) => { const t = String(s || "").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const words = (s) => String(s || "").toLowerCase().match(/[\p{L}\p{N}%]+/gu) || [];
  const live = (root, f) => { root.addEventListener("input", f); root.addEventListener("change", f); f(); };
  const put = (node, html) => { if (node.innerHTML !== html) node.innerHTML = html; };

  /* Сан өрістері: бәрі бір жерде сипатталады, шегінен шыққан не сан емес мән үнсіз түзетілмейді, өрістің астында айтылады.
     f = {t: атауы, lo, hi, int: бүтін сан, m: ақша, opt: бос болуы қалыпты (оқушының өз дерегі), v: бастапқы мәні, ph: мысалы, s: тар өріс} */
  const MAX = 1e9;
  const money = (t, o) => Object.assign({ t, lo: 0, hi: MAX, m: 1 }, o);
  const input = (h, k, f) => `<label class="mk-f${f.s ? " mk-f-s" : ""}"><span>${h.esc(f.t)}</span><input name="${k}" type="text" inputmode="decimal" autocomplete="off" maxlength="24"${f.v != null ? ` value="${f.v}"` : ""}${f.ph ? ` placeholder="мысалы, ${f.ph}"` : ""}></label>`;
  const LIM = '<div data-lim aria-live="polite"></div>';
  const warn = (root, h, list) => put(root.querySelector("[data-lim]"), list.length ? `<ul class="mk-res">${checks(h, list.map(([t, tip]) => [t, false, tip]))}</ul>` : "");
  function reader(root, h, F) {
    return (more) => {
      const v = h.readForm(root), x = {}, msg = [];
      Object.keys(F).forEach((k) => {
        const f = F[k], raw = String(v[k] == null ? "" : v[k]).trim(), n = parse(raw, f.m), name = `«${f.n || f.t}»`;
        const c = clamp(isFinite(n) ? (f.int ? Math.round(n) : n) : 0, f.lo, f.hi), used = `Есепке алынғаны: ${dec(h, c, 2)}.`;
        x[k] = !raw && f.opt ? 0 : c;
        let bad = "";
        if (!raw) bad = f.opt ? "" : `${name} бос тұр`;
        else if (!isFinite(n)) bad = `${name} өрісіне тек сан жаз`;
        else if (n < f.lo || n > f.hi) bad = `${name}: ең азы ${dec(h, f.lo)}, ең көбі ${dec(h, f.hi)}`;
        else if (c !== n) bad = `${name}: бүтін сан керек`;
        const i = root.querySelector(`[name="${k}"]`);
        if (bad) { msg.push([bad, used]); i.setAttribute("aria-invalid", "true"); } else i.removeAttribute("aria-invalid");
      });
      warn(root, h, msg.concat(more ? more(x, v) : []));
      return [v, x];
    };
  }
  /* «Мысал» түймесі оқушының жазғанын жоғалтпайды: өрістерде бірдеңе жазулы тұрса, екінші рет басқанда сол қайтады. Оған дейін мысал
     сақталмайды (own() - жоқ): бет жаңартылса да, оқушының өз жазғаны орнында. */
  function example(box, btn, read, write, sample) {
    const label = btn.textContent, note = document.createElement("small");
    let mine = null, away = false;
    note.setAttribute("aria-live", "polite"); note.style.display = "block";
    (btn.closest(".mk-row") || btn.closest("p")).after(note);
    btn.addEventListener("click", () => {
      const back = mine, cur = read(), typed = [...box.querySelectorAll("input[type=text],textarea,.fn-rows input")].some((i) => i.value.trim());
      away = !back && typed;
      write(back || sample);
      if (away && JSON.stringify(cur) === JSON.stringify(read())) away = false;
      mine = away ? cur : null;
      btn.textContent = mine ? "Өз жазғанымды қайтару" : label;
      note.textContent = mine ? "Мысал сақталмайды: өз жазғаның орнында." : "";
    });
    return { own: () => !away };
  }
  // Сақталған күй: бұзылған дерек (жол, сан, тізім, ішіндегі объект) құралды тоқтатпайды
  const plain = (x) => ["string", "number", "boolean"].includes(typeof x);
  const old = (h, k) => { const v = h.get(k, null); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
  const fill = (root, h, k) => { const v = old(h, k); h.fillForm(root, Object.fromEntries(Object.keys(v).filter((q) => plain(v[q])).map((q) => [q, v[q]]))); };
  /* «Сынап көр» жарты терілген санға есептелмейді: «120 000» теріліп жатқанда өріс алдымен «1» болып тұрады. Терудің соңын күтеміз:
     өрістен шыққанда не 0,9 секунд үзілісте. Қате толтырылған өріс (оқшау жазуы бар) тұрғанда да есептелмейді. */
  function calm(root, tried) {
    let t = 0, last = null, typing = false;
    const go = () => {
      clearTimeout(t);
      const s = last; last = null;
      if (s && ![...root.querySelectorAll("[aria-invalid=true]")].some((i) => i.value.trim())) tried(s);
    };
    root.addEventListener("input", (e) => { typing = e.target.matches("input:not([type=radio]),textarea"); }, true);
    ["change", "click"].forEach((k) => root.addEventListener(k, () => { typing = false; }, true));
    return (s) => { last = s; clearTimeout(t); if (typing) t = setTimeout(go, 900); else go(); };
  }
  const high = (h, x) => (x > 10 ? "1 000%-дан жоғары" : pct(h, x, 1));

  // ---------------------------------------------------------------- формулалар
  // Аннуитет: A = S i / (1 - (1 + i)^-n), i - айлық мөлшерлеме
  function annuity(S, r, n) {
    const i = r / 12;
    return i === 0 ? S / n : S * i / (1 - Math.pow(1 + i, -n));
  }
  // Төлем кестесі: annuity не diff (сараланған)
  function schedule(S, r, n, type) {
    const i = r / 12, A = annuity(S, r, n), out = [];
    // аннуитеттің қалдығы дайын формуламен: ай сайын азайтып отырса, жоғары мөлшерлеме мен ұзақ мерзімде дөңгелектеу қатесі жиналады
    const left = (k) => (type === "diff" || i === 0 ? S * (n - k) / n : A * (1 - Math.pow(1 + i, k - n)) / i);
    let rest = S;
    for (let k = 1; k <= n; k++) {
      const int = rest * i, prin = type === "diff" ? S / n : A - int;
      rest = left(k);
      out.push({ k, pay: prin + int, int, prin, rest });
    }
    return out;
  }
  // Жылдық тиімді мөлшерлеме: алынған = Σ төлем_k / (1 + j)^k (бисекция), сосын (1 + j)^12 - 1
  function ear(received, pays) {
    const pv = (j) => pays.reduce((s, p, k) => s + p / Math.pow(1 + j, k + 1), 0);
    if (!(received > 0) || !pays.length || pv(0) <= received) return 0;
    let lo = 0, hi = 1;
    while (pv(hi) > received && hi < 64) hi *= 2;
    for (let t = 0; t < 200; t++) { const j = (lo + hi) / 2; if (pv(j) > received) lo = j; else hi = j; }
    return Math.pow(1 + (lo + hi) / 2, 12) - 1;
  }
  const fisher = (n, i) => (1 + n) / (1 + i) - 1;
  // Күрделі пайыз: жарна ай соңында, капиталдандыру жылына m рет (айлық баламалы мөлшерлеме j)
  function grow(P, add, r, years, m) {
    const j = Math.pow(1 + r / m, m / 12) - 1, rows = [{ y: 0, bal: P, paid: P }];
    let bal = P, paid = P;
    for (let mo = 1; mo <= years * 12; mo++) {
      bal = bal * (1 + j) + add; paid += add;
      if (mo % 12 === 0) rows.push({ y: mo / 12, bal, paid });
    }
    return rows;
  }
  // Жай пайыз: бастапқы сома P(1 + rt), әр жарна қалған айларға жай пайыз алады
  const simple = (P, add, r, years) => { const N = years * 12; return P * (1 + r * years) + add * N + add * r / 12 * N * (N - 1) / 2; };
  // Тұқымды кездейсоқ сан (mulberry32) және қалыпты үлестірім (Бокс-Мюллер)
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Портфель моделі: әр жылы әр құралдың табысы ~ N(орта, ауытқу), жыл сайын үлес қалпына келтіріледі
  function simulate(w, assets, years, amount, N, seed) {
    const R = rng(seed == null ? 2026 : seed), gauss = () => { let u = 0; while (u === 0) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R()); };
    const fin = [];
    for (let p = 0; p < N; p++) {
      let v = amount;
      for (let y = 0; y < years; y++) {
        let r = 0;
        assets.forEach((a, k) => { r += w[k] * (a[2] + a[3] * gauss()); });
        v *= 1 + Math.max(-0.95, r);
      }
      fin.push(v);
    }
    fin.sort((a, b) => a - b);
    const q = (x) => fin[clamp(Math.floor(x * N), 0, N - 1)];
    return { p10: q(0.1), med: q(0.5), p90: q(0.9), loss: fin.filter((v) => v < amount).length / N, fin };
  }

  // ================================================================ 1. Мақсат
  T.goal = (root, h) => {
    const F = { amount: money("Бағасы, ₸", { opt: 1, ph: "270 000" }), have: money("Қазір бар, ₸", { opt: 1, ph: "30 000" }),
      months: { t: "Мерзімі, ай", lo: 1, hi: 600, int: 1, opt: 1, ph: "8" }, income: money("Айлық табысың, ₸", { opt: 1, ph: "120 000" }) };
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("name", "Мақсат: не аласың не істейсің", "Оқуға арналған ноутбук")}
      <div class="mk-row">${input(h, "amount", F.amount)}${input(h, "have", F.have)}</div>
      <div class="mk-row">${input(h, "months", F.months)}${input(h, "income", F.income)}</div>${LIM}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ержанның мысалы</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-n></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    root.querySelector("[name=name]").maxLength = 120;
    fill(root, h, "goal");
    const read = reader(root, h, F);
    const tried = calm(root, h.tries(root, "goal", [
      ["Ержанның мысалынан баста: бағасын, қолдағы ақшаны не мерзімді өзгертіп, айлық жарнаны дәл 15 000 ₸ ет.", (x) => eq(x.m, 15000, 0.5), "Бір жарнаға үш жол апарады: бағасы, қолдағы ақша және мерзімі. Қайсысын өзгерту оңай екенін өзің шешесің."],
      ["5 000 ₸-ге жетпейтін жарнаның өзі ауыр болатын мақсат құр: ол табыстың жартысынан ассын.", (x) => x.m > 0 && x.m < 5000 && x.share > 0.5, "Аз сома да ауыр болуы мүмкін: жарнаны көлемімен емес, табыстағы үлесімен бағала."],
      ["Табыс 120 000 ₸, мерзімі 8 ай, қолда 0 ₸. Жарнасы шектен аспайтын ең қымбат бағаны тап (5 000 ₸ дәлдікпен).",
        (x) => x.inc === 120000 && x.n === 8 && x.have === 0 && x.share <= 0.5 && x.A >= 475000, "Шек = табыстың жартысы × ай саны: 60 000 × 8 = 480 000 ₸. Баға емес, айлық жарна шешеді."],
    ]));
    const draw = () => {
      const [v, x] = read(), A = x.amount, have = x.have, n = x.months, inc = x.income, ready = A > 0 && n > 0;
      const rest = Math.max(0, A - have), m = n > 0 ? rest / n : 0, share = inc > 0 ? m / inc : 0;
      put(root.querySelector("[data-s]"), ready ? `Айына: <b>${tg(h, m)}</b>` : "Бағасы мен мерзімін жаз.");
      root.querySelector("[data-n]").textContent = !ready ? "" : rest === 0 ? "Қолдағы ақша бағасына жетеді: жинаудың қажеті жоқ." : !inc ? "Табысыңды жаз: жарнаның саған ауыр не жеңіл екені сонда көрінеді."
        : share > 1 ? "Жарна бүкіл табысыңнан көп: бұл шартпен мақсат орындалмайды." : share > 0.5 ? "Жарна табыстың жартысынан көп: қалған шығынға ақша жетпей қалуы мүмкін."
        : `Әр 100 ₸ табыстан мақсатқа ${share >= 0.001 ? dec(h, share * 100) : "0,1 ₸-ден аз ақша"}${share >= 0.001 ? " ₸" : ""} кетеді. Қалғаны ай бойғы шығынға жете ме: бюджетіңнен қара.`;
      put(root.querySelector("[data-st]"), ready ? [have > A ? `Қолда ${tg(h, have)} бар, бағасы ${tg(h, A)}: қалғаны <b>${tg(h, 0)}</b>` : `Қалғаны: ${tg(h, A)} - ${tg(h, have)} = <b>${tg(h, rest)}</b>`,
        `Айлық жарна: ${tg(h, rest)} / ${n} ай = <b>${tg(h, m)}</b>`, inc > 0 ? `Табыстағы үлесі: ${tg(h, m)} / ${tg(h, inc)} = <b>${pct(h, share, share < 0.1 ? 1 : 0)}</b>` : "Табысыңды жазсаң, жарнаның табыстағы үлесі шығады."]
        .map((t) => `<li>${t}</li>`).join("") : "");
      const res = [
        ["Мақсаттың атауы бар", !!String(v.name || "").trim(), "Не алатыныңды не істейтініңді жаз."],
        ["Бағасы мен мерзімі бар", ready, "Мақсатта қанша және қашан болуы керек."],
        ["Мерзімі 1-60 ай", n >= 1 && n <= 60, n ? "Бес жылдан ұзақ мақсатты кезеңдерге бөл." : "Неше айда жинайтыныңды жаз."],
        ["Жарна табыстың 50%-ынан аспайды", ready && (rest === 0 || (inc > 0 && share <= 0.5)), ready && !inc ? "Айлық табысыңды жаз: үлес соған қарап есептеледі." : "Мерзімді ұзарт, соманы азайт не қосымша табыс ойла."],
      ];
      put(root.querySelector("[data-r]"), checks(h, res));
      if (ex.own()) h.put("goal", Object.assign({}, v, { monthly: Math.round(m), share: +share.toFixed(3), ok: res.every((t) => t[1]) }));
      tried({ A, have, n, inc, m, share });
    };
    const ex = example(root, root.querySelector("[data-ex]"), () => h.readForm(root), (o) => { h.fillForm(root, o); draw(); }, { name: "Оқуға арналған ноутбук", amount: 270000, have: 30000, months: 8, income: 120000 });
    live(root, draw);
  };

  // ================================================================ 2. Бюджет
  T.budget = (root, h) => {
    const B = h.DATA.baskets || [["need", "Қажеттілік", 50], ["want", "Қалау", 30], ["save", "Жинақ", 20]], KEYS = B.map(([k]) => k), N = 30;
    const F = { income: money("Айлық кіріс (қолға тиетін), ₸", { opt: 1, ph: "120 000" }) };
    const st = old(h, "budget"), str = (x) => (plain(x) ? String(x) : "");
    let rows = (Array.isArray(st.rows) ? st.rows.slice(0, N) : []).filter((r) => r && typeof r === "object").map((r) => ({ n: str(r.n), a: str(r.a), b: KEYS.includes(r.b) ? r.b : "need" }));
    root.innerHTML = `<div class="fn-bud"><div class="mk-row">${input(h, "income", F.income)}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-add>Жол қосу</button></p><p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ержанның мысалы</button></p></div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Шығындар"><table class="mk-tab fn-rows"><caption class="sr-only">Шығындар</caption><thead><tr><th scope="col">Атауы</th><th scope="col">Сомасы, ₸</th><th scope="col">Себеті</th><th scope="col"><span class="sr-only">Жою</span></th></tr></thead><tbody data-b></tbody></table></div>${LIM}
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-n></p><ol class="mk-bars" data-o></ol><ul class="mk-res" data-r></ul></div></div>`;
    const inc0 = root.querySelector("[name=income]"), tbody = root.querySelector("[data-b]");
    inc0.value = str(st.income);
    const read = reader(root, h, F);
    const tried = calm(root, h.tries(root, "budget", [
      ["Ержанның мысалында кірісті 105 600 ₸ ет. Қажеттілікке тимей, жинақты да сақтап, қалдықты 0 қыл.", (x) => x.inc === 105600 && x.need === 54000 && x.save > 0 && eq(x.bal, 0, 0.5),
        "Кіріс азайса, қажеттілік сол күйі қалады: бар ауырлық қалау мен жинаққа түседі. Екеуінің арасында өзің таңдайсың."],
      ["50/30/20 бағдарын дәл орында: әр себеттің үлесі бағдардан ең көбі 1%-ға ауытқысын (мысалы, жинақ 19-21% болса жарайды).", (x) => x.inc > 0 && B.every(([k, , aim]) => eq(x[k] / x.inc * 100, aim, 1 + 1e-9)),
        "Бағдарды кез келген табысқа қоюға болады: ол теңгемен емес, үлеспен берілген."],
      ["Жинағы кірістің 40%-ынан асатын, бірақ бәрібір тапшылықта тұрған бюджет құр.", (x) => x.inc > 0 && x.save / x.inc > 0.4 && x.bal < 0,
        "Жинақтың үлкен үлесі жеткіліксіз: тапшылықты қарызбен жапсаң, жинағаның шын мәнінде көбеймейді."],
    ]));
    const opts = (k) => B.map(([key, t]) => `<option value="${key}"${key === k ? " selected" : ""}>${h.esc(t)}</option>`).join("");
    const paint = () => {
      tbody.innerHTML = rows.length ? rows.map((r, i) => `<tr><td><input data-i="${i}" data-k="n" value="${h.esc(r.n)}" maxlength="60" autocomplete="off" aria-label="${i + 1}-жол: атауы"></td>
        <td><input data-i="${i}" data-k="a" type="text" inputmode="decimal" maxlength="24" autocomplete="off" value="${h.esc(r.a)}" aria-label="${i + 1}-жол: сомасы"></td>
        <td style="min-width:132px"><select data-i="${i}" data-k="b" aria-label="${i + 1}-жол: себеті">${opts(r.b)}</select></td>
        <td><button type="button" class="mk-x" data-del="${i}" aria-label="${i + 1}-жолды жою">×</button></td></tr>`).join("")
        : `<tr><td colspan="4">Әзірге бос: «Жол қосу» не «Ержанның мысалы».</td></tr>`;
      root.querySelector("[data-add]").disabled = rows.length >= N;
    };
    const sumOf = (r) => clamp(num(r.a, 0, true), 0, MAX);
    const draw = () => {
      const [, x] = read(() => rows.map((r, i) => {
        const n = parse(r.a, true), bad = String(r.a).trim() !== "" && !(n >= 0 && n <= MAX), el = tbody.querySelector(`[data-i="${i}"][data-k=a]`);
        if (el) { if (bad) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); }
        return bad && [`${i + 1}-жол: сомасына 0-ден ${fmt(h, MAX)} ₸-ге дейінгі сан жаз`, `Есепке алынғаны: ${tg(h, sumOf(r))}.`];
      }).filter(Boolean).concat(rows.length >= N ? [[`Ең көбі ${N} жол`, "Ұсақ шығындарды бір жолға біріктір."]] : []));
      const inc = x.income, sum = { need: 0, want: 0, save: 0 };
      rows.forEach((r) => { sum[r.b] += sumOf(r); });
      KEYS.forEach((k) => { sum[k] = Math.round(sum[k] * 100) / 100; });
      const total = sum.need + sum.want + sum.save, bal = Math.round((inc - total) * 100) / 100, base = inc > 0 ? inc : total || 1;
      put(root.querySelector("[data-s]"), inc > 0 ? (bal >= 0 ? `Қалдық: <b>${tg(h, bal)}</b>` : `Тапшылық: <b>${tg(h, -bal)}</b>`) : "Кірісіңді жаз.");
      root.querySelector("[data-n]").textContent = !total ? (inc > 0 ? "Енді шығындарыңды жолдап жаз: әр теңгенің орны болсын." : "") : !(inc > 0) ? "Кіріс жазылмағанша үлестер жалпы шығыннан есептеледі."
        : bal < -0.5 ? "Шығын кірістен асып тұр: айырма қарызбен не бұрынғы жинақтан жабылады." + (sum.want > 0 ? ` Алдымен қалау себетін қара: онда ${tg(h, sum.want)} тұр.` : "")
        : bal > 0.5 ? `Әлі бөлінбеген ақша бар. Оның бәрін жинаққа қоссаң, жинақтың үлесі ${pct(h, (sum.save + bal) / inc, 0)} болады.`
        : "Әр теңгенің орны бар." + (sum.save / inc >= 0.2 - 1e-9 ? " Жинақтың үлесі 20% бағдарынан кем емес." : " Бірақ жинақ 20% бағдарына жетпейді: қалау себетінен ауыстыруға бола ма?");
      put(root.querySelector("[data-o]"), B.map(([k, t, aim]) => `<li><span>${h.esc(t)}: ${tg(h, sum[k])} <small>(бағдар ${aim}%)</small></span><b>${pct(h, sum[k] / base, 0)}</b>
        <span class="mk-bar" aria-hidden="true"><i style="width:${clamp(sum[k] / base * 100, 0, 100).toFixed(1)}%"></i></span></li>`).join(""));
      const res = [
        ["Кіріс жазылған", inc > 0, "Қолға тиетін соманы жаз (11-сабақ)."],
        ["Кемінде 5 шығын жолы", rows.filter((r) => sumOf(r) > 0).length >= 5, "Жол, тамақ, байланыс, қалау, жинақ - бәрін жаз."],
        ["Бюджет теңгерілген: шығын кірістен аспайды", inc > 0 && bal >= 0, "Қалау себетінен бастап қысқарт."],
        ["Жинақ себеті бар", sum.save > 0, "«Алдымен өзіңе төле»: жинақты бөлек жол етіп жаз."],
        ["Жинақ кірістің кемінде 10%-ы", inc > 0 && sum.save / inc >= 0.1, "Бастау үшін 10%, бағдар 20%."],
      ];
      put(root.querySelector("[data-r]"), checks(h, res));
      if (ex.own()) h.put("budget", { income: inc || "", rows, need: sum.need, want: sum.want, save: sum.save, ok: res.slice(0, 4).every((t) => t[1]) });
      tried({ inc, bal, need: sum.need, want: sum.want, save: sum.save });
    };
    const ex = example(root, root.querySelector("[data-ex]"), () => ({ income: inc0.value, rows: rows.map((r) => ({ ...r })) }), (o) => { inc0.value = o.income; rows = o.rows.map((r) => ({ ...r })); paint(); draw(); },
      { income: "120000", rows: (h.DATA.example || []).map(([n, a, b]) => ({ n, a: String(a), b })) });
    live(root, (e) => {
      const t = e && e.target;
      if (t && t.dataset && t.dataset.i != null) { const r = rows[+t.dataset.i]; if (r) r[t.dataset.k] = t.value; }
      draw();
    });
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { rows.splice(+d.dataset.del, 1); paint(); draw(); return; }
      if (e.target.closest("[data-add]") && rows.length < N) { rows.push({ n: "", a: "", b: "need" }); paint(); draw(); const ins = tbody.querySelectorAll("input[data-k=n]"); ins[ins.length - 1].focus(); }
    });
    paint(); draw();
  };

  // ================================================================ 3. Ағып кететін ақша
  // Жол: «атауы, бағасы, айына неше рет». Соңғы бір не екі сан бөлік - бағасы мен саны, қалғаны - атауы. Түсініксіз жол skip-ке жиналады
  function parseLeaks(s) {
    const L = [], skip = [], isNum = (t, end) => new RegExp(`^\\d[\\d\\s\\u00a0.]*(₸|теңге|тенге|тг\\.?${end ? "|рет" : ""})?$`, "i").test(t);
    String(s || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
      const p = l.split(/[,;]/).map((t) => t.trim()).filter(Boolean);
      let c = 0;
      while (c < p.length && isNum(p[p.length - 1 - c], c === 0)) c++;
      const val = (t) => num(t.replace(/(₸|теңге|тенге|тг\.?|рет)$/i, ""), 0, true), a = c ? val(p[p.length - c]) : 0, k = c === 2 ? val(p[p.length - 1]) : 1;
      // соңғы сан жалғыз болып, алдында да цифр тұрса («Сусын, 600/ай, 20»), қайсысы баға екені белгісіз: жорамалдамаймыз
      if (c < 1 || c > 2 || c === p.length || (c === 1 && (/рет$/i.test(p[p.length - 1]) || (p.length > 2 && /\d/.test(p[p.length - 2])))) || !(a > 0 && a <= MAX) || !(k > 0 && k <= 1000) || L.length >= 20) skip.push(l); else L.push({ n: p.slice(0, -c).join(", "), a, k });
    });
    return { L, skip };
  }
  T.leak = (root, h) => {
    const F = { r: { t: "Жинақтың мөлшерлемесі, жылына %", lo: 0, hi: 40, v: 10 } };
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("d", "Әр жолға: «атауы, бір реттік бағасы, айына неше рет»", "Сусын, 600, 20\nЖеткізу, 900, 8\nВидео жазылым, 2500, 1", "area")}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ержанның мысалы</button></p>
      <div class="mk-row">${input(h, "r", F.r)}</div>${LIM}
      <p class="mk-note">Мөлшерлеме шартты: ақшаны жинаққа салсаң не болатынын көрсету үшін.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-n></p><div class="mk-tw" tabindex="0" role="region" aria-label="Шығындар"><table class="mk-tab"><caption class="sr-only">Шығындар</caption><thead><tr><th scope="col">Шығын</th><th scope="col">Айына</th><th scope="col">Жылына</th></tr></thead><tbody data-t></tbody></table></div>
      <p class="mk-score" data-f style="margin-top:12px"></p><ul class="mk-res" data-r></ul></div></div>`;
    const area = root.querySelector("[name=d]");
    area.rows = 5; area.maxLength = 2000;
    fill(root, h, "leak");
    const five = (mo, r) => { const i = r / 12; return i > 0 ? mo * (Math.pow(1 + i, 60) - 1) / i : mo * 60; };
    const read = reader(root, h, F);
    const tried = calm(root, h.tries(root, "leak", [
      ["Тізімде кемінде төрт шығын қалсын, бірақ олардың жылдық сомасы 150 000 ₸-ден аспасын.", (x) => x.L.length >= 4 && x.mo * 12 <= 150000, "Бәрін өшірудің қажеті жоқ: жиілікті екі есе азайтсаң, сол шығынның жылдық сомасы да екі есе азаяды."],
      ["Бағасы 1 000 ₸-ден арзан бір ғана шығын жылына 200 000 ₸-ден асып кетсін.", (x) => x.L.some((l) => l.a < 1000 && l.a * l.k * 12 > 200000), "Шығынның салмағын бағасы емес, жиілігі шешеді."],
      ["5 жылда пайыз өзің салған ақшадан да көп болатын ең аз бүтін мөлшерлемені тап.", (x) => x.mo > 0 && Number.isInteger(x.r) && five(1, x.r / 100) > 120 && five(1, x.r / 100 - 0.01) <= 120,
        "Ол үшін жылына 26% керек екен. 10%-бен 5 жылда жиналғанның көбі - өз ақшаң: пайызға уақыт керек."],
    ]));
    const draw = () => {
      let L = [];
      const [v, x] = read((_, o) => {
        const p = parseLeaks(o.d);
        L = p.L;
        return p.skip.length ? [[`Есепке алынбаған жол: ${p.skip.slice(0, 3).map((t) => `«${cut(t, 30)}»`).join(", ")}${p.skip.length > 3 ? " және басқасы" : ""}`, L.length >= 20 ? "Ең көбі 20 шығын: ұқсастарын біріктір." : "Үлгі: Сусын, 600, 20. Баға мен сан бүтін болсын, арасын үтірмен бөл."]] : [];
      });
      const mo = L.reduce((s, l) => s + l.a * l.k, 0), fv = five(mo, x.r / 100), big = L.slice().sort((a, b) => b.a * b.k - a.a * a.k)[0];
      put(root.querySelector("[data-s]"), L.length ? `Жылына: <b>${tg(h, mo * 12)}</b>` : "Шығынды «атауы, бағасы, айына неше рет» деп жаз.");
      root.querySelector("[data-n]").textContent = L.length > 1 ? `Тек бір шығын («${cut(big.n, 40)}») осы соманың ${pct(h, big.a * big.k / mo, 0)} бөлігін алады: алдымен соны қара.` : "";
      put(root.querySelector("[data-t]"), L.map((l) => `<tr><th scope="row">${h.esc(cut(l.n, 60))}</th><td>${tg(h, l.a * l.k)}</td><td>${tg(h, l.a * l.k * 12)}</td></tr>`).join("")
        + (L.length ? `<tr><th scope="row">Барлығы</th><td><b>${tg(h, mo)}</b></td><td><b>${tg(h, mo * 12)}</b></td></tr>` : ""));
      put(root.querySelector("[data-f]"), L.length ? `Осы ақшаны ай сайын жинаққа салсаң, 5 жылда: <b>${tg(h, fv)}</b> (оның ${tg(h, fv - mo * 60)} - пайыз).` : "");
      put(root.querySelector("[data-r]"), checks(h, [
        ["Кемінде 3 қайталанатын шығын жазылды", L.length >= 3, "Бір апта бойы шығыныңды жаз: сусын, жеткізу, жазылым, ойын."],
        [big ? `Ең үлкені: ${cut(big.n, 40)} (жылына ${tg(h, big.a * big.k * 12)})` : "Ең үлкен шығын табылды", !!big, "Алдымен ең үлкенінен баста: азайту не тоқтату."],
      ]));
      if (ex.own()) h.put("leak", Object.assign({}, v, { month: Math.round(mo), year: Math.round(mo * 12) }));
      tried({ L, mo, r: x.r });
    };
    const ex = example(area.closest(".mk-f"), root.querySelector("[data-ex]"), () => ({ d: area.value }), (o) => { area.value = o.d; draw(); }, { d: "Сусын, 600, 20\nЖеткізу, 900, 8\nВидео жазылым, 2500, 2\nОйындағы сатып алу, 1500, 2" });
    live(root, draw);
  };

  // ================================================================ 4. Қаржы жастығы
  T.cushion = (root, h) => {
    const F = { need: money("Айлық қажетті шығын, ₸", { opt: 1, ph: "54 000" }), have: money("Қазір бар, ₸", { opt: 1, ph: "12 000" }), add: money("Айына қосамын, ₸", { opt: 1, ph: "6 000" }) };
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${input(h, "need", F.need)}
      <label class="mk-f mk-f-s"><span>Неше айлық жастық</span><select name="k"><option value="1">1 ай</option><option value="3" selected>3 ай</option><option value="6">6 ай</option></select></label></div>
      <div class="mk-row">${input(h, "have", F.have)}${input(h, "add", F.add)}</div>${LIM}
      <div class="mk-row"><p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-bud>Бюджеттен алу (қажеттілік себеті)</button></p><p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ержанның мысалы</button></p></div><p class="mk-note" data-m></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-n></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    fill(root, h, "cushion");
    const sel = root.querySelector("[name=k]"), read = reader(root, h, F);
    if (!sel.value) sel.value = "3";
    const tried = calm(root, h.tries(root, "cushion", [
      ["Шығын 54 000 ₸, 3 айлық жастық, қолда 12 000 ₸. Жинау дәл 10 айға созылатын жарнаны тап.", (x) => x.need === 54000 && x.k === 3 && x.have === 12000 && x.mon === 10, "Қалған соманы ай санына бөлесің: 150 000 / 10 = 15 000 ₸. Сәл көбірек салсаң да мерзім сол, тек соңғы жарна кішірейеді."],
      ["Жарна 6 000 ₸, қолда 12 000 ₸ болып қалсын: айлық шығынды азайтып, 3 айлық жастықты 18 айға жетпей жинап үлгер.", (x) => x.need > 0 && x.k === 3 && x.add === 6000 && x.have === 12000 && x.mon > 0 && x.mon < 18, "Айлық шығын 1 000 ₸ азайса, мақсат бірден 3 000 ₸ кемиді: үнем мұнда үш есе әсер етеді."],
      ["6 айлық жастық 24 айдан кешікпей дайын болсын, бірақ айлық жарна қажетті шығынның 10%-ынан аспасын.", (x) => x.need > 0 && x.k === 6 && x.add > 0 && x.add <= x.need * 0.1 + 1e-6 && x.mon <= 24,
        "Мұндай жарна 24 айда 2,4 айлық қор ғана береді: қалғаны басында-ақ қолыңда болуы керек екен."],
    ]));
    const long = (m) => (m >= 12 ? ` (${fmt(h, Math.floor(m / 12))} жыл${m % 12 ? ` ${m % 12} ай` : ""})` : "");
    const draw = () => {
      const [v, x] = read(), need = x.need, k = [1, 3, 6].includes(+v.k) ? +v.k : 3, have = x.have, add = x.add;
      const need1 = Math.max(0, need - have), target = need * k, rest = Math.max(0, target - have), mon = rest === 0 ? 0 : add > 0 ? Math.ceil(rest / add - 1e-9) : Infinity;
      put(root.querySelector("[data-s]"), need > 0 ? `Жастық: <b>${tg(h, target)}</b>` : "Айлық қажетті шығыныңды жаз.");
      root.querySelector("[data-n]").textContent = !(need > 0) ? "" : rest === 0 ? `Табыс тоқтап қалса да, қолдағы ақша ${dec(h, have / need)} айға жетеді.`
        : (have > 0 ? `Табыс тоқтап қалса, қолдағы ақша қазір ${dec(h, have / need)} айға жетеді.` : "Қазір қор жоқ: күтпеген шығын қарызға апаруы мүмкін.")
          + (mon > 24 && isFinite(mon) && k > 1 && need1 > 0 ? ` Толық жастыққа дейін ұзақ: алдымен бір айлық шығынды кезең етіп ал, оған ${Math.ceil(need1 / add - 1e-9)} ай керек.` : "");
      put(root.querySelector("[data-st]"), need > 0 ? [`${tg(h, need)} × ${k} ай = <b>${tg(h, target)}</b>`, `Қалғаны: <b>${tg(h, rest)}</b>`,
        rest === 0 ? "Жастық дайын ✓" : isFinite(mon) ? `${tg(h, rest)} / ${tg(h, add)} → <b>${fmt(h, mon)} ай</b>${long(mon)}` : "Айлық жарнаны жаз: әйтпесе жастық толмайды."].map((t) => `<li>${t}</li>`).join("") : "");
      const res = [
        ["Мақсатты сома есептелді", target > 0, "Айлық қажетті шығынды жаз."],
        ["Жастыққа айлық жарна бар не ол дайын", target > 0 && (rest === 0 || add > 0), "Аз болса да тұрақты жарна бөл."],
        ["Жинау мерзімі 24 айдан аспайды", target > 0 && mon <= 24, "Алдымен бір айлық шығыннан баста, сосын үлкейт."],
        ["Кемінде 3 айлық жастық жоспарланды", need > 0 && k >= 3, "Бір ай - бастау, бағдар - 3-6 ай."],
      ];
      put(root.querySelector("[data-r]"), checks(h, res));
      if (ex.own()) h.put("cushion", Object.assign({}, v, { target: Math.round(target), months: isFinite(mon) ? mon : null, ok: res.slice(0, 3).every((t) => t[1]) }));
      tried({ need, k, have, add, mon });
    };
    root.querySelector("[data-bud]").addEventListener("click", () => {
      const b = old(h, "budget"), m = root.querySelector("[data-m]");
      if (num(b.need, 0, true) > 0) { root.querySelector("[name=need]").value = b.need; m.textContent = `Бюджеттегі қажеттілік себеті: ${tg(h, num(b.need, 0, true))}.`; draw(); }
      else m.textContent = "Алдымен 2-сабақтағы бюджетті толтыр.";
    });
    const ex = example(root, root.querySelector("[data-ex]"), () => h.readForm(root), (o) => { h.fillForm(root, o); draw(); }, { need: 54000, k: "3", have: 12000, add: 6000 });
    live(root, draw);
  };

  // ================================================================ 5. Күрделі пайыз
  function barsSvg(rows, h, cap) {
    const max = Math.max(...rows.map((r) => r.bal), 1), W = 320, H = 200, L = max > 2e15 ? 88 : 62, B = 28, bw = (W - L - 6) / rows.length;
    // бөліктері дөңгелек шкала: 0, 500 мың, 1 млн ...
    const p = Math.pow(10, Math.floor(Math.log10(max / 4))), step = [1, 2, 2.5, 5, 10].map((s) => s * p).find((s) => s * 4 >= max), n = Math.ceil(max / step - 1e-9), top = step * n;
    const y = (v) => H - B - (v / top) * (H - B - 12), unit = [[1e21, " млрд трлн"], [1e18, " млн трлн"], [1e15, " мың трлн"], [1e12, " трлн"], [1e9, " млрд"], [1e6, " млн"], [1e3, " мың"], [1, ""]].find(([u]) => step >= u || u === 1);
    let g = `<line x1="${L}" y1="${H - B}" x2="${W - 2}" y2="${H - B}" class="fn-ax"/>`;
    for (let t = 0; t <= n; t++) g += `<text x="${L - 6}" y="${(y(step * t) + 4).toFixed(1)}" text-anchor="end" class="fn-tk">${t ? dec(h, step * t / unit[0], 2) + unit[1] : 0}</text>`;
    rows.forEach((r, i) => {
      const x = L + i * bw + bw * 0.15, w = bw * 0.7;
      g += `<rect x="${x.toFixed(1)}" y="${y(r.paid).toFixed(1)}" width="${w.toFixed(1)}" height="${(H - B - y(r.paid)).toFixed(1)}" class="fn-paid"/>`;
      if (r.bal > r.paid) g += `<rect x="${x.toFixed(1)}" y="${y(r.bal).toFixed(1)}" width="${w.toFixed(1)}" height="${(y(r.paid) - y(r.bal)).toFixed(1)}" class="fn-int"/>`;
      if (rows.length <= 12 || r.y % (rows.length > 25 ? 10 : 5) === 0) g += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" class="fn-tk">${r.y}</text>`;
    });
    return `<svg class="fn-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${h.esc(cap)}">${g}</svg><p class="fn-leg"><span class="fn-k fn-paid"></span>Салғаның <span class="fn-k fn-int"></span>Пайыздан</p>`;
  }
  T.compound = (root, h) => {
    const F = { P: money("Бастапқы сома, ₸", { v: 100000 }), add: money("Айлық жарна, ₸", { v: 10000 }), r: { t: "Жылдық мөлшерлеме, %", lo: 0, hi: 60, v: 10, s: 1 }, y: { t: "Мерзімі, жыл", lo: 1, hi: 50, int: 1, v: 10, s: 1 } };
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${input(h, "P", F.P)}${input(h, "add", F.add)}</div>
      <div class="mk-row">${input(h, "r", F.r)}${input(h, "y", F.y)}
      <label class="mk-f mk-f-s"><span>Капиталдандыру</span><select name="m"><option value="12" selected>ай сайын</option><option value="4">тоқсан сайын</option><option value="1">жыл сайын</option></select></label></div>${LIM}
      <p class="mk-note">Мөлшерлеме шартты, барлық мерзімде өзгермейді деп алынған.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-n></p><ol class="mk-tips" data-st></ol><div data-c></div></div></div>`;
    fill(root, h, "compound");
    const sel = root.querySelector("[name=m]"), read = reader(root, h, F), base = grow(100000, 10000, 0.1, 10, 12).pop().bal;
    if (!sel.value) sel.value = "12";
    const tried = calm(root, h.tries(root, "compound", [
      ["Жарна 0 ₸, мерзімі 10 жыл: 100 000 ₸-ні екі есеге жуық өсіретін мөлшерлемені тап (190 000-210 000 ₸ болсын).", (x) => x.P === 100000 && x.add === 0 && x.Y === 10 && x.bal >= 190000 && x.bal <= 210000, "72 / 10 = 7,2%: 72 ережесі мерзімнен мөлшерлемені де табады."],
      ["Бастапқы сома 0 ₸, жарна 5 000 ₸, мөлшерлеме 10%, капиталдандыру ай сайын: бастапқы мысалдағы 2 319 154 ₸-ден асатын ең қысқа мерзімді тап.", (x) => x.m === 12 && x.P === 0 && x.add === 5000 && eq(x.r, 0.1) && x.bal > base && x.prev <= base, "Жарна екі есе аз, бастапқы ақша жоқ, ал қосымша кететіні 6 жыл ғана: соңғы жылдары пайыз жарнадан тез өсіреді."],
      ["Ай сайынғы капиталдандыруда тиімді мөлшерлеме жазылғанынан 1 пайыздық тармақтан да артық болсын (мысалы, 11% орнына 12%-дан көп).", (x) => x.m === 12 && x.eff - x.r > 0.01, "10%-да айырма 0,47 тармақ қана еді. Мөлшерлеме өскен сайын жиілік маңыздырақ: несиеде де солай."],
    ]));
    live(root, () => {
      const [v, x] = read(), P = x.P, add = x.add, r = x.r / 100, Y = x.y, m = [1, 4, 12].includes(+v.m) ? +v.m : 12, rows = grow(P, add, r, Y, m), last = rows[rows.length - 1];
      const eff = Math.pow(1 + r / m, m) - 1, dbl = eff > 0 ? Math.log(2) / Math.log(1 + eff) : Infinity, sim = simple(P, add, r, Y), won = Math.round(last.bal) - Math.round(last.paid), plus = Math.round(last.bal) - Math.round(sim);
      put(root.querySelector("[data-s]"), `${Y} жылда: <b>${tg(h, last.bal)}</b>`);
      root.querySelector("[data-n]").textContent = !(last.paid > 0) ? "Бастапқы соманы не айлық жарнаны жаз: өсетін ақша әзірге жоқ." : !(r > 0) ? "Пайыз жоқ: бұл - тек өзің салған ақша."
        : won / last.bal > 0.995 ? "Соңғы соманы түгелге жуық пайыз әкелді." : `Соңғы соманың ${pct(h, won / last.bal, 0)} бөлігін пайыз әкелді, қалғанын өзің салдың.`;
      put(root.querySelector("[data-st]"), [`Салғаның: <b>${tg(h, last.paid)}</b>, пайыздан: <b>${tg(h, won)}</b>`,
        `Жай пайызбен болар еді: ${tg(h, sim)}. ` + (plus > -0.5 ? `Күрделі пайыздың артықшылығы: <b>${tg(h, plus)}</b>` : `Мұнда жай пайыз сәл көбірек береді, айырмасы: <b>${tg(h, -plus)}</b>. Жылдар өткен сайын бұл өзгереді`),
        `Тиімді жылдық мөлшерлеме: (1 + ${pct(h, r, 2)} / ${m})^${m} - 1 = <b>${pct(h, eff, 2)}</b>`,
        r > 0 ? `Екі есе өсу: 72 ережесі ≈ <b>${dec(h, 72 / (r * 100))} жыл</b>, дәл есеп ln 2 / ln(1 + ${pct(h, eff, 2)}) = <b>${dec(h, dbl)} жыл</b>` : "Мөлшерлеме 0%: ақша тек жарнамен өседі."]
        .map((t) => `<li>${t}</li>`).join(""));
      put(root.querySelector("[data-c]"), last.paid > 0 ? barsSvg(rows.slice(1), h, `Жыл сайынғы сома: ${Y} жылда ${fmt(h, last.bal)} теңге`) : "");
      h.put("compound", Object.assign({}, v, { final: Math.round(last.bal) }));
      tried({ P, add, r, Y, m, eff, bal: last.bal, prev: rows[Y - 1].bal });
    });
  };

  // ================================================================ 6. Инфляция
  T.inflation = (root, h) => {
    const F = { S: money("Сома (не себеттің бүгінгі бағасы), ₸", { v: 270000 }), n: { t: "Депозит, жылына %", lo: 0, hi: 80, v: 12, s: 1 }, i: { t: "Инфляция, жылына %", lo: -10, hi: 80, v: 9, s: 1 }, t: { t: "Жыл саны", lo: 1, hi: 30, int: 1, v: 5, s: 1 } };
    root.innerHTML = `<div class="mk-grid2"><div>${input(h, "S", F.S)}
      <div class="mk-row">${input(h, "n", F.n)}${input(h, "i", F.i)}${input(h, "t", F.t)}</div>${LIM}
      <p class="mk-note">Мөлшерлемелер шартты. Ресми инфляцияны статистика органы жариялайды.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-n></p><ol class="mk-tips" data-st></ol>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Жыл сайынғы баға мен депозит"><table class="mk-tab"><caption class="sr-only">Жыл сайын</caption><thead><tr><th scope="col">Жыл</th><th scope="col">Себеттің бағасы</th><th scope="col">Депозитте</th><th scope="col">Депозиттің бүгінгі күші</th></tr></thead><tbody data-t></tbody></table></div></div></div>`;
    fill(root, h, "inflation");
    const read = reader(root, h, F);
    const tried = calm(root, h.tries(root, "inflation", [
      ["Инфляция 9% болып қалсын: депозиттегі ақшаның сатып алу күші өспейтін де, кемімейтін де мөлшерлемені тап.", (x) => eq(x.i, 0.09) && eq(x.real, 0, 5e-5), "Сан өседі, ал алатын затың сол күйі қалады: нақты табыс осындайда 0%."],
      ["Инфляция 9%: қолма-қол жатқан ақшаның күші екі еседен көп азаятын ең қысқа мерзімді тап.", (x) => eq(x.i, 0.09) && Math.pow(1 + x.i, x.t) >= 2 && Math.pow(1 + x.i, x.t - 1) < 2, "72 / 9 = 8: ереже бағаға да жүреді. Дәл есепте 8 жылда сәл жетпейді, ал 9 жылда шектен асады."],
      ["Депозит пен инфляцияның жай айырмасы нақты мөлшерлемеден 3 пайыздық тармақтан артық алшақтасын.", (x) => Math.abs(x.n - x.i - x.real) > 0.03, "Сандар кішкентай кезде жай азайту жарайды, ал инфляция мен айырма үлкейсе, ол қатты жаңылыстырады: сонда Фишер теңдеуі керек."],
    ]));
    live(root, () => {
      const [v, x] = read(), S = x.S, n = x.n / 100, i = x.i / 100, t = x.t, real = fisher(n, i), at = (r, y) => S * Math.pow(1 + r, y), gap = Math.round(at(n, t)) - Math.round(at(i, t));
      put(root.querySelector("[data-s]"), `Нақты мөлшерлеме: <b>${pct(h, real, 2)}</b>`);
      root.querySelector("[data-n]").textContent = !(S > 0) ? "Соманы жаз: сонда бағаның өсуі мен депозитті теңгемен салыстырасың."
        : Math.abs(gap) < 0.5 ? `${t} жылдан кейін депозиттегі ақша дәл сол себетке жетеді: артылмайды да, кемімейді де.`
        : gap > 0 ? `${t} жылдан кейін депозиттегі ақша себетке жетеді, үстіне ${tg(h, gap)} артылады.` : `${t} жылдан кейін депозиттегі ақша сол себетке жетпейді: ${tg(h, -gap)} кем.`;
      put(root.querySelector("[data-st]"), [`Фишер: (1 + ${pct(h, n)}) / (1 + ${i < 0 ? `(${pct(h, i)})` : pct(h, i)}) - 1 = <b>${pct(h, real, 2)}</b> (жай азайтсаң, ${pct(h, n - i)})`,
        `${t} жылдан кейін себет: ${tg(h, S)} × (1 + ${i < 0 ? `(${pct(h, i)})` : pct(h, i)})^${t} = <b>${tg(h, at(i, t))}</b>`,
        `Үйде қолма-қол жатқан ${tg(h, S)} сол кезде бүгінгі ақшамен: <b>${tg(h, S / Math.pow(1 + i, t))}</b>`,
        Math.abs(real) < 5e-5 ? "Нақты мөлшерлеме нөл: ақша өссе де, сатып алу қабілеті өзгермейді." : real < 0 ? "Нақты мөлшерлеме теріс: депозиттегі ақша өссе де, сатып алу қабілеті азаяды." : "Нақты мөлшерлеме оң: ақша баға өсуінен озады."].map((q) => `<li>${q}</li>`).join(""));
      let tr = "";
      for (let y = 1; y <= t; y++) tr += `<tr><th scope="row" style="min-width:0">${y}</th><td>${tg(h, at(i, y))}</td><td>${tg(h, at(n, y))}</td><td>${tg(h, at(real, y))}</td></tr>`;
      put(root.querySelector("[data-t]"), tr);
      h.put("inflation", Object.assign({}, v, { real: +real.toFixed(4) }));
      tried({ n, i, t, real });
    });
  };

  // ================================================================ 7. Несие кестесі
  T.loan = (root, h) => {
    const F = { S: money("Несие сомасы, ₸", { v: 600000 }), r: { t: "Жылдық мөлшерлеме, %", lo: 0, hi: 100, v: 24, s: 1 }, n: { t: "Мерзімі, ай", lo: 1, hi: 360, int: 1, v: 12, s: 1 } };
    root.innerHTML = `<div class="mk-row">${input(h, "S", F.S)}${input(h, "r", F.r)}${input(h, "n", F.n)}</div>${LIM}
      <div class="mk-out" aria-live="polite"><div class="mk-tw" tabindex="0" role="region" aria-label="Екі төлем түрін салыстыру"><table class="mk-tab"><caption class="sr-only">Екі төлем түрін салыстыру</caption><thead><tr><th scope="col"><span class="sr-only">Көрсеткіш</span></th><th scope="col">Аннуитет</th><th scope="col">Сараланған</th></tr></thead><tbody data-c></tbody></table></div>
      <p class="mk-score" data-s style="margin-top:12px"></p><p class="mk-score" data-n></p>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Кесте</span><select name="type"><option value="ann">Аннуитет</option><option value="diff">Сараланған</option></select></label></div>
      <div class="mk-tw fn-sched" tabindex="0" role="region" aria-label="Төлем кестесі"><table class="mk-tab"><caption class="sr-only">Төлем кестесі</caption><thead><tr><th scope="col">Ай</th><th scope="col">Төлем</th><th scope="col">Пайыз</th><th scope="col">Негізгі қарыз</th><th scope="col">Қалғаны</th></tr></thead><tbody data-t></tbody></table></div></div>`;
    fill(root, h, "loan");
    const sel = root.querySelector("[name=type]"), read = reader(root, h, F), $ = (q) => root.querySelector(q);
    if (!sel.value) sel.value = "ann";
    const first = (S, r, n) => S / n + S * r / 12, same = (x) => x.S === 600000 && eq(x.r, 0.24);
    const tried = calm(root, h.tries(root, "loan", [
      ["600 000 ₸, 24%: аннуитеттің айлық төлемін 40 000 ₸-ден төмен түсір. Артық төлемді де бақыла.", (x) => same(x) && x.a < 40000, "Мерзім ұзарса, айлық төлем жеңілдейді, ал артық төлем өседі: 12 айда ол 80 829 ₸ еді."],
      ["Сол несиенің сараланған түрінде бірінші төлемі 50 000 ₸-ден аспайтын ең қысқа мерзімді тап.", (x) => same(x) && first(x.S, x.r, x.n) <= 50000 && first(x.S, x.r, x.n - 1) > 50000, "16 ай. Аннуитетке 14 ай жетер еді: сараланған төлемнің алғашқы айлары ауырырақ."],
      ["24%-бен алынған несиенің аннуитеттегі артық төлемі алған соманың өзінен асып кетсін.", (x) => x.S > 0 && eq(x.r, 0.24) && x.over > x.S, "Бұл мерзім 80 айға жеткенде болады. Соманы екі есе өзгертсең де, шек сол күйі қалады."],
    ]));
    live(root, () => {
      const [v, x] = read(), S = x.S, r = x.r / 100, n = x.n;
      if (!(S > 0)) { put($("[data-c]"), ""); put($("[data-t]"), ""); $("[data-s]").textContent = "Несие сомасын жаз."; $("[data-n]").textContent = ""; h.put("loan", Object.assign({}, v, { ann: 0, overA: 0, overD: 0 })); return; }
      const a = schedule(S, r, n, "ann"), d = schedule(S, r, n, "diff"), tot = (l) => l.reduce((s, q) => s + q.pay, 0), ta = tot(a), td = tot(d);
      const row = (t, p, q) => `<tr><th scope="row">${t}</th><td>${p}</td><td>${q}</td></tr>`;
      put($("[data-c]"), row("Бірінші төлем", tg(h, a[0].pay), tg(h, d[0].pay)) + row("Соңғы төлем", tg(h, a[n - 1].pay), tg(h, d[n - 1].pay))
        + row("Жалпы төлем", tg(h, ta), tg(h, td)) + row("Артық төлем (пайыз)", `<b>${tg(h, ta - S)}</b>`, `<b>${tg(h, td - S)}</b>`));
      put($("[data-s]"), !(r > 0) ? "Мөлшерлеме 0%: екі түрде де тек негізгі қарыз төленеді." : n === 1 ? "Бір төлеммен жабылатын несиеде екі түрдің айырмасы жоқ."
        : `Сараланған төлемде артық төлем <b>${tg(h, Math.round(ta - S) - Math.round(td - S))}</b> аз, бірақ бірінші төлем <b>${tg(h, Math.round(d[0].pay) - Math.round(a[0].pay))}</b> көп.`);
      $("[data-n]").textContent = (r > 0 ? `Аннуитетте әр 100 ₸ қарызға ${dec(h, ta / S * 100)} ₸ қайтарасың. ` : "") + `Басқа несие болмаса, айлық төлем табыстың үштен бірінен аспауы үшін табыс кемінде ${tg(h, Math.ceil(a[0].pay * 3 - 1e-6))} болғаны жөн.`;
      const sch = v.type === "diff" ? d : a;
      put($("[data-t]"), sch.map((q) => `<tr><th scope="row">${q.k}</th><td>${tg(h, q.pay)}</td><td>${tg(h, q.int)}</td><td>${tg(h, q.prin)}</td><td>${tg(h, q.rest)}</td></tr>`).join(""));
      h.put("loan", Object.assign({}, v, { ann: Math.round(a[0].pay), overA: Math.round(ta - S), overD: Math.round(td - S) }));
      tried({ S, r, n, a: a[0].pay, over: ta - S });
    });
  };

  // ================================================================ 8. Жылдық тиімді мөлшерлеме: екі ұсыныс
  function offer(o) {
    if (!(o.S > 0 && o.n >= 1 && o.f1 < o.S)) return null;
    const pay = annuity(o.S, o.r, o.n) + o.fm, got = o.S - o.f1;
    return Object.assign({}, o, { pay, got, total: pay * o.n + o.f1, cost: pay * o.n - got, ear: ear(got, Array(o.n).fill(pay)) });
  }
  T.apr = (root, h) => {
    const F = {}, side = (k, t) => {
      const f = { S: money("Сомасы, ₸", { opt: 1, ph: "600 000" }), r: { t: "Мөлшерлеме, жылына %", lo: 0, hi: 200, opt: 1, ph: "18", s: 1 }, n: { t: "Мерзімі, ай", lo: 1, hi: 360, int: 1, opt: 1, ph: "12", s: 1 },
        f1: money("Бір реттік комиссия, ₸", { opt: 1, ph: "0", s: 1 }), fm: money("Айлық қызмет ақысы, ₸", { opt: 1, ph: "0", s: 1 }) };
      Object.keys(f).forEach((q) => { f[q].n = `${t[0]}: ${f[q].t}`; F[k + q] = f[q]; });
      const i = (q) => input(h, k + q, f[q]);
      return `<fieldset class="fn-of"><legend>${t}</legend><div class="mk-row">${i("S")}${i("r")}${i("n")}</div><div class="mk-row">${i("f1")}${i("fm")}</div></fieldset>`;
    };
    root.innerHTML = `<div class="fn-apr"><div class="fn-ofs">${side("a", "А ұсынысы")}${side("b", "Б ұсынысы")}</div>${LIM}<p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ағасының мысалы</button></p>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-n></p><div class="mk-tw" tabindex="0" role="region" aria-label="Екі ұсынысты салыстыру"><table class="mk-tab"><caption class="sr-only">Екі ұсынысты салыстыру</caption><thead><tr><th scope="col"><span class="sr-only">Көрсеткіш</span></th><th scope="col">А</th><th scope="col">Б</th></tr></thead><tbody data-t></tbody></table></div><ul class="mk-res" data-r></ul></div></div>`;
    fill(root, h, "apr");
    const read = reader(root, h, F), like = (A, B) => A && B && A.S === 600000 && B.S === 600000 && eq(A.r, 0.22) && eq(B.r, 0.18) && !A.f1 && !A.fm && A.n === B.n;
    const tried = calm(root, h.tries(root, "apr", [
      ["Ағасының мысалында Б-ның тек комиссияларын азайтып, оны А-дан арзан ет. Біреуі болса да қалсын.", ({ A, B }) => like(A, B) && A.n === 12 && B.f1 + B.fm > 0 && B.ear < A.ear, "12 айда 18% бен 22%-дың арасы шамамен 12 000 ₸ бір реттік комиссияны ғана көтереді: одан асса, төмен мөлшерлеменің пайдасы жоғалады."],
      ["Б-да тек 30 000 ₸ бір реттік комиссия қалсын. Екі мерзімді бірдей ұзартып, Б-ны арзан ет.", ({ A, B }) => like(A, B) && B.f1 === 30000 && !B.fm && B.ear < A.ear, "Бір реттік комиссия ұзақ мерзімге жайылып, жылдық салмағы азаяды. Бірақ мерзіммен бірге жалпы төлем өседі."],
      ["Б-ның мөлшерлемесі 0% болсын, бірақ сомасы мен мерзімі бірдей А-дан бәрібір қымбат шықсын.", ({ A, B }) => A && B && A.S === B.S && A.n === B.n && B.r === 0 && A.r > 0 && B.ear > A.ear, "«0%» деген жазу тегін несие дегенді білдірмейді: бағаны комиссия мен айлық ақы да құрайды."],
    ]));
    const draw = () => {
      const [v, x] = read((q) => ["a", "b"].filter((k) => q[k + "S"] > 0 && q[k + "f1"] >= q[k + "S"]).map((k) => [`${k === "a" ? "А" : "Б"}: комиссия несие сомасынан аз болуы керек`, "Әйтпесе қолға ақша тимейді, салыстыратын ештеңе қалмайды."]));
      const has = (k, q) => isFinite(parse(v[k + q]));
      const pick = (k) => (has(k, "r") && has(k, "n") ? offer({ S: x[k + "S"], r: x[k + "r"] / 100, n: x[k + "n"], f1: x[k + "f1"], fm: x[k + "fm"] }) : null);
      const A = pick("a"), B = pick("b"), c = (o, f) => (o ? f(o) : "-");
      const row = (t, f) => `<tr><th scope="row">${t}</th><td>${c(A, f)}</td><td>${c(B, f)}</td></tr>`;
      put(root.querySelector("[data-t]"), row("Номиналды мөлшерлеме", (o) => pct(h, o.r)) + row("Қолға түседі", (o) => tg(h, o.got)) + row("Айлық төлем", (o) => tg(h, o.pay))
        + row("Жалпы төлем (комиссиямен)", (o) => tg(h, o.total)) + row("Несиенің бағасы", (o) => tg(h, o.cost)) + row("Жылдық тиімді мөлшерлеме", (o) => `<b>${high(h, o.ear)}</b>`));
      const both = !!(A && B), tie = both && eq(A.ear, B.ear, 5e-5), best = !both || tie ? "" : A.ear < B.ear ? "А" : "Б", twin = both && A.S === B.S && A.n === B.n;
      put(root.querySelector("[data-s]"), !both ? "Екі ұсыныстың сомасын, мөлшерлемесін және мерзімін жаз." : tie ? `Екеуінің бағасы бірдей (тиімді мөлшерлеме ${high(h, A.ear)})` : `Арзаны: <b>${best} ұсынысы</b> (тиімді мөлшерлеме ${high(h, Math.min(A.ear, B.ear))})`);
      const trap = both && !tie && (A.ear < B.ear ? A.r > B.r : B.r > A.r);
      root.querySelector("[data-n]").textContent = !both || tie ? "" : (trap ? "Номиналды мөлшерлемесі төмен ұсыныс қымбат болып шықты: бағасын үстеме төлемдер (комиссия, айлық ақы) өсірді."
          : A.r === B.r ? "Номиналды мөлшерлемесі бірдей, ал бағасы бөлек: айырма үстеме төлемдер мен мерзімнен шықты." : "Мұнда номиналды мөлшерлеме де, тиімді мөлшерлеме де бір ұсынысты көрсетіп тұр.")
        + (twin && Math.abs(A.cost - B.cost) >= 1 ? ` Теңгемен айырмасы: ${tg(h, Math.abs(Math.round(A.cost) - Math.round(B.cost)))}.` : "");
      const res = [
        ["Екі ұсыныс та толтырылды", both, "Сомасы, мөлшерлемесі және мерзімі керек."],
        ["Тиімді мөлшерлеме номиналдыдан жоғары екенін көрдім", both && (A.ear > A.r + 1e-9 || B.ear > B.r + 1e-9), "Комиссия да, пайыздың ай сайын есептелуі де тиімді мөлшерлемені өсіреді."],
        ["Екі ұсыныстың сомасы мен мерзімі бірдей", twin, "Сомасы не мерзімі бөлек болса, жалпы төлемдер салыстыруға келмейді: тек тиімді мөлшерлемеге қара."],
      ];
      put(root.querySelector("[data-r]"), checks(h, res));
      if (ex.own()) h.put("apr", Object.assign({}, v, { a: A ? +A.ear.toFixed(4) : null, b: B ? +B.ear.toFixed(4) : null, best, ok: both }));
      tried({ A, B });
    };
    const ex = example(root, root.querySelector("[data-ex]"), () => h.readForm(root), (o) => { h.fillForm(root, o); draw(); }, { aS: 600000, ar: 22, an: 12, af1: 0, afm: 0, bS: 600000, br: 18, bn: 12, bf1: 30000, bfm: 1500 });
    live(root, draw);
  };

  // ================================================================ 9. Алаяқтық
  // Белгі сөз сөздің басынан ізделеді: «код» - «кодты», бірақ «штрихкод» емес; «тез» - «тезис» емес, «аудар» - «аударма» емес
  const NOT = { "тез": "ис", "код": "та|екс", "аудар": "ма", "приз": "м", "пин": "г|цет", "pin": "[gk]", "минут": "тық" };
  const hit = (t, w) => new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${NOT[w] ? `(?!${NOT[w]})` : ""}`, "u").test(t);
  // сөз тізімі ұстамайтын түрлері: сыпайы «сіз» («картаңызды бізге беріңіз»), арасында сан не сөз тұрғаны («алдымен 2 000 теңге төлеңіз»)
  const MORE = {
    link: (t) => /(?<!\p{L})сілтеме|https?:|www\./u.test(t) && /(?<!\p{L})(карта|құпия сөз|дерег|дерек(?!көз)|cvv|пароль)/u.test(t),
    code: (t) => /(?<!\p{L})cvc/u.test(t),
    rush: (t) => /сағаттың ішінде|күн ішінде ғана/u.test(t),
    guarantee: (t) => /(?<!\p{L})(тәуекелсіз|оңай табыс)/u.test(t),
    pyramid: (t) => /(?<!\p{L})дос(ың|тарың)(ыз)?ды\s+(\p{L}+\s+)?(әкел|шақыр)/u.test(t),
    fee: (t) => /(?<!\p{L})алдымен [^.!?\n]{0,40}(?<!\p{L})төле(?!м)/u.test(t),
    imperson: (t) => /(?<!\p{L})жаңа нөмірім/u.test(t),
    mule: (t) => /(?<!\p{L})(карта|шот)ы?ң(ыз)?ды\s+(\p{L}+\s+)?бер/u.test(t),
  };
  const low = (t) => (/^\p{Lu}\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t);   // «Асықтыру» - «асықтыру», ал «SMS-код» сол күйі
  function flagsOf(text, W) {
    const t = String(text || "").toLowerCase().replace(/\s+/g, " ");
    return [...new Set(Object.keys(W).concat(Object.keys(MORE)))].filter((k) => (W[k] || []).some((w) => hit(t, w)) || (MORE[k] && MORE[k](t)));
  }
  T.scam = (root, h) => {
    const C = h.DATA.cases || [], F = Object.assign({ link: "Сілтемемен карта дерегін сұрау" }, h.DATA.flags), W = h.DATA.words || {};
    const st = old(h, "scam"), saved = Array.isArray(st.ans) ? st.ans : [];
    root.innerHTML = `<form class="fn-cases" data-f novalidate>${C.map(([t], k) => `<fieldset class="mk-q fn-case" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> ${h.esc(t)}</legend>
      <label class="mk-opt"><input type="radio" name="c${k}" value="1"> <span>Алаяқтық</span></label><label class="mk-opt"><input type="radio" name="c${k}" value="0"> <span>Қалыпты</span></label>
      <p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>
      <h3>Өзіңе келген хабарламаны тексер</h3><div class="mk-grid2"><div>${h.field("msg", "Хабарламаның мәтіні (ешқайда жіберілмейді және сақталмайды)", "Сіз 50 000 теңге ұтып алдыңыз! SMS-кодты жіберіңіз", "area")}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ержанға келген хат</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-ms></p><ul class="mk-res" data-mr></ul><p class="mk-note">Құрал тек белгілі сөздерді іздейді: ол мәтінді түсінбейді, сондықтан соңғы шешім - сенде.</p></div></div>`;
    const form = root.querySelector("[data-f]"), area = root.querySelector("[name=msg]"), say = root.querySelector("[data-s]"), now = { score: 0, found: [], text: "" };
    const tried = calm(root, h.tries(root, "scam", [
      ["Сегіз жағдайдың бәрін дұрыс ажырат.", (x) => C.length > 0 && x.score === C.length, "Арасында қалыпты хабарлама да бар: мақсат - бәрінен қорқу емес, белгіге қарап шешу."],
      ["Ержанға келген хатқа бір-екі сөйлем қосып, құрал табатын түрлі жалаушаның санын беске жеткіз: сабақтағы тізімнен басқа белгі ал.", (x) => x.found.length >= 5, "Алаяқ бірнеше тәсілді бірге қолданады: белгі көбейген сайын тоқтап тексеруге себеп те көбейеді."],
      ["Енді керісінше: досыңның жай хатын жаз да, құралдан қате жалауша шығар (карта, код, ақша туралы болмасын).",
        (x) => x.found.length > 0 && words(x.text).length >= 4 && !/карта|код|sms|смс|pin|пин|cvv|ақша|теңге|₸|\d{4,}|\d \d{3}|аудар(?!ма)|салық|комиссия|ұтып|ұттыңыз|сілтеме|http|құпия|пароль|төле/.test(x.text.toLowerCase()),
        "Құрал сөзді көреді, мағынаны көрмейді: жалауша - тексеруге белгі, үкім емес. Оның үнсіздігі де кепіл емес."],
    ]));
    area.maxLength = 3000; area.rows = 5;
    saved.forEach((a, k) => { const i = a != null && form.querySelector(`input[name=c${k}][value="${+a}"]`); if (i) i.checked = true; });
    if (plain(st.score)) say.textContent = `Соңғы тексергендегі нәтиже: ${+st.score || 0} / ${C.length}.`;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = 0, empty = 0;
      const ans = C.map(([, bad, flags, why], k) => {
        const fs = form.querySelector(`[data-k="${k}"]`), p = fs.querySelector("input:checked"), good = p && (p.value === "1") === bad;
        fs.classList.toggle("is-ok", !!good); fs.classList.toggle("is-bad", !!p && !good);
        fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.toggle("is-right", !!p && (o.querySelector("input").value === "1") === bad));
        const w = fs.querySelector(".mk-why");
        w.hidden = !p;
        w.textContent = (bad ? `Белгілері: ${flags.map((f) => low(F[f] || f)).join("; ")}. ` : "") + why;
        if (good) ok++;
        if (!p) empty++;
        return p ? +p.value : null;
      });
      say.textContent = `${ok} / ${C.length} дұрыс.` + (empty ? ` Жауапсыз: ${empty}.` : ok === C.length ? " Тамаша ✓" : " Түсіндірмені оқып, қайта қара.");
      h.put("scam", { ans, score: ok });
      now.score = ok;
      tried({ ...now });
    });
    // жауап өзгерсе, ескі белгі мен түсіндірме алынады: олар бұрынғы жауапқа қатысты
    form.addEventListener("change", (e) => {
      const fs = e.target.closest(".fn-case");
      if (!fs || fs.querySelector(".mk-why").hidden) return;
      fs.classList.remove("is-ok", "is-bad"); fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.remove("is-right"));
      fs.querySelector(".mk-why").hidden = true;
      say.textContent = "Жауап өзгерді: «Тексеру» түймесін қайта бас.";
    });
    const msg = () => {
      now.text = area.value; now.found = flagsOf(area.value, W);
      const found = now.found;
      put(root.querySelector("[data-ms]"), !area.value.trim() ? "Хабарламаны сол жаққа қой: табылған белгілер осында шығады." : found.length ? `<b>${found.length}</b> қызыл жалауша табылды: тоқта және тексер.` : "Белгілі жалауша табылмады. Бірақ бұл кепілдік емес: асықпа, жіберушіні ресми арнамен тексер.");
      put(root.querySelector("[data-mr]"), found.map((k) => `<li class="is-no"><b>⚑ ${h.esc(F[k] || k)}</b></li>`).join(""));
      tried({ ...now });
    };
    ["input", "change"].forEach((t) => area.addEventListener(t, msg));
    example(area.parentElement, root.querySelector("[data-ex]"), () => ({ t: area.value }), (o) => { area.value = o.t; msg(); }, { t: "Құттықтаймыз! Сіз 50 000 теңге ұтып алдыңыз. Алу үшін сілтемеге өтіп, карта нөмірі мен SMS-кодты енгізіңіз. Ұсыныс 30 минут жарамды." });
    msg();
  };

  // ================================================================ 10. Тәуекел: портфель моделі
  T.risk = (root, h) => {
    const AS = h.DATA.assets || [["dep", "Депозит", 0.1, 0], ["bond", "Облигация", 0.11, 0.05], ["stock", "Акция", 0.14, 0.22]];
    const F = { S: money("Сома, ₸", { v: 100000, lo: 1000 }), y: { t: "Мерзімі, жыл", lo: 1, hi: 40, int: 1, v: 10, s: 1 } };
    root.innerHTML = `<div class="mk-grid2 fn-risk"><div><div class="mk-row">${input(h, "S", F.S)}${input(h, "y", F.y)}</div>
      ${AS.slice(0, 2).map(([k, t, mu, sd]) => `<label class="mk-rng"><span>${h.esc(t)} <small>(орта ${pct(h, mu, 0)}, ауытқу ${pct(h, sd, 0)})</small></span><input type="range" name="${k}" min="0" max="100" step="5" value="${k === "dep" ? 50 : 30}"><output>0</output></label>`).join("")}
      <p class="mk-note"><span data-w></span> <small>(орта ${pct(h, AS[2][2], 0)}, ауытқу ${pct(h, AS[2][3], 0)})</small></p>${LIM}
      <div class="mk-row"><button type="button" class="btn secondary" data-p="100,0">Тек депозит</button><button type="button" class="btn secondary" data-p="50,30">Аралас</button><button type="button" class="btn secondary" data-p="0,0">Тек акция</button></div>
      <p class="mk-note">Табыс пен ауытқу шартты: бұл нақты нарықтың болжамы емес, тәуекелдің моделі. Жыл сайын үлестер қалпына келтіріледі.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-n></p><div data-c></div><ul class="mk-res" data-r></ul></div></div>`;
    fill(root, h, "risk");
    const read = reader(root, h, F), D = root.querySelector("[name=dep]"), O = root.querySelector("[name=bond]"), sim = (w, Y) => simulate(w, AS, Y, 1, 1000, 2026);
    const tried = calm(root, h.tries(root, "risk", [
      ["Тек акция қалсын. Мерзімді өзгертіп, салғанынан аз қалу ықтималдығын 20%-дан асыр.", (x) => x.s === 100 && x.R.loss > 0.2, "Бір-екі жылда құлдыраудан қалпына келуге уақыт тар. Осы модельде 20 жылда ол 1%-дың маңында ғана."],
      ["10 жыл: кемінде жартысы акция болсын, бірақ 1 000 жағдайдың бірде-біреуінде шығын шықпасын.", (x) => x.Y === 10 && x.s >= 50 && x.R.loss === 0, "Қалған бөлігі құлдырауды жұмсартты. Бірақ бұл - модель ғана: нақты нарық ондай уәде бермейді."],
      ["10 жыл: алдымен облигацияны 100% қойып, екі санды көріп ал. Сосын нашар 10% жағдайы да, медианасы да содан жоғары портфель құр.", (x) => { const b = sim([0, 1, 0], 10); return x.Y === 10 && x.R.p10 > b.p10 && x.R.med > b.med; },
        "Аздап акция қосу екеуін де көтерді: бірге құламайтын құралдар бірін-бірі демейді."],
    ]));
    const draw = (e) => {
      let d = clamp(num(D.value, 50), 0, 100), b = clamp(num(O.value, 30), 0, 100), over = false;
      if (d + b > 100) { over = true; if (e && e.target === O) { d = 100 - b; D.value = d; } else { b = 100 - d; O.value = b; } }
      const [, x] = read(), S = x.S, Y = x.y, s = 100 - d - b, w = [d / 100, b / 100, s / 100];
      root.querySelectorAll(".mk-rng").forEach((r) => { const i = r.querySelector("input"); r.querySelector("output").textContent = i.value + "%"; i.setAttribute("aria-valuetext", i.value + "%"); });
      root.querySelector("[data-w]").textContent = `Акция: ${s}% (қалғаны)` + (over ? ". Үлестердің қосындысы 100%-дан аспайды: екіншісі өзі кеміді" : "");
      const R = sim(w, Y), [only, med, p10, p90] = [Math.pow(1 + AS[0][2], Y), R.med, R.p10, R.p90].map((q) => Math.round(q * S)), diff = (q) => (q > 0.5 ? "+" : "") + tg(h, q);
      put(root.querySelector("[data-s]"), `Медиана: <b>${tg(h, med)}</b>`);
      root.querySelector("[data-n]").textContent = d === 100 ? "Депозиттің табысы алдын ала белгілі: нәтиже біреу ғана, тосын жағдай жоқ, бірақ өсімі де шектеулі."
        : `Тек депозитпен салыстырсаң: медиана ${diff(med - only)}, нашар 10% жағдай ${diff(p10 - only)}.` + (med > only && p10 < only ? " Артық табысқа үміттің бағасы - осы екінші сан." : "");
      const max = p90 || 1, bar = (t, q) => `<li><span>${t}</span><b>${tg(h, q)}</b><span class="mk-bar" aria-hidden="true"><i style="width:${clamp(q / max * 100, 0, 100).toFixed(1)}%"></i></span></li>`;
      put(root.querySelector("[data-c]"), `<ol class="mk-bars fn-rk">${bar("Нашар 10% жағдай", p10)}${bar("Медиана", med)}${bar("Жақсы 10% жағдай", p90)}</ol>
        <p class="mk-score">Салғанынан аз қалу ықтималдығы: <b>${pct(h, R.loss, 1)}</b> (1 000 жағдайдың ішінде: ${h.fmt(R.loss * 1000)})</p>`);
      put(root.querySelector("[data-r]"), checks(h, [
        ["Нәтиженің шашырауын көрдім (нашар мен жақсы 10%)", R.p90 > R.p10 * (1 + 1e-9), "Тек депозитте нәтиже біреу ғана: тәуекел жоқ, өсуі баяу."],
        ["Мерзімі 5 жыл не одан ұзақ", Y >= 5, "Қысқа мерзімде тәуекелді құрал құлдыраудан қалпына келмей қалуы мүмкін."],
      ]));
      h.put("risk", { S, y: Y, dep: d, bond: b, med: Math.round(med), p10: Math.round(p10), p90: Math.round(p90), loss: +R.loss.toFixed(3) });
      tried({ s, Y, R });
    };
    root.addEventListener("click", (e) => {
      const p = e.target.closest("[data-p]");
      if (!p) return;
      [D.value, O.value] = p.dataset.p.split(",");
      draw();
    });
    live(root, draw);
  };

  // ================================================================ 11. Жалақы парағы
  T.payslip = (root, h) => {
    const D = h.DATA.def || { gross: 120000, pension: 10, medical: 2, tax: 10, deduct: 0 }, rate = (t, k) => ({ t, lo: 0, hi: 100, v: D[k], s: 1 });
    const F = { gross: money("Есептелген жалақы (гросс), ₸", { v: D.gross }), pension: rate("Зейнетақы жарнасы, %", "pension"), medical: rate("Медициналық сақтандыру жарнасы, %", "medical"), tax: rate("Табыс салығы, %", "tax"),
      deduct: money("Салықтық шегерім, ₸ (заңдағы, болса)", { v: D.deduct }) };
    root.innerHTML = `<div class="mk-grid2"><div>${input(h, "gross", F.gross)}
      <div class="mk-row">${input(h, "pension", F.pension)}${input(h, "medical", F.medical)}${input(h, "tax", F.tax)}</div>
      ${input(h, "deduct", F.deduct)}${LIM}
      <p class="mk-note">Әдепкі мөлшерлемелер - оқу мысалы, нақты жылдың ресми мәні емес. Нақтысын мемлекеттік кірістер органының сайтынан тексер.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-w></p><ol class="mk-tips" data-st></ol><ol class="mk-bars" data-o></ol><p class="mk-note" data-n></p></div></div>`;
    fill(root, h, "payslip");
    const read = reader(root, h, F), usual = (x) => x.pension === D.pension && x.medical === D.medical && x.tax === D.tax;
    const tried = calm(root, h.tries(root, "payslip", [
      ["120 000 ₸ жалақы мен мөлшерлемелерге тиме: табыс салығын 0 ₸-ге түсір.", (x) => x.gross === 120000 && usual(x) && x.X === 0, "Шегерім салық салынатын табысты түгел жапты. Артығы қолға берілмейді: шегерімді әрі қарай өсірсең де, сома сол күйі."],
      ["Шегерімсіз, сол мөлшерлемелермен қолға 150 000 ₸ тиетін есептелген жалақыны тап (500 ₸ дәлдікпен).", (x) => usual(x) && x.deduct === 0 && eq(x.net, 150000, 500), "150 000 / 0,792 ≈ 189 394 ₸. Ұстаулар есептелген сомадан алынады, сондықтан кері есепте қоспайсың, бөлесің."],
      ["Шегерім 129 750 ₸: табыс салығы енді ғана пайда болатын жалақыны тап (салық 500 ₸-ден аспасын).", (x) => usual(x) && x.deduct === 129750 && x.X > 0 && x.X <= 500, "129 750 / 0,88 ≈ 147 443 ₸: салық осы шектен асқан бөліктен ғана алынады."],
    ]));
    live(root, () => {
      const [v, x] = read((q) => (q.pension + q.medical > 100 ? [["Екі жарнаның қосындысы 100%-дан асып тұр", "Ұстаулар жалақыдан көп бола алмайды: мөлшерлемені тексер."]] : []));
      // әр ұстау бүтін теңгемен: қадамдағы сандар қосылғанда қолға тиетін сомамен дәл шығады
      const G = Math.round(x.gross), P = Math.round(G * x.pension / 100), M = Math.min(G - P, Math.round(G * x.medical / 100)), ded = Math.round(x.deduct), base = Math.max(0, G - P - M - ded), X = Math.round(base * x.tax / 100), net = G - P - M - X;
      put(root.querySelector("[data-s]"), `Қолға тиеді: <b>${tg(h, net)}</b>`);
      root.querySelector("[data-w]").textContent = !G ? "Есептелген жалақыны жаз." : `Әр 100 ₸ есептелген жалақыдан қолға ${dec(h, net / G * 100)} ₸ тиеді.` + (ded && !base ? " Шегерім салық салынатын соманы түгел жапты: салық жоқ." : "");
      put(root.querySelector("[data-st]"), [`Зейнетақы жарнасы: ${tg(h, G)} × ${pct(h, x.pension / 100, 2)} = <b>${tg(h, P)}</b>`, `Медициналық сақтандыру: ${tg(h, G)} × ${pct(h, x.medical / 100, 2)} = <b>${tg(h, M)}</b>`,
        `Салық салынатын табыс: ${tg(h, G)} - ${tg(h, P)} - ${tg(h, M)}${ded ? ` - ${tg(h, ded)}` : ""} = <b>${tg(h, base)}</b>${ded && !base ? " (шегерім қалған сомадан кем емес)" : ""}`, `Табыс салығы: ${tg(h, base)} × ${pct(h, x.tax / 100, 2)} = <b>${tg(h, X)}</b>`,
        `Қолға: ${tg(h, G)} - ${tg(h, P + M + X)} = <b>${tg(h, net)}</b> (жылына ${tg(h, net * 12)})`].map((t) => `<li>${t}</li>`).join(""));
      const g = G || 1, bar = (t, q) => `<li><span>${t}</span><b>${pct(h, q / g, 1)}</b><span class="mk-bar" aria-hidden="true"><i style="width:${clamp(q / g * 100, 0, 100).toFixed(1)}%"></i></span></li>`;
      put(root.querySelector("[data-o]"), G ? bar("Қолға", net) + bar("Зейнетақы шотыңа", P) + bar("Медициналық сақтандыру", M) + bar("Салық", X) : "");
      const b = num(old(h, "budget").income, 0, true);
      root.querySelector("[data-n]").textContent = b > 0 && G ? (Math.abs(b - net) > 1 ? `Бюджетіңдегі кіріс ${fmt(h, b)} теңге: оны қолға тиетін сомамен (${fmt(h, net)}) салыстыр.` : "Бюджетің қолға тиетін сомамен құрылған ✓") : "";
      h.put("payslip", Object.assign({}, v, { net }));
      tried({ ...x, X, net });
    });
  };

  // ================================================================ 12. Жеке қаржы жоспары
  const NOUN = /^(?:(?:еш|әр|бір)?нәрсе|кеңсе|касса|пьеса|трасса|масса|сарымсақ)$/;   // «нәрсе», «кеңсе» шартты рай емес
  const isIf = (r) => words(r).some((w) => w === "егер" || (/^\p{L}{2,}(?:са|се|саң|сең|сам|сем|саңыз|сеңіз|сақ|сек)$/u.test(w) && !NOUN.test(w)));
  // «10 000 теңгеден аз», «3 күннен көп», «көп дегенде 3 рет» - шек, бұлыңғыр сөз емес
  const vagueIn = (r, V) => words(r).filter((w, i, a) => V.includes(w) && !(/^(көп|аз|көбірек|азырақ)$/.test(w)
    && ((i && /[дтн][ае]н$/.test(a[i - 1]) && a.slice(0, i).some((q) => /\d/.test(q))) || (a[i + 1] === "дегенде" && a.slice(i).some((q) => /\d/.test(q))))));
  T.plan = (root, h) => {
    const V = (h.DATA.vague || []).concat(["көбірек", "азырақ", "біраз", "аздап", "барынша", "жиірек"]);
    const F = { day: { t: "Жоспарды айдың нешесінде қараймын", lo: 1, hi: 28, int: 1, opt: 1, ph: "1", s: 1 } };
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-note mk-proj" data-pj></div>
      ${h.field("debt", "Қарыз туралы шешімім", "Тұтынуға несие алмаймын; керек болса, тек тиімді мөлшерлемесін салыстырып аламын")}
      ${h.field("r1", "1-ереже", "Табыс түскен күні 25%-ын жинаққа аударамын")}${h.field("r2", "2-ереже", "10 000 теңгеден қымбат зат алмас бұрын бір тәулік күтемін")}${h.field("r3", "3-ереже", "SMS-кодты ешкімге айтпаймын")}
      ${input(h, "day", F.day)}${LIM}<p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ержанның ережелері</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-n></p><ul class="mk-res" data-r></ul><div class="mk-abs fn-plan" data-o></div>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button><button type="button" class="btn secondary" data-print>Басып шығару</button></div></div></div>`;
    ["debt", "r1", "r2", "r3"].forEach((k) => { root.querySelector(`[name=${k}]`).maxLength = 200; });
    fill(root, h, "plan");
    const O = (k) => old(h, k), N = (x) => num(x, 0, true);
    const go = O("goal"), bu = O("budget"), cu = O("cushion"), ap = O("apr"), sc = O("scam"), ps = O("payslip"), inc = N(bu.income);
    const P = [];
    if (plain(go.name) && go.name && N(go.amount) > 0 && (N(go.monthly) > 0 || go.ok === true)) P.push(["Мақсат", `${go.name}: ${tg(h, N(go.amount))}, ` + (N(go.monthly) > 0 ? `${Math.round(num(go.months, 0))} айда, айына ${tg(h, N(go.monthly))}` : "ақшасы дайын")]);
    if (inc > 0) P.push(["Бюджет", `кіріс ${tg(h, inc)}; қажеттілік ${fmt(h, N(bu.need))}, қалау ${fmt(h, N(bu.want))}, жинақ ${fmt(h, N(bu.save))} (${pct(h, N(bu.save) / inc, 0)})`]);
    if (N(cu.target) > 0) P.push(["Қаржы жастығы", tg(h, N(cu.target)) + (cu.months === 0 ? ", дайын" : N(cu.months) > 0 ? `, ${fmt(h, N(cu.months))} айда` : "")]);
    if (ap.ok === true && isFinite(ap.a) && isFinite(ap.b)) P.push(["Несие", (/^[АБ]$/.test(ap.best) ? `екі ұсыныстың арзаны - ${ap.best}` : "екі ұсыныстың бағасы бірдей") + ` (тиімді мөлшерлеме ${high(h, Math.min(ap.a, ap.b))})`]);
    if (Number.isInteger(sc.score)) P.push(["Алаяқтық", `8 жағдайдан ${sc.score} дұрыс танылды`]);
    if (N(ps.net) > 0) P.push(["Жалақы", `қолға тиетіні ${tg(h, N(ps.net))}`]);
    root.querySelector("[data-pj]").innerHTML = P.length ? `<b>Алдыңғы сабақтардан:</b><ul>${P.map(([k, x]) => `<li><b>${h.esc(k)}:</b> ${h.esc(x)}</li>`).join("")}</ul>` : "Алдыңғы сабақтардың құралдарын толтырсаң, мақсатың, бюджетің мен жастығың осында жиналады.";
    const read = reader(root, h, F);
    const tried = calm(root, h.tries(root, "plan", [
      ["Үш ереженің үшеуіне де цифрмен жазылған сан енгіз, бірақ бірде-бір бұлыңғыр сөз қалмасын.", (x) => x.R.every((r) => /\d/.test(r) && words(r).length >= 3) && new Set(x.R.map((r) => r.toLowerCase())).size === 3 && !x.vague.length, "Саны бар ережені ай соңында «орындалды ма?» деп тексере аласың: жауабы иә не жоқ."],
      ["Кемінде екі ережені шартпен бер: «егер мынадай жағдай болса, былай істеймін».", (x) => new Set(x.R.filter((r) => isIf(r) && words(r).length >= 4).map((r) => r.toLowerCase())).size >= 2, "Шарты бар ереженің қашан іске қосылатыны белгілі: оны ұмыту да, айналып өту де қиын."],
      ["Қарыз туралы шешіміңе де санмен шек қой, ал жоспарды қарайтын күнді таңда.", (x) => /\d/.test(x.debt) && words(x.debt).length >= 4 && x.day >= 1, "«Керек болса аламын» деген шешім сынаққа шыдамайды, ал саны бар шекті сол сәтте тексеруге болады."],
    ]));
    let text = "";
    const draw = () => {
      const [v, x] = read(), R = ["r1", "r2", "r3"].map((k) => String(v[k] || "").trim()), debt = String(v.debt || "").trim(), some = R.some(Boolean), day = x.day;
      const vague = [...new Set(R.flatMap((r) => vagueIn(r, V)))];
      const res = [
        ["Үш ереже жазылды (әрқайсысы кемінде 3 сөз)", R.every((r) => words(r).length >= 3), "Ереже - өзіңе берген нақты уәде."],
        ["Кемінде екі ережеде сан бар (%, теңге, күн)", R.filter((r) => /\d/.test(r)).length >= 2, "Саны бар ережені тексеруге болады: «25%-ын жинаққа», «24 сағат күтемін»."],
        ["Бұлыңғыр сөз жоқ", some && !vague.length, some ? `«${vague.join("», «")}» орнына нақты сан не әрекет жаз.` : "Алдымен ережеңді жаз: құрал ондағы өлшенбейтін сөздерді табады."],
        ["Алдыңғы сабақтардан кемінде екі бөлік бар", P.length >= 2, "Мақсат пен бюджетті толтыр (1-2 сабақ)."],
      ];
      put(root.querySelector("[data-r]"), checks(h, res));
      const lines = P.concat(debt ? [["Қарыз", debt]] : []).concat(R.map((r, i) => [`${i + 1}-ереже`, r]).filter((l) => l[1])).concat(day ? [["Тексеру", `ай сайын ${day}-күні, 15 минут`]] : []);
      root.querySelector("[data-n]").textContent = res.every((t) => t[1]) ? (day ? "Жоспар дайын: басып шығарып, көзге түсетін жерге іліп қой." : "Жоспар дайын дерлік: оны ай сайын қарайтын күнді таңда.")
        : lines.length ? "Жоспар әлі толық емес: төмендегі қызыл жолдар нені қосу керегін көрсетеді." : "Үш ережеңді жаз не дайын үлгіден баста: жоспар осы жерде өзі құрастырылады.";
      put(root.querySelector("[data-o]"), `<h3>Жеке қаржы жоспары</h3>` + (lines.length ? `<dl>${lines.map(([k, l]) => `<dt>${h.esc(k)}</dt><dd>${h.esc(l)}</dd>`).join("")}</dl>` : "<p>Жоспар осында құрастырылады.</p>"));
      text = "Жеке қаржы жоспары\n" + lines.map(([k, l]) => `${k}: ${l}`).join("\n");
      if (ex.own()) h.put("plan", Object.assign({}, v, { ok: res.slice(0, 3).every((t) => t[1]) }));
      tried({ R, vague, debt, day });
    };
    const ex = example(root, root.querySelector("[data-ex]"), () => h.readForm(root), (o) => { h.fillForm(root, o); draw(); },
      { debt: "Тұтынуға несие алмаймын", r1: "Табыс түскен күні 38 500 теңгені жинаққа аударамын", r2: "10 000 теңгеден қымбат зат алмас бұрын бір тәулік күтемін", r3: "SMS-кодты ешкімге айтпаймын", day: "" });
    live(root, draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => text);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
  };

  // ================================================================ «Жеке қаржы жоспары» пакеті
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    goal: (s) => !!(s.goal || {}).ok,
    budget: (s) => !!(s.budget || {}).ok,
    cushion: (s) => !!(s.cushion || {}).ok,
    apr: (s) => !!(s.apr || {}).ok,
    scam: (s) => ((s.scam || {}).score || 0) >= 7,
    plan: (s) => !!(s.plan || {}).ok,
  });
  window.AO17Finance = { annuity, schedule, ear, fisher, grow, simple, simulate };   // тесттер үшін
})();
