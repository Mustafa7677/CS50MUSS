/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Мұғалімнің көмекшісі» (komekshi.html): сайттың тест банкінен (assets/data/quiz.js, 2000-нан астам сұрақ) басып шығаруға дайын құжаттар.
   Төрт құжат: жұмыс парағы (жауап кілтімен), шығу парағы (бір A4-ке екеу), екі нұсқалы бақылау жұмысы (A/B: сұрақ пен жауап реті әртүрлі)
   және қысқа мерзімді жоспар (ҚМЖ: сабақтың кезеңдері, уақыты, мұғалім мен оқушының әрекеті, бағалау, саралау, рефлексия).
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
    const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } };
    const put = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* жеке режим */ } };
    const st = get();
    const form = root.querySelector(".km-form"), out = root.querySelector(".km-out"), msg = root.querySelector(".km-msg");
    form.querySelector("[name=course]").innerHTML = COURSES.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("");
    form.querySelector(".km-kinds").innerHTML = KINDS.map(([v, t], i) => `<label class="km-kind"><input type="radio" name="kind" value="${v}"${i === 0 ? " checked" : ""}> <span>${esc(t)}</span></label>`).join("");
    ["school", "cls", "teacher", "course", "kind", "n", "minutes"].forEach((k) => {
      if (st[k] == null) return;
      const f = form.querySelectorAll(`[name=${k}]`);
      f.forEach((x) => { if (x.type === "radio") x.checked = x.value === st[k]; else x.value = st[k]; });
    });
    try { if (!W.CS50KZ_QUIZ && K.loadScript) await K.loadScript("assets/data/quiz.js"); } catch (e) { /* төменде хабарлаймыз */ }
    const bank = W.CS50KZ_QUIZ || [];
    if (!bank.length) { msg.textContent = "Сұрақтар банкі ашылмады. Сайтқа кіріп, бетті жаңартыңыз."; return; }
    const metas = {};
    const loadMeta = async (c) => {
      if (metas[c]) return metas[c];
      try { if (K.loadScript) await K.loadScript(c === "x" ? "assets/data/lectures.js" : `${c}/data/lectures.js`); } catch (e) { /* метасыз да жұмыс істейді */ }
      metas[c] = c === "x" ? W.CS50KZ_LECTURES || [] : (W.CS50KZ_COURSE_LECTURES || {})[c] || [];
      return metas[c];
    };
    const tsel = form.querySelector("[name=topic]");
    const fillTopics = () => {
      const c = form.querySelector("[name=course]").value, ts = topics(bank, c);
      tsel.innerHTML = ts.map((t) => `<option value="${esc(t.url)}">${esc(t.label)} (${t.n} сұрақ)</option>`).join("");
      if (st.course === c && st.topic && ts.some((t) => t.url === st.topic)) tsel.value = st.topic;
    };
    form.querySelector("[name=course]").addEventListener("change", fillTopics);
    fillTopics();
    if (!form.querySelector("[name=seed]").value) form.querySelector("[name=seed]").value = String(1 + Math.floor(Math.random() * 9999));
    const make = async (e) => {
      if (e) e.preventDefault();
      const v = Object.fromEntries(new FormData(form).entries());
      const kind = v.kind || "work", course = v.course, url = v.topic, seed = Math.max(1, parseInt(v.seed, 10) || 1);
      const n = kind === "exit" ? 3 : Math.max(3, Math.min(30, parseInt(v.n, 10) || 10));
      const qs = pick(bank, course, [url], n, seed);
      if (!qs.length) { msg.textContent = "Бұл тақырыпта сұрақ жоқ."; return; }
      const label = (topics(bank, course).find((t) => t.url === url) || {}).label || "";
      const lm = (await loadMeta(course)).find((l) => l.url && url.endsWith(l.url)) || {};
      const meta = Object.assign({ label, title: lm.title ? `${lm.num ? lm.num + ": " : ""}${lm.title}` : label, url, topics: lm.topics || [] });
      const m = { school: v.school, cls: v.cls, teacher: v.teacher, date: v.date, minutes: parseInt(v.minutes, 10) || 45 };
      out.innerHTML = render(kind, m, qs, meta, seed);
      out.hidden = false;
      root.querySelector(".km-print").hidden = false;
      msg.textContent = `${KINDS.find((k) => k[0] === kind)[1]} дайын: ${qs.length} сұрақ${qs.length < n ? ` (тақырыпта бар болғаны ${qs.length})` : ""}, №${seed}.`;
      put({ school: v.school, cls: v.cls, teacher: v.teacher, course, topic: url, kind, n: v.n, minutes: v.minutes });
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
  }

  W.AO17Komekshi = { rng, shuffle, topics, pick, variants, keyOf, lessonPlan, render, safe, strip, LET };
  if (typeof document !== "undefined") {
    const go = () => { const r = document.querySelector(".km"); if (r) init(r); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
})();
