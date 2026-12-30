/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 World Simulator, «Миссия 001 - Build a Global Bank» миссиясының 4 құралы (tools/academy/world.py). Қозғалтқыш - assets/js/career.js:
   ол осы файлдан кейін жүктеліп, window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен
   миссия пакетін белгілейді. Барлық дерек (бағам, сұраныс, операция, шара) ойдан алынған және бетке #mk-data ішінде келеді.
   Пайдаланушы мәтіні тек h.esc арқылы шығады. Дерек тек осы құрылғыда (localStorage «ao17:world»): fx, ledger, fraud, launch;
   2-модуль (world_m2.py, ортақ көмекші assets/js/fsim.js): unit, abtest; 3-модуль (world_m3.py): bayes, queue. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const money = (tiyn) => {   // тиын -> «1 234,56»
    const neg = tiyn < 0, v = Math.abs(tiyn);
    return (neg ? "−" : "") + new Intl.NumberFormat("ru-RU").format(Math.floor(v / 100)) + "," + String(v % 100).padStart(2, "0");
  };
  const toCents = (s) => {   // «117 500,00» не «117500.00» -> 11750000; сан болмаса null
    const t = String(s || "").replace(/[\s ₸$]/g, "").replace(",", ".");
    if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return null;
    const [a, b = ""] = t.replace("-", "").split(".");
    return (t.startsWith("-") ? -1 : 1) * (Number(a) * 100 + Number((b + "00").slice(0, 2)));
  };
  const pct = (p) => (p * 100).toFixed(1).replace(".", ",") + "%";

  // ================================================================ 1. Валюта үстелі
  T.fx = (root, h) => {
    const rates = h.DATA.rates || [], tasks = h.DATA.tasks || [];
    let st = h.get("fx", null);
    if (!st || typeof st.ans !== "object" || !st.ans) st = { ans: {} };
    const spread = (b, s) => ((Number(s) - Number(b)) / Number(b) * 100).toFixed(2).replace(".", ",") + "%";
    root.innerHTML = `<table class="mk-tab fx-board"><caption>Global Bank бағам тақтасы, 1 бірлік үшін теңгемен (шартты)</caption>
        <thead><tr><th scope="col">Валюта</th><th scope="col">Банк сатып алады</th><th scope="col">Банк сатады</th><th scope="col">Спред</th></tr></thead>
        <tbody>${rates.map(([c, n, b, s]) => `<tr><th scope="row"><b>${h.esc(c)}</b> <small>${h.esc(n)}</small></th><td>${h.esc(b.replace(".", ","))}</td><td>${h.esc(s.replace(".", ","))}</td><td>${spread(b, s)}</td></tr>`).join("")}</tbody></table>
      <ol class="fx-tasks">${tasks.map((t, i) => `<li data-i="${i}"><p>${h.esc(t.q)}</p>
        <label class="mk-f fx-in"><span>Жауап, ${h.esc(t.u)}</span><input name="a${i}" inputmode="decimal" autocomplete="off" placeholder="мысалы 1 234,56"></label>
        <span class="fx-r" data-r aria-live="polite"></span></li>`).join("")}</ol>
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Тексеру</button> <button type="button" class="btn secondary" data-reset>Тазалау</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>`;
    const inputs = [...root.querySelectorAll("input[name^=a]")];
    inputs.forEach((inp, i) => { inp.value = st.ans[i] || ""; });
    const check = (save) => {
      let ok = 0, n = 0;
      tasks.forEach((t, i) => {
        const v = inputs[i].value.trim(), li = root.querySelector(`li[data-i="${i}"]`), r = li.querySelector("[data-r]");
        st.ans[i] = v;
        li.classList.remove("is-ok", "is-no");
        if (!v) { r.textContent = ""; return; }
        n++;
        const c = toCents(v);
        if (c === null) { li.classList.add("is-no"); r.textContent = "Сан жаз: тек цифр, бос орын және бір үтір не нүкте."; return; }
        const good = c === toCents(t.a);
        if (good) ok++;
        li.classList.add(good ? "is-ok" : "is-no");
        r.textContent = good ? "✓ Дұрыс" : "✗ Әлі емес: бағамды (сатып алу не сату) және дөңгелектеу бағытын тексер.";
      });
      root.querySelector("[data-n]").innerHTML = `Дұрыс: <b>${ok} / ${tasks.length}</b>` + (ok === tasks.length ? ". Валюта үстелі дайын ✓" : n ? ". Миссия пакеті үшін алтауы да дұрыс болуы керек." : "");
      if (save) h.put("fx", { ans: st.ans, score: ok, ok: ok === tasks.length });
    };
    root.querySelector("[data-check]").addEventListener("click", () => check(true));
    root.querySelector("[data-reset]").addEventListener("click", () => { st = { ans: {} }; inputs.forEach((x) => { x.value = ""; }); check(true); });
    check(false);
  };

  // ================================================================ 2. Кітап: сегіз сұраныс
  T.ledger = (root, h) => {
    const D = h.DATA, reqs = D.reqs || [], opts = D.opts || [], ans = D.ans || [];
    const names = Object.fromEntries(D.accounts || []);
    const [fn, fd, fmin] = D.fee || [5, 1000, 10000];
    const fee = (a) => Math.max(fmin, Math.floor((a * fn + Math.floor(fd / 2)) / fd));
    const why = { ok: "ереже бойынша орындалады", funds: "қалдық сома мен комиссияға жетпейді", dup: "бұл кілт бұрын өңделген",
                  hold: "сома 1 000 000 ₸-ден асады", bad: "сома оң бүтін сан емес" };
    let st = h.get("ledger", null);
    if (!st || !Array.isArray(st.pick)) st = { pick: [] };
    const desc = (r) => r.kind === "deposit" ? `Қолма-қол салым: ${h.esc(names[r.dst])} шотына ${money(r.amt)} ₸`
      : `Аударым: ${h.esc(names[r.src])} → ${h.esc(names[r.dst])}, ${money(r.amt)} ₸`;
    root.innerHTML = `<ol class="lg-reqs">${reqs.map((r, i) => `<li data-i="${i}"><p><code>${h.esc(r.key)}</code> ${desc(r)}</p>
        <label class="mk-f"><span>${i + 1}-сұраныстың шешімі</span><select name="d${i}"><option value="">Таңда...</option>${opts.map(([v, t]) => `<option value="${v}">${h.esc(t)}</option>`).join("")}</select></label>
        <span class="fx-r" data-r aria-live="polite"></span></li>`).join("")}</ol>
      <p class="mk-cta"><button type="button" class="btn gold" data-run>Кітапқа жазу</button> <button type="button" class="btn secondary" data-reset>Тазалау</button></p>
      <div data-out aria-live="polite"></div>`;
    const sels = [...root.querySelectorAll("select")];
    sels.forEach((s, i) => { s.value = st.pick[i] || ""; });
    const run = (save) => {
      const pick = sels.map((s) => s.value);
      const bal = Object.fromEntries((D.accounts || []).map(([a]) => [a, 0]));
      let cash = 0, feeInc = 0, right = 0;
      const journal = [];
      reqs.forEach((r, i) => {
        const li = root.querySelector(`li[data-i="${i}"]`), out = li.querySelector("[data-r]");
        li.classList.remove("is-ok", "is-no");
        if (!pick[i]) { out.textContent = ""; return; }
        const good = pick[i] === ans[i];
        if (good) right++;
        li.classList.add(good ? "is-ok" : "is-no");
        out.textContent = good ? `✓ Дұрыс: ${why[ans[i]]}.` : "✗ Ережені қайта тексер: кілт, сома, лимит, қалдық пен комиссия.";
        if (pick[i] !== "ok") return;
        if (r.kind === "deposit") {
          bal[r.dst] += r.amt; cash += r.amt;
          journal.push([r.key, "Касса", names[r.dst] + " шоты", r.amt, 0]);
        } else {
          const f = fee(r.amt);
          bal[r.src] -= r.amt + f; bal[r.dst] += r.amt; feeInc += f;
          journal.push([r.key, names[r.src] + " шоты", names[r.dst] + " шоты", r.amt, f]);
        }
      });
      const total = Object.values(bal).reduce((a, b) => a + b, 0);
      const seen = new Set(), dupRun = journal.some(([k]) => (seen.has(k) ? true : (seen.add(k), false)));
      const inv = [
        ["Әр жазбада дебет = кредит", journal.every(([, , , a]) => a > 0)],
        ["Клиенттер қалдығы + комиссия кірісі = касса", total + feeInc === cash && !dupRun],
        ["Ешбір клиенттің қалдығы теріс емес", Object.values(bal).every((b) => b >= 0)],
      ];
      const ok = right === reqs.length && inv.every(([, v]) => v);
      root.querySelector("[data-out]").innerHTML = `<table class="mk-tab lg-j"><caption>Журнал: орындалған операциялар</caption>
          <thead><tr><th scope="col">Кілт</th><th scope="col">Дебет</th><th scope="col">Кредит</th><th scope="col">Сома, ₸</th><th scope="col">Комиссия кірісіне, ₸</th></tr></thead>
          <tbody>${journal.map(([k, d, c, a, f]) => `<tr><td><code>${h.esc(k)}</code></td><td>${h.esc(d)}</td><td>${h.esc(c)}</td><td>${money(a)}</td><td>${f ? money(f) : "-"}</td></tr>`).join("") || '<tr><td colspan="5">Әзірге ештеңе орындалған жоқ.</td></tr>'}</tbody></table>
        <p class="mk-note">Қалдықтар: ${(D.accounts || []).map(([a, n]) => `${h.esc(n)} <b>${money(bal[a])} ₸</b>`).join(", ")} · комиссия кірісі <b>${money(feeInc)} ₸</b> · касса <b>${money(cash)} ₸</b></p>
        <ul class="lg-inv">${inv.map(([t, v]) => `<li class="${v ? "is-ok" : "is-no"}">${v ? "✓" : "✗"} ${h.esc(t)}</li>`).join("")}</ul>
        <p class="mk-big">Дұрыс шешім: <b>${right} / ${reqs.length}</b>${ok ? ". Кітап дайын ✓" : ""}</p>`;
      if (save) h.put("ledger", { pick, right, ok });
    };
    root.querySelector("[data-run]").addEventListener("click", () => run(true));
    root.querySelector("[data-reset]").addEventListener("click", () => { sels.forEach((s) => { s.value = ""; }); run(true); });
    if (st.pick.some(Boolean)) run(false);
  };

  // ================================================================ 3. Фрод зертханасы
  T.fraud = (root, h) => {
    const D = h.DATA, tx = D.tx || [], [n0, n1] = D.night || [0, 5], [gRec, gPrec] = D.goal || [0.8, 0.7];
    let st = h.get("fraud", null);
    if (!st || typeof st.cfg !== "object" || !st.cfg) st = { cfg: { a: false, amt: D.amounts[2], g: false, n: false, v: false, vel: D.vel[2] } };
    const c = st.cfg;
    const opt = (arr, cur, f) => arr.map((x) => `<option value="${x}"${x === cur ? " selected" : ""}>${f(x)}</option>`).join("");
    root.innerHTML = `<fieldset class="fr-rules"><legend>Ережелер: біреуі іске қосылса, операция тексеруге жіберіледі</legend>
        <label><input type="checkbox" name="a"${c.a ? " checked" : ""}> Сома &gt; <select name="amt">${opt(D.amounts, c.amt, (x) => h.fmt(x) + " ₸")}</select></label>
        <label><input type="checkbox" name="g"${c.g ? " checked" : ""}> Жаңа құрылғы <b>және</b> Қазақстаннан тыс</label>
        <label><input type="checkbox" name="n"${c.n ? " checked" : ""}> Түнгі уақыт: ${String(n0).padStart(2, "0")}:00-${String(n1).padStart(2, "0")}:59</label>
        <label><input type="checkbox" name="v"${c.v ? " checked" : ""}> Соңғы сағатта ≥ <select name="vel">${opt(D.vel, c.vel, String)}</select> операция</label></fieldset>
      <div data-out aria-live="polite"></div>
      <div class="mk-tw fr-wrap" tabindex="0" role="region" aria-label="Операциялар кестесі"><table class="mk-tab fr-tx"><caption>24 операция (ойдан алынған). Белгі: қауіпсіздік бөлімінің тексерісі</caption>
        <thead><tr><th scope="col">ID</th><th scope="col">Сома, ₸</th><th scope="col">Ел</th><th scope="col">Сағат</th><th scope="col">Құрылғы</th><th scope="col">1 сағатта</th><th scope="col">Шынында</th><th scope="col">Жүйе</th></tr></thead>
        <tbody>${tx.map((t) => `<tr data-id="${h.esc(t[0])}"><td>${h.esc(t[0])}</td><td>${h.fmt(t[1])}</td><td>${h.esc(t[2])}</td><td>${String(t[3]).padStart(2, "0")}:00</td><td>${t[4] ? "жаңа" : "таныс"}</td><td>${t[5]}</td><td>${t[6] ? "алаяқтық" : "адал"}</td><td data-s></td></tr>`).join("")}</tbody></table></div>`;
    const draw = () => {
      const f = root.querySelector("fieldset");
      c.a = f.querySelector("[name=a]").checked; c.g = f.querySelector("[name=g]").checked; c.n = f.querySelector("[name=n]").checked; c.v = f.querySelector("[name=v]").checked;
      c.amt = +f.querySelector("[name=amt]").value; c.vel = +f.querySelector("[name=vel]").value;
      let tp = 0, fp = 0, fnn = 0, tn = 0;
      tx.forEach(([id, amt, cc, hour, nw, cnt, y]) => {
        const hit = (c.a && amt > c.amt) || (c.g && nw && cc !== "KZ") || (c.n && hour >= n0 && hour <= n1) || (c.v && cnt >= c.vel);
        if (hit && y) tp++; else if (hit) fp++; else if (y) fnn++; else tn++;
        const row = root.querySelector(`tr[data-id="${id}"]`);
        row.querySelector("[data-s]").textContent = hit ? (y ? "ұсталды (TP)" : "бекер (FP)") : (y ? "өтіп кетті (FN)" : "өтті (TN)");
        row.className = hit ? (y ? "is-ok" : "is-no") : (y ? "is-no" : "");
      });
      const prec = tp + fp ? tp / (tp + fp) : 0, rec = tp + fnn ? tp / (tp + fnn) : 0, ok = rec >= gRec && prec >= gPrec;
      root.querySelector("[data-out]").innerHTML = `<table class="mk-tab fr-cm"><caption>Шатасу матрицасы</caption>
          <thead><tr><th scope="col"></th><th scope="col">Шынында алаяқтық</th><th scope="col">Шынында адал</th></tr></thead>
          <tbody><tr><th scope="row">Жүйе ұстады</th><td>TP = <b>${tp}</b></td><td>FP = <b>${fp}</b></td></tr><tr><th scope="row">Жүйе өткізді</th><td>FN = <b>${fnn}</b></td><td>TN = <b>${tn}</b></td></tr></tbody></table>
        <div class="mk-grid2"><p class="mk-big">Толықтық (recall): <b>${pct(rec)}</b><br><small>мақсат ≥ ${pct(gRec)}</small></p><p class="mk-big">Дәлдік (precision): <b>${pct(prec)}</b><br><small>мақсат ≥ ${pct(gPrec)}</small></p></div>
        <p class="mk-note">${ok ? "Мақсатқа жеттің ✓ Енді бизнеске түсіндір: қанша адал клиент тексеруге түседі және неге." : "Әр ережені жалғыз қосып көр, сосын біріктір. Бір ереже мақсатқа жеткізбейді."}</p>`;
      const best = h.get("fraud", {}).ok || ok;
      h.put("fraud", { cfg: c, tp, fp, fn: fnn, prec, rec, ok: best });
    };
    root.querySelector("fieldset").addEventListener("change", draw);
    draw();
  };

  // ================================================================ 4. Іске қосу кеңесі
  T.launch = (root, h) => {
    const D = h.DATA, ctrl = D.ctrl || [], en = D.en || [], min = D.min || 6;
    let st = h.get("launch", null);
    if (!st || !Array.isArray(st.sel)) st = { sel: [], note: {} };
    const ratio = (c) => c[3] ? (c[4] / c[3]).toFixed(2).replace(".", ",") : "-";
    root.innerHTML = `<p class="mk-note">Бақылау шаралары (оқуға арналған шартты модель)</p>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Бақылау шаралары"><table class="mk-tab ln-tab">
        <thead><tr><th scope="col">Енгізу</th><th scope="col">Шара</th><th scope="col">Бағыт</th><th scope="col">Құны, млн ₸</th><th scope="col">Тәуекел, ұпай</th><th scope="col">Ұпай / 1 млн ₸</th></tr></thead>
        <tbody>${ctrl.map((c) => `<tr><td><input type="checkbox" name="${h.esc(c[0])}" aria-label="${h.esc(c[1])}"${st.sel.includes(c[0]) ? " checked" : ""}></td>
          <td>${h.esc(c[1])}${c[5] ? ' <b class="ln-m">міндетті</b>' : ""}</td><td>${h.esc(c[2])}</td><td>${c[3]}</td><td>−${c[4]}</td><td>${ratio(c)}</td></tr>`).join("")}</tbody></table></div>
      <div data-sum aria-live="polite"></div>
      <h3 class="ln-h">Launch note: серіктестерге ағылшынша хабарлама</h3>
      <div class="ln-en" lang="en">${en.map(([k, q]) => `<label class="mk-f"><span>${h.esc(q)}</span><textarea name="${h.esc(k)}" rows="2" spellcheck="true"></textarea><small data-w="${h.esc(k)}"></small></label>`).join("")}</div>
      <pre class="mk-pre" data-note lang="en" hidden></pre>
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Хабарламаны тексеру</button> <button type="button" class="btn secondary" data-copy hidden>Хабарламаны көшіру</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>`;
    en.forEach(([k]) => { root.querySelector(`textarea[name="${k}"]`).value = (st.note || {})[k] || ""; });
    const plan = () => {
      const sel = ctrl.filter((c) => root.querySelector(`input[name="${c[0]}"]`).checked);
      const cost = sel.reduce((a, c) => a + c[3], 0), risk = D.base - sel.reduce((a, c) => a + c[4], 0);
      const miss = ctrl.filter((c) => c[5] && !sel.includes(c));
      const ok = cost <= D.budget && risk <= D.target && !miss.length;
      root.querySelector("[data-sum]").innerHTML = `<div class="mk-grid2"><p class="mk-big ${cost <= D.budget ? "is-ok" : "is-no"}">Құны: <b>${cost} / ${D.budget} млн ₸</b></p>
        <p class="mk-big ${risk <= D.target ? "is-ok" : "is-no"}">Қалған тәуекел: <b>${risk}</b> ұпай <small>(мақсат ≤ ${D.target})</small></p></div>
        <p class="mk-note">${miss.length ? "Реттеушінің міндетті шарасы енгізілмеген: " + miss.map((c) => h.esc(c[1])).join("; ") + "." : ok ? "Жоспар басқарманың шартына сай ✓" : "Міндетті шаралар бар. Енді бюджет пен тәуекелді теңестір."}</p>`;
      return { sel: sel.map((c) => c[0]), ok };
    };
    const cyr = /[Ѐ-ӿ]/;
    const noteCheck = () => {
      const vals = {}, bad = [];
      en.forEach(([k, q]) => {
        const v = root.querySelector(`textarea[name="${k}"]`).value.trim(), n = h.words(v);
        vals[k] = v;
        const why = !v ? "бос" : cyr.test(v) ? "кириллица бар: тек ағылшынша" : n < min ? `${n} сөз, кемінде ${min}` : "";
        root.querySelector(`[data-w="${k}"]`).textContent = why ? "✗ " + why : `✓ ${n} сөз`;
        if (why) bad.push(q);
      });
      return { vals, ok: !bad.length };
    };
    const noteText = (vals) => ["Subject: Global Bank launch", "", ...en.map(([k, q]) => `${q}\n${vals[k]}`), "", "Global Bank launch team"].join("\n");
    const save = (p, n) => {
      const prev = h.get("launch", {});
      h.put("launch", { sel: p.sel, note: n.vals, planOk: p.ok, noteOk: n.ok, ok: !!prev.ok || (p.ok && n.ok) });
    };
    root.querySelector("tbody").addEventListener("change", () => save(plan(), noteCheck()));
    root.querySelector("[data-check]").addEventListener("click", () => {
      const p = plan(), n = noteCheck(), pre = root.querySelector("[data-note]"), cp = root.querySelector("[data-copy]");
      pre.hidden = cp.hidden = !n.ok;
      if (n.ok) pre.textContent = noteText(n.vals);
      root.querySelector("[data-n]").textContent = p.ok && n.ok ? "Миссия 001 аяқталды: Global Bank нарыққа шығуға дайын ✓" : !p.ok ? "Алдымен жоспарды басқарманың шартына сай ет." : "Хабарламаның белгіленген бөлігін түзет.";
      save(p, n);
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => root.querySelector("[data-note]").textContent);
    plan();
  };


  // ================================================================ 2-модуль (world_m2.py): юнит-экономика және A/B тест
  const S = window.AO17Sim;
  T.unit = (root, h) => {
    const B = h.DATA.base || {}, F = [["arpu", "ARPU, айына", 1000, 15000, 100, "₸"], ["margin", "Маржа", 30, 95, 1, "%"],
      ["churn", "Кету, айына", 1, 15, 0.5, "%"], ["cac", "CAC", 2000, 80000, 200, "₸"]];
    let st = h.get("unit", null);
    const v = Object.assign({}, B, st && st.v && typeof st.v === "object" ? st.v : {});
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div></div><div class="fs-ctl">
        ${F.map(([k, t, a, b, s, u]) => S.range(k, t, a, b, s, v[k], u)).join("")}
        <p class="fs-btns"><button type="button" data-base>Qadam деректері</button></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: инвесторға алты жауап</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = S.dec(v[i.name], i.name === "churn" ? 1 : 0); });
      const c = v.arpu * v.margin / 100, ch = v.churn / 100, ltv = c / ch, pay = v.cac / c;
      let half = 1; while (Math.pow(1 - ch, half) >= 0.5) half++;
      root.querySelector("[data-kv]").innerHTML = [["Үлес табыс, айына", S.dec(c, 0) + " ₸"], ["LTV", S.dec(ltv, 0) + " ₸"], ["LTV/CAC", S.dec(ltv / v.cac, 2)],
        ["Өтелу", S.dec(pay, 1) + " ай"], ["Когортаның жартысы", half + "-ай"]].map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
      const ret = [], cum = [];
      let sum = 0;
      for (let t = 0; t <= 24; t++) { const r = Math.pow(1 - ch, t); ret.push([t, r * 100]); if (t) sum += c * Math.pow(1 - ch, t - 1); cum.push([t, sum / v.cac * 100]); }
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: ret, cls: "a" }, { d: cum.map(([t, y]) => [t, Math.min(y, 100)]), cls: "b" }],
        { x0: 0, x1: 24, y0: 0, y1: 100, fy: (y) => y + "%" }, "Когортаның 24 айы: қалған клиенттер үлесі және CAC-тың өтелген үлесі",
        (sx, sy) => `<line class="ref" x1="${sx(0)}" x2="${sx(24)}" y1="${sy(50)}" y2="${sy(50)}"/>`);
      root.querySelector("[data-leg]").innerHTML = S.legend([["", "Когортада қалғандар, %"], ["b", "CAC-тың өтелген үлесі (бір клиентке), %"], ["ref", "50%"]]);
      h.put("unit", Object.assign(h.get("unit", {}) || {}, { v: Object.assign({}, v) }));
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = B[i.name]; }); calc(); });
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "unit", h.DATA.tasks || [], { hint: "формуланы және бірлікті (₸, ай, %) тексер", done: "Инвесторға жауап дайын" });
  };

  T.abtest = (root, h) => {
    const X = h.DATA.exp || [], AL = h.DATA.alpha || 0.05;
    // erfc: Абрамовиц-Стиган 7.1.26 (қатесі < 1,5·10⁻⁷), x ≥ 0
    const erfc = (x) => { const t = 1 / (1 + 0.3275911 * x); return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x); };
    root.innerHTML = `<div class="fs-ctl"><div class="fs-btns" role="group" aria-label="Тәжірибе">${X.map((e, i) => `<button type="button" data-x="${i}">${i + 1}. ${h.esc(e[0])}</button>`).join("")}</div>
      <div class="fs-kv"><label class="mk-f"><span>A: келуші</span><input name="na" inputmode="numeric"></label><label class="mk-f"><span>A: жазылым</span><input name="xa" inputmode="numeric"></label>
        <label class="mk-f"><span>B: келуші</span><input name="nb" inputmode="numeric"></label><label class="mk-f"><span>B: жазылым</span><input name="xb" inputmode="numeric"></label></div>
      <ul class="fs-kv" data-kv aria-live="polite"></ul><p class="mk-note" data-g aria-live="polite"></p></div>
      <h3>Миссия: бес тапсырма</h3><div data-tasks></div>`;
    const f = (n) => root.querySelector(`[name="${n}"]`);
    let g = null;
    const calc = () => {
      const na = S.num(f("na").value), xa = S.num(f("xa").value), nb = S.num(f("nb").value), xb = S.num(f("xb").value), kv = root.querySelector("[data-kv]");
      if (![na, xa, nb, xb].every((x) => x !== null && x >= 0 && Number.isInteger(x)) || !na || !nb || xa > na || xb > nb) { kv.innerHTML = "<li><small>Дерек</small><b>бүтін сандар керек, жазылым ≤ келуші</b></li>"; return; }
      const pa = xa / na, pb = xb / nb, p = (xa + xb) / (na + nb), se = Math.sqrt(p * (1 - p) * (1 / na + 1 / nb)), z = se ? (pb - pa) / se : 0;
      const pv = se ? erfc(Math.abs(z) / Math.SQRT2) : 1, se2 = Math.sqrt(pa * (1 - pa) / na + pb * (1 - pb) / nb), d = pb - pa;
      kv.innerHTML = [["A конверсиясы", S.dec(pa * 100, 2) + "%"], ["B конверсиясы", S.dec(pb * 100, 2) + "%"], ["z", S.dec(z, 2)], ["p мәні", S.dec(pv, 4)],
        ["95% аралық, пайыздық тармақ", S.dec((d - 1.96 * se2) * 100, 2) + " … " + S.dec((d + 1.96 * se2) * 100, 2)],
        ["Маңызды ма (α = " + S.dec(AL, 2) + ")", pv < AL ? "иә" : "жоқ"]].map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
      root.querySelector("[data-g]").textContent = g ? `Қорғаныс метрикасы «${g[0]}»: A - ${S.dec(g[1] * 100, 1)}%, B - ${S.dec(g[2] * 100, 1)}%, рұқсат етілген нашарлау - ${S.dec(g[3], 1)} пайыздық тармақ` : "Өз сандарың: қорғаныс метрикасы берілмеген.";
    };
    root.querySelectorAll("[data-x]").forEach((b) => b.addEventListener("click", () => {
      const e = X[+b.dataset.x];
      [["na", 1], ["xa", 2], ["nb", 3], ["xb", 4]].forEach(([n, k]) => { f(n).value = e[k]; });
      g = e[5];
      root.querySelectorAll("[data-x]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      calc();
    }));
    ["na", "xa", "nb", "xb"].forEach((n) => f(n).addEventListener("input", () => { g = null; root.querySelectorAll("[data-x]").forEach((x) => x.setAttribute("aria-pressed", "false")); calc(); }));
    root.querySelector("[data-x]").click();
    S.tasks(root.querySelector("[data-tasks]"), h, "abtest", h.DATA.tasks || [], { hint: "формуланы, ережені және қорғаныс метрикасын тексер", done: "Релиз шешімдері дайын" });
  };

  // ================================================================ 3-модуль (world_m3.py): скрининг тесті және қабылдау бөлімінің кезегі
  const kvs = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
  // world_m3.bayes: 10 000 адамның табиғи жиілігі
  const bayesRun = (prev, sens, spec, pop) => {
    const sick = pop * prev / 100, tp = sick * sens / 100, fp = (pop - sick) * (1 - spec / 100), fn = sick - tp, tn = pop - sick - fp;
    return { tp, fn, fp, tn, ppv: 100 * tp / (tp + fp), npv: 100 * tn / (tn + fn) };
  };
  T.bayes = (root, h) => {
    const B = h.DATA.base || {}, F = [["prev", "Таралу", 0.1, 50, 0.1, "%"], ["sens", "Сезімталдық", 50, 99.9, 0.1, "%"], ["spec", "Ерекшелік", 50, 99.9, 0.1, "%"]];
    const st = h.get("bayes", null), pop = B.pop || 10000;
    const v = Object.assign({}, B, st && st.v && typeof st.v === "object" ? st.v : {});
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div></div><div class="fs-ctl">
        ${F.map(([k, t, a, b, s2, u]) => S.range(k, t, a, b, s2, v[k], u)).join("")}
        <p class="fs-btns"><button type="button" data-base>Жарық деректері</button></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: бас дәрігерге алты жауап</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = S.dec(v[i.name], 1); });
      const r = bayesRun(v.prev, v.sens, v.spec, pop), lr = v.spec < 100 ? v.sens / (100 - v.spec) : Infinity;
      root.querySelector("[data-kv]").innerHTML = kvs([["Шын оң", S.dec(r.tp, 0)], ["Жалған теріс", S.dec(r.fn, 0)], ["Жалған оң", S.dec(r.fp, 0)], ["Шын теріс", S.dec(r.tn, 0)],
        ["Тест оң шыққан", S.dec(r.tp + r.fp, 0) + " адам"], ["PPV", S.dec(r.ppv, 2) + "%"], ["NPV", S.dec(r.npv, 2) + "%"], ["LR+", S.dec(lr, 2)]]);
      const d = [];
      for (let x = 0.1; x <= 50.001; x += 0.5) d.push([x, bayesRun(x, v.sens, v.spec, pop).ppv]);
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d, cls: "a" }, { d: [[v.prev, r.ppv]], cls: "b", dots: true }],
        { x0: 0, x1: 50, y0: 0, y1: 100, fy: (y) => y + "%", fx: (x) => x + "%" }, "Оң нәтиженің болжамдық мәні (PPV) таралуға қарай",
        (sx, sy) => `<line class="ref" x1="${sx(0)}" x2="${sx(50)}" y1="${sy(50)}" y2="${sy(50)}"/>`);
      root.querySelector("[data-leg]").innerHTML = S.legend([["", "PPV, таралу 0-50%"], ["b", "Қазіргі таралу"], ["ref", "50%"]]);
      h.put("bayes", Object.assign(h.get("bayes", {}) || {}, { v: { prev: v.prev, sens: v.sens, spec: v.spec } }));
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = B[i.name]; }); calc(); });
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "bayes", h.DATA.tasks || [], { hint: "төрт ұяшықты 10 000 адамға қолмен есептеп көр", done: "Бас дәрігерге жауап дайын" });
  };

  // world_m3.erlang: M/M/c, Эрланг C; ρ ≥ 1 болса null
  const erlang = (lam, mu, c) => {
    const a = lam / mu, r = a / c;
    if (r >= 1) return null;
    let s = 0, f = 1;
    for (let k = 0; k < c; k++) { if (k) f *= a / k; s += f; }
    const t = f * a / c / (1 - r), pw = t / (s + t), wq = pw / (c * mu - lam);   // f·a/c = aᶜ/c!
    return { r, pw, wq: 60 * wq, w: 60 * (wq + 1 / mu), lq: lam * wq };
  };
  T.queue = (root, h) => {
    const B = h.DATA.base || {}, F = [["lam", "Келу жиілігі λ, сағатына", 1, 30, 0.5, "науқас"], ["mu", "Бір дәрігер μ, сағатына", 0.5, 6, 0.1, "науқас"], ["c", "Дәрігер саны c", 1, 20, 1, ""]];
    const st = h.get("queue", null), tgt = B.target || 10;
    const v = Object.assign({ c: 6 }, { lam: B.lam, mu: B.mu }, st && st.v && typeof st.v === "object" ? st.v : {});
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div></div><div class="fs-ctl">
        ${F.map(([k, t, a, b, s2, u]) => S.range(k, t, a, b, s2, v[k], u)).join("")}
        <p class="fs-btns"><button type="button" data-base>Жарық деректері</button></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: кезекшілік ұсынысы</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = S.dec(v[i.name], i.name === "c" ? 0 : 1); });
      const a = v.lam / v.mu, q = erlang(v.lam, v.mu, v.c);
      root.querySelector("[data-kv]").innerHTML = kvs([["Жүктеме a = λ/μ", S.dec(a, 2)], ["Ең аз c", String(Math.floor(a) + 1)]].concat(q
        ? [["ρ", S.dec(q.r * 100, 2) + "%"], ["P(күту)", S.dec(q.pw * 100, 2) + "%"], ["Wq", S.dec(q.wq, 1) + " мин"], ["Бөлімдегі уақыт W", S.dec(q.w, 1) + " мин"], ["Кезекте орта есеппен", S.dec(q.lq, 2) + " науқас"]]
        : [["Кезек", "шексіз өседі: ρ ≥ 1"]]));
      const c0 = Math.floor(a) + 1, d = [];
      for (let c = c0; c <= c0 + 6; c++) d.push([c, erlang(v.lam, v.mu, c).wq]);
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d, cls: "a" }, { d, cls: "b", dots: true }],
        { x0: c0, x1: c0 + 6, y0: 0, y1: 120, fy: (y) => y + " мин" }, "Орташа күту уақыты дәрігер санына қарай",
        (sx, sy) => `<line class="ref" x1="${sx(c0)}" x2="${sx(c0 + 6)}" y1="${sy(tgt)}" y2="${sy(tgt)}"/>`);
      root.querySelector("[data-leg]").innerHTML = S.legend([["", "Wq, минут (120 минуттан асқаны көрсетілмейді)"], ["ref", "Күту шегі " + S.dec(tgt, 0) + " мин"]]);
      h.put("queue", Object.assign(h.get("queue", {}) || {}, { v: { lam: v.lam, mu: v.mu, c: v.c } }));
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = i.name === "c" ? 6 : B[i.name]; }); calc(); });
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "queue", h.DATA.tasks || [], { hint: "жүктемені және Эрланг C формуласын тексер", done: "Кезекшілік ұсынысы дайын" });
  };

  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    fx: (s) => !!(s.fx && s.fx.ok),
    unit: (s) => !!(s.unit && s.unit.ok),
    abtest: (s) => !!(s.abtest && s.abtest.ok),
    bayes: (s) => !!(s.bayes && s.bayes.ok),
    queue: (s) => !!(s.queue && s.queue.ok),
    ledger: (s) => !!(s.ledger && s.ledger.ok),
    fraud: (s) => !!(s.fraud && s.fraud.ok),
    launch: (s) => !!(s.launch && s.launch.ok),
  });
})();
