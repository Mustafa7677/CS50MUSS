/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Mobile App Engineering академиясының 1-модуліндегі 9 құрал (tools/academy/mobile.py). Қозғалтқыш - assets/js/career.js:
   ол осы файлдан кейін жүктеліп, window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен
   «Әдет» қосымшасының техникалық паспортын белгілейді. Dart коды браузерде орындалмайды: нәтижелер мен қате хабарлары Dart 3 ережесі
   бойынша алдын ала тексерілген, Virtual Phone - Flutter-дің шағын ішкі жиынының үлгісі (пайдаланушы мәтіні тек textContent арқылы шығады).
   Дерек тек осы құрылғыда (localStorage «ao17:mobile»): device, nulls, pipeline, model, api, loop, phone, net, streak, passport. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/\s/g, "")); return isFinite(x) ? x : d; };
  const r1 = (x) => (Math.round(x * 10) / 10).toString().replace(".", ",");   // оқырманға шығатын бөлшек: үтірмен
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
    const n = Math.max(1, Math.min(6, Math.round(num(v.n, 4)))), s = Math.max(0, num(v.s, 12)), p = Math.max(0, num(v.p, 16));
    const hh = Math.max(16, num(v.h, 40)), font = Math.max(8, num(v.font, 14)), scale = num(v.scale, 1);
    const expanded = v.mode === "expanded";
    const bw = expanded ? (W - 2 * p - (n - 1) * s) / n : Math.max(8, num(v.w, 96));
    const total = 2 * p + n * bw + (n - 1) * s;
    const over = expanded ? (bw > 0 ? 0 : -bw * n) : Math.max(0, total - W);
    const labelW = String(v.label || "").length * LABEL_EM * font * scale;
    return { n, s, p, hh, font, scale, bw, total, over, labelW, touch: bw >= 48 && hh >= 48, fits: labelW <= bw - 16 && font * scale * 1.2 <= hh - 4 };
  }
  T.device = (root, h) => {
    const devs = h.DATA.devices || [];
    root.innerHTML = `<div class="mk-row">
        ${h.field("n", "Батырма саны", "4", "number")}
        <label class="mk-f mk-f-s"><span>Ені</span><select name="mode"><option value="fixed">Тұрақты (width)</option><option value="expanded">Expanded</option></select></label>
        ${h.field("w", "Ені, dp (тұрақты)", "96", "number")}
        ${h.field("s", "Аралығы, dp", "12", "number")}
        ${h.field("p", "Шеттен, dp", "16", "number")}
        ${h.field("h", "Биіктігі, dp", "40", "number")}</div>
      <div class="mk-row">
        ${h.field("label", "Жазу", "Аяқталды")}
        ${h.field("font", "Әріп өлшемі, sp", "14", "number")}
        <label class="mk-f mk-f-s"><span>Мәтін масштабы</span><select name="scale"><option value="1">1,0</option><option value="1.3">1,3</option><option value="2">2,0</option></select></label>
        <label class="mk-f mk-f-s"><span>Бағыты</span><select name="orient"><option value="port">Тік</option><option value="land">Жатық</option></select></label></div>
      <div class="mb-devs" data-v></div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Құрылғылар бойынша нәтиже"><table class="mk-tab"><thead><tr><th>Құрылғы</th><th>Ені, dp</th><th>Физикалық ені, px</th><th>Батырма ені</th><th>Сыйды ма</th><th>Басу аумағы</th><th>Жазу</th></tr></thead><tbody data-t></tbody></table></div>
      <p class="mk-big" data-n aria-live="polite"></p>`;
    h.fillForm(root, Object.assign({ n: 4, mode: "fixed", w: 96, s: 12, p: 16, h: 40, label: "Аяқталды", font: 14, scale: "1", orient: "port" }, h.get("device", {}).form || {}));
    const draw = () => {
      const v = h.readForm(root);
      root.querySelector("[name=w]").disabled = v.mode === "expanded";
      const rows = devs.map(([id, name, w, ht, dpr]) => {
        const W = v.orient === "land" ? ht : w, c = deviceCalc(v, W), portrait = deviceCalc(v, w);
        return { id, name, W, dpr, c, okPort: portrait.over === 0 && portrait.touch && portrait.fits, ok: c.over === 0 && c.touch && c.fits };
      });
      root.querySelector("[data-t]").innerHTML = rows.map((r) => `<tr><th>${h.esc(r.name)}</th><td>${r.W}</td><td>${h.fmt(r.W * r.dpr)}</td><td>${r1(r.c.bw)} dp</td>`
        + `<td class="${r.c.over ? "is-no" : "is-ok"}">${r.c.over ? "✗ " + r1(r.c.over) + " dp шықты" : "✓"}</td><td class="${r.c.touch ? "is-ok" : "is-no"}">${r.c.touch ? "✓" : "✗ < 48 dp"}</td>`
        + `<td class="${r.c.fits ? "is-ok" : "is-no"}">${r.c.fits ? "✓" : "✗ ≈" + r1(r.c.labelW) + " dp"}</td></tr>`).join("");
      const box = root.querySelector("[data-v]");
      box.textContent = "";
      rows.forEach((r) => {
        const fig = el("figure", "mb-dev" + (r.ok ? "" : " is-bad"));
        const scr = el("div", "mb-dev-scr"), k = Math.min(1, 220 / r.W), H = Math.max(r.c.hh, 40) + 24;
        scr.style.setProperty("--k", String(k));
        scr.style.width = r.W + "px"; scr.style.height = H + "px";
        for (let i = 0; i < r.c.n; i++) {
          const b = el("span", "mb-dev-b" + (r.c.fits ? "" : " is-cut"), String(v.label || ""));
          b.style.left = (r.c.p + i * (r.c.bw + r.c.s)) + "px";
          b.style.width = Math.max(0, r.c.bw) + "px";
          b.style.height = r.c.hh + "px";
          b.style.fontSize = (r.c.font * r.c.scale) + "px";
          scr.appendChild(b);
        }
        if (r.c.over) { const o = el("span", "mb-ovf mb-ovf-r"); o.title = `overflowed by ${Math.round(r.c.over * 10) / 10} pixels`; scr.appendChild(o); }
        const wrap = el("div", "mb-dev-w"); wrap.style.height = (H * k + 16) + "px"; wrap.appendChild(scr);
        fig.appendChild(wrap);
        fig.appendChild(el("figcaption", null, `${r.name} · ${r.W} dp`));
        box.appendChild(fig);
      });
      const all = rows.every((r) => r.okPort), sc = num(v.scale, 1);
      root.querySelector("[data-n]").innerHTML = all && sc >= 1.3 ? "<b>✓</b> Төрт құрылғыда (тік) және мәтін масштабы " + r1(sc) + " болғанда да бәрі сыяды." : (all ? "Тік бағытта бәрі сыяды. Енді мәтін масштабын кемінде 1,3-ке қойып тексер." : "Тік бағытта сыймайтын құрылғы бар: кестедегі ✗ белгісін қара.");
      h.put("device", { form: v, pack: all && sc >= 1.3, n: rows[0] ? rows[0].c.n : 0, mode: v.mode, scale: sc, height: num(v.h, 40), worst: Math.max(0, ...rows.map((r) => r.c.over)) });
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 2. Компилятор сияқты ойла
  T.nulls = (root, h) => {
    const items = h.DATA.items || [], opts = h.DATA.opts || [];
    let st = h.get("nulls", null);
    if (!st || typeof st.ans !== "object") st = { ans: {} };
    root.innerHTML = `<ol class="mb-nulls">${items.map((it, i) => `<li class="mb-null" data-i="${i}"><pre class="pro-code"><code>${h.esc(it.code)}</code></pre>
        <fieldset><legend class="sr-only">${i + 1}-код: нәтижесі қандай?</legend>${opts.map((o, j) => `<label class="mk-chk"><input type="radio" name="nl${i}" value="${j}"> <span>${h.esc(o)}</span></label>`).join("")}</fieldset>
        <div class="mb-null-r" data-r aria-live="polite"></div></li>`).join("")}</ol>
      <p class="mk-big" data-n aria-live="polite"></p><p class="mk-cta"><button type="button" class="btn secondary" data-reset>Қайта бастау</button></p>`;
    const draw = () => {
      let score = 0, n = 0;
      items.forEach((it, i) => {
        const li = root.querySelector(`[data-i="${i}"]`), a = st.ans[i], r = li.querySelector("[data-r]");
        li.querySelectorAll("input").forEach((x) => { x.checked = a != null && +x.value === a; });
        li.classList.remove("is-ok", "is-no");
        if (a == null) { r.textContent = ""; return; }
        n++; const ok = a === it.a; if (ok) score++;
        li.classList.add(ok ? "is-ok" : "is-no");
        r.innerHTML = `<p><b>${ok ? "✓ Дұрыс" : "✗ Жоқ"}: ${h.esc(opts[it.a])}.</b></p><pre class="mb-res"><code>${h.esc(it.res)}</code></pre><p>${h.esc(it.why)}</p>`;
      });
      root.querySelector("[data-n]").innerHTML = `Дұрыс: <b>${score} / ${items.length}</b>, жауап берілді: ${n} / ${items.length}` + (score >= 10 ? ". Null safety ережесі меңгерілді ✓" : ". Пакетке кемінде 10 дұрыс жауап керек.");
      h.put("nulls", { ans: st.ans, score, answered: n });
    };
    root.addEventListener("change", (e) => {
      const m = /^nl(\d+)$/.exec(e.target.name || "");
      if (m && st.ans[m[1]] == null) { st.ans[m[1]] = +e.target.value; draw(); } else if (m) draw();
    });
    root.querySelector("[data-reset]").addEventListener("click", () => { st = { ans: {} }; draw(); });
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
      if (type === "int") return bad(`The ${s.op === "length" ? "getter" : "method"} '${s.op}' isn't defined for the type 'int'.`);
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
    let st = h.get("pipeline", null);
    if (!st || !Array.isArray(st.steps)) st = { steps: [{ op: "where", arg: "goal" }], solved: [] };
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Әдеттердің апталық дерегі"><table class="mk-tab mb-hab"><thead><tr><th>name</th><th>category</th><th>goal</th><th>done</th></tr></thead>
        <tbody>${habits.map(([n, c, g, d]) => `<tr><th>${h.esc(n)}</th><td>${h.esc(c)}</td><td>${g}</td><td>${d}</td></tr>`).join("")}</tbody></table></div>
      <label class="mk-f"><span>Тапсырма</span><select data-task>${tasks.map(([k, t]) => `<option value="${h.esc(k)}">${h.esc(t)}</option>`).join("")}</select></label>
      <ol class="mb-steps" data-s></ol>
      <p class="mb-add">${Object.keys(P_ARGS).map((op) => `<button type="button" class="btn secondary" data-add="${op}">+ ${op}</button>`).join(" ")}</p>
      <div class="mk-grid2"><div><h3>Dart коды</h3><pre class="pro-code"><code data-code></code></pre></div>
        <div class="mk-out" aria-live="polite"><h3>Нәтиже</h3><p data-type></p><pre class="mb-res"><code data-res></code></pre><p data-msg></p>
        <p class="mk-cta"><button type="button" class="btn" data-check>Тапсырманы тексеру</button></p><ul class="mk-tips" data-solved></ul></div></div>`;
    const sel = (op, arg) => `<select data-arg aria-label="${op} параметрі">${P_ARGS[op].map(([k, t]) => `<option value="${k}"${k === arg ? " selected" : ""}>${h.esc(t)}</option>`).join("")}</select>`;
    let last = null;
    const draw = () => {
      root.querySelector("[data-s]").innerHTML = st.steps.map((s, i) => `<li data-i="${i}"><b>.${s.op}</b> ${sel(s.op, s.arg)} <small data-ty></small> <button type="button" class="mk-link" data-del="${i}">Өшіру</button></li>`).join("") || "<li>Қадам жоқ: habits тізімінің өзі.</li>";
      last = pipeRun(habits, st.steps);
      root.querySelectorAll("[data-s] li[data-i]").forEach((li, i) => { li.querySelector("[data-ty]").textContent = last.trace[i] ? "→ " + last.trace[i] : (last.error && i === last.trace.length ? "→ қате" : ""); });
      root.querySelector("[data-code]").textContent = "final result = " + last.code + ";";
      root.querySelector("[data-type]").innerHTML = last.error ? '<b class="is-no">Компиляция қатесі</b>' : `Типі: <b>${h.esc(last.type)}</b>` + (last.type.includes("Habit") ? ' <small>(Habit-тің toString әдісі «атауы, done/goal» деп жазылған)</small>' : "");
      root.querySelector("[data-res]").textContent = last.error ? last.error : showVal(last.val);
      root.querySelector("[data-solved]").innerHTML = tasks.map(([k, t]) => `<li class="${st.solved.includes(k) ? "is-ok" : ""}"><b>${st.solved.includes(k) ? "✓" : "○"} ${h.esc(t)}</b></li>`).join("");
      h.put("pipeline", st);
    };
    root.addEventListener("click", (e) => {
      const a = e.target.closest("[data-add]"), d = e.target.closest("[data-del]");
      if (a) { if (st.steps.length < 8) st.steps.push({ op: a.dataset.add, arg: P_ARGS[a.dataset.add][0][0] }); root.querySelector("[data-msg]").textContent = ""; draw(); }
      if (d) { st.steps.splice(+d.dataset.del, 1); root.querySelector("[data-msg]").textContent = ""; draw(); }
      if (e.target.closest("[data-check]")) {
        const k = root.querySelector("[data-task]").value, task = tasks.find((x) => x[0] === k), msg = root.querySelector("[data-msg]");
        const ok = last && !last.error && JSON.stringify(last.val) === JSON.stringify(task[2]);
        msg.className = ok ? "is-ok" : "is-no";
        msg.textContent = ok ? "✓ Дұрыс: нәтиже тапсырмаға сай." : last.error ? "Алдымен компиляция қатесін түзет." : "Әзірге жоқ: нәтиженің мәні не типі тапсырмаға сай емес. Қай қадам артық не жетпейді?";
        if (ok && !st.solved.includes(k)) st.solved.push(k);
        draw();
      }
    });
    root.addEventListener("change", (e) => {
      const li = e.target.closest("li[data-i]");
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
  const TYPES = ["int", "double", "String", "bool", "DateTime", "List<String>"];
  const RESERVED = new Set("abstract as assert async await break case catch class const continue default do dynamic else enum extends false final finally for if implements import in is late library new null on part required rethrow return super switch this throw true try typedef var void while with yield".split(" "));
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
    const k = (f) => `json['${f.key}']`;
    const from = (f) => {
      const q = f.nullable ? "?" : "";
      if (f.type === "double") return f.nullable ? `(${k(f)} as num?)?.toDouble()` : `(${k(f)} as num).toDouble()`;
      if (f.type === "DateTime") return f.nullable ? `${k(f)} == null ? null : DateTime.parse(${k(f)} as String)` : `DateTime.parse(${k(f)} as String)`;
      if (f.type === "List<String>") return f.nullable ? `${k(f)} == null ? null : List<String>.from(${k(f)} as List)` : `List<String>.from(${k(f)} as List)`;
      return `${k(f)} as ${f.type}${q}`;
    };
    const to = (f) => `'${f.key}': ${f.name}${f.type === "DateTime" ? (f.nullable ? "?" : "") + ".toIso8601String()" : ""}`;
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
    let st = h.get(KEYN, null);
    if (!st || !Array.isArray(st.fields)) st = def;
    if (!api && typeof st.json !== "string") st.json = def.json;
    root.innerHTML = `<div class="mk-row">${h.field("cls", "Класс атауы", "Habit")}</div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Класс өрістері"><table class="mk-tab mb-fields"><thead><tr><th>Өріс (Dart)</th><th>Типі</th><th>null болуы мүмкін (?)</th><th>JSON кілті</th><th></th></tr></thead><tbody data-f></tbody></table></div>
      <p><button type="button" class="btn secondary" data-addf>+ өріс</button></p>
      ${api ? `<details class="pro-ans"><summary>Сервердің жауабы (5 жазба, өзгермейді)</summary><pre class="pro-code"><code>${h.esc(D.m07 || "")}</code></pre></details>`
        : `<label class="mk-f"><span>JSON (серверден келген тізім, өзгертуге болады)</span><textarea name="json" rows="7" spellcheck="false" class="mb-mono"></textarea></label>`}
      <div class="mk-grid2"><div><h3>Dart коды</h3><pre class="pro-code"><code data-code></code></pre></div>
        <div class="mk-out" aria-live="polite"><h3>Жазбаларды оқу</h3><ol class="mb-recs" data-r></ol><ul class="mk-tips" data-c></ul></div></div>`;
    root.querySelector("[name=cls]").value = st.cls || "Habit";
    if (!api) root.querySelector("[name=json]").value = st.json;
    const rowsHtml = () => st.fields.map((f, i) => `<tr data-i="${i}"><td><input data-k="name" aria-label="Өріс атауы" value="${h.esc(f.name)}"></td>`
      + `<td><select data-k="type" aria-label="Типі">${TYPES.map((t) => `<option${t === f.type ? " selected" : ""}>${h.esc(t)}</option>`).join("")}</select></td>`
      + `<td><input type="checkbox" data-k="nullable" aria-label="${h.esc(f.name)}: null болуы мүмкін"${f.nullable ? " checked" : ""}></td>`
      + `<td><input data-k="key" aria-label="JSON кілті" value="${h.esc(f.key)}"></td><td><button type="button" class="mk-link" data-delf="${i}">Өшіру</button></td></tr>`).join("");
    const draw = (rerow) => {
      if (rerow) root.querySelector("[data-f]").innerHTML = rowsHtml();
      st.cls = root.querySelector("[name=cls]").value.trim();
      if (!api) st.json = root.querySelector("[name=json]").value;
      const fs = st.fields, cls = st.cls || "Habit";
      root.querySelector("[data-code]").textContent = dartClass(cls, fs);
      const names = fs.map((f) => f.name);
      const nameBad = fs.filter((f) => !/^[a-z][A-Za-z0-9]*$/.test(f.name) || RESERVED.has(f.name));
      const dup = names.filter((n, i) => names.indexOf(n) !== i);
      let recs = [], perr = "";
      try {
        const j = parseJSON(api ? (D.m07 || "[]") : st.json);
        if (j.t !== "List<dynamic>") throw new Error(castErr(j.t, "List<dynamic>") + " (тізім [ ... ] күтілді)");
        recs = j.v.map((r, n) => {
          if (r.t !== "_Map<String, dynamic>") return { n, err: castErr(r.t, "Map<String, dynamic>") };
          for (const f of fs) { try { readField(f, r.v.get(f.key)); } catch (e) { return { n, err: String(e && e.message ? e.message : e), field: f.name }; } }
          return { n, ok: true };
        });
      } catch (e) { perr = String(e.message || e); }
      root.querySelector("[data-r]").innerHTML = perr ? `<li class="is-no"><b>✗ ${h.esc(perr)}</b></li>`
        : recs.map((r) => `<li class="${r.ok ? "is-ok" : "is-no"}"><b>${r.ok ? "✓" : "✗"} ${r.n + 1}-жазба</b>${r.ok ? " оқылды" : `${r.field ? `, өріс <code>${h.esc(r.field)}</code>` : ""}:<pre class="mb-res"><code>${h.esc(r.err)}</code></pre>`}</li>`).join("") || "<li>Тізім бос.</li>";
      const allOk = !perr && recs.length > 0 && recs.every((r) => r.ok);
      const list = [
        ["Класс атауы UpperCamelCase", /^[A-Z][A-Za-z0-9]*$/.test(cls) && !RESERVED.has(cls), "Мысалы Habit, HabitEntry."],
        ["Өріс атаулары lowerCamelCase, қайталанбайды, кілт сөз емес", fs.length > 0 && !nameBad.length && !dup.length, nameBad.length ? `«${nameBad[0].name}» атауын өзгерт: goalPerWeek сияқты.` : dup.length ? `«${dup[0]}» екі рет кездеседі.` : "Кемінде бір өріс қос."],
        [`Жазбалар қатесіз оқылды: ${recs.filter((r) => r.ok).length} / ${recs.length}`, allOk, "Қызыл жазбаның хабарын оқы: қай өріс, қандай тип келді?"],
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
    };
    root.addEventListener("input", (e) => {
      const tr = e.target.closest("tr[data-i]");
      if (tr && e.target.dataset.k) { const f = st.fields[+tr.dataset.i], k = e.target.dataset.k; f[k] = k === "nullable" ? e.target.checked : e.target.value.trim(); }
      draw(false);
    });
    root.addEventListener("change", (e) => { if (e.target.closest("tr[data-i]")) { const tr = e.target.closest("tr[data-i]"), k = e.target.dataset.k; if (k) st.fields[+tr.dataset.i][k] = k === "nullable" ? e.target.checked : e.target.value.trim(); draw(false); } });
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-addf]") && st.fields.length < 12) { st.fields.push({ name: "field" + (st.fields.length + 1), type: "String", nullable: false, key: "field" + (st.fields.length + 1) }); draw(true); }
      const d = e.target.closest("[data-delf]"); if (d) { st.fields.splice(+d.dataset.delf, 1); draw(true); }
    });
    draw(true);
  };

  // ================================================================ 5. Event loop визуализаторы
  const hashOrder = (s) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 10007; return x; };
  T.loop = (root, h) => {
    const ps = h.DATA.programs || [];
    let st = h.get("loop", null);
    if (!st || typeof st.solved !== "object") st = { solved: {} };
    root.innerHTML = ps.map((p, k) => `<section class="mb-loop" data-p="${k}"><h3>${k + 1}. ${h.esc(p.title)}</h3>
        <pre class="pro-code"><code>${h.esc(p.code)}</code></pre>
        <p class="mb-loop-l">Қандай ретпен басылады? Жолдарды ретімен бас:</p>
        <p class="mb-chips">${p.out.slice().sort((a, b) => hashOrder(a) - hashOrder(b)).map((o) => `<button type="button" class="mb-chip" data-o="${h.esc(o)}">${h.esc(o)}</button>`).join("")}</p>
        <p class="mb-guess" data-g aria-live="polite"></p>
        <p class="mk-cta"><button type="button" class="btn" data-ck>Тексеру</button> <button type="button" class="btn secondary" data-clr>Тазалау</button> <button type="button" class="btn secondary" data-step>Қадамдап көру</button></p>
        <p data-msg aria-live="polite"></p><div class="mb-stepper" data-sv hidden></div></section>`).join("") + '<p class="mk-big" data-n aria-live="polite"></p>';
    const guess = ps.map(() => []), at = ps.map(() => 0);
    const sum = () => {
      const n = ps.filter((p) => st.solved[p.id]).length;
      root.querySelector("[data-n]").innerHTML = `Дұрыс болжанды: <b>${n} / ${ps.length}</b>` + (n === ps.length ? ". Event loop ережесі меңгерілді ✓" : "");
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
    };
    root.addEventListener("click", (e) => {
      const sec = e.target.closest("[data-p]"); if (!sec) return;
      const k = +sec.dataset.p, p = ps[k], msg = sec.querySelector("[data-msg]"), b = e.target.closest("button"); if (!b) return;
      if (b.dataset.o != null && !guess[k].includes(b.dataset.o)) { guess[k].push(b.dataset.o); msg.textContent = ""; showGuess(k); }
      else if (b.hasAttribute("data-clr")) { guess[k] = []; msg.textContent = ""; showGuess(k); }
      else if (b.hasAttribute("data-ck")) {
        if (guess[k].length < p.out.length) { msg.className = "is-no"; msg.textContent = `Барлық ${p.out.length} жолды ретімен бас.`; return; }
        const ok = guess[k].join("\n") === p.out.join("\n");
        msg.className = ok ? "is-ok" : "is-no";
        msg.textContent = ok ? "✓ Дұрыс. Қадамдап көріп, әр қадамды өз сөзіңмен түсіндір." : "✗ Рет басқа. «Қадамдап көру» арқылы қай қадамда қателескеніңді тап, сосын қайта болжа.";
        if (ok) st.solved[p.id] = true;
        sum();
      } else if (b.hasAttribute("data-step")) { const v = sec.querySelector("[data-sv]"); v.hidden = !v.hidden; if (!v.hidden) showStep(k); }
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
    const at = (t) => `${t.at.line}:${t.at.col}`;
    const expect = (v) => { const t = peek(); if (t.v !== v || t.t === "str") throw new FlutterError(`${at(t)}: Expected '${v}' but found '${t.v || "кодтың соңы"}'.`, "compile", "Жақшаларды және үтірлерді тексер."); k++; return t; };
    const skipBalanced = () => {   // ( ... ) не { ... }, ішін талдамаймыз
      const open = peek().v, close = { "(": ")", "{": "}", "[": "]" }[open]; let d = 0;
      do { const t = toks[k++]; if (!t || t.t === "eof") throw new FlutterError(`${at(peek())}: Expected '${close}'.`, "compile"); if (t.t === "p" && t.v === open) d++; else if (t.t === "p" && t.v === close) d--; } while (d > 0);
    };
    const closure = () => {   // (v) { ... }, (v) => ..., () {}
      skipBalanced();
      if (peek().v === "{") { skipBalanced(); return { k: "fn" }; }
      if (peek().v === "=>") {
        k++; let d = 0;
        while (peek().t !== "eof") { const v = peek().v, t = peek().t; if (t === "p" && "([{".includes(v)) d++; if (t === "p" && ")]}".includes(v)) { if (d === 0) break; d--; } if (t === "p" && v === "," && d === 0) break; k++; }
        return { k: "fn" };
      }
      throw new FlutterError(`${at(peek())}: Expected a function body.`, "compile");
    };
    const isClosure = () => { if (peek().v !== "(") return false; let d = 0, j = k; for (; j < toks.length; j++) { if (toks[j].v === "(") d++; else if (toks[j].v === ")") { d--; if (d === 0) break; } } const n = toks[j + 1]; return !!n && (n.v === "{" || n.v === "=>"); };
    function expr() {
      const t = peek();
      if (t.t === "id" && t.v === "const") { k++; return expr(); }
      if (t.t === "str") { k++; let s = t.v; while (peek().t === "str") s += toks[k++].v; return { k: "str", v: s, at: t.at }; }
      if (t.t === "num") { k++; return { k: "num", v: t.v, at: t.at }; }
      if (t.t === "p" && t.v === "-" && peek(1).t === "num") { k += 2; return { k: "num", v: -peek(-1).v, at: t.at }; }
      if (t.t === "p" && t.v === "<") { while (peek().v !== ">" && peek().t !== "eof") k++; k++; return expr(); }   // <Widget>[...]
      if (t.t === "p" && t.v === "[") {
        k++; const items = [];
        while (peek().v !== "]") { if (peek().t === "eof") throw new FlutterError(`${at(t)}: Expected ']' to close the list.`, "compile"); items.push(expr()); if (peek().v === ",") k++; else if (peek().v !== "]") throw new FlutterError(`${at(peek())}: Expected ',' or ']' but found '${peek().v}'.`, "compile", "Тізімнің элементтерін үтірмен бөл."); }
        k++; return { k: "list", v: items, at: t.at };
      }
      if (t.t === "p" && t.v === "(") { if (isClosure()) return closure(); k++; const e = expr(); expect(")"); return e; }
      if (t.t === "id") {
        if (t.v === "true" || t.v === "false") { k++; return { k: "bool", v: t.v === "true", at: t.at }; }
        if (t.v === "null") { k++; return { k: "null", at: t.at }; }
        k++; let name = t.v;
        if (peek().v === "." && peek(1).t === "id") { k++; name += "." + toks[k++].v; }
        if (peek().v === "." && peek(1).t === "id") { k++; name += "." + toks[k++].v; }   // Colors.grey.shade200
        if (peek().v !== "(") return { k: "ref", v: name, at: t.at };
        k++; const pos = [], named = {};
        while (peek().v !== ")") {
          if (peek().t === "eof") throw new FlutterError(`${at(t)}: Expected ')' to close '${name}('.`, "compile", "Ашылған жақша жабылмаған.");
          if (peek().t === "id" && peek(1).v === ":") {
            const n = toks[k].v, nt = toks[k]; k += 2;
            if (n in named) throw new FlutterError(`${at(nt)}: The argument for the named parameter '${n}' was already specified.`, "compile");
            named[n] = expr(); named[n].nameAt = nt.at;
          } else pos.push(expr());
          if (peek().v === ",") k++; else if (peek().v !== ")") throw new FlutterError(`${at(peek())}: Expected ',' or ')' but found '${peek().v || "кодтың соңы"}'.`, "compile", "Аргументтерді үтірмен бөл.");
        }
        k++; return { k: "call", name, pos, named, at: t.at };
      }
      throw new FlutterError(`${at(t)}: Expected an expression, but found '${t.v || "кодтың соңы"}'.`, "compile");
    }
    if (peek().v === "return") k++;
    const root = expr();
    if (peek().v === ";") k++;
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
  const MAA = { start: "flex-start", center: "center", end: "flex-end", spaceBetween: "space-between", spaceAround: "space-around", spaceEvenly: "space-evenly" };
  const CAA = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" };
  // Виджеттер: позициялық аргумент (pos), аталған параметрлер (типімен), міндеттілері (req)
  const W = {
    Scaffold: { p: { appBar: "w", body: "w", floatingActionButton: "w", backgroundColor: "c" } },
    AppBar: { p: { title: "w", backgroundColor: "c", foregroundColor: "c", centerTitle: "b" } },
    Text: { pos: ["s"], p: { style: "ts", textAlign: "e", maxLines: "n" } },
    TextStyle: { p: { fontSize: "n", fontWeight: "fw", color: "c" } },
    Column: { p: { children: "ws", mainAxisAlignment: "maa", crossAxisAlignment: "caa", mainAxisSize: "e" } },
    Row: { p: { children: "ws", mainAxisAlignment: "maa", crossAxisAlignment: "caa", mainAxisSize: "e" } },
    Center: { p: { child: "w" } },
    Padding: { p: { padding: "ei", child: "w" }, req: ["padding"] },
    SizedBox: { p: { width: "n", height: "n", child: "w" } },
    Container: { p: { width: "n", height: "n", color: "c", padding: "ei", margin: "ei", child: "w", alignment: "e" } },
    Expanded: { p: { child: "w", flex: "n" }, req: ["child"] },
    Spacer: { p: { flex: "n" } },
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
  const TYPE_NAME = { w: "Widget?", ws: "List<Widget>", n: "double?", s: "String", c: "Color?", fn: "void Function()?", b: "bool?", ei: "EdgeInsetsGeometry", ts: "TextStyle?", fw: "FontWeight?", maa: "MainAxisAlignment", caa: "CrossAxisAlignment", icon: "IconData?", e: "enum" };
  const isWidget = (n) => n.k === "call" && W[n.name] && !/^(EdgeInsets\.|TextStyle$|Color$)/.test(n.name);
  function argType(n) {
    if (n.k === "str") return "String"; if (n.k === "num") return Number.isInteger(n.v) ? "int" : "double"; if (n.k === "bool") return "bool"; if (n.k === "null") return "Null";
    if (n.k === "list") return "List"; if (n.k === "fn") return "Function"; if (n.k === "ref") return n.v.split(".")[0];
    return n.name.split(".")[0];
  }
  function checkTree(n) {   // компиляция кезеңі: виджет атауы, параметрлер, міндетті аргументтер, типтер
    if (n.k === "list") { n.v.forEach(checkTree); return; }
    if (n.k === "ref") {
      const [cls, name, sub] = n.v.split(".");
      const ok = { Colors: (x) => x in MCOL, Icons: (x) => x in ICONS, FontWeight: (x) => x in FW, MainAxisAlignment: (x) => x in MAA, CrossAxisAlignment: (x) => x in CAA, MainAxisSize: (x) => x === "min" || x === "max", TextAlign: (x) => ["left", "right", "center", "start", "end"].includes(x), Alignment: () => true }[cls];
      if (!ok) throw new FlutterError(`${n.at.line}:${n.at.col}: Undefined name '${n.v.split(".")[0]}'.`, "compile");
      if (!name || !ok(name)) throw new FlutterError(`${n.at.line}:${n.at.col}: The getter '${name}' isn't defined for the type '${cls}'.`, "compile", cls === "Icons" ? "Бұл үлгіде белгішелердің шағын жиыны бар: add, check, water_drop, directions_run, menu_book, star, settings..." : "");
      if (sub && !(cls === "Colors" && /^shade\d+$/.test(sub))) throw new FlutterError(`${n.at.line}:${n.at.col}: The getter '${sub}' isn't defined.`, "compile");
      return;
    }
    if (n.k !== "call") return;
    const spec = W[n.name];
    if (!spec) throw new FlutterError(`${n.at.line}:${n.at.col}: The method '${n.name}' isn't defined.`, "compile", "Атауды тексер: Flutter-де бас әріп маңызды (Text, ListTile). Бұл үлгі 21 виджетті таниды.");
    const posSpec = spec.pos || [];
    if (n.pos.length !== posSpec.length) throw new FlutterError(`${n.at.line}:${n.at.col}: ${posSpec.length} positional argument(s) expected, but ${n.pos.length} found.`, "compile",
      n.name === "Text" ? "Text-тің бірінші аргументі - мәтіннің өзі: Text('Су ішу')." : posSpec.length ? "" : "Бұл виджеттің аргументтері аталған болуы керек: child: ..., children: [...].");
    for (const [name, a] of Object.entries(n.named)) if (!(name in spec.p)) throw new FlutterError(`${a.nameAt.line}:${a.nameAt.col}: The named parameter '${name}' isn't defined.`, "compile", `${n.name} мұндай параметрді білмейді.`);
    for (const r of spec.req || []) if (!(r in n.named)) throw new FlutterError(`${n.at.line}:${n.at.col}: The named parameter '${r}' is required, but there's no corresponding argument.`, "compile",
      r === "onChanged" || r === "onPressed" ? `${r}: null - батырма өшірулі; жұмыс істеуі үшін функция бер: ${r}: (v) {} не () {}.` : "");
    const want = (a, t, label) => {
      const at = argType(a), bad = (exp) => new FlutterError(`${a.at ? a.at.line + ":" + a.at.col : n.at.line + ":" + n.at.col}: The argument type '${at}' can't be assigned to the parameter type '${exp}'.`, "compile", label ? `${label} параметрі: ${exp}` : "");
      if (a.k === "null" && t !== "ws" && t !== "s" && t !== "ei") return;
      if (t === "w" && !isWidget(a)) throw bad("Widget?");
      if (t === "ws") { if (a.k !== "list") throw bad("List<Widget>"); a.v.forEach((x) => { if (!isWidget(x)) throw new FlutterError(`${x.at ? x.at.line + ":" + x.at.col : ""}: The element type '${argType(x)}' can't be assigned to the list type 'Widget'.`, "compile", "children тізімінде тек виджеттер болады: Text('...') сияқты."); }); }
      if (t === "n" && a.k !== "num") throw bad("double?");
      if (t === "s" && a.k !== "str") throw bad("String");
      if (t === "b" && a.k !== "bool") throw bad("bool?");
      if (t === "fn" && a.k !== "fn") throw bad("void Function()?");
      if (t === "c" && !((a.k === "ref" && a.v.startsWith("Colors.")) || (a.k === "call" && a.name === "Color"))) throw bad("Color?");
      if (t === "ei" && !(a.k === "call" && a.name.startsWith("EdgeInsets."))) throw bad("EdgeInsetsGeometry");
      if (t === "ts" && !(a.k === "call" && a.name === "TextStyle")) throw bad("TextStyle?");
      if (t === "fw" && !(a.k === "ref" && a.v.startsWith("FontWeight."))) throw bad("FontWeight?");
      if (t === "maa" && !(a.k === "ref" && a.v.startsWith("MainAxisAlignment."))) throw bad("MainAxisAlignment");
      if (t === "caa" && !(a.k === "ref" && a.v.startsWith("CrossAxisAlignment."))) throw bad("CrossAxisAlignment");
      if (t === "icon" && !(a.k === "ref" && a.v.startsWith("Icons."))) throw bad("IconData?");
      if (t === "e" && a.k !== "ref") throw bad("enum");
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
  const pad = (e, [t, r, b, l]) => { e.style.padding = `${t}px ${r}px ${b}px ${l}px`; };
  const isFn = (a) => !!a && a.k === "fn";
  const inner = (ctx) => ({ uw: ctx.uw, uh: ctx.uh, parent: "other" });
  function renderWidget(n, ctx, info) {   // шектеу ені бар жерде виджет ата-анасынан кең болмайды (Flutter: шектеу төмен түседі)
    const e0 = renderNode(n, ctx, info);
    if (!ctx.uw && e0 && !e0.style.maxWidth) e0.style.maxWidth = "100%";
    return e0;
  }
  function renderNode(n, ctx, info) {   // ctx: uw/uh - ені/биіктігі шектелмеген, parent - row/col/other
    const A = n.named || {};
    const sub = (x, c) => (x && x.k !== "null" ? renderWidget(x, c, info) : null);
    const runtime = (msg, hint) => { throw new FlutterError(msg, "runtime", hint); };
    if ((n.name === "Expanded" || n.name === "Spacer") && ctx.parent !== "row" && ctx.parent !== "col")
      runtime("Incorrect use of ParentDataWidget. Expanded widgets must be placed directly inside Flex widgets (Row, Column).", "Expanded тек Row не Column-ның тікелей баласы бола алады.");
    let e;
    switch (n.name) {
      case "Scaffold": {
        e = el("div", "fx-scaffold"); if (A.backgroundColor) e.style.background = colorOf(A.backgroundColor);
        if (A.appBar && A.appBar.k !== "null") e.appendChild(sub(A.appBar, { uw: false, uh: true, parent: "other" }));
        const body = el("div", "fx-body"); e.appendChild(body);
        if (A.body && A.body.k !== "null") body.appendChild(sub(A.body, { uw: false, uh: false, parent: "other", top: true }));
        if (A.floatingActionButton && A.floatingActionButton.k !== "null") { const f = sub(A.floatingActionButton, { uw: true, uh: true, parent: "other" }); f.classList.add("fx-fab-pos"); e.appendChild(f); }
        return e;
      }
      case "AppBar": {
        if (info.inAppBar) runtime("AppBar ішінде AppBar.");
        e = el("div", "fx-appbar"); if (A.backgroundColor) e.style.background = colorOf(A.backgroundColor); if (A.foregroundColor) e.style.color = colorOf(A.foregroundColor);
        info.appBarTitle = info.appBarTitle || !!(A.title && A.title.k !== "null");
        if (A.title && A.title.k !== "null") { const t = sub(A.title, { uw: false, uh: true, parent: "other" }); t.classList.add("fx-title"); e.appendChild(t); }
        if (A.centerTitle && A.centerTitle.v) e.style.justifyContent = "center";
        return e;
      }
      case "Text": {
        e = el("span", "fx-txt", n.pos[0].v);
        if (ctx.uw) e.style.whiteSpace = "nowrap";
        const s = A.style && A.style.k === "call" ? A.style.named : {};
        if (s.fontSize) e.style.fontSize = s.fontSize.v + "px";
        if (s.fontWeight) e.style.fontWeight = FW[s.fontWeight.v.split(".")[1]];
        if (s.color) e.style.color = colorOf(s.color);
        if (A.textAlign) e.style.textAlign = A.textAlign.v.split(".")[1];
        return e;
      }
      case "Column": case "Row": {
        const row = n.name === "Row";
        e = el("div", row ? "fx-row" : "fx-col");
        if (A.mainAxisAlignment) e.style.justifyContent = MAA[A.mainAxisAlignment.v.split(".")[1]];
        const ca = A.crossAxisAlignment ? CAA[A.crossAxisAlignment.v.split(".")[1]] : "center";
        e.style.alignItems = ca;
        const min = A.mainAxisSize && A.mainAxisSize.v === "MainAxisSize.min";
        if (row) { e.style.width = ctx.uw || min ? "max-content" : "100%"; if (!ctx.uh && ca === "stretch") e.style.height = "100%"; }
        else { e.style.height = ctx.uh || min ? "auto" : "100%"; e.style.width = ctx.uw ? "max-content" : "100%"; }   // шектеулі енде Column бар енді алады (Scaffold body-ге ен қатаң беріледі)
        const kids = A.children && A.children.k === "list" ? A.children.v : [];
        kids.forEach((c) => {
          const flex = c.name === "Expanded" || c.name === "Spacer";
          const cc = row ? { uw: !flex, uh: ctx.uh, parent: "row" } : { uw: ctx.uw && ca !== "stretch", uh: !flex, parent: "col" };
          const ce = renderWidget(c, cc, info);
          if (flex) { ce.style.flex = `${(c.named.flex && c.named.flex.v) || 1} 1 0`; ce.style[row ? "minWidth" : "minHeight"] = "0"; if (!row) { ce.style.alignSelf = "stretch"; ce.style.alignItems = ca; } }
          else ce.style.flexShrink = "0";
          if (ca === "stretch" && !flex) ce.style.alignSelf = "stretch";
          e.appendChild(ce);
        });
        info.flexes.push({ e, row, name: n.name });
        return e;
      }
      case "Center": {
        e = el("div", "fx-center"); if (!ctx.uw) e.style.width = "100%"; if (!ctx.uh) e.style.height = "100%";
        const c = sub(A.child, inner(ctx)); if (c) e.appendChild(c); return e;
      }
      case "Padding": { e = el("div", "fx-box"); pad(e, edge(A.padding)); const c = sub(A.child, inner(ctx)); if (c) e.appendChild(c); return e; }
      case "SizedBox": case "Container": {
        e = el("div", "fx-box");
        const w = A.width && A.width.k === "num" ? A.width.v : null, hh = A.height && A.height.k === "num" ? A.height.v : null;
        if (w != null) e.style.width = w + "px"; if (hh != null) e.style.height = hh + "px";
        if (A.color) e.style.background = colorOf(A.color);
        if (A.padding) pad(e, edge(A.padding));
        if (A.margin) { const [t, r, b, l] = edge(A.margin); e.style.margin = `${t}px ${r}px ${b}px ${l}px`; }
        const c = sub(A.child, { uw: w == null && ctx.uw, uh: hh == null && ctx.uh, parent: "other" }); if (c) { e.appendChild(c); if (w != null || hh != null) e.classList.add("fx-sized"); }
        return e;
      }
      case "Expanded": { e = el("div", "fx-exp"); const c = sub(A.child, { uw: false, uh: false, parent: "other" }); if (c) e.appendChild(c); return e; }
      case "Spacer": return el("div", "fx-exp");
      case "Card": {
        e = el("div", "fx-card"); if (A.color) e.style.background = colorOf(A.color);
        if (A.margin) { const [t, r, b, l] = edge(A.margin); e.style.margin = `${t}px ${r}px ${b}px ${l}px`; }
        const c = sub(A.child, inner(ctx)); if (c) e.appendChild(c); return e;
      }
      case "ListTile": {
        if (ctx.uw) runtime("BoxConstraints forces an infinite width. ListTile Row ішінде шексіз ен алды.", "ListTile-ды Expanded-ке ора не Row-дан шығар.");
        info.tiles.push(n);
        e = el("div", "fx-tile" + (A.subtitle && A.subtitle.k !== "null" ? " fx-tile-2" : ""));
        if (A.leading && A.leading.k !== "null") { const l = el("div", "fx-lead"); l.appendChild(sub(A.leading, { uw: true, uh: true, parent: "other" })); e.appendChild(l); }
        const mid = el("div", "fx-tmid");
        if (A.title && A.title.k !== "null") { const t = sub(A.title, { uw: false, uh: true, parent: "other" }); t.classList.add("fx-ttl"); mid.appendChild(t); }
        if (A.subtitle && A.subtitle.k !== "null") { const t = sub(A.subtitle, { uw: false, uh: true, parent: "other" }); t.classList.add("fx-sub"); mid.appendChild(t); }
        e.appendChild(mid);
        if (A.trailing && A.trailing.k !== "null") { const t = el("div", "fx-trail"); t.appendChild(sub(A.trailing, { uw: true, uh: true, parent: "other" })); e.appendChild(t); }
        return e;
      }
      case "ListView": {
        if (ctx.uh) runtime("Vertical viewport was given unbounded height.", "Column ListView-ға биіктік шегін бермейді: ListView-ды Expanded(child: ListView(...)) етіп ора.");
        if (ctx.uw) runtime("BoxConstraints forces an infinite width.", "ListView-ды Expanded-ке ора.");
        e = el("div", "fx-list"); if (A.padding) pad(e, edge(A.padding));
        (A.children && A.children.k === "list" ? A.children.v : []).forEach((c) => e.appendChild(renderWidget(c, { uw: false, uh: true, parent: "other" }, info)));
        return e;
      }
      case "Icon": {
        e = el("span", "fx-icon", n.pos[0].k === "null" ? "" : ICONS[n.pos[0].v.split(".")[1]]); e.setAttribute("aria-hidden", "true");
        if (A.color) e.style.color = colorOf(A.color); if (A.size) { e.style.fontSize = A.size.v * 0.85 + "px"; e.style.width = e.style.height = A.size.v + "px"; }
        return e;
      }
      case "ElevatedButton": case "TextButton": case "OutlinedButton": {
        const on = isFn(A.onPressed); if (on) info.actions++;
        e = el("span", "fx-btn fx-" + n.name.replace("Button", "").toLowerCase() + (on ? "" : " is-off"));
        const c = sub(A.child, { uw: true, uh: true, parent: "other" }); if (c) e.appendChild(c); return e;
      }
      case "FloatingActionButton": {
        const on = isFn(A.onPressed); if (on) info.actions++;
        e = el("span", "fx-fab" + (on ? "" : " is-off")); if (A.backgroundColor) e.style.background = colorOf(A.backgroundColor);
        const c = sub(A.child, { uw: true, uh: true, parent: "other" }); if (c) e.appendChild(c); return e;
      }
      case "Checkbox": {
        e = el("span", "fx-check" + (A.value && A.value.v ? " is-on" : "") + (isFn(A.onChanged) ? "" : " is-off"));
        e.appendChild(el("span", null, A.value && A.value.v ? "✓" : ""));
        return e;
      }
      case "Divider": { e = el("div", "fx-div"); const hh = A.height ? A.height.v : 16; e.style.height = hh + "px"; e.style.setProperty("--t", ((A.thickness && A.thickness.v) || 1) + "px"); if (A.color) e.style.setProperty("--dc", colorOf(A.color)); return e; }
      default: runtime(`${n.name} мұнда виджет ретінде қолданылмайды.`);
    }
    return e;
  }
  function measure(info) {   // DOM-нан overflow өлшеу (offset* - түрлендірусіз өлшем)
    const out = [];
    info.flexes.forEach(({ e, row }) => {
      let end = 0;
      for (const c of e.children) { if (c.classList.contains("mb-ovf")) continue; const cs = getComputedStyle(c); end = Math.max(end, row ? c.offsetLeft + c.offsetWidth + parseFloat(cs.marginRight || 0) : c.offsetTop + c.offsetHeight + parseFloat(cs.marginBottom || 0)); }
      const over = end - (row ? e.clientWidth : e.clientHeight);
      if (over > 0.5) {
        const px = Math.round(over * 10) / 10;
        out.push({ row, px });
        const s = el("span", "mb-ovf " + (row ? "mb-ovf-r" : "mb-ovf-b")); s.title = `${row ? "RIGHT" : "BOTTOM"} OVERFLOWED BY ${px} PIXELS`;
        e.appendChild(s);
      }
    });
    return out;
  }
  function runPhone(code, scr, W0, H0) {
    scr.textContent = "";
    scr.style.width = W0 + "px"; scr.style.height = H0 + "px";
    const info = { flexes: [], tiles: [], actions: 0, appBarTitle: false };
    let tree, err = null, overs = [];
    try {
      tree = parseFlutter(code);
      checkTree(tree);
      if (!isWidget(tree)) throw new FlutterError("Түбірде виджет болуы керек, мысалы Scaffold(...).", "compile");
      const rootCtx = { uw: false, uh: false, parent: "other" };
      const node = tree.name === "Scaffold" ? renderWidget(tree, rootCtx, info) : (() => { const s = el("div", "fx-scaffold"), b = el("div", "fx-body"); s.appendChild(b); b.appendChild(renderWidget(tree, rootCtx, info)); return s; })();
      scr.appendChild(node);
      overs = measure(info);
    } catch (e) {
      if (!(e instanceof FlutterError)) e = new FlutterError(String(e && e.message || e), "compile");
      err = e;
      if (e.kind === "runtime") { scr.textContent = ""; const r = el("div", "fx-red"); r.appendChild(el("b", null, "Flutter қатесі")); r.appendChild(el("p", null, e.message)); scr.appendChild(r); }
      else { scr.textContent = ""; scr.appendChild(el("div", "fx-blank", "Код компиляцияланбады: консольді қара.")); }
    }
    return { tree, err, overs, info, root: tree && tree.k === "call" ? tree : null };
  }
  T.phone = (root, h) => {
    const D = h.DATA, CH = D.checks || [];
    let st = h.get("phone", null);
    if (!st || typeof st.code !== "string") st = { code: D.start || "" };
    root.innerHTML = `<div class="mb-phone">
      <div class="mb-ed"><label class="mk-f"><span>Виджеттер ағашы (Dart)</span><textarea name="code" rows="24" spellcheck="false" autocapitalize="off" autocomplete="off" class="mb-mono"></textarea></label>
        <div class="mk-row"><label class="mk-f mk-f-s"><span>Құрылғы</span><select name="dev"><option value="360">360 × 640 dp</option><option value="412">412 × 915 dp</option></select></label>
        <p class="mk-cta mk-f-b"><button type="button" class="btn" data-run>Іске қосу</button> <button type="button" class="btn secondary" data-reset>Бастапқы код</button></p></div>
        <div class="mb-con" data-con aria-live="polite"></div></div>
      <div class="mb-dev-c"><div class="mb-frame" data-fw><div class="mb-scr" data-scr></div></div><ul class="mk-tips" data-c aria-live="polite"></ul></div></div>
      <div class="mb-hidden" aria-hidden="true"><div class="mb-scr" data-scr2></div></div>`;
    const ta = root.querySelector("[name=code]"); ta.value = st.code;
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
      r.overs.forEach((o) => msgs.push(["Орналасу қатесі", `A RenderFlex overflowed by ${o.px} pixels on the ${o.row ? "right" : "bottom"}.`, o.row ? "Row балалары енге сыймады: тұрақты енді Expanded-пен алмастыр." : "Column балалары биіктікке сыймады: тізімді ListView-ға ауыстырып, Expanded-ке ора."]));
      con.innerHTML = msgs.length ? msgs.map(([t, m, hint]) => `<p class="is-no"><b>${h.esc(t)}</b></p><pre class="mb-res"><code>${h.esc(m)}</code></pre>${hint ? `<p class="mb-hint">${h.esc(hint)}</p>` : ""}`).join("") : '<p class="is-ok"><b>✓ Қате жоқ.</b></p>';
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
    };
    root.querySelector("[data-run]").addEventListener("click", run);
    root.querySelector("[name=dev]").addEventListener("change", run);
    root.querySelector("[data-reset]").addEventListener("click", () => { ta.value = D.start || ""; run(); });
    ta.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); run(); } });
    run();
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
      <div class="mk-tw" tabindex="0" role="region" aria-label="Желі профильдері бойынша нәтиже"><table class="mk-tab mb-net"><thead><tr><th>Желі</th><th>10 сұраныс</th><th>Жаңа дерек</th><th>Орташа күту</th><th>Ең ұзақ</th><th>Жаман нәтиже</th></tr></thead><tbody data-t></tbody></table></div>
      <p class="mb-leg"><span class="mb-o mb-fresh">✓</span> жаңа дерек <span class="mb-o mb-cache">⟳</span> кэш, ескертумен <span class="mb-o mb-err">!</span> қате экраны <span class="mb-o mb-bad">✗</span> жаман нәтиже</p>
      <ul class="mk-tips" data-c aria-live="polite"></ul>
      <details class="pro-ans"><summary>Осы саясаттың Dart коды</summary><pre class="pro-code"><code data-code></code></pre></details>`;
    h.fillForm(root, Object.assign({ timeout: "0", retries: "0" }, (h.get("net", {}) || {}).policy || {}));
    const draw = () => {
      const v = h.readForm(root), pol = { timeout: +v.timeout, retries: +v.retries, backoff: !!v.backoff, loading: !!v.loading, error: !!v.error, cache: !!v.cache, banner: !!v.banner };
      let badAll = 0, g3 = 0, fl = 0; const kinds = {};
      root.querySelector("[data-t]").innerHTML = profs.map((p, pi) => {
        const rows = netSim(pol, p, pi), fresh = rows.filter((r) => r.k === "fresh"), done = rows.filter((r) => isFinite(r.t) && r.k !== "hang");
        const bad = rows.filter((r) => r.bad); badAll += bad.length; bad.forEach((r) => { kinds[r.bad] = (kinds[r.bad] || 0) + 1; });
        if (p[0] === "g3") g3 = fresh.length; if (p[0] === "flaky") fl = fresh.length;
        const avg = done.length ? done.reduce((s, r) => s + r.t, 0) / done.length : 0, mx = rows.some((r) => !isFinite(r.t)) ? Infinity : Math.max(0, ...rows.map((r) => r.t));
        const cell = (r) => { const c = r.bad ? "mb-bad" : r.k === "fresh" ? "mb-fresh" : r.show.startsWith("кэш") ? "mb-cache" : "mb-err"; return `<span class="mb-o ${c}" title="${h.esc(`${r.i + 1}: ${r.show}${isFinite(r.t) ? ", " + r1(r.t / 1000) + " с" : ""}${r.bad ? " - " + r.bad : ""}`)}">${{ "mb-bad": "✗", "mb-fresh": "✓", "mb-cache": "⟳", "mb-err": "!" }[c]}</span>`; };
        return `<tr><th>${h.esc(p[1])}</th><td class="mb-cells">${rows.map(cell).join("")}</td><td>${fresh.length} / 10</td><td>${done.length ? r1(avg / 1000) + " с" : "-"}</td><td>${isFinite(mx) ? r1(mx / 1000) + " с" : "∞"}</td><td class="${bad.length ? "is-no" : "is-ok"}">${bad.length ? "✗ " + bad.length : "✓ 0"}</td></tr>`;
      }).join("");
      const list = Object.entries(kinds).map(([t, n]) => [`${t}: ${n}`, false]);
      list.push([`Баяу 3G-де жаңа дерек: ${g3} / 10 (керегі кемінде 8)`, g3 >= 8, "Timeout тым қысқа болса, баяу желіде сұраныс үзіле береді."]);
      list.push([`Тұрақсыз желіде жаңа дерек: ${fl} / 10 (керегі кемінде 8)`, fl >= 8, "Уақытша қатеге қайталау көмектеседі."]);
      list.unshift(["Төрт желіде жаман нәтиже жоқ", badAll === 0, ""]);
      root.querySelector("[data-c]").innerHTML = checks(h, list);
      root.querySelector("[data-code]").textContent = `Future<List<Habit>> load() async {\n  for (var i = 0; ; i++) {\n    try {\n      final res = await http.get(uri)${pol.timeout ? `.timeout(const Duration(seconds: ${pol.timeout}))` : ""};\n`
        + `      if (res.statusCode != 200) throw Exception('HTTP \${res.statusCode}');\n      final habits = parseHabits(res.body);${pol.cache ? "\n      await cache.save(res.body);" : ""}\n      return habits;\n    } catch (e) {\n      if (i >= ${pol.retries}) ${pol.cache ? "return cache.load(); // экранда: " + (pol.banner ? "«Желі жоқ, дерек ескі» белгісі" : "ЕСКЕРТУ ЖОҚ") : "rethrow; // экранда: " + (pol.error ? "қате және «Қайталау»" : "ЕШТЕҢЕ ЖОҚ")};\n`
        + `${pol.backoff ? "      await Future.delayed(Duration(milliseconds: 500 * (1 << i)));\n" : ""}    }\n  }\n}\n// Жүктелу индикаторы: ${pol.loading ? "бар" : "ЖОҚ"}`;
      h.put("net", { policy: v, ok: badAll === 0 && g3 >= 8 && fl >= 8, bad: badAll, g3, flaky: fl });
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
  const parseOffs = (t) => { const s = String(t || "").trim(); if (!s) return []; const a = s.split(/[\s,;]+/).filter(Boolean).map(Number); return a.every((x) => Number.isInteger(x) && x >= -60 && x <= 30) ? a : null; };
  T.streak = (root, h) => {
    const mut = h.DATA.mutants || [];
    let st = h.get("streak", null);
    if (!st || !Array.isArray(st.tests)) st = { tests: [] };
    root.innerHTML = `<form data-f class="mk-row">${h.field("offs", "Белгіленген күндер (0 - бүгін, -1 - кеше), бос - бос тізім", "0, -1, -2")}
        ${h.field("exp", "Спецификация бойынша streak", "3", "number")}<p class="mk-f-b"><button class="btn" type="submit">Тест қосу</button></p></form>
      <p data-msg aria-live="polite"></p>
      <div class="mk-grid2"><div><h3>Тесттер</h3><ol class="mb-tests" data-l></ol></div>
        <div class="mk-out"><h3>Мутанттар</h3><ol class="mb-muts" data-m aria-live="polite"></ol></div></div>
      <details class="pro-ans"><summary>package:test форматында</summary><pre class="pro-code"><code data-code></code></pre></details>`;
    const run = (o, fn) => { try { return fn(o); } catch (e) { return e.message; } };
    const draw = () => {
      const killed = new Set();
      st.tests.forEach((t) => { t.invalid = STREAK.ok(t.offs) !== t.exp; t.killed = t.invalid ? [] : mut.map(([id]) => id).filter((id) => run(t.offs, STREAK[id]) !== t.exp); t.killed.forEach((k) => killed.add(k)); });
      root.querySelector("[data-l]").innerHTML = st.tests.map((t, i) => `<li class="${t.invalid ? "is-no" : "is-ok"}"><code>[${t.offs.join(", ")}]</code> → ${t.exp}
        <small>${t.invalid ? "✗ Қате тест: дұрыс нұсқа басқа нәтиже береді. Спецификацияны қайта оқы." : t.killed.length ? "ұстады: " + t.killed.map((k) => mut.findIndex((m) => m[0] === k) + 1 + "-мутант").join(", ") : "ешбір мутантты ұстамады"}</small>
        <button type="button" class="mk-link" data-del="${i}">Өшіру</button></li>`).join("") || "<li>Әзірге тест жоқ.</li>";
      root.querySelector("[data-m]").innerHTML = mut.map(([id, d], i) => `<li class="${killed.has(id) ? "is-ok" : "is-no"}"><b>${i + 1}-мутант: ${killed.has(id) ? "✓ ұсталды" : "тірі"}</b>${killed.has(id) ? `<small>${h.esc(d)}</small>` : ""}</li>`).join("");
      const inv = st.tests.filter((t) => t.invalid).length;
      root.querySelector("[data-code]").textContent = `import 'package:test/test.dart';\n\nvoid main() {\n  final today = DateTime(2026, 12, 4);\n  List<DateTime> days(List<int> offsets) =>\n      offsets.map((d) => today.add(Duration(days: d))).toList();\n\n`
        + st.tests.filter((t) => !t.invalid).map((t, i) => `  test('${i + 1}: [${t.offs.join(", ")}]', () {\n    expect(streak(days([${t.offs.join(", ")}]), today), ${t.exp});\n  });\n`).join("\n") + "}";
      h.put("streak", { tests: st.tests.map(({ offs, exp }) => ({ offs, exp })), killed: killed.size, invalid: inv, count: st.tests.length, ok: killed.size === mut.length && inv === 0 });
    };
    root.querySelector("[data-f]").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(e.target), o = parseOffs(v.offs), x = Number(v.exp), msg = root.querySelector("[data-msg]");
      if (o === null) { msg.className = "is-no"; msg.textContent = "Күндерді -60 пен 30 аралығындағы бүтін сандар етіп, үтірмен жаз: 0, -1, -2."; return; }
      if (v.exp === "" || !Number.isInteger(x) || x < 0) { msg.className = "is-no"; msg.textContent = "Күтілетін нәтиже - 0 не одан үлкен бүтін сан."; return; }
      if (st.tests.length >= 20) { msg.className = "is-no"; msg.textContent = "Тест көп: артығын өшір."; return; }
      st.tests.push({ offs: o, exp: x }); msg.textContent = ""; e.target.reset(); draw();
    });
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (b) { st.tests.splice(+b.dataset.del, 1); draw(); } });
    draw();
  };

  // ================================================================ 10. Паспорт жинағы
  T.passport = (root, h) => {
    const s = (k) => h.get(k, {}) || {};
    const dv = s("device"), nl = s("nulls"), pp = s("pipeline"), md = s("model"), ap = s("api"), lp = s("loop"), ph = s("phone"), nt = s("net"), sk = s("streak");
    const loopN = Object.values(lp.solved || {}).filter(Boolean).length, pol = nt.policy || {};
    const parts = [
      ["Экран өлшемдері (1-сабақ)", !!dv.pack, dv.form ? `${dv.n} батырма, ${dv.mode === "expanded" ? "Expanded" : "тұрақты ен"}, биіктігі ${dv.height} dp, мәтін масштабы ${r1(num(dv.scale, 1))}.` : "", "m01"],
      ["Null safety (2-сабақ)", (nl.score || 0) >= 10, nl.answered ? `${nl.score} / 12 дұрыс.` : "", "m02"],
      ["Коллекциялар (3-сабақ)", (pp.solved || []).length >= 3, pp.solved ? `${pp.solved.length} / 3 тапсырма шешілді.` : "", "m03"],
      ["Асинхронды код (5-сабақ)", loopN >= 4, `${loopN} / 4 бағдарлама дұрыс болжанды.`, "m05"],
      ["Басты экран (6-сабақ)", !!ph.ok, ph.code ? `${ph.tiles || 0} әдет, overflow ${ph.res && ph.res.fit ? "жоқ" : "бар"} (360 dp).` : "", "m06"],
      ["Дерек моделі (7-сабақ)", !!ap.ok, ap.records ? `${ap.parsed} / ${ap.records} жазба оқылды, ${ap.mapped} / 7 өріс.` : "", "m07"],
      ["Желі саясаты (8-сабақ)", !!nt.ok, nt.policy ? `Timeout ${+pol.timeout ? pol.timeout + " с" : "жоқ"}, ${pol.retries} қайталау${pol.backoff ? " (өсетін кідіріс)" : ""}, кэш ${pol.cache ? "бар" : "жоқ"}; баяу 3G-де ${nt.g3} / 10, тұрақсыз желіде ${nt.flaky} / 10, жаман нәтиже ${nt.bad}.` : "", "m08"],
      ["Тесттер (9-сабақ)", !!sk.ok, sk.count ? `${sk.count} тест, ${sk.killed} / 5 мутант ұсталды.` : "", "m09"],
    ];
    root.innerHTML = `<div class="mb-pass" data-doc>
      <h3>«Әдет» 1.0: техникалық паспорт</h3><p class="mb-sim">Оқу жобасы: шартты компания (Simulated Industry Project) · AO17 Technologies · тапсырыс беруші: «Тұлпар» спорт мектебі (ойдан алынған)</p>
      ${h.field("goal", "Мақсаты: кімге және қандай мәселені шешеді (бір сөйлем)", "Спорт мектебінің оқушылары күнделікті әдетін 10 секундта белгілейді ...")}
      ${h.field("user", "Негізгі пайдаланушы", "12-17 жастағы оқушы, телефоны Android, интернеті тұрақсыз")}
      <ol class="au-parts">${parts.map(([t, ok, txt, lid]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b><p>${h.esc(txt) || "Әзірге бос."}</p>${ok ? "" : `<a href="${lid}.html#tool">Сабаққа оралу</a>`}</li>`).join("")}</ol>
      <label class="mk-f"><span>Бұл нұсқада жоқ: әр жолға бір шектеу (кемінде 3)</span><textarea name="notInScope" rows="4" placeholder="Деректер тек құрылғыда, синхрондау жоқ&#10;Хабарландыру жоқ&#10;Тек қазақ тілі"></textarea></label>
      ${h.field("next", "Келесі қадам (2-нұсқа)", "Firebase арқылы синхрондау және күнделікті еске салу")}
      <p class="mk-big" data-n aria-live="polite"></p></div>
      <p class="mk-cta"><button type="button" class="btn secondary" data-copy>Көшіру</button> <button type="button" class="btn secondary" data-print>Басып шығару</button> <button type="button" class="btn secondary" data-json>JSON-ға жүктеу</button></p>
      <p class="mk-note">«Көшіру» паспортты README.md (Markdown) түрінде көшіреді. Тексеріс тек толықтықты көрсетеді: сапасын рубрика бойынша өзің не мұғалімің бағалайды.</p>`;
    h.fillForm(root, s("passport"));
    const total = parts.length + 3;
    const draw = () => {
      const v = h.readForm(root), n = parts.filter((p) => p[1]).length + (v.goal.trim().length > 10 ? 1 : 0) + (v.user.trim().length > 3 ? 1 : 0) + (lines(v.notInScope).length >= 3 ? 1 : 0);
      root.querySelector("[data-n]").innerHTML = `Дайындығы: <b>${n} / ${total}</b>` + (n === total ? ". Паспортты қорғауға болады ✓" : "");
      h.put("passport", v);
      return v;
    };
    const readme = (v) => `# Әдет 1.0\n\n> Оқу жобасы, шартты компания (Simulated Industry Project): AO17 Technologies. Тапсырыс беруші «Тұлпар» спорт мектебі ойдан алынған.\n\n`
      + `## Мақсаты\n\n${v.goal || "-"}\n\n**Пайдаланушы:** ${v.user || "-"}\n\n## Не дайын\n\n${parts.map(([t, ok, txt]) => `- [${ok ? "x" : " "}] **${t}**: ${txt || "дайын емес"}`).join("\n")}\n\n`
      + (md.code ? "## Дерек моделі (4-сабақ)\n\n```dart\n" + md.code + "\n```\n\n" : "")
      + (ap.code ? "## Сервердің жауабына модель (7-сабақ)\n\n```dart\n" + ap.code + "\n```\n\n" : "")
      + `## Бұл нұсқада жоқ\n\n${lines(v.notInScope).map((x) => "- " + x).join("\n") || "-"}\n\n## Келесі қадам\n\n${v.next || "-"}\n\n`
      + "## Шектеу\n\nDart коды AO17 құралдарында браузерде орындалған жоқ: нәтижелер Dart 3 ережесі бойынша тексерілген үлгі. Нақты құрылғыда Flutter SDK-мен қайта тексеру керек.\n";
    root.addEventListener("input", draw);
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
