/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Бизнес мектебінің 12 құралы (tools/academy/business.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеледі,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Іске қосуға дайын пакетті» белгілейді.
   h - қозғалтқыштың көмекшілері: get/put (localStorage «ao17:business»), esc, field, readForm, fillForm, copyBtn, printOnly, words, fmt, today, DATA.
   Барлық есеп браузерде, ешқандай дерек ешқайда жіберілмейді. */
(function () {
  "use strict";
  const num = (v, d) => { const x = parseFloat(String(v).replace(",", ".").replace(/\s/g, "")); return isFinite(x) ? x : d; };
  const pct = (x) => `${Math.round(x * 1000) / 10}%`.replace(".", ",");
  const T = window.AO17SkillTools = window.AO17SkillTools || {};

  // ================================================================ 1. Мәселенің сипаттамасы
  // Шешім сөздері - бүтін сөз ретінде, қазақша жалғауымен («ботты», «сайттың», «қосымшалар»). \b кирилл әрпін сөз деп санамайды,
  // сондықтан шекара \p{L} арқылы. «Ботқа» (тамақ), «ботаника» және «қосымша 20 минут» шешім емес.
  const SOLUTION = (() => {
    const end = "(?:лар|дар|тар|лер|дер|тер)?(?:ымыз|ыңыз|мыз|ңыз|сы|ым|ың|ы|м|ң)?(?:ның|дың|тың|нің|дің|тің|нда|нан|дан|тан|мен|бен|пен|ны|ды|ты|на|ға|да|та|н)?";
    return new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:(?:бот|сайт|платформа|блокчейн)${end}|сайтқа|қосымша(?!\\s+(?:\\p{N}|уақыт|ақша|шығын|сабақ|жұмыс|күш|төле))${end}|приложени[еяй]|app|AI)(?![\\p{L}\\p{N}])`, "iu");
  })();
  T.problem = (root, h) => {
    const F = [["who", "Кім (нақты топ)", "үлкен үзілісте асханаға баратын 7-11 сынып оқушылары"], ["when", "Қашан, қаншалықты жиі", "күн сайын, үлкен үзілісте"],
      ["pain", "Не қиын", "кезекте 10-15 минут тұрады"], ["now", "Қазір не істейді", "көбі тамақсыз сабаққа қайтады"], ["cost", "Бұл оларға не тұрады", "күнде түскі ас пен 15 минут"]];
    root.innerHTML = `<div class="mk-grid2"><div>${F.map(([k, l, ph]) => h.field(k, l, ph, k === "pain" || k === "now" ? "area" : "")).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-pitch" data-o></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("problem", null));
    const draw = () => {
      const v = h.readForm(root), f = (k) => (v[k] || "").trim();
      const checks = [
        ["Нақты адам", f("who").split(/\s+/).length >= 3 && !/^(барлығы|бәрі|адамдар|everyone|all)$/i.test(f("who")), "«Барлығы» емес: кім, қай жерде, қай жағдайда."],
        ["Жиі қайталанады", /\d|күн|апта|(?<!\p{L})ай(?:ы|ына|да|дан|лық)?(?!\p{L})|сайын|жиі|(?<!\p{L})әр /iu.test(f("when")), "Қаншалықты жиі: күн сайын, аптасына, әр сабақта..."],
        ["Ауыр және шешімсіз айтылған", f("pain").length >= 12 && !SOLUTION.test(f("pain")), SOLUTION.test(f("pain")) ? "Мұнда шешім сөзі бар: мәселені өнімсіз сипатта." : "Нақты не қиын екенін жаз."],
        ["Қазіргі амалы бар", f("now").length >= 8, "Адамдар қазір не істейді? Кезекте тұрады, басқа жерден алады, ештеңе істемейді..."],
        ["Шығыны айтылған", /\d|уақыт|минут|сағат|ақша|теңге|₸|жүйке/i.test(f("cost")), "Уақыт, ақша не жүйке: санмен болса, тіпті жақсы."],
      ];
      const n = checks.filter((c) => c[1]).length, keys = ["who", "when", "pain", "now", "cost"], blank = keys.every((k) => !f(k));
      root.querySelector("[data-s]").innerHTML = `<b>${n} / 5</b> ${blank ? "Өрістерді толтыра баста: бағасы осында шығады." : n >= 4 ? "Мәселе анық: енді клиенттермен сөйлесіп тексер." : "Әлсіз белгілерді түзет."}`;
      root.querySelector("[data-o]").textContent = f("who") && f("pain")
        ? `${f("who")[0].toUpperCase() + f("who").slice(1)} ${f("when")} ${f("pain")}${f("now") ? `, сондықтан ${f("now")}` : ""}${f("cost") ? `. Бұл оларға ${f("cost")} тұрады` : ""}.`.replace(/\s+/g, " ").replace(/\.\./g, ".")
        : "«Кім» мен «Не қиын» толтырылса, мұнда мәселенің сөйлемі шығады.";
      root.querySelector("[data-r]").innerHTML = checks.map(([t, ok, tip], i) => `<li class="${ok ? "is-ok" : f(keys[i]) ? "is-no" : ""}"><b>${ok ? "✓" : f(keys[i]) ? "✗" : "○"} ${h.esc(t)}</b>${ok ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
      h.put("problem", { ...v, score: n });
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 2. Сұхбат сценарийі мен журналы
  T.cust = (root, h) => {
    const sc = (h.DATA.script || []);
    root.innerHTML = `<h3>Сценарий</h3><div class="mk-row">${h.field("seg", "Клиент кім", "оқушы")}${h.field("ctx", "Мәселе болатын жағдай", "асханада кезекте тұрғанда")}</div>
      <ol class="mk-script" data-sc></ol><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p>
      <h3>Журнал</h3><form class="mk-row mk-appf" data-add>${h.field("who", "Кіммен сөйлестің", "8-сынып оқушысы")}
        <label class="mk-f mk-f-s"><span>Мәселенің ауырлығы</span><select name="pain">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}"${n === 3 ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        ${h.field("quote", "Өз сөзімен бір дәйексөз", "«Кезек біткенше үзіліс бітеді»")}<p class="mk-f mk-f-b"><button class="btn gold" type="submit">Қосу</button></p></form>
      <p class="mk-score" data-sum aria-live="polite"></p><div class="mk-tw" tabindex="0" role="region" aria-label="Клиенттің мәселелері кестесі"><table class="mk-tab"><thead><tr><th scope="col">№</th><th scope="col">Кім</th><th scope="col">Ауырлығы</th><th scope="col">Дәйексөз</th><th scope="col">Күні</th><th scope="col"><span class="mk-sr">Әрекет</span></th></tr></thead><tbody data-log></tbody></table></div>`;
    const top = root.querySelector(".mk-row");
    h.fillForm(top, h.get("custScript", null));
    const script = () => { const v = h.readForm(top); return sc.map((q) => q.replace("{seg}", (v.seg || "клиент").trim()).replace("{ctx}", (v.ctx || "бұл мәселе болғанда").trim())); };
    const drawS = () => { root.querySelector("[data-sc]").innerHTML = script().map((q) => `<li>${h.esc(q)}</li>`).join(""); h.put("custScript", h.readForm(top)); };
    top.addEventListener("input", drawS);
    h.copyBtn(root.querySelector("[data-copy]"), () => script().map((q, i) => `${i + 1}. ${q}`).join("\n"));
    const drawL = () => {
      const log = h.get("cust", []);
      root.querySelector("[data-log]").innerHTML = log.map((r, i) => `<tr><td>${log.length - i}</td><td>${h.esc(r.who)}</td><td>${r.pain}</td><td>${h.esc(r.quote)}</td><td>${h.esc(r.d)}</td>
        <td><button type="button" class="mk-x" data-del="${i}" aria-label="${h.esc(r.who)}: өшіру">×</button></td></tr>`).join("");
      if (!log.length) { root.querySelector("[data-sum]").textContent = "Әзірге сұхбат жоқ. Мақсат - он сұхбат."; return; }
      const avg = log.reduce((s, r) => s + r.pain, 0) / log.length, hi = log.filter((r) => r.pain >= 4).length;
      root.querySelector("[data-sum]").innerHTML = `<b>${log.length}</b> сұхбат · орташа ауырлық <b>${avg.toFixed(1).replace(".", ",")}</b> · ауыр деп бағалағандар (4-5): <b>${hi}</b> (${Math.round(100 * hi / log.length)}%)`
        + (log.length >= 10 ? " · Он сұхбат бар ✓" : ` · тағы ${10 - log.length} сұхбат`);
    };
    const form = root.querySelector("[data-add]");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(form);
      if (!(v.who || "").trim()) { form.querySelector("[name=who]").focus(); return; }
      const log = h.get("cust", []);
      log.unshift({ who: v.who.trim().slice(0, 80), pain: +v.pain || 3, quote: (v.quote || "").trim().slice(0, 200), d: h.today() });
      h.put("cust", log.slice(0, 200));
      form.querySelector("[name=who]").value = ""; form.querySelector("[name=quote]").value = "";
      drawL(); form.querySelector("[name=who]").focus();
    });
    root.querySelector("[data-log]").addEventListener("click", (e) => {
      const i = e.target.getAttribute("data-del"); if (i == null) return;
      const log = h.get("cust", []); log.splice(+i, 1); h.put("cust", log); drawL();
    });
    drawS(); drawL();
  };

  // ================================================================ 3. Құндылық ұсынысы
  T.vp = (root, h) => {
    const F = [["seg", "Кім үшін: клиент және оның мәселесі", "үзілісте кезекте тұратын оқушылар"], ["product", "Өнім атауы", "Асхана-бот"],
      ["cat", "Санат", "сабақ кезінде алдын ала тапсырыс беретін Telegram-бот"], ["benefit", "Басты пайда (клиенттің өмірі қалай жеңілдейді)", "тамақты кезексіз алу"],
      ["alt", "Балама (қазір не істейді)", "кезекте тұру"], ["diff", "Айырмашылығың", "тамақ сен келгенде дайын тұрады"]];
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("pains", "Ауыртпалықтар (әр жолға біреу)", "", "area")}${h.field("gains", "Пайдалар (әр жолға біреу)", "", "area")}</div>
      ${F.map(([k, l, ph]) => h.field(k, l, ph)).join("")}</div>
      <div class="mk-out" aria-live="polite"><h3>Позициялау сөйлемі</h3><p class="mk-pitch" data-o></p><ul class="mk-tips" data-t></ul><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    h.fillForm(root, h.get("vp", null));
    const phrase = (v) => { const f = (k) => (v[k] || "").trim() || "[...]";
      return `${f("seg")[0].toUpperCase() + f("seg").slice(1)} үшін ${f("product")} - ${f("cat")}, ол ${f("benefit")} мүмкіндігін береді. Балама - ${f("alt")}; айырмашылығымыз: ${f("diff")}.`; };
    const draw = () => {
      const v = h.readForm(root), tips = [];
      const lines = (k) => (v[k] || "").split("\n").map((x) => x.trim()).filter(Boolean);
      if (lines("pains").length < 3 || lines("gains").length < 3) tips.push("Кемінде үш ауыртпалық пен үш пайда жаз: олар клиентпен сұхбаттан алынсын.");
      if (SOLUTION.test(v.benefit || "")) tips.push("Басты пайдада технология аталған: клиенттің нәтижесін айт (уақыт, ақша, тыныштық).");
      if (!(v.alt || "").trim()) tips.push("Балама әрдайым бар: «ештеңе істемеу» не «кезекте тұру» да - балама.");
      root.querySelector("[data-o]").textContent = phrase(v);
      root.querySelector("[data-t]").innerHTML = (tips.length ? tips : ["Сөйлем толық: оны командаға оқы және әр жаңа мүмкіндікті осымен тексер."]).map((x) => `<li>${h.esc(x)}</li>`).join("");
      h.put("vp", v);
    };
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => phrase(h.readForm(root)));
    draw();
  };

  // ================================================================ 4. Lean Canvas
  T.canvas = (root, h) => {
    const cells = h.DATA.cells || [];
    root.innerHTML = `<div class="mk-cvf">${cells.map(([k, t, tip]) => h.field(k, t, tip, "area")).join("")}</div>
      <div class="mk-row"><label class="mk-f"><span>Ең қауіпті болжам қай ұяшықта?</span><select name="risk"><option value="">Таңдалмаған</option>${cells.map(([k, t]) => `<option value="${k}">${h.esc(t)}</option>`).join("")}</select></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-print>Басып шығару</button></p></div>
      <div class="mk-out"><p class="mk-score" data-s aria-live="polite"></p><div class="mk-canvas" data-o></div></div>`;
    h.fillForm(root, h.get("canvas", null));
    const draw = () => {
      const v = h.readForm(root);
      const filled = cells.filter(([k]) => (v[k] || "").trim().length >= 6).length;
      root.querySelector("[data-s]").innerHTML = `<b>${filled} / ${cells.length}</b> ұяшық толтырылды.${v.risk ? "" : " Ең қауіпті болжамды белгіле."}`;
      root.querySelector("[data-o]").innerHTML = cells.map(([k, t]) => `<div class="mk-cv-c c-${k}${v.risk === k ? " is-risk" : ""}"><b>${h.esc(t)}</b><p>${h.esc(v[k] || "").replace(/\n/g, "<br>")}</p></div>`).join("");
      h.put("canvas", { ...v, filled });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
    draw();
  };

  // ================================================================ 5. Баға аралығы
  T.price = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("cost", "Бір бірліктің өзіндік құны, ₸", "6000", "number")}${h.field("alt", "Баламаның бағасы, ₸", "0", "number")}</div>
      <div class="mk-row">${h.field("value", "Клиенттің пайдасы (үнемдейтіні), ₸", "30000", "number")}${h.field("price", "Сенің бағаң, ₸", "15000", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-range" data-bar aria-hidden="true"><i class="r-zone"></i><i class="r-p"></i></div><p class="mk-big" data-m></p><ul class="mk-tips" data-t></ul></div></div>`;
    h.fillForm(root, h.get("price", null));
    const draw = () => {
      const v = h.readForm(root), cost = num(v.cost, 0), alt = num(v.alt, 0), val = num(v.value, 0), p = num(v.price, 0), tips = [];
      const max = Math.max(cost, alt, val, p) * 1.15 || 1, at = (x) => `${Math.min(100, 100 * x / max)}%`;
      const bar = root.querySelector("[data-bar]");
      bar.querySelector(".r-zone").style.cssText = `left:${at(cost)};width:calc(${at(Math.max(val, cost))} - ${at(cost)})`;
      bar.querySelector(".r-p").style.left = at(p);
      root.querySelector("[data-m]").innerHTML = p > 0 ? `Маржа <b>${pct((p - cost) / p)}</b> · пайдадан алатын үлесің ${val > 0 ? pct(p / val) : "-"}` : "Бағаны енгіз";
      if (p > 0 && p <= cost) tips.push("Баға өзіндік құннан төмен не тең: әр сатылым шығын әкеледі.");
      if (val > 0 && p >= val) tips.push("Баға клиенттің пайдасынан жоғары: сатып алуға себеп жоқ.");
      if (p > cost && (p - cost) / p < 0.3) tips.push("Маржа аз: шығын сәл өссе, пайда жойылады. Өзіндік құнды не бағаны қайта қара.");
      if (alt > 0 && p < alt * 0.5) tips.push("Баға баламадан әлдеқайда арзан: бұл мәселенің маңызын жасыруы мүмкін және кейін көтеру қиын.");
      if (cost === 0) tips.push("Өзіндік құн 0 бола ма? Сервер, қолдау, төлем комиссиясы, уақытың - бәрін қос.");
      root.querySelector("[data-t]").innerHTML = (tips.length ? tips : ["Баға аралықтың ішінде. Енді оны нақты клиентке ұсынып көр."]).map((x) => `<li>${h.esc(x)}</li>`).join("");
      h.put("price", v);
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 6. Бірлік экономикасы
  T.unit = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("arpu", "ARPU: клиенттің айлық төлемі, ₸", "15000", "number")}${h.field("gm", "Жалпы маржа, %", "60", "number")}</div>
      <div class="mk-row">${h.field("churn", "Айлық кету үлесі (churn), %", "4", "number")}${h.field("cac", "CAC: бір клиентті тарту, ₸", "36000", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-kpis" data-k></div><p class="mk-note" data-n></p></div></div>`;
    h.fillForm(root, h.get("unit", null));
    const tried = h.tries(root, "unit", [
      ["Клиенттің өтелу мерзімін 3 айға не одан азға түсір.", (x) => x.pay > 0 && x.pay <= 3, "Өтелу мерзімі = CAC / айлық жалпы пайда: тартуды арзандату да, айлық пайданы көбейту де оны қысқартады."],
      ["Айлық төлемді 15 000 ₸, маржаны 60% қалдырып, тек кету үлесімен LTV-ді 400 000 ₸-ден асыр.", (x) => x.arpu === 15000 && Math.abs(x.gm - .6) < 1e-9 && x.ltv > 400000, "Кету үлесі екі есе азайса, орташа өмір де, LTV де екі есе өседі."],
      ["LTV / CAC арақатынасы 1-ден аз болатын жағдай құр.", (x) => x.ratio > 0 && x.ratio < 1, "Мұндайда әр жаңа клиент шығын әкеледі: сатылым өскен сайын залал да өседі."],
    ]);
    const draw = () => {
      const v = h.readForm(root), arpu = num(v.arpu, 0), gm = num(v.gm, 0) / 100, ch = num(v.churn, 0) / 100, cac = num(v.cac, 0);
      const gp = arpu * gm, life = ch > 0 ? 1 / ch : 0, ltv = gp * life, ratio = cac > 0 ? ltv / cac : 0, pay = gp > 0 ? cac / gp : 0;
      const k = [["Айлық жалпы пайда", gp ? `${h.fmt(gp)} ₸` : "-"], ["Орташа өмір", life ? `${h.dec(life)} ай` : "-"], ["LTV", ltv ? `${h.fmt(ltv)} ₸` : "-"],
        ["LTV / CAC", ratio ? h.dec(ratio, 2) : "-"], ["Өтелу мерзімі", pay ? `${h.dec(pay)} ай` : "-"]];
      root.querySelector("[data-k]").innerHTML = k.map(([t, x]) => `<p><span>${t}</span><b>${x}</b></p>`).join("");
      root.querySelector("[data-n]").textContent = !ratio ? "Төрт санды енгіз." : ratio < 1 ? "LTV CAC-тан аз: әр жаңа клиент шығын әкеледі. Бағаны, маржаны не клиентті ұстап қалуды жақсарт, не арзанырақ арна ізде."
        : ratio < 3 ? "Клиент тарту ақталады, бірақ қор аз. Жиі айтылатын бағдар - 3:1 шамасы, бірақ ол салаға қарай өзгереді. Төрт санды кезекпен 10%-ға жақсартып көр: қайсысы арақатынасты көбірек өсіреді?"
        : "Клиент тарту тиімді. Енді болжам емес, нақты деректермен тексер: алғашқы клиенттердің churn-і мен CAC-ын өлше.";
      h.put("unit", { ...v, ltv: Math.round(ltv), ratio: Math.round(ratio * 100) / 100 });
      tried({ arpu, gm, ltv, ratio, pay });
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 7. MVP (MoSCoW)
  const MOS = ["Must", "Should", "Could", "Won't"];
  T.mvp = (root, h) => {
    const saved = h.get("mvp", null);
    root.innerHTML = `<div class="mk-row">${h.field("hpw", "Аптасына сағат (бір адам)", "10", "number")}${h.field("ppl", "Адам саны", "2", "number")}</div>
      <div data-rows></div><p><button type="button" class="btn secondary" data-add>Мүмкіндік қосу</button></p>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-m></p><ul class="mk-tips" data-t></ul></div>`;
    const rows = root.querySelector("[data-rows]");
    const addRow = (n, c, hrs) => {
      const d = document.createElement("div"); d.className = "mk-row mk-task";
      d.innerHTML = `<label class="mk-f"><span>Мүмкіндік</span><input data-fn value="${h.esc(n || "")}" autocomplete="off"></label>
        <label class="mk-f mk-f-s"><span>Санат</span><select data-fc>${MOS.map((m) => `<option${m === c ? " selected" : ""}>${m}</option>`).join("")}</select></label>
        <label class="mk-f mk-f-s"><span>Сағат</span><input data-fh type="number" min="0" step="1" value="${h.esc(hrs == null ? "" : hrs)}"></label><button type="button" class="mk-x" aria-label="Мүмкіндікті өшіру">×</button>`;
      rows.appendChild(d);
    };
    (saved && saved.rows && saved.rows.length ? saved.rows : [["Мәзірді көру", "Must", 6], ["Тапсырыс беру", "Must", 12], ["Асханаға тізім жіберу", "Must", 8], ["Онлайн төлем", "Should", 20], ["Тапсырыс тарихы", "Could", 6], ["Бонустар", "Won't", 16]]).forEach((r) => addRow(...r));
    h.fillForm(root.querySelector(".mk-row"), saved);
    const draw = () => {
      const hpw = Math.max(1, num(root.querySelector("[name=hpw]").value, 10)), ppl = Math.max(1, num(root.querySelector("[name=ppl]").value, 2));
      const rs = [...rows.querySelectorAll(".mk-task")].map((r) => [r.querySelector("[data-fn]").value.trim(), r.querySelector("[data-fc]").value, num(r.querySelector("[data-fh]").value, 0)]).filter(([n]) => n);
      const must = rs.filter((r) => r[1] === "Must"), mh = must.reduce((s, r) => s + r[2], 0), wk = mh / (hpw * ppl), tips = [];
      root.querySelector("[data-m]").innerHTML = rs.length ? `MVP: <b>${must.length}</b> мүмкіндік, <b>${h.fmt(mh)} сағ</b> ≈ <b>${Math.max(1, Math.ceil(wk))} апта</b>` : "Мүмкіндіктерді жаз";
      if (rs.length && must.length / rs.length > 0.5) tips.push("Must тізімі жартысынан көп: «онсыз эксперимент мүмкін бе?» деп қайта сұра.");
      if (wk > 4) tips.push("MVP 4 аптадан ұзақ: көлемді қысқарт (бір мектеп, бір мәзір) не қолмен істеуге болатынды қолмен істе.");
      if (must.some((r) => !r[2])) tips.push("Must мүмкіндіктердің сағатын бағала.");
      root.querySelector("[data-t]").innerHTML = (tips.length || !rs.length ? tips : ["Көлемі жақсы: MVP-ді бастап, ең қауіпті болжамды тексер."]).map((x) => `<li>${h.esc(x)}</li>`).join("");
      h.put("mvp", { hpw, ppl, rows: rs, must: must.length, hours: mh });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    root.querySelector("[data-add]").addEventListener("click", () => { addRow("", "Must", ""); rows.lastChild.querySelector("input").focus(); });
    rows.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x")) { e.target.parentNode.remove(); draw(); } });
    draw();
  };

  // ================================================================ 8. Воронка
  T.funnel = (root, h) => {
    const saved = h.get("funnel", null);
    const st = saved && saved.st ? saved.st : [["Ботты ашты", 180], ["Тіркелді", 120], ["Бірінші тапсырыс", 30], ["Қайта тапсырыс", 22]];
    root.innerHTML = `<div class="mk-grid2"><div data-rows>${st.map(([n, c], i) => `<div class="mk-row"><label class="mk-f"><span>${i + 1}-кезең</span><input data-sn value="${h.esc(n)}" autocomplete="off"></label>
      <label class="mk-f mk-f-s"><span>Адам саны</span><input data-sc type="number" min="0" value="${c}"></label></div>`).join("")}</div>
      <div class="mk-out" aria-live="polite"><ol class="mk-fun" data-o></ol><p class="mk-note" data-n></p></div></div>`;
    const draw = () => {
      const rs = [...root.querySelectorAll("[data-rows] .mk-row")].map((r) => [r.querySelector("[data-sn]").value.trim() || "кезең", Math.max(0, num(r.querySelector("[data-sc]").value, 0))]);
      const top = rs[0][1] || 1;
      let worst = -1, wv = 2;
      rs.forEach(([, c], i) => { if (i && rs[i - 1][1] > 0) { const cv = c / rs[i - 1][1]; if (cv < wv) { wv = cv; worst = i; } } });
      root.querySelector("[data-o]").innerHTML = rs.map(([n, c], i) => `<li class="${i === worst ? "is-worst" : ""}"><span class="mk-fun-b" style="width:${Math.max(3, 100 * c / top)}%"></span>
        <b>${h.esc(n)}</b> <span>${h.fmt(c)}${i && rs[i - 1][1] ? ` · ${pct(c / rs[i - 1][1])}` : ""}</span></li>`).join("");
      const last = rs[rs.length - 1][1];
      let what = "";
      if (worst > 0) {
        const better = Math.min(1, wv + 0.1), gain = last * (better / wv) - last;
        what = ` Егер «${rs[worst][0]}» кезеңінің конверсиясы ${pct(wv)} емес, ${pct(better)} болса, соңғы кезеңге тағы ≈${h.fmt(gain)} адам жетеді.`;
      }
      root.querySelector("[data-n]").textContent = worst > 0 ? `Тар жер - «${rs[worst][0]}» (${pct(wv)}). Жалпы конверсия: ${pct(last / top)}.${what}` : "Кезеңдердегі адам санын енгіз.";
      h.put("funnel", { st: rs });
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 9. Арналар (ICE)
  T.channels = (root, h) => {
    const saved = h.get("channels", null);
    const base = saved && saved.rows ? saved.rows : (h.DATA.ch || []).map(([n]) => [n, 5, 5, 5]);
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Арналар кестесі"><table class="mk-tab mk-ice"><thead><tr><th scope="col">Арна</th><th scope="col">Әсері (I)</th><th scope="col">Сенімділік (C)</th><th scope="col">Оңайлығы (E)</th><th scope="col">ICE</th><th scope="col"><span class="mk-sr">Әрекет</span></th></tr></thead><tbody data-rows></tbody></table></div>
      <p><button type="button" class="btn secondary" data-add>Арна қосу</button></p><div class="mk-out" aria-live="polite"><h3>30 күндік жоспар</h3><ol class="mk-tips" data-o></ol></div>`;
    const tb = root.querySelector("[data-rows]");
    const sc = (k, v, n) => `<td><input type="number" min="1" max="10" data-${k} value="${v}" aria-label="${h.esc(n)}: ${k.toUpperCase()}"></td>`;
    const addRow = (n, i, c, e) => { const tr = document.createElement("tr"); tr.innerHTML = `<td><input data-n value="${h.esc(n)}" aria-label="Арнаның атауы" autocomplete="off"></td>${sc("i", i, n)}${sc("c", c, n)}${sc("e", e, n)}<td data-ice></td><td><button type="button" class="mk-x" aria-label="${h.esc(n)}: өшіру">×</button></td>`; tb.appendChild(tr); };
    base.forEach((r) => addRow(...r));
    const draw = () => {
      const cl = (x) => Math.min(10, Math.max(1, num(x, 5)));
      const rs = [...tb.querySelectorAll("tr")].map((tr) => { const r = [tr.querySelector("[data-n]").value.trim(), cl(tr.querySelector("[data-i]").value), cl(tr.querySelector("[data-c]").value), cl(tr.querySelector("[data-e]").value)]; tr.querySelector("[data-ice]").textContent = ((r[1] + r[2] + r[3]) / 3).toFixed(1).replace(".", ","); return r; });
      const rank = rs.filter((r) => r[0]).map((r) => [r[0], (r[1] + r[2] + r[3]) / 3]).sort((a, b) => b[1] - a[1]);
      const [a, b] = rank;
      root.querySelector("[data-o]").innerHTML = a ? [
        `1-апта: «${a[0]}» - алғашқы 10 адамға жеке жаз не кездес, әр жауапты журналға түсір.`,
        `2-апта: «${a[0]}» - не жұмыс істегенін қайтала, не істемегенін өзгерт; ${b ? `«${b[0]}» арнасында бірінші сынақ.` : "екінші арна таңда."}`,
        `3-апта: ${b ? `«${b[0]}»` : "екінші арна"} - 10 адамға жет; екі арнаның нәтижесін (CAC мен конверсия) салыстыр.`,
        "4-апта: жақсырақ арнаға күшті жина, нашарын тоқтат. Келесі айдың мақсатын санмен жаз.",
      ].map((x) => `<li>${h.esc(x)}</li>`).join("") : "<li>Арналарды жаз және бағала.</li>";
      h.put("channels", { rows: rs, top: rank.slice(0, 2).map((r) => r[0]) });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-add]").addEventListener("click", () => { addRow("", 5, 5, 5); tb.lastChild.querySelector("input").focus(); draw(); });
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
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("cash", "Қолдағы ақша, ₸", "400000", "number")}${h.field("rev", "Бірінші айдың табысы, ₸", "30000", "number")}${h.field("g", "Табыстың айлық өсуі, %", "15", "number")}</div>
      <h3>Айлық шығындар</h3><div data-rows></div><p><button type="button" class="btn secondary" data-add>Шығын қосу</button></p></div>
      <div class="mk-out" aria-live="polite"><div class="mk-kpis" data-k></div><ul class="mk-tips" data-sc></ul></div></div>
      <details class="mk-det"><summary>24 айлық кесте (негізгі болжам)</summary><div class="mk-tw" tabindex="0" role="region" aria-label="24 айлық кесте"><table class="mk-tab"><thead><tr><th scope="col">Ай</th><th scope="col">Табыс</th><th scope="col">Шығын</th><th scope="col">Таза</th><th scope="col">Қалдық</th></tr></thead><tbody data-t></tbody></table></div></details>`;
    const rows = root.querySelector("[data-rows]");
    const addRow = (n, a) => { const d = document.createElement("div"); d.className = "mk-row mk-task"; d.innerHTML = `<label class="mk-f"><span>Шығын</span><input data-cn value="${h.esc(n || "")}" autocomplete="off"></label><label class="mk-f mk-f-s"><span>₸ / ай</span><input data-ca type="number" min="0" value="${h.esc(a == null ? "" : a)}"></label><button type="button" class="mk-x" aria-label="Шығынды өшіру">×</button>`; rows.appendChild(d); };
    (saved && saved.costs && saved.costs.length ? saved.costs : [["Сервер мен хабарламалар", 15000], ["Байланыс", 10000], ["Жол мен кездесу", 20000]]).forEach((r) => addRow(...r));
    h.fillForm(root.querySelector(".mk-row"), saved);
    const draw = () => {
      const v = h.readForm(root.querySelector(".mk-row")), cash = num(v.cash, 0), rev = num(v.rev, 0), g = num(v.g, 0) / 100;
      const costs = [...rows.querySelectorAll(".mk-task")].map((r) => [r.querySelector("[data-cn]").value.trim(), num(r.querySelector("[data-ca]").value, 0)]).filter(([n, a]) => n || a);
      const cost = costs.reduce((s, [, a]) => s + a, 0);
      const base = simulate(cash, cost, rev, g, 24);
      const rw = (r) => r === null ? "24 айдан ұзақ" : `${r} ай`;
      root.querySelector("[data-k]").innerHTML = [["Айлық шығын", `${h.fmt(cost)} ₸`], ["Бірінші айдың таза шығыны", `${h.fmt(Math.max(0, cost - rev))} ₸`], ["Runway", rw(base.runway)],
        ["Шығынсыздық айы", base.be ? `${base.be}-ай` : "24 айда жоқ"]].map(([t, x]) => `<p><span>${t}</span><b>${x}</b></p>`).join("");
      const sc = [["Сақ", g / 2], ["Негізгі", g], ["Сәтті", g * 1.5]].map(([n, gg]) => { const s = simulate(cash, cost, rev, gg, 24); return `${n} (өсу ${pct(gg)}): шығынсыздық ${s.be ? `${s.be}-айда` : "24 айда жоқ"}, runway ${rw(s.runway)}`; });
      if (base.runway !== null && base.runway < 6) sc.push("Runway 6 айдан аз: шығынды азайту не қаржы іздеу туралы шешім бүгін керек.");
      root.querySelector("[data-sc]").innerHTML = sc.map((x) => `<li>${h.esc(x)}</li>`).join("");
      root.querySelector("[data-t]").innerHTML = base.rows.map(([m, r, c, n, b]) => `<tr${b < 0 ? ' class="is-neg"' : ""}><th scope="row">${m}</th><td>${h.fmt(r)}</td><td>${h.fmt(c)}</td><td>${h.fmt(n)}</td><td>${h.fmt(b)}</td></tr>`).join("");
      h.put("runway", { ...v, costs, cost, be: base.be, runway: base.runway });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-add]").addEventListener("click", () => { addRow("", ""); rows.lastChild.querySelector("input").focus(); });
    rows.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x")) { e.target.parentNode.remove(); draw(); } });
    draw();
  };

  // ================================================================ 11. Питч
  T.pitch = (root, h) => {
    const sl = h.DATA.slides || [];
    root.innerHTML = `<div class="mk-grid2"><div>${sl.map(([k, t, tip], i) => h.field(k, `${i + 1}. ${t}`, tip, "area")).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><pre class="mk-pre" data-o tabindex="0" role="region" aria-label="Питчтің мәтіні"></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    h.fillForm(root, h.get("pitch", null));
    const md = (v) => sl.map(([k, t], i) => `## ${i + 1}. ${t}\n${(v[k] || "").trim() || "..."}`).join("\n\n");
    const draw = () => {
      const v = h.readForm(root), filled = sl.filter(([k]) => (v[k] || "").trim().length >= 15).length;
      const w = sl.reduce((s, [k]) => s + h.words(v[k]), 0), sec = Math.round(w / 130 * 60);
      const warn = w > 400 ? " Үш минуттан ұзақ: әр слайдта бір ой қалдыр." : "";
      const tr = (v.traction || "").trim() && !/\d/.test(v.traction) ? " «Нәтиже» слайдында сан жоқ." : "";
      root.querySelector("[data-s]").innerHTML = `<b>${filled} / ${sl.length}</b> слайд толтырылды · ${w} сөз ≈ ${Math.floor(sec / 60)} мин ${sec % 60} с.${h.esc(warn + tr)}`;
      root.querySelector("[data-o]").textContent = md(v);
      h.put("pitch", { ...v, filled, words: w });
    };
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => md(h.readForm(root)));
    draw();
  };

  // ================================================================ 12. Үлестің бастапқы есебі
  T.equity = (root, h) => {
    const saved = h.get("equity", null);
    const def = [["Әлия", 15, 3, 2, 0], ["Дәулет", 10, 2, 2, 0], ["Ержан", 15, 3, 2, 0]];
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Үлестер кестесі"><table class="mk-tab mk-eq"><thead><tr><th scope="col">Аты</th><th scope="col">Сағат / апта</th><th scope="col">Рөлдің салмағы (1-3)</th><th scope="col">Тәуекел (1-3)</th><th scope="col">Салған ақшасы, ₸</th><th scope="col">Үлес</th><th scope="col"><span class="mk-sr">Әрекет</span></th></tr></thead><tbody data-rows></tbody></table></div>
      <p><button type="button" class="btn secondary" data-add>Адам қосу</button></p>
      <div class="mk-out" aria-live="polite"><div class="mk-eqbar" data-bar aria-hidden="true"></div><p class="sr-only" data-sr></p><p class="mk-note">Есеп: уақыт (аптасына сағат, ең көбі 40) + рөл × 10 + тәуекел × 5 + салған ақшасының үлесі × 30 ұпай. Бұл - әңгіменің басы, заңгерлік кеңес емес.
        Үлеске әдетте vesting қолданылады: мысалы, төрт жыл бойы біртіндеп, бірінші жыл толмай ештеңе берілмейді (cliff).</p></div>`;
    const tb = root.querySelector("[data-rows]");
    const inp = (k, v, n, t) => `<td><input ${t ? `type="number" min="0"` : ""} data-${k} value="${h.esc(v)}" aria-label="${h.esc(n)}: ${k}" autocomplete="off"></td>`;
    const addRow = (n, hr, ro, ri, m) => { if (tb.children.length >= 6) return; const tr = document.createElement("tr"); tr.innerHTML = `${inp("n", n, "Адам", false)}${inp("h", hr, n, true)}${inp("ro", ro, n, true)}${inp("ri", ri, n, true)}${inp("m", m, n, true)}<td data-p></td><td><button type="button" class="mk-x" aria-label="Адамды өшіру">×</button></td>`; tb.appendChild(tr); };
    (saved && saved.rows && saved.rows.length ? saved.rows : def).forEach((r) => addRow(...r));
    const COL = ["#b45309", "#047857", "#1d4ed8", "#be185d", "#6d28d9", "#0e7490"];
    const draw = () => {
      const cl = (x, a, b) => Math.min(b, Math.max(a, num(x, a)));
      const rs = [...tb.querySelectorAll("tr")].map((tr) => [tr.querySelector("[data-n]").value.trim() || "Адам", cl(tr.querySelector("[data-h]").value, 0, 40), cl(tr.querySelector("[data-ro]").value, 1, 3), cl(tr.querySelector("[data-ri]").value, 1, 3), Math.max(0, num(tr.querySelector("[data-m]").value, 0))]);
      const money = rs.reduce((s, r) => s + r[4], 0);
      const pts = rs.map((r) => r[1] + r[2] * 10 + r[3] * 5 + (money ? 30 * r[4] / money : 0));
      const tot = pts.reduce((s, x) => s + x, 0) || 1;
      const share = pts.map((p) => p / tot);
      [...tb.querySelectorAll("[data-p]")].forEach((td, i) => { td.textContent = pct(share[i]); });
      root.querySelector("[data-bar]").innerHTML = share.map((s, i) => `<i style="flex-grow:${s};background:${COL[i % COL.length]}" title="${h.esc(rs[i][0])}"><span>${h.esc(rs[i][0])} ${pct(s)}</span></i>`).join("");
      root.querySelector("[data-sr]").textContent = share.map((s, i) => `${rs[i][0]} ${pct(s)}`).join(", ");
      h.put("equity", { rows: rs, share: share.map((s) => Math.round(s * 1000) / 10) });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-add]").addEventListener("click", () => { addRow("", 10, 2, 2, 0); draw(); });
    tb.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x") && tb.children.length > 1) { e.target.closest("tr").remove(); draw(); } });
    draw();
  };

  // ================================================================ «Іске қосуға дайын пакет»
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    problem: (s) => ((s.problem || {}).score || 0) >= 4,
    cust: (s) => (s.cust || []).length >= 10,
    canvas: (s) => ((s.canvas || {}).filled || 0) >= 9,
    unit: (s) => ((s.unit || {}).ltv || 0) > 0 && num((s.unit || {}).cac, 0) > 0,
    runway: (s) => ((s.runway || {}).cost || 0) > 0 && num((s.runway || {}).cash, 0) > 0,
    pitch: (s) => ((s.pitch || {}).filled || 0) >= 8,
  });
  window.AO17Business = { simulate };   // тесттер үшін
})();
