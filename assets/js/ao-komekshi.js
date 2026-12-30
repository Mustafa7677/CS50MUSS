/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Мұғалімнің көмекшісі» (komekshi.html): сайттың тест банкінен (assets/data/quiz.js, 2000-нан астам сұрақ) басып шығаруға дайын құжаттар.
   Төрт құжат: жұмыс парағы (жауап кілтімен), шығу парағы (бір A4-ке екеу), екі нұсқалы бақылау жұмысы (A/B: сұрақ пен жауап реті әртүрлі)
   және қысқа мерзімді жоспар (ҚМЖ: сабақтың кезеңдері, уақыты, мұғалім мен оқушының әрекеті, бағалау, саралау, рефлексия).
   Академия сабақтары да осында: дерегі academy/<академия>/plan.js файлынан (tools/academy/wingplan.py), таңдалғанда ғана жүктеледі. Олардың жоспары
   45 не 20 минутқа сабақтың өз мақсатынан, фильмінен, комиксінен, жағдаятынан, ойынынан, құралынан және тестінен құралады; уақытын «Тақта режимімен»
   бір есеп бөледі (ao-wings-class.js: schedule), сондықтан қағаздағы жоспар проектордағы слайдпен сәйкес. Форматы жоқ сабақта - мақсат, құрал, тест.
   Мекенжай: komekshi.html?lesson=business/b01 (не &min=20) - сол сабақтың жоспары бірден ашылады.
   ЖИ де, сервер де жоқ: сұрақтар банктен тұқымды кездейсоқ санмен (mulberry32) таңдалады, сондықтан бір нөмір - бір құжат.
   Мұғалімнің мектебі, сыныбы мен аты тек осы құрылғыда сақталады: localStorage «ao17:komekshi». */
