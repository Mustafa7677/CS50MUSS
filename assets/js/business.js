/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Бизнес мектебінің 12 құралы (tools/academy/business.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеледі,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Іске қосуға дайын пакетті» белгілейді.
   h - қозғалтқыштың көмекшілері: get/put (localStorage «ao17:business»), esc, field, readForm, fillForm, copyBtn, printOnly, words, tries, today, DATA.
   Барлық есеп браузерде, ешқандай дерек ешқайда жіберілмейді. */
(function () {
  "use strict";
  // Сан жазу: 1234.56 -> «1 234,6», теріс сан «−» белгісімен, «-0» болмайды
  const dec = (x, d) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d }).format(x).replace(/^-(?=0(?:,0+)?$)/, "").replace(/^-/, "−");
  const fmt = (x) => dec(x, 0), pct = (x) => `${dec(x * 100)}%`, show = (x) => String(x == null ? "" : x).replace(".", ",");
  // Сан оқу: «15 000 ₸», «2,2», «2.2», ақшада «15.000» да он бес мың. Сан болмаса - NaN
  const parse = (v, money) => {
    let t = String(v == null ? "" : v).replace(/[\s₸$%]/g, "").replace(/[−–]/g, "-").replace(/(?:тг|теңге)\.?$/i, "");
    if (/^-?\d{1,3}(?:[.,]\d{3}){2,}$/.test(t) || (money && /^-?\d{1,3}[.,]\d{3}$/.test(t))) t = t.replace(/[.,]/g, "");
    return /^[-+]?(?:\d+[.,]?\d*|[.,]\d+)$/.test(t) ? parseFloat(t.replace(",", ".")) : NaN;
  };
  const cut = (t, n = 40) => t.length > n ? t.slice(0, n - 3).trimEnd() + "..." : t;
  const num = (v, d) => { const x = parse(v); return isFinite(x) ? x : d; };
  const T = window.AO17SkillTools = window.AO17SkillTools || {};

  /* Қозғалтқыштың көмекшілерін құралға бермес бұрын екі жерін бекітеміз:
     get - сақтаулы дерек бұзылған болса (басқа түрдегі мән), құрал құламайды, бос күйден басталады;
     tries - сынақ теріп жатқанда емес, теріп болған соң тексеріледі: «36 000»-ның алғашқы «3»-і сынақты шешіп қоймасын. */
  const plain = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const guard = (root, h) => ({ ...h,
    get: (k, d) => {
      const v = h.get(k, d);
      if (Array.isArray(d)) return Array.isArray(v) ? v.filter(plain) : d;
      return plain(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && !plain(x))) : d;
    },
    tries: (r, id, xs) => {
      const f = h.tries(r, id, xs);
      let t = 0, last = null;
      const go = () => { clearTimeout(t); const x = last; last = null; if (x) f(x); };
      root.addEventListener("change", go); addEventListener("pagehide", go);
      return (x) => { clearTimeout(t); last = x; if (x) t = setTimeout(go, 900); };
    },
  });
  // Сақтаулы кесте: жолдары - массив, ұяшықтары - мәтін не сан
  const grid = (o, k, min = 1) => { const xs = o && Array.isArray(o[k]) ? o[k].filter(Array.isArray).map((r) => r.map((x) => typeof x === "number" || typeof x === "string" ? x : "")) : []; return xs.length >= min ? xs : null; };

  /* Сан өрістерін оқу. rd(өріс, атауы, {min, max, def, eg, money, int}) шекке сыймаған не сан емес мәнді үнсіз өзгертпейді: себебін tell() шығарады. */
  const reader = (root) => {
    const bad = [];
    let hole = false;   // міндетті сан әлі терілмеген: «Сынап көр» жартылай терілген күйге бола белгіленбейді
    const rd = (inp, name, o) => {
      const { min = 0, max = o.money ? 1e9 : 1e6, def, eg = "15", money, int, opt } = o, raw = inp.value.trim(), x = parse(raw, money);
      let r = x, say = "";
      if (!raw && !opt) hole = true;
      if (!raw) { r = def === undefined ? 0 : def; if (def !== undefined) say = `бос тұр, есепке ${show(r)} алынды.`; }
      else if (isNaN(x)) { r = def === undefined ? 0 : def; say = `санды цифрмен жаз, мысалы ${eg}.`; }
      else if (x < min || x > max) { r = Math.min(max, Math.max(min, x)); say = `${dec(min, 2)} - ${dec(max, 2)} аралығында жаз, есепке ${dec(r, 2)} алынды.`; }
      else if (int && x % 1) { r = Math.round(x); say = `бүтін сан керек, есепке ${dec(r, 0)} алынды.`; }
      if (say) { inp.setAttribute("aria-invalid", "true"); bad.push(`«${cut(name, 70)}»: ${say}`); } else inp.removeAttribute("aria-invalid");
      return r;
    };
    const tell = () => { root.querySelector("[data-w]").textContent = bad.slice(0, 3).join(" ") + (bad.length > 3 ? ` Тағы ${bad.length - 3} өрісті тексер.` : ""); };
    return { rd, tell, bad, ready: () => !bad.length && !hole };
  };
  const WARN = '<p class="mk-note" data-w style="color:var(--bad)"></p>', NUM = 'type="text" inputmode="decimal" autocomplete="off"';
  const list = (xs, h) => xs.map((x) => `<li>${h.esc(x)}</li>`).join("");
  const words = (t) => (String(t || "").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
  const tidy = (t) => String(t == null ? "" : t).replace(/\s+/g, " ").trim(), bare = (t) => tidy(t).replace(/[\s.,;:!]+$/, "");
  const off = (b, no, t, full) => { b.disabled = no; b.style.opacity = no ? ".45" : ""; if (t) b.textContent = no ? full : t; };
  const up = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  // Телефон әр өрісті бас әріптен бастайды: сөйлемнің ортасына түсетін бөлік кіші әріпке ауысады («ЖК», «Telegram», қала аты өзгермейді)
  const low = (t) => /^[А-ЯЁӘҒҚҢӨҰҮҺІ][а-яёәғқңөұүһі]/.test(t) && !/^(?:Алматы|Астана|Шымкент|Қазақстан|Наурыз)/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  // Ұзын мәтін өрістің ішінде жасырынып қалмайды (браузер қолдаса)
  const grow = (root) => root.querySelectorAll("textarea").forEach((t) => { t.style.fieldSizing = "content"; t.style.minHeight = "6em"; });

  // Сабақтардың «Асхана-бот» мысалы: «Мысалды толтыру» батырмасы мен алғашқы күй осыны қояды. Дәл осы мысал пакетке есептелмейді
  const EX = {
    problem: { who: "асханаға баратын оқушылар", when: "күн сайын үлкен үзілісте", pain: "кезекте 10-15 минут тұрады", now: "көбі тамақсыз сабаққа қайтады", cost: "түскі ас пен үзілістегі 10-15 минут" },
    vp: { pains: "кезек ұзақ\nүзіліс қысқа\nтамақ таусылып қалады", gains: "тез алу\nсенімді болу\nата-анасы төлемді көреді", seg: "үзілісте кезекте тұратын оқушылар", product: "Асхана-бот",
      cat: "тамаққа алдын ала тапсырыс қабылдайтын Telegram-бот", benefit: "тамақты кезексіз алу", alt: "кезекте тұру", diff: "тамақ сен келгенде дайын тұрады" },
    canvas: { problem: "Үзілісте кезек 10-15 минут, тамақ таусылып не артылып қалады. Баламасы: кезекте тұру", segment: "Мектеп асханалары. Қолданатыны - 7-11 сынып оқушылары", uvp: "Оқушы тамақты кезексіз алады, асхана неше порция керегін алдын ала біледі",
      solution: "Алдын ала тапсырыс, «тамақ дайын» хабары, асханаға күндік тізім", channels: "Асхана басшысымен кездесу, ата-аналар чаты", revenue: "Асхана айына 15 000 ₸ жазылым төлейді, оқушыға тегін",
      costs: "Сервер, хабарламалар, байланыс, жол", metrics: "Аптасына кемінде бір тапсырыс берген оқушылар саны", advantage: "Асханалармен жақсы байланыс және жиналған тапсырыс тарихы" },
    pitch: { problem: "Мектеп асханасында оқушылар күн сайын үлкен үзілісте кезекте 10-15 минут тұрады, көбі тамақсыз сабаққа қайтады. Асхана неше адам келерін білмейді, сондықтан тамақ артылып қалады.",
      solution: "Асхана-бот арқылы оқушы тамаққа алдын ала тапсырыс береді де, үзілісте дайын тамағын бірден алып кетеді.", now: "Оқушылардың көбінде Telegram бар, сондықтан жаңа қосымша орнатудың қажеті жоқ.",
      market: "Қаламызда 90 мектеп бар деп алсақ, әрқайсысы айына 15 000 ₸ төлесе, айына 1 350 000 ₸ болады.", product: "Демо: мәзірді ашамын, тамақты таңдаймын, бес секундта асхананың тізіміне менің атым түседі.",
      model: "Асхана айына 15 000 ₸ жазылым төлейді, ал оқушыға бот тегін.", traction: "Төрт айда 3 асхана төлеп отыр, 410 оқушы тіркелді, 64%-ы аптасына кемінде бір рет тапсырыс береді. Артылатын тамақ шамамен үштен бірге азайды.",
      compete: "Баламасы - кезекте тұру не дүкеннен тәтті алу. Бізде тамақ оқушы келгенде дайын тұрады.", team: "Әлия өнімді жасайды, Дәулет асханалармен келіседі, Ержан код жазады. Үшеуіміз де осы асханада тамақтанамыз.",
      ask: "Келесі он асхананы қосу үшін 600 000 ₸ керек: қаражат серверге, жолға және қолдауға жұмсалады." },
  };
  const EXN = { price: { cost: 6000, alt: 0, value: 30000, price: 15000 }, unit: { arpu: 15000, gm: 60, churn: 4, cac: 36000 }, runway: { cash: 400000, rev: 30000, g: 15 } };
  const COSTS = [["Сервер мен хабарламалар", 15000], ["Байланыс", 10000], ["Жол мен кездесу", 20000]];
  const same = (v, ex) => !!v && Object.keys(ex).every((k) => typeof ex[k] === "number" ? num(v[k]) === ex[k] : tidy(v[k]) === tidy(ex[k]));
  const sameRun = (r) => same(r, EXN.runway) && JSON.stringify(r.costs) === JSON.stringify(COSTS);
  const start = (saved, ex) => saved && Object.keys(ex).some((k) => tidy(saved[k])) ? saved : Object.fromEntries(Object.entries(ex).map(([k, x]) => [k, dec(x, 2)]));   // бәрі бос болса, сабақтың мысалы тұрады

  // «Мысалды толтыру»: өрістер бос тұрғанда ғана көрінеді, сондықтан оқушының өз мәтіні өшпейді; мысалдың өзі тұрғанда «Тазалау» болады
  const SAMPLE = '<p data-exw><button type="button" class="btn secondary" data-ex>Мысалды толтыру</button></p>';
  const sampler = (root, h, ex, draw) => {
    const btn = root.querySelector("[data-ex]");
    btn.addEventListener("click", () => {
      const on = same(h.readForm(root), ex);
      h.fillForm(root, on ? Object.fromEntries(Object.keys(ex).map((k) => [k, ""])) : ex);
      draw();
    });
    return (v) => {
      const on = same(v, ex), blank = Object.keys(ex).every((k) => !tidy(v[k]));
      btn.textContent = on ? "Тазалау" : "Мысалды толтыру";
      btn.parentNode.hidden = !on && !blank;
      return on;
    };
  };

  // ================================================================ 1. Мәселенің сипаттамасы
  // Шешім сөздері - бүтін сөз ретінде, қазақша жалғауымен («ботты», «сайттың», «қосымшалар»). \b кирилл әрпін сөз деп санамайды,
  // сондықтан шекара \p{L} арқылы. «Ботқа» (тамақ), «ботаника» және «қосымша 20 минут», «қосымша қиындық» шешім емес.
  const SOLUTION = (() => {
    const end = "(?:лар|дар|тар|лер|дер|тер)?(?:ымыз|ыңыз|мыз|ңыз|сы|ым|ың|ы|м|ң)?(?:ның|дың|тың|нің|дің|тің|нда|нан|дан|тан|мен|бен|пен|ны|ды|ты|на|ға|да|та|н)?";
    return new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:(?:бот|сайт|платформа|блокчейн|чатбот)${end}|сайтқа|ботқа(?=\\s+(?:қалай\\s+)?(?:жаз|тапсырыс|кір|тіркел)\\p{L}*)|мобильді(?:к)?\\s+қосымша|қосымша(?=\\p{L})${end}|қосымша(?=\\s*(?:$|[.,;:!?»)]|керек|қажет|жоқ|жаса|болса|болма|арқылы|шығар|шықса|іздей|істе|ашып|ашса|орнат|жүкте))|(?:мұндай|осындай|осы|біздің|менің)\\s+қосымша(?!\\s+(?:шығын|уақыт|ақша|сабақ|жұмыс|қиындық|тапсырма|төлем))|(?:бағдарлама|программа|сервис)(?=\\s+(?:керек|қажет|жоқ|жаса))|приложени[еяй]|app|AI)(?![\\p{L}\\p{N}])`, "iu");
  })();
  const OFTEN = /күн|апта|(?<!\p{L})ай(?:ы|ына|да|дан|лық)?(?!\p{L})|сайын|жиі|үнемі|әрдайым|әрқашан|(?<!\p{L})әр\s|\d\s*(?:рет|дүркін)/iu;
  const RARE = /(?<!\p{L})(?:жыл сайын|жылда|жылына\s+(?:бір|екі|үш|[1-6])(?![\p{L}\p{N}])|сирек|кейде|анда-санда|жиі\s+емес|туған\s+күн\p{L}*|өмір\p{L}*\s+(?:бір|1))(?!\p{L})(?!\s+емес)/iu;
  const WIDE = /^(?:барлығы|бәрі|барлық|бүкіл|адамдар|кез келген|everyone|all)(?!\p{L})/iu;
  T.problem = (root, h) => {
    const X = EX.problem;
    const F = [["who", "Кім (нақты топ)"], ["when", "Қашан, қаншалықты жиі"], ["pain", "Не қиын"], ["now", "Қазір не істейді"], ["cost", "Бұл оларға не тұрады"]];
    root.innerHTML = `<div class="mk-grid2"><div>${SAMPLE}${F.map(([k, l]) => h.field(k, l, X[k], k === "pain" || k === "now" ? "area" : "")).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-pitch" data-o style="overflow-wrap:anywhere"></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("problem", null)); grow(root);
    const tried = h.tries(root, "problem", [
      ["«Не қиын» өрісіне әдейі «бот» не «сайт» деген шешім сөзін қос, бірақ қалған төрт белгі жасыл тұрсын.", (x) => x.sol && x.ok.filter(Boolean).length === 4 && !x.ok[2], "Сөйлем бір шешімге байланса, басқа жолдар көрінбей қалады: кезекті ботсыз да қысқартуға болады."],
      ["Асхана кезегінен мүлде басқа мәселе тауып, бес белгісін түгел жасыл қыл.", (x) => x.n === 5 && !/асхана|кезек/i.test(x.text), "Бес белгі - сипаттаманың сапасы ғана. Мәселенің рас екенін келесі сабақтағы сұхбат көрсетеді."],
      ["Сөйлемді 18 сөзге дейін ықшамда: бес белгінің бірде-бірі сөнбесін.", (x) => x.n === 5 && x.w <= 18, "Қысқа сөйлемді тыңдаушы бір естігеннен ұғады: артық сөздің артында көбіне әлі анықталмаған ой тұрады."],
    ]);
    const draw = () => {
      const v = h.readForm(root), f = (k) => bare(v[k]), sol = SOLUTION.test(f("pain")), rare = RARE.test(f("when")), wide = WIDE.test(f("who"));
      const checks = [
        ["Нақты адам", words(f("who")) >= 3 && !wide, wide ? "Топ тым кең: кім, қай жерде, қай жағдайда?" : "«Барлығы» емес: кім, қай жерде, қай жағдайда."],
        ["Жиі қайталанады", OFTEN.test(f("when")) && !rare, rare ? "Бұл сирек: күн не апта сайын қайталанатын жағдайды ізде." : "Қаншалықты жиі: күн сайын, аптасына, әр сабақта..."],
        ["Ауыр және шешімсіз айтылған", f("pain").length >= 12 && words(f("pain")) >= 2 && !sol, sol ? "Мұнда шешім сөзі бар: мәселені өнімсіз сипатта." : "Нақты не қиын екенін жаз."],
        ["Қазіргі амалы бар", f("now").length >= 8, "Адамдар қазір не істейді? Кезекте тұрады, басқа жерден алады, ештеңе істемейді..."],
        ["Шығыны айтылған", /\d|уақыт|минут|сағат|ақша|теңге|₸|жүйке/i.test(f("cost")), "Уақыт, ақша не жүйке: санмен болса, тіпті жақсы."],
      ];
      const ok = checks.map((c) => c[1]), n = ok.filter(Boolean).length, keys = ["who", "when", "pain", "now", "cost"], blank = keys.every((k) => !f(k)), ex = swap(v);
      const line = f("who") && f("pain") ? tidy(`${up(f("who"))} ${low(f("when"))} ${low(f("pain"))}${f("now") ? `, сондықтан ${low(f("now"))}` : ""}${f("cost") ? `. Бұл оларға ${low(f("cost"))} тұрады` : ""}.`) : "";
      root.querySelector("[data-s]").innerHTML = `<b>${n} / 5</b> ${blank ? "Өрістерді толтыра баста не мысалды қарап шық: бағасы осында шығады." : ex ? "Бұл - сабақтың мысалы. Оны өз мәселеңмен ауыстыр." : n === 5 ? "Мәселе анық: енді клиенттермен сөйлесіп тексер." : n === 4 ? "Бір белгі ғана қалды: соны түзет." : "Әлсіз белгілерді түзет."}${line ? ` Сөйлемде ${words(line)} сөз.` : ""}`;
      root.querySelector("[data-o]").textContent = line || "«Кім» мен «Не қиын» толтырылса, мұнда мәселенің сөйлемі шығады.";
      root.querySelector("[data-r]").innerHTML = checks.map(([t, good, tip], i) => `<li class="${good ? "is-ok" : f(keys[i]) ? "is-no" : ""}"><b>${good ? "✓" : f(keys[i]) ? "✗" : "○"} ${h.esc(t)}</b>${good ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
      h.put("problem", { ...v, score: n });
      tried({ n, ok, sol, w: words(line), text: `${f("who")} ${f("pain")} ${f("now")}` });
    };
    const swap = sampler(root, h, X, draw);
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 2. Сұхбат сценарийі мен журналы
  // Өз сұрағың: үш ереже (жасанды интеллект емес). Идея көрінбесін; болған не болып жүрген жағдай туралы болсын; «иә / жоқ»-пен бітпесін
  const askCheck = (q) => {
    const parts = q.split(/[?!.]+/).map(tidy).filter(Boolean);
    const guess = /(?:ар|ер|р|мас|мес)\s+(?:(?:ма|ме|ба|бе|па|пе)\s+)?еді|(?:керек|қажет)\s+(?:пе|ме|бе)(?!\p{L})|ұнай\s+ма|(?:болса|шықса|жасасақ|ашсақ|шығарсақ)(?!\p{L})/iu.test(q.replace(/(?<!\p{L})бар\s+еді/giu, "болды"));
    const real = /соңғы|өткен|кеше|бүгін|бұрын|қазір|әдетте|күнде|сайын|жүр(?:сің|сіз)/iu.test(q)
      || parts.some((s) => /(?:[дт][ыі]ң(?:[ыі]з)?|[дт][ыі])(?:\s+(?:ма|ме|ба|бе|па|пе))?$/iu.test(s));   // «болды», «істедің», бірақ «кезектің» емес
    const yes = /(?<!\p{L})(?:ма|ме|ба|бе|па|пе)$/iu, open = /(?<!\p{L})(?:қалай|неге|неліктен|нені|неден|немен|не|қанша\p{L}*|неше\p{L}*|қашан|қай|қайда|қайдан|қалайша|қандай\p{L}*|қайсы\p{L}*|кім\p{L}*)(?!\p{L})/iu;
    return [tidy(q).length >= 8 && !SOLUTION.test(q) && !/идея|жоба(?!лап|мен)|стартап/i.test(q), real && !guess, words(q) >= 3 && parts.some((s) => (open.test(s) && !yes.test(s)) || /айт(?:ып|шы)|баянда|сипатта|әңгімеле|көрсет(?:ші|іп)/iu.test(s))];
  };
  const BADQ = "Мұндай қосымша керек пе?";
  T.cust = (root, h) => {
    const sc = (h.DATA.script || []);
    root.innerHTML = `<h3>Сценарий</h3><div data-top><div class="mk-row">${h.field("seg", "Клиент кім", "оқушы")}${h.field("ctx", "Мәселе болатын жағдай", "асханада кезекте тұрғанда")}</div>${h.field("q", "Өз сұрағың", BADQ)}</div>
      <ul class="mk-res" data-q aria-live="polite"></ul><p class="mk-note">Үш белгіні сөздерге қарап ереже қояды. Үшеуі де жасыл болса, сұрағың сценарийдің соңына қосылады.</p>
      <ol class="mk-script" data-sc></ol><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p>
      <h3>Журнал</h3><form class="mk-row mk-appf" data-add>${h.field("who", "Кіммен сөйлестің", "8-сынып оқушысы")}
        <label class="mk-f mk-f-s"><span>Мәселенің ауырлығы</span><select name="pain">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}"${n === 3 ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        ${h.field("quote", "Өз сөзімен бір дәйексөз", "«Кезек біткенше үзіліс бітеді»")}<p class="mk-f mk-f-b"><button class="btn gold" type="submit">Қосу</button></p></form>
      <p class="mk-score" data-sum aria-live="polite"></p><p class="mk-note" data-mean aria-live="polite"></p><div class="mk-tw" tabindex="0" role="region" aria-label="Клиенттің мәселелері кестесі"><table class="mk-tab"><thead><tr><th scope="col">№</th><th scope="col">Кім</th><th scope="col">Ауырлығы</th><th scope="col">Дәйексөз</th><th scope="col">Күні</th><th scope="col"><span class="mk-sr">Әрекет</span></th></tr></thead><tbody data-log></tbody></table></div>`;
    const top = root.querySelector("[data-top]"), was = h.get("custScript", null) || {};
    h.fillForm(top, { ...(tidy(was.seg) || tidy(was.ctx) ? was : { seg: "оқушы", ctx: "асханада кезекте тұрғанда" }), q: was.q === undefined ? BADQ : was.q });
    const tried = h.tries(root, "cust", [
      ["«Өз сұрағыңды» қайта жаз: үш белгісі де жасыл болсын.", (x) => x.ok.every(Boolean), "Болған оқиға туралы ашық сұрақ адамды ойдан құрауға емес, есіне түсіруге шақырады."],
      ["Ақша не уақыт туралы сұрақ құр, бірақ үш белгінің бірі де қызармасын.", (x) => x.ok.every(Boolean) && /ақша|теңге|₸|төле|жұмса|уақыт|минут|сағат/i.test(x.q), "Адамның шынымен жұмсаған ақшасы мен уақыты мәселенің қаншалықты ауыр екенін санмен көрсетеді."],
      ["Өткен туралы ашық сұрақ құр, бірақ құрал оны бәрібір қызыл деп белгілесін.", (x) => !x.ok[0] && x.ok[1] && x.ok[2] && words(x.q) >= 4, "Өткенді сұрап тұрып та идеяңды сездіріп қоюға болады: сонда әңгіме адамның күнінен сенің өніміңе ауады."],
    ]);
    const script = (v, ok) => sc.concat(ok.every(Boolean) ? [bare(v.q)] : []).map((q) => q.replace("{seg}", () => low(bare(v.seg)) || "клиент").replace("{ctx}", () => low(bare(v.ctx)) || "бұл мәселе болғанда"));
    const lines = () => { const v = h.readForm(top); return script(v, askCheck(v.q || "")); };
    const drawS = () => {
      const v = h.readForm(top), q = tidy(v.q), ok = askCheck(q), tips = ["Сұрақ идеяңды сездіріп тұр: бот, сайт, қосымша, жоба деген сөздерді алып таста.", "Болжатпа: адамның басынан өткен нақты бір жағдайды сұра.", "Бұған «иә» не «жоқ» деп қана жауап беруге болады: «қалай», «неге», «айтып берші» деп сұра."];
      root.querySelector("[data-q]").innerHTML = ["Идеяң көрінбейді", "Нақты болған жағдай туралы", "Ашық сұрақ"].map((t, i) => `<li class="${ok[i] ? "is-ok" : q ? "is-no" : ""}"><b>${ok[i] ? "✓" : q ? "✗" : "○"} ${t}</b>${ok[i] || !q ? "" : `<small>${h.esc(tips[i])}</small>`}</li>`).join("");
      root.querySelector("[data-sc]").innerHTML = list(script(v, ok), h);
      h.put("custScript", v);
      tried({ q, ok });
    };
    top.addEventListener("input", drawS);
    h.copyBtn(root.querySelector("[data-copy]"), () => lines().map((q, i) => `${i + 1}. ${q}`).join("\n"));
    const readLog = () => h.get("cust", []).map((r) => ({ who: tidy(r.who) || "Адам", pain: Math.min(5, Math.max(1, Math.round(+r.pain) || 3)), quote: tidy(r.quote), d: String(r.d || "") }));
    const drawL = () => {
      const log = readLog(), day = (d) => String(d || "").replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$3.$2.$1");
      root.querySelector("[data-log]").innerHTML = log.map((r, i) => `<tr><td>${log.length - i}</td><td>${h.esc(r.who)}</td><td>${h.esc(r.pain)}</td><td>${h.esc(r.quote)}</td><td>${h.esc(day(r.d))}</td>
        <td><button type="button" class="mk-x" data-del="${i}" aria-label="${h.esc(r.who)}: өшіру">×</button></td></tr>`).join("");
      const mean = root.querySelector("[data-mean]");
      if (!log.length) { root.querySelector("[data-sum]").textContent = "Әзірге сұхбат жоқ. Мақсат - он сұхбат."; mean.textContent = "Бірінші жазба осындай болуы мүмкін: 8-сынып оқушысы, ауырлығы 4, «Кезек біткенше үзіліс бітеді»."; return; }
      const avg = log.reduce((s, r) => s + r.pain, 0) / log.length, hi = log.filter((r) => r.pain >= 4).length;
      root.querySelector("[data-sum]").innerHTML = `<b>${log.length}</b> сұхбат · орташа ауырлық <b>${dec(avg)}</b> · ауыр деп бағалағандар (4-5): <b>${hi}</b> (${Math.round(100 * hi / log.length)}%)`
        + (log.length >= 10 ? " · Он сұхбат бар ✓" : ` · тағы ${10 - log.length} сұхбат`);
      mean.textContent = log.length < 3 ? "Екі-үш адамның сөзі әлі үлгі емес: тағы сөйлес." : hi / log.length >= .6 ? "Көбіне бұл мәселе ауыр. Дәйексөздерден қайталанатын сөзді ізде: ол құндылық ұсынысына керек болады."
        : hi ? "Пікір әртүрлі: ауыр деп бағалағандардың несі ортақ екенін қара, бәлкім, нақты клиентің солар." : "Әзірге ешкімге ауыр емес: не топты ауыстыр, не басқа мәселе ізде.";
    };
    const form = root.querySelector("[data-add]");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(form), who = form.querySelector("[name=who]");
      if (!tidy(v.who)) { root.querySelector("[data-mean]").textContent = "Алдымен кіммен сөйлескеніңді жаз."; who.focus(); return; }
      const log = readLog();
      log.unshift({ who: tidy(v.who).slice(0, 80), pain: +v.pain || 3, quote: tidy(v.quote).slice(0, 200), d: h.today() });
      h.put("cust", log.slice(0, 200));
      who.value = ""; form.querySelector("[name=quote]").value = "";
      drawL(); who.focus();
    });
    root.querySelector("[data-log]").addEventListener("click", (e) => {
      const i = e.target.getAttribute("data-del"); if (i == null) return;
      const log = readLog(); log.splice(+i, 1); h.put("cust", log); drawL();
    });
    drawS(); drawL();
  };

  // ================================================================ 3. Құндылық ұсынысы
  // Ортақ сөз: төрт әріптік түбір («кезек» - «кезексіз»)
  const STOP = new Set(["үшін", "және", "кере", "бола", "қала", "қалм", "болм", "болу", "алды", "жоқ"]);
  const roots = (t) => new Set((String(t || "").toLowerCase().replace(/(?<!\p{L})ата\s+ана/gu, "ата-ана").match(/\p{L}[\p{L}-]{3,}/gu) || []).map((w) => w.slice(0, 4)).filter((w) => !STOP.has(w)));
  const linked = (a, b) => { const B = roots(b); return [...roots(a)].some((w) => B.has(w)); };
  T.vp = (root, h) => {
    const X = EX.vp;
    const F = [["seg", "Кім үшін: клиент және оның мәселесі", "Клиент"], ["product", "Өнім атауы", "Өнім атауы"], ["cat", "Санат", "Санат"], ["benefit", "Басты пайда (клиенттің өмірі қалай жеңілдейді)", "Басты пайда"],
      ["alt", "Балама (қазір не істейді)", "Балама"], ["diff", "Айырмашылығың", "Айырмашылығың"]];
    root.innerHTML = `<div class="mk-grid2"><div>${SAMPLE}<div class="mk-row">${h.field("pains", "Ауыртпалықтар (әр жолға біреу)", X.pains, "area")}${h.field("gains", "Пайдалар (әр жолға біреу)", X.gains, "area")}</div>
      ${F.map(([k, l]) => h.field(k, l, X[k])).join("")}</div>
      <div class="mk-out" aria-live="polite"><h3>Позициялау сөйлемі</h3><p class="mk-pitch" data-o style="overflow-wrap:anywhere"></p><p class="mk-score" data-s></p><ul class="mk-tips" data-t></ul><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    h.fillForm(root, h.get("vp", null)); grow(root);
    const tried = h.tries(root, "vp", [
      ["Басты пайданы ауыртпалықтар тізімімен бірде-бір ортақ сөзі қалмайтындай етіп өзгерт.", (x) => x.full && x.pains >= 3 && !x.link && words(x.v.benefit) >= 2 && tidy(x.v.benefit).length >= 8, "Тізіммен байланысы жоқ пайда клиенттен емес, өз ойыңнан шыққан болуы мүмкін: сұхбатты қайта қара."],
      ["Сол өнімді енді асхананың өзіне сат: клиент те, ауыртпалықтар да, пайда да соныкі болсын.", (x) => x.full && /асхана/i.test(x.v.seg) && !/(?:оқушы|бала|мұғалім|студент|адам|ата-ана)\p{L}*$/iu.test(bare(x.v.seg)) && x.pains >= 3 && x.own >= 2 && x.link && tidy(x.v.benefit) !== X.benefit, "Өнім біреу, бірақ клиент ауысса, пайда да, балама да өзгереді: әр клиентке бөлек сөйлем керек."],
      ["Өз өнімің үшін толық сөйлем құр: бос орын қалмасын, ұзындығы 22 сөзден аспасын.", (x) => x.full && x.w <= 22 && !/асхана/i.test(x.v.product) && tidy(x.v.seg) !== X.seg && tidy(x.v.benefit) !== X.benefit, "Шек қойылғанда бір ғана пайда қалады. Қайсысын қалдырғаның - команданың басты таңдауы."],
    ]);
    const phrase = (v) => { const f = (k) => (k === "product" ? bare(v[k]) : low(bare(v[k]))) || "[...]";
      return `${up(f("seg"))} үшін ${f("product")} - ${f("cat")}, ол ${f("benefit")} мүмкіндігін береді. Балама - ${f("alt")}; айырмашылығымыз: ${f("diff")}.`; };
    const draw = () => {
      const v = h.readForm(root), tips = [], ex = swap(v);
      const lines = (k) => (v[k] || "").split("\n").map((x) => x.trim()).filter(Boolean);
      const gaps = F.filter(([k]) => !bare(v[k])).map((x) => `«${x[2]}»`), full = !gaps.length, link = linked(v.benefit, v.pains), w = words(phrase(v));
      if (lines("pains").length < 3 || lines("gains").length < 3) tips.push("Кемінде үш ауыртпалық пен үш пайда жаз: олар клиентпен сұхбаттан алынсын.");
      if (SOLUTION.test(v.benefit || "")) tips.push("Басты пайдада технология аталған: клиенттің нәтижесін айт (уақыт, ақша, тыныштық).");
      if (bare(v.benefit) && lines("pains").length && !link) tips.push("Басты пайда мен ауыртпалықтарда ортақ сөз жоқ: ол қай қиындықты жеңілдетеді?");
      if (!bare(v.alt)) tips.push("Балама әрдайым бар: «ештеңе істемеу» не «кезекте тұру» да - балама.");
      root.querySelector("[data-o]").textContent = phrase(v);
      root.querySelector("[data-s]").textContent = ex ? "Бұл - сабақтың мысалы: өз өніміңмен ауыстыр." : full ? `Сөйлемде ${w} сөз.` : gaps.length === F.length ? "Өрістер толған сайын [...] орнына сенің сөзің түседі." : `Толтырылмаған жері: ${gaps.join(", ")}.`;
      root.querySelector("[data-t]").innerHTML = list(tips.length || !full ? tips : ["Сөйлем толық: оны командаға оқы және әр жаңа мүмкіндікті осымен тексер."], h);
      h.put("vp", v);
      tried({ v, full, link, w, pains: lines("pains").length, own: lines("pains").filter((t) => !X.pains.split("\n").includes(tidy(t))).length });
    };
    const swap = sampler(root, h, X, draw);
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => phrase(h.readForm(root)));
    draw();
  };

  // ================================================================ 4. Lean Canvas
  const PROBE = { problem: "мәселесі бар бес адамнан соңғы рет не болғанын сұра", segment: "осы топтан бес адамды бір аптада таба аласың ба, соны көр", uvp: "сөйлемді клиентке оқып, өз сөзімен қайталап беруін сұра", solution: "шешімді код жазбай, қолмен бір клиентке жасап көр",
    channels: "бір арна арқылы он адамға жазып, нешеуі жауап бергенін сана", revenue: "нақты бағаны бір клиентке ұсынып, жауабын жазып ал", costs: "бір айдың шығынын чек пен тарифтен жинап, жорамалыңмен салыстыр", metrics: "осы санды бір апта күнде жазып, шешіміңе әсер ете ме, соны көр", advantage: "бәсекелес осыны бір айда қайталай ала ма, сырттан бір адамнан сұра" };
  T.canvas = (root, h) => {
    const cells = h.DATA.cells || [], X = EX.canvas;
    root.innerHTML = `${SAMPLE}<div class="mk-cvf">${cells.map(([k, t, tip]) => h.field(k, t, tip, "area")).join("")}</div>
      <div class="mk-row"><label class="mk-f"><span>Ең қауіпті болжам қай ұяшықта?</span><select name="risk"><option value="">Таңдалмаған</option>${cells.map(([k, t]) => `<option value="${k}">${h.esc(t)}</option>`).join("")}</select></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-print>Басып шығару</button></p></div>
      <div class="mk-out"><p class="mk-score" data-s aria-live="polite"></p><p class="mk-note" data-n aria-live="polite"></p><div class="mk-canvas" data-o></div></div>`;
    h.fillForm(root, h.get("canvas", null)); grow(root);
    const len = (t) => String(t || "").trim().length, SUM = /\d{3}|\d\s*(?:₸|тг|теңге|мың|млн|миллион)/i;   // сома: «7-сынып» пен «2 домен» емес
    const tried = h.tries(root, "canvas", [
      ["«Табыс көзі» мен «Шығындар» ұяшығына айлық сома жаз: бір айда қайсысы көп екені көрінсін.", (x) => SUM.test(x.v.revenue) && SUM.test(x.v.costs), "Екі сан қатар тұрса, шығынды жабуға неше клиент керегі бірден есептеледі."],
      ["Асхананың орнына басқа төлеуші тап. Ол «Табыс көзінде» де, «Клиент сегментінде» де аталсын.", (x) => len(x.v.revenue) >= 6 && !/асхана/i.test(x.v.revenue) && tidy(x.v.segment) !== X.segment && linked(x.v.revenue, x.v.segment), "Төлеуші ауысса, арна да, баға да, құндылық сөйлемі де қозғалады: ұяшықтар бір-біріне байлаулы."],
      ["Өз жобаңның тоғыз ұяшығын толтыр, бірақ бір ұяшықта 12 сөзден артық болмасын.", (x) => x.filled === 9 && x.max <= 12 && x.own >= 8, "Қысқа жазылған болжамды клиентке айту да, командамен талқылау да жеңіл."],
    ]);
    const draw = () => {
      const v = h.readForm(root), ex = swap(v);
      const filled = cells.filter(([k]) => len(v[k]) >= 6).length, long = cells.map(([k, t]) => [t, words(v[k])]).sort((a, b) => b[1] - a[1])[0] || ["", 0], risk = cells.find(([k]) => k === v.risk);
      root.querySelector("[data-s]").innerHTML = `<b>${filled} / ${cells.length}</b> ұяшық толтырылды.${v.risk ? "" : " Ең қауіпті болжамды белгіле."}`;
      root.querySelector("[data-n]").textContent = risk ? `«${risk[1]}» болжамын арзан тексеру жолы: ${PROBE[risk[0]] || "бес клиентпен сөйлес"}.` : ex ? "Бұл - сабақтың мысалы. Өз жобаңды жазу үшін «Тазалау» батырмасын бас." : long[1] > 12 ? `Ең ұзын ұяшық - «${long[0]}», онда ${long[1]} сөз. Бір бетке сыйсын: қысқарт.` : "";
      root.querySelector("[data-o]").innerHTML = cells.map(([k, t]) => `<div class="mk-cv-c c-${k}${v.risk === k ? " is-risk" : ""}"><b>${h.esc(t)}</b><p>${h.esc(v[k] || "").replace(/\n/g, "<br>")}</p></div>`).join("");
      h.put("canvas", { ...v, filled });
      tried({ v, filled, max: long[1], own: cells.filter(([k]) => tidy(v[k]) !== X[k]).length });
    };
    const swap = sampler(root, h, X, draw);
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
    draw();
  };

  // ================================================================ 5. Баға аралығы
  T.price = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("cost", "Бір бірліктің өзіндік құны, ₸", "6 000", "number")}${h.field("alt", "Баламаның бағасы, ₸ (тегін болса, 0)", "0", "number")}</div>
      <div class="mk-row">${h.field("value", "Клиенттің пайдасы (үнемдейтіні), ₸", "30 000", "number")}${h.field("price", "Сенің бағаң, ₸", "15 000", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-range" data-bar aria-hidden="true"><i class="r-zone"></i><i class="r-p"></i></div><p class="mk-big" data-m></p><p class="mk-note" data-n></p><ul class="mk-tips" data-t></ul>${WARN}</div></div>`;
    h.fillForm(root, start(h.get("price", null), EXN.price));
    const tried = h.tries(root, "price", [
      ["Құны 6 000 ₸, бағасы 15 000 ₸ өнімге 20% жеңілдік жаса. Сатылымнан қалатын ақша неше пайызға азайды?", (x) => x.cost === 6000 && Math.abs(x.p - 12000) < 1, "9 000 ₸-ден 6 000 ₸ қалды: баға 20% түсті, ал пайда үштен біріне кеміді."],
      ["Өзіндік құн екі есе өсіп, 12 000 ₸ болсын. Маржаны бұрынғы 60% күйінде ұстайтын бағаны тап.", (x) => x.cost === 12000 && Math.abs(x.m - .6) < .005, "Баға 30 000 ₸-ге, яғни клиенттің бүкіл пайдасына жетті: шығын өскенде аралық тарылады."],
      ["Ешбір баға жарамайтын жағдай құр: аралықтың өзі жоғалсын.", (x) => x.val > 0 && x.cost >= x.val, "Өзіндік құн клиенттің пайдасына жетсе, бағаны іздеу көмектеспейді: өнімді не клиентті өзгерту керек."],
    ]);
    const f = (k) => root.querySelector(`[name=${k}]`);
    const draw = () => {
      const { rd, tell, ready } = reader(root), M = { money: true, eg: "15 000" }, tips = [];
      const cost = rd(f("cost"), "Өзіндік құн", M), alt = rd(f("alt"), "Баламаның бағасы", { ...M, opt: true }), val = rd(f("value"), "Клиенттің пайдасы", M), p = rd(f("price"), "Сенің бағаң", M);
      const max = Math.max(cost, alt, val, p) * 1.15 || 1, at = (x) => `${Math.min(100, 100 * x / max)}%`, m = p > 0 ? (p - cost) / p : 0;
      const bar = root.querySelector("[data-bar]");
      bar.querySelector(".r-zone").style.cssText = `left:${at(cost)};width:calc(${at(Math.max(val, cost))} - ${at(cost)})`;
      bar.querySelector(".r-p").style.left = at(p);
      root.querySelector("[data-m]").innerHTML = p > 0 ? `Маржа <b>${pct(m)}</b> · пайдадан алатын үлесің ${val > 0 ? pct(p / val) : "-"}` : "Бағаны енгіз";
      root.querySelector("[data-n]").textContent = (val > cost ? `Боялған жолақ - баға аралығы: ${fmt(cost)} - ${fmt(val)} ₸, тік сызық - сенің бағаң.` : val > 0 ? "Баға аралығы жоқ: өзіндік құн клиенттің пайдасына жетіп не асып тұр." : "Клиенттің пайдасын жазсаң, баға аралығы шығады.")
        + (alt > 0 ? ` Ортадағы бағдар - баламаның бағасы: ${fmt(alt)} ₸.` : "") + (p > 0 ? ` Бір сатылымнан қалатыны: ${fmt(p - cost)} ₸.` : "");
      if (p > 0 && p < cost) tips.push("Баға өзіндік құннан төмен: әр сатылым шығын әкеледі.");
      if (p > 0 && p === cost) tips.push("Баға өзіндік құнға тең: пайда да, шығын да жоқ.");
      if (val > 0 && p >= val) tips.push("Баға клиенттің пайдасына жетіп не асып тұр: сатып алуға себеп жоқ.");
      else if (val > cost && p > val * .8) tips.push("Баға клиенттің пайдасына тым жақын: сатып алса да, ұтқанын әрең сезеді.");
      if (p > cost && m < 0.3) tips.push("Маржа аз: шығын сәл өссе, пайда жойылады. Өзіндік құнды не бағаны қайта қара.");
      if (alt > 0 && p > 0 && p < alt * 0.5) tips.push("Баға баламадан әлдеқайда арзан: бұл мәселенің маңызын жасыруы мүмкін және кейін көтеру қиын.");
      if (alt > 0 && p > alt && p < val) tips.push("Баламадан қымбатсың: артық ақшаға клиент не алатынын санмен айт.");
      if (cost === 0) tips.push("Өзіндік құн 0 бола ма? Сервер, қолдау, төлем комиссиясы, уақытың - бәрін қос.");
      root.querySelector("[data-t]").innerHTML = list(tips.length || !(p > 0) || !(val > 0) ? tips : ["Баға аралықтың ішінде. Енді оны нақты клиентке ұсынып көр."], h);
      tell();
      h.put("price", h.readForm(root));
      tried(ready() ? { cost, alt, val, p, m } : null);
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 6. Бірлік экономикасы
  T.unit = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("arpu", "ARPU: клиенттің айлық төлемі, ₸", "15 000", "number")}${h.field("gm", "Жалпы маржа, %", "60", "number")}</div>
      <div class="mk-row">${h.field("churn", "Айлық кету үлесі (churn), %", "4", "number")}${h.field("cac", "CAC: бір клиентті тарту, ₸", "36 000", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-kpis" data-k></div><p class="mk-note" data-n></p><p class="mk-note" data-x></p>${WARN}</div></div>`;
    h.fillForm(root, start(h.get("unit", null), EXN.unit));
    const tried = h.tries(root, "unit", [
      ["Клиенттің өтелу мерзімін 3 айға не одан азға түсір.", (x) => x.pay > 0 && x.pay <= 3 + 1e-9, "Өтелу мерзімі = CAC / айлық жалпы пайда: тартуды арзандату да, айлық пайданы көбейту де оны қысқартады."],
      ["Айлық төлемді 15 000 ₸, маржаны 60% қалдырып, тек кету үлесімен LTV-ді 400 000 ₸-ден асыр.", (x) => x.arpu === 15000 && Math.abs(x.gm - .6) < 1e-9 && x.ltv > 400000, "Кету үлесі екі есе азайса, орташа өмір де, LTV де екі есе өседі."],
      ["LTV / CAC арақатынасы 1-ден аз болатын жағдай құр.", (x) => x.ratio > 0 && x.ratio < 1, "Мұндайда әр жаңа клиент шығын әкеледі: сатылым өскен сайын залал да өседі."],
    ]);
    const f = (k) => root.querySelector(`[name=${k}]`);
    const draw = () => {
      const { rd, tell, ready } = reader(root), v = h.readForm(root), M = { money: true, eg: "15 000" };
      const arpu = rd(f("arpu"), "ARPU", M), gm = rd(f("gm"), "Жалпы маржа, %", { max: 100, eg: "60" }) / 100, ch = rd(f("churn"), "Айлық кету үлесі, %", { max: 100, eg: "4" }) / 100, cac = rd(f("cac"), "CAC", M);
      const calc = (a, g, c, k) => k > 0 && c > 0 ? a * g / c / k : 0;
      const gp = arpu * gm, life = ch > 0 ? 1 / ch : 0, ltv = gp * life, ratio = calc(arpu, gm, ch, cac), pay = gp > 0 ? cac / gp : 0;
      const k = [["Айлық жалпы пайда", gp ? `${fmt(gp)} ₸` : "-"], ["Орташа өмір", life ? `${dec(life)} ай` : "-"], ["LTV", ltv ? `${fmt(ltv)} ₸` : "-"],
        ["LTV / CAC", ratio ? dec(ratio, 2) : "-"], ["Өтелу мерзімі", pay ? `${dec(pay)} ай` : "-"]];
      root.querySelector("[data-k]").innerHTML = k.map(([t, x]) => `<p><span>${t}</span><b>${x}</b></p>`).join("");
      const zero = (n) => tidy(f(n).value) !== "" && num(f(n).value) === 0;
      root.querySelector("[data-n]").textContent = !ratio ? (zero("churn") ? "Кету үлесі 0% болса, формула клиент мәңгі қалады дейді. Ондай болмайды: шағын болса да, нақты сан жаз."
          : zero("cac") ? "CAC 0 болмайды: жарнама тегін болса да, уақытың мен жолыңды есепте." : zero("gm") || zero("arpu") ? "Айлық пайда 0: мұндай клиент ештеңе әкелмейді. Төлемі мен маржасын қайта қара." : "Төрт санды енгіз.")
        : ratio < 1 ? "LTV CAC-тан аз: әр жаңа клиент шығын әкеледі. Бағаны, маржаны не клиентті ұстап қалуды жақсарт, не арзанырақ арна ізде."
        : ratio < 1.2 ? "LTV мен CAC шамалас: клиенттің бүкіл пайдасы оны тартуға кеткен ақшаны әрең қайтарады."
        : ratio < 3 ? "Клиент тарту ақталады, бірақ қор аз. Жиі айтылатын бағдар - 3:1 шамасы, бірақ ол салаға қарай өзгереді."
        : `Клиент тартуға кеткен әр 1 ₸ бүкіл мерзімде ${dec(ratio, 2)} ₸ пайда әкеледі. Енді болжам емес, нақты деректермен тексер: алғашқы клиенттердің churn-і мен CAC-ын өлше.`;
      root.querySelector("[data-x]").textContent = ratio ? `Бір санды 10%-ға жақсартсаң, LTV / CAC мынадай болады: төлем өссе ${dec(calc(arpu * 1.1, gm, ch, cac), 2)}; маржа өссе ${dec(calc(arpu, Math.min(1, gm * 1.1), ch, cac), 2)}; кету үлесі азайса ${dec(calc(arpu, gm, ch * .9, cac), 2)}; CAC азайса ${dec(calc(arpu, gm, ch, cac * .9), 2)}.` : "";
      tell();
      h.put("unit", { ...v, ltv: Math.round(ltv), ratio: Math.round(ratio * 100) / 100 });
      tried(ready() ? { arpu, gm, ltv, ratio, pay } : null);
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 7. MVP (MoSCoW)
  const MOS = ["Must", "Should", "Could", "Won't"];
  // Жолдың өрістері тар экранда да × батырмасымен бір қатарда тұрады
  const W1 = 'style="flex:1 1 130px"', W2 = 'style="flex:0 1 104px"', MID = 'style="vertical-align:middle"', DEL = '<button type="button" class="mk-x" aria-label="Өшіру">×</button>';
  T.mvp = (root, h) => {
    const saved = h.get("mvp", null);
    const def = [["Мәзірді көру", "Must", 6], ["Тапсырыс беру", "Must", 12], ["Асханаға тізім жіберу", "Must", 8], ["Онлайн төлем", "Should", 20], ["Тапсырыс тарихы", "Could", 6], ["Бонустар", "Won't", 16]];
    root.innerHTML = `<div class="mk-row">${h.field("hpw", "Аптасына сағат (бір адам)", "10", "number")}${h.field("ppl", "Адам саны", "2", "number")}</div>
      <div data-rows></div><p><button type="button" class="btn secondary" data-add>Мүмкіндік қосу</button></p>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-m></p><ul class="mk-tips" data-t></ul>${WARN}</div>`;
    const rows = root.querySelector("[data-rows]");
    const addRow = (n, c, hrs) => {
      const d = document.createElement("div"); d.className = "mk-row mk-task";
      d.innerHTML = `<label class="mk-f" style="flex:1 1 220px"><span>Мүмкіндік</span><input data-fn value="${h.esc(n || "")}" autocomplete="off"></label>
        <label class="mk-f mk-f-s" style="flex:0 1 130px"><span>Санат</span><select data-fc>${MOS.map((m) => `<option${m === c ? " selected" : ""}>${m}</option>`).join("")}</select></label>
        <label class="mk-f mk-f-s" ${W2}><span>Сағат</span><input data-fh ${NUM} value="${h.esc(show(hrs || ""))}"></label>${DEL}`;
      rows.appendChild(d);
    };
    (grid(saved, "rows") || def).forEach((r) => addRow(...r));
    h.fillForm(root.querySelector(".mk-row"), saved ? { hpw: show(saved.hpw), ppl: show(saved.ppl) } : { hpw: 10, ppl: 2 });
    const tried = h.tries(root, "mvp", [
      ["20 сағаттық «Онлайн төлем» Must-қа кірсін. 10 сағаттан істейтін екі адам бәрін екі аптада бітірсін.", (x) => x.must.some((r) => /төлем/i.test(r[0]) && r[2] >= 20) && x.ppl === 2 && x.hpw <= 10 && x.weeks <= 2, "20 сағаттық төлем кірсе, орнына басқа бірдеңе шығады: екі адамның екі аптасы - небәрі 40 сағат."],
      ["Үш Must мүмкіндіктің біреуін де алып тастамай, MVP көлемін 15 сағатқа дейін түсір.", (x) => x.must.length >= 3 && x.must.every((r) => r[2] > 0) && x.mh <= 15, "Сағатты көбіне қол жұмысы қысқартады: мысалы, асханаға тізімді алғашында адамның өзі жібере алады."],
      ["Өз жобаңа 8 мүмкіндік жаз. Must-та ең көбі үшеу қалсын, олар төрт аптаға сыйсын.", (x) => x.rs.length >= 8 && x.must.length > 0 && x.must.length <= 3 && x.must.every((r) => r[2] > 0) && x.wk <= 4 && x.rs.filter((r) => !def.some((d) => d[0] === r[0])).length >= 5, "Қалған ойлар жоғалған жоқ, кезекте тұр: үшеуі сұраққа жауап берген соң тізімге қайта ораласың."],
    ]);
    const draw = () => {
      const { rd, tell, bad } = reader(root), hpw = rd(root.querySelector("[name=hpw]"), "Аптасына сағат", { min: 1, max: 80, def: 10, eg: "10" }), ppl = rd(root.querySelector("[name=ppl]"), "Адам саны", { min: 1, max: 50, def: 2, eg: "2", int: true });
      let nameless = 0;
      const rs = [...rows.querySelectorAll(".mk-task")].map((r) => {
        const n = r.querySelector("[data-fn]").value.trim(), hrs = rd(r.querySelector("[data-fh]"), n || "Сағат", { max: 5000, eg: "6" });
        r.querySelector(".mk-x").setAttribute("aria-label", `${n || "Атаусыз жол"}: өшіру`);
        if (!n && hrs) nameless++;
        return [n, r.querySelector("[data-fc]").value, hrs];
      }).filter(([n]) => n);
      if (nameless) bad.push("Атауы жазылмаған жол есепке кірмейді.");
      const must = rs.filter((r) => r[1] === "Must"), mh = must.reduce((s, r) => s + r[2], 0), wk = mh / (hpw * ppl), weeks = Math.max(1, Math.ceil(wk - 1e-9)), tips = [];
      root.querySelector("[data-m]").innerHTML = !rs.length ? "Мүмкіндіктерді жаз" : `MVP: <b>${must.length}</b> мүмкіндік, <b>${dec(mh)} сағ</b>${mh ? ` ≈ <b>${fmt(weeks)} апта</b>` : ""}`;
      if (rs.length && !must.length) tips.push("Must бос: онсыз тексеру мүмкін емес бір мүмкіндікті таңда.");
      if (rs.length && must.length / rs.length > 0.5) tips.push("Must тізімі жартысынан көп: «онсыз эксперимент мүмкін бе?» деп қайта сұра.");
      if (wk > 4) tips.push("MVP 4 аптадан ұзақ: көлемді қысқарт (бір мектеп, бір мәзір) не қолмен істеуге болатынды қолмен істе.");
      if (must.some((r) => !r[2])) tips.push("Must мүмкіндіктердің сағатын бағала.");
      root.querySelector("[data-t]").innerHTML = list(tips.length || !rs.length ? tips : ["Көлемі жақсы: MVP-ді бастап, ең қауіпті болжамды тексер."], h);
      tell();
      h.put("mvp", { hpw, ppl, rows: rs, must: must.length, hours: mh });
      tried(bad.length ? null : { rs, must, mh, wk, weeks, hpw, ppl });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    root.querySelector("[data-add]").addEventListener("click", () => { addRow("", "Should", ""); draw(); rows.lastChild.querySelector("input").focus(); });
    rows.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x")) { e.target.parentNode.remove(); draw(); } });
    draw();
  };

  // ================================================================ 8. Воронка
  T.funnel = (root, h) => {
    const saved = h.get("funnel", null);
    const st = grid(saved, "st", 2) || [["Ботты ашты", 180], ["Тіркелді", 120], ["Бірінші тапсырыс", 30], ["Қайта тапсырыс", 22]];
    root.innerHTML = `<div class="mk-grid2"><div><div data-rows></div><p><button type="button" class="btn secondary" data-add>Кезең қосу</button></p></div>
      <div class="mk-out" aria-live="polite"><ol class="mk-fun" data-o></ol><p class="mk-note" data-n></p>${WARN}</div></div>`;
    const rows = root.querySelector("[data-rows]"), add = root.querySelector("[data-add]");
    const addRow = (n, c) => {
      const d = document.createElement("div"); d.className = "mk-row mk-task";
      d.innerHTML = `<label class="mk-f" ${W1}><span></span><input data-sn value="${h.esc(n)}" autocomplete="off"></label>
        <label class="mk-f mk-f-s" ${W2}><span>Адам саны</span><input data-sc ${NUM} value="${h.esc(show(c))}"></label>${DEL}`;
      rows.appendChild(d);
    };
    st.forEach((r) => addRow(...r));
    const tried = h.tries(root, "funnel", [
      ["Тар жер белгісі «Бірінші тапсырыстан» басқа кезеңге көшсін.", (x) => x.good && x.worst > 0 && x.worst !== 2 && x.rs[x.worst][0] !== "Бірінші тапсырыс" && x.wv < 1, "Бір жерді кеңейтсең, кезек келесісіне келеді: тар жерді әр апта қайта ізде."],
      ["Ботты 180 адам ашып, 120-сы тіркелді. Соның 45%-ы тапсырыс берсін, солардың 73%-ы қайталасын. Соңында нешеу?", (x) => x.good && x.rs.length === 4 && x.rs[0][1] === 180 && x.rs[1][1] === 120 && x.rs[2][1] === 54 && [39, 40].includes(x.rs[3][1]), "22 емес, шамамен 40 адам. Ботты ашқандар саны өзгерген жоқ, ал нәтиже екі есеге жуық өсті."],
      ["Адам ең көп жоғалған кезең бір бөлек, тар жер бір бөлек болатын воронка құр.", (x) => x.good && x.worst > 0 && x.lost > 0 && x.lv > x.rs[x.worst - 1][1] - x.rs[x.worst][1], "Басында адам көп, сондықтан шығын да көп көрінеді. Тар жерді адам саны емес, үлесі көрсетеді."],
    ]);
    const draw = () => {
      const { rd, tell, bad, ready } = reader(root), all = [...rows.querySelectorAll(".mk-row")];
      const rs = all.map((r, i) => {
        const n = r.querySelector("[data-sn]").value.trim(), c = r.querySelector("[data-sc]"), t = n || `${i + 1}-кезең`, del = r.querySelector(".mk-x");
        r.querySelector("span").textContent = `${i + 1}-кезең`;
        del.setAttribute("aria-label", `${t}: өшіру`); off(del, all.length <= 2);
        return !n && !c.value.trim() ? null : [t, rd(c, t, { max: 1e9, int: true, eg: "120" })];
      }).filter(Boolean);
      off(add, all.length >= 8, "Кезең қосу", "Ең көбі 8 кезең");
      const top = rs.length ? rs[0][1] : 0;
      let worst = -1, wv = 2, lost = -1, lv = 0;
      rs.forEach(([, c], i) => { if (i && rs[i - 1][1] > 0) { const p = rs[i - 1][1], cv = c / p; if (cv < wv) { wv = cv; worst = i; } if (p - c > lv) { lv = p - c; lost = i; } } });
      const over = rs.findIndex(([, c], i) => i && c > rs[i - 1][1]), good = over < 0 && top > 0;
      if (over > 0) bad.push(`«${cut(rs[over][0])}» кезеңінде алдыңғысынан көп адам тұр. Воронкада әр кезең алдыңғысының бір бөлігі болады: санды тексер.`);
      root.querySelector("[data-o]").innerHTML = rs.map(([n, c], i) => `<li class="${i === worst && good ? "is-worst" : ""}"><span class="mk-fun-b" style="width:${top ? Math.min(100, Math.max(3, 100 * c / top)) : 3}%"></span>
        <b style="overflow-wrap:anywhere">${h.esc(n)}</b> <span>${fmt(c)}${i && rs[i - 1][1] ? ` · ${pct(c / rs[i - 1][1])}` : ""}</span></li>`).join("");
      const last = rs.length ? rs[rs.length - 1][1] : 0;
      let what = "";
      if (worst > 0 && good && last) {
        const better = Math.min(1, wv + 0.1), gain = last * (better / wv) - last;
        what = gain >= .5 ? ` Егер «${cut(rs[worst][0])}» кезеңінің конверсиясы ${pct(wv)} емес, ${pct(better)} болса, соңғы кезеңге тағы ≈${fmt(gain)} адам жетеді.` : "";
      }
      root.querySelector("[data-n]").textContent = !top || worst < 0 ? "Кезеңдердегі адам санын енгіз." : !good ? "Сандар түзелген соң тар жер көрсетіледі." : wv === 1 ? "Ешкім жоғалмаған: шынайы воронкада мұндай болмайды, сандарды тексер."
        : wv === 0 ? `Тар жер - «${cut(rs[worst][0])}»: бұл кезеңге ешкім жетпеді. Алдымен осы жерді түзет.` : `Тар жер - «${cut(rs[worst][0])}» (${pct(wv)}). Жалпы конверсия: ${pct(last / top)}.${what}`;
      tell();
      h.put("funnel", { st: rs });
      tried(ready() ? { rs, worst, wv, lost, lv, good } : null);
    };
    root.addEventListener("input", draw);
    add.addEventListener("click", () => { addRow("", ""); draw(); rows.lastChild.querySelector("input").focus(); });
    rows.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x")) { e.target.parentNode.remove(); draw(); } });
    draw();
  };

  // ================================================================ 9. Арналар (ICE)
  T.channels = (root, h) => {
    const saved = h.get("channels", null), names = (h.DATA.ch || []).map(([n]) => n);
    // Алғашқы бағалар сабақтың мысалымен үндес: чат 8, кездесу 7, жарнама 5
    const first = [[5, 7, 8], [7, 8, 9], [5, 5, 6], [5, 4, 6], [9, 6, 6], [6, 4, 5]];
    const base = grid(saved, "rows") || names.map((n, i) => [n, ...(first[i] || [5, 5, 5])]);
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Арналар кестесі"><table class="mk-tab mk-ice"><thead><tr><th scope="col">Арна</th><th scope="col">Әсері (I)</th><th scope="col">Сенімділік (C)</th><th scope="col">Оңайлығы (E)</th><th scope="col">ICE</th><th scope="col"><span class="mk-sr">Әрекет</span></th></tr></thead><tbody data-rows></tbody></table></div>
      <p><button type="button" class="btn secondary" data-add>Арна қосу</button></p><div class="mk-out" aria-live="polite"><p class="mk-score" data-top></p>${WARN}<h3>30 күндік жоспар</h3><ol class="mk-tips" data-o></ol></div>`;
    const tb = root.querySelector("[data-rows]"), add = root.querySelector("[data-add]"), KEYS = [["i", "әсері (I)"], ["c", "сенімділік (C)"], ["e", "оңайлығы (E)"]];
    const addRow = (n, ...v) => { const tr = document.createElement("tr"); tr.innerHTML = `<td><input data-n value="${h.esc(n)}" aria-label="Арнаның атауы" autocomplete="off"></td>${KEYS.map(([k], j) => `<td><input ${NUM} data-${k} value="${h.esc(show(v[j]))}"></td>`).join("")}<td data-ice ${MID}></td><td ${MID}>${DEL}</td>`; tb.appendChild(tr); };
    base.forEach((r) => addRow(...r));
    const tried = h.tries(root, "channels", [
      ["Тізімге өз өніміңе жарайтын екі жаңа арна қос, біреуі алғашқы екілікке кірсін.", (x) => { const own = x.rank.filter((r) => r[0].length >= 3 && !names.includes(r[0])); return own.length >= 2 && x.rank.slice(0, 2).some((r) => own.includes(r)); }, "Баға - болжам ғана: алғашқы 10 адамның жауабынан кейін үш санды қайта қой."],
      ["Екі арнаның ICE бағасы тең болсын, бірақ үш бағасының бірде-біреуі сәйкес келмесін.", (x) => x.rs.some((a, i) => x.rs.some((b, j) => j > i && Math.abs(a[1] + a[2] + a[3] - b[1] - b[2] - b[3]) < 1e-9 && a[1] !== b[1] && a[2] !== b[2] && a[3] !== b[3])), "Бірдей орташаның артында екі бөлек арна тұр: бірі оңай, бірі әсерлі. Қазір қайсысы керегін өзің шешесің."],
      ["Бір арнаның әсері 10 болсын, бірақ ол алғашқы үштікке де кірмесін.", (x) => x.rs.some((a) => a[1] === 10 && x.rs.filter((b) => b[1] + b[2] + b[3] > a[1] + a[2] + a[3] + 1e-9).length >= 3), "Әсер - үш бағаның бірі ғана: сенім мен оңайлық төмен болса, «зор» арна да артта қалады."],
    ]);
    const draw = () => {
      const { rd, tell, ready } = reader(root), all = [...tb.querySelectorAll("tr")];
      const rs = all.map((tr) => {
        const n = tr.querySelector("[data-n]").value.trim(), t = n || "Жаңа арна";
        const r = [n, ...KEYS.map(([k, l]) => { const inp = tr.querySelector(`[data-${k}]`); inp.setAttribute("aria-label", `${t}: ${l}`); return rd(inp, `${cut(t)}: ${l}`, { min: 1, max: 10, def: 5, eg: "7" }); })];
        tr.querySelector(".mk-x").setAttribute("aria-label", `${t}: өшіру`);
        tr.querySelector("[data-ice]").textContent = ((r[1] + r[2] + r[3]) / 3).toFixed(1).replace(".", ",");
        return r;
      });
      off(add, all.length >= 15, "Арна қосу", "Ең көбі 15 арна");
      const rank = rs.filter((r) => r[0]).map((r) => [r[0], (r[1] + r[2] + r[3]) / 3]).sort((a, b) => b[1] - a[1]), [a, b, c] = rank, tie = b && c && Math.abs(b[1] - c[1]) < 1e-9;
      root.querySelector("[data-top]").textContent = !a ? "" : !b ? `Әзірге бір-ақ арна бар: «${cut(a[0])}». Салыстыру үшін тағы біреуін қос.`
        : `Алғашқы екеуі: «${cut(a[0])}» (${dec(a[1])}) және «${cut(b[0])}» (${dec(b[1])}).${tie ? ` «${cut(c[0])}» де екіншімен тең: қайсысы қазір оңай, содан баста.` : ""}`;
      root.querySelector("[data-o]").innerHTML = a ? list([
        `1-апта: «${cut(a[0])}» - алғашқы 10 адамға жеке жаз не кездес, әр жауапты журналға түсір.`,
        `2-апта: «${cut(a[0])}» - жұмыс істегенін қайтала, істемегенін өзгерт; ${b ? `«${cut(b[0])}» арнасында бірінші сынақ.` : "екінші арна таңда."}`,
        `3-апта: ${b ? `«${cut(b[0])}»` : "екінші арна"} - 10 адамға жет; екі арнаның нәтижесін (CAC мен конверсия) салыстыр.`,
        "4-апта: жақсырақ арнаға күшті жина, нашарын тоқтат. Келесі айдың мақсатын санмен жаз.",
      ], h) : "<li>Арналарды жаз және бағала.</li>";
      tell();
      h.put("channels", { rows: rs, top: rank.slice(0, 2).map((r) => r[0]) });
      tried(ready() ? { rs: rs.filter((r) => r[0]), rank } : null);
    };
    root.addEventListener("input", draw);
    add.addEventListener("click", () => { addRow("", 5, 5, 5); draw(); tb.lastChild.querySelector("input").focus(); });
    tb.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x")) { e.target.closest("tr").remove(); draw(); } });
    draw();
  };

  // ================================================================ 10. 24 айлық қаржы жоспары
  function simulate(cash, cost, rev0, g, months) {
    const rows = []; let c = cash, rev = rev0, runway = null, be = null;
    for (let m = 1; m <= months; m++) {
      const net = rev - cost; c += net;
      rows.push([m, rev, cost, net, c]);
      if (be === null && rev >= cost) be = m;
      if (runway === null && c < 0) runway = m - 1;
      rev *= 1 + g;
    }
    return { rows, runway, be };
  }
  T.runway = (root, h) => {
    const saved = h.get("runway", null);
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("cash", "Қолдағы ақша, ₸", "400 000", "number")}${h.field("rev", "Бірінші айдың табысы, ₸", "30 000", "number")}${h.field("g", "Табыстың айлық өсуі, %", "15", "number")}</div>
      <h3>Айлық шығындар</h3><div data-rows></div><p><button type="button" class="btn secondary" data-add>Шығын қосу</button></p></div>
      <div class="mk-out" aria-live="polite"><div class="mk-kpis" data-k></div><p class="mk-score" data-n></p><ul class="mk-tips" data-sc></ul>${WARN}</div></div>
      <details class="mk-det"><summary>24 айлық кесте (негізгі болжам)</summary><div class="mk-tw" tabindex="0" role="region" aria-label="24 айлық кесте"><table class="mk-tab"><thead><tr><th scope="col">Ай</th><th scope="col">Табыс, ₸</th><th scope="col">Шығын, ₸</th><th scope="col">Таза, ₸</th><th scope="col">Қалдық, ₸</th></tr></thead><tbody data-t></tbody></table></div></details>`;
    const rows = root.querySelector("[data-rows]"), top = root.querySelector(".mk-row");
    const addRow = (n, a) => { const d = document.createElement("div"); d.className = "mk-row mk-task"; d.innerHTML = `<label class="mk-f" ${W1}><span>Шығын</span><input data-cn value="${h.esc(n || "")}" autocomplete="off"></label><label class="mk-f mk-f-s" ${W2}><span>₸ / ай</span><input data-ca ${NUM} value="${h.esc(typeof a === "number" ? dec(a, 2) : show(a))}"></label>${DEL}`; rows.appendChild(d); };
    (grid(saved, "costs") || COSTS).forEach((r) => addRow(...r));
    h.fillForm(top, start(saved, EXN.runway));
    const tried = h.tries(root, "runway", [
      ["Шығын 45 000 ₸, бірінші табыс 30 000 ₸. Тек өсуді өзгертіп, шығынсыздықты бір жылдан кейінге ығыстыр.", (x) => x.cost === 45000 && x.rev === 30000 && (x.be > 12 || (x.be === null && x.g > 0)), "Өсу 15% емес, 3% болса, 4-айдың орнына 15-ай шығады: шағын айырма ай сайын жинала береді."],
      ["Бірінші табыс 30 000 ₸, өсу 5% болсын. Шығынды қысқартып, шығынсыздықты 4-айға қайтар.", (x) => Math.abs(x.g - .05) < 1e-9 && x.rev === 30000 && x.cost > 0 && x.be && x.be <= 4, "Айына 10 300 ₸-дей үнемдеудің өзі жетеді: ол өсудің үш есе баяулағанын жапты."],
      ["Табыс шығынды бәрібір қуып жететін, бірақ ақша одан бұрын бітетін жоспар құр.", (x) => x.be > 1 && x.runway !== null && x.runway < x.be, "Өсіп тұрған бизнес те ақшасыз тоқтай алады: шығынсыздыққа дейінгі ақша алдын ала керек."],
    ]);
    const draw = () => {
      const { rd, tell, ready } = reader(root), v = h.readForm(top), M = { money: true, eg: "30 000" }, f = (k) => top.querySelector(`[name=${k}]`);
      const cash = rd(f("cash"), "Қолдағы ақша", M), rev = rd(f("rev"), "Бірінші айдың табысы", M), g = rd(f("g"), "Табыстың айлық өсуі, %", { min: -100, max: 100, eg: "15" }) / 100;
      const costs = [...rows.querySelectorAll(".mk-task")].map((r) => {
        const n = r.querySelector("[data-cn]").value.trim();
        r.querySelector(".mk-x").setAttribute("aria-label", `${n || "Атаусыз шығын"}: өшіру`);
        return [n, rd(r.querySelector("[data-ca]"), n || "Шығын", { ...M, opt: !n })];
      }).filter(([n, a]) => n || a);
      const cost = costs.reduce((s, [, a]) => s + a, 0);
      const base = simulate(cash, cost, rev, g, 24);
      const rw = (r) => r === null ? "24 айдан ұзақ" : `${r} ай`;
      root.querySelector("[data-k]").innerHTML = [["Айлық шығын", `${fmt(cost)} ₸`], ["Бірінші айдың таза шығыны", `${fmt(Math.max(0, cost - rev))} ₸`], ["Runway", cost ? rw(base.runway) : "-"],
        ["Шығынсыздық айы", !cost ? "-" : base.be ? `${base.be}-ай` : "24 айда жоқ"]].map(([t, x]) => `<p><span>${t}</span><b>${x}</b></p>`).join("");
      const low = base.rows.reduce((a, b) => b[4] < a[4] ? b : a), end = base.rows[23][4];
      root.querySelector("[data-n]").textContent = !cost ? "Айлық шығынды жаз: шығынсыз бизнес болмайды." : low[4] < 0 ? `Бұл жоспарға ақша жетпейді: ${low[0]}-айда қалдық ${fmt(low[4])} ₸ болады. Не шығынды қысқарт, не осынша ақшаны алдын ала тап.`
        : low[4] >= cash ? "Табыс бірінші айдан шығынды жабады: қолдағы ақшаға қол тимейді." : low[0] < 24 ? `Ақша жетеді. Ең аз қалдық ${low[0]}-айда: ${fmt(low[4])} ₸. Одан кейін ол қайта өседі.` : `24 айға жетеді, бірақ қалдық ${base.be ? "соңына қарай" : "ай сайын"} азаяды: соңында ${fmt(end)} ₸.`;
      const step = Math.abs(g) / 2;   // өсу теріс болса да, «Сақ» нұсқа негізгіден нашар болып қалады
      const sc = (g ? [["Сақ", g - step], ["Негізгі", g], ["Сәтті", g + step]] : [["Негізгі", 0]]).map(([n, gg]) => { const s = simulate(cash, cost, rev, Math.max(-1, gg), 24); return `${n} (өсу ${pct(Math.max(-1, gg))}): шығынсыздық ${s.be ? `${s.be}-айда` : "24 айда жоқ"}, runway ${rw(s.runway)}`; });
      if (!g) sc.push("Өсу 0%: сақ пен сәтті нұсқа шығу үшін өсуді болжап жаз.");
      if (g < 0 && base.be) sc.push("Табыс азайып барады: бастапқы айлардағы шығынсыздық ұзаққа бармайды.");
      if (base.runway !== null && base.runway < 6) sc.push("Runway 6 айдан аз: шығынды азайту не қаржы іздеу туралы шешім бүгін керек.");
      root.querySelector("[data-sc]").innerHTML = cost ? list(sc, h) : "";
      root.querySelector("[data-t]").innerHTML = base.rows.map(([m, r, c, n, b]) => `<tr${b < 0 ? ' class="is-neg"' : ""}><th scope="row">${m}</th><td>${fmt(r)}</td><td>${fmt(c)}</td><td>${fmt(n)}</td><td>${fmt(b)}</td></tr>`).join("");
      tell();
      h.put("runway", { ...v, costs, cost, be: base.be, runway: base.runway });
      tried(ready() ? { cash, rev, g, cost, be: base.be, runway: base.runway } : null);
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-add]").addEventListener("click", () => { addRow("", ""); draw(); rows.lastChild.querySelector("input").focus(); });
    rows.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x")) { e.target.parentNode.remove(); draw(); } });
    draw();
  };

  // ================================================================ 11. Питч
  T.pitch = (root, h) => {
    const sl = h.DATA.slides || [], X = EX.pitch;
    root.innerHTML = `<div class="mk-grid2"><div>${SAMPLE}${sl.map(([k, t, tip], i) => h.field(k, `${i + 1}. ${t}`, tip, "area")).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-note" data-n></p><pre class="mk-pre" data-o tabindex="0" role="region" aria-label="Питчтің мәтіні"></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    h.fillForm(root, h.get("pitch", null)); grow(root);
    const tried = h.tries(root, "pitch", [
      ["«Сұрау» мен «Бизнес-модельді» инвесторға емес, мектеп директорына айтатындай етіп қайта жаз.", (x) => /директор|мектеп/i.test(x.v.ask) && tidy(x.v.ask) !== X.ask && tidy(x.v.model) !== X.model && tidy(x.v.ask).length >= 15 && tidy(x.v.model).length >= 15, "Директорға қаражат емес, пилоттың шарты мен бағасы маңызды: тыңдаушы ауысса, сұрау да ауысады."],
      ["Он слайдты теңестір: ең ұзыны ең қысқасынан екі еседен артық ұзын болмасын.", (x) => x.filled === 10 && x.max <= 2 * x.min, "Тең бөлінген питчте бірде-бір бөлім басқасының уақытын жеп қоймайды."],
      ["Он слайдтың бәрін толық қалдырып, бүкіл питчті бір минутқа сыйғыз.", (x) => x.filled === 10 && x.sec <= 60, "Бір минуттық нұсқа дәлізде кездескен адамға керек. Қай сөзді қиғаның өзіңе не маңызды екенін көрсетеді."],
    ]);
    const md = (v) => sl.map(([k, t], i) => `${i + 1}. ${t}\n${(v[k] || "").trim() || "..."}`).join("\n\n");
    const draw = () => {
      const v = h.readForm(root), filled = sl.filter(([k]) => (v[k] || "").trim().length >= 15).length, ex = swap(v);
      const by = sl.map(([k, t]) => [t, words(v[k])]).sort((a, b) => b[1] - a[1]), w = by.reduce((s, x) => s + x[1], 0), sec = Math.round(w / 130 * 60), some = by.filter((x) => x[1]);
      const warn = w > 400 ? " Үш минуттан ұзақ: әр слайдта бір ой қалдыр." : "";
      const tr = (v.traction || "").trim() && !/\d/.test(v.traction) ? " «Нәтиже» слайдында сан жоқ." : "";
      root.querySelector("[data-s]").innerHTML = `<b>${filled} / ${sl.length}</b> слайд толтырылды · ${fmt(w)} сөз ≈ ${Math.floor(sec / 60)} мин ${sec % 60} с.${h.esc(warn + tr)}`;
      root.querySelector("[data-n]").textContent = !w ? "Әр слайдқа бір-екі сөйлем жазсаң, дайын мәтін мен оны айтуға кететін уақыт осында шығады." : (ex ? "Бұл - сабақтың шартты мысалы: өз жобаңмен ауыстыр. " : "")
        + (some.length > 1 ? `Ең ұзын слайд - «${some[0][0]}» (${some[0][1]} сөз), ең қысқасы - «${some[some.length - 1][0]}» (${some[some.length - 1][1]} сөз).` : "");
      root.querySelector("[data-o]").textContent = md(v);
      h.put("pitch", { ...v, filled, words: w });
      tried({ v, filled, sec, max: by[0] ? by[0][1] : 0, min: by.length ? by[by.length - 1][1] : 0 });
    };
    const swap = sampler(root, h, X, draw);
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => md(h.readForm(root)));
    draw();
  };

  // ================================================================ 12. Үлестің бастапқы есебі
  T.equity = (root, h) => {
    const saved = h.get("equity", null), MAX = 6;
    const def = [["Әлия", 15, 3, 2, 0], ["Дәулет", 10, 2, 2, 0], ["Ержан", 15, 3, 2, 0]];
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Үлестер кестесі"><table class="mk-tab mk-eq"><thead><tr><th scope="col">Аты</th><th scope="col">Сағат / апта</th><th scope="col">Рөлдің салмағы (1-3)</th><th scope="col">Тәуекел (1-3)</th><th scope="col">Салған ақшасы, ₸</th><th scope="col">Үлес</th><th scope="col"><span class="mk-sr">Әрекет</span></th></tr></thead><tbody data-rows></tbody></table></div>
      <p><button type="button" class="btn secondary" data-add>Адам қосу</button></p>
      <div class="mk-out" aria-live="polite"><div class="mk-eqbar" data-bar aria-hidden="true"></div><p class="sr-only" data-sr></p><p class="mk-score" data-top></p>${WARN}<p class="mk-note">Есеп: уақыт (аптасына сағат, ең көбі 40) + рөл × 10 + тәуекел × 5 + салған ақшасының үлесі × 30 ұпай. Бұл - әңгіменің басы, заңгерлік кеңес емес.
        Үлеске әдетте vesting қолданылады: мысалы, төрт жыл бойы біртіндеп, бірінші жыл толмай ештеңе берілмейді (cliff).</p></div>`;
    const tb = root.querySelector("[data-rows]"), add = root.querySelector("[data-add]");
    const KEYS = [["h", "аптасына сағат", { max: 40, eg: "15" }], ["ro", "рөлдің салмағы", { min: 1, max: 3, def: 1, eg: "2" }], ["ri", "тәуекел", { min: 1, max: 3, def: 1, eg: "2" }], ["m", "салған ақшасы", { money: true, eg: "100 000", opt: true }]];
    const addRow = (n, ...v) => { if (tb.children.length >= MAX) return; const tr = document.createElement("tr"); tr.innerHTML = `<td><input data-n value="${h.esc(n)}" aria-label="Аты" autocomplete="off"></td>${KEYS.map(([k], j) => `<td><input ${NUM} data-${k} value="${h.esc(k === "m" && typeof v[j] === "number" ? dec(v[j], 2) : show(v[j]))}"></td>`).join("")}<td data-p ${MID}></td><td ${MID}>${DEL}</td>`; tb.appendChild(tr); };
    (grid(saved, "rows") || def).forEach((r) => addRow(...r));
    const COL = ["#b45309", "#047857", "#1d4ed8", "#be185d", "#6d28d9", "#0e7490"];
    const tried = h.tries(root, "equity", [
      ["Апталық сағаттары бірдей болмасын (айырма кемінде 4 сағат), бірақ үшеуінің үлесі тең шықсын.", (x) => x.rs.length >= 3 && Math.max(...x.rs.map((r) => r[1])) - Math.min(...x.rs.map((r) => r[1])) >= 4 && Math.max(...x.share) - Math.min(...x.share) <= .01, "Аз уақыт беретін адамның үлесін рөлі, тәуекелі не ақшасы теңестірді: тең үлестің де себебі болуы керек."],
      ["Төртінші адам қос, бірақ оның үлесі 10%-дан аспасын.", (x) => x.rs.length >= 4 && x.share[x.share.length - 1] <= .1 + 1e-9, "Рөл мен тәуекелдің ең төменгі бағасы да 15 ұпай береді: формула нөлден басталмайды, оны команда түзетеді."],
      ["Бір ғана адам 1 000 ₸ салсын да, соның арқасында 40%-дан көп үлес алсын.", (x) => { const g = x.rs.map((r, i) => [r[4], x.share[i]]).filter((r) => r[0] > 0); return g.length === 1 && g[0][0] <= 1000 && g[0][1] > .4 && x.bare[x.rs.findIndex((r) => r[4] > 0)] <= .4; }, "Формула соманы емес, салымдағы үлесті қарайды: жалғыз салушыға 1 000 ₸ те, 1 000 000 ₸ те 30 ұпай береді."],
    ]);
    const draw = () => {
      const { rd, tell, ready } = reader(root), all = [...tb.querySelectorAll("tr")];
      const rs = all.map((tr, i) => {
        const n = tr.querySelector("[data-n]").value.trim(), t = n || `${i + 1}-адам`, del = tr.querySelector(".mk-x");
        del.setAttribute("aria-label", `${t}: өшіру`); off(del, all.length < 2);
        return [n || "Адам", ...KEYS.map(([k, l, o]) => { const inp = tr.querySelector(`[data-${k}]`); inp.setAttribute("aria-label", `${t}: ${l}`); return rd(inp, `${cut(t)}: ${l}`, o); })];
      });
      off(add, all.length >= MAX, "Адам қосу", `Ең көбі ${MAX} адам`);
      const money = rs.reduce((s, r) => s + r[4], 0);
      const part = rs.map((r) => [r[1], r[2] * 10, r[3] * 5, money ? 30 * r[4] / money : 0]), pts = part.map((p) => p.reduce((a, b) => a + b, 0));
      const tot = pts.reduce((s, x) => s + x, 0) || 1;
      const share = pts.map((p) => p / tot);
      [...tb.querySelectorAll("[data-p]")].forEach((td, i) => { td.textContent = pct(share[i]); });
      root.querySelector("[data-bar]").innerHTML = share.map((s, i) => `<i style="flex-grow:${s};flex-basis:0;background:${COL[i % COL.length]}" title="${h.esc(rs[i][0])}"><span>${h.esc(rs[i][0].length > 14 ? rs[i][0].slice(0, 13) + "..." : rs[i][0])} ${pct(s)}</span></i>`).join("");
      root.querySelector("[data-sr]").textContent = share.map((s, i) => `${rs[i][0]} ${pct(s)}`).join(", ");
      const hi = Math.max(...share), lo = Math.min(...share), who = (x) => rs.filter((r, i) => Math.abs(share[i] - x) < 1e-9).map((r) => r[0].slice(0, 40)).join(", ");
      const a = part[share.indexOf(hi)], b = part[share.indexOf(lo)], gap = a.map((x, i) => x - b[i]), why = ["уақыт", "рөлдің салмағы", "тәуекел", "салған ақша"][gap.indexOf(Math.max(...gap))];
      root.querySelector("[data-top]").textContent = rs.length < 2 ? "Үлесті бөлісетін тағы бір адам қос." : hi - lo <= .01 ? "Үлес іс жүзінде тең. Неге тең екенін ашық айтып, жазып қойыңдар."
        : `Ең үлкен үлес: ${who(hi)} (${pct(hi)}), ең кішісі: ${who(lo)} (${pct(lo)}). Айырмаға ең көп әсер еткені - ${why}.${hi > .5 ? " Бір адамда жартысынан көп: дауысқа салғанда ол жалғыз өзі шеше алады." : ""}`;
      tell();
      h.put("equity", { rows: rs, share: share.map((s) => Math.round(s * 1000) / 10) });
      tried(ready() ? { rs, share, bare: part.map((q) => (q[0] + q[1] + q[2]) / (tot - (money ? 30 : 0))) } : null);
    };
    root.addEventListener("input", draw);
    add.addEventListener("click", () => { addRow("", 10, 2, 2, 0); draw(); tb.lastChild.querySelector("input").focus(); });
    tb.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x") && tb.children.length > 1) { e.target.closest("tr").remove(); draw(); } });
    draw();
  };

  ["problem", "cust", "vp", "canvas", "price", "unit", "mvp", "funnel", "channels", "runway", "pitch", "equity"].forEach((k) => { const f = T[k]; T[k] = (root, h) => f(root, guard(root, h)); });

  // ================================================================ «Іске қосуға дайын пакет»: сабақтың дайын мысалы есепке кірмейді, оқушының өз дерегі керек
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    problem: (s) => ((s.problem || {}).score || 0) >= 4 && !same(s.problem, EX.problem),
    cust: (s) => (s.cust || []).length >= 10,
    canvas: (s) => ((s.canvas || {}).filled || 0) >= 9 && !same(s.canvas, EX.canvas),
    unit: (s) => ((s.unit || {}).ltv || 0) > 0 && num((s.unit || {}).cac, 0) > 0 && !same(s.unit, EXN.unit),
    runway: (s) => ((s.runway || {}).cost || 0) > 0 && num((s.runway || {}).cash, 0) > 0 && !sameRun(s.runway),
    pitch: (s) => ((s.pitch || {}).filled || 0) >= 8 && !same(s.pitch, EX.pitch),
  });
  window.AO17Business = { simulate };   // тесттер үшін
})();
