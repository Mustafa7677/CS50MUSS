/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 AI & Business Automation академиясының 1-модуліндегі 8 құрал (tools/academy/automation.py). Қозғалтқыш - assets/js/career.js:
   ол осы файлдан кейін жүктеліп, window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен
   «Автоматтандыру ұсынысын» белгілейді. Сценарий: «Сапар Логистика» қолдау бөлімі (сандар шартты). Барлық есеп браузерде,
   дерек тек осы құрылғыда (localStorage «ao17:automation»): sipoc, lane, asis, bn, matrix, roi, flow, reqs, proposal. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/\s/g, "")); return isFinite(x) ? x : d; };
  const r1 = (x) => (Math.round(x * 10) / 10).toString().replace(".", ",");   // оқырманға шығатын бөлшек: үтірмен
  const lessonId = () => ((document.querySelector("[data-mk-lesson]") || {}).dataset || {}).mkLesson || "";
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const MEASURE = /\d|минут|сағат|күн|апта|(?<!\p{L})ай(?:ы|ына|да|дан|лық)?(?!\p{L})|%|₸|теңге|дана|рет|секунд/iu;
  const VAGUE = /жылдам|тез|ыңғайлы|риза|жақсы|әдемі|қуан/i;
  function download(name, obj) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ================================================================ 1. SIPOC
  T.sipoc = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>
      ${h.field("trigger", "Триггер: процесті қандай оқиға бастайды", "Клиент тауар келмегенін хабарлады")}
      ${h.field("s", "S - жеткізуші: кіріс кімнен келеді", "Клиент, қойма, курьер")}
      ${h.field("i", "I - кіріс: процеске не кіреді", "Хат, тапсырыс нөмірі, фото")}
      <label class="mk-f"><span>P - қадамдар: әр жолға бір қадам, етістікпен</span><textarea name="p" rows="6" placeholder="Өтінімді жікте&#10;Тапсырысты тап&#10;Себебін тексер&#10;Шешім қабылда&#10;Ақшаны қайтар және хабарла"></textarea></label>
      ${h.field("o", "O - шығыс: өлшенетін нәтиже", "Ақша 3 жұмыс күні ішінде қайтарылды")}
      ${h.field("c", "C - клиент: нәтижені кім алады", "Клиент, бухгалтерия")}
      ${h.field("owner", "Процестің иесі", "Қолдау бөлімінің басшысы")}
      </div><div class="mk-out" aria-live="polite"><h3>Тексеріс</h3><ul class="mk-tips" data-c></ul><div class="au-sipoc" data-v></div></div></div>`;
    h.fillForm(root, h.get("sipoc", null));
    const draw = () => {
      const v = h.readForm(root), steps = lines(v.p);
      const one = steps.filter((x) => /(?<!\p{L})және(?!\p{L})|,/u.test(x.replace(/хабарла$/, "")) && x.split(/\s+/).length > 4);
      const short = steps.filter((x) => x.split(/\s+/).length < 2);
      const list = [
        ["Триггер жазылған", v.trigger.trim().length > 5, "Процесті бастайтын нақты оқиғаны бір сөйлеммен жаз."],
        ["Жеткізуші, кіріс және клиент толтырылған", !!(v.s.trim() && v.i.trim() && v.c.trim()), "Бос баған қалмасын."],
        [`Қадам саны: ${steps.length} (керегі 4-7)`, steps.length >= 4 && steps.length <= 7, steps.length < 4 ? "Процесті тым ірі бөлдің: тағы қадам қос." : "Қадамдарды біріктір: SIPOC - ірі көрініс."],
        ["Әр қадам кемінде екі сөз: әрекет және оның нысаны", steps.length > 0 && !short.length, short.length ? `Мысалы «${short[0]}» - бұл зат не рөл, әрекет емес.` : ""],
        ["Бір қадамда бір әрекет", !one.length, one.length ? `«${one[0]}» - бірнеше әрекетті бөл.` : ""],
        ["Шығыс өлшенеді (уақыт, сан не күй)", MEASURE.test(v.o), "Мысалы «3 жұмыс күні ішінде», «24 сағатта»."],
        ["Процестің иесі аталған", v.owner.trim().length > 2, "Нәтижеге кім жауап береді?"],
      ];
      root.querySelector("[data-c]").innerHTML = checks(h, list);
      const col = (k, t, x) => `<div><b>${k}</b><small>${t}</small><p>${h.esc(x || "-")}</p></div>`;
      root.querySelector("[data-v]").innerHTML = col("S", "жеткізуші", v.s) + col("I", "кіріс", v.i)
        + `<div><b>P</b><small>процесс</small><ol>${steps.map((x) => `<li>${h.esc(x)}</li>`).join("") || "<li>-</li>"}</ol></div>` + col("O", "шығыс", v.o) + col("C", "клиент", v.c);
      const ok = list.every((x) => x[1]);
      h.put("sipoc", Object.assign(v, { ok, steps: steps.length }));
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 2. Жолақты диаграмма (a02 - «lane», a06 - «asis»)
  const TYPES = [["manual", "Қолмен"], ["system", "Жүйе"], ["decision", "Шешім"], ["wait", "Күту"]];
  const SAMPLE = [["Хат жазады", 0, "manual"], ["Өтінімді оқып, жіктейді", 1, "manual"], ["Тапсырысты үш жүйеден іздейді", 1, "manual"],
    ["Сома 50 000 ₸-ден көп пе?", 1, "decision"], ["Менеджердің тексерісін күтеді", 2, "wait"], ["Шешім қабылдайды", 2, "manual"],
    ["Ақшаны қайтарады", 3, "manual"], ["Клиентке жазады", 1, "manual"]];
  T.swimlane = (root, h) => {
    const key = lessonId() === "a06" ? "asis" : "lane";
    const roles = (h.DATA.roles || ["Клиент", "Қолдау маманы", "Менеджер", "Бухгалтерия", "Жүйе"]);
    let st = h.get(key, null);
    if (!st || !Array.isArray(st.steps)) st = { steps: key === "lane" ? SAMPLE.map(([t, l, k]) => ({ t, lane: roles[l], type: k })) : [] };
    root.innerHTML = `<form class="au-add" data-add><div class="mk-row">
        <label class="mk-f"><span>Қадам</span><input name="t" autocomplete="off" placeholder="${key === "asis" ? "Тапсырыс нөмірін сұрайды" : "Тапсырысты іздейді"}"></label>
        <label class="mk-f mk-f-s"><span>Рөл</span><select name="lane">${roles.map((r) => `<option>${h.esc(r)}</option>`).join("")}</select></label>
        <label class="mk-f mk-f-s"><span>Түрі</span><select name="type">${TYPES.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label>
        <button class="btn secondary" type="submit">Қосу</button></div></form>
      <div class="au-lanes-w" tabindex="0" role="region" aria-label="Жолақты диаграмма"><div class="au-lanes" data-g></div></div>
      <ul class="mk-kpis" data-k aria-live="polite"></ul>
      <ol class="au-steps" data-l></ol>
      <p class="mk-note">${key === "asis" ? "Бұл as-is картасы 10-сабақтағы ұсыныс жинағына кіреді." : "Мысал карта салынып тұр: оны өзгертіп не өшіріп, өз процесіңді сал."} <button type="button" class="mk-link" data-clear>Картаны тазалау</button></p>`;
    const save = () => {
      const s = st.steps, hand = s.slice(1).filter((x, i) => x.lane !== s[i].lane).length;
      st.stats = { steps: s.length, handoffs: hand, waits: s.filter((x) => x.type === "wait").length, decisions: s.filter((x) => x.type === "decision").length, manual: s.filter((x) => x.type === "manual").length };
      h.put(key, st);
      return st.stats;
    };
    const draw = () => {
      const s = st.steps, used = roles.filter((r) => s.some((x) => x.lane === r)), lanes = used.length ? used : roles.slice(0, 3);
      const g = root.querySelector("[data-g]");
      g.style.setProperty("--n", Math.max(1, s.length));
      g.innerHTML = lanes.map((r, i) => `<b class="au-ln" style="grid-row:${i + 1}">${h.esc(r)}</b>`).join("")
        + lanes.map((r, i) => `<i class="au-row" style="grid-row:${i + 1}" aria-hidden="true"></i>`).join("")
        + s.map((x, k) => {
          const row = lanes.indexOf(x.lane) + 1, prev = s[k - 1], hand = prev && prev.lane !== x.lane;
          return `<span class="au-st au-${x.type}${hand ? " is-hand" : ""}" style="grid-row:${row};grid-column:${k + 2}"><em>${k + 1}</em>${h.esc(x.t)}</span>`;
        }).join("");
      const m = save();
      root.querySelector("[data-k]").innerHTML = `<li><b>${m.steps}</b> қадам</li><li><b>${m.handoffs}</b> қолдан-қолға беру</li><li><b>${m.waits}</b> күту</li><li><b>${m.decisions}</b> шешім</li><li><b>${m.manual}</b> қолмен</li>`;
      root.querySelector("[data-l]").innerHTML = s.map((x, k) => `<li><span>${k + 1}. ${h.esc(x.t)} <small>${h.esc(x.lane)} · ${TYPES.find((t) => t[0] === x.type)[1]}</small></span>`
        + `<span><button type="button" class="mk-link" data-mv="${k}" data-d="-1" aria-label="${k + 1}-қадамды жоғары">↑</button><button type="button" class="mk-link" data-mv="${k}" data-d="1" aria-label="${k + 1}-қадамды төмен">↓</button>`
        + `<button type="button" class="mk-link" data-del="${k}" aria-label="${k + 1}-қадамды өшіру">✕</button></span></li>`).join("");
    };
    root.querySelector("[data-add]").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(e.target);
      if (!v.t.trim()) { e.target.querySelector("[name=t]").focus(); return; }
      st.steps.push({ t: v.t.trim().slice(0, 80), lane: v.lane, type: v.type });
      e.target.querySelector("[name=t]").value = "";
      draw(); e.target.querySelector("[name=t]").focus();
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-del")) st.steps.splice(+b.dataset.del, 1);
      else if (b.hasAttribute("data-mv")) {
        const i = +b.dataset.mv, j = i + +b.dataset.d;
        if (j < 0 || j >= st.steps.length) return;
        [st.steps[i], st.steps[j]] = [st.steps[j], st.steps[i]];
      } else if (b.hasAttribute("data-clear")) st.steps = [];
      else return;
      draw();
    });
    draw();
  };

  // ================================================================ 3. Тар жер: қазір және жаңа
  const AS_IS = [["Жіктеу", 3, 2], ["Тапсырысты үш жүйеден іздеу", 8, 2], ["Менеджер шешімі", 2, 1], ["Жауап жазу", 4, 2]];
  const cap = (x) => (x.min > 0 && x.n > 0 ? x.n * 60 / x.min : 0);
  const procCap = (s) => (s.length ? Math.min(...s.map(cap)) : 0);
  T.bottleneck = (root, h) => {
    let st = h.get("bn", null);
    if (!st || !Array.isArray(st.as)) st = { arrival: 37.5, as: AS_IS.map(([t, min, n]) => ({ t, min, n })), to: [], tab: "as", wip: 180 };
    if (lessonId() === "a07") { if (!st.to.length) st.to = st.as.map((x) => Object.assign({}, x)); st.tab = "to"; }
    root.innerHTML = `<div class="au-tabs" role="tablist" aria-label="Процестің нұсқасы"><button type="button" role="tab" data-tab="as">Қазір (as-is)</button><button type="button" role="tab" data-tab="to">Жаңа (to-be)</button></div>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Келетін өтінім, сағатына</span><input name="arrival" inputmode="decimal"></label>
        <label class="mk-f mk-f-s"><span>Кезекте тұрған өтінім</span><input name="wip" inputmode="decimal"></label></div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Қадамдар"><table class="mk-tab au-bt"><thead><tr><th scope="col">Қадам</th><th scope="col">Минут</th><th scope="col">Адам не жүйе ағыны</th><th scope="col">Қабілеті, өтінім/сағ</th><th scope="col"><span class="sr-only">Өшіру</span></th></tr></thead><tbody data-rows></tbody></table></div>
      <p><button type="button" class="btn secondary" data-addrow>Қадам қосу</button></p>
      <div class="mk-out" aria-live="polite" data-out></div>`;
    const tabs = root.querySelectorAll("[data-tab]");
    const fields = () => { root.querySelector("[name=arrival]").value = r1(st.arrival); root.querySelector("[name=wip]").value = r1(st.wip); };
    const rows = () => {
      const s = st[st.tab];
      tabs.forEach((b) => { b.setAttribute("aria-selected", String(b.dataset.tab === st.tab)); b.classList.toggle("on", b.dataset.tab === st.tab); });
      root.querySelector("[data-rows]").innerHTML = s.map((x, i) => `<tr data-i="${i}"><td><input aria-label="${i + 1}-қадамның атауы" name="t" value="${h.esc(x.t)}"></td>`
        + `<td><input aria-label="${i + 1}-қадамның минуты" name="min" inputmode="decimal" value="${String(x.min).replace(".", ",")}"></td><td><input aria-label="${i + 1}-қадамның адам саны" name="n" inputmode="decimal" value="${String(x.n).replace(".", ",")}"></td>`
        + `<td data-cap></td><td><button type="button" class="mk-link" data-del="${i}" aria-label="${i + 1}-қадамды өшіру">✕</button></td></tr>`).join("")
        || `<tr><td colspan="5">Қадам жоқ: «Қадам қосу» батырмасын бас.</td></tr>`;
      calc();
    };
    const summary = (s) => {
      if (!s.length) return null;
      const c = procCap(s), bi = s.map(cap).indexOf(c);
      return { cap: c, bn: s[bi].t, grow: Math.max(0, st.arrival - c), util: c ? st.arrival / c : 0, touch: s.reduce((a, x) => a + x.min, 0) };
    };
    const calc = () => {
      const s = st[st.tab], mx = Math.max(1, ...s.map(cap)), c = procCap(s);
      root.querySelectorAll("[data-rows] tr[data-i]").forEach((tr) => {
        const x = s[+tr.dataset.i], k = cap(x);
        tr.classList.toggle("is-bn", s.length > 0 && k === c);
        tr.querySelector("[data-cap]").innerHTML = `<span class="au-capb" style="--w:${Math.round(100 * k / mx)}%"></span>${r1(k)}${k === c ? " <b>тар жер</b>" : ""}`;
      });
      const a = summary(st.as), b = summary(st.to), cur = st.tab === "as" ? a : b;
      let out = "";
      if (cur) {
        out += `<p class="mk-big">Процестің қабілеті: <b>${r1(cur.cap)}</b> өтінім/сағ · тар жер: <b>${h.esc(cur.bn)}</b></p>`;
        out += cur.grow > 0 ? `<p class="is-no">Сағатына ${r1(st.arrival)} өтінім келеді: кезек ұзара береді: сағатына +${r1(cur.grow)} өтінім, 8 сағатта +${Math.round(cur.grow * 8)} өтінім.</p>`
          : `<p class="is-ok">Кезек өспейді: тар жердің жүктемесі ${Math.round(cur.util * 100)}%.</p>`;
        out += `<p>Кезекті босату уақыты: кезекте ${r1(st.wip)} өтінім болса, жаңа өтінім шамамен <b>${r1(st.wip / cur.cap)}</b> сағат күтеді. Бір өтінімге жұмсалатын жұмыс уақыты: ${r1(cur.touch)} мин.</p>`;
      }
      if (a && b) out += `<h3>Қазіргі мен жаңа процестің айырмасы</h3><ul class="mk-tips"><li>Қабілеті: ${r1(a.cap)} → <b>${r1(b.cap)}</b> өтінім/сағ (${b.cap > a.cap ? "өсті" : "өскен жоқ"})</li><li>Тар жер: ${h.esc(a.bn)} → <b>${h.esc(b.bn)}</b>${a.bn !== b.bn ? " (тар жер көшті)" : ""}</li><li>Кезектің өсуі, сағатына: ${r1(a.grow)} → <b>${r1(b.grow)}</b></li></ul>`;
      else if (a && !b) out += `<p class="mk-note">«Жаңа (to-be)» қойындысына жаңа процесті енгізсең, екеуі салыстырылады.</p>`;
      root.querySelector("[data-out]").innerHTML = out;
      h.put("bn", Object.assign(st, { capAs: a ? a.cap : 0, capTo: b ? b.cap : 0 }));
    };
    root.addEventListener("input", (e) => {
      const tr = e.target.closest("tr[data-i]");
      if (tr) { const x = st[st.tab][+tr.dataset.i]; x[e.target.name] = e.target.name === "t" ? e.target.value.slice(0, 60) : Math.max(0, num(e.target.value, 0)); }
      else if (e.target.name === "arrival") st.arrival = Math.max(0, num(e.target.value, 0));
      else if (e.target.name === "wip") st.wip = Math.max(0, num(e.target.value, 0));
      calc();
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.tab) { st.tab = b.dataset.tab; if (st.tab === "to" && !st.to.length) st.to = st.as.map((x) => Object.assign({}, x)); rows(); }
      else if (b.hasAttribute("data-addrow")) { st[st.tab].push({ t: "Жаңа қадам", min: 1, n: 1 }); rows(); }
      else if (b.hasAttribute("data-del")) { st[st.tab].splice(+b.dataset.del, 1); rows(); }
    });
    fields(); rows();
  };

  // ================================================================ 4. Автоматтандыру матрицасы
  const CRIT = [["vol", "Көлем"], ["rule", "Ереженің айқындығы"], ["data", "Дерек құрылымы"], ["stab", "Тұрақтылық"], ["risk", "Қатенің құны"]];
  function decide(x) {
    if (x.rule <= 2 || x.stab <= 2) return ["std", "Автоматтандырма: алдымен процесті стандартта"];
    if (x.data <= 2) return ["assist", "Көмекші: ЖИ не ереже ұсынады, адам шешеді"];
    if (x.vol <= 2) return ["low", "Тиімсіз: көлемі аз, құны ақталмайды"];
    if (x.risk >= 4) return ["human", "Адамның растауымен автоматтандыру"];
    return ["full", "Толық автоматтандыру, ерекше жағдай адамға"];
  }
  T.matrix = (root, h) => {
    let st = h.get("matrix", null);
    if (!st || !Array.isArray(st.rows)) st = { rows: [{ t: "Жұмыс уақытын сұраған хатқа жауап", vol: 5, rule: 5, data: 4, stab: 5, risk: 1 }, { t: "60 000 ₸-ден асатын ақшаны қайтару", vol: 3, rule: 4, data: 4, stab: 4, risk: 5 }] };
    root.innerHTML = `<p class="mk-ti">Баға: 1 - өте төмен, 5 - өте жоғары. «Қатенің құны» жоғары болса, бағдарламаның қатесі қымбатқа түседі.</p>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Автоматтандыру матрицасы"><table class="mk-tab au-mx"><thead><tr><th scope="col">Тапсырма</th>${CRIT.map(([, t]) => `<th scope="col">${t}</th>`).join("")}<th scope="col">Ұсыныс</th><th scope="col"><span class="sr-only">Өшіру</span></th></tr></thead><tbody data-rows></tbody></table></div>
      <form class="mk-row" data-add><label class="mk-f"><span>Жаңа тапсырма</span><input name="t" autocomplete="off" placeholder="Тапсырысты үш жүйеден іздеу"></label><button class="btn secondary" type="submit">Қосу</button></form>
      <p class="mk-note" data-n aria-live="polite"></p>`;
    const sel = (i, k, v) => `<select aria-label="${i + 1}-тапсырма: ${CRIT.find((c) => c[0] === k)[1]}" data-k="${k}">${[1, 2, 3, 4, 5].map((n) => `<option${n === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
    const draw = () => {
      root.querySelector("[data-rows]").innerHTML = st.rows.map((x, i) => {
        const [k, t] = decide(x);
        return `<tr data-i="${i}"><th scope="row">${h.esc(x.t)}</th>${CRIT.map(([c]) => `<td>${sel(i, c, x[c])}</td>`).join("")}<td class="au-dc au-${k}">${t}</td><td><button type="button" class="mk-link" data-del="${i}" aria-label="${i + 1}-тапсырманы өшіру">✕</button></td></tr>`;
      }).join("");
      root.querySelector("[data-n]").textContent = st.rows.length < 3 ? `Бағаланған тапсырма: ${st.rows.length}. Пакетке кемінде 3 керек.` : `Бағаланған тапсырма: ${st.rows.length}.`;
      h.put("matrix", st);
    };
    root.addEventListener("change", (e) => {
      const tr = e.target.closest("tr[data-i]"); if (!tr || !e.target.dataset.k) return;
      st.rows[+tr.dataset.i][e.target.dataset.k] = +e.target.value; draw();
    });
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (b) { st.rows.splice(+b.dataset.del, 1); draw(); } });
    root.querySelector("[data-add]").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target.querySelector("[name=t]"); if (!f.value.trim()) { f.focus(); return; }
      st.rows.push({ t: f.value.trim().slice(0, 70), vol: 3, rule: 3, data: 3, stab: 3, risk: 3 }); f.value = ""; draw();
    });
    draw();
  };

  // ================================================================ 5. ROI
  const ROI0 = { req: 6600, share: 60, save: 5, hour: 2500, build: 3000000, run: 120000 };
  function roiCalc(v, share, runK) {
    const hours = v.req * (share / 100) * v.save / 60, saved = hours * v.hour, net = saved - v.run * runK;
    return { hours, saved, net, payback: net > 0 ? v.build / net : Infinity, y1: net * 12 - v.build };
  }
  T.roi = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>
      ${h.field("req", "Айына өтінім саны", "6600", "number")}${h.field("share", "Автоматты өңделетін үлес, %", "60", "number")}
      ${h.field("save", "Бір өтінімде үнемделетін минут", "5", "number")}${h.field("hour", "Бір сағат жұмыстың толық құны, ₸", "2500", "number")}
      ${h.field("build", "Құрастыру құны (бір рет), ₸", "3000000", "number")}${h.field("run", "Пайдалану құны, айына ₸", "120000", "number")}
      </div><div class="mk-out" aria-live="polite" data-out></div></div>`;
    h.fillForm(root, h.get("roi", null) || ROI0);
    const pb = (x) => (isFinite(x) ? `${r1(x)} ай` : "өтелмейді");
    const draw = (save) => {
      const f = h.readForm(root), v = {};
      Object.keys(ROI0).forEach((k) => { v[k] = Math.max(0, num(f[k], 0)); });
      v.share = Math.min(100, v.share);
      const m = roiCalc(v, v.share, 1), bad = roiCalc(v, v.share / 2, 1);
      const sens = [30, 60, 90].map((s) => `<tr><th scope="row">${s}%</th><td>${pb(roiCalc(v, s, 1).payback)}</td><td>${pb(roiCalc(v, s, 2).payback)}</td></tr>`).join("");
      root.querySelector("[data-out]").innerHTML = `<p class="mk-big">Өтелу мерзімі: <b>${pb(m.payback)}</b></p>
        <ul class="mk-tips"><li>Үнемделген уақыт: <b>${h.fmt(m.hours)}</b> сағат/ай</li><li>Айлық үнем: <b>${h.fmt(m.saved)} ₸</b></li><li>Таза айлық нәтиже (пайдалану құнынан кейін): <b>${h.fmt(m.net)} ₸</b></li>
        <li>12 айдың таза нәтижесі (құрастыру құнын қоса): <b class="${m.y1 >= 0 ? "is-ok" : "is-no"}">${h.fmt(m.y1)} ₸</b></li>
        <li>Нашар сценарий (үлес ${r1(v.share / 2)}%): өтелу мерзімі <b>${pb(bad.payback)}</b></li></ul>
        <h3>Сезімталдық</h3><div class="mk-tw" tabindex="0" role="region" aria-label="Өтелу мерзімінің сезімталдығы"><table class="mk-tab"><thead><tr><th scope="col">Автоматты үлес</th><th scope="col">Пайдалану құны қазіргідей</th><th scope="col">Пайдалану құны 2 есе</th></tr></thead><tbody>${sens}</tbody></table></div>
        ${m.net <= 0 ? '<p class="is-no">Айлық үнем пайдалану құнын жаппайды: бұл жоба ешқашан өтелмейді.</p>' : ""}`;
      if (save) h.put("roi", Object.assign(v, { payback: isFinite(m.payback) ? +m.payback.toFixed(2) : null, bad: isFinite(bad.payback) ? +bad.payback.toFixed(2) : null, y1: Math.round(m.y1) }));
    };
    root.addEventListener("input", () => draw(true));
    draw(!!h.get("roi", null));   // мысал сандар өздігінен сақталмайды: оқушы өз санын енгізгенде ғана пакетке түседі
  };

  // ================================================================ 6. Workflow Factory
  const ACT = { refund: "Ақша қайтарылды", delivery: "Жеткізу тапсырмасы ашылды", question: "Үлгімен жауап жіберілді" };
  T.workflow = (root, h) => {
    const REQ = h.DATA.requests || [], CATS = h.DATA.cats || [];
    const names = Object.fromEntries(CATS.map(([k, t]) => [k, t]).concat([["other", "Анықталмады"]]));
    let st = h.get("flowcfg", null);
    if (!st) st = { kw: Object.fromEntries(CATS.map(([k, , w]) => [k, w])), limit: 50000, dedupe: true };
    root.innerHTML = `<div class="au-wf"><div class="au-wf-c">
        <p class="au-node au-trig">Триггер: жаңа өтінім (хат не форма)</p>
        <fieldset class="au-node"><legend>Жіктеу ережелері: кілт сөздер, үтірмен</legend>
          ${CATS.map(([k, t]) => `<label class="mk-f"><span>${h.esc(t)}</span><input name="kw-${k}" autocomplete="off"></label>`).join("")}
          <p class="mk-ti">Ереже ретімен тексеріледі: бірінші сәйкес келген санат таңдалады. Ешқайсысы сәйкес келмесе - адамның кезегі.</p></fieldset>
        <div class="au-node"><label class="mk-f mk-f-s"><span>Адамның растауы: қайтару сомасы осыдан көп болса, ₸</span><input name="limit" inputmode="numeric"></label>
          <label class="mk-chk"><input type="checkbox" name="dedupe"> <span>Қайталанған өтінімді тексеру (идемпотенттік: бір тапсырыс бір рет)</span></label></div>
        <p><button type="button" class="btn gold" data-run>Іске қосу: 12 өтінім</button></p></div>
      <div class="mk-out" aria-live="polite" data-out><p class="mk-note">Ережелерді баптап, «Іске қосу» батырмасын бас.</p></div></div>`;
    const form = () => {
      CATS.forEach(([k]) => { root.querySelector(`[name="kw-${k}"]`).value = st.kw[k] || ""; });
      root.querySelector("[name=limit]").value = st.limit; root.querySelector("[name=dedupe]").checked = !!st.dedupe;
    };
    const read = () => {
      CATS.forEach(([k]) => { st.kw[k] = root.querySelector(`[name="kw-${k}"]`).value; });
      st.limit = Math.max(0, num(root.querySelector("[name=limit]").value, 0)); st.dedupe = root.querySelector("[name=dedupe]").checked;
      h.put("flowcfg", st);
    };
    const run = () => {
      read();
      const done = new Set(), refunded = {}, log = [];
      let auto = 0, human = 0, err = 0, skip = 0;
      REQ.forEach(([id, text, order, amount, expect], i) => {
        const low = text.toLowerCase();
        const cat = (CATS.find(([k]) => (st.kw[k] || "").split(",").map((w) => w.trim().toLowerCase()).filter(Boolean).some((w) => low.includes(w))) || ["other"])[0];
        let path, res, cls = "";
        if (cat === "other") { path = "Адамның кезегі"; res = "Санат анықталмады: маман қарайды"; human++; cls = "is-human"; }
        else if (cat === "refund" && st.dedupe && order && done.has(order)) { path = "Тоқтатылды"; res = `№${order} бұрын өңделген: әрекет қайталанбайды`; skip++; cls = "is-skip"; }
        else if (cat === "refund" && amount > st.limit) { path = "Менеджердің растауы"; res = `${h.fmt(amount)} ₸ шектен көп: растауға жіберілді`; human++; cls = "is-human"; if (order) done.add(order); }
        else {
          path = "Автоматты"; res = ACT[cat] + (cat === "refund" ? `: ${h.fmt(amount)} ₸` : ""); auto++;
          if (cat !== expect) { err++; cls = "is-err"; res += ` · ҚАТЕ: санат «${names[expect]}» болуы керек`; }
          if (cat === "refund" && order) {
            refunded[order] = (refunded[order] || 0) + 1; done.add(order);
            if (refunded[order] > 1) { err++; cls = "is-err"; res += " · ҚАТЕ: ақша екі рет қайтарылды"; }
          }
        }
        log.push(`<tr class="${cls}"><td>${i + 1}</td><td>${h.esc(text)}</td><td>${h.esc(names[cat])}</td><td>${path}</td><td>${h.esc(res)}</td></tr>`);
      });
      const n = REQ.length, pct = (x) => Math.round(100 * x / n);
      root.querySelector("[data-out]").innerHTML = `<ul class="mk-kpis"><li><b>${pct(auto)}%</b> автоматты</li><li><b>${pct(human)}%</b> адамға</li><li><b>${skip}</b> қайталанған</li><li class="${err ? "is-no" : "is-ok"}"><b>${err}</b> қате әрекет</li></ul>
        ${err ? '<p class="is-no">Қате әрекет бар: журналдағы қызыл жолдарды оқып, ережені түзет.</p>' : '<p class="is-ok">Қате әрекет жоқ. Енді автоматты үлесті қатесіз өсіріп көр, бірақ кілт сөзді тек осы 12 өтінімге бейімдеме.</p>'}
        <div class="mk-tw" tabindex="0" role="region" aria-label="Жұмыс процесінің журналы"><table class="mk-tab au-log"><thead><tr><th scope="col">№</th><th scope="col">Өтінім</th><th scope="col">Санат</th><th scope="col">Жол</th><th scope="col">Нәтиже</th></tr></thead><tbody>${log.join("")}</tbody></table></div>`;
      h.put("flow", { runs: (h.get("flow", {}).runs || 0) + 1, auto, human, skip, errors: err, limit: st.limit, dedupe: st.dedupe, at: h.today() });
    };
    root.querySelector("[data-run]").addEventListener("click", run);
    form();
  };

  // ================================================================ 7. Талаптар тексерушісі
  const NEG = /жоқ|қате|бермесе|бермеді|болмаса|өтсе|өтті|теріс|қайталан|тоқта|істемесе|жауапсыз/i;
  function storyCheck(x) {
    const cr = lines(x.crit), fmt = cr.filter((c) => /берілгені/i.test(c) && /егер/i.test(c) && /онда/i.test(c));
    const vague = [x.want, x.why].concat(cr).filter((t) => VAGUE.test(t || ""));
    return [
      ["Үлгі: рөл, әрекет және себебі", !!(x.role && x.want.trim() && x.why.trim()), "«Мен ... ретінде ... қалаймын, себебі ...» - үш бөлігі де керек."],
      [`Критерий саны: ${cr.length} (керегі кемінде 2)`, cr.length >= 2, "Бәрі дұрыс жүретін жағдай мен қате жағдайы үшін кемінде екі критерий жаз."],
      ["Критерийлер «Берілгені ... Егер ... онда ...» үлгісінде", cr.length > 0 && fmt.length === cr.length, "Әр жол «Берілгені:», «Егер» және «онда» сөздерін қамтысын."],
      ["Кемінде бір теріс критерий (қате не ерекше жағдай)", cr.some((c) => NEG.test(c)), "Жүйе жауап бермесе, нөмір жоқ болса не мерзім өтсе не болады?"],
      ["Кемінде бір критерий өлшенеді (уақыт, сома, сан)", cr.some((c) => MEASURE.test(c)), "Мысалы «1 минут ішінде», «50 000 ₸-ден көп»."],
      ["Бұлыңғыр сөз жоқ", !vague.length, vague.length ? `«${vague[0].slice(0, 50)}»: «тез», «ыңғайлы», «риза» өлшенбейді.` : ""],
    ];
  }
  T.reqs = (root, h) => {
    const roles = h.DATA.roles || [];
    let st = h.get("reqs", null);
    if (!st || !Array.isArray(st.stories)) st = { stories: [] };
    root.innerHTML = `<form data-f><div class="mk-row"><label class="mk-f mk-f-s"><span>Мен ... ретінде</span><select name="role">${roles.map((r) => `<option>${h.esc(r)}</option>`).join("")}</select></label>
        ${h.field("want", "... қалаймын", "өтінімнің тапсырысы автоматты табылғанын")}</div>
      ${h.field("why", "себебі ...", "үш жүйеде іздеуге 8 минут кетеді")}
      <label class="mk-f"><span>Жұмысты қабылдау шарттары (критерийлер): әр жолға біреу</span><textarea name="crit" rows="4" placeholder="Берілгені: хатта тапсырыс нөмірі бар. Егер нөмір жүйеде болса, онда сомасы мен күйі 1 минут ішінде қосылады.&#10;Берілгені: нөмір жүйеде жоқ. Егер іздеу нәтижесіз болса, онда өтінім маманның кезегіне түседі."></textarea></label>
      <ul class="mk-tips" data-c aria-live="polite"></ul>
      <p><button class="btn secondary" type="submit">Әңгімені сақтау</button></p></form>
      <h3>Сақталған әңгімелер</h3><ol class="au-stories" data-l></ol><p class="mk-note" data-n aria-live="polite"></p>`;
    const f = root.querySelector("[data-f]");
    const live = () => { root.querySelector("[data-c]").innerHTML = checks(h, storyCheck(h.readForm(f))); };
    const list = () => {
      root.querySelector("[data-l]").innerHTML = st.stories.map((x, i) => `<li class="${x.ok ? "is-ok" : "is-no"}"><p><b>${x.ok ? "✓" : "✗"}</b> Мен ${h.esc(x.role)} ретінде ${h.esc(x.want)} қалаймын, себебі ${h.esc(x.why)}.</p>`
        + `<ul>${lines(x.crit).map((c) => `<li>${h.esc(c)}</li>`).join("")}</ul><button type="button" class="mk-link" data-del="${i}">Өшіру</button></li>`).join("") || "<li>Әзірге жоқ.</li>";
      const ok = st.stories.filter((x) => x.ok).length;
      root.querySelector("[data-n]").textContent = `Тексеруден өткен әңгіме: ${ok} / ${st.stories.length}. Пакетке кемінде 3 керек.`;
      h.put("reqs", st);
    };
    f.addEventListener("input", live);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(f), ok = storyCheck(v).every((c) => c[1]);
      if (!v.want.trim()) { f.querySelector("[name=want]").focus(); return; }
      st.stories.push({ role: v.role, want: v.want.trim().slice(0, 160), why: v.why.trim().slice(0, 160), crit: v.crit.slice(0, 1200), ok });
      f.reset(); live(); list();
    });
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (b) { st.stories.splice(+b.dataset.del, 1); list(); } });
    live(); list();
  };

  // ================================================================ 8. Ұсыныс жинағы
  T.proposal = (root, h) => {
    const s = (k, d) => h.get(k, d);
    const sip = s("sipoc", {}), asis = s("asis", {}), bn = s("bn", {}), mx = s("matrix", {}), roi = s("roi", {}), fl = s("flow", {}), rq = s("reqs", {});
    const a = (asis.stats || {}), stories = (rq.stories || []);
    const parts = [
      ["SIPOC (1-сабақ)", !!sip.ok, sip.ok ? `Триггер: ${sip.trigger}. Шығыс: ${sip.o}. ${sip.steps} қадам.` : "", "a01"],
      ["As-is картасы (6-сабақ)", (a.steps || 0) >= 6 && a.decisions >= 1 && a.waits >= 1, a.steps ? `${a.steps} қадам, ${a.handoffs} қолдан-қолға беру, ${a.waits} күту, ${a.decisions} шешім.` : "", "a06"],
      ["Тар жер және to-be (7-сабақ)", (bn.capTo || 0) > (bn.capAs || 0), bn.capAs ? `Қабілеті ${r1(bn.capAs)} → ${r1(bn.capTo || 0)} өтінім/сағ.` : "", "a07"],
      ["Автоматтандыру матрицасы (4-сабақ)", (mx.rows || []).length >= 3, (mx.rows || []).map((x) => `${x.t}: ${decide(x)[1]}`).join("; "), "a04"],
      ["ROI (5-сабақ)", roi.payback != null && roi.payback > 0, roi.payback ? `Өтелу мерзімі ${r1(roi.payback)} ай, нашар сценарийде ${roi.bad ? r1(roi.bad) + " ай" : "өтелмейді"}, 12 айдың таза нәтижесі ${h.fmt(roi.y1)} ₸.` : "", "a05"],
      ["Жұмыс процесі (8-сабақ)", fl.runs > 0 && fl.errors === 0, fl.runs ? `Автоматты ${fl.auto}, адамға ${fl.human}, қате ${fl.errors}; растау шегі ${h.fmt(fl.limit)} ₸, идемпотенттік ${fl.dedupe ? "қосулы" : "өшірулі"}.` : "", "a08"],
      ["Талаптар (9-сабақ)", stories.filter((x) => x.ok).length >= 3, stories.length ? `${stories.filter((x) => x.ok).length} / ${stories.length} әңгіме тексеруден өтті.` : "", "a09"],
    ];
    const own = s("proposal", {});
    root.innerHTML = `<div class="au-prop" data-doc>
      <h3>Автоматтандыру ұсынысы: «Сапар Логистика», клиент өтінімдері</h3>
      <label class="mk-f"><span>Мәселе: бір сөйлем және бір сан</span><textarea name="problem" rows="2" placeholder="Кешке түскен өтінім 12 сағат күтеді, себебі ..."></textarea></label>
      <ol class="au-parts">${parts.map(([t, ok, txt, lid]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b><p>${h.esc(txt) || "Әзірге бос."}</p>${ok ? "" : `<a href="${lid}.html#tool">Сабаққа оралу</a>`}</li>`).join("")}</ol>
      <label class="mk-f"><span>Нені автоматтандырмаймыз және неге</span><textarea name="not" rows="2" placeholder="Ашулы клиентпен сөйлесу адамда қалады, себебі ..."></textarea></label>
      <label class="mk-f"><span>Үш тәуекел және қарсы шара</span><textarea name="risks" rows="3" placeholder="1) Өтінімнің аз бөлігі ғана автоматты шешіледі - нашар сценарий бөлек есептелді ..."></textarea></label>
      <p class="mk-big" data-n aria-live="polite"></p></div>
      <p class="mk-cta"><button type="button" class="btn secondary" data-print>Басып шығару</button> <button type="button" class="btn secondary" data-json>JSON-ға жүктеу</button></p>
      <p class="mk-note">Бұл тексеріс тек ұсыныстың толықтығын көрсетеді. Сапасын (сандардың көзі, картаның шындығы, түсіндіру) Меңгеру бағасының рубрикасы (Mastery Score) бойынша өзің не мұғалімің бағалайды.</p>`;
    h.fillForm(root, own);
    const draw = () => {
      const v = h.readForm(root), n = parts.filter((p) => p[1]).length + (v.problem.trim() && MEASURE.test(v.problem) ? 1 : 0) + (lines(v.risks).length >= 3 ? 1 : 0) + (v.not.trim() ? 1 : 0);
      root.querySelector("[data-n]").textContent = `Толықтығы: ${n} / ${parts.length + 3}` + (n === parts.length + 3 ? ": ұсынысты қорғауға болады ✓" : "");
      h.put("proposal", v);
      return v;
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-doc]")));
    root.querySelector("[data-json]").addEventListener("click", () => {
      const v = draw();
      download("ao17-automation-proposal.json", { format: "ao17-automation-proposal", version: 1, date: h.today(), problem: v.problem, notAutomate: v.not, risks: lines(v.risks),
        parts: parts.map(([t, ok, txt]) => ({ part: t, ready: ok, summary: txt })), sipoc: sip, asis, bottleneck: bn, matrix: mx, roi, workflow: fl, requirements: rq });
    });
    draw();
  };

  // ================================================================ пакет ережелері (академия беті)
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    sipoc: (s) => !!(s.sipoc && s.sipoc.ok),
    asis: (s) => { const a = (s.asis || {}).stats || {}; return a.steps >= 6 && a.decisions >= 1 && a.waits >= 1; },
    tobe: (s) => { const b = s.bn || {}; return (b.capTo || 0) > (b.capAs || 0); },
    matrix: (s) => ((s.matrix || {}).rows || []).length >= 3,
    roi: (s) => !!(s.roi && s.roi.payback > 0),
    flow: (s) => !!(s.flow && s.flow.runs > 0 && s.flow.errors === 0),
    reqs: (s) => ((s.reqs || {}).stories || []).filter((x) => x.ok).length >= 3,
  });
})();
