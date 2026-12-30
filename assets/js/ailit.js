/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 ЖИ сауаттылығы академиясының 9 құралы (tools/academy/ailit.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «ЖИ сауаттылығының паспортын» белгілейді.
   Ешбір құрал ЖИ қызметіне не интернетке жүгінбейді: «Машинаны үйрет» пен «Жақын көрші» - евклид қашықтығымен ең жақын көрші,
   «Нейрон» - перцептрон (w ← w + η(y − ŷ)x), «Шифр» - қазақ әліпбиіндегі Цезарь, жиілік талдауы және XOR. Дерек тек localStorage «ao17:ailit». */
(function () {
  "use strict";
  const W = typeof window !== "undefined" ? window : globalThis;   // node --test (tests/academy/ailit.test.js)
  const T = W.AO17SkillTools = W.AO17SkillTools || {};
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(x) ? x : d; };
  const r2 = (x) => Math.round(x * 100) / 100;
  const dec = (x) => String(r2(x)).replace(".", ",");
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const live = (root, f) => { root.addEventListener("input", f); root.addEventListener("change", f); f(); };

  // ---------------------------------------------------------------- таза функциялар (тесттер де қолданады)
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // k жақын көрші: points = [[x, y, белгі]], тең дауыста ең жақын көршінің белгісі жеңеді
  function knn(points, q, k) {
    const near = points.map((p, i) => ({ i, d: dist(p, q), c: p[2] })).sort((a, b) => a.d - b.d || a.i - b.i).slice(0, Math.max(1, k));
    const votes = {};
    near.forEach((n) => { votes[n.c] = (votes[n.c] || 0) + 1; });
    const best = Math.max(...Object.values(votes));
    const win = near.find((n) => votes[n.c] === best).c;
    return { label: win, near, votes };
  }
  const step = (z) => (z >= 0 ? 1 : 0);
  const GATES = { and: [0, 0, 0, 1], or: [0, 1, 1, 1], xor: [0, 1, 1, 0] };
  const XS = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const neuronRows = (w1, w2, b) => XS.map(([a, c]) => { const z = w1 * a + w2 * c + b; return { x: [a, c], z, y: step(z) }; });
  // Перцептронның бір дәуірі: төрт мысал ретімен, η - оқу қадамы
  function epoch(w, target, eta) {
    let [w1, w2, b] = w, errs = 0;
    XS.forEach(([a, c], k) => {
      const y = step(w1 * a + w2 * c + b), e = GATES[target][k] - y;
      if (e) { errs++; w1 = r2(w1 + eta * e * a); w2 = r2(w2 + eta * e * c); b = r2(b + eta * e); }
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
  // Промпттың бес бөлігі: белгі сөздер (DATA.parts) мәтінде бар ма
  function promptParts(text, parts) {
    const t = " " + String(text || "").toLowerCase() + " ";
    return parts.map(([k, , ws]) => [k, ws.some((w) => t.includes(w))]);
  }

  // ---------------------------------------------------------------- 1, 2, 5, 6. Екі жауапты жағдайлар
  function cases(root, h, key, extra) {
    const C = h.DATA.cases || [], st = h.get(key, null) || {};
    root.innerHTML = `<form class="al-cases" data-f novalidate>${C.map(([t], k) => `<fieldset class="mk-q al-case" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> ${h.esc(t)}</legend>
      <label class="mk-opt"><input type="radio" name="c${k}" value="1"> <span>${h.esc(h.DATA.yes)}</span></label><label class="mk-opt"><input type="radio" name="c${k}" value="0"> <span>${h.esc(h.DATA.no)}</span></label>
      <p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>${extra || ""}`;
    const form = root.querySelector("[data-f]");
    (st.ans || []).forEach((a, k) => { if (a != null) { const i = form.querySelector(`input[name=c${k}][value="${a}"]`); if (i) i.checked = true; } });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = 0, empty = 0;
      const ans = C.map(([, yes, why], k) => {
        const fs = form.querySelector(`[data-k="${k}"]`), p = fs.querySelector("input:checked"), good = !!p && (p.value === "1") === yes;
        fs.classList.toggle("is-ok", good); fs.classList.toggle("is-bad", !!p && !good);
        fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.toggle("is-right", !!p && (o.querySelector("input").value === "1") === yes));
        const w = fs.querySelector(".mk-why");
        w.hidden = !p;
        w.textContent = why;
        if (good) ok++;
        if (!p) empty++;
        return p ? +p.value : null;
      });
      root.querySelector("[data-s]").textContent = `${ok} / ${C.length} дұрыс.` + (empty ? ` Жауапсыз: ${empty}.` : ok === C.length ? " Тамаша ✓" : " Түсіндірмені оқып, қайта қара.");
      h.put(key, Object.assign({}, h.get(key, null) || {}, { ans, score: ok }));
    });
    return st;
  }
  T.spot = (root, h) => { cases(root, h, "spot"); };
  T.safe = (root, h) => { cases(root, h, "safe"); };
  T.verify = (root, h) => { cases(root, h, "verify"); };
  T.honest = (root, h) => {
    const USES = [["u1", "Тақырыпты түсінуге"], ["u2", "Жоспар не идея құруға"], ["u3", "Емле мен грамматиканы тексеруге"], ["u4", "Жаттығу сұрақтарын жасатуға"]];
    const st = cases(root, h, "honest", `<h3>Ашықтық жазбасы</h3><div class="mk-grid2"><div><p class="mk-f"><span>ЖИ-ді не үшін пайдаландың</span></p>
      ${USES.map(([k, t]) => `<label class="mk-opt"><input type="checkbox" name="${k}"> <span>${t}</span></label>`).join("")}
      ${h.field("tool", "Қандай ЖИ құралы", "Мысалы: чат-бот")}${h.field("mine", "Не толық сенікі", "Мәтін, қорытынды және мысалдар")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big">Жазбаң</p><p class="al-note" data-n></p><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`);
    const box = root.querySelector(".mk-grid2");
    h.fillForm(box, st.note || null);
    const draw = () => {
      const v = h.readForm(box), used = USES.filter(([k]) => v[k]).map(([, t]) => t.toLowerCase());
      const txt = used.length ? `ЖИ-ді (${String(v.tool || "").trim() || "ЖИ құралы"}) ${used.join(", ")} пайдаландым. ${String(v.mine || "").trim() ? `Менікі: ${String(v.mine).trim()}.` : "Мәтін мен қорытындылар - менікі."}` : "ЖИ-ді не үшін пайдаланғаныңды белгіле.";
      root.querySelector("[data-n]").textContent = txt;
      h.put("honest", Object.assign({}, h.get("honest", null) || {}, { note: v, noteOk: used.length > 0 }));
      return txt;
    };
    live(box, draw);
    h.copyBtn(root.querySelector("[data-copy]"), draw);
  };

  // ---------------------------------------------------------------- 3. Машинаны үйрет
  T.teach = (root, h) => {
    const I = h.DATA.items || [], st = h.get("teach", null) || {};
    const SETS = { two: [0, 4], sweet: [0, 1, 2, 3, 8, 10], mix: [0, 2, 3, 4, 5, 6] };
    root.innerHTML = `<p class="al-btns"><button type="button" class="btn secondary" data-set="two">Тек 2 мысал</button>
      <button type="button" class="btn secondary" data-set="sweet">Тек жемістер (біржақты)</button><button type="button" class="btn secondary" data-set="mix">Аралас 6 мысал</button></p>
      <div class="mk-grid2"><ul class="al-items">${I.map(([n, s, sw, c], k) => `<li><label class="mk-opt"><input type="checkbox" name="t${k}"> <span><b>${h.esc(n)}</b> <small>үлкендігі ${s}, тәттілігі ${sw} · ${h.esc(c)}</small></span></label><span class="al-guess" data-g="${k}"></span></li>`).join("")}</ul>
      <div class="mk-out" aria-live="polite"><svg class="al-svg" viewBox="0 0 220 220" role="img" aria-label="Заттардың үлкендігі мен тәттілігі"><g data-plot></g></svg><p class="mk-big" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    const list = root.querySelector(".al-items");
    (st.train || [0, 4, 5, 2]).forEach((k) => { const i = list.querySelector(`[name=t${k}]`); if (i) i.checked = true; });
    root.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => {
      const s = SETS[b.dataset.set];
      list.querySelectorAll("input").forEach((i, k) => { i.checked = s.includes(k); });
      draw();
    }));
    const P = (v) => 20 + (v - 1) * 20;
    const draw = () => {
      const train = I.map((_, k) => k).filter((k) => list.querySelector(`[name=t${k}]`).checked);
      const pts = train.map((k) => [I[k][1], I[k][2], I[k][3]]);
      let ok = 0, n = 0;
      I.forEach((it, k) => {
        const g = list.querySelector(`[data-g="${k}"]`);
        if (train.includes(k) || !pts.length) { g.textContent = train.includes(k) ? "мысал" : ""; g.className = "al-guess"; return; }
        const r = knn(pts, [it[1], it[2]], 1), good = r.label === it[3];
        n++; if (good) ok++;
        g.textContent = `машина: ${r.label} ${good ? "✓" : "✗"}`;
        g.className = "al-guess " + (good ? "is-ok" : "is-no");
      });
      root.querySelector("[data-plot]").innerHTML = '<path class="al-ax" d="M10 210H215M10 210V5"/>' + I.map((it, k) => {
        const tr = train.includes(k), cls = it[3] === "жеміс" ? "al-a" : "al-b";
        return `<circle class="${cls}${tr ? " al-tr" : ""}" cx="${P(it[1])}" cy="${220 - P(it[2])}" r="${tr ? 7 : 5}"><title>${h.esc(it[0])}</title></circle>`;
      }).join("") + '<text class="al-tk" x="212" y="205" text-anchor="end">үлкендігі →</text><text class="al-tk" x="14" y="14">тәттілігі ↑</text>';
      const acc = n ? ok / n : 0, both = new Set(pts.map((p) => p[2])).size === 2;
      root.querySelector("[data-s]").innerHTML = pts.length && n ? `Дәлдік: <b>${ok} / ${n}</b> (${Math.round(acc * 100)}%)` : "Мысал белгіле.";
      const res = [["Кемінде 4 мысал", pts.length >= 4, "Мысал көбейсе, машина дұрысырақ болады."],
        ["Екі түрдің де мысалы бар", both, "Тек жеміс көрсетсең, машина бәрін жеміс дейді: бұл біржақтылық."],
        ["Дәлдік 80%-дан жоғары", n > 0 && acc >= 0.8, "Ұқсас емес мысалдарды қос."]];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("teach", { train, acc: r2(acc), ok: res.every((x) => x[1]) });
    };
    live(list, draw);
  };

  // ---------------------------------------------------------------- 4. Промпт тексерушісі
  T.prompt = (root, h) => {
    const parts = h.DATA.parts || [], st = h.get("prompt", null) || {};
    const TIP = { role: "«Сен ... ретінде жауап бер» деп рөл бер.", task: "Етістікпен нақты тапсырма жаз: түсіндір, салыстыр, құрастыр.", context: "Кімге және не үшін екенін айт: «7-сынып оқушысына, сабаққа».",
      format: "Жауаптың түрін көрсет: «5 тармақпен», «кестемен».", check: "«Білмесең, айт; ойдан шығарма» деп тексеру шартын қос." };
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("p", "Промптың (ешқайда жіберілмейді)", "Сен биология мұғалімісің. 7-сынып оқушысына фотосинтезді 5 тармақпен түсіндір. Білмесең, айт.", "area")}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Мысал промпт</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    const ta = root.querySelector("[name=p]");
    ta.rows = 6;
    if (st.p) ta.value = st.p;
    root.querySelector("[data-ex]").addEventListener("click", () => { ta.value = "Сен тарих мұғалімісің. 8-сынып оқушысына Қазақ хандығының құрылуын 5 тармақпен түсіндір, әр тармақта бір дата болсын. Сенімсіз болсаң, соны айт, ойдан шығарма."; draw(); });
    const draw = () => {
      const got = promptParts(ta.value, parts), n = got.filter((g) => g[1]).length;
      root.querySelector("[data-s]").innerHTML = ta.value.trim() ? `Бөлік: <b>${n} / ${parts.length}</b>` : "Промптыңды жаз.";
      root.querySelector("[data-r]").innerHTML = ta.value.trim() ? checks(h, got.map(([k, ok], i) => [parts[i][1], ok, TIP[k]])) : "";
      h.put("prompt", { p: ta.value, n, ok: n === parts.length });
    };
    live(root, draw);
  };

  // ---------------------------------------------------------------- 7. Нейрон зертханасы
  T.neuron = (root, h) => {
    const st = h.get("neuron", null) || {};
    const nf = (name, label, v) => `<label class="mk-f"><span>${label}</span><input name="${name}" type="number" step="0.1" value="${v}" autocomplete="off"></label>`;
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Мақсат</span><select name="target"><option value="and">ЖӘНЕ</option><option value="or">НЕМЕСЕ</option><option value="xor">XOR</option></select></label>
      <div class="mk-row">${nf("w1", "Салмақ w₁", 0.2)}${nf("w2", "Салмақ w₂", 0.2)}${nf("b", "Ығысу b", -0.5)}</div>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-train>Оқыт (1 дәуір, η = 0,1)</button> <button type="button" class="btn secondary" data-reset>Нөлден бастау</button></p><p class="al-log" data-log aria-live="polite"></p></div>
      <div class="mk-out" aria-live="polite"><table class="al-tab"><thead><tr><th>x₁</th><th>x₂</th><th>z</th><th>ŷ</th><th>керек</th></tr></thead><tbody data-t></tbody></table><p class="mk-big" data-s></p></div></div>`;
    h.fillForm(root, st.v || null);
    let ep = 0;
    const draw = () => {
      const v = h.readForm(root), w1 = num(v.w1, 0), w2 = num(v.w2, 0), b = num(v.b, 0), g = GATES[v.target] || GATES.and;
      const rows = neuronRows(w1, w2, b), good = rows.filter((r, k) => r.y === g[k]).length;
      root.querySelector("[data-t]").innerHTML = rows.map((r, k) => `<tr class="${r.y === g[k] ? "is-ok" : "is-no"}"><td>${r.x[0]}</td><td>${r.x[1]}</td><td>${dec(r.z)}</td><td>${r.y}</td><td>${g[k]}</td></tr>`).join("");
      root.querySelector("[data-s]").innerHTML = `Дұрыс: <b>${good} / 4</b>` + (good === 4 ? " ✓ нейрон үйренді" : v.target === "xor" ? ". Бір нейрон XOR-ды шеше алмайды: нүктелерді бір түзу бөлмейді." : "");
      const prev = h.get("neuron", null) || {};
      h.put("neuron", { v, ok: good === 4 && v.target !== "xor" ? true : !!prev.ok, last: good });
    };
    root.querySelector("[data-train]").addEventListener("click", () => {
      const v = h.readForm(root), r = epoch([num(v.w1, 0), num(v.w2, 0), num(v.b, 0)], v.target || "and", 0.1);
      ep++;
      h.fillForm(root, { w1: r.w[0], w2: r.w[1], b: r.w[2] });
      root.querySelector("[data-log]").textContent = `${ep}-дәуір: ${r.errs} қате, жаңа салмақ w₁ = ${dec(r.w[0])}, w₂ = ${dec(r.w[1])}, b = ${dec(r.w[2])}.` + (r.errs ? "" : " Қате жоқ: салмақ өзгермеді.");
      draw();
    });
    root.querySelector("[data-reset]").addEventListener("click", () => { ep = 0; h.fillForm(root, { w1: 0, w2: 0, b: 0 }); root.querySelector("[data-log]").textContent = ""; draw(); });
    live(root, draw);
  };

  // ---------------------------------------------------------------- 8. Жақын көрші зертханасы
  T.knn = (root, h) => {
    const P = h.DATA.points || [], st = h.get("knn", null) || {};
    const S = (v) => 16 + v * 20;
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row"><label class="mk-f"><span>Оқу сағаты, x (0-10)</span><input name="x" type="number" step="0.5" min="0" max="10" value="5"></label>
      <label class="mk-f"><span>Ұйқы ұпайы, y (0-10)</span><input name="y" type="number" step="0.5" min="0" max="10" value="6"></label></div>
      <label class="mk-f"><span>k</span><select name="k"><option>1</option><option selected>3</option><option>5</option><option>7</option></select></label>
      <p class="al-hint">Нүктені суреттің өзіне басып та қоюға болады.</p><ol class="al-near" data-n></ol></div>
      <div class="mk-out" aria-live="polite"><svg class="al-svg al-click" viewBox="0 0 232 232" role="img" aria-label="Оқушылардың нүктелері және жаңа оқушы"><g data-plot></g></svg><p class="mk-big" data-s></p></div></div>`;
    h.fillForm(root, st.v || null);
    const svg = root.querySelector("svg");
    svg.addEventListener("click", (e) => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 232, y = (e.clientY - r.top) / r.height * 232;
      h.fillForm(root, { x: Math.max(0, Math.min(10, Math.round((x - 16) / 10) / 2)), y: Math.max(0, Math.min(10, Math.round((216 - y) / 10) / 2)) });
      draw();
    });
    const draw = () => {
      const v = h.readForm(root), q = [Math.max(0, Math.min(10, num(v.x, 5))), Math.max(0, Math.min(10, num(v.y, 5)))], k = Math.round(num(v.k, 3));
      const r = knn(P, q, k), ids = new Set(r.near.map((n) => n.i));
      const rad = r.near[r.near.length - 1].d * 20;
      root.querySelector("[data-plot]").innerHTML = '<path class="al-ax" d="M16 216H228M16 216V4"/>'
        + `<circle class="al-ring" cx="${S(q[0])}" cy="${232 - S(q[1])}" r="${rad.toFixed(1)}"/>`
        + P.map((p, i) => `<circle class="${p[2] === "иә" ? "al-a" : "al-b"}${ids.has(i) ? " al-tr" : ""}" cx="${S(p[0])}" cy="${232 - S(p[1])}" r="${ids.has(i) ? 7 : 5}"><title>(${p[0]}, ${p[1]}) ${p[2]}</title></circle>`).join("")
        + `<rect class="al-q" x="${S(q[0]) - 6}" y="${232 - S(q[1]) - 6}" width="12" height="12" rx="2"/>`;
      root.querySelector("[data-n]").innerHTML = r.near.map((n) => `<li>(${P[n.i][0]}, ${P[n.i][1]}) - ${h.esc(n.c)}, d = ${dec(n.d)}</li>`).join("");
      root.querySelector("[data-s]").innerHTML = `Болжам: <b>${r.label === "иә" ? "өтеді" : "өтпейді"}</b> (${Object.entries(r.votes).map(([c, n]) => `${c}: ${n}`).join(", ")})`;
      const prev = h.get("knn", null) || {}, tried = Array.from(new Set((prev.tried || []).concat(k))).sort((a, b) => a - b);
      h.put("knn", { v, tried, ok: tried.length >= 2 });
    };
    live(root, draw);
  };

  // ---------------------------------------------------------------- 9. Шифр зертханасы
  T.cipher = (root, h) => {
    const abc = h.DATA.abc || "", st = h.get("cipher", null) || {};
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("t", "Мәтін (ешқайда жіберілмейді және сақталмайды)", "Сәлем, ертең кітапханада кездесеміз", "area")}
      <div class="mk-row"><label class="mk-f"><span>Кілт k (1-41)</span><input name="k" type="number" min="1" max="41" value="3"></label></div>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-enc>Шифрла</button> <button type="button" class="btn secondary" data-dec>Шифрын аш</button> <button type="button" class="btn secondary" data-brk>Кілтсіз бұз</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big">Нәтиже</p><p class="al-out" data-o></p><p class="al-log" data-b></p></div></div>
      <h3>XOR: байттарды кілтпен араластыру</h3><div class="mk-grid2"><div>${h.field("xt", "Мәтін", "AO17")}${h.field("xk", "Кілт", "кілт")}</div>
      <div class="mk-out" aria-live="polite"><p class="al-hex" data-x></p></div></div>`;
    const box = root.querySelector(".mk-grid2"), out = root.querySelector("[data-o]");
    const mark = (k) => { const s = Object.assign({}, h.get("cipher", null) || st); s[k] = true; s.ok = !!(s.enc && s.broke); h.put("cipher", s); };
    const K = () => Math.round(num(h.readForm(box).k, 3));
    root.querySelector("[data-enc]").addEventListener("click", () => { out.textContent = caesar(h.readForm(box).t || "Сәлем, ертең кітапханада кездесеміз", K(), abc); mark("enc"); });
    root.querySelector("[data-dec]").addEventListener("click", () => { out.textContent = caesar(h.readForm(box).t, -K(), abc); });
    root.querySelector("[data-brk]").addEventListener("click", () => {
      const t = h.readForm(box).t || out.textContent, f = freq(t, abc).slice(0, 5), g = guesses(t, abc);
      if (!g.length) { root.querySelector("[data-b]").textContent = "Бұзатын шифрлы мәтінді жаз не алдымен шифрла."; return; }
      root.querySelector("[data-b]").innerHTML = `Ең жиі әріптер: ${f.map(([c, n]) => `«${h.esc(c)}» ${n}`).join(", ")}. Ең жиісі «а» болса, кілт = <b>${g[0]}</b>; «е» болса - ${g[1]}; «ы» болса - ${g[2]}.`
        + `<br>k = ${g[0]} болса: <i>${h.esc(caesar(t, -g[0], abc).slice(0, 120))}</i>`;
      mark("broke");
    });
    const xd = () => {
      const v = h.readForm(root.querySelectorAll(".mk-grid2")[1]), pb = bytes(v.xt || "AO17"), c = xor(pb, v.xk || "кілт"), back = new TextDecoder().decode(new Uint8Array(xor(c, v.xk || "кілт")));
      root.querySelector("[data-x]").innerHTML = `Мәтіннің байттары: <code>${hex(pb)}</code><br>XOR кілтпен: <code>${hex(c)}</code><br>Қайта XOR: <b>${h.esc(back)}</b> - сол кілт шифрды ашады.`;
    };
    live(root.querySelectorAll(".mk-grid2")[1], xd);
  };

  W.AO17SkillPack = Object.assign(W.AO17SkillPack || {}, {
    spot: (s) => ((s.spot || {}).score || 0) >= 7,
    safe: (s) => ((s.safe || {}).score || 0) >= 7,
    prompt: (s) => !!(s.prompt || {}).ok,
    verify: (s) => ((s.verify || {}).score || 0) >= 7,
    honest: (s) => ((s.honest || {}).score || 0) >= 7 && !!(s.honest || {}).noteOk,
    neuron: (s) => !!(s.neuron || {}).ok,
  });
  W.AO17AiLit = { knn, dist, epoch, neuronRows, caesar, freq, guesses, xor, bytes, hex, promptParts, GATES };   // тесттер үшін
})();