(function () {
  "use strict";
  const W = typeof window !== "undefined" ? window : globalThis;   // node --test (tests/academy/komekshi.test.js)
  const KEY = "ao17:komekshi";
  const COURSES = [["x", "CS50x (информатика)"], ["python", "Python"], ["sql", "SQL"], ["ai", "ЖИ (CS50 AI)"], ["web", "Веб"], ["cpp", "C++"], ["java", "Java"], ["en", "Ағылшын тілі"], ["math", "Математика"]];
  const KINDS = [["work", "Жұмыс парағы"], ["exit", "Шығу парағы"], ["test", "Бақылау жұмысы: 2 нұсқа"], ["plan", "ҚМЖ: сабақ жоспары"]];
  const LET = ["A", "B", "C", "D", "E", "F"];

  // ---------------------------------------------------------------- таза функциялар
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(arr, R) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const lectureOf = (q) => String(q.u || "").split("#")[0];
  // Банктің тақырыптары: курстағы лекциялар, банктегі ретімен (апта ретімен шығады)
  function topics(bank, course) {
    const out = [], seen = new Map();
    bank.forEach((q) => {
      if ((q.c || "x") !== course) return;
      const u = lectureOf(q);
      if (!seen.has(u)) { seen.set(u, { url: u, label: q.l, n: 0 }); out.push(seen.get(u)); }
      seen.get(u).n++;
    });
    return out;
  }
  // Жауаптың нұсқаларын араластырады, дұрыс жауаптың жаңа орнын сақтайды
  const mixOptions = (q, R) => {
    const order = shuffle(q.o.map((_, i) => i), R);
    return { q: q.q, o: order.map((i) => q.o[i]), a: order.indexOf(q.a), e: q.e, l: q.l, u: q.u };
  };
  // n сұрақ: таңдалған лекциялардан кезекпен (әр лекциядан тең), бір нөмір - бір таңдау
  function pick(bank, course, urls, n, seed) {
    const R = rng(seed), set = new Set(urls);
    const by = new Map();
    bank.forEach((q) => { if ((q.c || "x") === course && set.has(lectureOf(q))) { const u = lectureOf(q); if (!by.has(u)) by.set(u, []); by.get(u).push(q); } });
    const lists = urls.filter((u) => by.has(u)).map((u) => shuffle(by.get(u), R));
    const out = [];
    for (let k = 0; out.length < n && lists.some((l) => k < l.length); k++) lists.forEach((l) => { if (out.length < n && l[k]) out.push(l[k]); });
    return out.map((q) => mixOptions(q, R));
  }
  // Екі нұсқа: бір сұрақтар, бірақ реті мен жауап реті басқа (көшіруге кедергі)
  function variants(qs, seed) {
    const R = rng(seed + 7919);
    return { A: qs, B: shuffle(qs, R).map((q) => mixOptions(q, R)) };
  }
  const keyOf = (qs) => qs.map((q, i) => `${i + 1}${LET[q.a]}`).join("  ");
  // ҚМЖ: Қазақстан мектебінің қысқа мерзімді жоспарының бөлімдері; уақыт 45 минутқа келтіріледі
  function lessonPlan(meta, qs, minutes) {
    const T = Math.max(30, Math.min(90, minutes || 45));
    const parts = [["Ұйымдастыру, мақсатпен таныстыру", 0.07], ["Алдыңғы білімді еске түсіру", 0.11], ["Жаңа тақырып", 0.33], ["Практикалық жұмыс", 0.27], ["Бағалау", 0.13], ["Рефлексия", 0.09]];
    let left = T;
    const time = parts.map(([, p], i) => { const m = i === parts.length - 1 ? left : Math.max(2, Math.round(T * p)); left -= m; return m; });
    const topicsList = (meta.topics || []).map((t) => t.t || t).filter(Boolean);
    const first = qs.slice(0, 2), rest = qs.slice(2);
    return {
      title: meta.title || meta.label || "", minutes: T,
      goals: [`«${meta.title || meta.label}» тақырыбының негізгі ұғымдарын түсіндіре алады`, topicsList.length ? `${topicsList.slice(0, 3).join(", ")} ұғымдарын мысалмен қолданады` : "Жаңа ұғымдарды мысалмен қолданады", "Өз білімін тест арқылы тексеріп, қатесін түсіндіреді"],
      criteria: ["Ұғымды өз сөзімен анықтайды", "Мысал келтіреді не есепті шығарады", `Тест сұрақтарының кемінде ${Math.max(1, Math.ceil(qs.length * 0.7))}-ін дұрыс орындайды`],
      terms: topicsList.slice(0, 6),
      stages: [
        [parts[0][0], time[0], "Сәлемдесу, сабақтың мақсаты мен бағалау критерийлерін тақтаға жазу.", "Мақсатты оқып, дәптерге жазады.", "", ""],
        [parts[1][0], time[1], "Алдыңғы сабақ бойынша 2 сұрақ қою" + (first.length ? `: ${first.map((q) => strip(q.q)).join(" / ")}` : "."), "Жұппен талқылап, жауап береді.", "Ауызша кері байланыс", ""],
        [parts[2][0], time[2], topicsList.length ? `Тақырып бойынша түсіндіру: ${topicsList.join("; ")}.` : "Жаңа тақырыпты мысалмен түсіндіру.", "Тыңдайды, сұрақ қояды, мысалдарды дәптерге түсіреді.", "Сұрақ-жауап", meta.url ? `AO17 лекциясы: ${meta.url}` : ""],
        [parts[3][0], time[3], "Жұмыс парағын таратып, топпен не жеке орындауды ұйымдастыру; қиналған оқушыға көмектесу.", "Тапсырманы орындап, нәтижесін жұбымен салыстырады.", "Өзара бағалау", "AO17 жұмыс парағы"],
        [parts[4][0], time[4], `${rest.length || qs.length} сұрақты тест; жауап кілтімен тексеру.`, "Тестті орындап, қателерін талдайды.", "Критерий бойынша бағалау", ""],
        [parts[5][0], time[5], "«Бүгін не үйрендім, не қиын болды?» сұрағы, шығу парағы.", "Шығу парағын толтырады.", "Өзін-өзі бағалау", "AO17 шығу парағы"],
      ],
      diff: ["Қолдау: қиналған оқушыға жұмыс парағының алғашқы 3 сұрағы және түсіндірмесі бар мысал.", "Қосымша тапсырма: тез орындаған оқушы өз сұрағын құрастырып, жұбына береді."],
    };
  }
  // ---------------------------------------------------------------- академия сабағының жоспары
  /** Минуттарды салмақпен бөледі: қосындысы дәл total, әрқайсысы кемінде 1. */
  function split(parts, total) {
    const all = parts.reduce((s, p) => s + p[1], 0), out = parts.map(([k, w]) => [k, Math.max(1, Math.floor(total * w / all))]);
    let d = total - out.reduce((s, x) => s + x[1], 0);
    const by = parts.map(([, w], i) => [i, (total * w / all) % 1]).sort((a, b) => b[1] - a[1]);
    for (let i = 0; d > 0; i++, d--) out[by[i % by.length][0]][1]++;
    return out;
  }
  const mmss = (x) => { const s = Math.round(x); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const lessonUrl = (aid, L) => (L.lab ? `academy/3d/${L.lab}/${L.id}.html` : `academy/${aid}/${L.id}.html`);
  const up = (s) => s.slice(0, 1).toUpperCase() + s.slice(1);
  const dot = (s) => (/[.!?…]$/.test(s) ? s : s + ".");
  /** Академия тестін банктің пішініне келтіру: жұмыс парағы, шығу парағы, бақылау жұмысы сол күйі жасалады. */
  const bankOf = (L, url) => L.q.concat((L.w && L.w.q) || []).map((q) => ({ q: esc(q[0]), o: q[1].map(esc), a: q[2], e: esc(q[3]), u: url, l: L.t }));
  /** Сабақ жоспары: {title, goal, crit, mat, terms, rows: [[қадам, мин, мұғалім, оқушы, сұрақ]], easy, hard, home, exit, keys}. C - window.AO17Class (уақыт бөлу). */
  function wingPlan(aid, L, minutes, C) {
    const T = minutes === 20 ? 20 : 45, w = L.w, tool = L.tool[0], rows = [], mat = [], easy = [], hard = [], home = [];
    const row = (n, m, te, st, q) => rows.push([n, m, te, st, q || ""]);
    let ex;
    if (w && C) {
      const have = C.ORDER.filter((k) => (k === "fig" ? w.fig : k === "tool" ? tool : true)), claim = w.x.find((x) => !x[1]);
      const plan = C.schedule(C.picks(have, T), T, w.f[1]);
      ex = w.q.slice(0, 3).map((q, i) => { const ix = C.order(q[1], "deep" + i, aid, L.id); return [q[0], ix.map((j) => q[1][j]), ix.indexOf(q[2]), q[3]]; });   // әріптері тақтадағымен бірдей
      const D = {
        start: () => ["Кіріспе", `Мақсатты оқыт. ${claim ? `Мына сөйлемді тақтаға шығар: «${claim[0]}» Келісетіндер мен келіспейтіндерді санап, жазып қой. Дұрысын айтпа.` : "Тақырып туралы не білетінін сұра."}`, "Қол көтереді, екі-үш оқушы себебін айтады.", claim ? "Неге келісесің? Өміріңнен мысал бар ма?" : "Бұл тақырып саған қай жерде кездесті?"],
        film: () => ["Фильм", `«${w.f[0]}», ${mmss(w.f[1])}${w.f[2] ? "" : ", дыбыссыз, мәтінімен"}. ${w.f[3] ? "Ортасында фильм өзі тоқтап сұрақ қояды: жауабын алдымен сыныптан ал." : "Көріп болған соң бір сөйлеммен қорыт."}`, "Болжам айтады, сосын фильмнің жауабымен салыстырады.", w.f[3] || "Фильмнің басты ойын бір сөйлеммен айтшы."],
        comic: () => ["Комикс", `«${up(w.c[0])}», ${w.c[1]} кадр. Рөлге бөліп оқыт, соңғы кадрдың алдында тоқта.`, "Рөлмен оқиды, соңғы кадрдағы сөзді өздері ойлап табады.", "Осы жерде не дер едің?"],
        fig: () => ["Сызба", "Сабақтың басты сызбасын көрсет, түсіндірмесін бірден ашпа.", "Сызбаны бір сөйлеммен оқиды.", "Сызбадан не байқадың?"],
        case: () => ["Жағдаят", `«${up(w.s[0])}», ${w.s[2]} шешім. Сыныпты 4-5 адамнан бөл. Рөлі: ${w.s[1]}`, "Топпен талқылап, әр шешімге қол көтереді, салдарын бірге оқиды.", w.s[3]],
        model: () => ["Үлгі", `${dot(up(w.m[0]))} ${w.m[1]} үзіндісін кезекпен көрсет, түсіндірмесін кейін аш.`, "Әр үзіндінің неге солай жазылғанын айтады.", "Мұны алып тастасақ, не жоғалады?"],
        tool: () => ["Құрал", `${up(dot(tool))} ${L.tool[1]}`, "Өз дерегін айтып, нәтижесін болжайды.", "Қай санды өзгертсек, нәтиже бәрінен қатты өзгереді?"],
        game: () => ["Ойын", "«Арқан тарту»: екі топ бір экранда кезек-кезек жауап береді.", "Топ ақылдасады, жауабын бір адам айтады.", "Қай сұрақ екі топты да қинады?"],
        exit: () => ["Шығу сұрағы", "Үш сұрақ қой, әр нұсқаға көтерілген қолды сана. Дұрыс жауап бергені 60 пайызға жетпеген сұраққа қайта орал.", "Әр сұраққа жеке жауап береді.", "Сұрақтар мен кілті төменде."],
        end: () => ["Қорытынды", `${claim ? "Бастапқы сөйлемге қайта дауыс бергіз: пікір өзгерді ме? " : ""}Үй тапсырмасының QR-кодын көрсет.`, "Бір ойын жұбына айтады, QR-кодты сканерлейді.", w.t[0]],
      };
      plan.forEach(([k, m]) => { const x = D[k](); row(x[0], m, x[1], x[2], x[3]); });
      const on = plan.map((x) => x[0]);
      mat.push("Проектор не үлкен экран, бір ноутбук. Интернет жоқ болса, академияны алдын ала жүктеп ал");
      if (on.includes("film") && w.f[2]) mat.push("Дыбыс колонкасы");
      if (on.includes("case") || on.includes("model")) mat.push("Әр топқа бір парақ пен қалам");
      if (on.includes("tool")) mat.push(`Құрал: ${tool}`);
      else if (tool) hard.push(`Құрал: «${up(tool)}». Өз дерегімен есептеп, нәтижесін бір сөйлеммен түсіндірсін.`);
      easy.push(`Алдымен үш ұғымды бірге оқы: ${w.k.slice(0, 3).map((t) => t[0]).join(", ")}. Сосын жағдаяттың бірінші шешімін ғана талда.`, `Комиксті қайта оқып, ережесін өз сөзімен жазсын: «${w.c[2]}»`);
      hard.push(w.b[1] ? `Сабақтағы «Қатені тап» бөлімі: ${w.b[1]} қатені өзі тауып, түзетсін.` : "", w.n[0] ? `Есеп: ${w.n[0][0]} (жауабы ${w.n[0][1]} ${w.n[0][2]})` : "", w.l ? `Код зертханасы (${w.l === "sql" ? "SQL" : "Python"}): сабақ бетінде тексеруімен.` : "");
      home.push(`Фильмді қайта көріп, ${L.q.length} сұрақтық тестті тапсыру.`, `Үйдегі бір адамға түсіндіру: ${w.t[0]}`);
    } else {
      const parts = T === 20 ? [["start", 3], ["read", 5], ["tool", 6], ["exit", 4], ["end", 2]] : [["start", 5], ["read", 11], ["tool", 13], ["pair", 7], ["exit", 6], ["end", 3]];
      const use = L.q.length ? parts : parts.filter((x) => x[0] !== "exit"), ask = L.q[0] ? L.q[0][0] : `Бұл тақырыптан не күтесің?`;
      ex = L.q.slice(0, 3);
      const D = {
        start: ["Кіріспе", `Мақсатты оқыт: ${dot(L.goal)}${L.q[0] ? " Бір сұрақ қойып, жауаптарды санап ал, дұрысын айтпа." : ""}`, "Болжамын айтады.", ask],
        read: ["Түсіндіру", "Сабақ бетін экранға шығарып, бөлім-бөліммен оқы. Әр бөлімнен кейін бір оқушы өз сөзімен қайталасын.", "Тыңдайды, бір сөйлемдік жазба жүргізеді.", "Мұны көршіңе қалай түсіндірер едің?"],
        tool: [L.lab ? "3D зертхана" : "Құрал", `${L.lab ? `Моделін экранда қозғап көрсет. Тапсырмалары: ${L.ck.slice(0, 3).join("; ")}.` : dot(up(tool)) + (L.tool[1] ? " " + L.tool[1] : "")}`, "Нәтижесін алдымен болжайды, сосын тексереді.", "Болжамың мен нәтиже неге бөлек шықты?"],
        pair: ["Жұптық жұмыс", L.ck.length && !L.lab ? `Жұппен орындасын: ${L.ck.slice(0, 3).join("; ")}.` : "Әр жұп сабақтан бір сұрақ құрап, келесі жұпқа берсін.", "Жұппен жұмыс істеп, нәтижесін салыстырады.", "Көршіңнің жауабынан не өзгертер едің?"],
        exit: ["Шығу сұрағы", "Үш сұраққа қол көтеріп жауап алып, қатесін бірге талда.", "Әр сұраққа жеке жауап береді.", "Сұрақтар мен кілті төменде."],
        end: ["Қорытынды", "Үй тапсырмасының QR-кодын көрсет.", "Бүгінгі бір ойын жұбына айтады.", "Бүгін қай ойың өзгерді?"],
      };
      split(use, T).forEach(([k, m]) => row(D[k][0], m, D[k][1], D[k][2], D[k][3]));
      mat.push("Проектор не үлкен экран, бір ноутбук. Интернет жоқ болса, академияны алдын ала жүктеп ал", "Оқушыға дәптер");
      easy.push(L.ck[0] ? `Бір ғана тапсырмаға тоқтасын: ${dot(L.ck[0])}` : "Сабақтың бірінші бөлімін жұппен қайта оқысын.", "Тестті бірге оқып, қате нұсқаны алып тастаудан бастасын.");
      hard.push(L.ck[1] ? `Өз бетімен: ${dot(L.ck[L.ck.length - 1])}` : "", "Сабақ бойынша үш жауабы бар өз сұрағын құрап, сыныпқа қойсын.");
      home.push(L.q.length ? `Сабақты қайта оқып, ${L.q.length} сұрақтық тестті тапсыру.` : "Сабақты қайта оқып, бекеттерін аяқтау.");
    }
    return { title: L.t, en: L.en, minutes: T, goal: L.goal, crit: L.ck.slice(0, 3), mat, terms: w ? w.k.slice(0, 5).map((t) => [t[0], t[1]]) : [], rows, easy: easy.filter(Boolean), hard: hard.filter(Boolean), home, exit: ex, url: lessonUrl(aid, L) };
  }
  const sheetHtml = (P, m, ac) => `<section class="km-page km-sheet" data-km-sheet><header><p class="km-school">${[m.school, m.cls ? m.cls + " сыныбы" : "", m.teacher, m.date].filter(Boolean).map(esc).join(" · ") || "Сынып: ____ Күні: ________"}</p>
      <h2>${esc(P.title)}</h2><p class="km-sub">${esc(ac)}, ${P.minutes} минуттық сабақ</p></header>
      <dl class="km-top"><div><dt>Мақсаты</dt><dd>${esc(P.goal)}</dd></div>${P.crit.length ? `<div><dt>Оқушы өзін тексереді</dt><dd><ul>${P.crit.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></dd></div>` : ""}
      <div><dt>Не керек</dt><dd><ul>${P.mat.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></dd></div>${P.terms.length ? `<div><dt>Ұғымдар</dt><dd>${P.terms.map((x) => `${esc(x[0])} <i lang="en">(${esc(x[1])})</i>`).join(", ")}</dd></div>` : ""}</dl>
      <table class="km-steps"><thead><tr><th scope="col">Қадам</th><th scope="col">Мұғалім</th><th scope="col">Оқушы</th><th scope="col">Қоятын сұрақ</th></tr></thead><tbody>${P.rows.map((x) => `<tr><th scope="row">${esc(x[0])}<small>${x[1]} мин</small></th><td data-l="Мұғалім">${esc(x[2])}</td><td data-l="Оқушы">${esc(x[3])}</td><td data-l="Қоятын сұрақ">${esc(x[4])}</td></tr>`).join("")}</tbody></table>
      <div class="km-diff"><section><h3>Жеңілірек</h3><ul>${P.easy.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section><section><h3>Күрделірек</h3><ul>${P.hard.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section></div>
      <div class="km-home"><div><h3>Үй тапсырмасы</h3><ul>${P.home.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div><div class="km-qr" data-km-qr contenteditable="false"></div></div>
      ${P.exit.length ? `<div class="km-keys"><h3>Шығу сұрақтары және кілті</h3><ol>${P.exit.map((q) => `<li><b>${esc(q[0])}</b> ${q[1].map((o, i) => `<span${i === q[2] ? ' class="ok"' : ""}>${LET[i]})&nbsp;${esc(o)}</span>`).join(" ")}<p>Кілті: ${LET[q[2]]}. ${esc(q[3])}</p></li>`).join("")}</ol></div>` : ""}</section>`;

  function strip(s) { return String(s || "").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); }
  // Банктің HTML-і: тек қарапайым белгілер қалады (code, b, i, em, strong, sup, sub, br, span); қалғаны мәтінге айналады
  const ALLOWED = /^(code|b|i|em|strong|sup|sub|br|span)$/;
  function safe(s) {
    return String(s == null ? "" : s).replace(/<\/?([a-zA-Z0-9]+)[^>]*>/g, (m, t) => (ALLOWED.test(t.toLowerCase()) ? `<${m[1] === "/" ? "/" : ""}${t.toLowerCase()}>` : esc(m)));
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  // ---------------------------------------------------------------- құжаттың HTML-і
  const headHtml = (m, title, extra) => `<header class="km-dh"><p class="km-school">${esc(m.school || "Мектеп")}${m.cls ? ` · ${esc(m.cls)}-сынып` : ""}${m.date ? ` · ${esc(m.date)}` : ""}</p>
    <h2>${esc(title)}</h2>${extra || ""}<p class="km-name">Оқушының аты-жөні: <span class="km-line"></span></p></header>`;
  const qsHtml = (qs) => `<ol class="km-qs">${qs.map((q) => `<li><p class="km-q">${safe(q.q)}</p><ol class="km-o" type="A">${q.o.map((o) => `<li>${safe(o)}</li>`).join("")}</ol></li>`).join("")}</ol>`;
  const keyHtml = (qs, title) => `<section class="km-page km-key"><h3>${esc(title)}</h3><p class="km-k">${esc(keyOf(qs))}</p>
    <ol class="km-ex">${qs.map((q) => `<li><b>${LET[q.a]}</b> ${safe(q.e)}</li>`).join("")}</ol></section>`;
  function render(kind, m, qs, meta, seed) {
    const topic = esc(meta.label || "");
    if (kind === "work") return `<section class="km-page">${headHtml(m, "Жұмыс парағы", `<p class="km-sub">${topic}</p>`)}${qsHtml(qs)}</section>${keyHtml(qs, `Жауап кілті (мұғалімге) · №${seed}`)}`;
    if (kind === "exit") {
      const one = `<div class="km-exit">${headHtml(m, "Шығу парағы", `<p class="km-sub">${topic}</p>`)}${qsHtml(qs.slice(0, 3))}
        <p class="km-open">Бүгін не түсіндім? <span class="km-line"></span><span class="km-line"></span></p>
        <p class="km-open">Не әлі қиын? <span class="km-line"></span></p><p class="km-conf">Өзіме баға: ☐ 1 ☐ 2 ☐ 3 ☐ 4 ☐ 5</p></div>`;
      return `<section class="km-page km-two">${one}<p class="km-cut" aria-hidden="true">✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -</p>${one}</section>${keyHtml(qs.slice(0, 3), `Жауап кілті (мұғалімге) · №${seed}`)}`;
    }
    if (kind === "test") {
      const v = variants(qs, seed);
      return ["A", "B"].map((k) => `<section class="km-page">${headHtml(m, `Бақылау жұмысы · ${k} нұсқа`, `<p class="km-sub">${topic}</p>`)}${qsHtml(v[k])}</section>`).join("")
        + keyHtml(v.A, `A нұсқасының кілті · №${seed}`) + keyHtml(v.B, `B нұсқасының кілті · №${seed}`);
    }
    const P = lessonPlan(meta, qs, m.minutes);
    const rows = P.stages.map(([s, t, te, st, ev, res]) => `<tr><th scope="row">${esc(s)}<small>${t} мин</small></th><td>${esc(te)}</td><td>${esc(st)}</td><td>${esc(ev)}</td><td>${esc(res)}</td></tr>`).join("");
    return `<section class="km-page km-plan"><h2>Қысқа мерзімді жоспар</h2>
      <table class="km-meta"><tbody><tr><th>Мектеп</th><td>${esc(m.school || "")}</td><th>Сынып</th><td>${esc(m.cls || "")}</td></tr>
      <tr><th>Педагог</th><td>${esc(m.teacher || "")}</td><th>Күні</th><td>${esc(m.date || "")}</td></tr>
      <tr><th>Сабақтың тақырыбы</th><td colspan="3">${esc(P.title)}</td></tr>
      <tr><th>Сабақтың мақсаты</th><td colspan="3"><ul>${P.goals.map((g) => `<li>${esc(g)}</li>`).join("")}</ul></td></tr>
      <tr><th>Бағалау критерийі</th><td colspan="3"><ul>${P.criteria.map((g) => `<li>${esc(g)}</li>`).join("")}</ul></td></tr>
      <tr><th>Негізгі терминдер</th><td colspan="3">${esc(P.terms.join(", ") || "-")}</td></tr></tbody></table>
      <h3>Сабақтың барысы (${P.minutes} минут)</h3>
      <table class="km-steps"><thead><tr><th scope="col">Кезең, уақыт</th><th scope="col">Педагогтің әрекеті</th><th scope="col">Оқушының әрекеті</th><th scope="col">Бағалау</th><th scope="col">Ресурстар</th></tr></thead><tbody>${rows}</tbody></table>
      <h3>Саралау</h3><ul>${P.diff.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
      <h3>Рефлексия (сабақтан кейін мұғалім толтырады)</h3><p>Мақсатқа жеттік пе? Не жақсы өтті? Келесі сабақта нені өзгертемін? <span class="km-line"></span><span class="km-line"></span></p></section>`
      + `<section class="km-page">${headHtml(m, "Сабақтағы тест", `<p class="km-sub">${topic}</p>`)}${qsHtml(qs)}</section>${keyHtml(qs, `Жауап кілті · №${seed}`)}`;
  }

  // ---------------------------------------------------------------- бет
  async function init(root) {
    const K = W.CS50KZ || {};
    const get = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
    const put = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* жеке режим */ } };
    const st = get();
    const form = root.querySelector(".km-form"), out = root.querySelector(".km-out"), msg = root.querySelector(".km-msg");
    const cs = form.querySelector("[name=course]"), tsel = form.querySelector("[name=topic]"), PLAN = {};
    const want = /^([a-z][a-z0-9]{1,15})\/([a-z][a-z0-9-]{1,47})$/.exec(new URLSearchParams(location.search).get("lesson") || ""), short = new URLSearchParams(location.search).get("min") === "20";
    try { if (!W.AO_CATALOG && K.loadScript) await K.loadScript("assets/js/ao-catalog.js"); } catch (e) { /* академиясыз да курстар қалады */ }
    const ACS = ((W.AO_CATALOG || {}).academies || []);
    cs.innerHTML = (ACS.length ? `<optgroup label="Академиялар">${ACS.map((a) => `<option value="a:${esc(a.id)}">${esc(a.kk)}</option>`).join("")}</optgroup>` : "") + `<optgroup label="Курстар">${COURSES.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("")}</optgroup>`;
    cs.value = "x";
    const aidOf = () => (cs.value.slice(0, 2) === "a:" ? cs.value.slice(2) : ""), kindOf = () => (form.querySelector("[name=kind]:checked") || {}).value || "work";
    const loadPlan = async (aid) => { if (!PLAN[aid]) { await K.loadScript(`academy/${aid}/plan.js`); PLAN[aid] = (W.AO17Plan || {})[aid]; } return PLAN[aid]; };
    form.querySelector(".km-kinds").innerHTML = KINDS.map(([v, t], i) => `<label class="km-kind"><input type="radio" name="kind" value="${v}"${i === 0 ? " checked" : ""}> <span>${esc(t)}</span></label>`).join("");
    ["school", "cls", "teacher", "course", "kind", "n", "minutes", "len"].forEach((k) => {
      if (st[k] == null) return;
      const f = form.querySelectorAll(`[name=${k}]`);
      f.forEach((x) => { if (x.type === "radio") x.checked = x.value === st[k]; else x.value = st[k]; });
    });
    if (want && ACS.some((a) => a.id === want[1] && a.lessons.some((L) => L.id === want[2]))) {
      cs.value = "a:" + want[1]; st.course = cs.value; st.topic = want[2];
      form.querySelector("[name=kind][value=plan]").checked = true; form.querySelector(`[name=len][value="${short ? 20 : 45}"]`).checked = true;
    }
    if (cs.selectedIndex < 0) cs.value = "x";
    try { if (!W.CS50KZ_QUIZ && K.loadScript) await K.loadScript("assets/data/quiz.js"); } catch (e) { /* төменде хабарлаймыз */ }
    const bank = W.CS50KZ_QUIZ || [];
    if (!bank.length && !ACS.length) { msg.textContent = "Сұрақтар банкі ашылмады. Интернетті тексеріп, бетті жаңарт."; return; }
    const metas = {};
    const loadMeta = async (c) => {
      if (metas[c]) return metas[c];
      try { if (K.loadScript) await K.loadScript(c === "x" ? "assets/data/lectures.js" : `${c}/data/lectures.js`); } catch (e) { /* метасыз да жұмыс істейді */ }
      metas[c] = c === "x" ? W.CS50KZ_LECTURES || [] : (W.CS50KZ_COURSE_LECTURES || {})[c] || [];
      return metas[c];
    };
    // Академия жоспарында сұрақ саны да, нөмірі де керек емес: тек 45 не 20 минут
    const shape = () => {
      const a = !!aidOf(), plan = kindOf() === "plan";
      form.querySelectorAll("[data-km-n]").forEach((x) => { x.hidden = a && plan; });
      form.querySelector("[data-km-min]").hidden = a || !plan; form.querySelector("[data-km-len]").hidden = !(a && plan);
      root.querySelector(".km-new").hidden = a && plan;
      root.querySelector("[data-km-tl]").textContent = a ? "Сабақ" : "Лекция";
    };
    const fillTopics = async () => {
      const aid = aidOf(), c = cs.value;
      shape();
      if (aid) {
        tsel.innerHTML = "<option>Жүктеліп жатыр...</option>";
        let P = null;
        try { P = await loadPlan(aid); } catch (e) { msg.textContent = "Сабақтар тізімі жүктелмеді. Интернетті тексеріп, академияны қайта таңда."; }
        if (cs.value !== c) return;
        tsel.innerHTML = ((P || {}).lessons || []).map((L, i) => `<option value="${esc(L.id)}">${i + 1}. ${esc(L.t)}</option>`).join("");
        if (st.course === c && st.topic && [...tsel.options].some((o) => o.value === st.topic)) tsel.value = st.topic;
        return;
      }
      const ts = topics(bank, c);
      tsel.innerHTML = ts.map((t) => `<option value="${esc(t.url)}">${esc(t.label)} (${t.n} сұрақ)</option>`).join("");
      if (st.course === c && st.topic && ts.some((t) => t.url === st.topic)) tsel.value = st.topic;
    };
    cs.addEventListener("change", fillTopics);
    form.addEventListener("change", (e) => { if (e.target.name === "kind") shape(); });
    await fillTopics();
    if (!form.querySelector("[name=seed]").value) form.querySelector("[name=seed]").value = String(1 + Math.floor(Math.random() * 9999));
    const make = async (e) => {
      if (e) e.preventDefault();
      const v = Object.fromEntries(new FormData(form).entries());
      const kind = v.kind || "work", course = v.course, url = v.topic, seed = Math.max(1, parseInt(v.seed, 10) || 1);
      const aid = aidOf(), save = () => put({ school: v.school, cls: v.cls, teacher: v.teacher, course, topic: url, kind, n: v.n, minutes: v.minutes, len: v.len });
      edit(false);
      if (aid) {
        const P = await loadPlan(aid).catch(() => null), L = P && P.lessons.find((x) => x.id === url);
        if (!L) { msg.textContent = "Сабақтың дерегі жүктелмеді. Интернетті тексер."; return; }
        const m = { school: v.school, cls: v.cls, teacher: v.teacher, date: v.date, minutes: 45 };
        if (kind === "plan") {
          if (L.w && !W.AO17Class) await K.loadScript("assets/js/ao-wings-class.js").catch(() => {});
          const D = wingPlan(aid, L, v.len === "20" ? 20 : 45, W.AO17Class);
          out.innerHTML = `<p class="km-links"><a href="${esc((K.ROOT_URL || "") + D.url)}">Сабақты ашу</a>${L.w ? `<a href="${esc((K.ROOT_URL || "") + D.url)}?taqta=${D.minutes}">Тақта режимінде өткізу</a>` : ""}<a href="${esc(K.ROOT_URL || "")}auyl.html?lesson=${esc(aid)}/${esc(L.id)}#give">Үй тапсырмасын беру</a></p>` + sheetHtml(D, m, P.kk);
          done(`Жоспар дайын: ${D.minutes} минут, ${D.rows.length} қадам. Керек жерін түзетіп, басып шығар.`, true);
          qrInto(out.querySelector("[data-km-qr]"), aid, L, D.url);
        } else {
          const b = bankOf(L, url).map((q) => Object.assign(q, { c: "x" })), want2 = kind === "exit" ? 3 : Math.max(3, Math.min(30, parseInt(v.n, 10) || 10)), qs2 = b.length ? pick(b, "x", [url], want2, seed) : [];
          if (!qs2.length) { msg.textContent = "Бұл сабақтың дайын тест сұрағы жоқ: сабақ жоспарын таңда."; return; }
          out.innerHTML = render(kind, m, qs2, { label: `${P.kk}: ${L.t}`, title: L.t, url }, seed);
          done(`${KINDS.find((k) => k[0] === kind)[1]} дайын: ${qs2.length} сұрақ${qs2.length < want2 ? ` (сабақта бар болғаны ${qs2.length})` : ""}, №${seed}.`);
        }
        if (e) save();
        return;
      }
      const n = kind === "exit" ? 3 : Math.max(3, Math.min(30, parseInt(v.n, 10) || 10));
      const qs = pick(bank, course, [url], n, seed);
      if (!qs.length) { msg.textContent = "Бұл тақырыпта сұрақ жоқ."; return; }
      const label = (topics(bank, course).find((t) => t.url === url) || {}).label || "";
      const lm = (await loadMeta(course)).find((l) => l.url && url.endsWith(l.url)) || {};
      const meta = Object.assign({ label, title: lm.title ? `${lm.num ? lm.num + ": " : ""}${lm.title}` : label, url, topics: lm.topics || [] });
      const m = { school: v.school, cls: v.cls, teacher: v.teacher, date: v.date, minutes: parseInt(v.minutes, 10) || 45 };
      out.innerHTML = render(kind, m, qs, meta, seed);
      done(`${KINDS.find((k) => k[0] === kind)[1]} дайын: ${qs.length} сұрақ${qs.length < n ? ` (тақырыпта бар болғаны ${qs.length})` : ""}, №${seed}.`);
      save();
    };
    const editB = root.querySelector(".km-edit");
    // Түзету: бүкіл құжат бір өріс болады. Өзгеріс осы бетте ғана тұрады, баспаға сол күйі шығады
    const edit = (on) => { editB.setAttribute("aria-pressed", String(on)); editB.textContent = on ? "Түзетіп болдым" : "Мәтінін түзету"; out.classList.toggle("is-edit", on); out.querySelectorAll(".km-page").forEach((x) => { if (on) { x.setAttribute("contenteditable", "true"); x.setAttribute("spellcheck", "false"); } else x.removeAttribute("contenteditable"); }); };
    editB.addEventListener("click", () => { const on = editB.getAttribute("aria-pressed") !== "true"; edit(on); if (on) { const x = out.querySelector(".km-page"); if (x) x.focus({ preventScroll: true }); } });
    out.addEventListener("paste", (e) => { if (!out.classList.contains("is-edit")) return; e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); });
    const done = (t) => { out.hidden = false; root.querySelector(".km-print").hidden = false; editB.hidden = false; msg.textContent = t; };
    /** Үй тапсырмасының QR-коды: сабақ ашылады, тапсырма оқушының құрылғысына жазылады (ao-auyl.js, KZT1). */
    const qrInto = async (box, aid, L, url) => {
      try {
        await K.loadScript("assets/vendor/qrcode/qrcode.js"); await K.loadScript("assets/js/ao-auyl.js");
        const code = W.AO17Auyl.encodeTask({ t: L.t, k: [`${aid}:${L.id}`], f: L.w ? 1 : 0 }), q = W.qrcode(0, "L");
        q.addData(K.ROOT_URL + url + (code ? "#task=" + code : "")); q.make();
        box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }) + "<small>Сканерлесең, тапсырма телефоныңа жазылады</small>";
        const s = box.querySelector("svg"); s.setAttribute("role", "img"); s.setAttribute("aria-label", "Үй тапсырмасының QR-коды");
      } catch (e) { box.remove(); }
    };
    form.addEventListener("submit", make);
    root.querySelector(".km-new").addEventListener("click", () => { form.querySelector("[name=seed]").value = String(1 + Math.floor(Math.random() * 9999)); make(); });
    root.querySelector(".km-print").addEventListener("click", () => {
      document.body.classList.add("km-printing");
      const off = () => { document.body.classList.remove("km-printing"); removeEventListener("afterprint", off); };
      addEventListener("afterprint", off);
      W.print();
      setTimeout(off, 1000);
    });
    if (want && !(aidOf() === want[1] && tsel.value === want[2]) && !msg.textContent) msg.textContent = "Сілтемедегі сабақ табылмады. Тізімнен өзің таңда.";
    if (want && aidOf() === want[1] && tsel.value === want[2]) { await make(); out.scrollIntoView({ block: "start" }); }
    root.dataset.ready = "1";
  }

  W.AO17Komekshi = { split, wingPlan, sheetHtml, bankOf, rng, shuffle, topics, pick, variants, keyOf, lessonPlan, render, safe, strip, LET };
  if (typeof document !== "undefined") {
    const go = () => { const r = document.querySelector(".km"); if (r) init(r); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
})();
