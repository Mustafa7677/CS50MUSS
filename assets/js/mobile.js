/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Mobile App Engineering академиясының 1-модуліндегі 9 құрал (tools/academy/mobile.py). Қозғалтқыш - assets/js/career.js:
   ол осы файлдан кейін жүктеліп, window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен
   «Әдет» қосымшасының техникалық паспортын белгілейді. Dart коды браузерде орындалмайды: нәтижелер мен қате хабарлары Dart 3 ережесі
   бойынша алдын ала тексерілген, Virtual Phone - Flutter-дің шағын ішкі жиынының үлгісі (пайдаланушы мәтіні тек textContent арқылы шығады).
   Дерек тек осы құрылғыда (localStorage «ao17:mobile»): device, nulls, pipeline, model, api, loop, phone, net, streak, passport. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  // Сан не d: үтір де, нүкте де, «−» белгісі де, «16 dp» да жарайды, ал «12abc» мен «1e3» сан емес
  const num = (v, d) => { const t = String(v == null ? "" : v).trim().replace(/[−–]/g, "-").replace(",", ".").replace(/\s|[ds]p$/gi, ""); return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? +t : d; };
  const NF = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
  const r1 = (x) => NF.format(Math.abs(x) < 0.05 ? 0 : x).replace("-", "−");   // оқырманға шығатын сан: үтір, мыңдық бос орын, «−»
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});   // сақталған дерек бүлінген болса да, құрал ашылады
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const lessonId = () => ((document.querySelector("[data-mk-lesson]") || {}).dataset || {}).mkLesson || "";
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function download(name, obj) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function mulberry32(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // ================================================================ 1. Device Laboratory
  const LABEL_EM = 0.55;   // әріптің орташа ені, em (шамамен)
  function deviceCalc(v, W) {
    const { n, s, p, h: hh, font, scale } = v, expanded = v.mode === "expanded";
    const free = W - 2 * p - (n - 1) * s, bw = expanded ? Math.max(0, free / n) : v.w;
    const total = 2 * p + n * bw + (n - 1) * s, d = total - W, over = d > 1e-6 ? d : 0;
    const text = String(v.label || "").trim(), labelW = [...text].length * LABEL_EM * font * scale;
    const wide = labelW <= bw - 16, high = font * scale * 1.2 <= hh - 4;
    return { n, s, p, hh, font, scale, bw, total, over, labelW, text, wide, high, touch: bw >= 48 && hh >= 48, fits: !!text && wide && high };
  }
  // Өрістердің шегі: [аты, әдепкісі, ең азы, ең көбі, бүтін бе]. Шектен шыққан мән үнсіз өзгермейді, құрал оны айтады
  const DEV_LIM = { n: ["Батырма саны", 4, 1, 6, 1], w: ["Ені", 96, 8, 1000], s: ["Аралығы", 12, 0, 200], p: ["Шеттен", 16, 0, 200], h: ["Биіктігі", 40, 16, 200], font: ["Әріп өлшемі", 14, 8, 60] };
  function deviceRead(f) {
    const v = { mode: f.mode, label: f.label, orient: f.orient, scale: num(f.scale, 1) }, notes = [], bad = [];
    for (const k in DEV_LIM) {
      const [t, d, lo, hi, int] = DEV_LIM[k], x = num(f[k], NaN), y = isNaN(x) ? d : Math.min(hi, Math.max(lo, int ? Math.round(x) : x));
      v[k] = y;
      if (k === "w" && f.mode === "expanded") continue;
      if (isNaN(x) || y !== x) bad.push(k);
      if (isNaN(x)) notes.push(`«${t}» өрісіне тек сан жаз: әзірге есепке ${r1(d)} алынды.`);
      else if (y !== x) notes.push(`«${t}»: ${r1(lo)} мен ${r1(hi)} аралығындағы ${int ? "бүтін " : ""}сан керек, есепке ${r1(y)} алынды.`);
    }
    return { v, notes, bad };
  }
  T.device = (root, h) => {
    const devs = h.DATA.devices || [];
    root.innerHTML = `<div class="mk-row">
        ${h.field("n", "Батырма саны", "4", "number")}
        <label class="mk-f mk-f-s"><span>Енінің түрі</span><select name="mode"><option value="fixed">Тұрақты</option><option value="expanded">Expanded</option></select></label>
        ${h.field("w", "Ені, dp (тұрақты)", "96", "number")}
        ${h.field("s", "Аралығы, dp", "12", "number")}
        ${h.field("p", "Шеттен, dp", "16", "number")}
        ${h.field("h", "Биіктігі, dp", "40", "number")}</div>
      <div class="mk-row">
        ${h.field("label", "Жазу", "Аяқталды")}
        ${h.field("font", "Әріп өлшемі, sp", "14", "number")}
        <label class="mk-f mk-f-s"><span>Мәтін масштабы</span><select name="scale"><option value="1">1,0</option><option value="1.3">1,3</option><option value="2">2,0</option></select></label>
        <label class="mk-f mk-f-s"><span>Бағыты</span><select name="orient"><option value="port">Тік</option><option value="land">Жатық</option></select></label></div>
      <p class="mk-note" data-w aria-live="polite" hidden></p>
      <div class="mb-devs" data-v></div>
      <p class="mk-big" data-n aria-live="polite"></p>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Құрылғылар бойынша нәтиже"><table class="mk-tab"><thead><tr><th scope="col">Құрылғы</th><th scope="col">Ені, dp</th><th scope="col">Сыйды ма</th><th scope="col">Басу аумағы</th><th scope="col">Жазу</th><th scope="col">Батырма ені</th><th scope="col">Физикалық ені, px</th></tr></thead><tbody data-t></tbody></table></div>`;
    root.querySelectorAll(".mk-row .mk-f").forEach((f) => { f.style.flex = "1 1 120px"; });   // компьютерде алты сан өрісі бір қатарда, телефонда екеуден
    h.fillForm(root, Object.assign({ n: 4, mode: "fixed", w: 96, s: 12, p: 16, h: 40, label: "Аяқталды", font: 14, scale: "1", orient: "port" }, obj(obj(h.get("device", {})).form)));
    root.querySelectorAll("select").forEach((f) => { if (f.selectedIndex < 0) f.selectedIndex = 0; });
    const tried = h.tries(root, "device", [
      ["Батырманың тұрақты енін 96 dp қалдырып, кемінде екі батырмасы бар қатарды төрт құрылғыға да сыйғыз.", (x) => x.v.mode === "fixed" && x.v.w === 96 && x.v.n >= 2 && x.port.every((c) => !c.over),
        "Төрт батырма аралықсыз-ақ 4 × 96 = 384 dp алады: тұрақты ен экранға қарай кішіреймейді."],
      ["Масштабы 2,0, әрпі 14 sp «Аяқталды» жазуын қысқартпай, төрт құрылғыға да сыйғыз.", (x) => x.v.scale >= 2 && x.v.font >= 14 && x.port.every((c) => !c.over && c.fits && c.text === "Аяқталды"),
        "Масштаб екі еселенсе, жазуға керек орын да екі еселенеді. Сөзді қысқартпасаң, батырма саны азаяды."],
      ["Expanded режимінде қатар сыйып тұрсын, бірақ шағын телефонда батырманың ені 48 dp-дан тар болсын.", (x) => x.v.mode === "expanded" && !x.port[0].over && x.port[0].bw > 0 && x.port[0].bw < 48,
        "Expanded сары-қара жолақты жояды, бірақ экранды кеңейтпейді: батырма көбейсе, әрқайсысына саусақ сыймайтын жер қалады."],
    ]);
    const why = (r) => {   // тік бағыттағы бірінші кедергі: бір сөйлеммен
      const c = r.port, at = `${h.esc(r.name)}, ${r.w} dp: `;
      if (c.over) return `${at}қатарға ${r1(c.total)} dp керек, <b>${r1(c.over)} dp</b> экранға сыймай тұр.`;
      if (!c.touch) return `${at}қатар сыйды, бірақ басу аумағы <b>${r1(c.bw)} × ${r1(c.hh)} dp</b>. Саусаққа кемінде 48 × 48 dp керек.`;
      if (!c.text) return "Батырманың жазуы бос: адам оны не үшін басарын білмейді.";
      if (!c.wide) return `${at}жазуға ≈${r1(c.labelW)} dp керек, батырманың ішіндегі орын <b>${r1(Math.max(0, c.bw - 16))} dp</b>.`;
      return `${at}жазу ені бойынша сыйды, бірақ биіктігі бойынша сыймады: батырманы биіктет.`;
    };
    const draw = () => {
      const form = h.readForm(root), { v, notes, bad: wrong } = deviceRead(form), warn = root.querySelector("[data-w]");
      for (const k in DEV_LIM) { const f = root.querySelector(`[name=${k}]`); if (wrong.includes(k)) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid"); }   // қате сан тұрғанда сынақ та саналмайды
      root.querySelector("[name=w]").disabled = v.mode === "expanded";
      warn.hidden = !notes.length; warn.textContent = notes.join(" ");
      const rows = devs.map(([id, name, w, ht, dpr]) => {
        const W = v.orient === "land" ? ht : w, c = deviceCalc(v, W), port = deviceCalc(v, w);
        return { id, name, w, W, dpr, c, port, okPort: port.over === 0 && port.touch && port.fits, ok: c.over === 0 && c.touch && c.fits };
      });
      root.querySelector("[data-t]").innerHTML = rows.map((r) => `<tr><th scope="row">${h.esc(r.name)}</th><td>${r1(r.W)}</td>`
        + `<td class="${r.c.over ? "is-no" : "is-ok"}">${r.c.over ? "✗\u00a0" + r1(r.c.over) + "\u00a0dp шықты" : "✓"}</td><td class="${r.c.touch ? "is-ok" : "is-no"}">${r.c.touch ? "✓" : "✗ <\u00a048\u00a0dp"}</td>`
        + `<td class="${r.c.fits ? "is-ok" : "is-no"}">${r.c.fits ? "✓" : !r.c.text ? "✗ бос" : r.c.wide ? "✗ биіктігі аз" : "✗ ≈" + r1(r.c.labelW) + " dp"}</td><td>${r1(r.c.bw)} dp</td><td>${h.fmt(r.W * r.dpr)}</td></tr>`).join("");
      const box = root.querySelector("[data-v]");
      box.textContent = "";
      rows.forEach((r) => {
        const fig = el("figure", "mb-dev" + (r.ok ? "" : " is-bad"));
        const scr = el("div", "mb-dev-scr"), k = Math.min(1, 220 / r.W), H = Math.max(r.c.hh, 40) + 24;
        scr.style.setProperty("--k", String(k));
        scr.style.width = r.W + "px"; scr.style.height = H + "px";
        for (let i = 0; i < r.c.n; i++) {
          const b = el("span", "mb-dev-b" + (r.c.fits ? "" : " is-cut"), r.c.text);
          b.style.left = (r.c.p + i * (r.c.bw + r.c.s)) + "px";
          b.style.width = Math.max(0, r.c.bw) + "px";
          b.style.height = r.c.hh + "px";
          b.style.fontSize = (r.c.font * r.c.scale) + "px";
          scr.appendChild(b);
        }
        if (r.c.over) { const o = el("span", "mb-ovf mb-ovf-r"); o.title = `overflowed by ${Math.round(r.c.over * 10) / 10} pixels`; scr.appendChild(o); }
        const wrap = el("div", "mb-dev-w"); wrap.style.height = (H * k + 16) + "px"; wrap.appendChild(scr);
        fig.appendChild(wrap);
        fig.appendChild(el("figcaption", null, `${r.ok ? "✓" : "✗"} ${r.name} · ${r.W} dp`));
        box.appendChild(fig);
      });
      const all = rows.every((r) => r.okPort), sc = v.scale, bad = rows.find((r) => r.port.over) || rows.find((r) => !r.port.touch) || rows.find((r) => !r.okPort);
      root.querySelector("[data-n]").innerHTML = all && sc >= 1.3 ? "<b>✓</b> Төрт құрылғыда (тік) және мәтін масштабы " + r1(sc) + " болғанда да бәрі сыяды." : (all ? "Тік бағытта бәрі сыяды. Енді мәтін масштабын кемінде 1,3-ке қойып тексер." : bad ? (v.orient === "land" ? "Тік бағытта әлі дайын емес. " : "") + why(bad) : "");
      h.put("device", { form, pack: all && sc >= 1.3, n: v.n, mode: v.mode, scale: sc, height: v.h, worst: Math.max(0, ...rows.map((r) => r.c.over)) });
      tried({ v, port: rows.map((r) => r.port) });
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 2. Компилятор сияқты ойла
  T.nulls = (root, h) => {
    const items = h.DATA.items || [], opts = h.DATA.opts || [];
    const st = { ans: {} }, old = obj(obj(h.get("nulls", null)).ans);
    items.forEach((_, i) => { if (own(opts, String(old[i]))) st.ans[i] = +old[i]; });
    root.innerHTML = `<ol class="mb-nulls">${items.map((it, i) => `<li class="mb-null" data-i="${i}"><pre class="pro-code"><code>${h.esc(it.code)}</code></pre>
        <fieldset><legend class="sr-only">${i + 1}-код: нәтижесі қандай?</legend>${opts.map((o, j) => `<label class="mk-chk"><input type="radio" name="nl${i}" value="${j}"> <span>${h.esc(o)}</span></label>`).join("")}</fieldset>
        <div class="mb-null-r" data-r aria-live="polite"></div></li>`).join("")}</ol>
      <p class="mk-big" data-n aria-live="polite"></p><p class="mk-note" data-k aria-live="polite"></p><p class="mk-cta"><button type="button" class="btn secondary" data-reset>Қайта бастау</button></p>`;
    const usesNull = (it) => /null|\?/i.test(it.code), hit = (x, a, f) => items.filter((it, i) => it.a === a && f(it) && x.ans[i] === a).length;
    const tried = h.tries(root, "nulls", [
      ["Null мүлде қатыспайтын екі кодтың компиляциядан неге өтпейтінін көр: екеуін де дәл тап.", (x) => hit(x, 1, (it) => !usesNull(it)) >= 2,
        "Компилятор null-дан бөлек типті де, бір рет қана берілетін мәнді де іске қоспай тұрып тексереді."],
      ["Null болуы мүмкін айнымалысы бар, бірақ құламай жұмыс істейтін үш кодты тап.", (x) => hit(x, 0, usesNull) >= 3,
        "?., ?? және if тексерісі бір іс атқарады: null келген жағдайға да алдын ала жол дайындайды."],
      ["Іске қосқанда ғана құлайтын кодтарды жина: үшеуі де табылсын, басқа кодқа бұл белгіні қойма.", (x) => hit(x, 2, () => true) >= 3 && !items.some((it, i) => x.ans[i] === 2 && it.a !== 2),
        "Компилятор тек типті көреді: ! мен late белгісіне сенеді, ал const тізімде де add әдісі бар деп біледі. Мұндай қатені тек тест не пайдаланушы табады."],
    ]);
    const draw = () => {
      let score = 0, n = 0; const miss = opts.map(() => 0);
      items.forEach((it, i) => {
        const li = root.querySelector(`[data-i="${i}"]`), a = st.ans[i], r = li.querySelector("[data-r]");
        li.querySelectorAll("input").forEach((x) => { x.checked = a != null && +x.value === a; });
        li.classList.remove("is-ok", "is-no");
        if (a == null) { r.textContent = ""; return; }
        n++; const ok = a === it.a; if (ok) score++; else miss[it.a]++;
        li.classList.add(ok ? "is-ok" : "is-no");
        r.innerHTML = `<p><b>${ok ? "✓ Дұрыс" : "✗ Жоқ"}: ${h.esc(opts[it.a])}.</b></p><p class="mb-res mb-mono">${h.esc(it.res)}</p><p>${h.esc(it.why)}</p>`;
      });
      root.querySelector("[data-n]").innerHTML = `Дұрыс: <b>${score} / ${items.length}</b>, жауап берілді: ${n} / ${items.length}` + (score >= 10 ? ". Null safety ережесі меңгерілді ✓" : ". Пакетке кемінде 10 дұрыс жауап керек.");
      const top = Math.max(...miss);
      root.querySelector("[data-k]").textContent = !n ? "Бірінші кодтан баста: алдымен айнымалының типіне қара, сосын null кіре ала ма деп сұра. Әр кодта тек бірінші жауабың есептеледі." : top ? `Көбірек шатастырған түрі: ${opts[miss.indexOf(top)].toLowerCase()}. Сол кодтардың түсіндірмесін қайта оқы.` : "Әзірге қате жоқ: әр болжамның себебін бір сөйлеммен айтып көр.";
      h.put("nulls", { ans: st.ans, score, answered: n });
      tried({ ans: st.ans });
    };
    // Пернетақта: нұсқалар арасында көрсеткіштермен жүру жауапты бекітпейді, жауапты бос орын пернесі береді
    root.addEventListener("keydown", (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], g = d && e.target.type === "radio" ? [...e.target.closest("fieldset").querySelectorAll("input")] : null;
      if (!g) return;
      e.preventDefault();
      g[(g.indexOf(e.target) + d + g.length) % g.length].focus();
    });
    root.addEventListener("change", (e) => {
      const m = /^nl(\d+)$/.exec(e.target.name || "");
      if (m && st.ans[m[1]] == null) { st.ans[m[1]] = +e.target.value; draw(); } else if (m) draw();
    });
    root.querySelector("[data-reset]").addEventListener("click", () => { st.ans = {}; draw(); });
    draw();
  };

  // ================================================================ 3. Коллекция конвейері
  const P_ARGS = {
    where: [["goal", "h.done >= h.goal"], ["d5", "h.done >= 5"], ["health", "h.category == 'денсаулық'"], ["edu", "h.category == 'білім'"], ["art", "h.category == 'шығармашылық'"]],
    sort: [["done", "done: көптен азға"], ["name", "name: таңба коды бойынша"], ["goal", "goal: көптен азға"]],
    take: [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]],
    map: [["name", "h.name"], ["done", "h.done"], ["goal", "h.goal"], ["pct", "пайыз: done * 100 / goal"]],
    fold: [["sum", "қосынды"]],
    length: [["len", "length"]],
  };
  const showVal = (v) => Array.isArray(v) ? `[${v.map((x) => (x && typeof x === "object" ? `Habit(${x.name}, ${x.done}/${x.goal})` : x)).join(", ")}]` : String(v);
  function pipeRun(habits, steps) {
    let val = habits.map(([name, category, goal, done]) => ({ name, category, goal, done })), type = "List<Habit>", el0 = "Habit", code = "habits";
    const trace = [];
    for (const s of steps) {
      const bad = (msg) => ({ error: msg, code, trace });
      if (type === "int") return bad(`The ${s.op === "length" ? "getter" : "method"} '${s.op === "sort" ? "toList" : s.op}' isn't defined for the type 'int'.`);
      const needHabit = (field) => el0 !== "Habit" ? `The getter '${field}' isn't defined for the type '${el0}'.` : null;
      if (s.op === "where") {
        const f = s.arg === "goal" || s.arg === "d5" ? "done" : "category", e = needHabit(f); if (e) return bad(e);
        const pred = { goal: (x) => x.done >= x.goal, d5: (x) => x.done >= 5, health: (x) => x.category === "денсаулық", edu: (x) => x.category === "білім", art: (x) => x.category === "шығармашылық" }[s.arg];
        val = val.filter(pred); type = "Iterable<Habit>"; code += `\n    .where((h) => ${P_ARGS.where.find((a) => a[0] === s.arg)[1]})`;
      } else if (s.op === "sort") {
        const e = needHabit(s.arg); if (e) return bad(e);
        const cmp = { done: (a, b) => b.done - a.done, goal: (a, b) => b.goal - a.goal, name: (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) }[s.arg];
        val = val.slice().sort(cmp); type = "List<Habit>";
        code = `(${code}.toList()\n      ..sort((a, b) => ${s.arg === "name" ? "a.name.compareTo(b.name)" : `b.${s.arg}.compareTo(a.${s.arg})`}))`;
      } else if (s.op === "take") {
        val = val.slice(0, +s.arg); type = `Iterable<${el0}>`; code += `\n    .take(${+s.arg})`;
      } else if (s.op === "map") {
        const e = needHabit(s.arg === "pct" ? "done" : s.arg); if (e) return bad(e);
        const f = { name: (x) => x.name, done: (x) => x.done, goal: (x) => x.goal, pct: (x) => Math.round(x.done * 100 / x.goal) }[s.arg];
        val = val.map(f); el0 = s.arg === "name" ? "String" : "int"; type = `Iterable<${el0}>`;
        code += `\n    .map((h) => ${s.arg === "pct" ? "(h.done * 100 / h.goal).round()" : "h." + s.arg})`;
      } else if (s.op === "fold") {
        if (el0 !== "int") return bad(`The argument type '${el0}' can't be assigned to the parameter type 'num'.`);
        val = val.reduce((a, b) => a + b, 0); type = "int"; code += "\n    .fold(0, (s, x) => s + x)";
      } else if (s.op === "length") {
        val = val.length; type = "int"; code += "\n    .length";
      }
      trace.push(type);
    }
    if (type !== "int") { code += "\n    .toList()"; type = `List<${el0}>`; }
    return { val, type, code, trace };
  }
  T.pipeline = (root, h) => {
    const habits = h.DATA.habits || [], tasks = h.DATA.tasks || [];
    const old = obj(h.get("pipeline", null)), list = (v) => (Array.isArray(v) ? v : []);
    const st = { steps: Array.isArray(old.steps) ? old.steps.filter((s) => s && own(P_ARGS, s.op) && P_ARGS[s.op].some((a) => a[0] === s.arg)).slice(0, 8) : [{ op: "where", arg: "goal" }], solved: tasks.map((t) => t[0]).filter((k) => list(old.solved).includes(k)) };
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Әдеттердің апталық дерегі"><table class="mk-tab mb-hab"><thead><tr><th>name</th><th>category</th><th>goal</th><th>done</th></tr></thead>
        <tbody>${habits.map(([n, c, g, d]) => `<tr><th>${h.esc(n)}</th><td>${h.esc(c)}</td><td>${g}</td><td>${d}</td></tr>`).join("")}</tbody></table></div>
      <label class="mk-f"><span>Тапсырма</span><select data-task>${tasks.map(([k, t]) => `<option value="${h.esc(k)}">${h.esc(t)}</option>`).join("")}</select></label>
      <p class="mk-note" data-tq></p>
      <ol class="mb-steps" data-s></ol>
      <p class="mb-add">${Object.keys(P_ARGS).map((op) => `<button type="button" class="btn secondary" data-add="${op}">+ ${op}</button>`).join(" ")}</p>
      <div class="mk-grid2"><div><h3>Dart коды</h3><pre class="pro-code"><code data-code></code></pre></div>
        <div class="mk-out" aria-live="polite"><h3>Нәтиже</h3><p data-type></p><p class="mb-res mb-mono" data-res></p><p class="mk-note" data-mean></p><p data-msg></p>
        <p class="mk-cta"><button type="button" class="btn" data-check>Тапсырманы тексеру</button></p><ul class="mk-tips" data-solved></ul></div></div>`;
    const sel = (op, arg) => `<select data-arg aria-label="${op} параметрі">${P_ARGS[op].map(([k, t]) => `<option value="${k}"${k === arg ? " selected" : ""}>${h.esc(t)}</option>`).join("")}</select>`;
    let last = null;
    const same = (a, b) => Array.isArray(a) && Array.isArray(b) && JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
    const healthy = habits.filter(([, c, g, d]) => c === "денсаулық" && d >= g).map((x) => x[0]);
    const seen = {};   // қадамдары бірдей тізбектердің нәтижелері: рет өзгергенде нәтиже де өзгере ме
    const tried = h.tries(root, "pipeline", [
      ["fold қадамынсыз, нәтижесі тізім емес, жалғыз бүтін сан болатын тізбек құр.", (x) => !x.r.error && x.r.type === "int" && !x.steps.some((s) => s.op === "fold"),
        "length та тізімді бір санға айналдырады: одан кейін where, map, take жалғанбайды."],
      ["take қолданбай, мақсатына жеткен «денсаулық» әдеттерінің ғана атауларын шығар.", (x) => !x.r.error && x.r.type === "List<String>" && same(x.r.val, healthy) && !x.steps.some((s) => s.op === "take"),
        "Қатар тұрған екі where шарттарды «және» деп қосады: екіншісі біріншісінен қалған әдеттерді ғана қарайды."],
      ["Қадамдары бірдей, тек реті басқа екі тізбек құр: қатесі жоқ, бірақ нәтижелері әртүрлі болсын.", (x) => x.orders > 1,
        "Рет - есептің бір бөлігі: алдымен take қойсаң, кейінгі where кесіліп қалған жазбаларды көрмейді."],
    ]);
    const mean = () => {
      if (last.error) return "Dart осы жерде тоқтады: алдыңғы қадам қандай тип беретінін қара, қате шыққан қадам сол типке жарамайды.";
      if (!st.steps.length) return `Қадам жоқ: ${habits.length} жазба сол қалпында тұр.`;
      if (last.type === "int") return "Тізім жалғыз санға жиналды: одан әрі тізім әдістері жүрмейді.";
      const n = `Қалған элемент: ${last.val.length} / ${habits.length}. `;
      return n + (last.type.includes("Habit") ? "Әр элемент - Habit объектісі: барлық өрісі қолжетімді." : "Әр элемент енді жалғыз мән: Habit-тің басқа өрістері бұдан кейін жоқ.");
    };
    const draw = () => {
      root.querySelector("[data-s]").innerHTML = st.steps.map((s, i) => `<li data-i="${i}"><b>.${s.op}</b> ${sel(s.op, s.arg)} <small data-ty></small> <button type="button" class="mk-link" data-del="${i}">Өшіру</button></li>`).join("") || "<li>Қадам жоқ: habits тізімінің өзі.</li>";
      last = pipeRun(habits, st.steps);
      root.querySelectorAll("[data-s] li[data-i]").forEach((li, i) => { li.querySelector("[data-ty]").textContent = last.trace[i] ? "→\u00a0" + last.trace[i] : (last.error && i === last.trace.length ? "→\u00a0қате" : ""); });
      root.querySelector("[data-code]").textContent = "final result = " + last.code + ";";
      root.querySelector("[data-type]").innerHTML = last.error ? '<b class="is-no">Компиляция қатесі</b>' : `Типі: <b>${h.esc(last.type)}</b>` + (last.type.includes("Habit") ? ' <small>(Habit-тің toString әдісі «атауы, done/goal» деп жазылған)</small>' : "");
      root.querySelector("[data-res]").textContent = last.error ? last.error : showVal(last.val);
      root.querySelector("[data-mean]").textContent = mean();
      showTask();
      root.querySelector("[data-solved]").innerHTML = tasks.map(([k, t]) => `<li class="${st.solved.includes(k) ? "is-ok" : ""}"><b>${st.solved.includes(k) ? "✓" : "○"} ${h.esc(t)}</b></li>`).join("");
      h.put("pipeline", st);
      const key = st.steps.map((s) => s.op + ":" + s.arg).sort().join("|");
      if (!last.error) (seen[key] = seen[key] || new Set()).add(JSON.stringify(last.val));
      tried({ r: last, steps: st.steps, orders: seen[key] ? seen[key].size : 0 });
    };
    function showTask() { root.querySelector("[data-tq]").textContent = `Керек нәтиже: ${(tasks.find((x) => x[0] === root.querySelector("[data-task]").value) || ["", ""])[1]}.`; }
    root.addEventListener("click", (e) => {
      const a = e.target.closest("[data-add]"), d = e.target.closest("[data-del]");
      if (a) {
        const msg = root.querySelector("[data-msg]"), full = st.steps.length >= 8;
        if (!full) st.steps.push({ op: a.dataset.add, arg: P_ARGS[a.dataset.add][0][0] });
        msg.className = full ? "is-no" : ""; msg.textContent = full ? "Бір тізбекке ең көбі 8 қадам сыяды: алдымен артығын өшір." : ""; draw();
      }
      if (d) { st.steps.splice(+d.dataset.del, 1); root.querySelector("[data-msg]").textContent = ""; draw(); }
      if (e.target.closest("[data-check]")) {
        const k = root.querySelector("[data-task]").value, task = tasks.find((x) => x[0] === k), msg = root.querySelector("[data-msg]");
        // «көптен азға» деген тапсырмада ғана рет маңызды: атаулар басқа ретпен шықса да, жауап дұрыс
        const ok = last && !last.error && (k === "top3" || !Array.isArray(task[2]) ? JSON.stringify(last.val) === JSON.stringify(task[2]) : same(last.val, task[2]));
        msg.className = ok ? "is-ok" : "is-no";
        msg.textContent = ok ? "✓ Дұрыс: нәтиже тапсырмаға сай." : last.error ? "Алдымен компиляция қатесін түзет." : "Әзірге жоқ: нәтиженің мәні не типі тапсырмаға сай емес. Қай қадам артық не жетпейді?";
        if (ok && !st.solved.includes(k)) st.solved.push(k);
        draw();
      }
    });
    root.addEventListener("change", (e) => {
      const li = e.target.closest("li[data-i]");
      if (e.target.matches("[data-task]")) { root.querySelector("[data-msg]").textContent = ""; showTask(); }
      if (li && e.target.matches("[data-arg]")) { st.steps[+li.dataset.i].arg = e.target.value; root.querySelector("[data-msg]").textContent = ""; draw(); }
    });
    draw();
  };

  // ================================================================ 4/7. Класс құрастырушы (m04 - «model», m07 - «api»)
  function parseJSON(src) {
    let i = 0;
    const fail = (m) => { throw new Error(`FormatException: ${m} (${i + 1}-таңба)`); };
    const ws = () => { while (i < src.length && " \t\n\r".includes(src[i])) i++; };
    const str = () => {
      i++; let s = "";
      while (i < src.length && src[i] !== '"') {
        if (src[i] === "\\") {
          const c = src[i + 1], m = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", "/": "/", "\\": "\\", '"': '"' }[c];
          if (m) { s += m; i += 2; } else if (c === "u" && /^[0-9a-fA-F]{4}$/.test(src.substr(i + 2, 4))) { s += String.fromCharCode(parseInt(src.substr(i + 2, 4), 16)); i += 6; } else fail("қате escape");
        } else if (src.charCodeAt(i) < 32) fail("жолдың ішінде басқару таңбасы"); else s += src[i++];
      }
      if (src[i] !== '"') fail("жол жабылмаған");
      i++; return s;
    };
    const val = () => {
      ws();
      const c = src[i];
      if (c === "{") {
        i++; const m = new Map(); ws();
        if (src[i] === "}") { i++; return { t: "_Map<String, dynamic>", v: m }; }
        for (;;) {
          ws(); if (src[i] !== '"') fail("кілт қос тырнақшада болуы керек");
          const k = str(); ws(); if (src[i] !== ":") fail("«:» күтілді"); i++;
          m.set(k, val()); ws();
          if (src[i] === ",") { i++; continue; }
          if (src[i] === "}") { i++; return { t: "_Map<String, dynamic>", v: m }; }
          fail("«,» не «}» күтілді");
        }
      }
      if (c === "[") {
        i++; const a = []; ws();
        if (src[i] === "]") { i++; return { t: "List<dynamic>", v: a }; }
        for (;;) {
          a.push(val()); ws();
          if (src[i] === ",") { i++; continue; }
          if (src[i] === "]") { i++; return { t: "List<dynamic>", v: a }; }
          fail("«,» не «]» күтілді");
        }
      }
      if (c === '"') return { t: "String", v: str() };
      for (const [w, t, v] of [["true", "bool", true], ["false", "bool", false], ["null", "Null", null]]) if (src.startsWith(w, i)) { i += w.length; return { t, v }; }
      const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(src.slice(i));
      if (m) { i += m[0].length; return { t: m[2] || m[3] ? "double" : "int", v: +m[0] }; }
      fail(i >= src.length ? "мәтін кенет аяқталды" : `күтпеген таңба «${src[i]}»`);
    };
    const r = val(); ws();
    if (i < src.length) fail("артық таңба");
    return r;
  }
  const MONO = ` style="font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"`;   // career.css өрісті Inter етеді, ал кодта таңбалар бірдей енмен тұруы керек
  const TYPES = ["int", "double", "String", "bool", "DateTime", "List<String>"];
  const RESERVED = new Set("abstract as assert async await break case catch class const continue default do dynamic else enum extends false final finally for if implements import in is late library new null on part required rethrow return super switch this throw true try typedef var void while with yield int double bool num toJson copyWith toString hashCode runtimeType".split(" "));
  const CORE = new Set("String DateTime List Map Set Object Future Iterable Duration Function".split(" "));   // класс бұл атауларды алса, Dart-тың өз типін жауып қалады
  const ISO = /^[+-]?\d{4,6}-?\d\d-?\d\d(?:[T ]\d\d(?::?\d\d(?::?\d\d(?:[.,]\d+)?)?)?(?: ?(?:Z|z|[+-]\d\d(?::?\d\d)?))?)?$/;
  const castErr = (from, to) => `type '${from}' is not a subtype of type '${to}' in type cast`;
  function readField(f, raw) {
    const t = raw ? raw.t : "Null", q = f.nullable ? "?" : "";
    if (t === "Null") { if (f.nullable) return null; throw castErr("Null", { int: "int", double: "num", String: "String", bool: "bool", DateTime: "String", "List<String>": "List<dynamic>" }[f.type]); }
    if (f.type === "int" || f.type === "String" || f.type === "bool") { if (t !== f.type) throw castErr(t, f.type + q); return raw.v; }
    if (f.type === "double") { if (t !== "int" && t !== "double") throw castErr(t, "num" + q); return raw.v; }
    if (f.type === "DateTime") { if (t !== "String") throw castErr(t, "String"); if (!ISO.test(raw.v)) throw `FormatException: Invalid date format\n${raw.v}`; return raw.v; }
    if (t !== "List<dynamic>") throw castErr(t, "List<dynamic>");
    const badEl = raw.v.find((x) => x.t !== "String");
    if (badEl) throw `type '${badEl.t}' is not a subtype of type 'String'`;
    return raw.v.map((x) => x.v);
  }
  function dartClass(cls, fs) {
    const ty = (f) => f.type + (f.nullable ? "?" : "");
    const q0 = (t) => String(t).replace(/[\\'$]/g, "\\$&");   // кілттегі ', \ және $ таңбалары
    const k = (f) => `json['${q0(f.key)}']`;
    if (!fs.length) return `class ${cls} {\n  const ${cls}();\n}`;
    const from = (f) => {
      const q = f.nullable ? "?" : "";
      if (f.type === "double") return f.nullable ? `(${k(f)} as num?)?.toDouble()` : `(${k(f)} as num).toDouble()`;
      if (f.type === "DateTime") return f.nullable ? `${k(f)} == null ? null : DateTime.parse(${k(f)} as String)` : `DateTime.parse(${k(f)} as String)`;
      if (f.type === "List<String>") return f.nullable ? `${k(f)} == null ? null : List<String>.from(${k(f)} as List)` : `List<String>.from(${k(f)} as List)`;
      return `${k(f)} as ${f.type}${q}`;
    };
    const to = (f) => `'${q0(f.key)}': ${f.name}${f.type === "DateTime" ? (f.nullable ? "?" : "") + ".toIso8601String()" : ""}`;
    return `class ${cls} {\n${fs.map((f) => `  final ${ty(f)} ${f.name};`).join("\n")}\n\n`
      + `  const ${cls}({${fs.map((f) => (f.nullable ? "" : "required ") + "this." + f.name).join(", ")}});\n\n`
      + `  factory ${cls}.fromJson(Map<String, dynamic> json) => ${cls}(\n${fs.map((f) => `        ${f.name}: ${from(f)},`).join("\n")}\n      );\n\n`
      + `  Map<String, dynamic> toJson() => {\n${fs.map((f) => `        ${to(f)},`).join("\n")}\n      };\n\n`
      + `  ${cls} copyWith({${fs.map((f) => `${f.type}? ${f.name}`).join(", ")}}) => ${cls}(\n${fs.map((f) => `        ${f.name}: ${f.name} ?? this.${f.name},`).join("\n")}\n      );\n}`;
  }
  T.model = (root, h) => {
    const api = lessonId() === "m07", KEYN = api ? "api" : "model", D = h.DATA;
    const def = api
      ? { cls: "Habit", fields: [{ name: "id", type: "int", nullable: false, key: "id" }, { name: "title", type: "String", nullable: false, key: "title" }, { name: "goalPerWeek", type: "int", nullable: false, key: "goalPerWeek" }] }
      : { cls: "Habit", fields: [{ name: "name", type: "String", nullable: false, key: "name" }, { name: "goal", type: "int", nullable: false, key: "goal" }, { name: "done", type: "int", nullable: false, key: "done" }], json: D.m04 || "[]" };
    const st = Object.assign({}, def, obj(h.get(KEYN, null)));
    st.fields = (Array.isArray(st.fields) ? st.fields : def.fields).filter((f) => f && typeof f.name === "string" && typeof f.key === "string" && TYPES.includes(f.type)).slice(0, 12).map((f) => ({ name: f.name, type: f.type, nullable: !!f.nullable, key: f.key }));
    if (typeof st.cls !== "string") st.cls = def.cls;
    if (!api && typeof st.json !== "string") st.json = def.json;
    root.innerHTML = `<div class="mk-row">${h.field("cls", "Класс атауы", "Habit")}</div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Класс өрістері"><table class="mk-tab mb-fields mk-cards"><thead><tr><th>Өріс (Dart)</th><th>Типі</th><th>null бола ма (?)</th><th>JSON кілті</th><th><span class="sr-only">Өшіру</span></th></tr></thead><tbody data-f></tbody></table></div>
      <p><button type="button" class="btn secondary" data-addf>+ өріс</button></p><p class="is-no" data-msg aria-live="polite"></p>
      ${api ? `<details class="pro-ans"><summary>Сервердің жауабы (5 жазба, өзгермейді)</summary><pre class="pro-code"><code>${h.esc(D.m07 || "")}</code></pre></details>`
        : `<label class="mk-f"><span>JSON (серверден келген тізім, өзгертуге болады)</span><textarea name="json" rows="7" spellcheck="false" class="mb-mono"${MONO}></textarea></label>`}
      <div class="mk-grid2"><div><h3>Dart коды</h3><pre class="pro-code"><code data-code></code></pre></div>
        <div class="mk-out" aria-live="polite"><h3>Жазбаларды оқу</h3><p data-n></p><ol class="mb-recs" data-r></ol><ul class="mk-tips" data-c></ul></div></div>`;
    root.querySelector("[name=cls]").value = st.cls || "Habit";
    if (!api) root.querySelector("[name=json]").value = st.json;
    const at = (r, f) => (r.v.has(f.key) ? r.v.get(f.key).t : "Null");
    const tried = h.tries(root, KEYN, api ? [
      ["Бес жазбаның тек соңғысы ғана құлайтын модель құр.", (x) => x.oks === "11110",
        "Қате типте емес, келісімде: сервер міндетті деп уәде етпеген өрісті модель міндетті деп талап етті."],
      ["start_date кілтін DateTime емес, String етіп ал да, бес жазбаның бәрін оқыт.", (x) => x.oks === "11111" && x.fs.some((f) => f.key === "start_date" && f.type === "String"),
        "String кез келген мәтінді өткізеді: «ертең» деген мәтін келсе де модель үндемейді. DateTime ондай қатені бірден көрсетеді."],
      ["Сервердің жауабына тимей, тек 2- және 3-жазбалар оқылатын, қалғаны құлайтын модель құр.", (x) => x.oks === "01100",
        "Кездейсоқ сәйкес келген екі жазба типтің дұрыс екенін дәлелдемейді: модельді бір мысалмен емес, бүкіл жауаппен тексер."],
    ] : [
      ["goal кілтін оқитын өріске басқа атау бер де, кемінде үш жазбаны қатесіз оқыт.", (x) => x.all && x.recs.length >= 3 && x.named && x.fs.some((f) => f.key === "goal" && f.name !== "goal"),
        "Атауды кодты оқитын адам үшін, кілтті сервермен келісім бойынша жазасың: екеуін fromJson қосады."],
      ["JSON-ды өзгерт: бір кілтке бір жазбада бүтін, бірінде бөлшек сан келсін, бәрібір бәрі оқылсын.", (x) => x.all && x.fs.some((f) => { const t = x.recs.map((r) => at(r, f)); return t.includes("int") && t.includes("double"); }),
        "Модель алдымен num деп қабылдап, сосын double-ға айналдырады: сервер 1 жіберсе де, 0.5 жіберсе де бір жол жүреді."],
      ["Барлық жазба «оқылды» деп тұрсын, бірақ бір өріске серверден ешқашан мән келмесін.", (x) => x.all && x.fs.some((f) => x.recs.every((r) => at(r, f) === "Null")),
        "Кілттің бір әрпі қате болса да, ? белгісі оны жасырады: өріс бос қалады, ал хабар шықпайды."],
    ]);
    const rowsHtml = () => st.fields.map((f, i) => `<tr data-i="${i}"><td><input data-k="name" aria-label="Өріс атауы" autocapitalize="none" autocomplete="off" spellcheck="false" value="${h.esc(f.name)}"></td>`
      + `<td><select data-k="type" aria-label="Типі">${TYPES.map((t) => `<option${t === f.type ? " selected" : ""}>${h.esc(t)}</option>`).join("")}</select></td>`
      + `<td><input type="checkbox" data-k="nullable" aria-label="${h.esc(f.name)}: null болуы мүмкін"${f.nullable ? " checked" : ""}></td>`
      + `<td><input data-k="key" aria-label="JSON кілті" autocapitalize="none" autocomplete="off" spellcheck="false" value="${h.esc(f.key)}"></td><td><button type="button" class="mk-link" data-delf="${i}">Өшіру</button></td></tr>`).join("");
    const draw = (rerow) => {
      if (rerow) root.querySelector("[data-f]").innerHTML = rowsHtml();
      st.cls = root.querySelector("[name=cls]").value.trim();
      if (!api) st.json = root.querySelector("[name=json]").value;
      const fs = st.fields, cls = st.cls || "Habit";
      root.querySelector("[data-code]").textContent = dartClass(cls, fs);
      const names = fs.map((f) => f.name), noName = fs.find((f) => !f.name), cn = st.cls;
      const nameBad = fs.filter((f) => !/^[a-z][A-Za-z0-9]*$/.test(f.name) || RESERVED.has(f.name));
      const dup = names.filter((n, i) => names.indexOf(n) !== i);
      let recs = [], raw = [], perr = "";
      try {
        const j = parseJSON(api ? (D.m07 || "[]") : st.json);
        if (j.t !== "List<dynamic>") throw new Error(castErr(j.t, "List<dynamic>") + " (тізім [ ... ] күтілді)");
        recs = j.v.map((r, n) => {
          if (r.t !== "_Map<String, dynamic>") return { n, err: castErr(r.t, "Map<String, dynamic>") };
          raw.push(r);
          for (const f of fs) { try { readField(f, r.v.get(f.key)); } catch (e) { return { n, err: String(e && e.message ? e.message : e), field: f.name }; } }
          return { n, ok: true };
        });
      } catch (e) { perr = e instanceof RangeError ? "JSON тым терең: ішіне салынған жақша көп" : String(e.message || e); }
      root.querySelector("[data-r]").innerHTML = perr ? `<li class="is-no"><b>✗ ${h.esc(perr)}</b></li>`
        : recs.map((r) => `<li class="${r.ok ? "is-ok" : "is-no"}"><b>${r.ok ? "✓" : "✗"} ${r.n + 1}-жазба</b>${r.ok ? " оқылды" : `${r.field ? `, өріс <code>${h.esc(r.field)}</code>` : ""}:<p class="mb-res mb-mono">${h.esc(r.err)}</p>`}</li>`).join("") || "<li>Тізім бос.</li>";
      const allOk = !perr && recs.length > 0 && recs.every((r) => r.ok);
      const fall = recs.filter((r) => !r.ok).map((r) => r.n + 1);
      root.querySelector("[data-n]").textContent = perr ? "Алдымен JSON-ның өзін түзет: мәтіннің пішімі бұзық болса, бірде-бір жазба оқылмайды." : !recs.length ? "Тізім бос: тексеретін жазба жоқ."
        : !fs.length ? "Өрісі жоқ модель ештеңе оқымайды: өріс қос." : fall.length ? `Құлаған жазба нөмірі: ${fall.join(", ")}. Dart бірінші қатеде тоқтайды: оны түзеткен соң, сол жазбадан тағы бір қате шығуы мүмкін.`
        : "Модель осы жауапты толық оқыды. Енді ойлан: сервер ертең басқаша мән жіберсе, қай өріс бірінші құлайды?";
      const list = [
        ["Класс атауы UpperCamelCase", /^[A-Z][A-Za-z0-9]*$/.test(cn) && !CORE.has(cn), !cn ? "Класс атауы бос: Habit деп жаз." : CORE.has(cn) ? "Бұл атау Dart-тың өз типінде бар: басқасын таңда." : "Мысалы Habit, HabitEntry."],
        ["Өріс атаулары lowerCamelCase, қайталанбайды, кілт сөз емес", fs.length > 0 && !nameBad.length && !dup.length, noName ? "Атауы жазылмаған өріс бар." : nameBad.length && RESERVED.has(nameBad[0].name) ? `«${nameBad[0].name}» - Dart-та бос емес атау: басқасын таңда.` : nameBad.length ? `«${nameBad[0].name}» атауын өзгерт: goalPerWeek сияқты.` : dup.length ? `«${dup[0]}» екі рет кездеседі.` : "Кемінде бір өріс қос."],
        [`Жазбалар қатесіз оқылды: ${recs.filter((r) => r.ok).length} / ${recs.length}`, allOk, recs.length ? "Қызыл жазбаның хабарын оқы: қай өріс, қандай тип келді?" : "Тексеретін жазба жоқ: JSON-да кемінде бір жазба болсын."],
      ];
      let mapped = 0, strict = true;
      if (api) {
        const keys = D.keys || [], recsJ = (() => { try { return parseJSON(D.m07 || "[]").v.map((r) => r.v); } catch (e) { return []; } })();
        mapped = keys.filter((k) => fs.some((f) => f.key === k)).length;
        const extra = fs.filter((f) => f.nullable && recsJ.length && recsJ.every((m) => m.has(f.key) && m.get(f.key).t !== "Null"));
        strict = !extra.length;
        list.push([`Сервердің ${keys.length} өрісі де модельде: ${mapped} / ${keys.length}`, mapped === keys.length, `Жетіспейтін кілт: ${keys.filter((k) => !fs.some((f) => f.key === k)).join(", ")}`]);
        list.push(["Модель қатаң: ешқашан null келмейтін өрісте ? жоқ", strict, extra.length ? `«${extra.map((f) => f.name).join(", ")}» серверде әрқашан бар: ? артық, ол қатені жасырады.` : ""]);
      }
      root.querySelector("[data-c]").innerHTML = checks(h, list);
      const ok = list.every((x) => x[1]);
      h.put(KEYN, Object.assign({}, st, { ok, records: recs.length, parsed: recs.filter((r) => r.ok).length, mapped, code: dartClass(cls, fs) }));
      tried({ fs, all: allOk && fs.length > 0, recs: raw, named: !nameBad.length && !dup.length, oks: recs.map((r) => (r.ok ? 1 : 0)).join("") });
    };
    root.addEventListener("input", (e) => {
      const tr = e.target.closest("tr[data-i]");
      if (tr && e.target.dataset.k) { const f = st.fields[+tr.dataset.i], k = e.target.dataset.k; f[k] = k === "nullable" ? e.target.checked : e.target.value.trim(); }
      draw(false);
    });
    root.addEventListener("change", (e) => { if (e.target.closest("tr[data-i]")) { const tr = e.target.closest("tr[data-i]"), k = e.target.dataset.k; if (k) st.fields[+tr.dataset.i][k] = k === "nullable" ? e.target.checked : e.target.value.trim(); draw(false); } });
    root.addEventListener("click", (e) => {
      const msg = root.querySelector("[data-msg]");
      if (e.target.closest("[data-addf]")) {
        if (st.fields.length >= 12) { msg.textContent = "Бұл құралда бір класқа ең көбі 12 өріс сыяды."; return; }
        let n = st.fields.length + 1; while (st.fields.some((f) => f.name === "field" + n)) n++;
        st.fields.push({ name: "field" + n, type: "String", nullable: false, key: "field" + n }); draw(true);
      }
      const d = e.target.closest("[data-delf]"); if (d) { st.fields.splice(+d.dataset.delf, 1); msg.textContent = ""; draw(true); }
    });
    draw(true);
  };

  // ================================================================ 5. Event loop визуализаторы
  const hashOrder = (s) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 10007; return x; };
  T.loop = (root, h) => {
    const ps = h.DATA.programs || [];
    const st = { solved: {} }, old = obj(obj(h.get("loop", null)).solved);
    ps.forEach((p) => { if (old[p.id] === true) st.solved[p.id] = true; });
    root.innerHTML = ps.map((p, k) => `<section class="mb-loop" data-p="${k}"><h3>${k + 1}. ${h.esc(p.title)}</h3>
        <pre class="pro-code"><code>${h.esc(p.code)}</code></pre>
        <p class="mb-loop-l">Қандай ретпен басылады? Жолдарды ретімен бас:</p>
        <p class="mb-chips">${p.out.slice().sort((a, b) => hashOrder(a) - hashOrder(b)).map((o) => `<button type="button" class="mb-chip" data-o="${h.esc(o)}">${h.esc(o)}</button>`).join("")}</p>
        <p class="mb-guess" data-g aria-live="polite"></p>
        <p class="mk-cta"><button type="button" class="btn" data-ck>Тексеру</button> <button type="button" class="btn secondary" data-clr>Тазалау</button> <button type="button" class="btn secondary" data-step aria-expanded="false">Қадамдап көру</button></p>
        <p data-msg aria-live="polite"${st.solved[p.id] ? ' class="is-ok">✓ Бұл бағдарламаның реті дұрыс болжалған.' : ">"}</p><div class="mb-stepper" data-sv hidden></div></section>`).join("") + '<p class="mk-big" data-n aria-live="polite"></p>';
    const guess = ps.map(() => []), at = ps.map(() => 0);
    const tried = h.tries(root, "loop", [
      ["Стек бос, ал бағдарламаның жұмысы әлі бітпеген қадамды тауып, сол жерде тоқта.", (x) => x.step && !x.step[1].length && x.step[2].length + x.step[3].length > 0,
        "Бос стек - бағдарламаның соңы емес: ағын босады, енді event loop кезекте тұрған келесі тапсырманы алады."],
      ["Екі кезектің екеуінде де екі тапсырма қатар күтіп тұрған сәтті тап.", (x) => x.step && x.step[2].length >= 2 && x.step[3].length >= 2,
        "Синхронды код біткенше ешқайсысы қозғалмайды: кезекке қою - орындау емес, тек тіркеу."],
      ["«Қадамдап көру» жабық тұрғанда 4-бағдарламаның алты жолын дұрыс ретке қой.", (x) => x.right === 3 && x.closed,
        "Жолдың кодтағы орны емес, қай кезекке түскені шешеді: төменде жазылған жол жоғарыдағыдан бұрын басылуы мүмкін."],
    ]);
    const sum = () => {
      const n = ps.filter((p) => st.solved[p.id]).length;
      root.querySelector("[data-n]").innerHTML = `Дұрыс болжанды: <b>${n} / ${ps.length}</b>` + (n === ps.length ? ". Event loop ережесі меңгерілді ✓" : n ? "" : ". Алдымен өзің болжа, қадамдарын содан кейін аш.");
      h.put("loop", st);
    };
    const showGuess = (k) => {
      const sec = root.querySelector(`[data-p="${k}"]`);
      sec.querySelector("[data-g]").textContent = guess[k].length ? "Сенің болжамың: " + guess[k].join(" → ") : "";
      sec.querySelectorAll("[data-o]").forEach((b) => { b.disabled = guess[k].includes(b.dataset.o); });
    };
    const box = (title, arr) => `<div><b>${title}</b><ul>${arr.map((x) => `<li>${h.esc(x)}</li>`).join("") || "<li class=\"mb-empty\">бос</li>"}</ul></div>`;
    const showStep = (k) => {
      const sec = root.querySelector(`[data-p="${k}"]`), p = ps[k], s = p.steps[at[k]], v = sec.querySelector("[data-sv]");
      v.innerHTML = `<p class="mb-stn"><b>${at[k] + 1} / ${p.steps.length}</b> ${h.esc(s[0])}</p><div class="mb-qs">${box("Стек", s[1].slice().reverse())}${box("Микротапсырмалар", s[2])}${box("Оқиғалар", s[3])}${box("Шығыс", s[4])}</div>`
        + `<p class="mk-cta"><button type="button" class="btn secondary" data-prev${at[k] ? "" : " disabled"}>← Алдыңғы</button> <button type="button" class="btn secondary" data-next${at[k] < p.steps.length - 1 ? "" : " disabled"}>Келесі →</button></p>`;
      tried({ step: s });
    };
    root.addEventListener("click", (e) => {
      const sec = e.target.closest("[data-p]"); if (!sec) return;
      const k = +sec.dataset.p, p = ps[k], msg = sec.querySelector("[data-msg]"), b = e.target.closest("button"); if (!b) return;
      if (b.dataset.o != null && !guess[k].includes(b.dataset.o)) { guess[k].push(b.dataset.o); msg.textContent = ""; showGuess(k); }
      else if (b.hasAttribute("data-clr")) { guess[k] = []; msg.textContent = ""; showGuess(k); }
      else if (b.hasAttribute("data-ck")) {
        if (guess[k].length < p.out.length) { msg.className = "is-no"; msg.textContent = `Әлі толық емес: таңдалғаны ${guess[k].length} / ${p.out.length}.`; return; }
        const ok = guess[k].join("\n") === p.out.join("\n");
        msg.className = ok ? "is-ok" : "is-no";
        msg.textContent = ok ? "✓ Дұрыс. Қадамдап көріп, әр қадамды өз сөзіңмен түсіндір." : `✗ Рет басқа, бірінші сәйкес келмеген орын: ${p.out.findIndex((o, i) => o !== guess[k][i]) + 1}. «Қадамдап көру» арқылы себебін тап, сосын «Тазалау» батырмасын басып, қайта болжа.`;
        if (ok) st.solved[p.id] = true;
        sum();
        tried({ right: ok ? k : -1, closed: sec.querySelector("[data-sv]").hidden });
      } else if (b.hasAttribute("data-step")) { const v = sec.querySelector("[data-sv]"); v.hidden = !v.hidden; b.setAttribute("aria-expanded", String(!v.hidden)); if (!v.hidden) showStep(k); }
      else if (b.hasAttribute("data-prev")) { at[k] = Math.max(0, at[k] - 1); showStep(k); sec.querySelector("[data-prev]").focus(); }
      else if (b.hasAttribute("data-next")) { at[k] = Math.min(p.steps.length - 1, at[k] + 1); showStep(k); (sec.querySelector("[data-next]:not([disabled])") || sec.querySelector("[data-prev]")).focus(); }
    });
    ps.forEach((_, k) => showGuess(k));
    sum();
  };

  // ================================================================ 6. Virtual Phone: Flutter ішкі жиынының талдаушысы және сызғышы
  class FlutterError extends Error { constructor(msg, kind, hint) { super(msg); this.kind = kind; this.hint = hint || ""; } }
  function tokenize(src) {
    const toks = []; let i = 0, line = 1, col = 1;
    const adv = (n) => { for (let k = 0; k < n; k++) { if (src[i] === "\n") { line++; col = 1; } else col++; i++; } };
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { adv(1); continue; }
      if (src.startsWith("//", i)) { while (i < src.length && src[i] !== "\n") adv(1); continue; }
      if (src.startsWith("/*", i)) { const e = src.indexOf("*/", i + 2); adv(e < 0 ? src.length - i : e + 2 - i); continue; }
      const at = { line, col };
      let m;
      if (c === "'" || c === '"') {
        let j = i + 1, s = "";
        while (j < src.length && src[j] !== c && src[j] !== "\n") { if (src[j] === "\\" && j + 1 < src.length) { s += { n: "\n", t: "\t" }[src[j + 1]] || src[j + 1]; j += 2; } else s += src[j++]; }
        if (src[j] !== c) throw new FlutterError(`${at.line}:${at.col}: Unterminated string literal.`, "compile", "Жолды сол тырнақшамен жап.");
        toks.push({ t: "str", v: s, at }); adv(j + 1 - i); continue;
      }
      if ((m = /^0[xX][0-9a-fA-F]+/.exec(src.slice(i))) || (m = /^\d+(\.\d+)?/.exec(src.slice(i)))) { toks.push({ t: "num", v: Number(m[0]), at }); adv(m[0].length); continue; }
      if ((m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(src.slice(i)))) { toks.push({ t: "id", v: m[0], at }); adv(m[0].length); continue; }
      if (src.startsWith("=>", i)) { toks.push({ t: "p", v: "=>", at }); adv(2); continue; }
      if ("()[]{},:.;<>=!?+-*/&|%".includes(c)) { toks.push({ t: "p", v: c, at }); adv(1); continue; }
      throw new FlutterError(`${at.line}:${at.col}: Unexpected character '${c}'.`, "compile");
    }
    toks.push({ t: "eof", v: "", at: { line, col } });
    return toks;
  }
  function parseFlutter(src) {
    const toks = tokenize(src); let k = 0;
    const peek = (o = 0) => toks[Math.min(k + o, toks.length - 1)];
    const is = (v, o = 0) => { const t = peek(o); return t.t === "p" && t.v === v; };   // Text(')') ішіндегі жақша - мәтін, таңба емес
    const at = (t) => `${t.at.line}:${t.at.col}`;
    const expect = (v) => { const t = peek(); if (t.v !== v || t.t === "str") throw new FlutterError(`${at(t)}: Expected '${v}' but found '${t.v || "кодтың соңы"}'.`, "compile", "Жақшаларды және үтірлерді тексер."); k++; return t; };
    const skipBalanced = () => {   // ( ... ) не { ... }, ішін талдамаймыз
      const open = peek().v, close = { "(": ")", "{": "}", "[": "]" }[open]; let d = 0;
      do { const t = toks[k++]; if (!t || t.t === "eof") throw new FlutterError(`${at(peek())}: Expected '${close}'.`, "compile"); if (t.t === "p" && t.v === open) d++; else if (t.t === "p" && t.v === close) d--; } while (d > 0);
    };
    const closure = () => {   // (v) { ... }, (v) => ..., () {}
      skipBalanced();
      if (peek().t === "id" && peek().v === "async") k++;
      if (is("{")) { skipBalanced(); return { k: "fn" }; }
      if (is("=>")) {
        k++; let d = 0;
        while (peek().t !== "eof") { const v = peek().v, t = peek().t; if (t === "p" && "([{".includes(v)) d++; if (t === "p" && ")]}".includes(v)) { if (d === 0) break; d--; } if (t === "p" && v === "," && d === 0) break; k++; }
        return { k: "fn" };
      }
      throw new FlutterError(`${at(peek())}: Expected a function body.`, "compile");
    };
    const isClosure = () => { if (!is("(")) return false; let d = 0, j = k; for (; j < toks.length; j++) { if (toks[j].t === "p" && toks[j].v === "(") d++; else if (toks[j].t === "p" && toks[j].v === ")") { d--; if (d === 0) break; } } const q = toks[j + 1], n = q && q.t === "id" && q.v === "async" ? toks[j + 2] : q; return !!n && n.t === "p" && (n.v === "{" || n.v === "=>"); };
    function expr() {
      const t = peek();
      if (t.t === "id" && t.v === "const") { k++; return expr(); }
      if (t.t === "str") { k++; let s = t.v; while (peek().t === "str") s += toks[k++].v; return { k: "str", v: s, at: t.at }; }
      if (t.t === "num") { k++; return { k: "num", v: t.v, at: t.at }; }
      if (t.t === "p" && t.v === "-" && peek(1).t === "num") { k += 2; return { k: "num", v: -peek(-1).v, at: t.at }; }
      if (t.t === "p" && t.v === "<") { while (!is(">") && peek().t !== "eof") k++; k++; return expr(); }   // <Widget>[...]
      if (t.t === "p" && t.v === "[") {
        k++; const items = [];
        while (!is("]")) { if (peek().t === "eof") throw new FlutterError(`${at(t)}: Expected ']' to close the list.`, "compile"); items.push(expr()); if (is(",")) k++; else if (!is("]")) throw new FlutterError(`${at(peek())}: Expected ',' or ']' but found '${peek().v}'.`, "compile", "Тізімнің элементтерін үтірмен бөл."); }
        k++; return { k: "list", v: items, at: t.at };
      }
      if (t.t === "p" && t.v === "(") { if (isClosure()) return closure(); k++; const e = expr(); expect(")"); return e; }
      if (t.t === "id") {
        if (t.v === "true" || t.v === "false") { k++; return { k: "bool", v: t.v === "true", at: t.at }; }
        if (t.v === "null") { k++; return { k: "null", at: t.at }; }
        k++; let name = t.v;
        if (is(".") && peek(1).t === "id") { k++; name += "." + toks[k++].v; }
        if (is(".") && peek(1).t === "id") { k++; name += "." + toks[k++].v; }   // Colors.grey.shade200
        if (name.startsWith("Colors.") && is("[") && peek(1).t === "num" && is("]", 2)) { name += ".shade" + peek(1).v; k += 3; }   // Colors.grey[300]
        if (name === "double.infinity") return { k: "num", v: Infinity, at: t.at };   // width: double.infinity - бар енді алу
        if (!is("(")) return { k: "ref", v: name, at: t.at };
        k++; const pos = [], named = Object.create(null);
        while (!is(")")) {
          if (peek().t === "eof") throw new FlutterError(`${at(t)}: Expected ')' to close '${name}('.`, "compile", "Ашылған жақша жабылмаған.");
          if (peek().t === "id" && is(":", 1)) {
            const n = toks[k].v, nt = toks[k]; k += 2;
            if (n in named) throw new FlutterError(`${at(nt)}: The argument for the named parameter '${n}' was already specified.`, "compile");
            named[n] = expr(); named[n].nameAt = nt.at;
          } else pos.push(expr());
          if (is(",")) k++; else if (!is(")")) throw new FlutterError(`${at(peek())}: Expected ',' or ')' but found '${peek().v || "кодтың соңы"}'.`, "compile", "Аргументтерді үтірмен бөл.");
        }
        k++; return { k: "call", name, pos, named, at: t.at };
      }
      throw new FlutterError(`${at(t)}: Expected an expression, but found '${t.v || "кодтың соңы"}'.`, "compile");
    }
    if (peek().v === "return") k++;
    const root = expr();
    if (is(";")) k++;
    if (peek().t !== "eof") throw new FlutterError(`${at(peek())}: Unexpected text '${peek().v}'.`, "compile", "Бір ғана түбір виджет болуы керек (мысалы Scaffold).");
    return root;
  }
  const MCOL = { red: "#F44336", pink: "#E91E63", purple: "#9C27B0", deepPurple: "#673AB7", indigo: "#3F51B5", blue: "#2196F3", lightBlue: "#03A9F4", cyan: "#00BCD4",
    teal: "#009688", green: "#4CAF50", lightGreen: "#8BC34A", lime: "#CDDC39", yellow: "#FFEB3B", amber: "#FFC107", orange: "#FF9800", deepOrange: "#FF5722",
    brown: "#795548", grey: "#9E9E9E", blueGrey: "#607D8B", black: "#000000", white: "#FFFFFF", transparent: "transparent", black54: "rgba(0,0,0,.54)", black87: "rgba(0,0,0,.87)",
    black12: "rgba(0,0,0,.12)", white70: "rgba(255,255,255,.7)" };
  const ICONS = { add: "+", check: "✓", close: "×", water_drop: "💧", directions_run: "🏃", menu_book: "📖", book: "📖", bedtime: "☾", code: "</>", music_note: "♪", brush: "🖌",
    star: "★", star_border: "☆", settings: "⚙", home: "⌂", bar_chart: "📊", history: "↺", today: "📅", calendar_today: "📅", person: "👤", favorite: "♥", delete: "🗑",
    edit: "✎", search: "🔍", notifications: "🔔", local_fire_department: "🔥", fitness_center: "🏋", self_improvement: "🧘", language: "🌐", more_vert: "⋮", arrow_back: "←", chevron_right: "›" };
  const FW = { normal: 400, bold: 700, w100: 100, w200: 200, w300: 300, w400: 400, w500: 500, w600: 600, w700: 700, w800: 800, w900: 900 };
  const MAA = { start: 1, center: 1, end: 1, spaceBetween: 1, spaceAround: 1, spaceEvenly: 1 }, CAA = { start: 1, center: 1, end: 1, stretch: 1 };
  // Alignment: бос орынның қай үлесі сол жақта және үстінде қалады
  const ALI = { topLeft: [0, 0], topCenter: [0.5, 0], topRight: [1, 0], centerLeft: [0, 0.5], center: [0.5, 0.5], centerRight: [1, 0.5], bottomLeft: [0, 1], bottomCenter: [0.5, 1], bottomRight: [1, 1] };
  // Виджеттер: позициялық аргумент (pos), аталған параметрлер (типімен), міндеттілері (req)
  const W = {
    Scaffold: { p: { appBar: "w", body: "w", floatingActionButton: "w", backgroundColor: "c" } },
    AppBar: { p: { title: "w", backgroundColor: "c", foregroundColor: "c", centerTitle: "b" } },
    Text: { pos: ["s"], p: { style: "ts", textAlign: "ta", maxLines: "int" } },
    TextStyle: { p: { fontSize: "n", fontWeight: "fw", color: "c" } },
    Column: { p: { children: "ws", mainAxisAlignment: "maa", crossAxisAlignment: "caa", mainAxisSize: "mas" } },
    Row: { p: { children: "ws", mainAxisAlignment: "maa", crossAxisAlignment: "caa", mainAxisSize: "mas" } },
    Center: { p: { child: "w" } },
    Padding: { p: { padding: "ei", child: "w" }, req: ["padding"] },
    SizedBox: { p: { width: "n", height: "n", child: "w" } },
    Container: { p: { width: "n", height: "n", color: "c", padding: "ei", margin: "ei", child: "w", alignment: "al" } },
    Expanded: { p: { child: "w", flex: "int" }, req: ["child"] },
    Spacer: { p: { flex: "int" } },
    Card: { p: { child: "w", color: "c", margin: "ei", elevation: "n" } },
    ListTile: { p: { leading: "w", title: "w", subtitle: "w", trailing: "w", onTap: "fn" } },
    ListView: { p: { children: "ws", padding: "ei" } },
    Icon: { pos: ["icon"], p: { color: "c", size: "n" } },
    ElevatedButton: { p: { onPressed: "fn", child: "w" }, req: ["onPressed", "child"] },
    TextButton: { p: { onPressed: "fn", child: "w" }, req: ["onPressed", "child"] },
    OutlinedButton: { p: { onPressed: "fn", child: "w" }, req: ["onPressed", "child"] },
    FloatingActionButton: { p: { onPressed: "fn", child: "w", tooltip: "s", backgroundColor: "c" }, req: ["onPressed"] },
    Checkbox: { p: { value: "b", onChanged: "fn" }, req: ["value", "onChanged"] },
    Divider: { p: { height: "n", thickness: "n", color: "c" } },
    "EdgeInsets.all": { pos: ["n"], p: {} },
    "EdgeInsets.symmetric": { p: { horizontal: "n", vertical: "n" } },
    "EdgeInsets.only": { p: { left: "n", top: "n", right: "n", bottom: "n" } },
    "EdgeInsets.fromLTRB": { pos: ["n", "n", "n", "n"], p: {} },
    Color: { pos: ["n"], p: {} },
  };
  const TYPE_NAME = { w: "Widget?", ws: "List<Widget>", n: "double?", int: "int?", s: "String", c: "Color?", fn: "void Function()?", b: "bool?", ei: "EdgeInsetsGeometry", ts: "TextStyle?", fw: "FontWeight?", maa: "MainAxisAlignment", caa: "CrossAxisAlignment", icon: "IconData?", mas: "MainAxisSize", ta: "TextAlign?", al: "AlignmentGeometry?" };
  const ENUMS = { fw: "FontWeight", maa: "MainAxisAlignment", caa: "CrossAxisAlignment", mas: "MainAxisSize", ta: "TextAlign", al: "Alignment", icon: "Icons" };
  const isWidget = (n) => n.k === "call" && own(W, n.name) && !/^(EdgeInsets\.|TextStyle$|Color$)/.test(n.name);
  function argType(n) {
    if (n.k === "str") return "String"; if (n.k === "num") return Number.isInteger(n.v) ? "int" : "double"; if (n.k === "bool") return "bool"; if (n.k === "null") return "Null";
    if (n.k === "list") return "List"; if (n.k === "fn") return "Function"; if (n.k === "ref") return n.v.split(".")[0];
    return n.name.split(".")[0];
  }
  const UNKNOWN = "Бұл үлгіде айнымалы жоқ: мәнді не функцияны осы жердің өзіне жаз, мысалы 'Су ішу' не () {}.";
  const NO_SHADE = /^(black|white|transparent)/;
  function checkTree(n) {   // компиляция кезеңі: виджет атауы, параметрлер, міндетті аргументтер, типтер
    if (n.k === "list") { n.v.forEach(checkTree); return; }
    if (n.k === "ref") {
      const [cls, name, sub] = n.v.split(".");
      const known = { Colors: (x) => own(MCOL, x), Icons: (x) => own(ICONS, x), FontWeight: (x) => own(FW, x), MainAxisAlignment: (x) => own(MAA, x), CrossAxisAlignment: (x) => own(CAA, x), MainAxisSize: (x) => x === "min" || x === "max", TextAlign: (x) => ["left", "right", "center", "start", "end"].includes(x), Alignment: (x) => own(ALI, x) };
      const ok = own(known, cls) ? known[cls] : null;
      if (!ok) throw new FlutterError(`${n.at.line}:${n.at.col}: Undefined name '${cls}'.`, "compile", UNKNOWN);
      if (!name || !ok(name)) throw new FlutterError(`${n.at.line}:${n.at.col}: The getter '${name}' isn't defined for the type '${cls}'.`, "compile", cls === "Icons" ? "Бұл үлгіде белгішелердің шағын жиыны бар: add, check, water_drop, directions_run, menu_book, star, settings..." : cls === "Colors" ? `Бұл үлгідегі түстер: ${Object.keys(MCOL).slice(0, 19).join(", ")}...` : "");
      if (sub && !(cls === "Colors" && !NO_SHADE.test(name) && /^shade(50|[1-9]00)$/.test(sub))) throw new FlutterError(`${n.at.line}:${n.at.col}: The getter '${sub}' isn't defined for the type '${cls === "Colors" ? NO_SHADE.test(name) ? "Color" : "MaterialColor" : cls}'.`, "compile", cls === "Colors" ? "Реңктер: shade50, shade100, shade200 ... shade900. Ақ пен қараның реңкі жоқ." : "");
      return;
    }
    if (n.k !== "call") return;
    const spec = own(W, n.name) ? W[n.name] : null;
    if (!spec) throw new FlutterError(`${n.at.line}:${n.at.col}: The method '${n.name}' isn't defined.`, "compile", `Атауды тексер: Flutter-де бас әріп маңызды (Text, ListTile). Бұл үлгі ${Object.keys(W).length - 6} виджетті таниды: ${Object.keys(W).filter((x) => isWidget({ k: "call", name: x })).join(", ")}.`);
    const posSpec = spec.pos || [];
    if (n.pos.length !== posSpec.length) throw new FlutterError(`${n.at.line}:${n.at.col}: ${posSpec.length} positional argument(s) expected, but ${n.pos.length} found.`, "compile",
      n.name === "Text" ? "Text-тің бірінші аргументі - мәтіннің өзі: Text('Су ішу')." : posSpec.length ? "" : "Бұл виджеттің аргументтері аталған болуы керек: child: ..., children: [...].");
    for (const [name, a] of Object.entries(n.named)) if (!own(spec.p, name)) throw new FlutterError(`${a.nameAt.line}:${a.nameAt.col}: The named parameter '${name}' isn't defined.`, "compile", Object.keys(spec.p).length ? `${n.name}: бұл үлгідегі параметрлер - ${Object.keys(spec.p).join(", ")}. Flutter-де олардан көп: атауын құжаттамадан тексер.` : "");
    for (const r of spec.req || []) if (!(r in n.named)) throw new FlutterError(`${n.at.line}:${n.at.col}: The named parameter '${r}' is required, but there's no corresponding argument.`, "compile",
      r === "onChanged" || r === "onPressed" ? `${r}: null - батырма өшірулі; жұмыс істеуі үшін функция бер: ${r}: (v) {} не () {}.` : "");
    const want = (a, t, label) => {
      const at = argType(a), bad = (exp) => new FlutterError(`${a.at ? a.at.line + ":" + a.at.col : n.at.line + ":" + n.at.col}: The argument type '${at}' can't be assigned to the parameter type '${exp}'.`, "compile", label ? `${label} параметрі: ${exp}` : "");
      if (a.k === "ref" && !/^(Colors|Icons|FontWeight|MainAxisAlignment|CrossAxisAlignment|MainAxisSize|TextAlign|Alignment)\./.test(a.v)) checkTree(a);   // белгісіз атау: типінен бұрын соны айтамыз
      if (a.k === "null" && !["ws", "s", "maa", "caa", "mas"].includes(t) && !(t === "ei" && n.name === "Padding")) return;
      const alien = (x) => { if (x.k === "call" && !own(W, x.name)) checkTree(x); };   // Wrap(...) сияқты: үлгі танымайтын виджетті типке дейін айтамыз
      if (t === "w") { alien(a); if (!isWidget(a)) throw bad("Widget?"); }
      if (t === "ws") { if (a.k !== "list") throw bad("List<Widget>"); a.v.forEach((x) => { alien(x); if (!isWidget(x)) throw new FlutterError(`${x.at ? x.at.line + ":" + x.at.col : ""}: The element type '${argType(x)}' can't be assigned to the list type 'Widget'.`, "compile", "children тізімінде тек виджеттер болады: Text('...') сияқты."); }); }
      if (t === "n" && a.k !== "num") throw bad("double?");
      if (t === "int" && !(a.k === "num" && Number.isInteger(a.v))) throw bad("int?");
      if (t === "s" && a.k !== "str") throw bad("String");
      if (t === "b" && a.k !== "bool") throw bad("bool?");
      if (t === "fn" && a.k !== "fn") throw bad("void Function()?");
      if (t === "c" && !((a.k === "ref" && a.v.startsWith("Colors.")) || (a.k === "call" && a.name === "Color"))) throw bad("Color?");
      if (t === "ei" && !(a.k === "call" && a.name.startsWith("EdgeInsets."))) throw bad("EdgeInsetsGeometry");
      if (t === "ts" && !(a.k === "call" && a.name === "TextStyle")) throw bad("TextStyle?");
      if (own(ENUMS, t) && !(a.k === "ref" && a.v.startsWith(ENUMS[t] + "."))) throw bad(TYPE_NAME[t]);
    };
    n.pos.forEach((a, i) => { want(a, posSpec[i]); checkTree(a); });
    for (const [name, a] of Object.entries(n.named)) { want(a, spec.p[name], name); checkTree(a); }
  }
  const colorOf = (a) => {
    if (!a || a.k === "null") return null;
    if (a.k === "ref") { const [, c, sh] = a.v.split("."); const base = MCOL[c]; if (!sh || !base.startsWith("#")) return base; const lv = +sh.slice(5), f = lv <= 500 ? (500 - lv) / 500 * 0.85 : -(lv - 500) / 400 * 0.5; return mix(base, f); }
    const v = a.pos[0].v >>> 0, al = ((v >>> 24) & 255) / 255; return `rgba(${(v >>> 16) & 255},${(v >>> 8) & 255},${v & 255},${al.toFixed(3)})`;
  };
  function mix(hex, f) {   // f > 0 - ақшылдау, f < 0 - қоюлау (shade100..shade900 шамамен)
    const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => Math.round(f > 0 ? x + (255 - x) * f : x * (1 + f)));
    return `rgb(${c.join(",")})`;
  }
  const edge = (a) => {
    if (!a || a.k === "null") return [0, 0, 0, 0];
    const nm = (k) => (a.named[k] ? a.named[k].v : 0);
    if (a.name === "EdgeInsets.all") return Array(4).fill(a.pos[0].v);
    if (a.name === "EdgeInsets.symmetric") return [nm("vertical"), nm("horizontal"), nm("vertical"), nm("horizontal")];
    if (a.name === "EdgeInsets.only") return [nm("top"), nm("right"), nm("bottom"), nm("left")];
    return [a.pos[1].v, a.pos[2].v, a.pos[3].v, a.pos[0].v];
  };
  const isFn = (a) => !!a && a.k === "fn";
  const numOf = (a, d) => (a && a.k === "num" ? a.v : d);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const loose = (c) => ({ w0: 0, w1: c.w1, h0: 0, h1: c.h1 });
  const deflate = (c, [t, r, b, l]) => ({ w0: Math.max(0, c.w0 - l - r), w1: Math.max(0, c.w1 - l - r), h0: Math.max(0, c.h0 - t - b), h1: Math.max(0, c.h1 - t - b) });
  const most = (hi, own0) => (isFinite(hi) ? hi : own0);   // шек бар болса, бар орын; шексіз болса, баласының өлшемі
  // Flutter хабарындағы сан: 10-нан үлкені бүтін, 1-ден үлкені ондық үлеспен
  const pixels = (v) => (v > 10 ? v.toFixed(0) : v > 1 ? v.toFixed(1) : v.toPrecision(3));
  /* Орналасу Flutter ережесімен есептеледі: шектеу (c: w0-w1 ені, h0-h1 биіктігі) төмен түседі, өлшем жоғары қайтады, орнын ата-ана береді.
     Әр виджет дәл өлшемімен абсолют орналасады, сондықтан overflow саны браузердің flex ережесіне тәуелді емес. */
  function layout(n, c, ctx) {
    const A = n.named || {}, info = ctx.info, has = (a) => !!a && a.k !== "null";
    const runtime = (msg, hint) => { throw new FlutterError(msg, "runtime", hint); };
    const sub = (x, cc, more) => layout(x, cc, Object.assign({}, ctx, { flex: false }, more));
    const box = (cls, w, hh) => {
      const e = el("div", cls); w = clamp(w, c.w0, c.w1); hh = clamp(hh, c.h0, c.h1);
      Object.assign(e.style, { position: "absolute", left: "0", top: "0", margin: "0", padding: "0", minWidth: "0", minHeight: "0", boxSizing: "border-box", width: w + "px", height: hh + "px" });
      return { e, w, h: hh };
    };
    const put = (p, ch, x, y) => { ch.e.style.left = x + "px"; ch.e.style.top = y + "px"; p.e.appendChild(ch.e); return p; };
    if ((n.name === "Expanded" || n.name === "Spacer") && !ctx.flex)
      runtime("Incorrect use of ParentDataWidget. Expanded widgets must be placed directly inside Flex widgets (Row, Column).", "Expanded тек Row не Column-ның тікелей баласы бола алады.");
    for (const k of ["width", "height"]) if (numOf(A[k], 0) < 0) runtime(`BoxConstraints has a negative minimum ${k}.`, "Өлшем 0-ден кем болмайды.");
    for (const k of ["padding", "margin"]) if (edge(A[k]).some((v) => !(v >= 0 && isFinite(v)))) runtime(`Failed assertion: '${k}.isNonNegative': is not true.`, "EdgeInsets ішіндегі шегініс 0-ден кем не шексіз болмайды.");
    const bounded = (cc) => { for (const [k, t] of [["w0", "width"], ["h0", "height"]]) if (cc[k] === Infinity) runtime(`BoxConstraints forces an infinite ${t}.`, "Мұнда орынның шегі жоқ, сондықтан «бар орынды ал» деген өлшем шексіз болып кетті: нақты сан бер не Expanded қолдан."); return cc; };
    const tighten = () => {   // width/height ата-ананың шегінен шыға алмайды: Expanded ішінде width: 160 ештеңе өзгертпейді
      const cc = { w0: c.w0, w1: c.w1, h0: c.h0, h1: c.h1 }, w = numOf(A.width), hh = numOf(A.height);
      if (w !== undefined) cc.w0 = cc.w1 = clamp(w, c.w0, c.w1);
      if (hh !== undefined) cc.h0 = cc.h1 = clamp(hh, c.h0, c.h1);
      return bounded(cc);
    };
    switch (n.name) {
      case "Scaffold": {
        if (!isFinite(c.w1) || !isFinite(c.h1)) runtime(`BoxConstraints forces an infinite ${isFinite(c.w1) ? "height" : "width"}.`, "Scaffold - бүкіл экранның қаңқасы: ол түбірде тұрады.");
        const p = box("fx-scaffold", c.w1, c.h1), bar = has(A.appBar) ? sub(A.appBar, { w0: p.w, w1: p.w, h0: 0, h1: Infinity }) : null, top = bar ? bar.h : 0;
        if (A.backgroundColor) p.e.style.background = colorOf(A.backgroundColor);
        const body = box("fx-body", p.w, p.h - top);
        body.e.style.height = p.h - top + "px";
        if (has(A.body)) put(body, sub(A.body, { w0: 0, w1: p.w, h0: 0, h1: p.h - top }), 0, 0);
        put(p, body, 0, top); if (bar) put(p, bar, 0, 0);
        if (has(A.floatingActionButton)) { const f = sub(A.floatingActionButton, { w0: 0, w1: p.w, h0: 0, h1: p.h }); put(p, f, p.w - f.w - 16, p.h - f.h - 16); }
        return p;
      }
      case "AppBar": {
        if (!isFinite(c.w1)) runtime("BoxConstraints forces an infinite width.", "AppBar-ды Scaffold-тың appBar параметріне бер.");
        const p = box("fx-appbar", c.w1, 56), ts = { size: 22, line: 1 };
        if (A.backgroundColor) p.e.style.background = colorOf(A.backgroundColor);
        if (has(A.foregroundColor)) { p.e.style.color = colorOf(A.foregroundColor); }
        info.appBarTitle = info.appBarTitle || has(A.title);
        if (has(A.title)) { const t = sub(A.title, { w0: 0, w1: Math.max(0, p.w - 32), h0: 0, h1: p.h }, { ts }); put(p, t, A.centerTitle && A.centerTitle.v ? (p.w - t.w) / 2 : 16, (p.h - t.h) / 2); }
        return p;
      }
      case "Text": {
        const ts = ctx.ts || {}, s = A.style && A.style.k === "call" ? A.style.named : {}, size = clamp(numOf(s.fontSize, ts.size || 14), 0, 1000), lh = Math.round(size * 1.43), max = numOf(A.maxLines, ts.line || 0);
        const e = el("span", "fx-txt", n.pos[0].v), w = (v) => { e.style.width = v; return Math.ceil(parseFloat(getComputedStyle(e).width) || 0); };
        Object.assign(e.style, { position: "absolute", left: "0", top: "0", fontSize: size + "px", lineHeight: lh + "px", fontWeight: has(s.fontWeight) ? FW[s.fontWeight.v.split(".")[1]] : ts.weight || 400, whiteSpace: "pre" });
        if (has(s.color)) e.style.color = colorOf(s.color); else if (ts.color) e.style.color = ts.color;
        if (has(A.textAlign)) e.style.textAlign = A.textAlign.v.split(".")[1];
        ctx.host.appendChild(e);
        const wide = clamp(w("max-content"), c.w0, c.w1);
        e.style.width = wide + "px"; e.style.whiteSpace = "pre-wrap";
        let hh = Math.round(parseFloat(getComputedStyle(e).height) || lh);
        if (max > 0 && hh > max * lh) { hh = max * lh; e.style.overflow = "hidden"; }
        hh = clamp(hh, c.h0, c.h1); e.style.height = hh + "px";
        return { e, w: wide, h: hh };
      }
      case "Column": case "Row": {
        const row = n.name === "Row", M = row ? c.w1 : c.h1, X = row ? c.h1 : c.w1, kids = A.children && A.children.k === "list" ? A.children.v : [];
        const maa = A.mainAxisAlignment ? A.mainAxisAlignment.v.split(".")[1] : "start", caa = A.crossAxisAlignment ? A.crossAxisAlignment.v.split(".")[1] : "center";
        const flexOf = (k) => (k.name === "Expanded" || k.name === "Spacer" ? numOf(k.named.flex, 1) : 0), isFlex = (k) => flexOf(k) > 0, sum = kids.filter(isFlex).reduce((s, k) => s + flexOf(k), 0);
        if (kids.some(isFlex) && !isFinite(M)) runtime(`RenderFlex children have non-zero flex but incoming ${row ? "width" : "height"} constraints are unbounded.`, "Expanded қалған орынды алады, ал мұнда орынның шегі жоқ: сыртқы Row, Column не ListView өлшем бермей тұр. Сыртқы виджетті де Expanded-ке ора не Expanded-ті алып таста.");
        const con = (m0, m1) => { const x0 = caa === "stretch" ? X : 0; return bounded(row ? { w0: m0, w1: m1, h0: x0, h1: X } : { w0: x0, w1: X, h0: m0, h1: m1 }); };
        const out = [], main = (r) => (row ? r.w : r.h), cross = (r) => (row ? r.h : r.w);
        kids.forEach((k, i) => { if (!isFlex(k)) out[i] = layout(k, con(0, Infinity), Object.assign({}, ctx, { flex: true })); });
        const free = Math.max(0, M - out.reduce((s, r) => s + main(r), 0));   // Expanded тек қалған орынды бөліседі
        kids.forEach((k, i) => { if (isFlex(k)) { const m = free * flexOf(k) / sum; out[i] = layout(k, con(m, m), Object.assign({}, ctx, { flex: true })); } });
        const all = out.reduce((s, r) => s + main(r), 0), wideX = out.reduce((s, r) => Math.max(s, cross(r)), 0);
        const full = isFinite(M) && !(A.mainAxisSize && A.mainAxisSize.v === "MainAxisSize.min") ? M : all;
        const p = box(row ? "fx-row" : "fx-col", row ? full : wideX, row ? wideX : full), size = main(p), rest = Math.max(0, size - all), g = out.length;
        const [lead, gap] = { start: [0, 0], end: [rest, 0], center: [rest / 2, 0], spaceBetween: [0, g > 1 ? rest / (g - 1) : 0], spaceAround: [g ? rest / g / 2 : 0, g ? rest / g : 0], spaceEvenly: [rest / (g + 1), rest / (g + 1)] }[maa];
        let at = lead;
        out.forEach((r) => { const x = caa === "end" ? cross(p) - cross(r) : caa === "center" ? (cross(p) - cross(r)) / 2 : 0; put(p, r, row ? at : x, row ? x : at); at += main(r) + gap; });
        if (all - size > 1e-3) {
          const px = all - size, s = el("span", "mb-ovf " + (row ? "mb-ovf-r" : "mb-ovf-b"));
          s.title = `${row ? "RIGHT" : "BOTTOM"} OVERFLOWED BY ${pixels(px)} PIXELS`; p.e.appendChild(s); info.overs.push({ row, px });
        }
        return p;
      }
      case "Expanded": return sub(A.child, c);
      case "Spacer": return box("fx-exp", c.w0, c.h0);
      case "Center": {
        const r = has(A.child) ? sub(A.child, loose(c)) : { e: null, w: 0, h: 0 }, p = box("fx-center", most(c.w1, r.w), most(c.h1, r.h));
        return r.e ? put(p, r, (p.w - r.w) / 2, (p.h - r.h) / 2) : p;
      }
      case "Padding": {
        const m = edge(A.padding), r = has(A.child) ? sub(A.child, deflate(c, m)) : { e: null, w: 0, h: 0 }, p = box("fx-box", r.w + m[1] + m[3], r.h + m[0] + m[2]);
        return r.e ? put(p, r, m[3], m[0]) : p;
      }
      case "SizedBox": {
        const cc = tighten();
        if (!has(A.child)) return box("fx-box", cc.w0, cc.h0);
        const r = sub(A.child, cc); return put(box("fx-box", r.w, r.h), r, 0, 0);
      }
      case "Container": {   // шеті (margin) -> өлшемі -> түсі -> ішкі шегінісі (padding) -> alignment -> баласы
        const mg = edge(A.margin), pd = edge(A.padding), o = c; c = deflate(o, mg);
        const cc = tighten(), al = has(A.alignment) ? ALI[A.alignment.v.split(".")[1]] : null, ic = deflate(cc, pd), r = has(A.child) ? sub(A.child, al ? loose(ic) : ic) : null;
        const iw = !r || al ? most(ic.w1, r ? r.w : 0) : r.w, ih = !r || al ? most(ic.h1, r ? r.h : 0) : r.h;   // бос не alignment берілген Container бар орынды алады
        const p = box("fx-box", iw + pd[1] + pd[3], ih + pd[0] + pd[2]);
        if (has(A.color)) p.e.style.background = colorOf(A.color);
        if (r) { const [fx, fy] = al || [0, 0]; put(p, r, pd[3] + (p.w - pd[1] - pd[3] - r.w) * fx, pd[0] + (p.h - pd[0] - pd[2] - r.h) * fy); }
        if (!mg.some(Boolean)) return p;
        c = o; return put(box("fx-out", p.w + mg[1] + mg[3], p.h + mg[0] + mg[2]), p, mg[3], mg[0]);
      }
      case "Card": {
        const mg = A.margin ? edge(A.margin) : [4, 4, 4, 4], o = c, ic = deflate(o, mg), r = has(A.child) ? sub(A.child, ic) : null;
        c = ic; const p = box("fx-card", r ? r.w : ic.w0, r ? r.h : ic.h0);
        if (has(A.color)) p.e.style.background = colorOf(A.color);
        if (r) put(p, r, 0, 0);
        c = o; return put(box("fx-out", p.w + mg[1] + mg[3], p.h + mg[0] + mg[2]), p, mg[3], mg[0]);
      }
      case "ListTile": {
        if (!isFinite(c.w1)) runtime("BoxConstraints forces an infinite width.", "ListTile Row ішінде шексіз ен алды: оны Expanded-ке ора не Row-дан шығар.");
        info.tiles.push(n);
        const W0 = c.w1, side = (x) => (has(x) ? sub(x, { w0: 0, w1: W0, h0: 0, h1: Infinity }) : null), L = side(A.leading), R = side(A.trailing);
        const tooWide = (t) => runtime(`${t} widget consumes the entire tile width (including ListTile.contentPadding).`, `${t.toLowerCase()} ішіндегі Row бар енді алып қойды: оған mainAxisSize: MainAxisSize.min бер.`);
        if (L && L.w >= W0 - 40) tooWide("Leading"); if (R && R.w >= W0 - 40) tooWide("Trailing");
        const lw = L ? Math.max(24, L.w) : 0, x = 16 + (L ? lw + 16 : 0), mw = Math.max(0, W0 - x - (R ? R.w + 16 : 0) - 24), txt = (a, ts) => (has(a) ? sub(a, { w0: 0, w1: mw, h0: 0, h1: Infinity }, { ts }) : null);
        const t1 = txt(A.title, { size: 16 }), t2 = txt(A.subtitle, { size: 14, color: "#49454f" }), th = (t1 ? t1.h : 0) + (t2 ? t2.h : 0);
        const p = box("fx-tile", W0, Math.max(t2 ? 72 : 56, th + 16, L ? L.h : 0, R ? R.h : 0));
        if (L) put(p, L, 16 + (lw - L.w) / 2, (p.h - L.h) / 2);
        if (t1) put(p, t1, x, (p.h - th) / 2);
        if (t2) put(p, t2, x, (p.h - th) / 2 + (t1 ? t1.h : 0));
        if (R) put(p, R, p.w - 24 - R.w, (p.h - R.h) / 2);
        return p;
      }
      case "ListView": {
        if (!isFinite(c.h1)) runtime("Vertical viewport was given unbounded height.", "ListView-ға биіктік шегі берілмеді: оны Expanded(child: ListView(...)) етіп ора.");
        if (!isFinite(c.w1)) runtime("Vertical viewport was given unbounded width.", "ListView-ға ен шегі берілмеді: оны Expanded-ке ора.");
        const m = edge(A.padding), p = box("fx-list", c.w1, c.h1), iw = Math.max(0, p.w - m[1] - m[3]);
        let y = m[0];
        (A.children && A.children.k === "list" ? A.children.v : []).forEach((k) => { const r = sub(k, { w0: iw, w1: iw, h0: 0, h1: Infinity }); put(p, r, m[3], y); y += r.h; });
        if (m[2]) { const s = el("i"); s.style.cssText = `position:absolute;left:0;top:${y}px;width:1px;height:${m[2]}px`; p.e.appendChild(s); }
        return p;
      }
      case "Icon": {
        const z = numOf(A.size, 24), p = box("fx-icon", z, z);
        p.e.textContent = n.pos[0].k === "null" ? "" : ICONS[n.pos[0].v.split(".")[1]]; p.e.setAttribute("aria-hidden", "true"); p.e.style.fontSize = z * 0.85 + "px";
        if (has(A.color)) p.e.style.color = colorOf(A.color);
        return p;
      }
      case "ElevatedButton": case "TextButton": case "OutlinedButton": {   // көрінетін биіктігі 40, басу аумағы кемінде 48 dp
        const on = isFn(A.onPressed), pd = n.name === "TextButton" ? 12 : 24; if (on) info.actions++;
        const r = has(A.child) ? sub(A.child, deflate(loose(c), [0, pd, 0, pd]), { ts: { size: 14, weight: 500, color: on ? "#4338ca" : "#5f5d63" } }) : { e: null, w: 0, h: 0 };
        const out = box("fx-out", Math.max(64, r.w + 2 * pd), Math.max(48, r.h)), hh = c.h0 >= 40 ? out.h : Math.min(out.h, Math.max(40, r.h));
        const b = el("div", "fx-btn fx-" + n.name.replace("Button", "").toLowerCase() + (on ? "" : " is-off")), brd = n.name === "OutlinedButton" ? 1 : 0;
        b.style.cssText = `position:absolute;left:0;top:${(out.h - hh) / 2}px;width:${out.w}px;height:${hh}px;padding:0;min-height:0${on || n.name === "ElevatedButton" ? "" : ";background:none"}`;
        out.e.appendChild(b); if (r.e) put({ e: b }, r, (out.w - r.w) / 2 - brd, (hh - r.h) / 2 - brd);
        return out;
      }
      case "FloatingActionButton": {
        const on = isFn(A.onPressed); if (on) info.actions++;
        const p = box("fx-fab" + (on ? "" : " is-off"), 56, 56); if (has(A.backgroundColor)) p.e.style.background = colorOf(A.backgroundColor);
        const r = has(A.child) ? sub(A.child, { w0: 0, w1: p.w, h0: 0, h1: p.h }, { ts: { size: 14, weight: 500, color: on ? "#1b1b6e" : "#5f5d63" } }) : null;
        return r ? put(p, r, (p.w - r.w) / 2, (p.h - r.h) / 2) : p;
      }
      case "Checkbox": {
        const on = !!(A.value && A.value.v), p = box("fx-check" + (on ? " is-on" : "") + (isFn(A.onChanged) ? "" : " is-off"), 48, 48);
        p.e.appendChild(el("span", null, on ? "✓" : ""));
        return p;
      }
      case "Divider": { const p = box("fx-div", most(c.w1, 0), numOf(A.height, 16)); p.e.style.setProperty("--t", numOf(A.thickness, 1) + "px"); if (has(A.color)) p.e.style.setProperty("--dc", colorOf(A.color)); return p; }
      default: return runtime(`${n.name} мұнда виджет ретінде қолданылмайды.`);
    }
  }
  function runPhone(code, scr, W0, H0) {
    scr.textContent = "";
    scr.style.width = W0 + "px"; scr.style.height = H0 + "px";
    const info = { tiles: [], actions: 0, appBarTitle: false, overs: [] }, host = el("div");   // host: мәтіннің енін өлшейтін орын
    host.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;visibility:hidden";
    let tree, err = null;
    try {
      tree = parseFlutter(code);
      checkTree(tree);
      if (!isWidget(tree)) throw new FlutterError("Түбірде виджет болуы керек, мысалы Scaffold(...).", "compile");
      scr.appendChild(host);
      const full = { w0: 0, w1: W0, h0: 0, h1: H0 }, r = layout(tree, full, { info, host });
      host.remove();
      if (tree.name === "Scaffold") scr.appendChild(r.e); else { const s = el("div", "fx-scaffold"); s.appendChild(r.e); scr.appendChild(s); }
    } catch (e) {
      if (!(e instanceof FlutterError)) e = new FlutterError(e instanceof RangeError ? "Код тым терең: бірінің ішіне бірі салынған жақша көп." : String(e && e.message || e), "compile");
      err = e; info.overs = [];
      // Орналасу қатесі Flutter-де қызыл экран бермейді: виджет сызылмай қалады, хабары консольге шығады
      scr.textContent = ""; scr.appendChild(el("div", "fx-blank", e.kind === "runtime" ? "Экран сызылмады: орналасу қатесі. Хабары консольде." : "Код компиляцияланбады: консольді қара."));
    }
    return { tree, err, overs: info.overs, info, root: tree && tree.k === "call" ? tree : null };
  }
  T.phone = (root, h) => {
    const D = h.DATA, CH = D.checks || [];
    const old = obj(h.get("phone", null)), st = { code: typeof old.code === "string" ? old.code : D.start || "" };
    root.innerHTML = `<div class="mb-phone">
      <div class="mb-ed"><label class="mk-f"><span>Виджеттер ағашы (Dart)</span><textarea name="code" rows="24" spellcheck="false" autocapitalize="off" autocomplete="off" class="mb-mono"${MONO}></textarea></label>
        <div class="mk-row"><label class="mk-f mk-f-s"><span>Құрылғы</span><select name="dev"><option value="360">360 × 640 dp</option><option value="412">412 × 915 dp</option></select></label>
        <p class="mk-cta mk-f-b"><button type="button" class="btn" data-run>Іске қосу</button> <button type="button" class="btn secondary" data-reset>Бастапқы код</button></p></div>
        <div class="mb-con" data-con aria-live="polite"></div></div>
      <div class="mb-dev-c"><div class="mb-frame" data-fw><div class="mb-scr" data-scr></div></div><ul class="mk-tips" data-c aria-live="polite"></ul></div></div>
      <div class="mb-hidden" aria-hidden="true"><div class="mb-scr" data-scr2></div></div>`;
    const ta = root.querySelector("[name=code]"); ta.value = st.code;
    const rowOver = (r) => (r.err ? [] : r.overs.filter((o) => o.row));
    const flexOf = (c) => (c.name === "Expanded" ? (c.named.flex && c.named.flex.k === "num" ? c.named.flex.v : 1) : 0);
    const wideFirst = (n) => {   // Row ішінде бірінші Expanded қалғандарының әрқайсысынан екі есе үлкен
      if (!n || typeof n !== "object") return false;
      if (n.k === "list") return n.v.some(wideFirst);
      if (n.k !== "call") return false;
      const f = n.name === "Row" && n.named.children && n.named.children.k === "list" ? n.named.children.v.map(flexOf).filter(Boolean) : [];
      return (f.length >= 2 && f.slice(1).every((x) => f[0] === 2 * x)) || Object.values(n.named).some(wideFirst);
    };
    const tried = h.tries(root, "phone", [
      ["Қойындылардың енін өзгертіп, 360 dp экрандағы overflow хабарын дәл 30 пиксельге түсір.", (x) => rowOver(x.r360).some((o) => Math.round(o.px) === 30),
        "Хабардағы сан - балалардың жалпы ені мен экран енінің айырмасы. Оны кодқа қарап-ақ алдын ала есептеуге болады."],
      ["412 dp телефонда таза, ал 360 dp экранда сары-қара жолақ беретін қатар құр. Құрылғыны 412-ге қой.", (x) => x.dev === 412 && !x.r.err && !x.r.overs.length && rowOver(x.r360).length > 0,
        "Өз телефоныңда көрінбеген қате басқа экранда шығады: сондықтан макетті ең шағын енде тексереді."],
      ["Қатарды flex параметрімен бөл: бірінші қойынды қалған әр қойындыдан екі есе кең болсын.", (x) => !x.r.err && !x.r.overs.length && wideFirst(x.r.tree),
        "Орын flex сандарының қатынасымен бөлінеді, dp саны керек емес: сол қатынас кез келген экранда сақталады."],
    ]);
    ta.addEventListener("input", () => h.put("phone", Object.assign({}, obj(h.get("phone", {})), { code: ta.value })));   // іске қосылмаған түзету де бет жаңарғанда жоғалмайды
    const run = () => {
      const code = ta.value, dev = +root.querySelector("[name=dev]").value, H0 = dev === 360 ? 640 : 915;
      const scr = root.querySelector("[data-scr]"), fw = root.querySelector("[data-fw]");
      const r = runPhone(code, scr, dev, H0);
      const k = Math.min(1, (fw.parentElement.clientWidth || dev) / (dev + 24));
      fw.style.setProperty("--k", String(k)); fw.style.width = (dev + 24) * k + "px"; fw.style.height = (H0 + 24) * k + "px";
      const r360 = dev === 360 ? r : runPhone(code, root.querySelector("[data-scr2]"), 360, 640);
      const con = root.querySelector("[data-con]");
      const msgs = [];
      if (r.err) msgs.push([r.err.kind === "runtime" ? "Орындалу қатесі" : "Компиляция қатесі", r.err.message, r.err.hint]);
      r.overs.forEach((o) => msgs.push(["Орналасу қатесі", `A RenderFlex overflowed by ${pixels(o.px)} pixels on the ${o.row ? "right" : "bottom"}.`, o.row ? "Row балалары енге сыймады: тұрақты енді алып тастап, балаларды Expanded-ке ора." : "Column балаларының жалпы биіктігі сыймады: ұзын тізімді ListView-ға салып, Expanded-ке ора."]));
      con.innerHTML = msgs.length ? msgs.map(([t, m, hint]) => `<p class="is-no"><b>${h.esc(t)}</b></p><p class="mb-res mb-mono">${h.esc(m)}</p>${hint ? `<p class="mb-hint">${h.esc(hint)}</p>` : ""}`).join("") : '<p class="is-ok"><b>✓ Қате жоқ.</b></p>';
      const x = r360, tiles = x.err ? [] : x.info.tiles;
      const tileOk = (t) => t.named.trailing && t.named.trailing.k === "call" && t.named.trailing.name === "Checkbox" && isFn(t.named.trailing.named.onChanged);
      const res = {
        bar: !x.err && !!x.root && x.root.name === "Scaffold" && x.info.appBarTitle,
        tiles: tiles.length >= 3,
        boxes: tiles.length > 0 && tiles.every(tileOk),
        action: !x.err && x.info.actions > 0,
        fit: !x.err && x.overs.length === 0,
      };
      root.querySelector("[data-c]").innerHTML = checks(h, CH.map(([key, t]) => [t + " (360 dp)", !!res[key]]));
      const ok = CH.every(([key]) => res[key]);
      st.code = code;
      h.put("phone", { code, ok, res, tiles: tiles.length });
      tried({ dev, r, r360 });
    };
    root.querySelector("[data-run]").addEventListener("click", run);
    root.querySelector("[name=dev]").addEventListener("change", run);
    root.querySelector("[data-reset]").addEventListener("click", () => { ta.value = D.start || ""; run(); });
    ta.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); run(); } });
    run();
    // Қаріп кеш жүктелсе, мәтіннің ені өзгереді: сол кодты қайта өлшейміз
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => { if (ta.value === st.code) run(); });
  };

  // ================================================================ 8. Желі симуляторы
  function netSim(pol, prof, pi) {
    const [, , mean, jit, pFail, pHang] = prof, T0 = pol.timeout * 1000, rows = [];
    for (let i = 0; i < 10; i++) {
      let t = 0, out = null;
      for (let a = 0; a <= pol.retries; a++) {
        const rng = mulberry32(9001 + pi * 1000 + i * 10 + a), r = rng(), lat = Math.max(50, mean + (rng() * 2 - 1) * jit);
        let ok = false, dur;
        if (r < pFail) dur = prof[0] === "off" ? 50 : lat * 0.6;
        else if (r < pFail + pHang) dur = Infinity;
        else { ok = true; dur = lat; }
        if (T0 && dur > T0) { ok = false; dur = T0; }
        if (dur === Infinity) { out = { k: "hang", t: Infinity }; break; }
        t += dur;
        if (ok) { out = { k: "fresh", t }; break; }
        if (a < pol.retries) t += pol.backoff ? 500 * Math.pow(2, a) : 0;
      }
      if (!out) out = { k: "fail", t };
      // экранда не көрінді
      let show, bad = null;
      if (out.k === "hang") { show = pol.loading ? "мәңгі спиннер" : "мәңгі бос экран"; bad = "Мәңгі күту: timeout жоқ"; }
      else if (out.k === "fresh") show = "жаңа дерек";
      else if (pol.cache) { show = pol.banner ? "кэш + «желі жоқ» белгісі" : "кэш (ескертусіз)"; if (!pol.banner) bad = "Ескі дерек ескертусіз"; }
      else if (pol.error) show = "қате экраны + «Қайталау»";
      else { show = "бос экран"; bad = "Бос экран: қате күйі жоқ"; }
      if (!bad && out.t > 1000 && !pol.loading) bad = "Қатып қалған экран: 1 с-тан көп жүктелу белгісі жоқ";
      rows.push({ i, k: out.k, t: out.t, show, bad });
    }
    return rows;
  }
  T.net = (root, h) => {
    const profs = h.DATA.profiles || [];
    root.innerHTML = `<div class="mk-row">
        <label class="mk-f mk-f-s"><span>Timeout</span><select name="timeout"><option value="0">жоқ</option><option value="2">2 с</option><option value="5">5 с</option><option value="8">8 с</option><option value="15">15 с</option></select></label>
        <label class="mk-f mk-f-s"><span>Қайталау саны</span><select name="retries"><option>0</option><option>1</option><option>2</option><option>3</option></select></label></div>
      <p class="mb-pol"><label class="mk-chk"><input type="checkbox" name="backoff"> <span>Қайталау алдында өсетін кідіріс (0,5 с, 1 с, 2 с)</span></label>
        <label class="mk-chk"><input type="checkbox" name="loading"> <span>Жүктелу индикаторы</span></label>
        <label class="mk-chk"><input type="checkbox" name="error"> <span>Қате экраны және «Қайталау» батырмасы</span></label>
        <label class="mk-chk"><input type="checkbox" name="cache"> <span>Кэш: соңғы сәтті жауап құрылғыда</span></label>
        <label class="mk-chk"><input type="checkbox" name="banner"> <span>Кэш көрсетілгенде «Желі жоқ, дерек ескі» белгісі</span></label></p>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Желі профильдері бойынша нәтиже"><table class="mk-tab mb-net mk-cards"><thead><tr><th>Желі</th><th>10 сұраныс</th><th>Жаңа дерек</th><th>Орташа күту</th><th>Ең ұзақ</th><th>Жаман нәтиже</th></tr></thead><tbody data-t></tbody></table></div>
      <p class="mb-leg">${[["fresh", "✓", "жаңа дерек"], ["cache", "⟳", "кэш, ескертумен"], ["err", "!", "қате экраны"], ["bad", "✗", "жаман нәтиже"]].map(([c, i, t]) => `<span style="white-space:nowrap"><span class="mb-o mb-${c}">${i}</span> ${t}</span>`).join("")}</p>
      <p class="mk-note" data-n aria-live="polite"></p><ul class="mk-tips" data-c aria-live="polite"></ul>
      <details class="pro-ans"><summary>Осы саясаттың Dart коды</summary><pre class="pro-code"><code data-code></code></pre></details>`;
    const tried = h.tries(root, "net", [
      ["Қайталау саны 0 күйінде қалсын. Баяу 3G-дегі сұраныстардың көбін үзіп тастайтын timeout мәнін тап.", (x) => x.pol.retries === 0 && x.g3 < 5,
        "Сервер жауап беруге дайын еді, қосымша күтпеді: шек желінің орташа жауабынан қысқа болса, ол қорғамайды, кедергі болады."],
      ["Кэшті мүлде қоспай, төрт желінің бәрінде жаман нәтижені 0-ге жеткіз.", (x) => x.bad === 0 && !x.pol.cache,
        "Дерек келмегені әлі жаман нәтиже емес. Жаманы - адамға ештеңе айтпау: анық қате экраны да адал жауап."],
      ["Баяу 3G мен тұрақсыз желіде жаңа дерек кемінде 8 болсын, ал ең ұзақ күту 7 секундтан аспасын.", (x) => x.g3 >= 8 && x.fl >= 8 && x.mx <= 7000,
        "Ілініп қалған бір сұраныс бүкіл timeout-ты жеп қояды. Шекті қысқарту мен қайталау бірге жүргенде ғана екі мақсат та орындалады."],
    ]);
    h.fillForm(root, Object.assign({ timeout: "0", retries: "0" }, obj(obj(h.get("net", {})).policy)));
    root.querySelectorAll("select").forEach((f) => { if (f.selectedIndex < 0) f.selectedIndex = 0; });
    const draw = () => {
      const v = h.readForm(root), pol = { timeout: +v.timeout, retries: +v.retries, backoff: !!v.backoff, loading: !!v.loading, error: !!v.error, cache: !!v.cache, banner: !!v.banner };
      let badAll = 0, g3 = 0, fl = 0, top = [-1, ""]; const kinds = {};
      root.querySelector("[data-t]").innerHTML = profs.map((p, pi) => {
        const rows = netSim(pol, p, pi), fresh = rows.filter((r) => r.k === "fresh"), done = rows.filter((r) => isFinite(r.t) && r.k !== "hang");
        const bad = rows.filter((r) => r.bad); badAll += bad.length; bad.forEach((r) => { kinds[r.bad] = (kinds[r.bad] || 0) + 1; });
        if (p[0] === "g3") g3 = fresh.length; if (p[0] === "flaky") fl = fresh.length;
        const avg = done.length ? done.reduce((s, r) => s + r.t, 0) / done.length : 0, mx = rows.some((r) => !isFinite(r.t)) ? Infinity : Math.max(0, ...rows.map((r) => r.t));
        if (mx > top[0]) top = [mx, p[1]];
        const cell = (r) => { const c = r.bad ? "mb-bad" : r.k === "fresh" ? "mb-fresh" : r.show.startsWith("кэш") ? "mb-cache" : "mb-err"; return `<span class="mb-o ${c}" title="${h.esc(`${r.i + 1}: ${r.show}${isFinite(r.t) ? ", " + r1(r.t / 1000) + " с" : ""}${r.bad ? " - " + r.bad : ""}`)}">${{ "mb-bad": "✗", "mb-fresh": "✓", "mb-cache": "⟳", "mb-err": "!" }[c]}</span>`; };
        return `<tr><th scope="row">${h.esc(p[1])}</th><td class="mb-cells">${rows.map(cell).join("")}</td><td>${fresh.length} / 10</td><td>${done.length ? r1(avg / 1000) + " с" : "-"}</td><td>${isFinite(mx) ? r1(mx / 1000) + " с" : "∞"}</td><td class="${bad.length ? "is-no" : "is-ok"}">${bad.length ? "✗ " + bad.length : "✓ 0"}</td></tr>`;
      }).join("");
      const say = [isFinite(top[0]) ? `Ең ұзақ күту: ${r1(top[0] / 1000)} с (${top[1]}).` : `${top[1]}: кей сұраныс жауапсыз ілініп қалды, күтудің шегі жоқ. Орташа күтуге ондай сұраныс кірмейді.`];
      if (pol.backoff && !pol.retries) say.push("Кідіріс қайталау саны 0 болғанда ештеңе өзгертпейді.");
      if (pol.banner && !pol.cache) say.push("«Желі жоқ, дерек ескі» белгісі кэшсіз көрінбейді: көрсететін ескі дерек жоқ.");
      if (pol.cache && pol.error) say.push("Бұл үлгіде кэш бар болса, қате экранының орнына ескі дерек көрсетіледі.");
      root.querySelector("[data-n]").textContent = say.join(" ");
      const list = Object.entries(kinds).map(([t, n]) => [`${t} (${n} сұраныс)`, false]);
      list.push([`Баяу 3G-де жаңа дерек: ${g3} / 10 (керегі кемінде 8)`, g3 >= 8, "Timeout тым қысқа болса, баяу желіде сұраныс үзіле береді."]);
      list.push([`Тұрақсыз желіде жаңа дерек: ${fl} / 10 (керегі кемінде 8)`, fl >= 8, "Уақытша қатеге қайталау көмектеседі."]);
      list.unshift([`Төрт желідегі жаман нәтиже: ${badAll} (керегі 0)`, badAll === 0, ""]);
      root.querySelector("[data-c]").innerHTML = checks(h, list);
      root.querySelector("[data-code]").textContent = `Future<List<Habit>> load() async {\n  for (var i = 0; ; i++) {\n    try {\n      final res = await http.get(uri)${pol.timeout ? `.timeout(const Duration(seconds: ${pol.timeout}))` : ""};\n`
        + `      if (res.statusCode != 200) throw Exception('HTTP \${res.statusCode}');\n      final habits = parseHabits(res.body);${pol.cache ? "\n      await cache.save(res.body);" : ""}\n      return habits;\n    } catch (e) {\n      if (i >= ${pol.retries}) ${pol.cache ? "return cache.load(); // экранда: " + (pol.banner ? "«Желі жоқ, дерек ескі» белгісі" : "ЕСКЕРТУ ЖОҚ") : "rethrow; // экранда: " + (pol.error ? "қате және «Қайталау»" : "ЕШТЕҢЕ ЖОҚ")};\n`
        + `${pol.backoff ? "      await Future.delayed(Duration(milliseconds: 500 * (1 << i)));\n" : ""}    }\n  }\n}\n// Жүктелу индикаторы: ${pol.loading ? "бар" : "ЖОҚ"}`;
      h.put("net", { policy: v, ok: badAll === 0 && g3 >= 8 && fl >= 8, bad: badAll, g3, flaky: fl });
      tried({ pol, bad: badAll, g3, fl, mx: top[0] });
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 9. Мутанттарды ұста
  const uniqPast = (o) => new Set(o.filter((x) => x <= 0));
  const countBack = (s, d) => { let c = 0; while (s.has(d)) { c++; d--; } return c; };
  const STREAK = {
    ok: (o) => { const s = uniqPast(o); return s.has(0) ? countBack(s, 0) : s.has(-1) ? countBack(s, -1) : 0; },
    m1: (o) => { const s = uniqPast(o); return s.has(0) ? countBack(s, 0) : 0; },
    m2: (o) => { const s = uniqPast(o), st0 = s.has(0) ? 0 : s.has(-1) ? -1 : null; if (st0 === null) return 0; const n = countBack(s, st0); return o.filter((x) => x <= st0 && x > st0 - n).length; },
    m3: (o) => { const s = uniqPast(o); let d = s.has(0) ? 0 : s.has(-1) ? -1 : null, c = 0; if (d === null) return 0; for (;;) { if (s.has(d)) { c++; d--; } else if (s.has(d - 1)) d--; else break; } return c; },
    m4: (o) => { if (!o.length) return 0; const s = new Set(o); return countBack(s, Math.max(...o)); },
    m5: (o) => { if (!o.length) throw new Error("StateError: Bad state: No element"); return STREAK.ok(o); },
  };
  const okDay = (x) => Number.isInteger(x) && x >= -60 && x <= 30;
  const parseOffs = (t) => { const s = String(t || "").replace(/[−–]/g, "-").trim(); if (!s) return []; const a = s.split(/[\s,;]+/).filter(Boolean).map(Number); return a.every(okDay) ? a : null; };
  T.streak = (root, h) => {
    const mut = h.DATA.mutants || [];
    const old = obj(h.get("streak", null)).tests, st = { tests: (Array.isArray(old) ? old : []).filter((t) => t && Array.isArray(t.offs) && t.offs.every(okDay) && Number.isInteger(t.exp)).slice(0, 20) };
    root.innerHTML = `<form data-f class="mk-row">${h.field("offs", "Белгіленген күндер: 0 - бүгін, -1 - кеше (бос қалса - бос тізім)", "0, -1, -2")}
        ${h.field("exp", "Спецификация бойынша streak", "3", "number")}<p class="mk-f-b"><button class="btn" type="submit">Тест қосу</button> <button class="btn secondary" type="button" data-ex>Мысалды толтыру</button></p></form>
      <p data-msg aria-live="polite"></p><p class="mk-big" data-n aria-live="polite"></p>
      <div class="mk-grid2"><div><h3>Тесттер</h3><ol class="mb-tests" data-l></ol></div>
        <div class="mk-out"><h3>Мутанттар</h3><ol class="mb-muts" style="list-style:none;padding:0" data-m aria-live="polite"></ol></div></div>
      <details class="pro-ans"><summary>package:test форматында</summary><pre class="pro-code"><code data-code></code></pre></details>`;
    const good = (x) => x.tests.filter((t) => !t.invalid);
    const tried = h.tries(root, "streak", [
      ["Белгісі бар, бірақ тізбегі 0 болатын жағдай тауып, сол тестпен мутант ұста.", (x) => good(x).some((t) => t.offs.length && t.exp === 0 && t.killed.length),
        "0 де толыққанды нәтиже: оны тексермесең, баяғыда үзілген тізбек экранда әлі жүріп жатқандай көрінеді."],
      ["Бір ғана тестпен кемінде екі мутантты қатар ұста.", (x) => good(x).some((t) => t.killed.length >= 2),
        "Кірісте екі шекара түйіссе, бір тест екі қатені ашады. Бірақ ол құлағанда, қай ереже бұзылғанын іздеуге тура келеді."],
      ["Болашақ күні бар, нәтижесі 0-ден үлкен тест жазып, онымен мутант ұста.", (x) => good(x).some((t) => t.killed.length && t.exp > 0 && t.offs.some((d) => d > 0)),
        "Құрылғының сағаты алға кетсе, ертеңгі күннің белгісі пайда болады. Спецификация ондай сирек жағдайды да алдын ала айтып қояды."],
    ]);
    const run = (o, fn) => { try { return fn(o); } catch (e) { return e.message; } };
    const draw = () => {
      const killed = new Set();
      st.tests.forEach((t) => { t.invalid = STREAK.ok(t.offs) !== t.exp; t.killed = t.invalid ? [] : mut.map(([id]) => id).filter((id) => run(t.offs, STREAK[id]) !== t.exp); t.killed.forEach((k) => killed.add(k)); });
      root.querySelector("[data-l]").innerHTML = st.tests.map((t, i) => `<li class="${t.invalid ? "is-no" : "is-ok"}"><code>[${t.offs.join(", ")}]</code> → ${t.exp}
        <small>${t.invalid ? "✗ Қате тест: дұрыс нұсқа басқа нәтиже береді. Спецификацияны қайта оқы." : t.killed.length ? "ұстады: " + t.killed.map((k) => mut.findIndex((m) => m[0] === k) + 1 + "-мутант").join(", ") : "ешбір мутантты ұстамады"}</small>
        <button type="button" class="mk-link" data-del="${i}">Өшіру</button></li>`).join("") || '<li style="list-style:none;margin-left:-1.4em">Әзірге тест жоқ.</li>';
      root.querySelector("[data-m]").innerHTML = mut.map(([id, d], i) => `<li class="${killed.has(id) ? "is-ok" : "is-no"}"><b>${i + 1}-мутант: ${killed.has(id) ? "✓ ұсталды" : "тірі"}</b>${killed.has(id) ? `<small>${h.esc(d)}</small>` : ""}</li>`).join("");
      const inv = st.tests.filter((t) => t.invalid).length;
      root.querySelector("[data-n]").innerHTML = `Ұсталған мутант: <b>${killed.size} / ${mut.length}</b>. ` + (inv ? "Қате тест бар: дұрыс функцияны да құлатып тұр, алдымен соны түзет." : !st.tests.length ? "Спецификациядан бір мысал алып, бірінші тестті қос."
        : killed.size === mut.length ? "Енді тесттерді бір-бірлеп өшіріп көр: қайсысы артық?" : "Тірі мутант - спецификацияның әлі тексерілмеген ережесі бар деген белгі.");
      root.querySelector("[data-code]").textContent = `import 'package:test/test.dart';\n\nvoid main() {\n  final today = DateTime(2026, 12, 4);\n  List<DateTime> days(List<int> offsets) =>\n      offsets.map((d) => today.add(Duration(days: d))).toList();\n\n`
        + st.tests.filter((t) => !t.invalid).map((t, i) => `  test('${i + 1}: [${t.offs.join(", ")}]', () {\n    expect(streak(days([${t.offs.join(", ")}]), today), ${t.exp});\n  });\n`).join("\n") + "}";
      h.put("streak", { tests: st.tests.map(({ offs, exp }) => ({ offs, exp })), killed: killed.size, invalid: inv, count: st.tests.length, ok: killed.size === mut.length && inv === 0 });
      tried({ tests: st.tests });
    };
    root.querySelector("[data-f]").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(e.target), o = parseOffs(v.offs), x = Number(v.exp.trim() || NaN), msg = root.querySelector("[data-msg]");
      if (o === null) { msg.className = "is-no"; msg.textContent = "Күндерді -60 пен 30 аралығындағы бүтін сандар етіп, үтірмен жаз: 0, -1, -2."; return; }
      if (!Number.isInteger(x) || x < 0) { msg.className = "is-no"; msg.textContent = "Күтілетін нәтиже - 0 не одан үлкен бүтін сан."; return; }
      if (st.tests.some((t) => t.exp === x && t.offs.join() === o.join())) { msg.className = "is-no"; msg.textContent = "Дәл осындай тест тізімде бар: басқа жағдайды таңда."; return; }
      if (st.tests.length >= 20) { msg.className = "is-no"; msg.textContent = "Бұл құралға ең көбі 20 тест сыяды: артығын өшір."; return; }
      st.tests.push({ offs: o, exp: x }); msg.textContent = ""; e.target.reset(); draw();
    });
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (b) { st.tests.splice(+b.dataset.del, 1); draw(); } });
    root.querySelector("[data-ex]").addEventListener("click", () => { h.fillForm(root, { offs: "0, -1, -2", exp: "3" }); const m = root.querySelector("[data-msg]"); m.className = ""; m.textContent = "Бүгін, кеше және алдыңғы күн белгіленген: қатар 3 күн. «Тест қосу» батырмасын бас."; });
    draw();
  };

  // ================================================================ 10. Паспорт жинағы
  // Өлшеп тексеруге келмейтін мақтау (10-сабақтың Debug бөлімі). \b кирилл әрпінде жұмыс істемейді: \p{L}
  const HYPE = /(?<!\p{L})(ыңғайлы|жылдам(?!дық)|тамаша|керемет|мінсіз|үздік|ең жақсы|өте жақсы|қатесі жоқ|қатесіз|барлық құрылғы)/iu;
  // Жас, сынып не нұсқа нөмірі («12-17 жастағы», «Android 14») өлшем емес, ал сөзбен жазылған сан («он секундта») - өлшем
  const hasMeasure = (t) => /\d|(?<!\p{L})(екі|үш|төрт|бес|алты|жеті|сегіз|тоғыз|он|жиырма|отыз|қырық|елу|алпыс|жүз|мың|жарты)(?!\p{L})/iu.test(String(t || "")
    .replace(/\d+(\s*[-–]\s*\d+)?\s*-?\s*(жас|сынып|нұсқа)\p{L}*/giu, " ").replace(/(Android|iOS|Flutter|Dart)\s*\d+(\.\d+)*/gi, " ").replace(/(?<!\p{L})((он|жиырма)\s+)?\p{L}+\s+жас(ар|та|тағы)(?!\p{L})/giu, " "));
  const PASS_EX = { goal: "Спорт мектебінің оқушылары күнделікті әдетін ыңғайлы белгілейді", user: "12-17 жастағы оқушы, интернеті тұрақсыз", notInScope: "Деректер тек құрылғыда, синхрондау жоқ\nХабарландыру жоқ\nТек қазақ тілі", next: "Firebase арқылы синхрондау және күнделікті еске салу" };
  const BECAUSE = /(?<!\p{L})(өйткені|себебі|сондықтан)(?!\p{L})/iu;
  T.passport = (root, h) => {
    const s = (k) => obj(h.get(k, {}));
    const dv = s("device"), nl = s("nulls"), pp = s("pipeline"), md = s("model"), ap = s("api"), lp = s("loop"), ph = s("phone"), nt = s("net"), sk = s("streak");
    const loopN = Object.values(obj(lp.solved)).filter(Boolean).length, pol = obj(nt.policy);
    const parts = [
      ["Экран өлшемдері (1-сабақ)", !!dv.pack, dv.form ? `${dv.n} батырма, ${dv.mode === "expanded" ? "Expanded" : "тұрақты ен"}, биіктігі ${dv.height} dp, мәтін масштабы ${r1(num(dv.scale, 1))}.` : "", "m01"],
      ["Null safety (2-сабақ)", (nl.score || 0) >= 10, nl.answered ? `${nl.score} / 12 дұрыс.` : "", "m02"],
      ["Коллекциялар (3-сабақ)", (pp.solved || []).length >= 3, pp.solved ? `${pp.solved.length} / 3 тапсырма шешілді.` : "", "m03"],
      ["Асинхронды код (5-сабақ)", loopN >= 4, `${loopN} / 4 бағдарлама дұрыс болжанды.`, "m05"],
      ["Басты экран (6-сабақ)", !!ph.ok, ph.code ? `${ph.tiles || 0} әдет, overflow ${ph.res && ph.res.fit ? "жоқ" : "бар"} (360 dp).` : "", "m06"],
      ["Дерек моделі (7-сабақ)", !!ap.ok, ap.records ? `${ap.parsed} / ${ap.records} жазба оқылды, ${ap.mapped} / 7 өріс.` : "", "m07"],
      ["Желі саясаты (8-сабақ)", !!nt.ok, nt.policy ? `Timeout ${+pol.timeout ? pol.timeout + " с" : "жоқ"}, ${pol.retries} қайталау${pol.backoff ? " (өсетін кідіріс)" : ""}, кэш ${pol.cache ? "бар" : "жоқ"}; баяу 3G-де ${nt.g3} / 10, тұрақсыз желіде ${nt.flaky} / 10, жаман нәтиже ${nt.bad}.` : "", "m08"],
      ["Тесттер (9-сабақ)", !!sk.ok, sk.count ? `${sk.count} тест, ${sk.killed} / 5 мутант ұсталды.` : "", "m09"],
    ].map(([t, ok, txt, lid]) => [t, ok, /undefined|NaN/.test(txt) ? "" : txt, lid]);   // жартылай бүлінген сақталым: «undefined» көрінбейді
    root.innerHTML = `<div class="mb-pass" data-doc>
      <h3>«Әдет» 1.0: техникалық паспорт</h3><p class="mb-sim">Оқу жобасы: шартты компания (Simulated Industry Project) · AO17 Technologies · тапсырыс беруші: «Тұлпар» спорт мектебі (ойдан алынған)</p>
      ${h.field("goal", "Мақсаты: кімге және қандай мәселені шешеді (бір сөйлем)", "Кім? Нені істейді? Қанша уақытта не неше рет?", "area")}
      ${h.field("user", "Негізгі пайдаланушы", "12-17 жастағы оқушы, Android")}
      <ol class="au-parts">${parts.map(([t, ok, txt, lid]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b><p>${h.esc(txt) || "Әзірге бос."}</p>${ok ? "" : `<a href="${lid}.html#tool">Сабаққа оралу</a>`}</li>`).join("")}</ol>
      <label class="mk-f"><span>Бұл нұсқада жоқ: әр жолға бір шектеу (кемінде 3)</span><textarea name="notInScope" rows="4" placeholder="Деректер тек құрылғыда, синхрондау жоқ&#10;Хабарландыру жоқ&#10;Тек қазақ тілі"></textarea></label>
      ${h.field("next", "Келесі қадам (2-нұсқа)", "Firebase арқылы синхрондау")}
      <p class="mk-big" data-n aria-live="polite"></p></div><ul class="mk-tips" data-t aria-live="polite"></ul>
      <p class="mk-cta"><button type="button" class="btn secondary" data-ex>Мысалды толтыру</button> <button type="button" class="btn secondary" data-copy>Көшіру</button> <button type="button" class="btn secondary" data-print>Басып шығару</button> <button type="button" class="btn secondary" data-json>JSON-ға жүктеу</button></p>
      <p class="mk-note">«Көшіру» паспортты README.md (Markdown) түрінде көшіреді. Тексеріс тек толықтықты көрсетеді: сапасын рубрика бойынша өзің не мұғалімің бағалайды.</p>`;
    h.fillForm(root, s("passport"));
    const total = parts.length + 3;
    const measured = (t) => hasMeasure(t) && !HYPE.test(t) && h.words(t) >= 5, limits = (t) => lines(t).filter((x) => x.length > 5);
    const tried = h.tries(root, "passport", [
      ["Мақсатты тексеруге болатындай жаз: ішінде өлшенетін сан болсын, бірде-бір мақтау сөз болмасын.", (v) => measured(v.goal),
        "Сан - уәде: оны секундомермен не тестпен тексересің. Мақтауды ешкім жоққа шығара алмайды, сондықтан оған сену де қиын."],
      ["Кемінде үш шектеу жаз да, біреуінің неге солай қалғанын «өйткені» арқылы түсіндір.", (v) => limits(v.notInScope).length >= 3 && limits(v.notInScope).some((x) => BECAUSE.test(x)),
        "Себебі жазылған шектеу саналы таңдау болып оқылады, себепсізі ұмыт қалған іске ұқсайды."],
    ]);
    const draw = () => {
      const v = h.readForm(root), mine = (k, ok) => (ok && v[k].trim() !== PASS_EX[k] ? 1 : 0);   // тиіспеген мысал дайын бөлім болып саналмайды
      const n = parts.filter((p) => p[1]).length + mine("goal", v.goal.trim().length > 10) + mine("user", v.user.trim().length > 3) + mine("notInScope", lines(v.notInScope).length >= 3);
      root.querySelector("[data-n]").innerHTML = `Дайындығы: <b>${n} / ${total}</b>` + (n === total ? ". Паспортты қорғауға болады ✓" : "");
      const tips = [], miss = parts.find((p) => !p[1]), hype = HYPE.exec(v.goal), sc = lines(v.notInScope).length;
      if (miss) tips.push(`Дайын емес бірінші бөлім: ${miss[0]}. Сол сабақтың құралын аяқтасаң, дерегі осында өзі түседі.`);
      if (!v.goal.trim()) tips.push("Мақсат әлі жазылмаған: кімнің қандай ісін жеңілдететінін бір сөйлемге сыйдыр.");
      else if (hype) tips.push(`Мақсаттағы «${hype[1].toLowerCase()}» деген сөзді ешкім өлшей алмайды: орнына уақыт, сан не нақты әрекет жаз.`);
      else if (!hasMeasure(v.goal)) tips.push("Мақсатта өлшенетін сан жоқ: неше секунд, неше адам, неше рет? Жас, сынып не Android нұсқасы өлшем емес.");
      else if (h.words(v.goal) < 5) tips.push("Мақсат толық сөйлем болсын: кім, нені істейді?");
      if (sc && sc < 3) tips.push(`Шектеу саны: ${sc} / 3. Тағы не жоғын ашық жаз.`);
      if (Object.keys(PASS_EX).some((k) => v[k].trim() === PASS_EX[k])) tips.push("Мысал мәтіні тұрған өрісті өз сөзіңмен ауыстыр: тек сонда ол дайын болып саналады.");
      if (!tips.length) tips.push("Бәрі толтырылған. Енді паспортты досыңа оқытып, қосымшаның не істейтінін бір сөйлеммен айтқызып көр.");
      root.querySelector("[data-t]").innerHTML = tips.map((x) => `<li>${h.esc(x)}</li>`).join("");
      h.put("passport", v);
      tried(v);
      return v;
    };
    const readme = (v) => `# Әдет 1.0\n\n> Оқу жобасы, шартты компания (Simulated Industry Project): AO17 Technologies. Тапсырыс беруші «Тұлпар» спорт мектебі ойдан алынған.\n\n`
      + `## Мақсаты\n\n${v.goal || "-"}\n\n**Пайдаланушы:** ${v.user || "-"}\n\n## Не дайын\n\n${parts.map(([t, ok, txt]) => `- [${ok ? "x" : " "}] **${t}**: ${txt || "дайын емес"}`).join("\n")}\n\n`
      + (md.code ? "## Дерек моделі (4-сабақ)\n\n```dart\n" + md.code + "\n```\n\n" : "")
      + (ap.code ? "## Сервердің жауабына модель (7-сабақ)\n\n```dart\n" + ap.code + "\n```\n\n" : "")
      + `## Бұл нұсқада жоқ\n\n${lines(v.notInScope).map((x) => "- " + x).join("\n") || "-"}\n\n## Келесі қадам\n\n${v.next || "-"}\n\n`
      + "## Шектеу\n\nDart коды AO17 құралдарында браузерде орындалған жоқ: нәтижелер Dart 3 ережесі бойынша тексерілген үлгі. Нақты құрылғыда Flutter SDK-мен қайта тексеру керек.\n";
    root.addEventListener("input", draw);
    root.querySelector("[data-ex]").addEventListener("click", () => {   // тек бос өрістерге: оқушының мәтіні өзгермейді. Мысалда әдейі түзететін жер бар
      const v = h.readForm(root);
      h.fillForm(root, Object.fromEntries(Object.entries(PASS_EX).filter(([k]) => !v[k].trim()))); draw();
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => readme(draw()));
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-doc]")));
    root.querySelector("[data-json]").addEventListener("click", () => {
      const v = draw();
      download("ao17-mobile-passport.json", { format: "ao17-mobile-passport", version: 1, date: h.today(), simulated: true, goal: v.goal, user: v.user, notInScope: lines(v.notInScope), next: v.next,
        parts: parts.map(([t, ok, txt]) => ({ part: t, ready: ok, summary: txt })), device: dv, nulls: { score: nl.score }, pipeline: pp, model: md, api: ap, loop: lp, phone: ph, net: nt, streak: sk });
    });
    draw();
  };

  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    device: (s) => !!(s.device && s.device.pack),
    nulls: (s) => ((s.nulls || {}).score || 0) >= 10,
    pipeline: (s) => ((s.pipeline || {}).solved || []).length >= 3,
    loop: (s) => Object.values((s.loop || {}).solved || {}).filter(Boolean).length >= 4,
    phone: (s) => !!(s.phone && s.phone.ok),
    api: (s) => !!(s.api && s.api.ok),
    net: (s) => !!(s.net && s.net.ok),
    streak: (s) => !!(s.streak && s.streak.ok),
  });
})();
