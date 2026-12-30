/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 QA & Test Automation академиясының 1-модуліндегі 10 құрал (tools/academy/qa.py). Қозғалтқыш - assets/js/career.js:
   ол осы файлдан кейін жүктеліп, window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен
   «Себет» 1.5-тің тест стратегиясын белгілейді. Bug Arena - тек браузерде жұмыс істейтін оқу стенді (ештеңе ешқайда жіберілмейді),
   пайдаланушы мәтіні тек h.esc не textContent арқылы шығады. Құралдардағы уақыт, тұрақсыздық және жасырын ақаулар - оқуға арналған шартты модель.
   Дерек тек осы құрылғыда (localStorage «ao17:qa»): quality, reqs, bva, dtable, pyramid, arena, release, cases, promo, plan. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const dec = (x, d) => x.toFixed(d).replace(".", ",");
  const pct = (p) => dec(p * 100, 1) + "%";
  function download(name, obj) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const msgList = (h, errs) => errs.map((e) => `<li class="is-no">✗ ${h.esc(e)}</li>`).join("");

  // ================================================================ 1. Сапа картасы
  T.quality = (root, h) => {
    const items = h.DATA.items || [], opts = h.DATA.opts || [];
    let st = h.get("quality", null);
    if (!st || typeof st.ans !== "object" || !st.ans) st = { ans: {} };
    root.innerHTML = `<ol class="qa-cards">${items.map((it, i) => `<li class="qa-card" data-i="${i}"><p class="qa-cq">${h.esc(it.t)}</p>
        <label class="mk-f"><span>${i + 1}-шағым: сапаның сипаттамасы</span><select name="q${i}"><option value="">Таңда...</option>${opts.map((o, j) => `<option value="${j}">${h.esc(o)}</option>`).join("")}</select></label>
        <div class="qa-why" data-r aria-live="polite"></div></li>`).join("")}</ol>
      <p class="mk-big" data-n aria-live="polite"></p><p class="mk-cta"><button type="button" class="btn secondary" data-reset>Қайта бастау</button></p>`;
    const draw = () => {
      let score = 0, n = 0;
      items.forEach((it, i) => {
        const li = root.querySelector(`[data-i="${i}"]`), sel = li.querySelector("select"), a = st.ans[i], r = li.querySelector("[data-r]");
        sel.value = a == null ? "" : String(a); sel.disabled = a != null;
        li.classList.remove("is-ok", "is-no");
        if (a == null) { r.textContent = ""; return; }
        n++; const ok = a === it.a; if (ok) score++;
        li.classList.add(ok ? "is-ok" : "is-no");
        r.innerHTML = `<p><b>${ok ? "✓ Дұрыс" : "✗ Жоқ"}: ${h.esc(opts[it.a])}.</b> ${h.esc(it.why)}</p>`;
      });
      root.querySelector("[data-n]").innerHTML = `Дұрыс: <b>${score} / ${items.length}</b>, жауап берілді: ${n} / ${items.length}` + (score >= 10 ? ". Сапа картасы дайын ✓" : ". Модуль жобасына кемінде 10 дұрыс жауап керек.");
      h.put("quality", { ans: st.ans, score, answered: n });
    };
    root.addEventListener("change", (e) => {
      const m = /^q(\d+)$/.exec(e.target.name || "");
      if (m && st.ans[m[1]] == null && e.target.value !== "") { st.ans[m[1]] = +e.target.value; draw(); }
    });
    root.querySelector("[data-reset]").addEventListener("click", () => { st = { ans: {} }; draw(); });
    draw();
  };

  // ================================================================ 2. Талап сүзгісі
  T.reqs = (root, h) => {
    const reqs = h.DATA.reqs || [], amb = new Set();
    reqs.forEach((r, i) => r.segs.forEach(([, w], j) => { if (w) amb.add(`${i}-${j}`); }));
    let st = h.get("reqs", null);
    if (!st || !Array.isArray(st.sel)) st = { sel: [], checked: false, ok: false };
    const sel = new Set(st.sel);
    const seg = (t, i, j) => {
      if (/^[\s.,;:]*$/.test(t)) return h.esc(t);
      const lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0];
      return `${lead}<button type="button" class="qa-seg" data-s="${i}-${j}" aria-pressed="false">${h.esc(t.trim())}</button>${trail}`;
    };
    root.innerHTML = `<ol class="qa-reqs">${reqs.map((r, i) => `<li data-i="${i}"><p class="qa-req">${r.segs.map(([t], j) => seg(t, i, j)).join("")}</p><div class="qa-fix" data-f></div></li>`).join("")}</ol>
      <p class="mk-cta"><button type="button" class="btn" data-check>Тексеру</button> <button type="button" class="btn secondary" data-reset>Белгілерді тазалау</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>`;
    const draw = () => {
      let tp = 0, fp = 0;
      root.querySelectorAll(".qa-seg").forEach((b) => {
        const k = b.dataset.s, on = sel.has(k), a = amb.has(k);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.classList.toggle("is-hit", st.checked && on && a);
        b.classList.toggle("is-miss", st.checked && !on && a);
        b.classList.toggle("is-fp", st.checked && on && !a);
        if (on && a) tp++; else if (on) fp++;
      });
      reqs.forEach((r, i) => {
        const f = root.querySelector(`[data-i="${i}"] [data-f]`);
        if (!st.checked) { f.innerHTML = ""; return; }
        const items = r.segs.map(([t, w], j) => w ? `<li class="${sel.has(`${i}-${j}`) ? "is-ok" : "is-no"}"><b>«${h.esc(t.trim())}»</b>: ${h.esc(w)}</li>` : "").join("");
        f.innerHTML = `${items ? `<ul>${items}</ul>` : ""}<p><b>Өлшенетін нұсқасы:</b> ${h.esc(r.fix)}</p>`;
      });
      const now = st.checked && tp >= 8 && fp <= 2;
      st.ok = st.ok || now;
      root.querySelector("[data-n]").innerHTML = st.checked
        ? `Табылды: <b>${tp} / ${amb.size}</b>, артық белгі: ${fp}` + (now ? ". Талап сүзгісі өтті ✓" : ". Пакетке: кемінде 8 табылған бөлік, артық белгі 2-ден аспайды.")
        : `Белгіленді: ${sel.size}. Дайын болсаң, «Тексеру» бас.` + (st.ok ? " Сүзгі бұрын өткен ✓" : "");
      h.put("reqs", { sel: [...sel], checked: st.checked, tp, fp, ok: st.ok });
    };
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".qa-seg");
      if (b) { const k = b.dataset.s; if (sel.has(k)) sel.delete(k); else sel.add(k); st.checked = false; draw(); }
    });
    root.querySelector("[data-check]").addEventListener("click", () => { st.checked = true; draw(); });
    root.querySelector("[data-reset]").addEventListener("click", () => { sel.clear(); st = { sel: [], checked: false, ok: false }; draw(); });
    draw();
  };

  // ================================================================ 3 және 9. Мутанттарды ұста: Шекара аңшысы (тауар саны) және промокод валидаторы
  const isInt = (s) => /^\d+$/.test(s);
  const QTY = {
    ok: (s) => isInt(s) && +s >= 1 && +s <= 20,
    m1: (s) => isInt(s) && +s > 1 && +s <= 20,
    m2: (s) => isInt(s) && +s >= 1 && +s <= 21,
    m3: (s) => isInt(s) && +s >= 0 && +s <= 20,
    m4: (s) => isInt(s) && +s >= 1 && +s < 20,
    m5: (s) => { const n = parseInt(s, 10); return !isNaN(n) && n >= 1 && n <= 20; },
    m6: (s) => { const n = Math.abs(Number(s)); return String(s).trim() !== "" && Number.isInteger(n) && n >= 1 && n <= 20; },
  };
  const CODE = /^[A-Z0-9]{6,12}$/;
  const PROMO = {
    ok: (c, s, d) => CODE.test(c) && s >= 5000 && d >= 0,
    m1: (c, s, d) => /^[A-Z0-9]{6,11}$/.test(c) && s >= 5000 && d >= 0,
    m2: (c, s, d) => /^[A-Z0-9]{7,12}$/.test(c) && s >= 5000 && d >= 0,
    m3: (c, s, d) => /^[A-Z0-9]{6,12}$/i.test(c) && s >= 5000 && d >= 0,
    m4: (c, s, d) => CODE.test(c) && s > 5000 && d >= 0,
    m5: (c, s, d) => CODE.test(c) && s >= 500 && d >= 0,
    m6: (c, s, d) => CODE.test(c) && s >= 5000 && d > 0,
    m7: (c, s) => CODE.test(c) && s >= 5000,
    m8: (c, s, d) => CODE.test(c) && (s >= 5000 || d >= 0),
  };
  const py = (v) => JSON.stringify(v);
  const KILL = {
    qty: {
      key: "bva", fns: QTY, yes: "Қабылдайды", no: "Қабылдамайды",
      fields: (h) => h.field("v", "Кіріс (өріске жазылғандай; бос қалдыруға да болады)", "20"),
      parse: (v) => (v.v.length > 20 ? "Мән тым ұзын: 20 таңбаға дейін." : { v: v.v }),
      run: (fn, t) => fn(t.v),
      show: (t) => `«${t.v}»`,
      code: (ts) => "import pytest\nfrom sebet.cart import valid_qty\n\n\n@pytest.mark.parametrize(\"raw, expected\", [\n"
        + ts.map((t) => `    (${py(t.v)}, ${t.exp ? "True" : "False"}),\n`).join("") + "])\ndef test_valid_qty(raw, expected):\n    assert valid_qty(raw) is expected\n",
    },
    promo: {
      key: "promo", fns: PROMO, yes: "Жарамды", no: "Жарамсыз",
      fields: (h) => h.field("c", "Промокод", "SHEBER10") + h.field("s", "Тауарлар сомасы, ₸", "8000", "number") + h.field("d", "Соңғы күнге дейін, күн (0 - бүгін)", "5", "number"),
      parse: (v) => {
        const s = Number(v.s), d = Number(v.d);
        if (v.c.length > 30) return "Код тым ұзын: 30 таңбаға дейін.";
        if (v.s === "" || !Number.isInteger(s) || s < 0 || s > 10000000) return "Сома - 0 мен 10 000 000 аралығындағы бүтін сан.";
        if (v.d === "" || !Number.isInteger(d) || d < -999 || d > 999) return "Күн саны - -999 бен 999 аралығындағы бүтін сан.";
        return { c: v.c, s, d };
      },
      run: (fn, t) => fn(t.c, t.s, t.d),
      show: (t) => `«${t.c}», ${t.s} ₸, ${t.d} күн`,
      code: (ts) => "import pytest\nfrom sebet.promo import promo_valid\n\n\n@pytest.mark.parametrize(\"code, subtotal, days_left, expected\", [\n"
        + ts.map((t) => `    (${py(t.c)}, ${t.s}, ${t.d}, ${t.exp ? "True" : "False"}),\n`).join("") + "])\ndef test_promo_valid(code, subtotal, days_left, expected):\n    assert promo_valid(code, subtotal, days_left) is expected\n",
    },
  };
  function lineViz(h, tests) {   // тауар санының сан түзуі: -3..24, жарамды аралық 1-20
    const X = (v) => 20 + (Math.max(-3, Math.min(24, v)) + 3) * (520 / 27);
    const num = [], other = [];
    tests.forEach((t) => { const n = Number(t.v); if (String(t.v).trim() !== "" && isFinite(n) && String(t.v).trim() === String(t.v)) num.push([n, t]); else other.push(t); });
    let ticks = "";
    for (let v = -3; v <= 24; v++) ticks += `<line x1="${X(v)}" y1="40" x2="${X(v)}" y2="${v % 5 === 0 ? 48 : 44}" class="qa-tk"/>` + (v % 5 === 0 || v === 1 || v === 21 ? `<text x="${X(v)}" y="62" class="qa-tt">${v}</text>` : "");
    const pts = num.map(([n, t], i) => `<circle cx="${X(n)}" cy="${30 - (i % 3) * 9}" r="5" class="${t.invalid ? "qa-pn" : "qa-po"}"><title>${h.esc(String(t.v))}</title></circle>`).join("");
    return `<svg viewBox="0 0 560 70" role="img" aria-label="Сан түзуі: жарамды аралық 1-ден 20-ға дейін, нүктелер - тесттер">
        <rect x="${X(1) - 4}" y="34" width="${X(20) - X(1) + 8}" height="10" rx="3" class="qa-valid"/><line x1="20" y1="40" x2="540" y2="40" class="qa-ax"/>${ticks}${pts}</svg>`
      + (other.length ? `<p class="qa-off">Сан түзуінен тыс: ${other.map((t) => h.esc(`«${t.v}»`)).join(", ")}</p>` : "");
  }
  function killer(root, h, cfg) {
    const mut = h.DATA.mutants || [], max = h.DATA.max || 8;
    let st = h.get(cfg.key, null);
    if (!st || !Array.isArray(st.tests)) st = { tests: [] };
    root.innerHTML = `<form data-f class="mk-row">${cfg.fields(h)}
        <label class="mk-f mk-f-s"><span>Күтілетін нәтиже</span><select name="exp"><option value="1">${cfg.yes}</option><option value="0">${cfg.no}</option></select></label>
        <p class="mk-f-b"><button class="btn" type="submit">Тест қосу</button></p></form>
      <p data-msg aria-live="polite"></p>${cfg.key === "bva" ? '<div class="qa-line" data-viz></div>' : ""}
      <div class="mk-grid2"><div><h3>Тесттер</h3><ol class="mb-tests" data-l></ol></div>
        <div class="mk-out"><h3>Мутанттар</h3><ol class="mb-muts" data-m aria-live="polite"></ol></div></div>
      <p class="mk-big" data-n aria-live="polite"></p>
      <details class="pro-ans"><summary>Pytest форматында</summary><pre class="pro-code"><code data-code></code></pre></details>`;
    const draw = () => {
      const killed = new Set();
      st.tests.forEach((t) => {
        t.invalid = cfg.run(cfg.fns.ok, t) !== t.exp;
        t.killed = t.invalid ? [] : mut.map(([id]) => id).filter((id) => cfg.run(cfg.fns[id], t) !== t.exp);
        t.killed.forEach((k) => killed.add(k));
      });
      root.querySelector("[data-l]").innerHTML = st.tests.map((t, i) => `<li class="${t.invalid ? "is-no" : "is-ok"}"><code>${h.esc(cfg.show(t))}</code> → ${t.exp ? cfg.yes : cfg.no}
          <small>${t.invalid ? "✗ Қате тест: дұрыс нұсқа басқа нәтиже береді. Спецификацияны қайта оқы." : t.killed.length ? "ұстады: " + t.killed.map((k) => mut.findIndex((m) => m[0] === k) + 1 + "-мутант").join(", ") : "ешбір мутантты ұстамады"}</small>
          <button type="button" class="mk-link" data-del="${i}">Өшіру</button></li>`).join("") || "<li>Әзірге тест жоқ.</li>";
      root.querySelector("[data-m]").innerHTML = mut.map(([id, d], i) => `<li class="${killed.has(id) ? "is-ok" : "is-no"}"><b>${i + 1}-мутант: ${killed.has(id) ? "✓ ұсталды" : "тірі"}</b>${killed.has(id) ? `<small>${h.esc(d)}</small>` : ""}</li>`).join("");
      const inv = st.tests.filter((t) => t.invalid).length, n = st.tests.length;
      const ok = killed.size === mut.length && inv === 0 && n <= max;
      root.querySelector("[data-n]").innerHTML = `Ұсталды: <b>${killed.size} / ${mut.length}</b>, тест: ${n}, қате тест: ${inv}` + (ok ? `. Тапсырма орындалды ✓` : killed.size === mut.length && inv === 0 ? `. Мутанттың бәрі ұсталды, бірақ тест тым көп (ең көбі ${max}): артығын өшір.` : `. Пакетке: ${mut.length} мутант, қате тест жоқ, тест саны ең көбі ${max}.`);
      if (cfg.key === "bva") root.querySelector("[data-viz]").innerHTML = lineViz(h, st.tests);
      root.querySelector("[data-code]").textContent = cfg.code(st.tests.filter((t) => !t.invalid));
      h.put(cfg.key, { tests: st.tests.map(({ invalid, killed: k, ...rest }) => rest), killed: killed.size, invalid: inv, count: n, ok });
    };
    root.querySelector("[data-f]").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = h.readForm(e.target), msg = root.querySelector("[data-msg]"), t = cfg.parse(v);
      if (typeof t === "string") { msg.className = "is-no"; msg.textContent = t; return; }
      if (st.tests.length >= 20) { msg.className = "is-no"; msg.textContent = "Тест көп: артығын өшір."; return; }
      t.exp = v.exp === "1";
      st.tests.push(t); msg.textContent = ""; draw();
    });
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (b) { st.tests.splice(+b.dataset.del, 1); draw(); } });
    draw();
  }
  T.bva = (root, h) => killer(root, h, KILL.qty);
  T.promo = (root, h) => killer(root, h, KILL.promo);

  // ================================================================ 4. Шешім кестесі
  T.dtable = (root, h) => {
    const D = h.DATA, cols = D.cols || [], opts = D.opts || [], conds = D.conds || [];
    let st = h.get("dtable", null);
    if (!st || typeof st.ans !== "object" || !st.ans) st = { ans: {} };
    let shown = false;
    root.innerHTML = `<p class="qa-rule">${h.esc(D.rule)}</p>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Шешім кестесі"><table class="mk-tab qa-dt"><thead><tr><th scope="col">Шарт / әрекет</th>${cols.map((_, i) => `<th scope="col">${i + 1}</th>`).join("")}</tr></thead><tbody>
      ${conds.map((c, k) => `<tr><th scope="row">${h.esc(c)}</th>${cols.map((col) => `<td>${col[k] ? "иә" : "жоқ"}</td>`).join("")}</tr>`).join("")}
      <tr class="qa-act"><th scope="row">Жеткізу құны</th>${cols.map((_, i) => `<td data-c="${i}"><select name="dt${i}" aria-label="${i + 1}-баған: жеткізу құны"><option value="">?</option>${opts.map((o, j) => `<option value="${j}">${h.esc(o)}</option>`).join("")}</select></td>`).join("")}</tr>
      </tbody></table></div>
      <p class="mk-cta"><button type="button" class="btn" data-check>Тексеру</button></p><p class="mk-big" data-n aria-live="polite"></p><div data-gwt></div>`;
    const phrase = (col) => [col[0] ? "клиент - клуб мүшесі" : "клиент - клуб мүшесі емес", col[1] ? "тауарлар сомасы 15 000 ₸ не көп" : "тауарлар сомасы 15 000 ₸-ден аз", col[2] ? "экспресс жеткізу таңдалды" : "стандарт жеткізу таңдалды"];
    const draw = () => {
      let right = 0, filled = 0;
      cols.forEach((col, i) => {
        const td = root.querySelector(`[data-c="${i}"]`), sel = td.querySelector("select"), a = st.ans[i];
        sel.value = a == null ? "" : String(a);
        if (a != null) filled++;
        const ok = a === col[3]; if (ok) right++;
        td.classList.toggle("is-ok", shown && ok);
        td.classList.toggle("is-no", shown && !ok);
      });
      const ok = right === cols.length;
      const gwt = ok ? cols.map((col, i) => { const [a, b, c] = phrase(col); return `TC-DT-${i + 1}. Given: ${a}, ${b}. When: ${c}. Then: жеткізу құны ${opts[col[3]]}.`; }) : [];
      root.querySelector("[data-n]").innerHTML = shown ? `Дұрыс: <b>${right} / ${cols.length}</b>` + (ok ? ". Кесте дайын ✓" : ". Қате бағанның шарттарын ережемен сөзбе-сөз салыстыр.") : `Толтырылды: ${filled} / ${cols.length}`;
      const groups = opts.map((o, j) => [o, cols.map((c, i) => (c[3] === j ? i + 1 : 0)).filter(Boolean)]).filter(([, g]) => g.length);
      root.querySelector("[data-gwt]").innerHTML = ok ? `<h3>Сегіз тест жағдайы</h3><ol class="qa-gwt">${gwt.map((g) => `<li>${h.esc(g)}</li>`).join("")}</ol>
        <p class="mk-note">Нәтижесі бірдей бағандар: ${groups.map(([o, g]) => `${h.esc(o)} - ${g.join(", ")}`).join("; ")}. Қысқартылған кестеде ${groups.length} әрекет қалады, бірақ тест әр бағанға жазылады.</p>` : "";
      h.put("dtable", { ans: st.ans, right, ok, gwt });
    };
    root.addEventListener("change", (e) => { const m = /^dt(\d+)$/.exec(e.target.name || ""); if (m) { if (e.target.value === "") delete st.ans[m[1]]; else st.ans[m[1]] = +e.target.value; shown = false; draw(); } });
    root.querySelector("[data-check]").addEventListener("click", () => { shown = true; draw(); });
    draw();
  };

  // ================================================================ 5. Тест пирамидасы
  T.pyramid = (root, h) => {
    const L = h.DATA.levels || [], B = h.DATA.budget || [90, 0.15], C = h.DATA.checks || [];
    const st = h.get("pyramid", null);
    const lv = Object.assign(Object.fromEntries(C.map((c) => [c[0], 2])), (st && st.lv) || {});
    root.innerHTML = `<div class="qa-pyr-wrap"><ol class="qa-checks">${C.map(([id, t], i) => `<li data-id="${id}"><p>${h.esc(t)}</p>
          <fieldset><legend class="sr-only">${i + 1}-тексерістің деңгейі</legend>${L.map((l, j) => `<label class="mk-chk"><input type="radio" name="lv-${id}" value="${j}"> <span>${h.esc(l[0])}</span></label>`).join("")}</fieldset><small data-w></small></li>`).join("")}</ol>
        <div class="mk-out qa-pyr-out"><svg class="qa-pyr" viewBox="0 0 240 150" role="img" aria-label="Деңгейлер бойынша тест саны" data-svg></svg><ul class="qa-kpis" data-k></ul><p class="mk-big" data-n aria-live="polite"></p></div></div>`;
    const draw = () => {
      let t = 0, pass = 1, verified = 0;
      const cnt = [0, 0, 0];
      C.forEach(([id, , min]) => {
        const x = +lv[id];
        root.querySelectorAll(`[name="lv-${id}"]`).forEach((r) => { r.checked = +r.value === x; });
        t += L[x][1]; pass *= 1 - L[x][2]; cnt[x]++;
        const ok = x >= min; if (ok) verified++;
        const li = root.querySelector(`[data-id="${id}"]`);
        li.classList.toggle("is-no", !ok);
        li.querySelector("[data-w]").textContent = ok ? "" : "✗ Бұл деңгей тексерісті ұстамайды: оған не керек - дерекқор, сыртқы сервис не браузер?";
      });
      const p = 1 - pass, shape = cnt[0] >= cnt[1] && cnt[1] >= cnt[2];
      const ok = verified === C.length && t <= B[0] && p <= B[1] && shape;
      const bars = [2, 1, 0].map((k, row) => { const w = 24 + cnt[k] * 19.6; return `<rect x="${120 - w / 2}" y="${10 + row * 46}" width="${w}" height="38" rx="6" class="qa-b${k}"/><text x="120" y="${34 + row * 46}" class="qa-bt">${h.esc(L[k][0])}: ${cnt[k]}</text>`; }).join("");
      root.querySelector("[data-svg]").innerHTML = bars;
      const kpi = (good, val, lab) => `<li class="${good ? "is-ok" : "is-no"}"><b>${val}</b><span>${lab}</span></li>`;
      root.querySelector("[data-k]").innerHTML = kpi(verified === C.length, `${verified} / ${C.length}`, "тексеріс ұсталады")
        + kpi(t <= B[0], `${dec(t, 1)} с`, `жинақ уақыты (шегі ${B[0]} с)`) + kpi(p <= B[1], pct(p), `жалған қызыл (шегі ${pct(B[1])})`)
        + kpi(shape, shape ? "пирамида" : cnt[2] > cnt[0] ? "балмұздақ" : "бұзылған", "пішіні: unit ≥ интеграция ≥ E2E");
      root.querySelector("[data-n]").innerHTML = ok ? "<b>✓</b> Жинақ жылдам, тұрақты және бәрін ұстайды." : "Төрт көрсеткіштің бәрі жасыл болсын.";
      h.put("pyramid", { lv, ok, runtime: Math.round(t * 100) / 100, flaky: Math.round(p * 10000) / 10000, verified, counts: cnt });
    };
    root.addEventListener("change", (e) => { const m = /^lv-(c\d+)$/.exec(e.target.name || ""); if (m) { lv[m[1]] = +e.target.value; draw(); } });
    draw();
  };

  // ================================================================ 6. Bug Arena: «Себет» 1.4 оқу стенді (ақаулар әдейі қалдырылған)
  T.arena = (root, h) => {
    const D = h.DATA, P = D.products || [], areas = D.areas || [], sev = D.sev || [];
    let st = h.get("arena", null);
    if (!st || !Array.isArray(st.reports)) st = { seen: [], reports: [] };
    const seen = new Set(st.seen || []);
    const fresh = () => ({ cart: [], promo: 0, q: "", orders: [], stale: null, pmsg: "", omsg: "" });
    let app = fresh();
    const save = () => h.put("arena", { seen: [...seen], reports: st.reports, count: st.reports.length, ok: st.reports.length >= 6 });
    const see = (k) => { if (!seen.has(k)) { seen.add(k); save(); } };
    const money = (n) => h.fmt(n) + " ₸";
    const prod = (id) => P.find((p) => p[0] === id);
    const calc = () => {
      const s = app.cart.reduce((a, it) => a + prod(it.id)[2] * it.qty, 0);
      const disc = Math.round(s * 0.1) * app.promo;            // R4 ақауы: әр басу жеңілдікті қайта қосады
      const del = app.cart.length === 0 ? 0 : s > 15000 ? 0 : 1200;   // R5 ақауы: >= орнына >
      return { s, disc, del, total: s - disc + del };
    };
    root.innerHTML = `<details class="qa-reqbox" open><summary>«Себет» 1.4 талаптары (R1-R8)</summary><ol>${(D.reqs || []).map(([id, t]) => `<li><b>${id}.</b> ${h.esc(t)}</li>`).join("")}</ol></details>
      <div class="qa-arena">
        <section class="qa-app" aria-label="«Себет» 1.4 оқу стенді">
          <div class="qa-bar"><b>Себет 1.4</b><span>оқу стенді: ештеңе ешқайда жіберілмейді</span><button type="button" class="mk-link" data-a="reset">Қайта бастау</button></div>
          <div class="qa-appb">
            <label class="mk-f"><span>Іздеу</span><input type="search" data-q autocomplete="off" placeholder="Мысалы: сырмақ"></label>
            <ul class="qa-prods" data-cat></ul>
            <h3 class="qa-h">Себет</h3><div data-cart></div>
            <div class="mk-row"><label class="mk-f"><span>Промокод</span><input data-pc autocomplete="off" placeholder="SHEBER10"></label><p class="mk-f-b"><button type="button" class="btn secondary" data-a="promo">Қолдану</button></p></div>
            <p class="qa-pm" data-pm aria-live="polite"></p>
            <dl class="qa-sum" data-sum></dl>
            <div class="mk-row"><label class="mk-f"><span>Аты</span><input data-on autocomplete="off"></label><label class="mk-f"><span>Телефон</span><input data-op autocomplete="off" placeholder="+7 701 123 45 67"></label><label class="mk-f"><span>Email</span><input data-oe autocomplete="off"></label></div>
            <p class="mk-cta"><button type="button" class="btn" data-a="order">Тапсырыс беру</button></p>
            <p class="qa-om" data-om aria-live="polite"></p>
          </div>
        </section>
        <form class="qa-rep" data-rf novalidate><h3>Баг-репорт</h3>
          <label class="mk-f"><span>Аймақ (талап)</span><select name="area"><option value="">Таңда...</option>${areas.map(([k, n]) => `<option value="${k}">${h.esc(n)}</option>`).join("")}</select></label>
          ${h.field("title", "Тақырып: не, қайда, қай жағдайда", "Сома дәл 15 000 ₸ болғанда жеткізу ақысы есептеледі")}
          <label class="mk-f"><span>Қайталау қадамдары (әр жолға бір қадам)</span><textarea name="steps" rows="4" placeholder="1. ...&#10;2. ...&#10;3. ..."></textarea></label>
          ${h.field("expected", "Күтілетін нәтиже (талап бойынша)", "Жеткізу 0 ₸ (R5)")}
          ${h.field("actual", "Нақты нәтиже", "Жеткізу 1 200 ₸")}
          <label class="mk-f"><span>Ауырлығы</span><select name="sev"><option value="">Таңда...</option>${sev.map((s, i) => `<option value="${i}">${h.esc(s)}</option>`).join("")}</select></label>
          <p class="mk-note">Орта репортқа өзі жазылады: Себет 1.4, осы браузер, экран ені.</p>
          <p class="mk-cta"><button class="btn" type="submit">Репортты жіберу</button></p>
          <ul class="mk-tips" data-rm aria-live="polite"></ul>
        </form>
      </div>
      <h3>Қабылданған репорттар</h3><ol class="qa-reps" data-reps></ol><p class="mk-big" data-n aria-live="polite"></p>`;
    const $ = (s) => root.querySelector(s);
    const drawCat = () => {
      const q = app.q.trim(), list = q ? P.filter((p) => p[1].includes(q)) : P;   // R3 ақауы: бас-кіші әріп ескеріледі
      if (q && !list.length && P.some((p) => p[1].toLowerCase().includes(q.toLowerCase()))) see("search");
      $("[data-cat]").innerHTML = list.map(([id, n, pr, sk]) => `<li><b>${h.esc(n)}</b><span>${money(pr)}</span><small>Қоймада: ${sk}</small><button type="button" class="btn secondary" data-a="add" data-id="${id}">Себетке</button></li>`).join("") || "<li>Ештеңе табылмады.</li>";
    };
    const drawCart = () => {
      const c = calc();
      if (c.s === 15000 && c.del > 0) see("delivery");
      if (app.promo >= 2) see("promo");
      $("[data-cart]").innerHTML = app.cart.length ? `<div class="mk-tw" tabindex="0" role="region" aria-label="Себеттегі тауарлар"><table class="mk-tab qa-cart"><thead><tr><th>Тауар</th><th>Саны</th><th>Сомасы</th><th><span class="sr-only">Әрекет</span></th></tr></thead><tbody>${app.cart.map((it) => {
        const p = prod(it.id);
        return `<tr><th scope="row">${h.esc(p[1])}</th><td><span class="qa-qty"><button type="button" class="qa-ib" data-a="minus" data-id="${it.id}" aria-label="${h.esc(p[1])}: азайту">−</button><b>${it.qty}</b><button type="button" class="qa-ib" data-a="plus" data-id="${it.id}" aria-label="${h.esc(p[1])}: көбейту">+</button></span></td><td>${money(p[2] * it.qty)}</td><td><button type="button" class="mk-link" data-a="del" data-id="${it.id}">Өшіру</button></td></tr>`;
      }).join("")}</tbody></table></div>` : "<p>Себет бос.</p>";
      const total = app.stale == null ? c.total : app.stale;   // R6 ақауы: өшіргеннен кейін сома ескі күйінде
      $("[data-sum]").innerHTML = `<dt>Тауарлар</dt><dd>${money(c.s)}</dd><dt>Жеңілдік</dt><dd>${c.disc ? "−" + money(c.disc) : "0 ₸"}</dd><dt>Жеткізу</dt><dd>${money(c.del)}</dd><dt class="qa-tot">Жалпы сома</dt><dd class="qa-tot">${money(total)}</dd>`;
      $("[data-pm]").textContent = app.pmsg;
      $("[data-om]").textContent = app.omsg;
    };
    const drawReps = () => {
      $("[data-reps]").innerHTML = st.reports.map((r, i) => {
        const a = areas.find((x) => x[0] === r.area) || ["", r.area, 2];
        return `<li><b>${h.esc(r.title)}</b><small>${h.esc(a[1])}; ауырлығы: ${h.esc(sev[r.sev])}; команданың бағасы: ${h.esc(sev[a[2]])}${Math.abs(r.sev - a[2]) >= 2 ? " (айырма үлкен: әсерін қайта ойла)" : ""}</small><button type="button" class="mk-link" data-del="${i}">Өшіру</button></li>`;
      }).join("") || "<li>Әзірге репорт жоқ.</li>";
      $("[data-n]").innerHTML = `Қабылданды: <b>${st.reports.length} / ${areas.length}</b>` + (st.reports.length >= 6 ? ". Bug Arena өтті ✓" : ". Пакетке кемінде 6 репорт керек.");
      save();
    };
    root.addEventListener("input", (e) => { if (e.target.matches("[data-q]")) { app.q = e.target.value; drawCat(); } });
    root.addEventListener("click", (e) => {
      const del = e.target.closest("[data-del]");
      if (del) { st.reports.splice(+del.dataset.del, 1); drawReps(); return; }
      const b = e.target.closest("[data-a]");
      if (!b) return;
      const act = b.dataset.a, id = b.dataset.id, it = app.cart.find((x) => x.id === id);
      if (act !== "del") app.stale = null;
      if (act === "reset") { app = fresh(); root.querySelectorAll("[data-q], [data-pc], [data-on], [data-op], [data-oe]").forEach((x) => { x.value = ""; }); drawCat(); }
      else if (act === "add" || act === "plus") {
        if (it) it.qty++; else app.cart.push({ id, qty: 1 });   // R2 ақауы: қалдық тексерілмейді
        const x = app.cart.find((y) => y.id === id); if (x.qty > prod(id)[3]) see("stock");
      } else if (act === "minus" && it) { it.qty--; if (it.qty < 1) see("qty"); }   // R1 ақауы: 1-ден төмен түседі
      else if (act === "del" && it) {
        const before = app.stale == null ? calc().total : app.stale;
        app.cart.splice(app.cart.indexOf(it), 1); app.stale = before;
        if (calc().total !== before) see("total");
      } else if (act === "promo") {
        const code = $("[data-pc]").value.trim().toUpperCase();
        if (code === "SHEBER10") { app.promo++; app.pmsg = "Промокод қолданылды: −10%."; } else app.pmsg = code ? "Промокод жарамсыз." : "Промокодты енгіз.";
      } else if (act === "order") {
        const name = $("[data-on]").value.trim(), phone = $("[data-op]").value.replace(/[\s()-]/g, ""), email = $("[data-oe]").value.trim();
        if (!app.cart.length) app.omsg = "Себет бос: алдымен тауар қос.";
        else if (name.length < 2) app.omsg = "Аты кемінде 2 әріп болуы керек.";
        else if (!/^\+7\d{10}$/.test(phone)) app.omsg = "Телефон: +7 және 10 цифр.";
        else if (!email.includes("@")) app.omsg = "Email-де @ белгісі болуы керек.";   // R7 ақауы: нүкте тексерілмейді
        else {
          const sig = JSON.stringify(app.cart) + "|" + app.promo, last = app.orders[app.orders.length - 1];
          if (last && last.sig === sig) see("double");   // R8 ақауы: себет босамайды, батырма қайта басылады
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) see("email");
          const n = 1001 + app.orders.length, total = calc().total;
          app.orders.push({ sig, n, total });
          app.omsg = `Тапсырыс №${n} қабылданды, сомасы ${money(total)}.` + (app.orders.length > 1 ? ` Барлық тапсырыс: ${app.orders.map((o) => "№" + o.n).join(", ")}.` : "");
        }
      }
      drawCart();
    });
    $("[data-rf]").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target, v = h.readForm(f), rm = $("[data-rm]"), errs = [];
      const steps = lines(v.steps), ex = v.expected.trim(), ac = v.actual.trim();
      if (!v.area) errs.push("Аймақты (талапты) таңда.");
      else if (st.reports.some((r) => r.area === v.area)) errs.push("Бұл ақауға репорт бар: басқа аймақты зертте.");
      else if (!seen.has(v.area)) errs.push("Бұл аймақтағы ақау стендте әлі көрінген жоқ: алдымен оны стендте қайтала.");
      if (h.words(v.title) < 3) errs.push("Тақырыпта кемінде 3 сөз болсын: не, қайда, қай жағдайда.");
      if (steps.length < 3) errs.push("Кемінде 3 қадам, әр жолға бір қадам.");
      if (h.words(ex) < 2 || h.words(ac) < 2) errs.push("Күтілетін және нақты нәтиже кемінде 2 сөзден тұрсын.");
      else if (ex.toLowerCase() === ac.toLowerCase()) errs.push("Күтілетін мен нақты нәтиже бірдей: айырма неде?");
      if (v.sev === "") errs.push("Ауырлығын таңда.");
      if (errs.length) { rm.innerHTML = msgList(h, errs); return; }
      const a = areas.find((x) => x[0] === v.area);
      st.reports.push({ area: v.area, title: v.title.trim(), steps, expected: ex, actual: ac, sev: +v.sev, env: `Себет 1.4, ${navigator.userAgent.includes("Firefox") ? "Firefox" : navigator.userAgent.includes("Safari") && !navigator.userAgent.includes("Chrome") ? "Safari" : "Chromium"}, ${window.innerWidth} px`, date: h.today() });
      rm.innerHTML = `<li class="is-ok">✓ Репорт қабылданды. Команданың ауырлық бағасы: ${h.esc(sev[a[2]])}.</li>`;
      f.reset(); drawReps();
    });
    drawCat(); drawCart(); drawReps();
  };

  // ================================================================ 7. Релиз бөлмесі
  T.release = (root, h) => {
    const D = h.DATA, A = D.areas || [], TT = D.tests || [], DF = D.defects || [], sev = D.sev || [], B = D.budget || 120;
    const st0 = h.get("release", null) || {};
    const L = Object.assign({}, st0.L), I = Object.assign({}, st0.I), sel = new Set(st0.sel || []);
    let released = !!st0.released;
    const s3 = (k, id, n) => `<select name="${k}-${id}" aria-label="${h.esc(n)}: ${k === "L" ? "ықтималдық" : "әсер"}"><option value="">-</option><option>1</option><option>2</option><option>3</option></select>`;
    root.innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Аймақтардың дәлелі және тәуекел"><table class="mk-tab qa-risk"><thead><tr><th>Аймақ</th><th>1.5-тегі өзгеріс</th><th>Соңғы 3 релиздегі ақау</th><th>Пайдаланушы үлесі</th><th>Ақшаға қатысы</th><th>Ықтималдық</th><th>Әсер</th><th>Тәуекел</th></tr></thead><tbody>
      ${A.map(([id, n, ch, df, us, mo]) => `<tr data-ar="${id}"><th scope="row">${h.esc(n)}</th><td>${h.esc(ch)}</td><td>${df}</td><td>${h.esc(us)}</td><td>${h.esc(mo)}</td><td>${s3("L", id, n)}</td><td>${s3("I", id, n)}</td><td data-r>-</td></tr>`).join("")}</tbody></table></div>
      <h3>Тесттер тәуекел бойынша</h3><p class="qa-budget" data-b aria-live="polite"></p><div class="qa-bbar" data-bb><span data-bar></span></div>
      <ol class="qa-tests" data-tl></ol>
      <p class="mk-cta"><button type="button" class="btn" data-go>Релизді шығару</button></p>
      <div class="qa-res" data-res aria-live="polite"></div>`;
    const risk = (a) => (a === "all" ? -1 : (+L[a] || 0) * (+I[a] || 0));
    const aName = (a) => (a === "all" ? "Барлық бет" : (A.find((x) => x[0] === a) || [a, a])[1]);
    A.forEach(([id]) => { root.querySelector(`[name="L-${id}"]`).value = L[id] || ""; root.querySelector(`[name="I-${id}"]`).value = I[id] || ""; });
    const draw = () => {
      A.forEach(([id]) => { const r = risk(id); root.querySelector(`[data-ar="${id}"] [data-r]`).innerHTML = r ? `<b>${r}</b>` : "-"; });
      const order = TT.map((t, i) => [t, i]).sort((x, y) => risk(y[0][1]) - risk(x[0][1]) || x[1] - y[1]).map(([t]) => t);
      root.querySelector("[data-tl]").innerHTML = order.map(([id, a, title, min]) => `<li><label class="mk-chk"><input type="checkbox" data-t="${id}"${sel.has(id) ? " checked" : ""}> <span><b>${id}</b> ${h.esc(title)}</span></label>
          <small>${h.esc(aName(a))}, ${min} мин${risk(a) > 0 ? `, тәуекел ${risk(a)}` : ""}</small></li>`).join("");
      const minutes = TT.filter((t) => sel.has(t[0])).reduce((s, t) => s + t[3], 0), scored = A.every(([id]) => L[id] && I[id]);
      root.querySelector("[data-b]").innerHTML = `Таңдалды: <b>${minutes} / ${B} минут</b>, ${sel.size} тест` + (scored ? "" : `. Бағаланған аймақ: ${A.filter(([id]) => L[id] && I[id]).length} / ${A.length}`);
      root.querySelector("[data-bar]").style.width = Math.min(100, (minutes / B) * 100) + "%";
      root.querySelector("[data-bb]").classList.toggle("is-over", minutes > B);
      const caught = DF.filter((d) => sel.has(d[4])).map((d) => d[0]);
      const must = DF.filter((d) => d[3] <= 1).every((d) => caught.includes(d[0]));
      const ok = released && scored && minutes <= B && must;
      const res = root.querySelector("[data-res]");
      if (!released) res.innerHTML = "";
      else {
        const untested = A.filter(([id]) => !TT.some((t) => t[1] === id && sel.has(t[0]))).map((x) => x[1]);
        res.innerHTML = `<h3>Релиз нәтижесі</h3>${minutes > B ? `<p class="is-no">✗ Уақыт ${minutes} минут: бюджеттен ${minutes - B} минут асты. Релиз уақытында шықпады.</p>` : ""}
          ${scored ? "" : '<p class="is-no">✗ Барлық аймақтың тәуекелі бағаланбаған.</p>'}
          <ul class="au-parts">${DF.map(([id, a, t, s]) => { const c = caught.includes(id); return `<li class="${c ? "is-ok" : "is-no"}"><b>${c ? "✓ Ұсталды" : "✗ Релизге өтті"}: ${h.esc(t)}</b><p>${h.esc(aName(a))}, ауырлығы: ${h.esc(sev[s])}</p></li>`; }).join("")}</ul>
          <p><b>Тексерілмеген аймақтар:</b> ${untested.length ? h.esc(untested.join(", ")) : "жоқ"}.</p>
          <details class="pro-ans"><summary>Команданың тәуекел бағасымен салыстыр</summary><ul>${A.map(([id, n, , , , , tl, ti]) => `<li>${h.esc(n)}: ${tl} × ${ti} = ${tl * ti}${L[id] && I[id] ? `, сенікі: ${L[id]} × ${I[id]} = ${L[id] * I[id]}` : ""}</li>`).join("")}</ul></details>
          <p class="mk-big">${ok ? "<b>✓</b> Критикалық және жоғары ақаудың бәрі релизге дейін ұсталды." : "Пакетке: 7 аймақ бағаланған, уақыт бюджетте, критикалық және жоғары ақаудың бәрі ұсталған."}</p>`;
      }
      h.put("release", { L, I, sel: [...sel], released, minutes, caught, scored, ok });
    };
    root.addEventListener("change", (e) => {
      const m = /^([LI])-(\w+)$/.exec(e.target.name || "");
      if (m) { (m[1] === "L" ? L : I)[m[2]] = e.target.value ? +e.target.value : undefined; released = false; draw(); return; }
      const t = e.target.dataset && e.target.dataset.t;
      if (t) { if (e.target.checked) sel.add(t); else sel.delete(t); released = false; draw(); }
    });
    root.querySelector("[data-go]").addEventListener("click", () => { released = true; draw(); });
    draw();
  };

  // ================================================================ 8. Test Case Studio
  T.cases = (root, h) => {
    const R = h.DATA.reqs || [], TECH = h.DATA.tech || [], VAGUE = h.DATA.vague || [];
    let st = h.get("cases", null);
    if (!st || !Array.isArray(st.list)) st = { list: [] };
    root.innerHTML = `<form data-f class="qa-cform"><div class="mk-row">
          <label class="mk-f mk-f-s"><span>Талап</span><select name="req">${R.map(([id, t]) => `<option value="${id}">${id}: ${h.esc(t)}</option>`).join("")}</select></label>
          <label class="mk-f mk-f-s"><span>Түрі</span><select name="type"><option value="pos">Позитив</option><option value="neg">Негатив</option></select></label>
          <label class="mk-f mk-f-s"><span>Техника</span><select name="tech">${TECH.map((t) => `<option>${h.esc(t)}</option>`).join("")}</select></label></div>
        ${h.field("title", "Тақырып", "Саны 21 болса, қабылданбайды")}
        ${h.field("pre", "Алғышарт (міндетті емес)", "Себетте бір тауар, пайдаланушы себет бетінде")}
        <label class="mk-f"><span>Қадамдар (әр жолға бір қадам)</span><textarea name="steps" rows="3" placeholder="1. Санын 21 етіп жаз&#10;2. Enter бас"></textarea></label>
        <div class="mk-row">${h.field("data", "Тест дерегі", "21")}${h.field("expected", "Күтілетін нәтиже", "«Ең көбі 20 дана» хабары шығады, себетте 20 дана қалады")}</div>
        <p class="mk-cta"><button class="btn" type="submit">Тест жағдайын қосу</button></p><ul class="mk-tips" data-msg aria-live="polite"></ul></form>
      <h3>Талаптардың қадағалану матрицасы (RTM)</h3><div class="mk-tw" tabindex="0" role="region" aria-label="Талаптардың қадағалану матрицасы (RTM)"><table class="mk-tab"><thead><tr><th>Талап</th><th>Позитив</th><th>Негатив</th><th>Шекаралық мән</th><th>Тест жағдайлары</th><th>Күйі</th></tr></thead><tbody data-rtm></tbody></table></div>
      <p class="mk-big" data-n aria-live="polite"></p>
      <h3>Тест жағдайлары</h3><ol class="qa-cases" data-l></ol>
      <p class="mk-cta"><button type="button" class="btn secondary" data-copy>Матрица мен тесттерді көшіру</button></p>`;
    const nums = (t) => (String(t).replace(/(\d)\s+(?=\d{3}\b)/g, "$1").match(/-?\d+/g) || []).map(Number);
    const vague = (t) => { const s = t.toLowerCase(); return VAGUE.find((v) => (v.length <= 2 ? new RegExp(`(^|[^\\p{L}])${v}([^\\p{L}]|$)`, "u").test(s) : s.includes(v))); };
    const rtmRows = () => R.map(([id, t, bnd]) => {
      const cs = st.list.filter((c) => c.req === id), pos = cs.filter((c) => c.type === "pos").length, neg = cs.length - pos, b = cs.filter((c) => c.tech === TECH[1]).length;
      return { req: id, text: t, pos, neg, b, needB: bnd.length > 0, ids: cs.map((c) => c.id), ok: pos >= 1 && neg >= 1 && (!bnd.length || b >= 1) };
    });
    const md = () => {
      const rows = rtmRows();
      return "## Талаптардың қадағалану матрицасы (RTM)\n\n| Талап | Позитив | Негатив | Шекаралық мән | Тест жағдайлары | Күйі |\n|---|---|---|---|---|---|\n"
        + rows.map((r) => `| ${r.req}: ${r.text} | ${r.pos} | ${r.neg} | ${r.needB ? r.b : "-"} | ${r.ids.join(", ") || "-"} | ${r.ok ? "қамтылды" : "олқылық"} |`).join("\n")
        + "\n\n## Тест жағдайлары\n\n" + st.list.map((c) => `### ${c.id}: ${c.title}\n\n- Талап: ${c.req}; түрі: ${c.type === "pos" ? "позитив" : "негатив"}; техника: ${c.tech}\n`
          + (c.pre ? `- Алғышарт: ${c.pre}\n` : "") + `- Қадамдар:\n${c.steps.map((s, i) => `  ${i + 1}. ${s.replace(/^\d+[.)]\s*/, "")}`).join("\n")}\n- Тест дерегі: ${c.data}\n- Күтілетін нәтиже: ${c.expected}\n`).join("\n");
    };
    const draw = () => {
      const rows = rtmRows(), ok = rows.every((r) => r.ok);
      root.querySelector("[data-rtm]").innerHTML = rows.map((r) => `<tr class="${r.ok ? "is-ok" : "is-no"}"><th scope="row">${r.req}</th><td>${r.pos}</td><td>${r.neg}</td><td>${r.needB ? r.b : "-"}</td><td>${h.esc(r.ids.join(", ")) || "-"}</td><td>${r.ok ? "✓ қамтылды" : "✗ олқылық"}</td></tr>`).join("");
      root.querySelector("[data-l]").innerHTML = st.list.map((c, i) => `<li><b>${h.esc(c.id)}: ${h.esc(c.title)}</b><small>${c.req}, ${c.type === "pos" ? "позитив" : "негатив"}, ${h.esc(c.tech)}; дерек: ${h.esc(c.data)}; күтілетін: ${h.esc(c.expected)}</small><button type="button" class="mk-link" data-del="${i}">Өшіру</button></li>`).join("") || "<li>Әзірге тест жағдайы жоқ.</li>";
      root.querySelector("[data-n]").innerHTML = `Қамтылған талап: <b>${rows.filter((r) => r.ok).length} / ${rows.length}</b>, тест жағдайы: ${st.list.length}` + (ok ? ". Матрица толық ✓" : ". Пакетке: әр талапқа позитив және негатив, R4 мен R6-да шекаралық мән.");
      h.put("cases", { list: st.list, rtm: rows.map(({ ids, ...r }) => r), ok });
    };
    root.querySelector("[data-f]").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target, v = h.readForm(f), errs = [], steps = lines(v.steps), req = R.find((r) => r[0] === v.req);
      if (h.words(v.title) < 3) errs.push("Тақырыпта кемінде 3 сөз болсын.");
      if (steps.length < 2) errs.push("Кемінде 2 қадам, әр жолға бір қадам.");
      if (!v.data.trim()) errs.push("Тест дерегін жаз: нақты мән.");
      const vg = vague(v.expected);
      if (h.words(v.expected) < 3) errs.push("Күтілетін нәтиже кемінде 3 сөз: экранда не көрінеді, не сақталады?");
      else if (vg) errs.push(`«${vg}» - өлшенбейтін тіркес. Нақты не көрінетінін жаз.`);
      if (req && req[2].length && v.tech === TECH[1] && !nums(v.data).some((n) => req[2].includes(n))) errs.push(`${req[0]} шекаралары: ${req[2].join(", ")}. Тест дерегінде соның бірі болсын.`);
      if (st.list.length >= 40) errs.push("Тест жағдайы көп: артығын өшір.");
      const msg = root.querySelector("[data-msg]");
      if (errs.length) { msg.innerHTML = msgList(h, errs); return; }
      const n = st.list.reduce((m, c) => Math.max(m, +c.id.slice(3) || 0), 0) + 1;
      st.list.push({ id: "TC-" + String(n).padStart(2, "0"), req: v.req, type: v.type, tech: v.tech, title: v.title.trim(), pre: v.pre.trim(), steps, data: v.data.trim(), expected: v.expected.trim() });
      msg.innerHTML = '<li class="is-ok">✓ Тест жағдайы қосылды.</li>';
      ["title", "pre", "steps", "data", "expected"].forEach((k) => { f.elements[k].value = ""; });
      draw();
    });
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (b) { st.list.splice(+b.dataset.del, 1); draw(); } });
    h.copyBtn(root.querySelector("[data-copy]"), md);
    draw();
  };

  // ================================================================ 10. Тест стратегиясының жинағы
  T.plan = (root, h) => {
    const s = (k) => h.get(k, {}) || {};
    const q = s("quality"), rq = s("reqs"), bv = s("bva"), dt = s("dtable"), py2 = s("pyramid"), ar = s("arena"), rl = s("release"), cs = s("cases"), pr = s("promo");
    const PD = h.DATA || {}, lvN = (PD.levels || []).map((l) => l[0]), sev = PD.sev || [];
    const reps = ar.reports || [];
    const parts = [
      ["Сапа картасы (1-сабақ)", (q.score || 0) >= 10, q.answered ? `${q.score} / 12 дұрыс.` : "", "q01"],
      ["Талаптарды тексеру (2-сабақ)", !!rq.ok, rq.checked || rq.ok ? `${rq.tp || 0} / 10 бөлік табылды, артық белгі ${rq.fp || 0}.` : "", "q02"],
      ["Шекаралық мәндер (3-сабақ)", !!bv.ok, bv.count ? `${bv.count} тест, ${bv.killed} / 6 мутант ұсталды.` : "", "q03"],
      ["Шешім кестесі (4-сабақ)", !!dt.ok, dt.right != null ? `${dt.right} / 8 баған дұрыс.` : "", "q04"],
      ["Тест пирамидасы (5-сабақ)", !!py2.ok, py2.counts ? `Unit ${py2.counts[0]}, интеграция ${py2.counts[1]}, E2E ${py2.counts[2]}; ${dec(py2.runtime, 1)} с, жалған қызыл ${pct(py2.flaky)}.` : "", "q05"],
      ["Баг-репорттар (6-сабақ)", !!ar.ok, `${reps.length} репорт қабылданды.`, "q06"],
      ["Тәуекел және релиз (7-сабақ)", !!rl.ok, rl.released ? `${rl.minutes} минут, ұсталған ақау: ${(rl.caught || []).length} / 5.` : "", "q07"],
      ["Тест жағдайлары (8-сабақ)", !!cs.ok, cs.list ? `${cs.list.length} тест жағдайы, ${(cs.rtm || []).filter((r) => r.ok).length} / 6 талап қамтылды.` : "", "q08"],
      ["Промокод валидаторы (9-сабақ)", !!pr.ok, pr.count ? `${pr.count} тест, ${pr.killed} / 8 мутант ұсталды.` : "", "q09"],
    ];
    root.innerHTML = `<div class="mb-pass" data-doc>
      <h3>«Себет» 1.5: тест стратегиясы</h3><p class="mb-sim">Оқу жобасы: шартты компания (Simulated Industry Project) · AO17 Technologies, тапсырыс беруші - «Шебер» кооперативі (ойдан алынған)</p>
      ${h.field("scope", "Аумақ: қай нұсқа, қай функциялар, қай құрылғылар", "Себет 1.5: каталог, себет, промокод, жеткізу, тапсырыс формасы, төлем; 360 px және 1280 px")}
      <ol class="au-parts">${parts.map(([t, ok, txt, lid]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b><p>${h.esc(txt) || "Әзірге бос."}</p>${ok ? "" : `<a href="${lid}.html#tool">Сабаққа оралу</a>`}</li>`).join("")}</ol>
      <label class="mk-f"><span>Тексерілмейді: әр жолға бір шектеу және оның тәуекелі (кемінде 3)</span><textarea name="notInScope" rows="4" placeholder="Пікірлер: өзгеріс жоқ, тәуекел төмен&#10;Жүктеме тесті: бұл релизде жоқ&#10;iOS Safari: тек түтін тест"></textarea></label>
      <label class="mk-f"><span>Шығу шарттары (критерийлер): әр жолға бір өлшенетін шарт (кемінде 2)</span><textarea name="exit" rows="3" placeholder="Тәуекелі 6 және жоғары аймақтардың тесттері орындалды&#10;Ашық критикалық және жоғары ақау жоқ"></textarea></label>
      <p class="mk-big" data-n aria-live="polite"></p></div>
      <p class="mk-cta"><button type="button" class="btn secondary" data-copy>Көшіру</button> <button type="button" class="btn secondary" data-print>Басып шығару</button> <button type="button" class="btn secondary" data-json>JSON-ға жүктеу</button></p>
      <p class="mk-note">«Көшіру» стратегияны Markdown түрінде көшіреді. Тексеріс тек толықтықты көрсетеді: сапасын рубрика бойынша өзің не мұғалімің бағалайды.</p>`;
    h.fillForm(root, s("plan"));
    const total = parts.length + 3;
    const draw = () => {
      const v = h.readForm(root);
      const n = parts.filter((p) => p[1]).length + (v.scope.trim().length > 10 ? 1 : 0) + (lines(v.notInScope).length >= 3 ? 1 : 0) + (lines(v.exit).length >= 2 ? 1 : 0);
      root.querySelector("[data-n]").innerHTML = `Дайындығы: <b>${n} / ${total}</b>` + (n === total ? ". Стратегияны қорғауға болады ✓" : "");
      h.put("plan", v);
      return v;
    };
    const riskRows = () => (PD.areas || []).map(([id, name]) => { const L = (rl.L || {})[id], I = (rl.I || {})[id]; return `| ${name} | ${L || "-"} | ${I || "-"} | ${L && I ? L * I : "-"} |`; }).join("\n");
    const md = (v) => `# Себет 1.5: тест стратегиясы\n\n> Оқу жобасы, шартты компания (Simulated Industry Project): AO17 Technologies. «Шебер» кооперативі мен стендтегі ақаулар ойдан алынған.\n\n`
      + `## Аумақ\n\n${v.scope || "-"}\n\n## Не дайын\n\n${parts.map(([t, ok, txt]) => `- [${ok ? "x" : " "}] **${t}**: ${txt || "дайын емес"}`).join("\n")}\n\n`
      + (rl.L ? `## Тәуекелдер\n\n| Аймақ | Ықтималдық | Әсер | Тәуекел |\n|---|---|---|---|\n${riskRows()}\n\n` : "")
      + (py2.lv ? `## Тест пирамидасы\n\n${(PD.checks || []).map(([id, t]) => `- ${lvN[py2.lv[id]] || "-"}: ${t}`).join("\n")}\n\n` : "")
      + ((dt.gwt || []).length ? `## Жеткізу ережесі: шешім кестесінің тесттері\n\n${dt.gwt.map((g) => "- " + g).join("\n")}\n\n` : "")
      + ((cs.rtm || []).length ? `## Талаптардың қадағалану матрицасы (RTM)\n\n| Талап | Позитив | Негатив | Шекаралық мән | Күйі |\n|---|---|---|---|---|\n${cs.rtm.map((r) => `| ${r.req}: ${r.text} | ${r.pos} | ${r.neg} | ${r.needB ? r.b : "-"} | ${r.ok ? "қамтылды" : "олқылық"} |`).join("\n")}\n\n` : "")
      + (reps.length ? `## Ақаулар (Bug Arena)\n\n${reps.map((r, i) => `${i + 1}. **${r.title}** (${sev[r.sev] || "-"}). Күтілетін: ${r.expected}. Нақты: ${r.actual}.`).join("\n")}\n\n` : "")
      + `## Тексерілмейді\n\n${lines(v.notInScope).map((x) => "- " + x).join("\n") || "-"}\n\n## Шығу шарттары (критерийлер)\n\n${lines(v.exit).map((x, i) => `${i + 1}. ${x}`).join("\n") || "-"}\n\n`
      + "## Шектеу\n\nСтенд пен құралдардағы сандар (уақыт, тұрақсыздық, жасырын ақаулар) - оқуға арналған шартты модель. Нақты жобада олар өлшеніп алынады.\n";
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => md(draw()));
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-doc]")));
    root.querySelector("[data-json]").addEventListener("click", () => {
      const v = draw();
      download("ao17-qa-test-strategy.json", { format: "ao17-qa-test-strategy", version: 1, date: h.today(), simulated: true, scope: v.scope, notInScope: lines(v.notInScope), exit: lines(v.exit),
        parts: parts.map(([t, ok, txt]) => ({ part: t, ready: ok, summary: txt })), quality: { score: q.score }, reqs: { tp: rq.tp, fp: rq.fp }, bva: bv, dtable: dt, pyramid: py2, arena: { reports: reps }, release: rl, cases: cs, promo: pr });
    });
    draw();
  };

  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    reqs: (s) => !!(s.reqs && s.reqs.ok),
    bva: (s) => !!(s.bva && s.bva.ok),
    dtable: (s) => !!(s.dtable && s.dtable.ok),
    pyramid: (s) => !!(s.pyramid && s.pyramid.ok),
    arena: (s) => !!(s.arena && s.arena.ok),
    release: (s) => !!(s.release && s.release.ok),
    cases: (s) => !!(s.cases && s.cases.ok),
    promo: (s) => !!(s.promo && s.promo.ok),
  });
})();
