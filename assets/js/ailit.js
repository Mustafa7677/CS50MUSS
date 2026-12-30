/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 ЖИ сауаттылығы академиясының 9 құралы (tools/academy/ailit.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «ЖИ сауаттылығының паспортын» белгілейді.
   Ешбір құрал ЖИ қызметіне не интернетке жүгінбейді: «Машинаны үйрет» пен «Жақын көрші» - евклид қашықтығымен ең жақын көрші,
   «Нейрон» - перцептрон (w ← w + η(y − ŷ)x), «Шифр» - қазақ әліпбиіндегі Цезарь, жиілік талдауы және XOR. Дерек тек localStorage «ao17:ailit». */
(function () {
  "use strict";
  const W = typeof window !== "undefined" ? window : globalThis;   // node --test (tests/academy/ailit.test.js)
  const T = W.AO17SkillTools = W.AO17SkillTools || {};
  const r2 = (x) => Math.round(x * 100) / 100;
  const r6 = (x) => Math.round(x * 1e6) / 1e6 + 0;   // 0,7 + 0,1 − 0,8 = −1,1e-16 емес, 0 (+0: «−0» шықпайды)
  const dec = (h, x, d) => h.dec(r6(x), d === undefined ? 2 : d).replace(/^-0$/, "0").replace(/^-/, "−");
  const raw = (x) => String(r6(x)).replace(".", ",");   // өріске қайта жазылатын сан
  // Сан өрісі: әріп, бос өріс не шектен тыс мән үнсіз ауыстырылмайды, out тізіміне хабар түседі
  function lim(h, v, lo, hi, def, name, out, whole) {
    const t = String(v == null ? "" : v).replace(/[\s\u00a0]/g, "").replace("−", "-");
    const x = /^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(t) ? parseFloat(t.replace(",", ".")) : NaN;
    if (!isFinite(x)) { out.push(`${name} ${t ? "үшін тек сан жаз" : "өрісі бос"}. Әзірге есепте: ${dec(h, def)}.`); return def; }
    if (x < lo || x > hi) { const y = x < lo ? lo : hi; out.push(`${name} үшін ${dec(h, lo)} мен ${dec(h, hi)} аралығындағы сан жаз. Әзірге есепте: ${dec(h, y)}.`); return y; }
    if (whole && x % 1) { out.push(`${name} үшін бүтін сан жаз. Әзірге есепте: ${Math.round(x)}.`); return Math.round(x); }
    return x;
  }
  // Өрістің өзін тексеру: қатесі экран оқығышына да белгіленеді, ондай сан тұрғанда «Сынап көр» есептелмейді (career.js, h.tries)
  function limF(h, f, ...a) {
    const out = a[4], n = out.length, x = lim(h, f.value, ...a);
    if (out.length > n) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid");
    return x;
  }
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  // Құрылғыдағы жазба бүлінсе де, өріске тек мәтін, сан не белгі түседі
  const flat = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v)));
  const live = (root, f) => { root.addEventListener("input", f); root.addEventListener("change", f); f(); };

  // ---------------------------------------------------------------- таза функциялар (тесттер де қолданады)
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // k жақын көрші: points = [[x, y, белгі]], тең дауыста ең жақын көршінің белгісі жеңеді
  function knn(points, q, k) {
    const near = points.map((p, i) => ({ i, d: dist(p, q), c: p[2] })).sort((a, b) => r6(a.d - b.d) || a.i - b.i).slice(0, Math.max(1, k));
    const votes = {};
    near.forEach((n) => { votes[n.c] = (votes[n.c] || 0) + 1; });
    const best = Math.max(...Object.values(votes));
    const win = near.find((n) => votes[n.c] === best).c;
    return { label: win, near, votes };
  }
  const step = (z) => (z >= 0 ? 1 : 0);
  const GATES = { and: [0, 0, 0, 1], or: [0, 1, 1, 1], xor: [0, 1, 1, 0] };
  const XS = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const neuronRows = (w1, w2, b) => XS.map(([a, c]) => { const z = r6(w1 * a + w2 * c + b); return { x: [a, c], z, y: step(z) }; });
  // Перцептронның бір дәуірі: төрт мысал ретімен, η - оқу қадамы
  function epoch(w, target, eta) {
    let [w1, w2, b] = w, errs = 0;
    XS.forEach(([a, c], k) => {
      const y = step(r6(w1 * a + w2 * c + b)), e = GATES[target][k] - y;
      if (e) { errs++; w1 = r6(w1 + eta * e * a); w2 = r6(w2 + eta * e * c); b = r6(b + eta * e); }
    });
    return { w: [w1, w2, b], errs };
  }
  // Цезарь: тек әліпбидегі әріптер жылжиды, бас әріп сақталады
  function caesar(text, k, abc) {
    const n = abc.length, s = ((k % n) + n) % n;
    return Array.from(String(text || "")).map((ch) => {
      const lo = ch.toLowerCase(), i = abc.indexOf(lo);
      if (i < 0) return ch;
      const o = abc[(i + s) % n];
      return ch === lo ? o : o.toUpperCase();
    }).join("");
  }
  function freq(text, abc) {
    const f = {};
    Array.from(String(text || "").toLowerCase()).forEach((ch) => { if (abc.includes(ch)) f[ch] = (f[ch] || 0) + 1; });
    return Object.entries(f).sort((a, b) => b[1] - a[1] || abc.indexOf(a[0]) - abc.indexOf(b[0]));
  }
  // Жиілік бойынша кілттің болжамы: ең жиі әріп «а», «е» не «ы» болса
  function guesses(text, abc) {
    const top = freq(text, abc)[0];
    if (!top) return [];
    const n = abc.length, i = abc.indexOf(top[0]);
    return ["а", "е", "ы"].map((p) => ((i - abc.indexOf(p)) % n + n) % n);
  }
  const bytes = (s) => Array.from(new TextEncoder().encode(String(s || "")));
  const xor = (data, key) => { const kb = bytes(key); return kb.length ? data.map((b, i) => b ^ kb[i % kb.length]) : data.slice(); };
  const hex = (arr) => arr.map((b) => b.toString(16).padStart(2, "0")).join(" ");
  /* Промпттың бес бөлігі. Белгі сөздер (DATA.parts) сөздің басынан ізделеді, ал екі мағыналылары бөлек: «жасанды», «жасуша» - жас емес, «шығарма» -
     тапсырма емес, «Сенімсіз» - «сен» емес, «мұғаліміме хат» - рөл емес, «Абайдың қара сөздері» мен «Менделеев кестесі» - пішім емес. Нәтижесі: [кілті, табылды ма, табылған сөз]. */
  const has = (t, re) => (t.match(new RegExp(`(?<!\\p{L})(?:${re})\\p{L}*`, "u")) || [""])[0].trim();
  const CARE = { "жас": "жас(?:ар|ы|қа|та|тан|тағы\\p{L}*|тар\\p{L}*|өспірім\\p{L}*)?(?!\\p{L})", "жаз": "жаз(?:ып|шы|сын|ыңыз\\p{L}*|ыңдар)?(?!\\p{L})", "түсіндір": "түсіндір(?!ме(?!й))", "ұсын": "ұсын(?!ыс)", "аудар": "аудар(?!ма)", "шығар": "шығар(?!ма)", "дәлел": "дәлел(?!де(?!р))",
    "сөз": "(?:\\d+|он|елу|жүз)\\s+сөз|сөз(?:бен|ден)(?!\\p{L})", "сөйлем": "сөйлем(?!нің|ді|дер|і)", "кесте": "кесте(?!сі)", "мысал": "мысал(?!ы(?!\\p{L}))" };
  const MORE = {
    task: ["жаса(?:п|шы|ңыз\\p{L}*)?(?!\\p{L})", "сипатта", "дәлелде(?!р)", "келтір", "есепте", "талда", "түзет", "қысқарт", "дайында", "шеш(?:іп|ші|іңіз\\p{L}*)?(?!\\p{L})", "үйрет", "толықтыр", "бағала", "жоспарла", "тап(?!\\p{L})|тауып|табыңыз", "әзірле", "құр(?:ып|шы|ыңыз)?(?!\\p{L})",
      "(?:мысал|кеңес|сұрақ|есеп|идея)\\p{L}*\\s+(?:бер|қой)(?:іп|ып|ші|шы|іңіз|ыңыз)?(?!\\p{L})"],
    context: ["балаға|балалар", "студент", "ата-ана", "жаңадан баста"],
    format: ["\\p{L}+\\s+түрінде", "\\d+\\s+(?:бөлім|сұрақ|факт|себеп|пункт)"],
    check: ["білмеймін", "ойдан қоспа", "сенімді болмаса", "күмәнд?і"],
  };
  const ROLE = ["\\p{L}*\\s*ретінде", "рөл\\p{L}*\\s*[:-]", "\\p{L}+\\s+болып\\s+(?:жауап|сөйле|түсіндір)"];
  function promptParts(text, parts) {
    const t = String(text || "").toLowerCase().normalize("NFC"), bare = t.replace(/ойдан\s+(?:\p{L}+\s+)?шығарма\p{L}*/gu, " ");
    const verb = (ws, skip) => ws.filter((w) => !skip.includes(w)).map((w) => has(bare, CARE[w] || w)).concat(MORE.task.map((w) => has(bare, w))).find(Boolean) || "";
    return parts.map(([k, , ws]) => {
      let hit = "";
      if (k === "role") {
        const m = t.match(/(?<!\p{L})сен(?!\p{L})[^.!?;\n]*?(?<!\p{L})(?:\p{L}+(?<![аеий])(?:сің|сың)|бол)(?!\p{L})/u)
          || t.match(/(?<!\p{L})сіз(?!\p{L})[^.!?;\n]*?(?<!\p{L})(?:\p{L}+(?<![аеий])(?:сіз|сыз)(?=\s*(?:[.,!?;:]|$))|болыңыз)(?!\p{L})/u);   // «Сіз тарих мұғалімісіз.»
        hit = m ? m[0] : ROLE.map((w) => has(t, w)).find(Boolean) || "";
      } else if (k === "task") {
        hit = verb(ws, ["тізім"]) || (/тізім(?:мен|де|\s+түрінде)/u.test(bare) ? "" : has(bare, "тізім"));
      } else {
        const other = k !== "check" || !!verb((parts.find((p) => p[0] === "task") || [0, 0, []])[2], ["тізім", "тексер"]);   // жалғыз «тексер» - тапсырма, шарт емес
        hit = ws.filter((w) => w !== "тексер" || other).map((w) => has(t, CARE[w] || w)).concat((MORE[k] || []).map((w) => has(t, w))).find(Boolean) || "";
      }
      return [k, !!hit, hit];
    });
  }

  // ---------------------------------------------------------------- 1, 2, 5, 6. Екі жауапты жағдайлар
  // tell - әр тексерістен кейін күйді хабарлайды: {ans, n, ok, runs, only(нөмірлер)}
  function cases(root, h, key, tell, extra) {
    const C = h.DATA.cases || [], st = h.get(key, null) || {};
    root.innerHTML = `<form class="al-cases" data-f novalidate>${C.map(([t], k) => `<fieldset class="mk-q al-case" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> ${h.esc(t)}</legend>
      <label class="mk-opt"><input type="radio" name="c${k}" value="1"> <span>${h.esc(h.DATA.yes)}</span></label><label class="mk-opt"><input type="radio" name="c${k}" value="0"> <span>${h.esc(h.DATA.no)}</span></label>
      <p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <button class="btn secondary" type="button" data-clear>Тазалау</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>${extra || ""}`;
    const form = root.querySelector("[data-f]"), out = root.querySelector("[data-s]"), set = (k) => form.querySelector(`[data-k="${k}"]`);
    const unmark = (fs) => { fs.classList.remove("is-ok", "is-bad"); fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.remove("is-right")); fs.querySelector(".mk-why").hidden = true; };
    const count = () => { const n = form.querySelectorAll("input:checked").length; out.textContent = `Жауап берілгені: ${n} / ${C.length}.` + (n ? " Дайын болсаң, «Тексеру» бас." : " Әр жағдайды оқып, біреуін таңда."); };
    let runs = 0;
    const check = () => {
      let ok = 0, empty = 0;
      const ans = C.map(([, yes, why], k) => {
        const fs = set(k), p = fs.querySelector("input:checked"), good = !!p && (p.value === "1") === yes;
        unmark(fs);
        if (!p) { empty++; return null; }
        fs.classList.add(good ? "is-ok" : "is-bad");
        fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.toggle("is-right", (o.querySelector("input").value === "1") === yes));
        const w = fs.querySelector(".mk-why");
        w.hidden = false;
        w.textContent = `${good ? "Дұрыс." : "Қате."} ${why}`;
        if (good) ok++;
        return +p.value;
      });
      out.textContent = `${ok} / ${C.length} дұрыс.` + (empty ? ` Жауапсыз: ${empty}.` : ok === C.length ? " Тамаша ✓" : ok >= 7 ? ` Паспортқа ${key === "honest" ? "осы ұпай жетеді, төмендегі жазбаны да құр" : "осы жетеді"}. Қызыл тұрғанының түсіндірмесін оқы.` : " Қызыл тұрған жағдайлардың түсіндірмесін оқып, қайта шеш.");
      return { ans, ok };
    };
    (Array.isArray(st.ans) ? st.ans : []).forEach((a, k) => { const i = (a === 0 || a === 1) && set(k) && form.querySelector(`input[name=c${k}][value="${a}"]`); if (i) i.checked = true; });
    if (form.querySelector("input:checked")) { check(); runs = 1; } else count();
    form.addEventListener("change", (e) => { unmark(e.target.closest("fieldset")); count(); });
    root.querySelector("[data-clear]").addEventListener("click", () => { form.reset(); C.forEach((_, k) => unmark(set(k))); runs = 0; count(); const old = h.get(key, null); if (old && old.ans) h.put(key, Object.assign({}, old, { ans: [] })); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const { ans, ok } = check(), old = h.get(key, null) || {}, right = (k) => ans[k] === (C[k][1] ? 1 : 0);
      runs++;
      // паспортқа ең жақсы нәтиже жазылады: «Сынап көр» үшін әдейі қате жауап берген оқушы белгісінен айырылмайды
      h.put(key, Object.assign({}, old, { ans, score: Math.max(+old.score || 0, ok) }));
      tell({ C, ans, ok, runs, n: ans.filter((a) => a != null).length, only: (ks) => ks.length > 0 && ans.every((a, k) => ks.includes(k) ? right(k) : a == null) });
    });
    return st;
  }
  const idx = (C, f) => C.map((_, k) => k).filter((k) => f(C[k]));   // шартқа сай жағдайлардың нөмірлері
  const same = (x, v) => x.n === x.C.length && x.ans.every((a) => a === v);

  T.spot = (root, h) => {
    let tried = () => {};
    cases(root, h, "spot", (x) => tried(x));
    tried = h.tries(root, "spot", [
      ["ЖИ жоқ жағдайларды ғана тауып белгіле, қалғанын бос қалдыр да, «Тексеру» бас.", (x) => x.only(idx(x.C, (c) => !c[1])), "Экраны не дыбысы бар құралдың бәрінде ЖИ бола бермейді: мысалдан үйренген бе, әлде бекітілген ережемен істей ме, соған қара."],
      ["Сегізіне де бірдей жауап беріп, сонда жинауға болатын ең көп ұпайға жет.", (x) => (same(x, 1) || same(x, 0)) && x.ok * 2 >= x.C.length, "Ойланбай «ЖИ бар» дей берсең де, 8-ден 5 шығады: ұпай жинау әлі түсіну емес."],
      ["«Тазалау» бас та, бәрін басынан шеш: «Тексеру» бір-ақ рет басылсын, нәтиже 8 / 8 болсын.", (x) => x.runs === 1 && x.ok === x.C.length, "Енді осы сұрақты үйіңдегі үш құралға қой: қайсысында ЖИ бар, оны қалай білдің?"],
    ]);
  };
  T.safe = (root, h) => {
    let tried = () => {};
    cases(root, h, "safe", (x) => tried(x));
    tried = h.tries(root, "safe", [
      ["Чат-бот туралы жағдайларға ғана жауап бер: бірде-бір қате болмасын.", (x) => x.only(idx(x.C, (c) => /чат-бот/i.test(c[0]))), "Чат-бот біреу, жауап екі түрлі: қауіпті ме, жоқ па - оған не жазғаныңа байланысты."],
      ["Ең сақ адам бол: бәріне «Қауіпті» деп белгіле де, қанша ұпай шығатынын көр.", (x) => same(x, 0), "8-ден 5. Бәрінен қорыққан адам мұғалімнің тапсырмасын да ашпай қояды: сақтық - ажырата білу."],
      ["Қауіпсіз жағдайларды ғана белгіле де, ортақ белгісін ойла: қате жауап болмасын.", (x) => x.only(idx(x.C, (c) => c[1])), "Үшеуінде де не қасыңда таныс ересек бар, не жеке дерек айтылмайды."],
    ]);
  };
  T.verify = (root, h) => {
    let tried = () => {};
    cases(root, h, "verify", (x) => tried(x));
    tried = h.tries(root, "verify", [
      ["Цифры бар сөйлемдерге ғана жауап бер: бәрі дұрыс шықсын.", (x) => x.only(idx(x.C, (c) => /\d/.test(c[0]))) || x.only(idx(x.C, (c) => /\d|XX/.test(c[0]))), "Жыл мен санды оқулықтан бір іздеп-ақ табасың. Сезім мен пікір туралы сөйлемді тексеру қиынырақ."],
      ["Қате сөйлемдерді ғана тауып белгіле, рас сөйлемге тиме.", (x) => x.only(idx(x.C, (c) => !c[1])), "Қатенің түрі әртүрлі: бірінде дерек ескірген, бірінде ойдан шығарылған, бірінде бағдарламаға сезім таңылған."],
      ["ЖИ-ге көзжұмбай сен: бәріне «Рас» де, сосын қанша қате байқалмай өткенін сана.", (x) => same(x, 1), "Үш қате рас сөйлемдердің арасында тұр. Мәтіннің көбі дұрыс болса да, қалғаны өзінен өзі расталмайды."],
    ]);
  };
  T.honest = (root, h) => {
    const USES = [["u1", "Тақырыпты түсінуге"], ["u2", "Жоспар не идея құруға"], ["u3", "Емле мен грамматиканы тексеруге"], ["u4", "Жаттығу сұрақтарын жасатуға"]];
    let tried = () => {};
    const st = cases(root, h, "honest", (x) => tried(x), `<h3>Ашықтық жазбасы</h3><div class="mk-grid2"><div><div role="group" aria-label="ЖИ-ді не үшін пайдаландың"><p class="mk-f"><span>ЖИ-ді не үшін пайдаландың</span></p>
      ${USES.map(([k, t]) => `<label class="mk-opt"><input type="checkbox" name="${k}"> <span>${t}</span></label>`).join("")}</div>
      ${h.field("tool", "Қандай ЖИ құралы", "Мысалы: чат-бот")}${h.field("mine", "Не толық сенікі", "мәтін, қорытынды және мысалдар")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big">Жазбаң</p><p class="al-note" data-n></p><p class="mk-note" data-m></p><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`);
    const box = root.querySelector(".mk-grid2"), tidy = (t) => String(t || "").replace(/\s+/g, " ").trim().replace(/[\s.]+$/, "");
    h.fillForm(box, flat(st.note));
    tried = h.tries(root, "honest", [
      ["Ашықтық жазбасын құр: бір ғана көмек белгіленсін, құралдың аты мен сенің үлесің де жазылсын.", (x) => x.note && x.used.length === 1 && [x.tool, x.mine].every((t) => /\p{L}{2}/u.test(t)), "Жазба екі жақты көрсетеді: ЖИ-дің үлесін де, сенікін де. Біреуі жетпесе, мұғалім қалғанын өзі болжайды."],
      ["Бағдаршам ережесін есіңе түсір: жасыл аймақтағы көмектің бәрін белгіле, сарысын белгілеме.", (x) => x.note && x.used.join() === "u1,u3,u4", "Сары аймақ та тыйым емес: мұғалім рұқсат берсе әрі көмек ашық жазылса, жұмыс адал."],
      ["Адал жағдайларды ғана белгіле де, қайсысында ЖИ туралы сөз бар екенін қара.", (x) => x.only && x.only(idx(x.C, (c) => c[1])), "Төртеуінде де бар. Адалдықты ЖИ-дің бары емес, ойдың кімдікі екені мен ашық айтылғаны шешеді."],
    ]);
    const text = () => {
      const v = h.readForm(box), used = USES.filter(([k]) => v[k]).map(([, t]) => t.toLowerCase()), tool = tidy(v.tool), mine = tidy(v.mine);
      return used.length ? `ЖИ-ді${tool ? ` (${tool})` : ""} ${used.join(", ")} пайдаландым. ${mine ? `Менікі: ${mine}.` : "Мәтін мен қорытындылар - менікі."}` : "";
    };
    const draw = () => {
      const v = h.readForm(box), used = USES.filter(([k]) => v[k]).map(([k]) => k), t = text();
      root.querySelector("[data-n]").textContent = t || "ЖИ-ді не үшін пайдаланғаныңды белгіле: дайын жазба осында шығады.";
      root.querySelector("[data-m]").textContent = !t ? "Мысалы: «ЖИ-ді (чат-бот) тақырыпты түсінуге пайдаландым. Менікі: мәтін мен қорытынды.»"
        : used.includes("u2") ? "Жоспар не идея - сары аймақ: алдымен мұғалімнің рұқсаты керек." : "Белгілегеніңнің бәрі жасыл аймақта: бұл - үйренуге көмек.";
      root.querySelector("[data-copy]").style.display = t ? "" : "none";
      h.put("honest", Object.assign({}, h.get("honest", null) || {}, { note: v, noteOk: used.length > 0 }));
      tried({ note: true, used, tool: tidy(v.tool), mine: tidy(v.mine) });
    };
    live(box, draw);
    h.copyBtn(root.querySelector("[data-copy]"), text);
  };

  // ---------------------------------------------------------------- 3. Машинаны үйрет
  const dot = (cls) => `<svg width="12" height="12" aria-hidden="true"><circle class="${cls}" cx="6" cy="6" r="5"/></svg>`;
  T.teach = (root, h) => {
    const I = h.DATA.items || [], st = h.get("teach", null) || {};
    const SETS = { two: [0, 4], sweet: [0, 1, 2, 3, 8, 10], mix: [0, 2, 3, 4, 5, 6] };
    root.innerHTML = `<p class="al-btns"><button type="button" class="btn secondary" data-set="two">Тек 2 мысал</button>
      <button type="button" class="btn secondary" data-set="sweet">Тек жемістер (біржақты)</button><button type="button" class="btn secondary" data-set="mix">Аралас 6 мысал</button></p>
      <div class="mk-grid2"><ul class="al-items">${I.map(([n, s, sw, c], k) => `<li style="flex-wrap:nowrap"><label class="mk-opt" style="flex:1 1 0"><input type="checkbox" name="t${k}"> <span><b>${h.esc(n)}</b> <small>үлкендігі\u00a0${s}, тәттілігі\u00a0${sw} ·\u00a0${h.esc(c)}</small></span></label><span class="al-guess" data-g="${k}"></span></li>`).join("")}</ul>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-m></p><svg class="al-svg" viewBox="-8 0 228 222" role="img" aria-label="Заттардың үлкендігі мен тәттілігі"><g data-plot></g></svg>
      <p class="mk-note">${dot("al-a")} жеміс · ${dot("al-b")} көкөніс · жиегі бар нүкте - мысал · ✗ - машина жаңылған зат</p><ul class="mk-res" data-r></ul></div></div>`;
    const list = root.querySelector(".al-items");
    const tried = h.tries(root, "teach", [
      ["Машина қай затты көрсе де «көкөніс» дей берсін: ондай мысал жинағын өзің құрастыр.", (x) => x.n > 0 && x.kinds.length === 1 && x.kinds[0] === "көкөніс", "Енді алма да «көкөніс»: машина мысалдан көрмеген жауабын айта алмайды."],
      ["Екі-ақ мысал белгіле, бірақ машина қалған 10 заттың бәрін тапсын.", (x) => x.size === 2 && x.n > 0 && x.ok === x.n, "Жеміс пен көкөністен 36 жұп шығады, соның 16-сы осылай істейді. Мысал аз болса, дәлдік қай екеуін таңдағаныңа қатты байланысты."],
      ["4 не одан көп мысал белгіле, екі түрі де болсын, бірақ дәлдік 50%-ға жетпесін.", (x) => x.size >= 4 && x.kinds.length === 2 && x.n > 0 && x.ok * 2 < x.n, "Мысал бар, бірақ машина жартысынан көбінде жаңылды: мысалдың санымен бірге әр топтың әртүрлі заты көрсетілгені де маңызды."],
    ]);
    (Array.isArray(st.train) ? st.train : [0, 4, 5, 2]).forEach((k) => { const i = Number.isInteger(k) && list.querySelector(`[name="t${k}"]`); if (i) i.checked = true; });
    root.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => {
      const s = SETS[b.dataset.set];
      list.querySelectorAll("input").forEach((i, k) => { i.checked = s.includes(k); });
      draw();
    }));
    const P = (v) => 20 + (v - 1) * 20;
    const names = (ks) => ks.map((k) => I[k][0]).join(", ");
    const draw = () => {
      const train = I.map((_, k) => k).filter((k) => list.querySelector(`[name=t${k}]`).checked);
      const pts = train.map((k) => [I[k][1], I[k][2], I[k][3]]), miss = [], even = [];   // even - екі түрдің мысалы бірдей жақын тұрған заттар
      let ok = 0, n = 0;
      I.forEach((it, k) => {
        const g = list.querySelector(`[data-g="${k}"]`);
        if (train.includes(k) || !pts.length) { g.textContent = train.includes(k) ? "мысал" : ""; g.className = "al-guess"; return; }
        const r = knn(pts, [it[1], it[2]], 1), good = r.label === it[3];
        n++; if (good) ok++; else miss.push(k);
        if (pts.some((p) => p[2] !== r.label && Math.abs(dist(p, [it[1], it[2]]) - r.near[0].d) < 1e-6)) even.push(k);
        g.textContent = `машина: ${r.label} ${good ? "✓" : "✗"}`;
        g.className = "al-guess " + (good ? "is-ok" : "is-no");
      });
      root.querySelector("[data-plot]").innerHTML = '<path class="al-ax" d="M10 210H215M10 210V5"/>' + I.map((it, k) => {
        const tr = train.includes(k), cls = it[3] === "жеміс" ? "al-a" : "al-b", x = P(it[1]), y = 220 - P(it[2]);
        return `<circle class="${cls}${tr ? " al-tr" : ""}" cx="${x}" cy="${y}" r="${tr ? 7 : 5}"><title>${h.esc(it[0])}</title></circle>${miss.includes(k) ? `<text class="al-tk" x="${x}" y="${y - 7}" text-anchor="middle">✗</text>` : ""}`;
      }).join("") + '<text class="al-tk" x="212" y="205" text-anchor="end">үлкендігі →</text><text class="al-tk" x="14" y="14">тәттілігі ↑</text>'
        + [1, 5, 10].map((v) => `<text class="al-tk" x="${P(v)}" y="220" text-anchor="middle">${v}</text><text class="al-tk" x="6" y="${224 - P(v)}" text-anchor="end">${v}</text>`).join("");
      const acc = n ? ok / n : 0, kinds = Array.from(new Set(pts.map((p) => p[2])));
      root.querySelector("[data-s]").innerHTML = !pts.length ? "Мысал белгіле." : n ? `Дәлдік: <b>${ok} / ${n}</b> (${Math.round(acc * 100)}%)` : "Сынайтын зат қалмады.";
      root.querySelector("[data-m]").textContent = !pts.length ? "Мысалсыз машина ештеңе білмейді: сол жақтан бір-екі затты таңда."
        : !n ? "Бәрі мысал болып кетті. Машинаны ол көрмеген затпен ғана тексеруге болады: біразының белгісін алып таста."
          : kinds.length === 1 ? `Машина тек «${kinds[0]}» деген жауапты көрді, сондықтан бәріне соны айтады.`
            : (miss.length ? `Жаңылғаны: ${names(miss)}.` + (miss.every((k) => even.includes(k)) ? "" : " Суретте ✗ тұрған нүктеге ең жақын мысал - басқа түрден.") : even.length ? "Бәрін тапты." : "Бәрін тапты: әр затқа ең жақын мысал өз түрінен.")
              + (even.length ? (even.join() === miss.join() ? " Оған екі түрдің мысалы бірдей жақын тұр." : ` Екі түрдің мысалы бірдей жақын тұрғаны: ${names(even)}.`) + ` Мұндайда машина тізімде бірінші тұрған мысалды алады.` : "");
      const res = [["Кемінде 4 мысал", pts.length >= 4, "Мысал көбейсе, машина әдетте дұрысырақ шешеді."],
        ["Екі түрдің де мысалы бар", kinds.length === 2, "Бір-ақ түрді көрген машина бәрін сол түр дейді: бұл - біржақтылық."],
        ["Дәлдік кемінде 80%", n > 0 && acc >= 0.8, n || !pts.length ? "✗ тұрған затқа ұқсайтын мысал қос." : "Сынаққа кемінде бір зат қалдыр."]];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("teach", { train, acc: r2(acc), ok: res.every((x) => x[1]) });
      tried({ size: pts.length, n, ok, kinds });
    };
    live(list, draw);
  };

  // ---------------------------------------------------------------- 4. Промпт тексерушісі
  const EX_PROMPT = "Сен тарих мұғалімісің. 8-сынып оқушысына Қазақ хандығының құрылуын 5 тармақпен түсіндір, әр тармақта бір дата болсын. Сенімсіз болсаң, соны айт, ойдан шығарма.";
  const HINT = "Сен биология мұғалімісің. 7-сынып оқушысына фотосинтезді 5 тармақпен түсіндір. Білмесең, айт.";
  const wordsOf = (t) => String(t || "").toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) || [];
  T.prompt = (root, h) => {
    const parts = h.DATA.parts || [], st = h.get("prompt", null) || {};
    const TIP = { role: "«Сен ... мұғалімісің» не «... ретінде жауап бер» деп рөл бер.", task: "Етістікпен нақты тапсырма жаз: түсіндір, салыстыр, құрастыр.", context: "Кімге және не үшін екенін айт: «7-сынып оқушысына, сабаққа».",
      format: "Жауаптың түрін көрсет: «5 тармақпен», «кестемен».", check: "«Білмесең, айт; ойдан шығарма» деп тексеру шартын қос." };
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("p", "Промптың (ешқайда жіберілмейді)", HINT, "area")}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Мысал промпт</button> <span class="mk-msg" data-exm></span></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-m></p><ul class="mk-res" data-r></ul></div></div>`;
    const ta = root.querySelector("[name=p]"), btn = root.querySelector("[data-ex]"), msg = root.querySelector("[data-exm]");
    ta.rows = 6;
    if (typeof st.p === "string") ta.value = st.p;
    const tried = h.tries(root, "prompt", [
      ["Мысал промптты аш та, бір-ақ бөлігін өшір: қалған төртеуі орнында тұрып, 4 / 5 шықсын.", (x) => x.fromEx && x.n === 4, "Бірнеше сөз кетті, ал ЖИ сол жерін енді өзі болжайды. Қай бөлік жоқ болса, жауаптың сол жағы бұлыңғыр шығуы мүмкін."],
      ["Бес бөлігі де бар өз промптыңды жаз: тақырыбы мысалдардағыдан басқа болсын, бәрі 15 сөзден аспасын.", (x) => x.n === 5 && x.w.length <= 15 && x.own, "Нақты промпт ұзын болуы шарт емес: әр бөлікке екі-үш сөз жетеді."],
      ["Керісінше: 20 сөзден ұзын, бірақ екі бөліктен артық табылмайтын промпт жаз.", (x) => x.w.length > 20 && new Set(x.w).size >= 15 && x.n <= 2 && !x.alien, "Сөз көп, ал кімге, не, қандай түрде екені айтылмаған: ұзын болғаны нақты болғаны емес."],
    ]);
    // Мысал оқушының мәтінін өшірмейді: қайта басса, өз мәтіні оралады. Тиіспеген мысал оқушының жұмысы болып сақталмайды
    let own = null, ex = EX_PROMPT;   // own - мысал ашық тұрғанда күтіп тұрған өз мәтіні
    const label = () => {
      btn.textContent = own === null ? "Мысал промпт" : own.trim() ? "Өз мәтініме қайту" : "Мысалды алып тастау";
      msg.textContent = own && own.trim() ? "Бұл мысал сақталмайды, өз мәтінің орнында." : "";
    };
    btn.addEventListener("click", () => {
      if (own === null) { own = ta.value; ta.value = ex; } else { ex = ta.value.trim() ? ta.value : EX_PROMPT; ta.value = own; own = null; }
      label(); draw();
    });
    // өрісі бос оқушы мысалды өзгерте бастаса, ол - енді оның өз мәтіні
    ta.addEventListener("input", () => { if (own !== null && !own.trim() && ta.value !== EX_PROMPT) { own = null; label(); } });
    const given = new Set(wordsOf(EX_PROMPT + " " + HINT)), exw = new Set(wordsOf(EX_PROMPT));
    const draw = () => {
      const t = ta.value, blank = !t.trim(), got = promptParts(t, parts), n = got.filter((g) => g[1]).length, w = wordsOf(t);
      const alien = n < 2 && ((t.match(/[a-z]/gi) || []).length > (t.match(/[а-яәғқңөұүһі]/gi) || []).length || /(?<!\p{L})(?:и|для|что|как|ты|мне|напиши|объясни)(?!\p{L})/iu.test(t));
      root.querySelector("[data-s]").innerHTML = blank ? "Промптыңды жаз." : `Бөлік: <b>${n} / ${parts.length}</b> · сөз саны: ${w.length}`;
      root.querySelector("[data-m]").textContent = blank ? "Құрал осы бес бөлікті сөздеріне қарап іздейді. Неден бастарыңды білмесең, мысалды аш."
        : alien ? "Құрал тек қазақша сөздерді таниды: промптты қазақша жазып көр."
          : n === parts.length ? "Бес бөлік те табылды. Құрал сөздің барын ғана көреді, мағынасын бағаламайды: ЖИ жауабын бәрібір өзің тексер."
            : n > 2 ? "Негізі бар. ✗ тұрған бөлікті қоссаң, ЖИ-ге болжайтын нәрсе аз қалады." : "Жазылмаған бөлікті ЖИ өзінше болжайды: жауап жалпылама шығуы мүмкін.";
      root.querySelector("[data-r]").innerHTML = got.map(([k, ok, hit], i) => `<li class="${ok ? "is-ok" : blank ? "" : "is-no"}"><b>${ok ? "✓" : blank ? "○" : "✗"} ${h.esc(parts[i][1])}</b><small>${ok ? `Табылған белгісі: «${h.esc(hit.length > 60 ? hit.slice(0, 57) + "..." : hit)}»` : h.esc(TIP[k] || "")}</small></li>`).join("");
      if (own === null) h.put("prompt", { p: t, n, ok: n === parts.length });
      // fromEx - мысалдың қысқартылғаны; own - мысалдардың тақырыбы емес, өз сөзі де бар
      tried({ n, w, alien, fromEx: w.length >= 8 && w.filter((x) => exw.has(x)).length >= w.length * 0.8, own: !/фотосинтез|хандығ/i.test(t) && w.some((x) => !given.has(x) && /^\p{L}{3,}$/u.test(x)) });
    };
    live(root, draw);
  };

  // ---------------------------------------------------------------- 7. Нейрон зертханасы
  T.neuron = (root, h) => {
    const st = h.get("neuron", null) || {}, NAMES = { and: "ЖӘНЕ", or: "НЕМЕСЕ", xor: "XOR" };
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Мақсат</span><select name="target"><option value="and">ЖӘНЕ</option><option value="or">НЕМЕСЕ</option><option value="xor">XOR</option></select></label>
      <div class="mk-row">${h.field("w1", "Салмақ w₁", "0,2", "number")}${h.field("w2", "Салмақ w₂", "0,2", "number")}${h.field("b", "Ығысу b", "-0,5", "number")}</div><p class="mk-note" data-w></p>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-train>Оқыт (1 дәуір, η = 0,1)</button> <button type="button" class="btn secondary" data-reset>Нөлден бастау</button></p><p class="al-log" data-log aria-live="polite"></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-m></p><table class="al-tab" style="display:table"><thead><tr><th scope="col">x₁</th><th scope="col">x₂</th><th scope="col">z</th><th scope="col">ŷ</th><th scope="col">керек</th></tr></thead><tbody data-t></tbody></table></div></div>`;
    const tried = h.tries(root, "neuron", [
      ["w₁ да, w₂ де 0,2 болып тұрсын. Ығысуды ғана өзгертіп, ЖӘНЕ амалын 4 / 4-ке жеткіз.", (x) => x.target === "and" && x.good === 4 && Math.abs(x.w1 - 0.2) < 1e-6 && Math.abs(x.w2 - 0.2) < 1e-6, "Салмақ сол күйі, шешім басқа: ығысу нейронның «иә» дейтін шегін жылжытады."],
      ["Екі салмақты да 5-тен үлкен қыл, бірақ ЖӘНЕ не НЕМЕСЕ бәрібір 4 / 4 шықсын.", (x) => x.target !== "xor" && x.good === 4 && x.w1 > 5 && x.w2 > 5, "Салмақ пен ығысуды бірдей есе үлкейтсең, шешім өзгермейді: маңыздысы - олардың бір-біріне қатынасы."],
      ["«Оқыт» 10 не одан көп басылғанда ғана ЖӘНЕ-ні үйренетін бастапқы сандарды тап.", (x) => x.target === "and" && x.good === 4 && x.fix >= 10, "Әр түзету бар болғаны 0,1: қате жақта алыс тұрған салмақ дұрыс жерге ұзақ жылжиды."],
    ]);
    const v0 = Object.assign({ target: "and", w1: "0,2", w2: "0,2", b: "-0,5" }, flat(st.v));
    ["w1", "w2", "b"].forEach((k) => { v0[k] = String(v0[k]).replace(".", ","); });   // бұрын сақталған «0.2» де үтірмен көрінеді
    if (!GATES[v0.target]) v0.target = "and";
    h.fillForm(root, v0);
    let ep = 0, fix = 0;   // дәуір саны және қатесі болған дәуір саны
    const read = (out) => { const v = h.readForm(root); return { target: v.target, w: [["w1", "w₁"], ["w2", "w₂"], ["b", "b"]].map(([k, t]) => limF(h, root.querySelector(`[name=${k}]`), -100, 100, 0, t, out)), v }; };
    const draw = () => {
      const out = [], { target, w: [w1, w2, b], v } = read(out), g = GATES[target];
      const rows = neuronRows(w1, w2, b), good = rows.filter((r, k) => r.y === g[k]).length, bad = rows.findIndex((r, k) => r.y !== g[k]), r = rows[bad];
      root.querySelector("[data-w]").textContent = out.join(" ");
      root.querySelector("[data-t]").innerHTML = rows.map((q, k) => `<tr class="${q.y === g[k] ? "is-ok" : "is-no"}"><td>${q.x[0]}</td><td>${q.x[1]}</td><td>${dec(h, q.z, 6)}</td><td>${q.y}</td><td>${g[k]} ${q.y === g[k] ? "✓" : "✗"}</td></tr>`).join("");
      root.querySelector("[data-s]").innerHTML = `Дұрыс: <b>${good} / 4</b>` + (good === 4 ? ` ✓ бұл салмақтармен нейрон ${NAMES[target]} амалын орындайды` : target === "xor" ? ". Бір нейрон XOR-ды шеше алмайды: нүктелерді бір түзу бөлмейді." : "");
      root.querySelector("[data-m]").textContent = !r ? "Салмақты сәл өзгертіп көр: жауап қай сәтте бұзылады?"
        : `x₁ = ${r.x[0]}, x₂ = ${r.x[1]} болғанда z = ${dec(h, r.z, 6)}, сондықтан ŷ = ${r.y}, ал керегі - ${g[bad]}. ` + (target === "xor" ? "Осы жолды түзетсең, басқа жолы бұзылады." : bad ? `Салмақты не ығысуды ${g[bad] ? "арттырып" : "азайтып"} көр.` : `Мұнда салмақ көмектеспейді, шешетіні - тек b.`);
      const prev = h.get("neuron", null) || {};
      h.put("neuron", { v, ok: good === 4 && target !== "xor" ? true : !!prev.ok, last: good });
      tried({ target, w1, w2, b, good, fix });
    };
    root.querySelector("[data-train]").addEventListener("click", () => {
      const { target, w } = read([]), r = epoch(w, target, 0.1);
      ep++;
      if (r.errs) fix++;
      h.fillForm(root, { w1: raw(r.w[0]), w2: raw(r.w[1]), b: raw(r.w[2]) });
      root.querySelector("[data-log]").textContent = `${ep}-дәуір: ${r.errs} қате, енді w₁ = ${dec(h, r.w[0], 6)}, w₂ = ${dec(h, r.w[1], 6)}, b = ${dec(h, r.w[2], 6)}.` + (r.errs ? "" : " Қате жоқ: салмақ өзгермеді.");
      draw();
    });
    root.querySelector("[data-reset]").addEventListener("click", () => { ep = fix = 0; h.fillForm(root, { w1: 0, w2: 0, b: 0 }); root.querySelector("[data-log]").textContent = ""; draw(); });
    // мақсат не салмақ қолмен өзгерсе, дәуір қайта саналады
    root.addEventListener("input", () => { ep = fix = 0; root.querySelector("[data-log]").textContent = ""; });
    live(root, draw);
  };

  // ---------------------------------------------------------------- 8. Жақын көрші зертханасы
  // Соңғы көршімен бірдей қашықтықта тұрып, тізімге сыймай қалған нүктелер және олардың таңдалуы болжамды өзгерте ме
  function ties(points, q, r) {
    const last = r.near[r.near.length - 1].d, eq = (d) => Math.abs(d - last) < 1e-6, ids = new Set(r.near.map((n) => n.i));
    const rest = points.map((p, i) => i).filter((i) => !ids.has(i) && eq(dist(points[i], q)));
    if (!rest.length) return { rest, sure: true };
    const kinds = Array.from(new Set(points.map((p) => p[2]))), sure = r.near.filter((n) => !eq(n.d)), free = r.near.length - sure.length;
    const pool = r.near.filter((n) => eq(n.d)).map((n) => n.c).concat(rest.map((i) => points[i][2]));
    const wins = kinds.some((c) => c !== r.label && sure.filter((n) => n.c === c).length + Math.min(free, pool.filter((x) => x === c).length) >= r.near.length / 2);
    return { rest, sure: !wins };
  }
  T.knn = (root, h) => {
    const P = h.DATA.points || [], st = h.get("knn", null) || {};
    const S = (v) => 16 + v * 20;
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("x", "Оқу сағаты, x (0-10)", "5", "number")}${h.field("y", "Ұйқы ұпайы, y (0-10)", "6", "number")}</div><p class="mk-note" data-w></p>
      <label class="mk-f"><span>Көрші саны, k</span><select name="k"><option>1</option><option selected>3</option><option>5</option><option>7</option></select></label>
      <p class="al-hint">Нүктені суреттің өзіне басып та қоюға болады.</p><p class="mk-f"><span>Ең жақын көршілер</span></p><ol class="al-near" data-n></ol></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-m></p><svg class="al-svg al-click" viewBox="0 0 232 232" role="img" aria-label="Оқушылардың нүктелері және жаңа оқушы"><g data-plot></g></svg>
      <p class="mk-note">${dot("al-a")} иә: өткен · ${dot("al-b")} жоқ: өтпеген · шаршы - жаңа оқушы</p></div></div>`;
    const tried = h.tries(root, "knn", [
      ["k = 7 болсын. Нүктені екі топтың арасына жылжытып, дауысты 4 : 3 етіп бөл.", (x) => x.k === 7 && Math.abs(x.gap) === 1, "Болжам бір-ақ дауысқа ілініп тұр: мұндай жердегі жауапқа сенім аз."],
      ["Нүкте орнынан қозғалмасын, k-ны ғана ауыстыр: болжам керісінше шықсын.", (x) => x.flip, "Шекарада жалғыз көрші бір жауап айтады, ал көбірек көрші қосылса, көпшілік басқа жақта болып шығуы мүмкін."],
      ["Аптасына 7 сағат не одан көп оқитын оқушыға құрал «өтпейді» десін.", (x) => x.x >= 7 && x.label === "жоқ", "Модель «білмеймін» демейді: деректе мұндай оқушы болмаса да, ең жақын көршіге қарап жауап бере салады."],
    ]);
    const v0 = Object.assign({ x: "5", y: "6" }, flat(st.v));
    ["x", "y"].forEach((k) => { v0[k] = String(v0[k]).replace(".", ","); });
    if (!["1", "3", "5", "7"].includes(String(v0.k))) v0.k = "3";
    h.fillForm(root, v0);
    const svg = root.querySelector("svg.al-click"), seen = {};
    svg.addEventListener("click", (e) => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 232, y = (e.clientY - r.top) / r.height * 232;
      h.fillForm(root, { x: raw(Math.max(0, Math.min(10, Math.round((x - 16) / 10) / 2))), y: raw(Math.max(0, Math.min(10, Math.round((216 - y) / 10) / 2))) });
      draw();
    });
    const draw = () => {
      const out = [], v = h.readForm(root), q = [limF(h, root.querySelector("[name=x]"), 0, 10, 5, "x", out), limF(h, root.querySelector("[name=y]"), 0, 10, 6, "y", out)], k = +v.k;
      const r = knn(P, q, k), ids = new Set(r.near.map((n) => n.i)), tie = ties(P, q, r), at = (i) => `(${P[i][0]}, ${P[i][1]})`;
      const rad = r.near[r.near.length - 1].d * 20, yes = r.votes["иә"] || 0, no = r.votes["жоқ"] || 0;
      root.querySelector("[data-w]").textContent = out.join(" ");
      root.querySelector("[data-plot]").innerHTML = '<path class="al-ax" d="M16 216H228M16 216V4"/>'
        + `<circle class="al-ring" cx="${S(q[0])}" cy="${232 - S(q[1])}" r="${rad.toFixed(1)}"/>`
        + P.map((p, i) => `<circle class="${p[2] === "иә" ? "al-a" : "al-b"}${ids.has(i) ? " al-tr" : ""}" cx="${S(p[0])}" cy="${232 - S(p[1])}" r="${ids.has(i) ? 7 : 5}"><title>${at(i)} ${p[2]}</title></circle>`).join("")
        + `<rect class="al-q" x="${S(q[0]) - 6}" y="${232 - S(q[1]) - 6}" width="12" height="12" rx="2"/>`
        + '<text class="al-tk" x="226" y="212" text-anchor="end">оқу сағаты →</text><text class="al-tk" x="20" y="12">ұйқы ұпайы ↑</text>'
        + [0, 5, 10].map((t) => `<text class="al-tk" x="${S(t)}" y="227" text-anchor="middle">${t}</text>${t ? `<text class="al-tk" x="13" y="${236 - S(t)}" text-anchor="end">${t}</text>` : ""}`).join("");
      root.querySelector("[data-n]").innerHTML = r.near.map((n) => `<li>${at(n.i)} - ${h.esc(n.c)}, d = ${dec(h, n.d)}</li>`).join("");
      root.querySelector("[data-s]").innerHTML = `Болжам: <b>${r.label === "иә" ? "өтеді" : "өтпейді"}</b> (иә: ${yes}, жоқ: ${no})`;
      root.querySelector("[data-m]").textContent = (r.near[0].d > 3 ? `Ең жақын көршінің өзі ${dec(h, r.near[0].d)} қашықтықта: деректе мұндай оқушы жоқ, болжамға сенім аз.`
        : k === 1 ? "Бәрін жалғыз көрші шешіп тұр: ол кездейсоқ ерекше нүкте болса, болжам да қате шығады."
          : !yes || !no ? "Дауыстың бәрі бір жақта: бұл маңда екі топ араласпаған."
            : Math.abs(yes - no) === 1 ? "Айырма бір-ақ дауыс: k не нүкте сәл өзгерсе, болжам да өзгеруі мүмкін." : "Көпшілік анық, бірақ қарсы дауыс та бар.")
        + (tie.rest.length ? ` Соңғы көршімен бірдей қашықтықта тағы ${tie.rest.map(at).join(", ")} тұр: ${tie.sure ? "қайсысы алынса да, болжам сол" : "қайсысы алынғанына қарай болжам өзгереді"}.` : "");
      const prev = h.get("knn", null) || {}, done = Array.from(new Set((Array.isArray(prev.tried) ? prev.tried.filter((n) => [1, 3, 5, 7].includes(n)) : []).concat(k))).sort((a, b) => a - b);
      h.put("knn", { v, tried: done, ok: done.length >= 2 });
      const key = q.join("|"), was = seen[key] = seen[key] || new Set();
      was.add(r.label);
      tried({ x: q[0], y: q[1], k, label: r.label, gap: yes - no, flip: was.size > 1 });
    };
    live(root, draw);
  };

  // ---------------------------------------------------------------- 9. Шифр зертханасы
  const HELLO = "Сәлем, ертең кітапханада кездесеміз";
  T.cipher = (root, h) => {
    const abc = h.DATA.abc || "", st = h.get("cipher", null) || {}, MAXK = Math.max(1, abc.length - 1);
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("t", "Мәтін (ешқайда жіберілмейді және сақталмайды)", HELLO, "area")}
      <div class="mk-row">${h.field("k", `Кілт k (1-${MAXK})`, "3", "number")}</div><p class="mk-note" data-w></p>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-enc>Шифрла</button> <button type="button" class="btn secondary" data-dec>Шифрын аш</button> <button type="button" class="btn secondary" data-brk>Кілтсіз бұз</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big">Нәтиже</p><p class="al-out" data-o></p><p class="mk-note" data-m></p><p><button type="button" class="btn secondary" data-use>Нәтижені өріске қой</button></p><div class="al-log" data-b></div></div></div>
      <h3>XOR: байттарды кілтпен араластыру</h3><div class="mk-grid2" data-xor><div>${h.field("xt", "Мәтін", "AO17")}${h.field("xk", "Кілт", "кілт")}</div>
      <div class="mk-out" aria-live="polite"><p class="al-hex" data-x></p><p class="mk-note" data-xm></p></div></div>`;
    const box = root.querySelector(".mk-grid2"), xbox = root.querySelector("[data-xor]"), $ = (s) => root.querySelector(s), out = $("[data-o]"), use = $("[data-use]");
    h.fillForm(box, { t: HELLO, k: "3" });
    h.fillForm(xbox, { xt: "AO17", xk: "кілт" });
    const tried = h.tries(root, "cipher", [
      ["Шифрлы мәтінді «Шифрын аш» батырмасынсыз аш: тек «Шифрла» мен басқа кілт керек.", (x) => x.round, "Жылжытулар қосылып, әр әріп толық айналып, өз орнына келді: Цезарьда шифрлау мен ашу - бір амал."],
      ["Кемінде 8 әріптен мәтін құрап, шифрла: «Кілтсіз бұз» ұсынған үш кілттің бірі де дұрыс болмасын.", (x) => x.miss, "Жиілік - ықтималдық, заң емес: қысқа не әдейі таңдалған мәтінде ол жаңылады."],
      ["XOR бөлімінде мәтінге сондай кілт тап: шифрдың әр байты 00 болсын.", (x) => x.zero, "Бірдей екі байттың XOR-ы - 0. Шифрда тек 00 тұрса, кілт мәтіннің өзі екенін бөтен адам да бірден байқайды."],
    ]);
    const mark = (k) => { const s = Object.assign({}, h.get("cipher", null) || st); s[k] = true; s.ok = !!(s.enc && s.broke); h.put("cipher", s); };
    const letters = (t) => Array.from(String(t).toLowerCase()).filter((c) => abc.includes(c)).length;
    // mode: нәтижеде тұрғаны - өрістегі мәтіннің шифры («enc»), ашылғаны («dec») не ештеңе (мәтін өзгерді).
    // origin: осы бетте шыққан шифр -> {first: алғашқы мәтіні, k: жылжытулардың қосындысы}; өріске батырмамен де, көшіріп те қойылуы мүмкін
    let mode = null, K = 3, total = 0;
    const origin = new Map();
    const text = () => String(h.readForm(box).t || "").normalize("NFC");
    const run = (m) => {
      const w = [], t = text();
      K = limF(h, $("[name=k]"), 1, MAXK, 3, "k", w, true);
      const alien = (t.match(/\p{L}/gu) || []).length - letters(t);
      if (alien > 0) w.push(`Әліпбиде жоқ әріп саны: ${h.fmt(alien)}. Цезарь қазақ әліпбиімен жылжытады, ал латын әрпі сол күйі қалады.`);
      $("[data-w]").textContent = w.join(" ");
      mode = m && t.trim() ? m : null;
      out.textContent = mode ? caesar(t, mode === "enc" ? K : -K, abc) : "";
      use.style.display = mode && letters(t) ? "" : "none";
      $("[data-m]").textContent = !t.trim() ? "Мәтін жаз не қой." : !mode ? "Мәтін өзгерді: енді шифрла, аш не кілтсіз бұз."
        : !letters(t) ? "Қазақ әрпі жоқ, сондықтан ештеңе жылжымады." : mode === "enc" ? `Әр әріп әліпбиде ${K} орын алға жылжыды, бос орын мен тыныс белгісі өзгермеді.` : `Әр әріп ${K} орын артқа жылжыды. Оқылмаса, кілт басқа.`;
      if (mode !== "enc" || !letters(t)) return;
      const from = origin.get(t) || { first: t, k: 0 }, res = out.textContent;
      total = from.k + K;
      if (origin.size > 200) origin.clear();
      if (res !== from.first) origin.set(res, { first: from.first, k: total });
      tried({ round: from.k > 0 && res === from.first });
    };
    const brk = (html) => { $("[data-b]").innerHTML = html; };
    run("enc");
    box.addEventListener("input", (e) => { brk(""); run(e.target.name === "k" ? mode : null); });
    $("[data-enc]").addEventListener("click", () => {
      brk(""); run("enc");
      if (mode === "enc") mark("enc");
    });
    $("[data-dec]").addEventListener("click", () => { brk(""); run("dec"); });
    use.addEventListener("click", () => { h.fillForm(box, { t: out.textContent }); brk(""); run(null); $("[data-enc]").focus(); $("[data-m]").textContent = "Нәтиже өріске көшті: енді оны аш, бұз не қайта шифрла."; });
    $("[data-brk]").addEventListener("click", () => {
      const own = mode === "enc", t = own ? out.textContent : text(), f = freq(t, abc).slice(0, 5), g = guesses(t, abc), n = letters(t);   // шифр нәтижеде тұрса, соны бұзамыз, өрістегі ашық мәтінді емес
      if (!g.length) { brk("Бұзатын шифрлы мәтінді жаз не алдымен шифрла."); return; }
      const cut = (s) => s.length > 120 ? s.slice(0, 120) + "..." : s;
      brk(`<p>${own ? "Нәтижедегі шифрды" : "Өрістегі мәтінді"} бұзып көреміз. Ең жиі әріптер: ${f.map(([c, m]) => `«${h.esc(c)}» ${m}`).join(", ")}.</p><ul class="mk-tips">${["а", "е", "ы"].map((c, i) => `<li>Ең жиісі «${c}» болса, кілт = <b>${g[i]}</b>: <i>${h.esc(cut(caesar(t, -g[i], abc)))}</i></li>`).join("")}</ul><p>Қай жолы оқылса, кілті сол.${n < 40 ? ` Мәтінде ${n} әріп қана бар: қысқа мәтінде жиілік жиі алдайды.` : ""}</p>`);
      mark("broke");
      const from = origin.get(t), keys = own ? [K, total % abc.length] : from ? [from.k % abc.length] : [0];   // шифрды өріске көшіріп бұзса да саналады
      tried({ miss: n >= 8 && keys.every((k) => k && !g.includes(k)) });
    });
    const xd = () => {
      const v = h.readForm(xbox), pb = bytes(v.xt), kb = bytes(v.xk), c = xor(pb, v.xk), cut = (a) => hex(a.slice(0, 64)) + (a.length > 64 ? " ..." : "");
      if (!pb.length || !kb.length) { $("[data-x]").textContent = pb.length ? "Кілтті жаз: кілтсіз мәтін шифрланбай, сол күйі қалады." : "Мәтінді жаз."; $("[data-xm]").textContent = ""; return; }
      const back = new TextDecoder().decode(new Uint8Array(xor(c, v.xk)));
      $("[data-x]").innerHTML = `Мәтіннің байттары: <code>${cut(pb)}</code><br>XOR кілтпен: <code>${cut(c)}</code><br>Қайта XOR: <b>${h.esc(back.length > 200 ? back.slice(0, 200) + "..." : back)}</b> - сол кілт шифрды ашады.`;
      $("[data-xm]").textContent = `Мәтін - ${h.fmt(pb.length)} байт, кілт - ${h.fmt(kb.length)} байт (бір қазақ әрпі - 2 байт). ` + (kb.length < pb.length ? "Кілт қысқа, сондықтан ол қайталанып жатыр: ұзын мәтінде бұл із қалдырады." : "Кілт мәтіннен қысқа емес: қайталанбайды.");
      tried({ zero: pb.length > 1 && c.every((b) => b === 0) });
    };
    live(xbox, xd);
  };

  W.AO17SkillPack = Object.assign(W.AO17SkillPack || {}, {
    spot: (s) => ((s.spot || {}).score || 0) >= 7,
    safe: (s) => ((s.safe || {}).score || 0) >= 7,
    prompt: (s) => !!(s.prompt || {}).ok,
    verify: (s) => ((s.verify || {}).score || 0) >= 7,
    honest: (s) => ((s.honest || {}).score || 0) >= 7 && !!(s.honest || {}).noteOk,
    neuron: (s) => !!(s.neuron || {}).ok,
    cipher: (s) => !!(s.cipher || {}).ok,
  });
  W.AO17AiLit = { lim, ties, knn, dist, epoch, neuronRows, caesar, freq, guesses, xor, bytes, hex, promptParts, GATES };   // тесттер үшін
})();
