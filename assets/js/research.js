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
  // Оқырманға шығатын сан: үтір, мыңдықтың арасында бос орын, теріс санда «−». 0,01-ден кіші мән нөлге айналып кетпейді: 0,00123
  const NF = [2, 3, 4].map((d) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: d })), SIG = new Intl.NumberFormat("ru-RU", { maximumSignificantDigits: 3, maximumFractionDigits: 12 });
  const show = (x, d) => { const a = Math.abs(x); return (a < 1e-9 ? "0" : a < 0.01 ? SIG.format(x) : NF[d - 2].format(x)).replace(/^-/, "−"); };
  const f2 = (x) => show(x, 2), f3 = (x) => show(x, 3), f4 = (x) => show(x, 4);
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const tokens = (s) => String(s || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const lines = (s) => String(s || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const list = (s) => { const seen = new Set(); return String(s || "").split(/[,;\n]/).map((x) => x.trim()).filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())); };   // қайталанған сөз бір рет саналады
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);   // бүлінген сақтау құралды тоқтатпайды
  const say = (root, q, t) => { const p = root.querySelector(q); p.textContent = t || ""; p.hidden = !t; };
  /* «Сынап көр» жазып болған соң тексеріледі (0,9 секунд кідіріс не өрістен шығу): «2000» деп жазғанда жолдағы «2» саны, сөздің жартысы
     тапсырманы кездейсоқ орындап қоймайды. Батырма мен тізім бірден тексеріледі. */
  function trials(root, h, id, tasks) {
    const run = h.tries(root, id, tasks);
    let last = null, timer = 0;
    const flush = () => { clearTimeout(timer); const s = last; last = null; if (s) run(s); };
    root.addEventListener("change", flush);
    return (s) => {   // s = null: қазір есептейтін дерек жоқ
      last = s; clearTimeout(timer);
      const f = document.activeElement;
      if (f && root.contains(f) && f.matches("input:not([type=checkbox]), textarea")) timer = setTimeout(flush, 900); else flush();
    };
  }
  // Санмен өлшенетін нәрсе. Бүтін сөз ретінде: «сана», «балық», «космос» өлшем емес, «10-сынып» та өлшем емес
  const MEASURE = /%|°C|(?:^|[^\p{L}])(?:сан(?:ы\p{L}{0,4}|дық|мен|дар\p{L}*)?|балл\p{L}*|бал(?:ы(?!қ)\p{L}{0,4}|дар\p{L}*)?|ұпай\p{L}*|(?:уақыт|уақ|пайыз|үлес|минут|секунд|сағат|жылдамды|ұзынды|биікті|салма|көлем|жиілі|температура|концентрация|баға|табыс|ұзақты|қашықты|мөлшер|қысым|градус|теңге|литр|метр(?!о)|сантиметр|километр|грамм|килограмм|калория)\p{L}*|тест\p{L}*\s+нәтиже\p{L}*|co2\s+деңгей\p{L}*|(?:неше|қанша)\s+рет|мм|см|м|км|г|кг|мл|л|scores?|times?|minutes?|seconds?|numbers?|rates?|counts?|percent\p{L}*|percentage)(?!\p{L})/iu;
  // Сан өрісі: бос болса әдепкі мән, сан емес не шектен асса - көрінетін ескерту (үнсіз түзетілмейді)
  function limit(raw, d, a, b, label, notes, blank, say2 = f2) {   // say2 = String: жыл мен бастапқы сан мыңдыққа бөлінбейді
    const t = String(raw == null ? "" : raw).replace(/[\s%]/g, "").replace("−", "-").replace(",", ".");
    if (!t) { if (!blank) notes.push(`«${label}» бос: әзірге ${say2(d)} деп алдық.`); return d; }
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) { notes.push(`«${label}» өрісіне сан жаз${blank ? "" : `: әзірге ${say2(d)} деп алдық`}.`); return d; }
    const x = +t, y = clamp(x, a, b);
    if (x !== y) notes.push(`«${label}» ${say2(a)}-${say2(b)} аралығында болсын: әзірге ${say2(y)} деп алдық.`);
    return y;
  }

  // ---------------------------------------------------------------- Әсемнің мысалы
  /* Сабақтағы мысалдың деректері. Мысал ашық тұрғанда батырма өрістерді тазалайды не оқушының өз жазбасын қайтарады: жазба жоғалмайды
     (мысал ашылғанда ол құрал күйінің own өрісінде сақталады). Мысалдың өзі «Зерттеу паспортына» есептелмейді: ол - өз зерттеуіңнің паспорты. */
  const EX = {
    rq: { q: "Үзілісте 10 минут желдету 10-сынып оқушыларының 3 минуттық зейін тестіндегі дұрыс жауап санына әсер ете ме?", f: true, i: true, n: true, e: true, r: true },
    search: { c1: 'ventilation, air quality, CO2', c2: "attention, concentration", c3: "school, classroom", ex: "", yr: String(new Date().getFullYear() - 10) },
    craap: { t: "Ауа тазартқыш сататын компанияның блогы", c: "4", r: "3", a: "2", ac: "1", p: "1" },
    hypo: { iv: "үзілісте 10 минут желдетсе", dv: "зейін тестіндегі дұрыс жауап саны", dir: "up", why: "ауадағы CO2 азаяды", ctrl: "тест уақыты, тапсырма түрі, сынып" },
    sample: { conf: "95", e: "5", p: "50", N: "600", rr: "70" },
    survey: { q: "Сабақ кезінде кабинеттегі ауаны қалай бағалайсыз?", sc: "q" },
    stats: { x: "12 14 15 15 16 17 17 18 19 20 21 35", rm: false },
    ttest: { la: "Желдетілген", lb: "Жабық", a: "12 14 15 15 16 17 17 18 19 20 21", b: "11 12 13 13 14 14 14 15 15 16 16 17" },
    chart: { d: "Желдетілген, 16,73\nЖабық, 14,17", t: "Зейін тесті: орташа дұрыс жауап саны (n = 23)", yl: "Дұрыс жауап, дана", src: "Әсемнің эксперименті, 2026", type: "bar", y0: true },
    cite: { ty: "book", au: "American Psychological Association", yr: "2020", doi: "", ti: "Publication manual of the American Psychological Association", ed: "7th ed.", pub: "" },
    abstract: {
      intro: "Алтыншы сабақта сыныптың ауасы ауырлап, оқушылардың зейіні шашырайды. Жұмыстың мақсаты - үзілісте 10 минут желдетудің 10-сынып оқушыларының зейін тестіне әсерін тексеру.",
      meth: "24 оқушы кездейсоқ екі топқа бөлінді, талдауға 23 нәтиже кірді. Екі топ та 3 минуттық тестті бір кабинетте, 4-сабақта, бір нұсқаулықпен жазды: бірі желдетілген күні, екіншісі терезе жабық тұрған күні. Топтар Уэлч t-тестімен салыстырылды.",
      res: "Орташа дұрыс жауап саны желдетілген топта 16,73, жабық топта 14,17 болды (p = 0,016).",
      disc: "Дерек желдету туралы болжамды қолдайды. Шектеулері: бір мектеп, әр жағдайға бір-ақ күн, шағын іріктеме. Келесі қадам - зерттеуді басқа сыныптарда қайталау.",
      kw: "желдету, зейін, мектеп, эксперимент", lim: "250" },
  };
  const isEx = (id, v) => !!v && Object.keys(EX[id]).every((k) => typeof EX[id][k] === "boolean" ? !!v[k] === EX[id][k] : String(v[k] == null ? "" : v[k]) === EX[id][k]);
  // Тазаланған есептеуіш (тек әдепкі 5%, 50%, 100% тұр) - әлі оқушының есебі емес
  const blankOf = (id, v) => id === "sample" && !!v && !String(v.N || "").trim() && +v.e === 5 && +v.p === 50 && +v.rr === 100 && String(v.conf) === "95";
  function example(root, h, id, saved, draw, blank) {
    const box = document.createElement("div"), keys = Object.keys(EX[id]);
    let own = obj(saved && saved.own);
    box.innerHTML = '<p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-exm></button></p><p class="mk-note" data-exn></p>';
    root.querySelector(".mk-grid2 > div").prepend(box);
    const btn = box.querySelector("button"), note = box.querySelector("[data-exn]"), form = () => { const v = h.readForm(root); return Object.fromEntries(keys.map((k) => [k, v[k]])); };
    const empty = (v) => !keys.some((k) => { const f = root.querySelector(`[name="${k}"]`); return f.tagName !== "SELECT" && f.type !== "checkbox" && String(v[k] || "").trim() && !(blank && v[k] === blank[k]); });
    const paint = () => {
      const on = isEx(id, form());
      btn.textContent = own ? "Өз жазбамды қайтару" : !on ? "Мысалды толтыру" : "Тазалап, өзім жазамын";
      note.textContent = on ? "Бұл - Әсемнің мысалы. Мәндерін өзгертіп көр не өзіңдікін жаз." : own ? "Өз жазбаң сақтаулы: батырманы бассаң, осының орнына қайтады." : "";
    };
    btn.addEventListener("click", () => {
      const v = form();
      if (own || isEx(id, v)) { h.fillForm(root, own || Object.assign(Object.fromEntries(keys.filter((k) => root.querySelector(`[name="${k}"]`).tagName !== "SELECT").map((k) => [k, typeof EX[id][k] === "boolean" ? false : ""])), blank)); own = null; }
      else { own = empty(v) ? null : v; h.fillForm(root, EX[id]); }
      draw();
    });
    return (o) => { paint(); return own ? Object.assign(o, { own }) : o; };   // құралдың күйіне оқушының өз жазбасын қосады
  }

  // ---------------------------------------------------------------- статистика
  // Үтірдің екі мағынасы: «16,7 14,2» - ондық бөлшек (сандарды бос орын, «;» не жаңа жол бөледі), «12, 15, 18» мен «12,15,18» - тізім.
  function parseNums(s) {
    return numParts(s).filter(okNum).map(Number);
  }
  function numParts(s) {
    const t = String(s || "").replace(/−/g, "-").replace(/^[\s,;]+|[\s,;]+$/g, ""), dec = /[\s;]/.test(t) || (t.match(/,/g) || []).length === 1;   // жалғыз «16,7» - бір бөлшек сан
    return t.split(/[\s;]+/).map((x) => x.replace(/^,+|,+$/g, ""))
      .flatMap((x) => (dec && /^[-+]?\d+,\d+$/.test(x) ? [x.replace(",", ".")] : x.split(","))).filter(Boolean);
  }
  const okNum = (x) => /^[-+]?(\d+(\.\d*)?|\.\d+)$/.test(x) && Math.abs(+x) <= 1e12;
  function badNums(s) {   // оқылмаған жазбалар туралы ескерту: «12а» үнсіз түсіп қалмайды
    const b = numParts(s).filter((x) => !okNum(x));
    return b.length ? `Есепке кірмегені (сан емес не тым үлкен): ${b.slice(0, 4).map((x) => (x.length > 14 ? x.slice(0, 14) + "…" : x)).join("; ")}${b.length > 4 ? `; тағы ${b.length - 4}` : ""}.` : "";
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const variance = (a) => { if (a.every((x) => x === a[0])) return 0; const m = mean(a); return a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1); };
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
  function fp(p) {   // 0,0498 «0,050» болып, «p < 0,05» деген қорытындыға қайшы келмейді
    if (p < 0.001) return "p < 0,001";
    if (p > 0.999) return "p > 0,999";
    let d = 3;
    while (d < 6 && p < 0.05 && +p.toFixed(d) >= 0.05) d++;
    return `p = ${p.toFixed(d).replace(".", ",")}`;
  }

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
  function rqType(low, types) {
    low = low.replace(/себеб/g, "себеп");   // «себебі», «себебінен»
    const hit = types.filter(([, , ws]) => ws.some((w) => low.includes(w)));
    // «Ұйқы мен балл арасында байланыс бар ма?» - байланыс: «арасында» сөзінің өзі салыстыру емес
    const rel = hit.find(([k]) => k === "relation");
    if (rel && !hit.some(([k]) => k === "causal") && !/айырма|салыстыр|қарағанда|differ|compare|versus/.test(low)) return rel;
    return hit[0];
  }
  T.rq = (root, h) => {
    const D = h.DATA, FI = D.finer || [];
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("q", "Зерттеу сұрағың", "Кім? Нені өзгертесің не салыстырасың? Нәтижені немен өлшейсің?", "area")}
      <fieldset class="mk-hq"><legend>FINER: сұрағың қай шартқа сай?</legend>${FI.map(([k, t]) => `<label class="mk-chk"><input type="checkbox" name="${k}"> ${h.esc(t)}</label>`).join("")}</fieldset></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-t></p><ul class="mk-res" data-r></ul><p class="mk-note" data-n></p></div></div>`;
    const st = obj(h.get("rq", null));
    h.fillForm(root, st);
    const HINT = { causal: "Себеп-салдар сұрағына эксперимент керек: бақылау тобы мен кездейсоқ бөлу (5-сабақ).", compare: "Екі топты салыстыру: орталар мен t-тест (9-сабақ).",
      relation: "Байланыс: нүктелі график. Есте сақта: байланыс себепті дәлелдемейді.", descr: "Сипаттау: сауалнама мен сипаттамалық статистика (7-8-сабақ)." };
    const VAGUE = (D.vague || []).map((w) => (/^[a-z]/.test(w) ? (t) => t === w : (t) => t.startsWith(w) && !/^қызықтыр/.test(t)));   // «bad» - «badminton» емес
    const tried = trials(root, h, "rq", [
      ["Түрі «Байланыс» болатын сұрақ жаз: бес тексеріс те ✓ болсын.", (x) => x.ok && x.type === "relation", "Байланысты эксперимент жасамай-ақ тексеруге болады. Бірақ екі нәрсеге де ортақ үшінші себеп әсер етіп тұруы мүмкін."],
      ["Небәрі сегіз сөзбен бес тексерістің бәрінен өт.", (x) => x.ok && x.n === 8, "Қысқа сұраққа да үш нәрсе сыяды: кім, не және өлшем. Қалған сөздің көбін алып тастауға болады."],
      ["Бұлыңғыр сөзі жоқ, ұзындығы жеткілікті, бірақ дерек жинауға әлі жарамайтын сұрақ ойлап тап.", (x) => x.q && x.res[0][1] && x.res[1][1] && x.res[2][1] && !x.res[3][1], "Әр сөзі түсінікті сұрақтың да өлшемі болмауы мүмкін. «Немен өлшеймін?» деген сұраққа жауап бере алмасаң, оны әлі нақтыла."],
    ]);
    let keep = null;
    const draw = () => {
      const v = h.readForm(root), q = String(v.q || "").trim(), tk = tokens(q), low = q.toLowerCase(), n = h.words(q);
      const vague = (D.vague || []).filter((w, i) => tk.some(VAGUE[i]));
      const type = q ? rqType(low, D.types || []) : null;
      const fin = FI.filter(([k]) => v[k]).length, miss = FI.filter(([k]) => !v[k]).map(([, t]) => t.split(":")[0]);
      root.querySelector("[data-s]").innerHTML = `FINER: <b>${fin} / ${FI.length}</b>`;
      root.querySelector("[data-t]").innerHTML = q ? `Сұрақтың түрі: <b>${type ? h.esc(type[1]) : "анықталмады"}</b>` : "Сұрағыңды жаз не мысалды ашып көр.";
      say(root, "[data-n]", [type ? HINT[type[0]] || "" : "", q && miss.length ? `Әлі белгіленбегені: ${miss.join("; ")}.` : ""].filter(Boolean).join(" "));
      const res = [
        ["Сұрақ белгісімен аяқталады", /[?？]$/.test(q), "Тақырып емес, сұрақ жаз: соңында «?» болсын."],
        ["Ұзындығы 8-30 сөз", n >= 8 && n <= 30, n < 8 ? "Тым қысқа: кім, не және немен өлшенетінін қос." : "Тым ұзын: бір сұрақта бір ой болсын."],
        ["Бұлыңғыр сөз жоқ", !vague.length, `Өлшенетін нәрсемен ауыстыр: ${vague.join(", ")}.`],
        ["Өлшем бар (сан, балл, уақыт, үлес)", MEASURE.test(q), "Нәтиже немен өлшенетінін жаз: «дұрыс жауап саны», «минут», «пайыз»."],
        ["Сұрақтың түрі анықталды", !!type, "«әсер ете ме», «айырма бар ма», «байланыс бар ма» не «қанша» деп сұра."],
      ];
      root.querySelector("[data-r]").innerHTML = q ? checks(h, res) : "";
      const ok = !!q && res.every((x) => x[1]);
      h.put("rq", keep(Object.assign({}, v, { score: q ? fin : 0, ok })));
      tried({ q, n, ok, res, type: type && type[0] });
    };
    keep = example(root, h, "rq", st, () => draw());
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 2. Іздеу сұрауы
  T.search = (root, h) => {
    const NOW = new Date().getFullYear();
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("c1", "1-ұғым және синонимдері (үтірмен)", "желдету, ventilation, air quality, CO2")}
      ${h.field("c2", "2-ұғым", "зейін, attention, concentration")}${h.field("c3", "3-ұғым (міндетті емес)", "school, classroom")}
      <div class="mk-row">${h.field("ex", "Алып тастау (үтірмен)", "covid")}${h.field("yr", "Осы жылдан бастап", String(NOW - 10), "number")}</div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><pre class="mk-pre" data-q tabindex="0" role="group" aria-label="Іздеу сұрауы"></pre><p class="mk-note" data-n></p>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button><a class="btn secondary" data-go target="_blank" rel="noopener noreferrer">Google Scholar-да ашу</a></div>
      <ul class="mk-res" data-r></ul></div></div>`;
    const st = obj(h.get("search", null));
    h.fillForm(root, st || EX.search);
    let q = "", keep = null;
    const term = (t) => { const x = t.replace(/["«»()]/g, "").replace(/^-+/, "").trim(); return /\s/.test(x) ? `"${x}"` : x; };
    const words = (v) => list(v).map(term).filter(Boolean);
    const tried = trials(root, h, "search", [
      ["Сұрауға керексіз нәтижені алып тастайтын сөз қос, бірақ кемінде екі ұғым орнында қалсын.", (x) => x.groups.length >= 2 && x.ex.length > 0 && !x.clash.length, "Абайла: алып тасталған сөз керек мақалада да кездесуі мүмкін. Сондықтан ондай сөзді бір-екеуден асырма."],
      ["Тоғыз сөзден асырмай, 27 қарапайым іздеуді бір сұрауға сыйғыз.", (x) => x.combos >= 27 && x.nw <= 9, "Тіркесімдер қосылмайды, көбейеді: 3 × 3 × 3. Синонимді бір ұғымға үйгеннен гөрі, ұғымдарға тең бөлген тиімдірек."],
      ["Бірде-бір ағылшынша сөзі жоқ, екі ұғымнан тұратын сұрау құр. Әр ұғымда екі синоним болсын.", (x) => x.groups.length === 2 && x.groups.every((g) => g.length >= 2) && !/[a-z]{3}/i.test(x.groups.flat().join(" ")), "Қазақша сұрау жергілікті зерттеулерді табады. Екі тілде бөлек іздеп, шыққан екі тізімді салыстыр."],
    ]);
    const draw = () => {
      const v = h.readForm(root), groups = ["c1", "c2", "c3"].map((k) => words(v[k])).filter((g) => g.length), ex = words(v.ex), notes = [];
      const low = groups.flat().map((t) => t.toLowerCase()), clash = ex.filter((t) => low.includes(t.toLowerCase()));
      const parts = groups.map((g) => (g.length > 1 ? `(${g.join(" OR ")})` : g[0]));
      q = groups.length ? parts.join(" AND ") + ex.map((t) => ` -${t}`).join("") : "";
      const yr = Math.round(limit(v.yr, 0, 1900, NOW, "Осы жылдан бастап", notes, true, String)), nw = q.split(/\s+/).filter((w) => w && !/^(AND|OR)$/.test(w.replace(/[()]/g, ""))).length;
      const syn = groups.reduce((s, g) => s + g.length, 0), combos = groups.reduce((s, g) => s * g.length, groups.length ? 1 : 0);
      root.querySelector("[data-q]").textContent = q || "Ұғымдарды жаз: сұрау осында құрастырылады.";
      root.querySelector("[data-s]").innerHTML = `Ұғымдар: <b>${groups.length}</b>, синонимдер: <b>${syn}</b>`;
      say(root, "[data-n]", [combos ? `Бұл бір сұрау ${groups.map((g) => g.length).join(" × ")} = ${h.fmt(combos)} қарапайым іздеудің орнына жүреді: әр ұғымнан бір-бір сөз.` : "", clash.length ? `Бір сөз әрі ізделіп, әрі алып тасталып тұр: ${clash.join(", ")}. Біреуінен өшір.` : "", ...notes].filter(Boolean).join(" "));
      const go = root.querySelector("[data-go]");
      go.href = "https://scholar.google.com/scholar?q=" + encodeURIComponent(q) + (yr >= 1900 ? `&as_ylo=${yr}` : "");
      go.hidden = !q;
      root.querySelector("[data-copy]").disabled = !q;
      const res = [
        ["Кемінде екі ұғым (AND)", groups.length >= 2, "Сұрағыңды 2-3 ұғымға бөл: не әсер етеді және неге әсер етеді."],
        ["Әр ұғымда кемінде екі синоним (OR)", groups.length > 0 && groups.every((g) => g.length >= 2), "Синоним қос, әсіресе ағылшынша."],
        ["Ағылшынша термин бар", /[a-z]{3}/i.test(groups.flat().join(" ")), "Ғылыми мақалалардың көбі ағылшын тілінде: ventilation, attention."],
        ["Сұрау 32 сөзден аспайды", nw <= 32, "Google сұраудағы 32 сөзге дейін ескереді: синонимдерді азайт."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("search", keep(Object.assign({}, v, { q, n: groups.length })));
      tried({ groups, ex, nw, combos, clash });
    };
    keep = example(root, h, "search", st, () => draw());
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => q);
    draw();
  };

  // ================================================================ 3. CRAAP
  T.craap = (root, h) => {
    const C = h.DATA.c || [], MAX = C.length * 5;
    const sel = (k) => `<select name="${k}">${[1, 2, 3, 4, 5].map((x) => `<option value="${x}"${x === 3 ? " selected" : ""}>${x}</option>`).join("")}</select>`;
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("t", "Дереккөз (атауы не сілтемесі)", "Желдету мен зейін туралы журнал мақаласы")}
      ${C.map(([k, t, en, q]) => `<label class="mk-f"><span>${h.esc(t)} <span lang="en">(${h.esc(en)})</span>: ${h.esc(q)}</span>${sel(k)}</label>`).join("")}
      <p class="mk-note">1 - мүлде сай емес, 5 - толық сай.</p><p class="mk-f mk-f-b"><button type="button" class="btn gold" data-add>Тізімге қосу</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-v></p><p class="mk-note" data-w></p><p class="mk-note" data-m></p><h3 class="mk-tone-h">Бағаланған дереккөздер</h3><ol class="mk-wl" data-l></ol></div></div>`;
    const st = obj(h.get("craap", null)) || {};
    let L = Array.isArray(st.list) ? st.list.filter((x) => obj(x) && typeof x.t === "string" && isFinite(x.s)).slice(0, 20) : [], keep = null;
    h.fillForm(root, obj(st.draft));
    // Бір өлшемі 1 балл алған дереккөз қосындысы үлкен болса да «сенімді» емес: әдісі жоқ не сатуға жазылған мәтінді қалған төртеуі ақтамайды
    const verdict = (s, low) => (s >= 20 && !low ? "Сенімді: дәлел ретінде қолдануға болады." : s >= 13 ? "Сақтықпен: басқа дереккөзбен тексер." : "Дәлел ретінде қолданба.");
    const marks = () => { const v = h.readForm(root); return C.map(([k, t]) => [t, clamp(Math.round(num(v[k], 3)), 1, 5), k]); };
    const tried = trials(root, h, "craap", [
      ["Қосындысы 20 не одан көп, бірақ қорытындысы «Сенімді» болмайтын баға қой.", (x) => x.s >= 20 && !/^Сенімді/.test(x.v), "Үлкен қосынды бір үлкен ақауды жасырады. Әдісі не мақсаты күмәнді болса, қалған төрт баға оны ақтамайды."],
      ["Жаңалығына 5 балл қой, бірақ қорытындысы «Дәлел ретінде қолданба» болатын дереккөзді сипатта.", (x) => x.m.c === 5 && /қолданба/.test(x.v), "Кеше шыққан мәтін де жарнама болуы мүмкін: күні жаңа болғаны оның шындығын айтпайды."],
      ["Тізімге балдарының айырмасы кемінде 10 болатын екі дереккөз жина.", (x) => x.L.length >= 2 && Math.max(...x.L) - Math.min(...x.L) >= 10, "Дереккөзді жеке-дара емес, қатар қойып бағалаған оңай: қайсысы дәлел, қайсысы тек контекст екені бірден көрінеді."],
    ]);
    const score = () => marks().reduce((s, x) => s + x[1], 0);
    const draw = () => {
      const m = marks(), s = score(), lo = Math.min(...m.map((x) => x[1])), weak = m.filter((x) => x[1] === lo), v = verdict(s, lo === 1);
      root.querySelector("[data-s]").innerHTML = `CRAAP: <b>${s} / ${MAX}</b>`;
      root.querySelector("[data-v]").textContent = v;
      say(root, "[data-w]", lo >= 4 ? "Әлсіз жері байқалмайды. Енді түпнұсқасын өзің оқып шық." : weak.length === m.length ? "Барлық өлшемнің бағасы бірдей: әр сұраққа жауапты дереккөздің өзінен іздеп көр." : `Ең әлсіз жері: ${weak.map((x) => x[0]).join(", ")} (${lo} балл). ${lo === 1 ? "Осыны басқа дереккөзден тексермей, дәлелге алма." : "Алдымен осыны анықта."}`);
      root.querySelector("[data-l]").innerHTML = L.length ? L.map((x, i) => `<li><span>${h.esc(x.t)}: <b>${x.s} / ${MAX}</b></span><button type="button" class="mk-x" data-del="${i}" aria-label="${h.esc(x.t)}: алып тастау">×</button></li>`).join("") : "<li><span>Әзірге бос.</span></li>";
      h.put("craap", keep({ list: L, draft: h.readForm(root) }));
      tried({ s, v, m: Object.fromEntries(m.map((x) => [x[2], x[1]])), L: L.map((x) => x.s) });
    };
    keep = example(root, h, "craap", st, () => { say(root, "[data-m]", ""); draw(); }, { c: "3", r: "3", a: "3", ac: "3", p: "3" });
    root.addEventListener("input", (e) => { if (e.target.name) { say(root, "[data-m]", ""); draw(); } });
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { L.splice(+d.dataset.del, 1); say(root, "[data-m]", ""); draw(); return; }
      if (!e.target.closest("[data-add]")) return;
      const t = String(h.readForm(root).t || "").trim(), old = L.find((x) => String(x.t).toLowerCase() === t.toLowerCase());
      if (!t) { say(root, "[data-m]", "Дереккөздің атауын жаз."); return; }
      if (old) { old.s = score(); draw(); say(root, "[data-m]", `Бұл дереккөз тізімде бар еді, балы жаңарды: ${t}.`); return; }
      if (L.length >= 20) { say(root, "[data-m]", "Тізімде 20 дереккөз: біреуін алып таста."); return; }
      L.push({ t, s: score() }); draw(); say(root, "[data-m]", `Қосылды: ${t}.`);
    });
    say(root, "[data-m]", "");
    draw();
  };

  // ================================================================ 4. Гипотеза
  T.hypo = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("iv", "Тәуелсіз айнымалы: сен не өзгертесің (Егер ...)", "үзілісте 10 минут желдетсе")}
      ${h.field("dv", "Тәуелді айнымалы: не өлшейсің", "зейін тестіндегі дұрыс жауап саны")}
      <label class="mk-f"><span>Болжам бағыты</span><select name="dir"><option value="up">артады</option><option value="down">азаяды</option><option value="diff">өзгереді</option></select></label>
      ${h.field("why", "Себебі", "ауадағы CO2 азаяды")}${h.field("ctrl", "Бақыланатын айнымалылар (үтірмен)", "тест уақыты, тапсырма түрі, сынып")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-pitch" data-h1></p><p class="mk-pitch" data-h0></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul></div></div>`;
    const st = obj(h.get("hypo", null));
    h.fillForm(root, st);
    const DIR = { up: "артады", down: "азаяды", diff: "өзгереді" };
    const NOTE = { up: "Бағыты бар болжам: көрсеткіш азайса да, өзгермесе де, ол расталмаған болып саналады.", down: "Бағыты бар болжам: көрсеткіш өссе де, өзгермесе де, ол расталмаған болып саналады.", diff: "Бағыты жоқ болжам: артса да, азайса да сай келеді, сондықтан ол азырақ нәрсе айтады." };
    const tried = trials(root, h, "hypo", [
      ["Көрсеткіш азаяды деп болжайтын гипотеза жаз: бес тексеріс те ✓ болсын.", (x) => x.ok && x.dir === "down", "Болжам кему туралы да болады: мысалы, қате саны не уақыт азаяды. Бағытты дерек жинамай тұрып жазып қой."],
      ["Нәтижеге тағы не араласуы мүмкін? Бақыланатын айнымалы кемінде бесеу болсын.", (x) => x.ctrl.length >= 5, "Бәрін тұрақты ұстай алмайсың. Маңыздысын таңда, ал үлгермегеніңді есепте шектеу деп жаз."],
      ["Сөйлемі дұрыс құрылған, бірақ тәуелді айнымалысы өлшенбейтін гипотеза ойлап тап.", (x) => x.h1 && x.why && !x.res[1][1] && x.res[2][1], "«Көңіл күй», «білім» деген әлі өлшем емес. Сол нәрсенің санын, балын не уақытын жазсаң ғана тексеруге болады."],
    ]);
    let keep = null;
    const draw = () => {
      const v = h.readForm(root), cut = (t) => String(t || "").trim().replace(/[\s.,;:]+$/, "");
      const iv = cut(v.iv).replace(/^егер\s+/i, ""), dv = cut(v.dv), why = cut(v.why).replace(/^себебі[\s,:-]+/i, ""), ctrl = list(v.ctrl);
      const cond = /с[ае](?:м|ң|қ|к|ңыз|ңіз)?$/i.test(iv) ? iv : `${iv} болса`;   // «желдету» -> «желдету болса»: сөйлем бұзылмайды
      const h1 = iv && dv ? `Егер ${cond}, онда ${dv} ${DIR[v.dir] || DIR.up}${why ? `, себебі ${why}` : ""}.` : "";
      const h0 = iv && dv ? `Тәуелсіз айнымалы («${iv}») тәуелді айнымалыға («${dv}») әсер етпейді: топтардың айырмасы кездейсоқтықтан.` : "";
      root.querySelector("[data-h1]").innerHTML = h1 ? `<b>H1:</b> ${h.esc(h1)}` : "Алғашқы екі өрісті толтыр: гипотеза осында құрастырылады.";
      root.querySelector("[data-h0]").innerHTML = h0 ? `<b>H0:</b> ${h.esc(h0)}` : "";
      root.querySelector("[data-h0]").hidden = !h0;
      say(root, "[data-n]", h1 ? NOTE[v.dir] || NOTE.up : "");
      const res = [
        ["Тәуелсіз айнымалы жазылған", !!iv, "Сен не өзгертесің?"],
        ["Тәуелді айнымалы санмен өлшенеді", MEASURE.test(dv), "Өлшемін жаз: «дұрыс жауап саны», «секунд», «пайыз»."],
        ["Екі айнымалы әр түрлі", !!iv && !!dv && iv.toLowerCase() !== dv.toLowerCase(), "Өзгертетін нәрсе мен өлшейтін нәрсе бөлек болсын."],
        ["Себебі жазылған", !!why, "Неге солай болады деп ойлайсың? Әдебиеттен дәлел тап."],
        ["Кемінде екі бақыланатын айнымалы", ctrl.length >= 2, "Нәтижеге тағы не әсер етуі мүмкін? Оны тұрақты ұста."],
      ], ok = res.every((x) => x[1]);
      root.querySelector("[data-r]").innerHTML = iv || dv || why || ctrl.length ? checks(h, res) : "";
      h.put("hypo", keep(Object.assign({}, v, { h1, ok })));
      tried({ ok, res, h1, why, ctrl, dir: v.dir });
    };
    keep = example(root, h, "hypo", st, () => draw());
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 5. Кездейсоқ бөлу және этика
  T.groups = (root, h) => {
    const ETH = h.DATA.ethics || [], CODES = Array.from({ length: 24 }, (_, i) => `Қ${i + 1}`).join("\n");
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("ids", "Қатысушылардың коды (әр жолға біреу)", "Қ1\nҚ2\nҚ3", "area")}
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Топ саны</span><select name="k"><option>2</option><option>3</option><option>4</option></select></label>
      ${h.field("seed", "Бастапқы сан (seed)", "2024", "number")}</div>
      <div class="mk-row"><button type="button" class="btn secondary" data-ex>Мысал: 24 код</button><button type="button" class="btn secondary" data-new>Жаңа бастапқы сан</button></div>
      <fieldset class="mk-hq"><legend>Этика: алты талап</legend>${ETH.map(([k, t]) => `<label class="mk-chk"><input type="checkbox" name="e_${k}"> ${h.esc(t)}</label>`).join("")}</fieldset></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><div class="mk-grp" data-g></div><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, obj(h.get("groups", null)) || { ids: CODES, k: "2", seed: "2024" });
    const tried = trials(root, h, "groups", [
      ["24 қатысушыны топтарға тең бөл, бірақ әр топта 12-ден аз адам болсын.", (x) => x.ids.length === 24 && x.G.every((g) => g.length === x.G[0].length && g.length < 12), "Топ көбейген сайын әр топ кішірейеді. Екі нұсқаны бақылау тобымен салыстырғың келсе, адам да көбірек керек."],
      ["Мысалда алғашқы төрт код бір топқа түсті. Оларды екі топқа екі-екіден бөлетін бастапқы сан тап.", (x) => x.k === 2 && x.ids.length >= 12 && x.first.filter((t) => t === 1).length === 2 && x.first.length === 4, "Екеуі де жеребеде бола береді. Сондықтан бастапқы санды шыққан топтарға қарап таңдамайды: алдын ала жазып қояды."],
      ["Этиканың алты талабы белгіленген, бірақ зерттеуді бәрібір бастауға болмайтын жағдай құр.", (x) => x.eth === ETH.length && x.ids.length > 0 && !x.ok, "Белгі қойылғаны аздық етеді: тізімде код орнына аты тұрса, құпиялылық жоқ, ал бір адамдық топты салыстыра алмайсың."],
    ]);
    const draw = () => {
      const v = h.readForm(root), notes = [], raw = String(v.ids || "").split(/[\n,;]/).map((x) => x.trim()).filter(Boolean), uniq = [...new Set(raw)], ids = uniq.slice(0, 200), k = clamp(Math.round(num(v.k, 2)), 2, 4);
      const seed = Math.round(limit(v.seed, 2024, 1, 999999, "Бастапқы сан", notes, false, String));
      if (raw.length > uniq.length) notes.push(`Қайталанған код бір рет саналды, артығы: ${raw.length - uniq.length}.`);
      if (uniq.length > ids.length) notes.push(`Құрал 200 қатысушыға дейін бөледі, тізімге сыймағаны: ${uniq.length - ids.length}.`);
      const G = Array.from({ length: k }, () => []);
      shuffle(ids, seed).forEach((x, i) => G[i % k].push(x));
      const first = ids.slice(0, 4).map((x) => G.findIndex((g) => g.includes(x)) + 1);
      root.querySelector("[data-s]").innerHTML = ids.length ? `<b>${ids.length}</b> қатысушы, <b>${k}</b> топ, бастапқы сан <b>${seed}</b>` : "Қатысушылардың кодын жаз не «Мысал: 24 код» батырмасын бас.";
      root.querySelector("[data-g]").innerHTML = ids.length ? G.map((g, i) => `<p><b>${i + 1}-топ (${g.length}):</b> ${g.map(h.esc).join(", ") || "бос"}</p>`).join("") : "";
      const line = ids.length < 4 ? "" : `Тізімнің алғашқы төртеуі түскен топтар: ${first.join(", ")}. ${first.every((t) => t === first[0]) ? "Төртеуі бір топта: жеребеде мұндай да болады." : "Тізімдегі орны топты шешпейді: оны жеребе шешеді."}`;
      say(root, "[data-n]", [line, ...notes].filter(Boolean).join(" "));
      const eth = ETH.filter(([key]) => v["e_" + key]).length;
      const res = [
        ["Әр топта кемінде 2 қатысушы", ids.length >= 2 * k, `Қазір ${k} топ бар: кемінде ${2 * k} қатысушы керек.`],
        ["Атының орнына код", ids.length > 0 && ids.every((x) => /\d/.test(x)), "Құпиялылық: Қ1, Қ2 сияқты код жаз, аты-жөнін емес."],
        [`Этика: ${eth} / ${ETH.length} талап`, eth === ETH.length, "Барлық талап орындалмайынша зерттеуді бастама."],
      ], ok = res.every((x) => x[1]);
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("groups", Object.assign({}, v, { n: ids.length, k, seed: notes.length ? v.seed : seed, ok }));
      tried({ ids, k, G, eth, ok, first });
    };
    root.addEventListener("input", draw);
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-ex]")) { root.querySelector("[name=ids]").value = CODES; draw(); }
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
      <label class="mk-f"><span>Сенімділік деңгейі</span><select name="conf"><option value="90">90%</option><option value="95" selected>95%</option><option value="99">99%</option></select></label>
      ${h.field("e", "Қателік шегі, %", "5", "number")}${h.field("p", "Күтілетін үлес, %", "50", "number")}
      ${h.field("N", "Бас жиынтық N (белгісіз болса бос)", "600", "number")}${h.field("rr", "Жауап беру үлесі, %", "70", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-n></p><p class="mk-note" data-w></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    const st = obj(h.get("sample", null));
    h.fillForm(root, st || EX.sample);
    const tried = trials(root, h, "sample", [
      ["Қателік шегін 5% күйінде қалдырып, керек жауапты 100-ге не одан азға түсір.", (x) => Math.abs(x.e - 0.05) < 1e-9 && x.n <= 100, "Қателік сол күйі, ал n азайды: бас жиынтық кіші не күтілетін үлес жартыдан алыс. Бірақ үлесті ойдан емес, бұрынғы деректен ал."],
      ["Басқа сандарды өзгертпей, мысалдағы 600 адамды 60 000-ға ауыстыр. Керек жауап неше есе өсті?", (x) => x.N === 60000 && x.conf === "95" && Math.abs(x.rr - 0.7) < 1e-9 && Math.abs(x.e - 0.05) < 1e-9 && Math.abs(x.p - 0.5) < 1e-9, "Бас жиынтық 100 есе өсті, ал керек жауап 235-тің орнына 382: екі есе де емес. Үлкен қалаға алып сауалнама міндетті емес."],
      ["Сауалнама жіберетін адам саны бас жиынтықтың өзінен асып кететін жағдай құр.", (x) => x.N > 0 && x.inv > x.N, "Мұндай жоспар орындалмайды. Бәрінен сұрап, еске салып, жауап беретін адамды көбейту керек не үлкенірек қателікке келісу керек."],
    ]);
    let keep = null;
    const draw = () => {
      const v = h.readForm(root), w = [], conf = String(v.conf || "95"), e = limit(v.e, 5, 0.5, 50, "Қателік шегі", w) / 100, p = limit(v.p, 50, 1, 99, "Күтілетін үлес", w) / 100;
      const N = Math.round(limit(/^\s*\d{1,3}([.,]\d{3})+\s*$/.test(v.N) ? v.N.replace(/[.,]/g, "") : v.N, 0, 1, 1e10, "Бас жиынтық", w, true)), rr = limit(v.rr, 100, 1, 100, "Жауап беру үлесі", w) / 100, R = sampleSize(conf, e, p, N, rr);
      root.querySelector("[data-s]").innerHTML = `Керек жауап: <b>${h.fmt(R.n)}</b>`;
      say(root, "[data-n]", `Мағынасы: сауалнамада жауаптың ${f2(p * 100)}%-ы «иә» болса, бүкіл жиынтықтағы үлес шамамен ${f2(Math.max(0, p - e) * 100)}% … ${f2(Math.min(1, p + e) * 100)}% аралығында деп бағалаймыз (сенімділік деңгейі ${conf}%).`);
      say(root, "[data-w]", w.join(" "));
      const s = [`n0 = z² × p × (1 - p) / e² = ${f3(R.z)}² × ${f4(p)} × ${f4(1 - p)} / ${f4(e)}² = <b>${f2(R.n0)}</b>`];
      if (N > 0) s.push(`Шағын бас жиынтыққа түзету: ${f2(R.n0)} / (1 + ${R.n0 < 1 ? `(${f2(R.n0 - 1)})` : f2(R.n0 - 1)} / ${h.fmt(N)}) = <b>${f2(R.nAdj)}</b> → <b>${h.fmt(R.n)}</b>`);
      else s.push(`Бас жиынтық үлкен не белгісіз: ${f2(R.n0)} → <b>${h.fmt(R.n)}</b>`);
      if (rr < 1) s.push(`Жауап беру үлесі ${f2(rr * 100)}%: ${h.fmt(R.n)} / ${f4(rr)} → сауалнаманы <b>${h.fmt(R.inv)}</b> адамға жібер`);
      root.querySelector("[data-st]").innerHTML = s.map((x) => `<li>${x}</li>`).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Қателік шегі 10%-дан аспайды", e <= 0.1, "Қателік 10%-дан үлкен болса, нәтиже тым бұлыңғыр."],
        ["Іріктеме бас жиынтықтан кіші", !(N > 0) || R.n < N, "Іріктеме бас жиынтыққа тең: барлығын сұраған дұрыс (толық санақ)."],
        ["Жауап беру үлесі ескерілді", rr < 1, "Бәрі жауап бермейді: үлесті алдымен шағын топта байқап көр."],
        ...(N > 0 && rr < 1 ? [["Сауалнама жіберетін адам жетеді", R.inv <= N, "Бас жиынтықта сонша адам жоқ: бәрінен сұра да, еске салып, жауап беру үлесін көтер."]] : []),
      ]);
      h.put("sample", keep(Object.assign({}, v, { n: R.n, inv: R.inv, n0: +R.n0.toFixed(2) })));
      tried({ conf, e, p, N, rr, n: R.n, inv: R.inv });
    };
    keep = example(root, h, "sample", st, () => draw(), { e: "5", p: "50", rr: "100" });
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 7. Сауалнама сұрағы
  function surveyFlags(q, F) {
    const low = (" " + String(q || "").toLowerCase().replace(/[?!.,;:«»"]/g, " ").replace(/\s+/g, " ") + " ").replace(/ әрі қарай /g, " "), tk = tokens(q);
    const negs = (F.neg || []).reduce((s, w) => s + (low.split(w).length - 1), 0);
    return {
      leading: (F.leading || []).some((w) => low.includes(" " + w)),
      double: (F.double || []).some((w) => low.includes(w)),
      absolute: [...(F.absolute || []), "барлығ"].some((w) => tk.some((t) => t === w || t.startsWith(w))),
      neg: negs >= 2,
    };
  }
  // Сұрақтың сөзіне қарай шкала: «қалай бағалайсыз?» - сапа, «қаншалықты жиі?» - жиілік, сұрақ емес пікір - келісу. Басқа сұраққа келісу шкаласы ғана сай емес
  function scaleFor(q) {
    if (!q) return null;
    if (!/[?？]$/.test(q) && !/(?:^|\s)(?:қалай|қаншалықты|қанша|неше|қандай)(?=\s|$)/i.test(q)) return ["5", "7"];
    return /қалай\s+баға|баға\s*бер/i.test(q) ? ["q"] : /жиі|сирек|(?:неше|қанша)\s+рет/i.test(q) ? ["f"] : ["q", "f"];
  }
  T.survey = (root, h) => {
    const F = h.DATA.flags || {}, LK = Object.assign({ q: ["Өте нашар", "Нашар", "Орташа", "Жақсы", "Өте жақсы"] }, h.DATA.likert);
    const NAME = { q: "Сапа, 5 балл (бағалау)", f: "Жиілік, 5 балл", 5: "Лайкерт, 5 балл (келісу)", 7: "Лайкерт, 7 балл (келісу)" }, SHORT = { q: "сапа", f: "жиілік", 5: "келісу, 5 балл", 7: "келісу, 7 балл" };
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("q", "Сұрақ не пікір", "Сабақ кезінде кабинеттегі ауаны қалай бағалайсыз?", "area")}
      <label class="mk-f"><span>Жауап шкаласы</span><select name="sc">${["q", "f", "5", "7"].map((k) => `<option value="${k}">${NAME[k]}</option>`).join("")}</select></label>
      <ol class="mk-lk" data-lk aria-label="Шкаланың нұсқалары"></ol>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-add>Сауалнамаға қосу</button></p><p class="mk-note" data-m></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul><h3 class="mk-tone-h">Сауалнама</h3><ol class="mk-wl" data-l></ol>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    const st = obj(h.get("survey", null)) || {};
    let L = Array.isArray(st.list) ? st.list.filter((x) => obj(x) && typeof x.q === "string").slice(0, 15) : [], ok = false, keep = null;
    h.fillForm(root, obj(st.draft) || EX.survey);
    const tried = trials(root, h, "survey", [
      ["Бір сөйлемге екі қатені сыйғыз: сұрақ бағыттаушы да, қос сұрақ та болсын.", (x) => x.f.leading && x.f.double, "Мұндай сұраққа берілген «иә» жауабының неге қатысты екенін ешкім білмейді: ондай деректі талдау мүмкін емес."],
      ["Тізімге шкаласы әр түрлі екі сұрақ жина.", (x) => new Set(x.L.map((y) => (y.sc === "7" ? "5" : y.sc))).size >= 2, "Шкаланы сұрақтың сөзі таңдайды: «қаншалықты жиі» десең - жиілік, «қалай бағалайсыз» десең - сапа."],
      ["Сұрақ белгісін қоймай-ақ, барлық тексерістен өт.", (x) => x.ok && !/[?？]/.test(x.q), "Келісу шкаласы сұраққа емес, пікірге арналған: «Кабинеттің ауасы таза» - «толық келісемін»."],
    ]);
    const res = (q, sc) => {
      const f = surveyFlags(q, F), n = h.words(q), agree = sc === "5" || sc === "7", fit = scaleFor(q);
      return [
        ["Бағыттаушы емес", !f.leading, "«...келісесіз бе?», «...емес пе?» жауапқа итермелейді: «қалай бағалайсыз?» деп сұра."],
        ["Бір сұрақта бір нәрсе", !f.double, "«және», «әрі» екі нәрсені біріктіреді: екі сұраққа бөл."],
        ["Үзілді-кесілді сөз жоқ", !f.absolute, "«әрқашан», «ешқашан», «барлық» орнына шкаланы қолдан."],
        ["Қос терістеу жоқ", !f.neg, "Сұрақты болымды етіп жаз."],
        [agree ? "Аяқталған сөйлем, 20 сөзге дейін" : "Сұрақ белгісімен аяқталады, 20 сөзге дейін", (agree ? n >= 2 : /[?？]$/.test(q)) && n > 0 && n <= 20, agree ? "Қысқа, нақты пікір жаз: «Кабинеттің ауасы таза»." : "Қысқа, нақты сұрақ жаз."],
        ["Шкала сұраққа сай", !fit || fit.includes(sc), !fit ? "" : fit[1] === "f" ? "Келісу шкаласы пікірге арналған: сұрақ белгісін алып, сөйлемді пікір етіп жаз не басқа шкала таңда." : `Бұл сөзге сай шкала: ${SHORT[fit[0]]}.${fit[0] === "5" ? " Келісуді пікірден сұрайды, қалған шкалаға сұрақ керек." : ""}`],
      ];
    };
    const draw = () => {
      const v = h.readForm(root), q = String(v.q || "").trim(), R = res(q, v.sc), bad = R.filter((x) => !x[1]).length;
      ok = !!q && !bad;
      root.querySelector("[data-s]").innerHTML = !q ? "Сұрақ жаз не мысалды ашып көр." : ok ? "Қате белгісі табылмады. Енді оны 3-5 адамға беріп сынап көр: құрал тек сөздерді тексереді." : `Түзететін жері: <b>${bad}</b>`;
      root.querySelector("[data-r]").innerHTML = q ? checks(h, R) : "";
      root.querySelector("[data-lk]").innerHTML = (LK[v.sc] || LK["5"] || []).map((t) => `<li>${h.esc(t)}</li>`).join("");
      root.querySelector("[data-l]").innerHTML = L.length ? L.map((x, i) => `<li><span>${h.esc(x.q)} <small>(${SHORT[x.sc] || SHORT[5]})</small></span><button type="button" class="mk-x" data-del="${i}" aria-label="${i + 1}-сұрақ: алып тастау">×</button></li>`).join("") : "<li><span>Әзірге бос.</span></li>";
      root.querySelector("[data-copy]").disabled = !L.length;
      h.put("survey", keep({ list: L, draft: v }));
      tried({ q, ok, f: surveyFlags(q, F), L });
    };
    keep = example(root, h, "survey", st, () => { say(root, "[data-m]", ""); draw(); });
    root.addEventListener("input", () => { say(root, "[data-m]", ""); draw(); });
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { L.splice(+d.dataset.del, 1); say(root, "[data-m]", ""); draw(); return; }
      if (!e.target.closest("[data-add]")) return;
      const v = h.readForm(root), q = String(v.q || "").trim();
      if (!q) { say(root, "[data-m]", "Алдымен сұрақты жаз."); return; }
      if (!ok) { say(root, "[data-m]", "Алдымен сұрақты түзет: барлық тексеріс ✓ болсын."); return; }
      if (L.some((x) => String(x.q).toLowerCase() === q.toLowerCase())) { say(root, "[data-m]", "Бұл сұрақ сауалнамада бар."); return; }
      if (L.length >= 15) { say(root, "[data-m]", "Сауалнамада 15 сұрақ: одан ұзартпай, біреуін алып таста."); return; }
      L.push({ q, sc: v.sc }); root.querySelector("[name=q]").value = ""; draw(); say(root, "[data-m]", `Қосылды: ${L.length}-сұрақ.`);
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => L.map((x, i) => `${i + 1}. ${x.q}\n   ${(LK[x.sc] || LK["5"] || []).map((t, j) => `(${j + 1}) ${t}`).join("  ")}`).join("\n"));
    say(root, "[data-m]", "");
    draw();
  };

  // ================================================================ SVG: мәтін шынайы 12 px, сондықтан сызба контейнердің енімен салынады
  // Түстері - беттің CSS айнымалылары: қараңғы тақырыпта да оқылады
  const INK = 'fill="var(--text)" font-size="12"', DIM = 'fill="var(--muted)" font-size="12"', BAR = 'fill="var(--mk-ink)"', GRID = 'stroke="var(--border)"', AXIS = 'stroke="var(--muted)"';
  const px = (x) => x.toFixed(1), wOf = (t) => String(t).length * 7;
  const short = (t, n) => (t.length > n ? t.slice(0, Math.max(1, n - 1)).trimEnd() + "…" : t);
  function fluid(box, paint) {   // контейнердің ені өзгерсе, сызба қайта салынады
    let w = 0;
    const width = () => Math.round(clamp(box.clientWidth || 300, 240, 620));
    if (window.ResizeObserver) new ResizeObserver(() => { if (box.clientWidth && Math.abs(width() - w) > 6) go(); }).observe(box);
    const go = () => { w = width(); paint(w); };
    return go;
  }

  // ================================================================ 8. Сипаттамалық статистика
  function histSvg(s, esc, W) {
    const n = s.n, k = Math.max(1, Math.ceil(Math.log2(n)) + 1), w = (s.max - s.min) / k || 1, bins = Array(k).fill(0);
    s.sorted.forEach((x) => { bins[Math.min(k - 1, Math.floor((x - s.min) / w + 1e-9))]++; });
    const H = 210, L = 20, R = 20, TP = 26, B = 24, top = Math.max(...bins), bw = (W - L - R) / k, X = (v) => L + (W - L - R) * (v - s.min) / (s.max - s.min);
    let g = `<line ${AXIS} x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/>`;
    const at = (c) => [0, 11, -11, 22, -22].map((d) => c + d).find((x) => [s.mean, s.med].every((v) => Math.abs(X(v) - x) > 7)) || c;   // бағананың саны орта мен медиана сызығының астында қалмайды
    bins.forEach((c, i) => {
      const bh = (H - B - TP - 14) * c / top, x = L + i * bw;
      if (c) g += `<rect ${BAR} opacity=".75" x="${px(x + 1)}" y="${px(H - B - bh)}" width="${px(bw - 2)}" height="${px(bh)}"/><text ${INK} x="${px(at(x + bw / 2))}" y="${px(H - B - bh - 4)}" text-anchor="middle">${c}</text>`;
    });
    const edge = Array.from({ length: k + 1 }, (_, i) => f2(s.min + i * w)), step = Math.max(1, Math.ceil((Math.max(...edge.map(wOf)) + 8) / bw));
    edge.forEach((t, i) => { if (i % step === 0) g += `<text ${DIM} x="${px(clamp(L + i * bw, wOf(t) / 2, W - wOf(t) / 2))}" y="${H - B + 16}" text-anchor="middle">${t}</text>`; });
    [[s.mean, ' stroke-dasharray="5 4"'], [s.med, ""]].forEach(([v, d]) => { g += `<line stroke="var(--text)" stroke-width="2"${d} x1="${px(X(v))}" y1="${TP - 14}" x2="${px(X(v))}" y2="${H - B}"/>`; });
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(`Гистограмма: ${k} аралық, жиіліктері ${bins.join(", ")}. Орта ${f2(s.mean)}, медиана ${f2(s.med)}`)}">${g}</svg>`;
  }
  T.stats = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("x", "Сандар (бос орын не жаңа жол арқылы; бөлшек: 16,7 не 16.7)", EX.stats.x, "area")}
      <label class="mk-chk"><input type="checkbox" name="rm"> Шеткі мәндерсіз есепте (себебін есепте жаз)</label></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-i></p><p class="mk-note" data-w></p>
      <div class="mk-hist" data-hg></div><p class="mk-note" data-lg></p><div class="mk-tw" tabindex="0" role="region" aria-label="Статистика кестесі" data-t></div><ul class="mk-res" data-r></ul></div></div>`;
    const st = obj(h.get("stats", null)), BASE = parseNums(EX.stats.x);
    h.fillForm(root, st || EX.stats);
    const holds = (all) => { const a = all.slice(); return BASE.every((x) => { const i = a.indexOf(x); if (i < 0) return false; a.splice(i, 1); return true; }); };
    const tried = trials(root, h, "stats", [
      ["Ортасы медианасынан кемінде 5-ке үлкен болатын дерек құр. Кемінде бес сан болсын.", (x) => x.s0.n >= 5 && x.s0.mean - x.s0.med >= 5 - 1e-9, "Өте үлкен мәндер ортаны өзіне тартып әкетті, ал медиана көп жылжымады. «Орташа жалақы» деген тақырыпты көргенде осыны есіңе ал."],
      ["Ортасы Әсемнің дерегіндей (18-19), бірақ стандартты ауытқуы 2-ден аз сегіз не одан көп сан жаз.", (x) => x.s0.n >= 8 && x.s0.mean >= 18 && x.s0.mean <= 19 && x.s0.sd < 2, "Ортасы бірдей екі топ мүлде бөлек болуы мүмкін: бірінде бәрі бір деңгейде, екіншісінде нәтиже шашыраған."],
      ["Мысалдағы 12 санның бәрін қалдыр да, жаңа сандар қосып, 35-ті шеткі мән болудан шығар.", (x) => x.all.length > BASE.length && holds(x.all) && !x.s0.out.includes(35), "Шеткі болу - санның өз қасиеті емес: шекара қалған деректің шашырауына қарай жылжиды. Кіші іріктемеде ол алдамшы."],
    ]);
    let keep = null, cur = null;
    const hist = fluid(root.querySelector("[data-hg]"), (W) => { root.querySelector("[data-hg]").innerHTML = cur && cur.n >= 2 && cur.max > cur.min ? histSvg(cur, h.esc, W) : ""; });
    const draw = () => {
      const v = h.readForm(root), all = parseNums(v.x), s0 = describe(all), out = s0 ? s0.out : [];
      const s = s0 && v.rm && out.length && all.length - out.length >= 2 ? describe(all.filter((x) => !out.includes(x))) : s0;
      cur = s;
      say(root, "[data-w]", badNums(v.x));
      hist();
      if (!s) {
        root.querySelector("[data-s]").textContent = "Сандарды енгіз.";
        say(root, "[data-i]", ""); say(root, "[data-lg]", "");
        ["[data-t]", "[data-r]"].forEach((q) => { root.querySelector(q).innerHTML = ""; });
        h.put("stats", keep(Object.assign({}, v, { n: 0 }))); tried(null); return;
      }
      const sd = s.n > 1 ? f2(s.sd) : "-", near = Math.abs(s.mean - s.med) <= 0.25 * (s.sd || 1), clean = out.length && all.length > out.length ? describe(all.filter((x) => !out.includes(x))) : null;
      root.querySelector("[data-s]").innerHTML = `n\u00a0=\u00a0<b>${h.fmt(s.n)}</b>, орта\u00a0=\u00a0<b>${f2(s.mean)}</b>, SD\u00a0=\u00a0<b>${sd}</b>`;
      say(root, "[data-i]", s.n < 2 ? "Бір саннан шашырауды білу мүмкін емес: тағы сан қос." : s.max === s.min ? "Барлық мән бірдей: шашырау жоқ."
        : (clean ? `Шеткі мәнмен орта = ${f2(s0.mean)}, онсыз ${f2(clean.mean)}: айырмасы ${f2(Math.abs(s0.mean - clean.mean))}. ` : near ? "Орта мен медиана бір-біріне жақын: дерек екі жаққа шамамен тең тараған. " : `Орта медианадан ${s.mean > s.med ? "үлкен: оны бірнеше үлкен мән" : "кіші: оны бірнеше кіші мән"} тартып тұр. `) + `Орта ± SD аралығы: ${f2(s.mean - s.sd)} … ${f2(s.mean + s.sd)}.`);
      const more = (a) => a.slice(0, 8).map(f2).join("; ") + (a.length > 8 ? `; тағы ${a.length - 8}` : "");
      const rows = [["Мән саны (n)", h.fmt(s.n)], ["Арифметикалық орта", f2(s.mean)], ["Медиана", f2(s.med)], ["Стандартты ауытқу (n - 1)", sd], ["Ең кіші / ең үлкен", `${f2(s.min)} / ${f2(s.max)}`],
        ["Q1 / Q3", `${f2(s.q1)} / ${f2(s.q3)}`], ["IQR = Q3 - Q1", f2(s.iqr)], ["Тьюки шекаралары", `${f3(s.lo)} … ${f3(s.hi)}`], ["Шеткі мәндер", out.length ? more(out) + (v.rm && s !== s0 ? " (алынды)" : "") : "жоқ"]];
      root.querySelector("[data-t]").innerHTML = `<table class="mk-tab"><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${h.esc(a)}</th><td>${h.esc(b)}</td></tr>`).join("")}</tbody></table>`;
      say(root, "[data-lg]", s.n >= 2 && s.max > s.min ? "Бағана - осы аралыққа түскен мән саны. Үзік сызық - орта, тұтас сызық - медиана." : "");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Кемінде 5 мән", s.n >= 5, "Статистика үшін дерек тым аз."],
        ["Шеткі мәндер тексерілді", !out.length || !!v.rm, `Шеткі мән: ${more(out)}. Себебін тексер: қате ме, әлде шын ерекше жағдай ма?`],
        ["Орта мен медиана жақын", near, "Орта медианадан алыс: таралу бір жаққа созылған, медиананы да көрсет."],
      ]);
      h.put("stats", keep(Object.assign({}, v, { n: s.n, mean: +s.mean.toFixed(2), sd: +s.sd.toFixed(2), med: +s.med.toFixed(2) })));
      tried({ s0, all });
    };
    keep = example(root, h, "stats", st, () => draw());
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 9. Уэлч t-тесті
  function dotsSvg(R, a, b, la, lb, esc, W) {   // екі топтың әр мәні - бір нүкте, тік сызық - топтың ортасы
    const lo = Math.min(...a, ...b), hi = Math.max(...a, ...b), H = 172, L = 12, X = (v) => L + (W - 2 * L) * (v - lo) / (hi - lo || 1);
    const row = (arr, m, y, name) => {
      const cnt = {};
      return `<text ${INK} font-weight="700" x="${L}" y="${y - 46}">${esc(short(name, Math.floor(W / 9)))}</text><line ${GRID} x1="${L}" y1="${y + 6}" x2="${W - L}" y2="${y + 6}"/>`
        + arr.slice(0, 600).map((v) => { const k = Math.round(X(v) / 9), c = cnt[k] = (cnt[k] || 0) + 1; return `<circle ${BAR} opacity=".7" cx="${px(X(v))}" cy="${px(y - Math.min(c - 1, 3) * 10)}" r="4.5"/>`; }).join("")
        + `<line stroke="var(--text)" stroke-width="2.5" x1="${px(X(m))}" y1="${y - 40}" x2="${px(X(m))}" y2="${y + 11}"/>`;
    };
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(`Нүктелі сызба: ${la}, орта ${f2(R.ma)}; ${lb}, орта ${f2(R.mb)}`)}">${row(a, R.ma, 62, la)}${row(b, R.mb, 138, lb)}
      <text ${DIM} x="${L}" y="${H - 6}">${f2(lo)}</text><text ${DIM} x="${W - L}" y="${H - 6}" text-anchor="end">${f2(hi)}</text></svg>`;
  }
  T.ttest = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("la", "1-топтың атауы", "Желдетілген")}${h.field("lb", "2-топтың атауы", "Жабық")}</div>
      ${h.field("a", "1-топтың сандары", EX.ttest.a, "area")}${h.field("b", "2-топтың сандары", EX.ttest.b, "area")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-i></p><p class="mk-note" data-w></p><div class="mk-ch" data-c></div><div class="mk-tw" tabindex="0" role="region" aria-label="Топтардың статистикасы" data-t></div>
      <p class="mk-score" data-p></p><ul class="mk-res" data-r></ul></div></div>`;
    const st = obj(h.get("ttest", null)), A0 = parseNums(EX.ttest.a), B0 = parseNums(EX.ttest.b), sort = (x) => x.slice().sort((p, q) => p - q);
    h.fillForm(root, st || EX.ttest);
    // Екінші топ сол күйінде, бірінші топтың дәл бір саны үлкейген
    const oneUp = (a, b) => {
      if (a.length !== A0.length || sort(b).join() !== sort(B0).join()) return false;
      const rest = a.slice(), gone = A0.filter((x) => { const i = rest.indexOf(x); if (i < 0) return true; rest.splice(i, 1); return false; });
      return gone.length === 1 && rest[0] > gone[0];
    };
    const tried = trials(root, h, "ttest", [
      ["Әсер үлкен (d 0,8-ден көп), бірақ айырма статистикалық мәнді болмайтын екі шағын топ құр: әрқайсысында 3-10 сан болсын.", (x) => [x.na, x.nb].every((n) => n >= 3 && n <= 10) && Math.abs(x.d) > 0.8 && x.p >= 0.05, "Адам аз болғанда үлкен әсердің өзі кездейсоқтықтан ажырамайды. Мұндайда зерттеуді көбірек адаммен қайталайды."],
      ["Екі топтың ортасын (16,73 және 14,17) сақта, бірақ p мәні 0,001 санынан кіші болсын.", (x) => x.p < 0.001 && Math.abs(x.ma - 16.727) < 0.02 && Math.abs(x.mb - 14.167) < 0.02, "Айырма сол күйі, ал p бірнеше есе кішірейді. p кіші болса, әсер үлкен екен деп ойлама: ол үшін d керек."],
      ["Мысалдағы желдетілген топтың бір ғана санын үлкейт: айырма өссін, бірақ p мәні 0,05 не одан көп болсын.", (x) => x.p >= 0.05 && oneUp(x.a, x.b), "Бір өте үлкен мән ортаны да, шашырауды да көтереді: айырма өскенімен, сенім азаяды. Сондықтан әр мәнді көзбен қарап шық."],
    ]);
    let keep = null, cur = null;
    const dots = fluid(root.querySelector("[data-c]"), (W) => { root.querySelector("[data-c]").innerHTML = cur ? dotsSvg(cur.R, cur.a, cur.b, cur.la, cur.lb, h.esc, W) : ""; });
    const draw = () => {
      const v = h.readForm(root), a = parseNums(v.a), b = parseNums(v.b), la = String(v.la || "").trim() || "1-топ", lb = String(v.lb || "").trim() || "2-топ", R = welch(a, b);
      say(root, "[data-w]", [badNums(v.a), badNums(v.b)].filter(Boolean).join(" "));
      cur = R ? { R, a, b, la, lb } : null;
      dots();
      if (!R) {
        root.querySelector("[data-s]").textContent = a.length < 2 || b.length < 2 ? "Әр топқа кемінде екі сан енгіз." : "Топтардың ішінде шашырау жоқ, сондықтан t есептелмейді: ең болмаса бір топта әр түрлі сан болсын.";
        say(root, "[data-i]", "");
        ["[data-t]", "[data-p]", "[data-r]"].forEach((q) => { root.querySelector(q).innerHTML = ""; });
        h.put("ttest", keep(Object.assign({}, v, { p: null }))); tried(null); return;
      }
      root.querySelector("[data-s]").innerHTML = `t = <b>${f2(R.t)}</b>, ${fp(R.p).replace(/([\d,]+)$/, "<b>$1</b>")}`;
      root.querySelector("[data-t]").innerHTML = `<table class="mk-tab"><thead><tr><th scope="col">Топ</th><th scope="col">n</th><th scope="col">Орта</th><th scope="col">SD</th></tr></thead><tbody>
        <tr><th scope="row">${h.esc(short(la, 40))}</th><td>${R.na}</td><td>${f2(R.ma)}</td><td>${f2(R.sda)}</td></tr><tr><th scope="row">${h.esc(short(lb, 40))}</th><td>${R.nb}</td><td>${f2(R.mb)}</td><td>${f2(R.sdb)}</td></tr></tbody></table>`;
      const ad = Math.abs(R.d), size = ad < 0.2 ? "өте кіші" : ad < 0.5 ? "кіші" : ad < 0.8 ? "орташа" : "үлкен", up = R.diff > 0 ? la : lb;
      root.querySelector("[data-p]").innerHTML = `Айырма: <b>${f2(R.diff)}</b> (95% сенім аралығы ${f2(R.lo)} … ${f2(R.hi)}), df\u00a0=\u00a0${f2(R.df)}, Коэннің d\u00a0=\u00a0<b>${f2(R.d)}</b> (${size} әсер)`;
      say(root, "[data-i]", (Math.abs(R.diff) < 1e-9 ? "Орталар тең. " : `Ортасы жоғары топ: ${short(up, 40)}. `) + (R.p < 0.05
        ? "Айырма статистикалық мәнді (p < 0,05): егер шын мәнінде айырма жоқ болса, мұндай айырма сирек шығар еді. Есепте «дерек гипотезаны қолдайды» деп жаз."
        : "Айырма статистикалық мәнді емес: бұл әсердің жоқтығын дәлелдемейді. Мүмкін, іріктеме тым кіші."));
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Әр топта кемінде 10 мән", R.na >= 10 && R.nb >= 10, "Шағын іріктеме: нәтижені сақ түсіндір, шектеу ретінде жаз."],
        ["Топтардың көлемі жақын", Math.max(R.na, R.nb) <= 1.5 * Math.min(R.na, R.nb), "Топтар тым әр түрлі: кездейсоқ бөлуді тексер."],
      ]);
      h.put("ttest", keep(Object.assign({}, v, { t: +R.t.toFixed(2), df: +R.df.toFixed(2), p: +R.p.toFixed(4), d: +R.d.toFixed(2), ma: +R.ma.toFixed(2), mb: +R.mb.toFixed(2), na: R.na, nb: R.nb })));
      tried(Object.assign({ a, b }, R));
    };
    keep = example(root, h, "ttest", st, () => draw());
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 10. График
  const ROWS = 24;
  function parseRow(l) {   // «Желдетілген, 16,7», «Жабық: 14.2», «Жабық 14,2» -> [атау, мән]
    const t = l.replace(/−/g, "-").replace(/(^|[^\d.,])(\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?!\d)/g, (_, a, n) => a + n.replace(/\D/g, "")), m = t.match(/^([^,;:\t]*[^,;:\s])\s+([-+]?\d+,\d+)$/) || t.match(/^(.*?)(?:[,;\t]|:(?=\s))\s*([-+]?\d+(?:[.,]\d+)?)\s*$/);
    const x = m ? +m[2].replace(",", ".") : NaN;
    return m && Math.abs(x) <= 1e12 ? [m[1].trim(), x] : null;
  }
  const parseRows = (s) => lines(s).map(parseRow).filter(Boolean).slice(0, ROWS);
  const big = (x) => { const a = Math.abs(x), u = [[1e12, "трлн"], [1e9, "млрд"], [1e6, "млн"]].find(([v]) => a >= v); return u ? `${f2(x / u[0])}\u00a0${u[1]}` : f2(x); };   // графиктегі ұзын сан: «2,5 млн»
  function chartSvg(rows, o, esc, W = 480) {
    const H = 290, R = 10, TP = 20, B = o.src ? 58 : 40, vals = rows.map((r) => r[1]);
    const mx = Math.max(...vals), mn = Math.min(...vals), zero = !!o.y0;
    let lo, hi, step;
    if (zero) { step = niceStep((Math.max(mx, 0) - Math.min(mn, 0)) / 5 || 1); lo = Math.floor(Math.min(mn, 0) / step) * step; hi = Math.ceil(Math.max(mx, 0) / step) * step || (mn < 0 ? 0 : step); }
    else { step = niceStep((mx - mn) / 5 || Math.abs(mx) / 5 || 1); lo = Math.floor(mn / step) * step; hi = Math.ceil(mx / step) * step; if (hi === lo) hi = lo + step; }
    if (hi === lo) hi = lo + step;
    if (o.type !== "line" && mn < 0 && (H - TP - B) * (mn - lo) / (hi - lo) < 18) lo -= step;   // теріс бағананың саны астындағы атауға соқпайды
    const N = Math.min(20, Math.round((hi - lo) / step)), ticks = Array.from({ length: N + 1 }, (_, i) => lo + i * step), L = Math.min(W * 0.34, Math.max(...ticks.map((t) => wOf(big(t)))) + (o.yl ? 26 : 10));
    const y = (v) => TP + (H - TP - B) * (1 - (v - lo) / (hi - lo)), pw = (W - L - R) / rows.length, mid = (i) => px(L + pw * (i + 0.5));
    let g = ticks.map((t) => `<line ${GRID} x1="${px(L)}" y1="${px(y(t))}" x2="${W - R}" y2="${px(y(t))}"/><text ${DIM} x="${px(L - 6)}" y="${px(y(t) + 4)}" text-anchor="end">${big(t)}</text>`).join("");
    const base = y(clamp(0, lo, hi));
    if (o.type === "line") {
      const pts = rows.map((r, i) => [mid(i), px(y(r[1]))]);
      g += `<polyline fill="none" stroke="var(--mk-ink)" stroke-width="2.5" points="${pts.map((p) => p.join(",")).join(" ")}"/>` + pts.map((p) => `<circle ${BAR} cx="${p[0]}" cy="${p[1]}" r="4"/>`).join("");
    } else rows.forEach((r, i) => { const yy = y(r[1]); g += `<rect ${BAR} opacity=".8" x="${px(L + pw * (i + 0.18))}" y="${px(Math.min(yy, base))}" width="${px(pw * 0.64)}" height="${px(Math.abs(base - yy))}"/>`; });
    const chars = Math.max(2, Math.floor((pw - 6) / 7.4)), wide = Math.max(...vals.map((v) => wOf(big(v)))) <= pw + 4;
    rows.forEach((r, i) => {
      if (wide) g += `<text ${INK} x="${mid(i)}" y="${px(y(r[1]) + (r[1] < 0 && o.type !== "line" ? 14 : -7))}" text-anchor="middle">${big(r[1])}</text>`;
      g += `<text ${DIM} x="${mid(i)}" y="${H - B + 17}" text-anchor="middle">${esc(chars < 6 ? r[0].slice(0, chars) : short(r[0], chars))}</text>`;
    });
    g += `<line ${AXIS} x1="${px(L)}" y1="${TP}" x2="${px(L)}" y2="${H - B}"/><line ${AXIS} x1="${px(L)}" y1="${px(o.type === "line" ? H - B : base)}" x2="${W - R}" y2="${px(o.type === "line" ? H - B : base)}"/>`;
    if (o.yl) g += `<text ${DIM} transform="translate(13 ${((H - B + TP) / 2).toFixed(0)}) rotate(-90)" text-anchor="middle">${esc(short(o.yl, 30))}</text>`;
    if (o.src) g += `<text ${DIM} x="4" y="${H - 8}">${esc(short(`Дереккөз: ${o.src}`, Math.floor((W - 8) / 6.6)))}</text>`;
    const label = `${o.t || "График"}. ${rows.map((r) => `${r[0]}: ${f2(r[1])}`).join("; ")}`;
    return { svg: `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(label)}">${g}</svg>`, lo, hi };
  }
  T.chart = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("d", "Дерек: «атау, мән» әр жолға біреу", EX.chart.d, "area")}
      ${h.field("t", "Графиктің атауы", EX.chart.t)}${h.field("yl", "Мән осі және өлшем бірлігі", EX.chart.yl)}${h.field("src", "Дереккөз", EX.chart.src)}
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Түрі</span><select name="type"><option value="bar">Бағаналы</option><option value="line">Сызықтық</option></select></label></div>
      <label class="mk-chk"><input type="checkbox" name="y0" checked> Ось нөлден басталады</label></div>
      <div class="mk-out" aria-live="polite"><h3 class="mk-tone-h" data-h></h3><div class="mk-ch" data-c></div><p class="mk-note" data-n></p><p class="mk-note" data-w></p><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    const st = obj(h.get("chart", null));
    h.fillForm(root, st || EX.chart);
    const tried = trials(root, h, "chart", [
      ["Бір бағананы екіншісінен 10 есе биік етіп көрсет, бірақ олардың мәні екі есеге де айырылмасын.", (x) => x.type === "bar" && x.real > 0 && x.real < 2 && x.vis >= 10, "Дерек өзгерген жоқ, сурет өзгерді. Бөтен графикті көргенде алдымен осьтің неден басталғанына қара."],
      ["Осі нөлден басталмайтын, бірақ бес ереженің бәрінен өтетін адал график құр.", (x) => x.n === 5 && (x.c.lo > 0 || x.c.hi < 0), "Сызықтық графикте көз биіктікті емес, сызықтың көлбеуін оқиды. Бірақ оқырман адаспасын: осьтің басын бәрібір көрсет."],
      ["Ішінде теріс мәні бар бағаналы графикті бес ережеден өткіз.", (x) => x.n === 5 && x.type === "bar" && x.rows.some((r) => r[1] < 0), "Нөл әрқашан осьтің түбінде тұрмайды: теріс бағана содан төмен өседі. Температура мен залал осылай көрсетіледі."],
    ]);
    let keep = null, cur = null;
    const paint = fluid(root.querySelector("[data-c]"), (W) => { root.querySelector("[data-c]").innerHTML = cur ? chartSvg(cur.rows, cur.o, h.esc, W).svg : '<p class="mk-note">Деректі «атау, мән» түрінде жаз.</p>'; });
    const draw = () => {
      const v = h.readForm(root), L = lines(v.d), rows = parseRows(v.d), t = String(v.t || "").trim(), yl = String(v.yl || "").trim(), src = String(v.src || "").trim(), type = v.type === "line" ? "line" : "bar";
      const bad = L.filter((l) => !parseRow(l)), over = L.length - bad.length - rows.length, o = { type, y0: !!v.y0, t, yl, src };
      root.querySelector("[data-h]").textContent = t; root.querySelector("[data-h]").hidden = !t;
      cur = rows.length ? { rows, o } : null;
      paint();
      const c = cur ? chartSvg(rows, o, h.esc) : null, vals = rows.map((r) => r[1]), mn = Math.min(...vals), mx = Math.max(...vals), pos = rows.length > 1 && mn > 0;
      const real = pos ? mx / mn : 0, vis = pos && type === "bar" ? (mx - Math.max(0, c.lo)) / Math.max(mn - Math.max(0, c.lo), 1e-9) : 0, flat = type === "bar" && c && c.lo > 0;
      say(root, "[data-n]", !c ? "" : flat && pos ? (mx === mn ? `Ось ${f2(c.lo)} санынан басталып тұр: бағананың биіктігі мәнге сай емес.` : `Ең биік бағана ең аласасынан ${vis > 100 ? "жүз еседен де" : `${h.dec(vis)} есе`} биік, ал мәні ${f2(real)} есе ғана үлкен: ось ${f2(c.lo)} санынан басталып тұр.`)
        : type === "line" ? (rows.length > 1 ? `Соңғы нүкте мен алғашқы нүктенің айырмасы: ${f2(vals[vals.length - 1] - vals[0])}.` : "") : pos && mx > mn ? `Бағаналардың биіктігі мәндеріне сай: ең үлкен мән ең кішісінен ${f2(real)} есе үлкен.`
          : type === "bar" && c.hi < 0 ? `Ось нөлге жетпей, ${f2(c.hi)} санында аяқталады: бағананың биіктігі мәнге сай емес.` : mn < 0 ? `Теріс мән нөл сызығынан төмен түседі. Ең үлкен мән мен ең кішісінің айырмасы: ${f2(mx - mn)}.` : "");
      say(root, "[data-w]", [bad.length ? `Оқылмаған жол: ${bad.slice(0, 3).map((x) => `«${short(x, 24)}»`).join(", ")}${bad.length > 3 ? ` және тағы ${bad.length - 3}` : ""}. Үлгісі: «Жабық, 14,2».` : "", over > 0 ? `Графикке ${ROWS} жол сыяды, қалғаны көрсетілмеді.` : ""].filter(Boolean).join(" "));
      const res = [
        ["Атауы бар", !!t, "Оқырман графикті мәтінсіз түсінуі керек."],
        ["Ось пен өлшем бірлігі бар", !!yl, "Мысалы: «Дұрыс жауап, дана», «Температура, °C»."],
        ["Дереккөз көрсетілген", !!src, "Дерек кімдікі, қашан жиналды?"],
        ["Бағаналы графиктің осі нөлден басталады", !!c && (type === "line" || (c.lo <= 0 && c.hi >= 0)), "Нөлден басталмаса, кішкентай айырма үлкен болып көрінеді."],
        ["Түрі дерекке сай", type === "bar" ? rows.length >= 2 && rows.length <= 12 : rows.length >= 3, type === "bar" ? "Бағаналы графикке 2-12 санат керек." : "Сызықтық график уақыт бойынша өзгерісті көрсетеді: кемінде 3 нүкте керек."],
      ];
      const n = res.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${res.length}</b> ереже орындалды.`;
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("chart", keep(Object.assign({}, v, { score: n })));
      tried({ type, rows, real, vis, n, c });
    };
    keep = example(root, h, "chart", st, () => draw(), { y0: true });
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 11. APA 7 сілтеме
  function apaName(line) {
    const [fam, given, ...rest] = line.split(",").map((x) => x.trim());
    if (!given) return { fam, full: fam, org: true };   // ұйым
    // «Айгүл Бекқызы», «А. Б.», «А.Б.», «Min-Jun», «M.-J.» -> инициалдар
    const ini = given.replace(/\.\s*-/g, "-").split(/[\s.]+/).filter(Boolean).map((g) => g.split("-").filter(Boolean).map((p) => p.charAt(0).toUpperCase() + ".").join("-")).filter(Boolean).join(" ");
    return { fam, full: [fam, ini, ...rest.filter(Boolean)].join(", ") };
  }
  const dot = (t) => (/[.?!]$/.test(t) ? t : t + ".");
  const nth = (t) => { if (!/^\d{1,3}$/.test(t)) return t; const n = +t, e = n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"; return `${n}${e} ed.`; };
  function apa(v) {
    const A = lines(v.au).slice(0, 500).map(apaName).filter((a) => a.fam), yr = String(v.yr || "").trim() || "n.d.";
    let au = "";
    if (!A.length) au = "";
    else if (A.length === 1) au = A[0].full;
    else if (A.length === 2) au = `${A[0].full}, & ${A[1].full}`;
    else if (A.length <= 20) au = A.slice(0, -1).map((a) => a.full).join(", ") + `, & ${A[A.length - 1].full}`;
    else au = A.slice(0, 19).map((a) => a.full).join(", ") + `, . . . ${A[A.length - 1].full}`;
    const head = au ? `${dot(au)} (${yr}).` : "";
    const ti = String(v.ti || "").trim().replace(/\.$/, ""), doi = String(v.doi || "").trim().replace(/^doi:\s*/i, ""), link = /^10\.\d{4,}\//.test(doi) ? "https://doi.org/" + doi : doi;
    const pg = String(v.pg || "").trim().replace(/\s*[-–—]\s*/g, "–"), same = (t) => A.length === 1 && A[0].org && t.toLowerCase() === A[0].fam.toLowerCase();   // автор мен баспа (сайт) бір ұйым болса, қайталанбайды
    const wrap = (i) => (ti ? (i ? `<i>${ti}</i>` : ti) : "");
    const it = (i) => {   // i: true - курсивпен (HTML), false - жай мәтін
      const E = (t) => (i ? `<i>${t}</i>` : t);
      if (v.ty === "book") {
        const ed = nth(String(v.ed || "").trim()), pub = String(v.pub || "").trim();
        return `${ed ? `${wrap(i)} (${ed}).` : ti ? wrap(i) + (/[?!]$/.test(ti) ? "" : ".") : ""}${pub && !same(pub) ? ` ${dot(pub)}` : ""}`;
      }
      if (v.ty === "web") {
        const site = String(v.site || "").trim();
        return `${ti ? wrap(i) + (/[?!]$/.test(ti) ? "" : ".") : ""}${site && !same(site) ? ` ${dot(site)}` : ""}`;
      }
      const jn = String(v.jn || "").trim(), vol = String(v.vol || "").trim(), iss = String(v.iss || "").trim();
      const tail = `${vol ? `, ${E(vol)}` : ""}${iss ? `(${iss})` : ""}${pg ? `, ${pg}` : ""}.`;
      return `${ti ? dot(ti) : ""}${jn ? ` ${E(jn)}${tail}` : ""}`;
    };
    const full = (i) => [head, it(i).trim(), link].filter(Boolean).join(" ");
    const y4 = (yr.match(/^\d{4}[a-z]?/) || [yr])[0];
    const intext = A.length ? `(${A.length === 1 ? A[0].fam : A.length === 2 ? `${A[0].fam} & ${A[1].fam}` : `${A[0].fam} et al.`}, ${y4})` : "";
    return { A, yr, ti, link, html: full(true), text: full(false), intext, sort: `${au} ${y4}`.trim().toLowerCase() };
  }
  T.cite = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Дереккөздің түрі</span><select name="ty"><option value="journal">Журнал мақаласы</option><option value="book">Кітап</option><option value="web">Веб-бет</option></select></label>
      ${h.field("au", "Авторлар: «Тегі, Аты» әр жолға біреу (ұйым болса, жай атауы)", "Смағұлова, Айгүл Бекқызы\nLee, Min-Jun", "area")}
      <div class="mk-row">${h.field("yr", "Жылы (жоқ болса n.d.)", "2021")}${h.field("doi", "DOI не URL", "10.1000/xyz123")}</div>${h.field("ti", "Атауы", "Мақаланың, кітаптың не беттің атауы")}
      <div data-for="journal"><div class="mk-row">${h.field("jn", "Журнал", "Журналдың толық атауы")}${h.field("vol", "Том", "12")}${h.field("iss", "Нөмір", "4")}${h.field("pg", "Беттер", "201-210")}</div></div>
      <div data-for="book"><div class="mk-row">${h.field("ed", "Басылым (міндетті емес)", "2nd ed.")}${h.field("pub", "Баспа (автордың өзі болса, бос қалдыр)", "Мектеп")}</div></div>
      <div data-for="web">${h.field("site", "Сайттың атауы", "Қазақстан Республикасының Ұлттық статистика бюросы")}</div>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-add>Тізімге қосу</button></p><p class="mk-note" data-m></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-pitch mk-ref" data-o></p><p class="mk-score" data-in></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul>
      <h3 class="mk-tone-h">Әдебиеттер тізімі (әліпби ретімен)</h3><ul class="mk-refs mk-wl" data-l></ul><div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    const st = obj(h.get("cite", null)) || {}, NOW = new Date().getFullYear();
    let L = Array.isArray(st.list) ? st.list.filter((x) => obj(x) && typeof x.html === "string" && typeof x.text === "string").slice(0, 30) : [], cur = null, keep = null;
    h.fillForm(root, obj(st.draft));
    const italic = (t) => h.esc(t).replace(/&lt;(\/?)i&gt;/g, "<$1i>");
    const tried = trials(root, h, "cite", [
      ["DOI өрісіне «10.» деп басталатын нөмірді ғана жазып, оны ашылатын сілтемеге айналдыр.", (x) => /^10\./.test(x.v.doi.trim()) && /^https:\/\/doi\.org\/10\./.test(x.cur.link), "DOI - мақаланың тұрақты мекенжайы: журналдың сайты ауысса да, ол сол мақалаға апарады."],
      ["Шыққан жылы көрсетілмеген веб-бетті бәрі ✓ болатындай етіп рәсімде.", (x) => x.v.ty === "web" && x.ok && /^n\.d\.$/.test(x.cur.yr), "n.d. (no date) - «күні көрсетілмеген». Жылын ойдан қойғаннан гөрі, белгісіз екенін ашық жазған адал."],
      ["Тізімге үш түрлі дереккөз жина: мақала, кітап және веб-бет.", (x) => new Set(x.L.map((y) => y.ty).filter(Boolean)).size === 3, "Әр түрін табатын белгі бөлек: мақалада - журнал мен том, кітапта - баспа, веб-бетте - толық сілтеме."],
    ]);
    const draw = () => {
      const v = h.readForm(root), ty = v.ty || "journal", y = String(v.yr || "").trim(), doi = String(v.doi || "").trim(), pub = String(v.pub || "").trim();
      root.querySelectorAll("[data-for]").forEach((d) => { d.hidden = d.dataset.for !== ty; });
      cur = apa(v);
      const some = cur.A.length || cur.ti, org = cur.A.length === 1 && cur.A[0].org;
      root.querySelector("[data-o]").innerHTML = some ? italic(cur.html) : "Өрістерді толтыр не мысалды аш: сілтеме осында құрастырылады.";
      root.querySelector("[data-in]").innerHTML = cur.intext ? `Мәтін ішінде: <b>${h.esc(cur.intext)}</b>` : "";
      const solo = cur.A.filter((a) => a.org && /\s/.test(a.fam)).map((a) => short(a.fam, 40));
      say(root, "[data-n]", [ty === "web" || (ty === "book" && (!pub || org && pub.toLowerCase() === cur.A[0].fam.toLowerCase())) || !solo.length ? "" : `Үтірі жоқ жол ұйым деп оқылды: ${solo.join("; ")}. Адам болса, «Тегі, Аты» түрінде жаз.`,
        ty === "book" && org && !pub ? "Баспасы жазылмады: автор мен баспа бір ұйым болса ғана дұрыс." : ""].filter(Boolean).join(" "));
      const res = [
        ["Автор бар", cur.A.length > 0, "Автор жоқ болса, ұйымның атын жаз."],
        ["Жылы көрсетілген", /^n\.d\.$/.test(y) || (/^\d{4}[a-z]?(?:, .+)?$/.test(y) && +y.slice(0, 4) >= 1000 && +y.slice(0, 4) <= NOW + 1), +y.slice(0, 4) > NOW + 1 ? "Бұл жыл әлі келген жоқ: тексеріп жаз." : "Жылын төрт таңбамен жаз (жоқ болса n.d.)."],
        ["Атауы бар", !!cur.ti, "Мақаланың, кітаптың не беттің атауын жаз."],
        ty === "book" ? ["Баспасы бар не автордың өзі", !!pub || org, "Кітаптың баспасын жаз."] : ty === "web" ? ["URL бар", /^https?:\/\/[^\s/]+\.\S+$/.test(doi), "Веб-беттің толық сілтемесін жаз: https://..."]
          : ["Журнал мен том бар", !!String(v.jn || "").trim() && !!String(v.vol || "").trim(), "Журналдың атауы мен томын жаз."],
        ...(ty !== "web" && doi ? [["DOI не URL дұрыс жазылған", /^https?:\/\/[^\s/]+\.\S+$/.test(cur.link), "DOI «10.» деп, сілтеме https:// деп басталады, ішінде бос орын болмайды."]] : []),
      ];
      root.querySelector("[data-r]").innerHTML = some || y || doi ? checks(h, res) : "";
      cur.ok = res.every((x) => x[1]);
      L.sort((a, b) => String(a.sort || a.text).localeCompare(String(b.sort || b.text), "kk") || String(a.text).localeCompare(String(b.text), "kk"));
      root.querySelector("[data-l]").innerHTML = L.length ? L.map((x, i) => `<li><span>${italic(x.html)}</span><button type="button" class="mk-x" data-del="${i}" aria-label="${i + 1}-дереккөз: алып тастау">×</button></li>`).join("") : "<li><span>Әзірге бос.</span></li>";
      root.querySelector("[data-copy]").disabled = !L.length;
      h.put("cite", keep({ list: L, draft: v }));
      tried({ v, cur, ok: cur.ok, L });
    };
    keep = example(root, h, "cite", st, () => { say(root, "[data-m]", ""); draw(); });
    root.addEventListener("input", () => { say(root, "[data-m]", ""); draw(); });
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { L.splice(+d.dataset.del, 1); say(root, "[data-m]", ""); draw(); return; }
      if (!e.target.closest("[data-add]")) return;
      if (!cur || !cur.ok) { say(root, "[data-m]", "Алдымен барлық тексерісті ✓ ет."); return; }
      if (L.some((x) => x.text === cur.text)) { say(root, "[data-m]", "Бұл дереккөз тізімде бар."); return; }
      if (L.length >= 30) { say(root, "[data-m]", "Тізімде 30 дереккөз: біреуін алып таста."); return; }
      L.push({ html: cur.html, text: cur.text, intext: cur.intext, sort: cur.sort, ty: h.readForm(root).ty }); draw(); say(root, "[data-m]", `Қосылды: тізімде ${L.length} дереккөз.`);
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => L.map((x) => x.text).join("\n"));
    say(root, "[data-m]", "");
    draw();
  };

  // ================================================================ 12. Аннотация
  // Әдістегі қатысушы саны: «24 оқушы», «24 оныншы сынып оқушысы», «n = 24», «қатысушылар саны - 24». «10-сынып» деген сан оған жатпайды
  const PEOPLE = /(?:^|[^\p{L}])n\s*=\s*\d|(?:^|[^\p{L}\d-])\d+\s+(?!минут|секунд|сағат|күн|апта|ай(?!\p{L})|айлық|жыл|рет|сұрақ|тест|балл|кабинет|сынып|пайыз|метр)(?:[\p{L}\d-]+\s+){0,3}(?:оқушы|адам|қатысушы|респондент|мұғалім|бала|студент|ата-ана|participant|student|pupil|people|children|teacher)|(?:оқушы|адам|қатысушы|респондент)\p{L}*\s+саны\s*[-:=]?\s*\d/iu;
  // «p = 0,016», «p-мән 0,016» (кирилше «р» да), «d = 1,14», «Коэннің d-сы - 1,14»
  const PVAL = /(?:^|[^\p{L}])[pр](?:[\s-]*мән\p{L}*)?\s*[-=<>≈:]?\s*\d/iu, DVAL = /(?:^|[^\p{L}])d(?:-с\p{L}+)?\s*[-=≈:]?\s*[-−]?\d/iu;
  // «10-сынып», «2-топ», «CO2» нәтиже саны емес
  const resNum = (t) => /\d/.test(t.replace(/\d+\s*-?\s*(?:сынып|топ|сабақ|мектеп|кабинет)\p{L}*/giu, "").replace(/\p{L}+\d+/gu, ""));
  T.abstract = (root, h) => {
    const OV = [...(h.DATA.over || []), "дәлелдейді", "дәлелдейміз"];
    const S = [["intro", "Кіріспе: мәселе мен мақсат", "Не байқадың және нені тексергің келді?"], ["meth", "Әдіс: кім, не, қалай", "Қанша адам қатысты, топтар қалай бөлінді, не өлшенді?"], ["res", "Нәтиже: сандар", "Орталар, p-мән, әсердің көлемі"], ["disc", "Талқылау: не білдіреді, шектеулер", "Дерек болжамды қолдай ма? Шектеуі қандай?"]];
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-note mk-proj" data-pj></div>${S.map(([k, l, ph]) => h.field(k, l, ph, "area")).join("")}
      ${h.field("kw", "Кілт сөздер (үтірмен, 3-6)", "желдету, зейін, мектеп, эксперимент")}<div class="mk-row">
      <label class="mk-f mk-f-s"><span>Сөз шегі</span><select name="lim"><option>150</option><option>200</option><option selected>250</option><option>300</option></select></label></div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul><div class="mk-abs" data-o></div>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button><button type="button" class="btn secondary" data-print>Басып шығару</button></div></div></div>`;
    const st = obj(h.get("abstract", null));
    h.fillForm(root, st);
    // Алдыңғы сабақтардың нәтижесі: аннотацияға керек сандар. Әсемнің мысалы оқушының өз нәтижесі болып көрсетілмейді
    const P = [], own = (id) => { const v = obj(h.get(id, null)) || {}; return isEx(id, v) || blankOf(id, v) ? {} : v; }, fin = (...x) => x.every((y) => typeof y === "number" && isFinite(y));
    const rq = own("rq"), hy = own("hypo"), sa = own("sample"), stt = own("stats"), tt = own("ttest"), ci = obj(h.get("cite", null)) || {};
    if (rq.q) P.push(`Зерттеу сұрағы: ${rq.q}`);
    if (hy.h1) P.push(`Гипотеза: ${hy.h1}`);
    if (fin(sa.n) && sa.n > 0) P.push(`Іріктеме көлемі: n = ${h.fmt(sa.n)}`);
    if (fin(stt.n, stt.mean, stt.sd) && stt.n > 0) P.push(`Статистика: n = ${stt.n}, орта = ${f2(stt.mean)}, SD = ${f2(stt.sd)}`);
    if (fin(tt.p, tt.t, tt.d, tt.ma, tt.mb, tt.na, tt.nb)) P.push(`t-тест: n = ${tt.na} және n = ${tt.nb}, орталар ${f2(tt.ma)} және ${f2(tt.mb)}, t = ${f2(tt.t)}, ${fp(tt.p)}, d = ${f2(tt.d)}`);
    if (Array.isArray(ci.list) && ci.list.length) P.push(`Дереккөздер: ${ci.list.length}`);
    root.querySelector("[data-pj]").innerHTML = P.length ? `<b>Жобаңнан (алдыңғы сабақтар):</b><ul>${P.map((x) => `<li>${h.esc(x)}</li>`).join("")}</ul>` : "Алдыңғы сабақтардың құралдарын өз дерегіңмен толтырсаң, аннотацияға керек сандар осында шығады.";
    const tried = trials(root, h, "abstract", [
      ["Мысалды не өз мәтініңді 60 сөзге дейін қысқарт, бірақ алты тексеріс те ✓ қалсын.", (x) => x.ok && x.n <= 60, "Қысқартқанда жалпы сөз кетеді, ал сан, қатысушы мен шектеу қалады: аннотацияның өзегі - осылар."],
      ["Нәтижеге p-мәннен бөлек, әсердің көлемін де қос.", (x) => PVAL.test(x.v.res) && DVAL.test(x.v.res), "p айырманың кездейсоқтыққа қаншалықты ұқсайтынын, ал d оның қаншалықты үлкен екенін айтады. Оқырманға екеуі де керек."],
      ["Бес тексерістен өтетін, бірақ бір сөзі бүкіл жұмысқа күмән келтіретін аннотация жаз.", (x) => !x.res[4][1] && x.res.every((r, i) => i === 4 || r[1]), "Бәрі дұрыс болса да, асыра айтылған бір сөз сенімді түсіреді. Соңғы сөйлемді өз сандарыңмен қайта салыстыр."],
    ]);
    const OVER = OV.map((w) => (/^[a-z ]+$/.test(w) ? new RegExp(`(?:^|[^a-z])${w}(?![a-z])`) : null));   // «improved» ішіндегі «proved» асыра айту емес
    let text = "", keep = null;
    const draw = () => {
      const v = h.readForm(root), lim = clamp(Math.round(num(v.lim, 250)), 100, 400), kw = list(v.kw);
      const parts = S.map(([k, l]) => [l.split(":")[0], String(v[k] || "").trim()]);
      const all = parts.map((p) => p[1]).join(" "), n = h.words(all), low = all.toLowerCase();
      const over = OV.filter((w, i) => (OVER[i] ? OVER[i].test(low) : low.includes(w))).filter((w, _, a) => !a.some((z) => z !== w && z.startsWith(w)));   // «дәлелдеді», «дәлелдедік» - бір сөз
      text = parts.filter((p) => p[1]).map(([l, t]) => `${l}. ${t}`).join("\n") + (kw.length ? `\nКілт сөздер: ${kw.join(", ")}` : "");
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${lim}</b> сөз`;
      root.querySelector("[data-o]").innerHTML = parts.filter((p) => p[1]).map(([l, t]) => `<p><b>${h.esc(l)}.</b> ${h.esc(t)}</p>`).join("") + (kw.length ? `<p><b>Кілт сөздер:</b> ${h.esc(kw.join(", "))}</p>` : "");
      const res = [
        ["Төрт бөлім де толтырылған (IMRaD)", parts.every((p) => p[1]), "Кіріспе, әдіс, нәтиже, талқылау: әрқайсысынан бір-екі сөйлем."],
        [`Сөз саны шектен аспайды (${lim})`, n > 0 && n <= lim, n ? `Артық сөз: ${n - lim}. Кіріспеден бастап қысқарт.` : "Әзірге мәтін жоқ."],
        ["Әдісте қатысушы саны бар", PEOPLE.test(parts[1][1]), "Қанша адам қатысты және қалай бөлінді? Мысалы: «24 оқушы» не «n = 24»."],
        ["Нәтижеде сан бар", resNum(parts[2][1]), "«Жақсарды» емес, орталар мен p-мәнді жаз."],
        ["Қорытынды деректен аспайды", !over.length, `«${over.join("», «")}» орнына «дерек ... болжамды қолдайды» деп жаз.`],
        ["3-6 кілт сөз", kw.length >= 3 && kw.length <= 6, "Кілт сөздер іздеуде мақалаңды табуға көмектеседі."],
      ], ok = res.every((x) => x[1]), big = n ? parts.map((p) => [p[0], h.words(p[1])]).sort((a, b) => b[1] - a[1])[0] : null;
      say(root, "[data-n]", !n ? "Мысалды ашып көр не бірінші бөлімнен баста." : ok ? `Аннотация дайын. Ең ұзын бөлімі: ${big[0]} (${Math.round(100 * big[1] / n)}%).` : `Түзететін жері: ${res.filter((x) => !x[1]).length}. Ең ұзын бөлімі: ${big[0]} (${Math.round(100 * big[1] / n)}%).`);
      root.querySelector("[data-r]").innerHTML = n || kw.length ? checks(h, res) : "";
      root.querySelectorAll("[data-copy], [data-print]").forEach((b) => { b.disabled = !text; });
      h.put("abstract", keep(Object.assign({}, v, { words: n, ok })));
      tried({ v, n, ok, res });
    };
    keep = example(root, h, "abstract", st, () => draw());
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => text);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
    draw();
  };

  // ================================================================ «Зерттеу паспорты» (Әсемнің мысалы өз жұмысың болып есептелмейді)
  const mine = (id, f) => (s) => !!f(obj(s[id]) || {}) && !isEx(id, s[id]) && !blankOf(id, s[id]);
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    rq: mine("rq", (x) => (x.score || 0) >= 4),
    hypo: mine("hypo", (x) => x.ok),
    sample: mine("sample", (x) => (x.n || 0) > 0),
    stats: mine("stats", (x) => (x.n || 0) >= 5),
    cite: (s) => { const x = (obj(s.cite) || {}).list; return Array.isArray(x) && x.length >= 3; },
    abstract: mine("abstract", (x) => x.ok),
  });
  window.AO17Research = { describe, welch, pT, tCrit, sampleSize, shuffle, apa, surveyFlags, parseNums, parseRows, fp, show, MEASURE, PEOPLE, PVAL, DVAL, resNum, scaleFor };   // тесттер үшін
})();
