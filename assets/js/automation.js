/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 AI & Business Automation академиясының 1-модуліндегі 8 құрал (tools/academy/automation.py). Қозғалтқыш - assets/js/career.js:
   ол осы файлдан кейін жүктеліп, window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен
   «Автоматтандыру ұсынысын» белгілейді. Сценарий: «Сапар Логистика» қолдау бөлімі (сандар шартты). Барлық есеп браузерде,
   дерек тек осы құрылғыда (localStorage «ao17:automation»): sipoc, lane, asis, bn, matrix, roi, flow, reqs, proposal. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  // Сан жазу: 1234.56 -> «1 234,6», теріс сан «−» белгісімен, «-0» болмайды
  const dec = (x, d) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d }).format(x).replace(/^-(?=0(?:,0+)?$)/, "").replace(/^-/, "−");
  const fmt = (x) => dec(x, 0), cf = (x) => dec(x, x < 1 ? 2 : 1), okNum = (x) => typeof x === "number" && isFinite(x);
  // Сан оқу: «15 000 ₸», «2,2», «2.2», ақшада «15.000» да он бес мың. Сан болмаса - NaN
  const parse = (v, money) => {
    let t = String(v == null ? "" : v).replace(/[\s₸%]/g, "").replace(/[−–]/g, "-").replace(/(?:тг|теңге)\.?$/i, "");
    if (/^-?\d{1,3}(?:[.,]\d{3}){2,}$/.test(t) || (money && /^-?\d{1,3}[.,]\d{3}$/.test(t))) t = t.replace(/[.,]/g, "");
    return /^[-+]?(?:\d+[.,]?\d*|[.,]\d+)$/.test(t) ? parseFloat(t.replace(",", ".")) : NaN;
  };
  /* Сан өрістерін оқу. rd(өріс, атауы, {min, max, def, eg, money, int}) шекке сыймаған не сан емес мәнді үнсіз өзгертпейді: себебін tell() шығарады. */
  const WARN = '<p class="mk-note" data-w style="color:var(--bad)"></p>', NUM = 'type="text" inputmode="decimal" autocomplete="off"';
  const reader = (root) => {
    const bad = [];
    const rd = (inp, name, o) => {
      const { min = 0, max = 1e6, def = 0, eg = "15", money, int } = o, raw = inp.value.trim(), x = parse(raw, money);
      let r = x, say = "";
      if (!raw) { r = def; say = `бос тұр, есепке ${dec(r, 2)} алынды.`; }
      else if (isNaN(x)) { r = def; say = `санды цифрмен жаз, мысалы ${eg}. Әзірге есепте ${dec(r, 2)}.`; }
      else if (x < min || x > max) { r = Math.min(max, Math.max(min, x)); say = `${dec(min, 2)} - ${dec(max, 2)} аралығында жаз, есепке ${dec(r, 2)} алынды.`; }
      else if (int && x % 1) { r = Math.round(x); say = `бүтін сан керек, есепке ${fmt(r)} алынды.`; }
      if (say) { inp.setAttribute("aria-invalid", "true"); bad.push(`«${name}»: ${say}`); } else inp.removeAttribute("aria-invalid");
      return r;
    };
    const tell = () => { root.querySelector("[data-w]").textContent = bad.slice(0, 3).join(" ") + (bad.length > 3 ? ` Тағы ${bad.length - 3} өрісті тексер.` : ""); };
    return { rd, tell, bad };
  };
  const lessonId = () => ((document.querySelector("[data-mk-lesson]") || {}).dataset || {}).mkLesson || "";
  // Тармақ: [атауы, дұрыс па, кеңес, әлі бос па]. Бос өріс қате емес: «○» белгісімен тұрады
  const checks = (h, list) => list.map(([t, ok, tip, empty]) => `<li class="${empty ? "" : ok ? "is-ok" : "is-no"}"><b>${empty ? "○" : ok ? "✓" : "✗"} ${h.esc(t)}</b>${(ok && !empty) || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const words = (t) => String(t || "").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
  const tidy = (t) => String(t == null ? "" : t).replace(/\s+/g, " ").trim(), bare = (t) => tidy(t).replace(/[\s.,;:]+$/, "");
  const uniq = (xs) => [...new Set(xs.map((x) => tidy(x).toLowerCase()))];
  // \b кирилл әрпін сөз деп санамайды, сондықтан сөздің шекарасы \p{L} арқылы: «ретінде», «қатесіз», «сондай» жаңылдырмайды
  const NUMBER = /\d|(?<!\p{L})(?:екі|үш|төрт|бес|алты|жеті|сегіз|тоғыз|он|жиырма|отыз|қырық|елу|жүз|мың|миллион|жарты)(?!\p{L})|(?<!\p{L})бір\s+(?:жұмыс\s+)?(?:күн|сағат|апта|ай|минут|секунд|тәулік|жыл)/iu;
  const MEASURE = /\d|%|₸|(?<!\p{L})(?:минут|секунд|сағат|тәулік|апта|теңге|күн(?!\p{L}|делік)|күн(?:де|нен|ге|і|інде|нің)(?!\p{L})|ай(?:ы|ына|да|дан|лық)?(?!\p{L})|дана(?!\p{L})|рет(?:тен)?(?!\p{L}))/iu;
  const DONE = /(?:[ыі]л|[аеуүыі]н|[ыі]с|ал|ел)(?:ды|ді|ты|ті|ған|ген)(?!\p{L})/iu;   // аяқталған күй: «қайтарылды», «өзгертілді», «алды»
  // Сөйлем аяғындағы өткен шақ та күй: «хат кетті», «іс бітті», «тапсырыс дайын». «Сәтті», «жауапты» секілді сын есім емес
  const FIN = /(?:[дт][ыі]|[ғқгк][ае]н|^дайын|^жабық)$/iu, ADJ = /^(?:сәтті|тәтті|тиімді|жауапты|қымбатты|маңызды|құнды|сенімді|қажетті|міндетті|түсінікті|жағымды|білімді|мәнді|сапалы|бүкіл|үлкен)$/iu;
  const isDone = (t) => DONE.test(t) || String(t || "").split(/[.,;!\n]|\s+және\s+/).some((c) => { const w = words(c), x = w[w.length - 1] || ""; return w.length > 1 && FIN.test(x) && !ADJ.test(x); });
  const VAGUE = /(?<!\p{L})(?:жылдам|тез|ыңғайлы|риза|разы|жақсы|жақсар|әдемі|қуан|қанағат|көңілі|ұна[дйт]|барынша|бақытты)/iu;
  const vagueIn = (t) => VAGUE.test(t || "") && !/\d/.test(t);   // «2 секундтан тез емес» өлшенеді
  const grow = (n) => { n.querySelectorAll("textarea").forEach((x) => { if (x.offsetParent && x.scrollHeight > x.clientHeight + 2) x.style.height = `${x.scrollHeight + 4}px`; }); };   // ұзын мәтін өрістің ішінде жасырынбайды
  const rec = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);   // құрылғыдағы жазба бүлінсе де, құрал ашылады
  const strs = (v) => Object.fromEntries(Object.entries(rec(v) || {}).filter(([, x]) => typeof x === "string"));
  const objs = (v) => (Array.isArray(v) ? v.filter(rec) : []);
  const ICO = 'style="min-width:32px;min-height:32px;margin-left:4px"';   // саусақ басатын батырма
  /* «Мысалды толтыру»: өрістер бос тұрғанда ғана көрінеді, сондықтан оқушының өз мәтіні өшпейді; мысалдың өзі тұрғанда «Тазалау» болады.
     Тиілмеген мысал оқушының жұмысы деп саналмайды. */
  const SAMPLE_BTN = '<p data-exw><button type="button" class="btn secondary" data-ex>Мысалды толтыру</button></p>';
  const same = (v, ex) => Object.keys(ex).every((k) => tidy(v[k]) === tidy(ex[k]));
  const sampler = (root, form, h, ex, draw, blank) => {
    const btn = root.querySelector("[data-ex]");
    btn.addEventListener("click", () => { h.fillForm(form, same(h.readForm(form), ex) ? blank : ex); draw(); });
    return (v) => {
      const on = same(v, ex), none = Object.keys(blank).every((k) => blank[k] || !tidy(v[k]));
      btn.textContent = on ? "Тазалау" : "Мысалды толтыру";
      btn.parentNode.hidden = !on && !none;
      return on;
    };
  };
  function download(name, obj) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ================================================================ 1. SIPOC
  const SIP = { trigger: "Клиент тауар келмегенін не бүлінгенін хабарлады", s: "Клиент, қойма, курьер", i: "Хат, тапсырыс нөмірі, фото", p: "Өтінімді жікте\nТапсырысты тап\nСебебін тексер\nШешім қабылда\nАқшаны қайтар және хабарла",
    o: "Ақша 3 жұмыс күні ішінде қайтарылды", c: "Клиент, бухгалтерия", owner: "Қолдау бөлімінің басшысы" };
  const SIP0 = Object.fromEntries(Object.keys(SIP).map((k) => [k, ""]));
  // Бір қадамда екі әрекет: үтір не «және» етістіктен кейін тұр. «Нан, сүт және ет сатып ал» - бір әрекет, ал «қайтар және хабарла» сабақта бір қадам
  const ACT1 = /^(?:та[пб]|тексер|жаз|бер|ал|жібер|жікте|оқ[ыи]|қара|ізде|сал|қой|аш|жа[пб]|қайтар|таңда|есепте|сұра|әкел|апар|төле|қабылда|хабарла|жина|бөл|сана|өлше|пісір|дайында|тарат|енгіз|тірке|белгіле|сақта|тазала|шығар|орында|рәсімде|раста|сат|жеткіз|ора|жөнелт|түзет|өзгерт|өшір|қос|байланыс|келіс|шеш|таны|жу|тасы|көрсет|ескерт|баста|аяқта|күт|тыңда|салыстыр)(?:ы?п|іп|у|й?[ыі]?ңыз|й?[ыі]?ңіз|[дт][ыі]|[аейи]?й?[дт][ыі]|й?м[ыі]н)?$/iu;
  const ACT2 = /(?:[ае]у|[лдт][ае]п|[рлтзнсш][ыі]п)$/iu, NOUN = /^(?:мектеп|кітап|талап|тәртіп|тау|қалау|аптап)$/iu;
  const manyActs = (x) => {
    const t = x.replace(/(?:,|\s+және)\s+(?:\p{L}+\s+)?хабарла\p{L}*\.?$/iu, "");
    return [...t.matchAll(/(\p{L}+)(?:\s+(?:да|де|та|те))?\s*(?:[,;→/]|(?<=\s)және(?!\p{L}))/giu)].some((m) => ACT1.test(m[1]) || (ACT2.test(m[1]) && !NOUN.test(m[1])));
  };
  T.sipoc = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${SAMPLE_BTN}
      ${h.field("trigger", "Триггер: процесті қандай оқиға бастайды", "Клиент тауар келмегенін хабарлады")}
      ${h.field("s", "S - жеткізуші: кіріс кімнен келеді", "Клиент, қойма, курьер")}
      ${h.field("i", "I - кіріс: процеске не кіреді", "Хат, тапсырыс нөмірі, фото")}
      <label class="mk-f"><span>P - қадамдар: әр жолға бір қадам, етістікпен</span><textarea name="p" rows="6" placeholder="Өтінімді жікте&#10;Тапсырысты тап&#10;Себебін тексер&#10;Шешім қабылда&#10;Ақшаны қайтар және хабарла"></textarea></label>
      ${h.field("o", "O - шығыс: өлшенетін нәтиже", "Ақша 3 жұмыс күні ішінде қайтарылды")}
      ${h.field("c", "C - клиент: нәтижені кім алады", "Клиент, бухгалтерия")}
      ${h.field("owner", "Процестің иесі", "Қолдау бөлімінің басшысы")}
      </div><div class="mk-out" aria-live="polite"><h3>Тексеріс</h3><p class="mk-score" data-s></p><ul class="mk-tips" style="list-style:none;padding-left:0" data-c></ul></div></div><div class="au-sipoc" data-v></div>`;
    h.fillForm(root, strs(h.get("sipoc", null)));
    const tried = h.tries(root, "sipoc", [
      ["Мысалды аш та, бір ғана өрісін өзгертіп, екі белгіні бірден ✗ қыл.", (x) => x.diff === 1 && x.bad >= 2, "Қадамдар бағаны ең осал: ірілігі де, жазылуы да сонда бұзылады. Картаны тексергенде содан баста."],
      ["Шығысында бірде-бір сан жоқ, бірақ жеті белгісі де ✓ болатын карта жаса.", (x) => x.ok && !NUMBER.test(x.v.o), "Нәтиже тек сан емес, тексерілетін күй де болады: іс не бітті, не бітпеді, ортасы жоқ."],
      ["Ақша қайтарудан мүлде басқа процесті дәл 4 қадамға сыйғыз: бәрі ✓ болсын.", (x) => x.ok && x.n === 4 && x.fresh && !/(?:ақша|сома|төлем)[^\n]*қайтар/i.test(Object.values(x.v).join("\n")), "Төрт ірі қадамды кез келген адам бір қарап түсінеді. Ұсақ әрекеттер келесі сабақтың картасында көрінеді."],
    ]);
    const draw = () => {
      const v = h.readForm(root), steps = lines(v.p).map((x) => x.replace(/^(?:\d+\s*[.)]|[-•*])\s*/, "")).filter(Boolean);
      const blank = Object.values(v).every((x) => !tidy(x)), ex = swap(v), many = steps.filter(manyActs), short = steps.filter((x) => words(x).length < 2), n = steps.length;
      const has = (t) => words(t).length > 0, io = has(v.s) && has(v.i) && has(v.c);
      const list = [
        ["Триггер жазылған", words(v.trigger).length > 1, "Процесті бастайтын нақты оқиғаны бір сөйлеммен жаз: кім не істеді, не болды?", !tidy(v.trigger)],
        ["Жеткізуші, кіріс және клиент толтырылған", !!io, "Бос баған қалмасын.", !io],
        [`Қадам саны: ${n} (керегі 4-7)`, n >= 4 && n <= 7, !n ? "Процестің басынан аяғына дейінгі ірі қадамдарын жаз." : n < 4 ? "Процесті тым ірі бөлдің: тағы қадам қос." : "Қадамдарды біріктір: SIPOC - ірі көрініс.", !n],
        ["Әр қадам кемінде екі сөз: әрекет және оның нысаны", n > 0 && !short.length, short.length ? `Мысалы «${short[0]}»: не істелетіні көрінбей тұр.` : "", !n],
        ["Бір қадамда бір әрекет", n > 0 && !many.length, many.length ? `«${many[0]}» - бірнеше әрекет болса, бөл.` : "", !n],
        ["Шығыс өлшенеді (уақыт, сан не күй)", !vagueIn(v.o) && (MEASURE.test(v.o) || isDone(v.o)), "Мысалы «3 жұмыс күні ішінде», «24 сағатта» не аяқталған күй: «қайтарылды».", !tidy(v.o)],
        ["Процестің иесі аталған", /\p{L}{3}/u.test(v.owner), "Нәтижеге кім жауап береді?", !tidy(v.owner)],
      ];
      const good = list.filter((x) => x[1]).length, ok = good === list.length, first = list.find((x) => !x[1]);
      root.querySelector("[data-s]").innerHTML = `<b>${good} / ${list.length}</b> ` + (blank ? "Бос өрістерді толтыра баста не мысалды аш: жеті белгі бірден тексеріледі."
        : ex ? "Бұл - сабақтың мысалы. Оны өз процесіңмен ауыстыр: мысал пакетке есептелмейді."
        : ok ? "Процестің басы мен аяғы көрініп тұр. Енді әр қадам етістікпен аяқтала ма, өзің қара." : `Келесі түзететін жерің - «${h.esc(first[0])}».`);
      root.querySelector("[data-c]").innerHTML = checks(h, list);
      const col = (k, t, x) => `<div><b>${k}</b><small>${t}</small><p>${h.esc(x || "-")}</p></div>`;
      root.querySelector("[data-v]").innerHTML = col("S", "жеткізуші", v.s) + col("I", "кіріс", v.i)
        + `<div><b>P</b><small>процесс</small>${n ? `<ol>${steps.map((x) => `<li>${h.esc(x)}</li>`).join("")}</ol>` : "<p>-</p>"}</div>` + col("O", "шығыс", v.o) + col("C", "клиент", v.c);
      h.put("sipoc", Object.assign({}, v, { ok: ok && !ex, steps: n }));
      tried({ v, ok: ok && !ex, n, bad: list.filter((x) => !x[1] && !x[3]).length, fresh: ["trigger", "p", "o"].every((k) => tidy(v[k]) !== tidy(SIP[k])), diff: Object.keys(SIP).filter((k) => tidy(v[k]) !== tidy(SIP[k])).length });
    };
    const swap = sampler(root, root, h, SIP, draw, SIP0);
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 2. Жолақты диаграмма (a02 - «lane», a06 - «asis»)
  const TYPES = [["manual", "Қолмен"], ["system", "Жүйе"], ["decision", "Шешім"], ["wait", "Күту"]];
  const SAMPLE = [["Хат жазады", 0, "manual"], ["Өтінімді оқып, жіктейді", 1, "manual"], ["Тапсырысты үш жүйеден іздейді", 1, "manual"],
    ["Сома 50 000 ₸-ден көп пе?", 1, "decision"], ["Менеджердің тексерісін күтеді", 2, "wait"], ["Шешім қабылдайды", 2, "manual"],
    ["Ақшаны қайтарады", 3, "manual"], ["Клиентке жазады", 1, "manual"]];
  const ASEL = [["Хатты оқиды", 1, "manual"], ["Тапсырысты табады", 1, "manual"], ["Менеджерге жібереді", 1, "manual"], ["Шешеді", 2, "manual"], ["Ақшаны қайтарады", 3, "manual"]];   // 6-сабақ: басшының сөзі
  T.swimlane = (root, h) => {
    const key = lessonId() === "a06" ? "asis" : "lane", own = key === "asis";
    const roles = (h.DATA.roles || ["Клиент", "Қолдау маманы", "Менеджер", "Бухгалтерия", "Жүйе"]);
    const make = (xs) => xs.map(([t, l, k]) => ({ t, lane: roles[l], type: k }));
    let st = h.get(key, null), gone = null;
    if (!st || !Array.isArray(st.steps)) st = { steps: own ? [] : make(SAMPLE) };
    st.steps = st.steps.filter((x) => x && x.t && typeof x.t === "string" && roles.includes(x.lane) && TYPES.some((t) => t[0] === x.type));
    root.innerHTML = `<form class="au-add" data-add><div class="mk-row">
        <label class="mk-f" style="flex:1 1 240px"><span>Қадам</span><input name="t" autocomplete="off" maxlength="80" placeholder="${own ? "Тапсырыс нөмірін сұрайды" : "Тапсырысты іздейді"}"></label>
        <label class="mk-f mk-f-s"><span>Рөл</span><select name="lane" style="min-height:46px">${roles.map((r) => `<option>${h.esc(r)}</option>`).join("")}</select></label>
        <label class="mk-f mk-f-s"><span>Түрі</span><select name="type" style="min-height:46px">${TYPES.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label>
        <button class="btn secondary" type="submit" style="margin-bottom:12px">Қосу</button></div></form>
      <p data-exw><button type="button" class="btn secondary" data-ex>${own ? "Әселдің нұсқасынан бастау" : "Мысал картаны салу"}</button> <button type="button" class="btn secondary" style="margin:6px 0" data-undo>Өшкен картаны қайтару</button></p>
      <div class="au-lanes-w" tabindex="0" role="region" aria-label="Жолақты диаграмма"><div class="au-lanes" data-g></div></div>
      <p class="mk-note">↪ - жұмыс басқа рөлге өтті, үзік жиек - күту, сүйір жиек - шешім. Карта экранға сыймаса, жанына қарай сырғыт.</p>
      <ul class="mk-kpis" data-k aria-live="polite"></ul>
      <p data-m aria-live="polite"></p>
      <ol class="au-steps" data-l></ol>
      <p class="mk-note">${own ? "Бұл as-is картасы 10-сабақтағы ұсыныс жинағына кіреді: кемінде 6 қадам, бір шешім және бір күту керек." : "<span data-ow></span>"} <button type="button" class="mk-link" data-clear>Картаны тазалау</button></p>`;
    const S0 = SAMPLE.map((x) => x[0]).sort().join("|");
    // Екі сабақ бір құралды қолданады, бірақ тапсырмасы бөлек: белгілері де бөлек сақталады
    const tried = own ? h.tries(root, "asis", [
      ["Маманның жасырын жұмысын аш: Қолдау маманында қатарынан кемінде 4 қолмен қадам тұрсын.", (x) => x.run >= 4, "Сырттан бұл - «тапсырысты табады» деген бір қадам. Ішінде бірнеше жүйе мен бірнеше іздеу жатыр."],
      ["Клиенттің жауабын күтуді екі маман қадамының арасына, «Клиент» жолағына қой да, қолдан-қолға беру санын бақыла.", (x) => x.mid, "Бір ерекше жағдай екі беру қосты: сұрақ клиентке кетті, жауап маманға қайтты. Нөмірсіз хаттың құны осы."],
      ["Кемінде 9 қадам мен 2 шешімі бар картада екі күту екі бөлек рөлде тұрсын.", (x) => x.steps >= 9 && x.decisions >= 2 && x.waitLanes >= 2, "Әселдің бес қадамында бұл күтулердің бірі де жоқ еді. Уақыт көбіне басшы айтпаған жерде өтеді."],
    ]) : h.tries(root, "swimlane", [
      ["Мысалдың сегіз қадамын да қалдырып, қолдан-қолға беру санын 3-ке түсір.", (x) => x.names === S0 && x.lanes0 && x.handoffs <= 3, "Қадам өзгерген жоқ, тек реті ауысты. Бірақ жаңа рет шынымен жүре ме, оны әрдайым процестің иесінен сұра."],
      ["Енді картаны 5 қадамға дейін қысқарт, бірақ қолдан-қолға беру 4-тен азаймасын.", (x) => x.steps > 0 && x.steps <= 5 && x.handoffs >= 4, "Қысқа процесс те кезекке толы болуы мүмкін: бір рөлдің ішіндегі қадамды алып тастау беруді азайтпайды."],
      ["Күтуі жоқ, шешімі бар карта сал: кемінде 6 қадам, қолдан-қолға беру 2-ден аспасын.", (x) => x.steps >= 6 && x.waits === 0 && x.decisions >= 1 && x.handoffs <= 2, "Ортадағы бір рөлді босатсаң, екі беру бірден жоғалады: жұмыс оған барып, қайта оралмайды."],
    ]);
    const save = () => {
      const s = st.steps, hand = s.slice(1).filter((x, i) => x.lane !== s[i].lane).length;
      st.stats = { steps: s.length, handoffs: hand, waits: s.filter((x) => x.type === "wait").length, decisions: s.filter((x) => x.type === "decision").length, manual: s.filter((x) => x.type === "manual").length };
      h.put(key, st);
      return st.stats;
    };
    const mean = (m) => {
      if (!m.steps) return own ? "Карта әзірге бос. Ерланның сөзінен бірінші әрекетті қос не басшының нұсқасынан бастап, ол айтпаған қадамдарды тап." : "Карта бос: бірінші қадамды қос не мысал картаны сал.";
      if (m.steps < 2) return "Бір қадам - әлі процесс емес: одан кейін не болады?";
      const a = m.handoffs ? `Өтінім бір рөлден екіншісіне ${m.handoffs} рет өтеді: әр өткен жерде ол біреудің кезегінде тұрып қалуы мүмкін.` : "Бәрін бір рөл жасайды: беру жоқ, бірақ бүкіл жүктеме де соның мойнында.";
      const b = m.handoffs && !m.waits ? " Күту әлі белгіленбеген: жұмысты келесі рөл шынымен бірден қолға ала ма?" : m.waits ? " Күтуді алдымен қара: онда ешкім жұмыс істемейді, ал уақыт өтеді." : "";
      return a + b + (m.decisions ? "" : " Шешім де жоқ: әр өтінім дәл осы жолмен жүре ме?");
    };
    const draw = () => {
      const s = st.steps, used = roles.filter((r) => s.some((x) => x.lane === r)), lanes = used.length ? used : roles.slice(0, 3);
      const g = root.querySelector("[data-g]");
      g.style.setProperty("--n", Math.max(1, s.length));
      g.innerHTML = lanes.map((r, i) => `<b class="au-ln" style="grid-row:${i + 1}">${h.esc(r)}</b>`).join("")
        + lanes.map((r, i) => `<i class="au-row" style="grid-row:${i + 1}" aria-hidden="true"></i>`).join("")
        + s.map((x, k) => {
          const row = lanes.indexOf(x.lane) + 1, prev = s[k - 1], hand = prev && prev.lane !== x.lane;
          return `<span class="au-st au-${x.type}${hand ? " is-hand" : ""}" style="grid-row:${row};grid-column:${k + 2};overflow-wrap:anywhere;max-width:12rem"><em>${k + 1}</em>${h.esc(x.t)}</span>`;
        }).join("");
      const m = save();
      root.querySelector("[data-k]").innerHTML = `<li><b>${m.steps}</b> қадам</li><li><b>${m.handoffs}</b> қолдан-қолға беру</li><li><b>${m.waits}</b> күту</li><li><b>${m.decisions}</b> шешім</li><li><b>${m.manual}</b> қолмен</li>`;
      root.querySelector("[data-m]").textContent = mean(m);
      const names = s.map((x) => x.t).sort().join("|"), ow = root.querySelector("[data-ow]");
      if (ow) ow.textContent = names === S0 ? "Мысал карта салынып тұр: оны өзгертіп не өшіріп, өз процесіңді сал." : "Картаң осы құрылғыда сақталады.";
      const mv = (k, d, off) => `<button type="button" class="mk-link" ${off ? 'disabled style="min-width:32px;min-height:32px;margin-left:4px;opacity:.3;cursor:default"' : ICO} data-mv="${k}" data-d="${d}" aria-label="${k + 1}-қадамды ${d < 0 ? "жоғары" : "төмен"}">${d < 0 ? "↑" : "↓"}</button>`;
      root.querySelector("[data-l]").innerHTML = s.map((x, k) => `<li><span style="min-width:0;overflow-wrap:anywhere">${k + 1}. ${h.esc(x.t)} <small>${h.esc(x.lane)} · ${TYPES.find((t) => t[0] === x.type)[1]}</small></span>`
        + `<span style="flex:none">${mv(k, -1, !k)}${mv(k, 1, k === s.length - 1)}<button type="button" class="mk-link" ${ICO} data-del="${k}" aria-label="${k + 1}-қадамды өшіру">✕</button></span></li>`).join("");
      root.querySelector("[data-exw]").hidden = !!s.length;
      root.querySelector("[data-undo]").hidden = !gone;
      root.querySelector("[data-clear]").hidden = !s.length;
      let run = 0, best = 0;
      s.forEach((x, i) => { run = x.type === "manual" && x.lane === roles[1] ? run + 1 : 0; best = Math.max(best, run); });
      tried({ ...m, run: best, names, lanes0: SAMPLE.every(([t, l]) => s.some((x) => x.t === t && x.lane === roles[l])),
        mid: s.some((x, i) => x.type === "wait" && x.lane === roles[0] && i && s[i + 1] && s[i - 1].lane === roles[1] && s[i + 1].lane === roles[1]), waitLanes: new Set(s.filter((x) => x.type === "wait").map((x) => x.lane)).size });
    };
    root.querySelector("[data-add]").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(e.target);
      if (!v.t.trim()) { root.querySelector("[data-m]").textContent = "Алдымен қадамның атауын жаз: кім не істейді?"; e.target.querySelector("[name=t]").focus(); return; }
      st.steps.push({ t: tidy(v.t).slice(0, 80), lane: v.lane, type: v.type });
      e.target.querySelector("[name=t]").value = "";
      draw(); e.target.querySelector("[name=t]").focus();
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-del")) { gone = st.steps.slice(); st.steps.splice(+b.dataset.del, 1); if (st.steps.length) gone = null; }
      else if (b.hasAttribute("data-mv")) {
        const i = +b.dataset.mv, j = i + +b.dataset.d;
        if (j < 0 || j >= st.steps.length) return;
        [st.steps[i], st.steps[j]] = [st.steps[j], st.steps[i]];
      } else if (b.hasAttribute("data-clear")) { gone = st.steps; st.steps = []; }
      else if (b.hasAttribute("data-ex")) st.steps = make(own ? ASEL : SAMPLE);
      else if (b.hasAttribute("data-undo") && gone) st.steps = gone;
      else return;
      draw();
    });
    draw();
  };

  // ================================================================ 3. Тар жер: қазір және жаңа
  const AS_IS = [["Жіктеу", 3, 2], ["Тапсырысты үш жүйеден іздеу", 8, 2], ["Менеджер шешімі", 2, 1], ["Жауап жазу", 4, 2]];
  const cap = (x) => (x.min > 0 ? Math.max(0, x.n) * 60 / x.min : null);   // минуты жазылмаған қадам есепке кірмейді; адам жоқ қадамның қабілеті 0
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const hours = (x) => (x < 1 ? `${dec(x * 60)}</b> минут` : `${dec(x)}</b> сағат`);
  T.bottleneck = (root, h) => {
    const next = lessonId() === "a07", base = () => AS_IS.map(([t, min, n]) => ({ t, min, n })), copy = (xs) => xs.map((x) => Object.assign({}, x));
    const clean = (xs) => (Array.isArray(xs) ? xs : []).filter((x) => x && typeof x === "object").map((x) => ({ t: String(x.t || ""), min: okNum(x.min) ? x.min : 0, n: okNum(x.n) ? x.n : 0 }));
    const alike = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));
    let st = h.get("bn", null), prev = null;
    if (!st || !Array.isArray(st.as)) st = { arrival: 37.5, as: base(), to: [], tab: "as", wip: 180 };
    Object.assign(st, { as: clean(st.as), to: clean(st.to), tab: st.tab === "to" ? "to" : "as", arrival: okNum(st.arrival) ? st.arrival : 37.5, wip: okNum(st.wip) ? st.wip : 180 });
    if (next) { if (!st.to.length) st.to = copy(st.as); st.tab = "to"; }
    root.innerHTML = `<div class="au-tabs" role="tablist" aria-label="Процестің нұсқасы"><button type="button" role="tab" data-tab="as">Қазір (as-is)</button><button type="button" role="tab" data-tab="to">Жаңа (to-be)</button></div>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Келетін өтінім, сағатына</span><input name="arrival" ${NUM}></label>
        <label class="mk-f mk-f-s"><span>Кезекте тұрған өтінім</span><input name="wip" ${NUM}></label></div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Қадамдар"><table class="mk-tab au-bt"><thead><tr><th scope="col">Қадам</th><th scope="col">Минут</th><th scope="col">Адам не жүйе ағыны</th><th scope="col">Қабілеті, өтінім/сағ</th><th scope="col"><span class="sr-only">Өшіру</span></th></tr></thead><tbody data-rows></tbody></table></div>
      <p style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn secondary" data-addrow>Қадам қосу</button> <button type="button" class="btn secondary" data-reset></button></p>${WARN}
      <div class="mk-out" aria-live="polite" data-out></div>`;
    const tabs = [...root.querySelectorAll("[data-tab]")], reset = root.querySelector("[data-reset]");
    const people = (xs) => xs.reduce((a, x) => a + x.n, 0), whole = (xs) => xs.every((x) => x.n >= 1 && x.n % 1 === 0), mins = (xs) => xs.length === 4 && xs.every((x, i) => near(x.min, AS_IS[i][1]));
    // 3- және 7-сабақтың тапсырмасы бөлек: белгілері де бөлек сақталады
    const tried = next ? h.tries(root, "tobe", [
      ["«Қазір» қойындысында сабақтың мысалы тұрсын. «Жаңада» тек бір қадамды өзгертіп, қабілетті екі есе өсір.", (x) => alike(x.as, base()) && x.a && x.b && x.changed === 1 && x.a.cap > 0 && x.b.cap >= 2 * x.a.cap - 1e-9, "Бір қадаммен бұдан артық өсіре алмайсың: енді басқа қадамдар ұстап тұр. Есепті әр өзгерістен кейін қайтала."],
      ["Бірде-бір адам қоспай, сағатына 37,5 өтінім келгенде кезек өспейтін процесс жаса: кемінде 3 қадам.", (x) => x.b && x.arrival >= 37.5 && x.to.length >= 3 && x.people <= x.peopleAs && x.b.grow === 0 && x.b.cap > x.a.cap && !x.bad, "Қабілет адам қоспай-ақ өсті: артық минутты алып тастау мен жеңілдету жалдаудан бұрын тұрады."],
      ["Керісінше жағдай құр: бір өтінімге кететін жұмыс минуты азайсын, ал процестің қабілеті төмендесін.", (x) => x.a && x.b && !x.bad && x.b.touch < x.a.touch - 1e-9 && x.b.cap > 0 && x.b.cap < x.a.cap - 1e-9, "Аз минут әрдайым жоғары қабілет емес: жұмыс бір адамға жиналса не адам азайса, жаңа тар жер пайда болады."],
    ]) : h.tries(root, "bottleneck", [
      ["Мысалдағы бір ғана қадамға бір адам қосып, қабілетті сағатына 20-дан асыр.", (x) => mins(x.cur) && near(people(x.cur), 8) && x.cur.every((r, i) => r.n >= AS_IS[i][2]) && x.c.cap > 20, "Сол адамды басқа үш қадамның қайсысына қойсаң да, қабілет 15 болып қала берер еді."],
      ["Минуттарға тимей, екі адамды басқа жұмысқа босат: қабілет сағатына 15-тен түспесін.", (x) => mins(x.cur) && whole(x.cur) && people(x.cur) <= 5 && x.c.cap >= 15 - 1e-9, "Ол екеуінің күші артық тұрған еді: шығысқа бәрібір қосылмаған. Енді оларды кезек жиналатын жерге қоюға болады."],
      ["Сағатына 37,5 өтінім келеді. Минуттарды өзгертпей, 12 адаммен кезекті тоқтат.", (x) => mins(x.cur) && whole(x.cur) && people(x.cur) <= 12 && near(x.arrival, 37.5) && x.c.grow === 0, "Адамды тең бөлу көмектеспейді: іздеуге бесеу, ал кей қадамға екеу жетеді. Әр қадамның керегі бөлек есептеледі."],
    ]);
    root.querySelector("[name=arrival]").value = dec(st.arrival, 2); root.querySelector("[name=wip]").value = fmt(st.wip);
    const target = () => (st.tab === "as" ? base() : copy(st.as));
    const rows = () => {
      const s = st[st.tab];
      tabs.forEach((b) => { const on = b.dataset.tab === st.tab; b.setAttribute("aria-selected", String(on)); b.classList.toggle("on", on); b.tabIndex = on ? 0 : -1; });
      root.querySelector("[data-rows]").innerHTML = s.map((x, i) => `<tr data-i="${i}"><td><input aria-label="${i + 1}-қадамның атауы" name="t" maxlength="60" autocomplete="off" value="${h.esc(x.t)}"></td>`
        + `<td><input aria-label="${i + 1}-қадамның минуты" name="min" ${NUM} value="${dec(x.min, 3)}"></td><td><input aria-label="${i + 1}-қадамның адам не жүйе ағынының саны" name="n" ${NUM} value="${dec(x.n, 2)}"></td>`
        + `<td data-cap></td><td><button type="button" class="mk-link" ${ICO} data-del="${i}" aria-label="${i + 1}-қадамды өшіру">✕</button></td></tr>`).join("")
        || `<tr><td colspan="5">Қадам жоқ: «Қадам қосу» батырмасын бас.</td></tr>`;
      calc();
    };
    const summary = (s) => {
      const ok = s.filter((x) => cap(x) !== null);
      if (!ok.length) return null;
      const c = Math.min(...ok.map(cap)), names = ok.filter((x) => near(cap(x), c)).map((x) => tidy(x.t) || "атаусыз қадам");
      return { cap: c, names, bn: names.join(", "), grow: Math.max(0, st.arrival - c), util: c ? st.arrival / c : 0, touch: ok.reduce((a, x) => a + x.min, 0) };
    };
    const calc = () => {
      const { rd, tell, bad } = reader(root), s = st[st.tab];
      st.arrival = rd(root.querySelector("[name=arrival]"), "Келетін өтінім", { max: 1e5, eg: "37,5" });
      st.wip = rd(root.querySelector("[name=wip]"), "Кезекте тұрған өтінім", { max: 1e6, eg: "180", int: true });
      root.querySelectorAll("[data-rows] tr[data-i]").forEach((tr) => {
        const x = s[+tr.dataset.i], q = (k) => tr.querySelector(`[name=${k}]`), nm = tidy(x.t).slice(0, 40) || `${+tr.dataset.i + 1}-қадам`, m = parse(q("min").value);
        if (m > 0) x.min = rd(q("min"), `${nm}, минут`, { min: .01, max: 10000, eg: "2,5" });
        else { x.min = 0; q("min").setAttribute("aria-invalid", "true"); bad.push(`«${nm}, минут»: 0-ден үлкен сан керек, бұл қадам әзірге есепке кірмейді.`); }
        x.n = rd(q("n"), `${nm}, адам саны`, { max: 10000, eg: "2" });
      });
      tell();
      const a = summary(st.as), b = summary(st.to), cur = st.tab === "as" ? a : b, mx = Math.max(1, ...s.map((x) => cap(x) || 0));
      root.querySelectorAll("[data-rows] tr[data-i]").forEach((tr) => {
        const k = cap(s[+tr.dataset.i]), is = k !== null && near(k, cur.cap);
        tr.classList.toggle("is-bn", is);
        tr.querySelector("[data-cap]").innerHTML = k === null ? "-" : `<span class="au-capb" style="--w:${Math.round(100 * k / mx)}%"></span>${cf(k)}${is ? " <b>тар жер</b>" : ""}`;
      });
      let out = "";
      if (!cur) out = '<p class="mk-big">Есептейтін қадам жоқ. Кемінде бір қадамның минуты мен адам санын жаз.</p>';
      else {
        const wait = cur.cap ? st.wip / cur.cap : 0;
        out += `<p class="mk-big" style="overflow-wrap:anywhere">Процестің қабілеті: <b>${cf(cur.cap)}</b> өтінім/сағ · тар жер: <b>${h.esc(cur.bn)}</b></p>`;
        out += !cur.cap ? '<p class="is-no">Тар жерде ешкім жоқ: процесс тоқтап тұр, бірде-бір өтінім соңына жетпейді.</p>'
          : cur.grow > 0 ? `<p class="is-no">Сағатына ${dec(st.arrival, 2)} өтінім келеді, кезек ұзара береді: сағатына +${cf(cur.grow)} өтінім, 8 сағатта +${fmt(cur.grow * 8)} өтінім. Басқа қадамды емес, тар жерді жеңілдет.</p>`
          : `<p class="is-ok">Кезек өспейді: тар жердің жүктемесі ${dec(cur.util * 100, 0)}%.${cur.util > .9 ? " Бірақ қор аз: бір адам ауырса не өтінім сәл көбейсе, кезек қайта жиналады." : ""}</p>`;
        out += "<p>" + (!cur.cap ? "" : st.wip ? `Кезекті босату уақыты: кезекте ${fmt(st.wip)} өтінім болса, жаңа өтінім шамамен <b>${hours(wait)} күтеді. ` : "Кезек бос: жаңа өтінім бірден қолға алынады. ")
          + `Бір өтінімге жұмсалатын жұмыс уақыты: ${cf(cur.touch)} мин.${wait ? ` Процестің тиімділігі (жұмыс уақыты / толық уақыт): ${cf(100 * cur.touch / (cur.touch + wait * 60))}%.` : ""}</p>`;
      }
      if (a && b && alike(st.as, st.to)) out += "<p>«Жаңа» процесс әзірге «Қазір» нұсқасының көшірмесі. Бір қадамын алып таста, жеңілдет не біріктір, сонда айырмасы осында шығады.</p>";
      else if (a && b) {
        const d = b.cap - a.cap, moved = !b.names.some((x) => a.names.includes(x));
        out += `<h3>Қазіргі мен жаңа процестің айырмасы</h3><ul class="mk-tips" style="overflow-wrap:anywhere"><li>Қабілеті: ${cf(a.cap)} → <b>${cf(b.cap)}</b> өтінім/сағ (${near(d, 0) ? "өзгерген жоқ" : d > 0 ? "өсті" : "төмендеді"})</li><li>Тар жер: ${h.esc(a.bn)} → <b>${h.esc(b.bn)}</b>${moved ? " (тар жер көшті)" : ""}</li><li>Кезектің өсуі, сағатына: ${cf(a.grow)} → <b>${cf(b.grow)}</b></li></ul>`;
      } else if (a && !b) out += `<p class="mk-note">«Жаңа (to-be)» қойындысына жаңа процесті енгізсең, екеуі салыстырылады.</p>`;
      root.querySelector("[data-out]").innerHTML = out;
      const undo = prev && prev.tab === st.tab;
      reset.textContent = undo ? "Өз қадамдарымды қайтару" : st.tab === "as" ? "Сабақтың мысалын қайтару" : "«Қазір» қойындысынан қайта көшіру";
      reset.hidden = !undo && alike(s, target());
      h.put("bn", Object.assign(st, { capAs: a ? a.cap : 0, capTo: b ? b.cap : 0 }));
      tried({ cur: s, c: cur, a, b, as: st.as, to: st.to, arrival: st.arrival, bad: bad.length, people: people(st.to), peopleAs: people(st.as),
        changed: st.as.length === st.to.length ? st.to.filter((x, i) => !near(x.min, st.as[i].min) || !near(x.n, st.as[i].n)).length : -1 });
    };
    const tab = (t) => { st.tab = t; if (t === "to" && !st.to.length) st.to = copy(st.as); rows(); };
    root.addEventListener("input", (e) => {
      const tr = e.target.closest("tr[data-i]");
      if (tr && e.target.name === "t") st[st.tab][+tr.dataset.i].t = e.target.value.slice(0, 60);
      prev = null;
      calc();
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.tab) tab(b.dataset.tab);
      else if (b === reset) { const now = st[st.tab], back = prev && prev.tab === st.tab; st[st.tab] = back ? prev.rows : target(); prev = back ? null : { tab: st.tab, rows: now }; rows(); }
      else if (b.hasAttribute("data-addrow")) { prev = null; st[st.tab].push({ t: "Жаңа қадам", min: 1, n: 1 }); rows(); const f = root.querySelector("tr:last-child [name=t]"); f.focus(); f.select(); }
      else if (b.hasAttribute("data-del")) { prev = null; st[st.tab].splice(+b.dataset.del, 1); rows(); }
    });
    root.querySelector("[role=tablist]").addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const t = e.key === "Home" ? "as" : e.key === "End" ? "to" : st.tab === "as" ? "to" : "as";
      tab(t); tabs.find((b) => b.dataset.tab === t).focus();
    });
    rows();
  };

  // ================================================================ 4. Автоматтандыру матрицасы
  const CRIT = [["vol", "Көлем"], ["rule", "Ереженің айқындығы"], ["data", "Дерек құрылымы"], ["stab", "Тұрақтылық"], ["risk", "Қатенің құны"]];
  // Ретімен: ережесіз не тұрақсыз процесс, аз көлем, ретсіз дерек, қымбат қате не ішінара ғана айқын ереже. Толық автоматтандыру соңында ғана қалады
  function decide(x) {
    if (x.rule <= 2 || x.stab <= 2) return ["std", "Автоматтандырма: алдымен процесті стандартта", x.rule <= 2 ? "ережесі айқын емес. Екі қызметкер екі түрлі шешсе, бағдарлама қайсысын қайталайды?" : "процесі жиі өзгереді. Автоматтандыруды да сонша жиі қайта жазуға тура келеді."];
    if (x.vol <= 2) return ["low", "Тиімсіз: көлемі аз, құны ақталмайды", "сирек кездеседі. Үнемделген уақыт құрастыру құнын жаба алмайды."];
    if (x.data <= 2) return ["assist", "Көмекші: ЖИ не ереже ұсынады, адам шешеді", "дерегі ретсіз. Бағдарлама жаңылуы мүмкін, сондықтан ол тек ұсынады."];
    if (x.risk >= 4) return ["human", "Адамның растауымен автоматтандыру", "қатесі қымбат. Дайындықты бағдарлама жасайды, ал соңғы «иә» адамда."];
    if (x.rule === 3) return ["human", "Адамның растауымен автоматтандыру", "ережесі ішінара ғана айқын. Күмәнді жағдайды адам растайды."];
    return ["full", "Толық автоматтандыру, ерекше жағдай адамға", "ережесі айқын, көлемі жетеді, қатесінің құны жоғары емес. Адам ерекше жағдайға ғана араласады."];
  }
  const left = (x) => CRIT.filter(([k]) => !(x[k] >= 1));   // әлі қойылмаған бағалар: ұсыныс бесеуі түгел болғанда ғана шығады
  const rated = (m) => objs((m || {}).rows).filter((x) => x.t && !x.raw && !left(x).length);
  // Екінші жолдың ережесі 3: сабақта ол «ішінара анық» делінген
  const MX0 = [{ t: "Жұмыс уақытын сұраған хатқа жауап", vol: 5, rule: 5, data: 4, stab: 5, risk: 1 }, { t: "60 000 ₸-ден асатын ақшаны қайтару", vol: 3, rule: 3, data: 4, stab: 4, risk: 5 }];
  T.matrix = (root, h) => {
    const mark = (n) => { const x = Math.round(+n); return x >= 1 && x <= 5 ? x : 0; };
    let st = h.get("matrix", null), last = null;
    if (!st || !Array.isArray(st.rows)) st = { rows: MX0.map((x) => ({ ...x })) };
    st.rows = objs(st.rows).filter((x) => x.t && typeof x.t === "string"); st.rows.forEach((x) => { CRIT.forEach(([k]) => { x[k] = x.raw ? 0 : mark(x[k]); }); delete x.raw; });
    root.innerHTML = `<p class="mk-ti">Баға: 1 - өте төмен, 5 - өте жоғары. «Қатенің құны» жоғары болса, бағдарламаның қатесі қымбатқа түседі.</p>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Автоматтандыру матрицасы"><table class="mk-tab au-mx"><thead><tr><th scope="col">Тапсырма</th>${CRIT.map(([, t]) => `<th scope="col">${t}</th>`).join("")}<th scope="col">Ұсыныс</th><th scope="col"><span class="sr-only">Өшіру</span></th></tr></thead><tbody data-rows></tbody></table></div>
      <p data-m aria-live="polite" style="overflow-wrap:anywhere"></p>
      <form class="mk-row" data-add><label class="mk-f"><span>Жаңа тапсырма</span><input name="t" autocomplete="off" maxlength="70" placeholder="Тапсырысты үш жүйеден іздеу"></label><button class="btn secondary" type="submit" style="margin-bottom:12px">Қосу</button></form>
      <p class="mk-note" data-n aria-live="polite"></p><p class="mk-note"><button type="button" class="mk-link" data-back>Мысалдың екі жолын қайтару</button></p>`;
    const pay = MX0[1], isPay = (x) => x.t === pay.t && ["vol", "data", "stab"].every((k) => x[k] === pay[k]);
    const tried = h.tries(root, "matrix", [
      ["Ақша қайтару жолында екі ғана бағаны өзгертіп, «Толық автоматтандыру» ұсынысын шығар.", (x) => x.rows.some((r) => isPay(r) && decide(r)[0] === "full"), "Қалған үш баға орнында: ұсынысты ішінара ғана айқын ереже мен қымбат қате ұстап тұр екен. Бірақ бағаны өзгерту оңай, оның шын екенін дәлелдеу қиын."],
      ["Бес бағаның төртеуі 5 болсын, бірақ құрал «Автоматтандырма» десін.", (x) => x.rows.some((r) => CRIT.filter(([k]) => r[k] === 5).length === 4 && decide(r)[0] === "std"), "Ұсыныс орташа баға бойынша шықпайды: төрт бестік тұрса да, бір төмен баға автоматтандыруды тоқтата алады."],
      ["Бес түрлі ұсыныстың бәрі бір кестеде тұрсын: кемінде бес тапсырма керек.", (x) => new Set(x.rows.map((r) => decide(r)[0])).size === 5, "Бір бөлімнің ішінде де бес түрлі шешім болады. «Бәрін автоматтандыр» деген бұйрықтың орнына әр тапсырмаға өз жауабың болады."],
    ]);
    const sel = (i, k, v) => `<select aria-label="${i + 1}-тапсырма: ${CRIT.find((c) => c[0] === k)[1]}" data-k="${k}">${v ? "" : '<option value="" selected>-</option>'}${[1, 2, 3, 4, 5].map((n) => `<option${n === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
    const draw = () => {
      root.querySelector("[data-rows]").innerHTML = st.rows.map((x, i) => {
        const [k, t] = left(x).length ? ["raw", `Тағы ${left(x).length} баға қой`] : decide(x);
        return `<tr data-i="${i}"><th scope="row" style="overflow-wrap:anywhere">${h.esc(x.t)}</th>${CRIT.map(([c]) => `<td>${sel(i, c, x[c])}</td>`).join("")}<td class="au-dc au-${k}">${t}</td><td><button type="button" class="mk-link" ${ICO} data-del="${i}" aria-label="${i + 1}-тапсырманы өшіру">✕</button></td></tr>`;
      }).join("") || '<tr><td colspan="8">Кесте бос: төмендегі өріске бірінші тапсырманы жаз.</td></tr>';
      const x = st.rows.includes(last) ? last : st.rows[0], n = rated(st).length;
      root.querySelector("[data-m]").innerHTML = !x ? "" : `<b>${h.esc(x.t)}.</b> ` + (left(x).length ? `Ұсыныс бес баға түгел қойылғанда шығады. Қалғаны: ${left(x).map((c) => c[1].toLowerCase()).join(", ")}.` : `Ұсыныс: <b class="au-${decide(x)[0]}">${decide(x)[1]}</b>. Себебі ${decide(x)[2]}`);
      root.querySelector("[data-n]").textContent = `Бағаланған тапсырма: ${n}.${n < 3 ? " Пакетке кемінде 3 керек." : ""}`;
      root.querySelector("[data-back]").parentNode.hidden = MX0.every((m) => st.rows.some((y) => y.t === m.t && CRIT.every(([k]) => y[k] === m[k])));
      h.put("matrix", st);
      tried({ rows: rated(st) });
    };
    root.addEventListener("change", (e) => {
      const tr = e.target.closest("tr[data-i]"); if (!tr || !e.target.dataset.k) return;
      last = st.rows[+tr.dataset.i]; last[e.target.dataset.k] = mark(e.target.value); draw();
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-del]");
      if (b) { st.rows.splice(+b.dataset.del, 1); draw(); }
      if (e.target.closest("[data-back]")) { st.rows = MX0.map((x) => ({ ...x })).concat(st.rows.filter((x) => !MX0.some((m) => m.t === x.t))); last = null; draw(); }   // оқушының өз жолдары қалады
    });
    root.querySelector("[data-add]").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target.querySelector("[name=t]"); if (!f.value.trim()) { root.querySelector("[data-n]").textContent = "Алдымен тапсырманың атауын жаз."; f.focus(); return; }
      last = { t: tidy(f.value).slice(0, 70), vol: 0, rule: 0, data: 0, stab: 0, risk: 0 }; st.rows.push(last); f.value = ""; draw();
    });
    draw();
  };

  // ================================================================ 5. ROI
  const ROI0 = { req: 6600, share: 60, save: 5, hour: 2500, build: 3000000, run: 120000 };
  function roiCalc(v, share, runK) {
    const hours = v.req * (share / 100) * v.save / 60, saved = hours * v.hour, net = saved - v.run * runK;
    return { hours, saved, net, payback: net > 1e-6 ? v.build / net : Infinity, y1: net * 12 - v.build };
  }
  T.roi = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>
      ${h.field("req", "Айына өтінім саны", "6 600", "number")}${h.field("share", "Автоматты өңделетін үлес, %", "60", "number")}
      ${h.field("save", "Бір өтінімде үнемделетін минут", "5", "number")}${h.field("hour", "Бір сағат жұмыстың толық құны, ₸", "2 500", "number")}
      ${h.field("build", "Құрастыру құны (бір рет), ₸", "3 000 000", "number")}${h.field("run", "Пайдалану құны, айына ₸", "120 000", "number")}
      ${WARN}<p data-bw><button type="button" class="btn secondary" data-back>Мысал сандарын қайтару</button></p></div><div class="mk-out" aria-live="polite" data-out></div></div>`;
    const old = rec(h.get("roi", null)) || {};
    h.fillForm(root, Object.fromEntries(Object.keys(ROI0).map((k) => [k, dec(okNum(old[k]) ? old[k] : ROI0[k], 2)])));
    const F = { req: ["Өтінім саны", { max: 1e7, eg: "6 600", money: true }], share: ["Автоматты үлес, %", { max: 100, eg: "60" }], save: ["Үнемделетін минут", { max: 1440, eg: "5" }],
      hour: ["Бір сағаттың құны", { max: 1e6, eg: "2 500", money: true }], build: ["Құрастыру құны", { max: 1e10, eg: "3 000 000", money: true }], run: ["Пайдалану құны", { max: 1e9, eg: "120 000", money: true }] };
    const pb = (x) => (!isFinite(x) ? "өтелмейді" : x > 0 && x < .05 ? "0,1 айдан аз" : `${dec(x)} ай${x >= 24 ? ` (шамамен ${dec(x / 12)} жыл)` : ""}`);
    const rest = (v, ks) => ks.every((k) => v[k] === ROI0[k]);
    const tried = h.tries(root, "roi", [
      ["Құрастыру құны 6 000 000 ₸ болып шықты. Пайдалану құнын азайтпай, мерзімді 5 айдан асырма.", (x) => x.v.build >= 6e6 && x.v.run >= 120000 && x.m.payback <= 5, "Мерзімді айлық таза үнем де ұстап тұр. Бірақ үлес пен минутты өсіруге болатынын алдымен шағын сынақ дәлелдесін."],
      ["Мысал сандарына оралып, тек үлесті өзгерт: жоба өтелуден қалатын шекті 1% дәлдікпен тап.", (x) => rest(x.v, ["req", "save", "hour", "build", "run"]) && x.m.net <= 0 && roiCalc(x.v, x.v.share + 1, 1).net > 0, "Осы шекте айлық үнем пайдалану құнымен теңеседі. Құрастыру құны оған мүлде қатыспайды."],
      ["4 айға жетпей өтелетін, бірақ 12 айдың таза нәтижесі жарты миллион теңгеден аз жоба құр.", (x) => x.m.payback > 0 && x.m.payback < 4 && x.m.y1 < 500000, "Тез өтелу мен көп пайда - екі бөлек сұрақ. Шағын жоба тез ақталып, аз ғана ақша әкелуі мүмкін."],
    ]);
    const draw = (save) => {
      const { rd, tell, bad: wrong } = reader(root), v = {};
      Object.keys(ROI0).forEach((k) => { v[k] = rd(root.querySelector(`[name=${k}]`), F[k][0], F[k][1]); });
      tell();
      const m = roiCalc(v, v.share, 1), bad = roiCalc(v, v.share / 2, 1), spent = v.build + v.run * 12;
      const sens = [30, 60, 90].map((s) => `<tr><th scope="row">${s}%</th><td>${pb(roiCalc(v, s, 1).payback)}</td><td>${pb(roiCalc(v, s, 2).payback)}</td></tr>`).join("");
      const mean = wrong.length ? "<p>Есеп әзірге толық емес: ескертудегі өрісті түзет, сонда қорытындысы шығады.</p>"
        : !isFinite(m.payback) ? '<p class="is-no">Айлық үнем пайдалану құнынан аспайды: бұл жоба ешқашан өтелмейді.</p>'
        : `<p>${!v.build ? "Құрастыру құны 0 болмайды: өз уақытыңмен жасасаң да, ол уақыттың бағасы бар."
          : m.y1 < 0 ? "Өтеледі, бірақ бір жылға сыймайды: 12 айдың соңында құрастыру құнының бір бөлігі әлі қайтпайды."
          : !isFinite(bad.payback) ? "Негізгі есеп жақсы көрінеді, бірақ үлес екі есе аз шықса, жоба өтелмейді. Алдымен шағын сынақпен үлесті өлше."
          : bad.y1 < 0 ? "Жоба бір жылда ақталады, ал нашар сценарий бір жылға сыймайды. Шешім үлестің қаншалық сенімді екеніне тіреледі."
          : "Нашар сценарийдің өзі бір жылға сыяды. Енді әр санның көзін жаз: өлшедің бе, болжадың ба?"}</p>`;
      root.querySelector("[data-out]").innerHTML = `<p class="mk-big">Өтелу мерзімі: <b>${pb(m.payback)}</b></p>${mean}
        <ul class="mk-tips"><li>Үнемделген уақыт: <b>${dec(m.hours, m.hours < 10 ? 1 : 0)}</b> сағат/ай</li><li>Айлық үнем: <b>${fmt(m.saved)} ₸</b></li><li>Таза айлық нәтиже (пайдалану құнынан кейін): <b>${fmt(m.net)} ₸</b></li>
        <li>12 айдың таза нәтижесі (құрастыру құнын шегергенде): <b class="${m.y1 >= 0 ? "is-ok" : "is-no"}">${fmt(m.y1)} ₸</b></li>
        <li>12 айдағы ROI: <b>${spent > 0 ? `${fmt(100 * m.y1 / spent)}%` : "-"}</b> (таза нәтиже / жалпы шығын ${fmt(spent)} ₸)</li>
        <li>Нашар сценарий (үлес ${dec(v.share / 2)}%), өтелу мерзімі: <b>${pb(bad.payback)}</b></li></ul>
        <h3 style="margin-top:14px">Сезімталдық</h3><div class="mk-tw" tabindex="0" role="region" aria-label="Өтелу мерзімінің сезімталдығы"><table class="mk-tab"><thead><tr><th scope="col">Автоматты үлес</th><th scope="col">Пайдалану құны қазіргідей</th><th scope="col">Пайдалану құны 2 есе</th></tr></thead><tbody>${sens}</tbody></table></div>`;
      if (save) h.put("roi", Object.assign({}, v, { payback: isFinite(m.payback) ? +m.payback.toFixed(2) : null, bad: isFinite(bad.payback) ? +bad.payback.toFixed(2) : null, y1: Math.round(m.y1) }));
      root.querySelector("[data-bw]").hidden = !wrong.length && rest(v, Object.keys(ROI0));
      tried({ v, m });
    };
    root.addEventListener("input", () => draw(true));
    root.querySelector("[data-back]").addEventListener("click", () => { h.fillForm(root, Object.fromEntries(Object.keys(ROI0).map((k) => [k, dec(ROI0[k], 2)]))); draw(true); });
    draw(!!h.get("roi", null));   // мысал сандар өздігінен сақталмайды: оқушы өз санын енгізгенде ғана пакетке түседі
  };

  // ================================================================ 6. Workflow Factory
  const ACT = { refund: "Ақша қайтарылды", delivery: "Жеткізу тапсырмасы ашылды", question: "Үлгімен жауап жіберілді" };
  T.workflow = (root, h) => {
    const REQ = h.DATA.requests || [], CATS = h.DATA.cats || [];
    const names = Object.fromEntries(CATS.map(([k, t]) => [k, t]).concat([["other", "Анықталмады"]]));
    let st = h.get("flowcfg", null);
    const base = () => ({ kw: Object.fromEntries(CATS.map(([k, , w]) => [k, w])), limit: 50000, dedupe: true });
    if (!rec(st) || !rec(st.kw)) st = base();
    st.kw = strs(st.kw); if (!okNum(st.limit)) st.limit = 50000;
    root.innerHTML = `<div class="au-wf"><div class="au-wf-c">
        <p class="au-node au-trig">Триггер: жаңа өтінім (хат не форма)</p>
        <fieldset class="au-node"><legend>Жіктеу ережелері: кілт сөздер, үтірмен</legend>
          ${CATS.map(([k, t]) => `<label class="mk-f"><span>${h.esc(t)}</span><input name="kw-${k}" autocomplete="off"></label>`).join("")}
          <p class="mk-ti">Ереже ретімен тексеріледі: бірінші сәйкес келген санат таңдалады. Ешқайсысы сәйкес келмесе - адамның кезегі.</p></fieldset>
        <div class="au-node"><label class="mk-f mk-f-s"><span>Адамның растауы: қайтару сомасы осыдан көп болса, ₸</span><input name="limit" ${NUM}></label>
          <label class="mk-chk"><input type="checkbox" name="dedupe"> <span>Қайталанған өтінімді тексеру (идемпотенттік: бір тапсырыс бір рет)</span></label>${WARN}</div>
        <p><button type="button" class="btn gold" data-run>Іске қосу: ${REQ.length} өтінім</button> <button type="button" class="btn secondary" data-back>Бастапқы ережелерді қайтару</button> <span class="mk-note" data-st></span></p></div>
      <div class="mk-out" aria-live="polite" data-out></div></div>`;
    const tried = h.tries(root, "workflow", [
      ["Қате әрекетті 0-ге түсір, бірақ автоматты өңделетін өтінім азаймасын.", (x) => x.err === 0 && x.auto >= 8, "Кең кілт сөз екі санатқа бірдей жабысады. Оны алып тастағанда босап қалған өтінімге дәлірек сөз керек болады."],
      ["Қатесі 0, бірақ пайдасы да жоқ баптау құр: бірде-бір өтінім автоматты өтпесін.", (x) => x.err === 0 && x.auto === 0, "«Қате жоқ» деген есеп өздігінен ештеңе айтпайды: бәрін адамға жіберген жүйе де қатесіз. Екі санға қатар қара."],
      ["Қайталауды тексеру өшірулі тұрса да, қате болмасын: кемінде 5 өтінім автоматты өтсін.", (x) => x.err === 0 && !x.dedupe && x.auto >= 5, "Қайталанған қайтаруды енді адам тоқтатады. Қорғаныстың бірін алсаң, оның жүгі екіншісіне түседі."],
    ]);
    const say = root.querySelector("[data-st]"), out = root.querySelector("[data-out]"), was = rec(h.get("flow", null));
    out.innerHTML = was && was.runs && ["auto", "human", "skip", "errors"].every((k) => okNum(was[k])) ? `<p>Соңғы іске қосу: автоматты ${was.auto}, адамға ${was.human}, қайталанған ${was.skip}, қате әрекет ${was.errors}. Журналын көру үшін қайта іске қос.</p>`
      : `<p>Ережелер бапталған, өтінімдер кезекте тұр. Іске қосып, ${REQ.length} өтінімнің қайсысы адамсыз шешілетінін, ал қайсысында ереже жаңылатынын көр.</p>`;
    let ran = false;
    const intact = () => { const b = base(); root.querySelector("[data-back]").hidden = st.limit === b.limit && !!st.dedupe && CATS.every(([k]) => st.kw[k] === b.kw[k]); };
    const stale = () => { if (ran) say.textContent = "Баптау өзгерді: нәтиже ескі, қайта іске қос."; };
    const form = () => {
      CATS.forEach(([k]) => { root.querySelector(`[name="kw-${k}"]`).value = st.kw[k] || ""; });
      root.querySelector("[name=limit]").value = fmt(st.limit); root.querySelector("[name=dedupe]").checked = !!st.dedupe;
    };
    const read = () => {
      const { rd, tell } = reader(root);
      CATS.forEach(([k]) => { st.kw[k] = root.querySelector(`[name="kw-${k}"]`).value; });
      st.limit = rd(root.querySelector("[name=limit]"), "Растау шегі", { max: 1e9, def: 50000, eg: "50 000", money: true }); st.dedupe = root.querySelector("[name=dedupe]").checked;
      tell(); intact();
      h.put("flowcfg", st);
    };
    root.addEventListener("input", () => { read(); stale(); });
    root.querySelector("[data-back]").addEventListener("click", () => { st = base(); form(); read(); stale(); });
    const run = () => {
      read(); ran = true; say.textContent = "";
      const done = new Set(), refunded = {}, log = [], errs = [];
      let auto = 0, human = 0, err = 0, skip = 0;
      REQ.forEach(([id, text, order, amount, expect], i) => {
        const low = text.toLowerCase();
        const cat = (CATS.find(([k]) => (st.kw[k] || "").split(",").map((w) => w.trim().toLowerCase()).filter(Boolean).some((w) => low.includes(w))) || ["other"])[0];
        let path, res, cls = "";
        if (cat === "other") { path = "Адамның кезегі"; res = "Санат анықталмады: маман қарайды"; human++; cls = "is-human"; }
        else if (cat === "refund" && st.dedupe && order && done.has(order)) { path = "Тоқтатылды"; res = `№${order} бұрын өңделген: әрекет қайталанбайды`; skip++; cls = "is-skip"; }
        else if (cat === "refund" && amount > st.limit) { path = "Менеджердің растауы"; res = `${fmt(amount)} ₸ шектен көп: растауға жіберілді`; human++; cls = "is-human"; if (order) done.add(order); }
        else {
          path = "Автоматты"; res = ACT[cat] + (cat === "refund" ? `: ${fmt(amount)} ₸` : ""); auto++;
          if (cat !== expect) { err++; cls = "is-err"; res += ` · ҚАТЕ: санат «${names[expect]}» болуы керек`; }
          if (cat === "refund" && order) {
            refunded[order] = (refunded[order] || 0) + 1; done.add(order);
            if (refunded[order] > 1) { err++; cls = "is-err"; res += " · ҚАТЕ: ақша екі рет қайтарылды"; }
          }
        }
        if (cls === "is-err") errs.push(`<li>${i + 1}-өтінім: ${h.esc(res.split(" · ").slice(1).join(" · ").replace(/ҚАТЕ: /g, ""))}</li>`);
        log.push(`<tr class="${cls}">${[i + 1, h.esc(text), h.esc(names[cat]), path, h.esc(res)].map((x) => `<td>${x}</td>`).join("")}</tr>`);
      });
      const n = REQ.length, pct = (x) => Math.round(100 * x / n);
      root.querySelector("[data-out]").innerHTML = `<ul class="mk-kpis"><li><b>${pct(auto)}%</b> автоматты</li><li><b>${pct(human)}%</b> адамға</li><li><b>${skip}</b> қайталанған</li><li class="${err ? "is-no" : "is-ok"}"><b>${err}</b> қате әрекет</li></ul>
        ${err ? '<p class="is-no">Қате әрекет бар: журналдағы қызыл жолдарды оқып, ережені түзет.</p><ul class="mk-tips" style="margin-bottom:10px">' + errs.join("") + "</ul>" : !auto ? '<p class="is-no">Қате жоқ, бірақ автоматтандыру да жоқ: бәрін бәрібір адам қарайды.</p>' : '<p class="is-ok">Қате әрекет жоқ. Енді автоматты үлесті қатесіз өсіріп көр, бірақ кілт сөзді тек осы 12 өтінімге бейімдеме.</p>'}
        <div class="mk-tw" tabindex="0" role="region" aria-label="Жұмыс процесінің журналы"><table class="mk-tab au-log"><thead><tr><th scope="col">№</th><th scope="col">Өтінім</th><th scope="col">Санат</th><th scope="col">Жол</th><th scope="col">Нәтиже</th></tr></thead><tbody>${log.join("")}</tbody></table></div>`;
      h.put("flow", { runs: (+(rec(h.get("flow", null)) || {}).runs || 0) + 1, auto, human, skip, errors: err, limit: st.limit, dedupe: st.dedupe, at: h.today() });
      tried({ err, auto, human, skip, dedupe: st.dedupe });
    };
    root.querySelector("[data-run]").addEventListener("click", run);
    form(); intact();
  };

  // ================================================================ 7. Талаптар тексерушісі
  // Теріс жағдай: «жоқ», «қате» (бірақ «қатесіз» емес), «бермесе», «табылмаса», «келмеді», «жауапсыз»
  // «тексеруден өтсе», «табады», «50 000 ₸-ден көп емес» - теріс жағдай емес: «-ба/-бе/-па/-пе» тек дауыссыздан кейін болымсыз мағына береді
  const NEG = new RegExp("(?<!\\p{L})(?:жоқ|(?<!(?:көп|аз|артық|кем) )емес(?!\\p{L})|қате(?!сіз)|теріс|(?<![днт][ае]н )өт(?:се|ті|кен)|өтіп кет|кешік|қайталан|тоқта|үнсіз|сәтсіз|жарамсыз|бұзыл|үзіл|демалыс|істен шық)|жауапсыз|нәтижесіз"
    + "|\\p{L}{2}(?:м[ае]|(?<=[бвгғджзйклмнңпрстхшу])[бп][ае])(?:с[ае]|д[ыі]|ған|ген|й(?!\\p{L})|йд[ыі]|йт[ыі]н)", "iu");
  const negative = (c) => NEG.test(c.split(/(?<!\p{L})онда(?!\p{L})/iu)[0]);   // теріс жағдай шартта тұрады: «онда ақша қайтарылмайды» - жауап
  const GWT = /(?<!\p{L})берілгені(?!\p{L}).*(?<!\p{L})егер(?!\p{L}).*(?<!\p{L})онда(?!\p{L})/iu;
  function storyCheck(x) {
    const cr = lines(x.crit), n = uniq(cr).length, none = !cr.length, all = [x.want, x.why].concat(cr), vague = all.filter(vagueIn);
    const any = tidy(x.want) || tidy(x.why);
    return [
      ["Үлгі: рөл, әрекет және себебі", !!(x.role && tidy(x.want) && tidy(x.why)), "«Мен ... ретінде ... қалаймын, себебі ...» - үш бөлігі де керек.", !any],
      [`Критерий саны: ${n} (керегі кемінде 2)`, n >= 2, "Бәрі дұрыс жүретін жағдай мен қате жағдайы үшін кемінде екі критерий жаз.", none],
      ["Критерийлер «Берілгені ... Егер ... онда ...» үлгісінде", !none && cr.every((c) => GWT.test(c)), "Әр жол «Берілгені:», «Егер» және «онда» сөздерін осы ретпен қамтысын.", none],
      ["Кемінде бір теріс критерий (қате не ерекше жағдай)", cr.some(negative), "Жүйе жауап бермесе, нөмір жоқ болса не мерзім өтсе не болады?", none],
      ["Кемінде бір критерий өлшенеді (уақыт, сома, сан)", cr.some((c) => MEASURE.test(c)), "Мысалы «1 минут ішінде», «50 000 ₸-ден көп».", none],
      ["Бұлыңғыр сөз жоқ", !vague.length, vague.length ? `«${vague[0].slice(0, 50)}»: «тез», «ыңғайлы», «риза» өлшенбейді.` : "", !any && none],
    ];
  }
  const REQ_EX = { role: "менеджер", want: "50 000 ₸-ден асатын қайтарудың алдымен маған растауға келгенін", why: "қате қайтарылған ақшаны кері алу қиын",
    crit: "Берілгені: сома 64 000 ₸. Егер өтінім санаты «қайтару» болса, онда ол менеджердің растау кезегіне түседі және ақша растаусыз қайтарылмайды.\nБерілгені: менеджер 24 сағат ішінде жауап бермеді. Егер мерзім өтсе, онда өтінім бөлім басшысына жіберіледі." };
  const goodStories = (r) => objs((r || {}).stories).filter((x) => x.ok).length;
  T.reqs = (root, h) => {
    const roles = h.DATA.roles || [];
    let st = h.get("reqs", null);
    if (!st || !Array.isArray(st.stories)) st = { stories: [] };
    st.stories = objs(st.stories).filter((x) => tidy(x.want)); let gone = [];
    root.innerHTML = `<form data-f>${SAMPLE_BTN}<div class="mk-row"><label class="mk-f mk-f-s"><span>Мен ... ретінде</span><select name="role" style="min-height:46px">${roles.map((r) => `<option>${h.esc(r)}</option>`).join("")}</select></label>
        ${h.field("want", "... қалаймын", "өтінімнің тапсырысы автоматты табылғанын", "area")}</div>
      ${h.field("why", "себебі ...", "үш жүйеде іздеуге 8 минут кетеді", "area")}
      <label class="mk-f"><span>Жұмысты қабылдау шарттары (критерийлер): әр жолға біреу</span><textarea name="crit" rows="6" maxlength="1200" placeholder="Берілгені: хатта тапсырыс нөмірі бар. Егер нөмір жүйеде болса, онда сомасы мен күйі 1 минут ішінде қосылады.&#10;Берілгені: нөмір жүйеде жоқ. Егер іздеу нәтижесіз болса, онда өтінім маманның кезегіне түседі."></textarea></label>
      <p class="mk-score" data-s aria-live="polite"></p>
      <ul class="mk-tips" style="list-style:none;padding-left:0" data-c aria-live="polite"></ul>
      <p><button class="btn secondary" type="submit">Әңгімені сақтау</button></p></form>
      <h3>Сақталған әңгімелер</h3><ol class="au-stories" data-l></ol><p data-uw hidden><button type="button" class="btn secondary" data-undo>Өшкен әңгімені қайтару</button></p><p class="mk-note" data-n aria-live="polite"></p>`;
    const f = root.querySelector("[data-f]"), blank = { role: roles[0] || "", want: "", why: "", crit: "" };
    f.querySelector("[name=want]").parentNode.style.flex = "1 1 280px"; f.querySelector("[name=role]").parentNode.style.flex = "1 1 200px"; ["want", "why"].forEach((k) => { const x = f.querySelector(`[name=${k}]`); x.maxLength = 160; x.rows = 2; });   // ұзын сөйлем бір жолдың ішінде жасырынбайды
    f.querySelector("[name=role]").parentNode.parentNode.style.alignItems = "flex-start";
    const tried = h.tries(root, "reqs", [
      ["Клиенттің не бухгалтердің атынан алты белгісі де ✓ болатын әңгіме жаз.", (x) => x.n === 6 && !x.ex && /клиент|бухгалтер/i.test(x.v.role), "Бір процесс әр рөлге әртүрлі көрінеді: клиентке мерзім, бухгалтерге дұрыс сома керек."],
      ["Бес белгісі ✓, тек соңғысы ✗ болатын әңгіме тап: бір ғана сөз бәрін бұзсын.", (x) => x.n === 5 && !x.ok[5], "Үлгісі мінсіз талап та дауға әкеледі: әзірлеуші мен клиент сол сөзді екі түрлі түсінеді."],
      ["Кемінде үш критерий жаз: екеуі қате жағдайы туралы, әрқайсысында өлшем бар, алты белгі де ✓.", (x) => x.n === 6 && !x.ex && x.cr.length >= 3 && x.cr.filter(negative).length >= 2 && x.cr.every((c) => MEASURE.test(c)), "Қате жағдайда не болатыны жазылып тұрса, әзірлеуші болжап отырмайды, ал тексеруші нені сынайтынын біледі."],
    ]);
    const live = () => {
      const v = h.readForm(f), list = storyCheck(v), ok = list.map((c) => c[1] && !c[3]), n = ok.filter(Boolean).length, ex = swap(v), none = !tidy(v.want) && !tidy(v.why) && !tidy(v.crit);
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${list.length}</b> ` + (none ? "Әңгімені жаза баста не мысалды ашып, алты белгі нені тексеретінін көр." : ex ? "Бұл - сабақтың мысалы: ол сақталмайды. Өз әңгімеңді жаз."
        : n === list.length ? "Мұны әзірлеуші де, тексеруші де бірдей түсінеді: сақтауға болады." : `Келесі түзететін жерің - «${h.esc(list[ok.indexOf(false)][0])}».`);
      root.querySelector("[data-c]").innerHTML = checks(h, list);
      if (none) { delete st.draft; f.querySelectorAll("textarea").forEach((x) => { x.style.height = ""; }); } else st.draft = v;
      h.put("reqs", st);
      tried({ v, n, ok, ex, cr: uniq(lines(v.crit)) });
      grow(f);
    };
    const list = () => {
      root.querySelector("[data-l]").innerHTML = st.stories.map((x, i) => `<li class="${x.ok ? "is-ok" : "is-no"}" style="overflow-wrap:anywhere"><p><b>${x.ok ? "✓" : "✗"}</b> Мен ${h.esc(x.role)} ретінде ${h.esc(bare(x.want))} қалаймын${bare(x.why) ? `, себебі ${h.esc(bare(x.why))}` : ""}.</p>`
        + `<ul>${lines(x.crit).map((c) => `<li>${h.esc(c)}</li>`).join("")}</ul><button type="button" class="mk-link" data-edit="${i}" aria-label="${i + 1}-әңгімені түзету" style="min-height:32px;margin-right:14px">Түзету</button><button type="button" class="mk-link" data-del="${i}" aria-label="${i + 1}-әңгімені өшіру" style="min-height:32px">Өшіру</button></li>`).join("") || '<li style="list-style:none">Әзірге жоқ.</li>';
      root.querySelector("[data-n]").textContent = `Тексеруден өткен әңгіме: ${goodStories(st)} / ${st.stories.length}. Пакетке кемінде 3 керек.`;
      root.querySelector("[data-uw]").hidden = !gone.length;
      h.put("reqs", st);
    };
    const note = (t) => { root.querySelector("[data-n]").textContent = t; };
    const take = (v) => ({ role: v.role, want: bare(v.want).slice(0, 160), why: bare(v.why).slice(0, 160), crit: v.crit.trim().slice(0, 1200), ok: storyCheck(v).every((c) => c[1]) });
    const swap = sampler(root, f, h, REQ_EX, live, blank);
    h.fillForm(f, strs(st.draft));
    f.addEventListener("input", live);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(f), key = (x) => uniq([bare(x.want), bare(x.why), x.crit]).join("|");
      if (!tidy(v.want)) { note("Алдымен «... қалаймын» өрісін толтыр."); f.querySelector("[name=want]").focus(); return; }
      if (same(v, REQ_EX)) { note("Бұл сабақтың мысалы, ол сақталмайды. Өз әңгімеңді жаз."); return; }
      if (st.stories.some((x) => key(x) === key(v))) { note("Дәл осындай әңгіме сақталып тұр: басқа рөлдің не басқа жағдайдың әңгімесін жаз."); return; }
      st.stories.push(take(v));
      h.fillForm(f, blank); live(); list();
    });
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]"), b = e.target.closest("[data-edit]");
      if (d) { gone.push([+d.dataset.del, ...st.stories.splice(+d.dataset.del, 1)]); list(); }
      if (e.target.closest("[data-undo]") && gone.length) { const [i, x] = gone.pop(); st.stories.splice(i, 0, x); list(); }
      if (b) {   // өрістегі жарым-жартылай әңгіме жоғалмайды: екеуі орын ауысады
        const v = h.readForm(f), x = st.stories[+b.dataset.edit], busy = (tidy(v.want) || tidy(v.why) || tidy(v.crit)) && !same(v, REQ_EX);
        st.stories.splice(+b.dataset.edit, 1, ...(busy ? [take(v)] : []));
        h.fillForm(f, x); live(); list(); f.querySelector("[name=want]").focus();
      }
    });
    live(); list();
  };

  // ================================================================ 8. Ұсыныс жинағы
  T.proposal = (root, h) => {
    const s = (k, d) => rec(h.get(k, d)) || d;
    const sip = s("sipoc", {}), asis = s("asis", {}), bn = s("bn", {}), mx = s("matrix", {}), roi = s("roi", {}), fl = s("flow", {}), rq = s("reqs", {});
    const a = rec(asis.stats) || {}, stories = objs(rq.stories), P = window.AO17SkillPack, all = { sipoc: sip, asis, bn, matrix: mx, roi, flow: fl, reqs: rq }, is = (k) => !!P[k](all);
    const parts = [
      ["SIPOC (1-сабақ)", is("sipoc"), is("sipoc") ? `Триггер: ${bare(sip.trigger)}. Шығыс: ${bare(sip.o)}. Қадам саны: ${sip.steps}.` : Object.keys(SIP).some((k) => tidy(sip[k])) ? "Картаң басталған: жеті белгісін ✓ қылып, мысалды өз процесіңмен ауыстыр." : "", "a01"],
      ["As-is картасы (6-сабақ)", is("asis"), a.steps ? `Қадам ${a.steps}, қолдан-қолға беру ${a.handoffs}, күту ${a.waits}, шешім ${a.decisions}.` : "", "a06"],
      ["Тар жер және to-be (7-сабақ)", is("tobe"), !okNum(bn.capAs) ? "" : bn.capTo > 0 ? `Қабілеті ${cf(bn.capAs)} → ${cf(bn.capTo)} өтінім/сағ.` : `Қазіргі қабілеті ${cf(bn.capAs)} өтінім/сағ, жаңа процесс әлі енгізілмеген.`, "a07"],
      ["Автоматтандыру матрицасы (4-сабақ)", is("matrix"), rated(mx).map((x) => `${x.t}: ${decide(x)[1]}`).join("; "), "a04"],
      ["ROI (5-сабақ)", is("roi"), okNum(roi.y1) ? `Өтелу мерзімі: ${okNum(roi.payback) ? `${dec(roi.payback)} ай` : "өтелмейді"}, нашар сценарийде: ${okNum(roi.bad) ? `${dec(roi.bad)} ай` : "өтелмейді"}, 12 айдың таза нәтижесі ${fmt(roi.y1)} ₸.` : "", "a05"],
      ["Жұмыс процесі (8-сабақ)", is("flow"), fl.runs ? `Автоматты ${fl.auto}, адамға ${fl.human}, қате ${fl.errors}; растау шегі ${fmt(fl.limit || 0)} ₸, идемпотенттік ${fl.dedupe ? "қосулы" : "өшірулі"}.` : "", "a08"],
      ["Талаптар (9-сабақ)", is("reqs"), stories.length ? `Тексеруден өткен әңгіме: ${goodStories(rq)} / ${stories.length}.` : "", "a09"],
    ];
    const own = s("proposal", {});
    root.innerHTML = `<div class="au-prop" data-doc>
      <h3>Автоматтандыру ұсынысы: «Сапар Логистика», клиент өтінімдері</h3>
      <label class="mk-f"><span>Мәселе: бір сөйлем және бір сан</span><textarea name="problem" rows="2" placeholder="Кешке түскен өтінім 12 сағат күтеді, себебі ..."></textarea></label>
      <ol class="au-parts">${parts.map(([t, ok, txt, lid]) => `<li class="${ok ? "is-ok" : txt ? "is-no" : ""}"><b>${ok ? "✓" : txt ? "✗" : "○"} ${h.esc(t)}</b><p>${h.esc(txt) || "Әзірге бос."}</p>${ok ? "" : `<a href="${lid}.html#tool">Сабаққа оралу</a>`}</li>`).join("")}</ol>
      <label class="mk-f"><span>Нені автоматтандырмаймыз және неге</span><textarea name="not" rows="2" placeholder="Ашулы клиентпен сөйлесу адамда қалады, себебі ..."></textarea></label>
      <label class="mk-f"><span>Үш тәуекел және қарсы шара</span><textarea name="risks" rows="3" placeholder="1) Өтінімнің аз бөлігі ғана автоматты шешіледі - нашар сценарий бөлек есептелді ..."></textarea></label>
      <p class="mk-big" data-n aria-live="polite"></p></div>
      <p class="mk-note" data-m aria-live="polite"></p>
      <p class="mk-cta"><button type="button" class="btn secondary" data-print>Басып шығару</button> <button type="button" class="btn secondary" data-json>JSON-ға жүктеу</button></p>
      <p class="mk-note">Бұл тексеріс тек ұсыныстың толықтығын көрсетеді. Сапасын (сандардың көзі, картаның шындығы, түсіндіру) Меңгеру бағасының рубрикасы (Mastery Score) бойынша өзің не мұғалімің бағалайды.</p>`;
    h.fillForm(root, strs(own));
    const tried = h.tries(root, "proposal", [
      ["Мәселені бір сөйлемге сыйғыз: ішінде бір ғана сан болсын.", (x) => x.one, "Бір сан есте қалады. Қалған сандардың орны - өлшеу мен ROI бөлімі."],
      ["Адамда қалатын бір жұмысты «себебі» не «өйткені» деп дәлелдеп жаз.", (x) => x.why, "Себебі жазылған шекараны түсінуге де, кейін қайта қарауға да болады. Себепсізі кездейсоқ көрінеді."],
      ["Үш тәуекелдің әр жолында қарсы шарасы да тұрсын: екеуін « - » не «:» бөлсін.", (x) => x.risks, "Шарасы жоқ тәуекел қорқынышқа ұқсайды, ал шарасы бар тәуекел - жоспардың бөлігі."],
    ]);
    const draw = () => {
      const v = h.readForm(root), prob = v.problem.trim() && NUMBER.test(v.problem), n = parts.filter((p) => p[1]).length + (prob ? 1 : 0) + (uniq(lines(v.risks)).length >= 3 ? 1 : 0) + (v.not.trim() ? 1 : 0), full = parts.length + 3;
      root.querySelector("[data-n]").textContent = `Толықтығы: ${n} / ${full}` + (n === full ? ": ұсынысты қорғауға болады ✓" : "");
      const miss = parts.find((p) => !p[1]);
      root.querySelector("[data-m]").textContent = miss ? `Келесі қадам: ${miss[0]}. Сабағына оралып, құралын аяқта, сонда бұл бөлім өзі толады.` : !prob ? "Жеті бөлім дайын. Енді мәселені бір сөйлем және бір санмен жаз: ұсыныс содан басталады."
        : n < full ? "Аз қалды: шекараны және үш тәуекелді жаз." : "Бәрі орнында. Енді әр санның көзін дауыстап айтып көр: қорғауда алдымен соны сұрайды.";
      h.put("proposal", v);
      // «он екі сағат» деп сөзбен жазылған сан да сан; «сағ.» нүктесі сөйлемді аяқтамайды
      const nums = v.problem.match(/\d+(?:[ \u00a0]\d{3}(?!\d))*(?:[.,]\d+)?/g) || [], sent = v.problem.replace(/(?<!\p{L})(сағ|мин|сек|тг|млн)\.(?=\s+\p{Ll})/giu, "$1").split(/[.!?]+(?=\s|$)/).filter((x) => x.trim());
      const why = v.not.split(/(?<!\p{L})(?:себебі|өйткені|сондықтан|әйтпесе)(?!\p{L})/iu);   // себептің өзі де жазылсын: «..., себебі» деп тоқтау жетпейді
      tried({ one: (nums.length === 1 || (!nums.length && NUMBER.test(v.problem))) && sent.length === 1 && words(v.problem).length >= 5, why: why.length > 1 && words(why[0]).length >= 2 && words(why.slice(1).join(" ")).length >= 2,
        risks: uniq(lines(v.risks)).filter((x) => { const p = x.replace(/^(?:\d+\s*[.)]|[-•])\s*/, "").replace(/^(?:\d+\s*-\s*)?тәуекел\s*\d*\s*[:.-]\s*/i, "").split(/\s[-–]\s|:\s|→/); return p.length > 1 && words(p[0]).length >= 2 && words(p.slice(1).join(" ")).length >= 2; }).length >= 3 });
      grow(root);
      return v;
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-print]").addEventListener("click", () => { grow(root); h.printOnly(root.querySelector("[data-doc]")); });
    root.querySelector("[data-json]").addEventListener("click", () => {
      const v = draw();
      download("ao17-automation-proposal.json", { format: "ao17-automation-proposal", version: 1, date: h.today(), problem: v.problem, notAutomate: v.not, risks: lines(v.risks),
        parts: parts.map(([t, ok, txt]) => ({ part: t, ready: ok, summary: txt })), sipoc: sip, asis, bottleneck: bn, matrix: mx, roi, workflow: fl, requirements: { stories } });
    });
    draw();
  };

  // ================================================================ пакет ережелері (академия беті)
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    sipoc: (s) => !!(s.sipoc && s.sipoc.ok),
    asis: (s) => { const a = (rec(s.asis) || {}).stats || {}; return a.steps >= 6 && a.decisions >= 1 && a.waits >= 1; },
    tobe: (s) => { const b = s.bn || {}; return (b.capTo || 0) > (b.capAs || 0); },
    matrix: (s) => rated(s.matrix).length >= 3,
    roi: (s) => !!(s.roi && s.roi.payback > 0),
    flow: (s) => !!(s.flow && s.flow.runs > 0 && s.flow.auto > 0 && s.flow.errors === 0),
    reqs: (s) => goodStories(s.reqs) >= 3,
  });
})();
