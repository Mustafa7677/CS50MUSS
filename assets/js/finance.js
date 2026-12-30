/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Қаржылық сауаттылық академиясының 12 құралы (tools/academy/finance.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Жеке қаржы жоспарын» белгілейді.
   Есептер нақты формулалармен: аннуитет пен сараланған төлем, күрделі пайыз (жарна ай сайын, капиталдандыру m рет), Фишер теңдеуі,
   жылдық тиімді мөлшерлеме (ішкі табыс нормасы, бисекция), портфельдің тұқымды Монте-Карло моделі (mulberry32, Бокс-Мюллер), сондықтан қайталанады.
   Барлық есеп браузерде, дерек ешқайда жіберілмейді: localStorage «ao17:finance». Алаяқтықты тексеретін хабарламаның мәтіні сақталмайды. */
(function () {
  "use strict";
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/[\s ₸]/g, "")); return isFinite(x) ? x : d; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const pct = (x, d) => (x * 100).toFixed(d == null ? 1 : d).replace(".", ",") + "%";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const words = (s) => String(s || "").toLowerCase().match(/[\p{L}\p{N}%]+/gu) || [];
  const tg = (h, x) => `${h.fmt(x)} ₸`;
  // Есептеуіш құралдардың өрісі: бос емес, бастапқы мәні бар (placeholder емес)
  const nf = (h, name, label, v) => `<label class="mk-f"><span>${h.esc(label)}</span><input name="${name}" type="number" min="0" value="${v}" autocomplete="off"></label>`;
  const live = (root, f) => { root.addEventListener("input", f); root.addEventListener("change", f); f(); };

  // ---------------------------------------------------------------- формулалар
  // Аннуитет: A = S i / (1 - (1 + i)^-n), i - айлық мөлшерлеме
  function annuity(S, r, n) {
    const i = r / 12;
    return i === 0 ? S / n : S * i / (1 - Math.pow(1 + i, -n));
  }
  // Төлем кестесі: annuity не diff (сараланған)
  function schedule(S, r, n, type) {
    const i = r / 12, A = annuity(S, r, n), out = [];
    let rest = S;
    for (let k = 1; k <= n; k++) {
      const int = rest * i, prin = type === "diff" ? S / n : (k === n ? rest : A - int);
      rest = Math.max(0, rest - prin);
      out.push({ k, pay: prin + int, int, prin, rest });
    }
    return out;
  }
  // Жылдық тиімді мөлшерлеме: алынған = Σ төлем_k / (1 + j)^k (бисекция), сосын (1 + j)^12 - 1
  function ear(received, pays) {
    const pv = (j) => pays.reduce((s, p, k) => s + p / Math.pow(1 + j, k + 1), 0);
    if (!(received > 0) || !pays.length || pv(0) <= received) return 0;
    let lo = 0, hi = 1;
    while (pv(hi) > received && hi < 64) hi *= 2;
    for (let t = 0; t < 200; t++) { const j = (lo + hi) / 2; if (pv(j) > received) lo = j; else hi = j; }
    return Math.pow(1 + (lo + hi) / 2, 12) - 1;
  }
  const fisher = (n, i) => (1 + n) / (1 + i) - 1;
  // Күрделі пайыз: жарна ай соңында, капиталдандыру жылына m рет (айлық баламалы мөлшерлеме j)
  function grow(P, add, r, years, m) {
    const j = Math.pow(1 + r / m, m / 12) - 1, rows = [{ y: 0, bal: P, paid: P }];
    let bal = P, paid = P;
    for (let mo = 1; mo <= years * 12; mo++) {
      bal = bal * (1 + j) + add; paid += add;
      if (mo % 12 === 0) rows.push({ y: mo / 12, bal, paid });
    }
    return rows;
  }
  // Жай пайыз: бастапқы сома P(1 + rt), әр жарна қалған айларға жай пайыз алады
  const simple = (P, add, r, years) => { const N = years * 12; return P * (1 + r * years) + add * N + add * r / 12 * N * (N - 1) / 2; };
  // Тұқымды кездейсоқ сан (mulberry32) және қалыпты үлестірім (Бокс-Мюллер)
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Портфель моделі: әр жылы әр құралдың табысы ~ N(орта, ауытқу), жыл сайын үлес қалпына келтіріледі
  function simulate(w, assets, years, amount, N, seed) {
    const R = rng(seed == null ? 2026 : seed), gauss = () => { let u = 0; while (u === 0) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R()); };
    const fin = [];
    for (let p = 0; p < N; p++) {
      let v = amount;
      for (let y = 0; y < years; y++) {
        let r = 0;
        assets.forEach((a, k) => { r += w[k] * (a[2] + a[3] * gauss()); });
        v *= 1 + Math.max(-0.95, r);
      }
      fin.push(v);
    }
    fin.sort((a, b) => a - b);
    const q = (x) => fin[clamp(Math.floor(x * N), 0, N - 1)];
    return { p10: q(0.1), med: q(0.5), p90: q(0.9), loss: fin.filter((v) => v < amount).length / N, fin };
  }

  // ================================================================ 1. Мақсат
  T.goal = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("name", "Мақсат: не аласың не істейсің", "Оқуға арналған ноутбук")}
      <div class="mk-row">${h.field("amount", "Бағасы, ₸", "270000", "number")}${h.field("have", "Қазір бар, ₸", "30000", "number")}</div>
      <div class="mk-row">${h.field("months", "Мерзімі, ай", "8", "number")}${h.field("income", "Айлық табысың, ₸", "120000", "number")}</div>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ержанның мысалы</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("goal", null));
    root.querySelector("[data-ex]").addEventListener("click", () => { h.fillForm(root, { name: "Оқуға арналған ноутбук", amount: 270000, have: 30000, months: 8, income: 120000 }); draw(); });
    const draw = () => {
      const v = h.readForm(root), A = num(v.amount, 0), have = clamp(num(v.have, 0), 0, 1e12), n = Math.round(num(v.months, 0)), inc = num(v.income, 0);
      const rest = Math.max(0, A - have), m = n > 0 ? rest / n : 0, share = inc > 0 ? m / inc : 0;
      root.querySelector("[data-s]").innerHTML = A > 0 && n > 0 ? `Айына: <b>${tg(h, m)}</b>` : "Бағасы мен мерзімін жаз.";
      root.querySelector("[data-st]").innerHTML = A > 0 && n > 0 ? [`Қалғаны: ${tg(h, A)} - ${tg(h, have)} = <b>${tg(h, rest)}</b>`,
        `Айлық жарна: ${tg(h, rest)} / ${n} ай = <b>${tg(h, m)}</b>`, inc > 0 ? `Табыстың үлесі: ${tg(h, m)} / ${tg(h, inc)} = <b>${pct(share, 0)}</b>` : "Табысыңды жазсаң, жарнаның үлесі шығады."]
        .map((x) => `<li>${x}</li>`).join("") : "";
      const res = [
        ["Мақсаттың атауы бар", !!String(v.name || "").trim(), "Не алатыныңды не істейтініңді жаз."],
        ["Бағасы мен мерзімі бар", A > 0 && n > 0, "Мақсатта қанша және қашан болуы керек."],
        ["Мерзімі 1-60 ай", n >= 1 && n <= 60, "Бес жылдан ұзақ мақсатты кезеңдерге бөл."],
        ["Жарна табыстың 50%-ынан аспайды", inc > 0 && share <= 0.5, "Мерзімді ұзарт, соманы азайт не қосымша табыс ойла."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("goal", Object.assign({}, v, { monthly: Math.round(m), share: +share.toFixed(3), ok: res.every((x) => x[1]) }));
    };
    live(root, draw);
  };

  // ================================================================ 2. Бюджет
  T.budget = (root, h) => {
    const B = h.DATA.baskets || [["need", "Қажеттілік", 50], ["want", "Қалау", 30], ["save", "Жинақ", 20]];
    const st = h.get("budget", null) || {};
    let rows = Array.isArray(st.rows) ? st.rows.slice(0, 30) : [];
    root.innerHTML = `<div class="fn-bud"><div class="mk-row">${h.field("income", "Айлық кіріс (қолға тиетін), ₸", "120000", "number")}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-add>Жол қосу</button></p><p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ержанның мысалы</button></p></div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Шығындар"><table class="mk-tab fn-rows"><caption class="sr-only">Шығындар</caption><thead><tr><th scope="col">Атауы</th><th scope="col">Сомасы, ₸</th><th scope="col">Себеті</th><th scope="col"><span class="sr-only">Жою</span></th></tr></thead><tbody data-b></tbody></table></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-bars" data-o></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, { income: st.income == null ? "" : st.income });
    const tbody = root.querySelector("[data-b]");
    const opts = (k) => B.map(([key, t]) => `<option value="${key}"${key === k ? " selected" : ""}>${h.esc(t)}</option>`).join("");
    const paint = () => {
      tbody.innerHTML = rows.length ? rows.map((r, i) => `<tr><td><input data-i="${i}" data-k="n" value="${h.esc(r.n)}" aria-label="${i + 1}-жол: атауы"></td>
        <td><input data-i="${i}" data-k="a" type="number" min="0" value="${h.esc(r.a)}" aria-label="${i + 1}-жол: сомасы"></td>
        <td><select data-i="${i}" data-k="b" aria-label="${i + 1}-жол: себеті">${opts(r.b)}</select></td>
        <td><button type="button" class="mk-x" data-del="${i}" aria-label="${i + 1}-жолды жою">×</button></td></tr>`).join("")
        : `<tr><td colspan="4">Әзірге бос: «Жол қосу» не «Ержанның мысалы».</td></tr>`;
    };
    const draw = () => {
      const inc = num(h.readForm(root.querySelector(".mk-row")).income, 0);
      const sum = { need: 0, want: 0, save: 0 };
      rows.forEach((r) => { sum[r.b] = (sum[r.b] || 0) + Math.max(0, num(r.a, 0)); });
      const total = sum.need + sum.want + sum.save, bal = inc - total, base = inc > 0 ? inc : total || 1;
      root.querySelector("[data-s]").innerHTML = inc > 0 ? (bal >= 0 ? `Қалдық: <b>${tg(h, bal)}</b>` : `Тапшылық: <b>${tg(h, -bal)}</b>`) : "Кірісіңді жаз.";
      root.querySelector("[data-o]").innerHTML = B.map(([k, t, aim]) => `<li><span>${h.esc(t)}: ${tg(h, sum[k])} <small>(бағдар ${aim}%)</small></span><b>${pct(sum[k] / base, 0)}</b>
        <span class="mk-bar" aria-hidden="true"><i style="width:${clamp(sum[k] / base * 100, 0, 100).toFixed(1)}%"></i></span></li>`).join("");
      const res = [
        ["Кіріс жазылған", inc > 0, "Қолға тиетін соманы жаз (11-сабақ)."],
        ["Кемінде 5 шығын жолы", rows.filter((r) => num(r.a, 0) > 0).length >= 5, "Жол, тамақ, байланыс, қалау, жинақ - бәрін жаз."],
        ["Бюджет теңгерілген: шығын кірістен аспайды", inc > 0 && bal >= 0, "Қалау себетінен бастап қысқарт."],
        ["Жинақ себеті бар", sum.save > 0, "«Алдымен өзіңе төле»: жинақты бөлек жол етіп жаз."],
        ["Жинақ кірістің кемінде 10%-ы", inc > 0 && sum.save / inc >= 0.1, "Бастау үшін 10%, бағдар 20%."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("budget", { income: inc || "", rows, need: sum.need, want: sum.want, save: sum.save, ok: res.slice(0, 4).every((x) => x[1]) });
    };
    root.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.i != null) { const r = rows[+t.dataset.i]; if (r) r[t.dataset.k] = t.dataset.k === "a" ? t.value : t.value; }
      draw();
    });
    root.addEventListener("change", draw);
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { rows.splice(+d.dataset.del, 1); paint(); draw(); return; }
      if (e.target.closest("[data-add]") && rows.length < 30) { rows.push({ n: "", a: "", b: "need" }); paint(); draw(); const ins = tbody.querySelectorAll("input[data-k=n]"); if (ins.length) ins[ins.length - 1].focus(); return; }
      if (e.target.closest("[data-ex]")) {
        rows = (h.DATA.example || []).map(([n, a, b]) => ({ n, a: String(a), b }));
        root.querySelector("[name=income]").value = 120000; paint(); draw();
      }
    });
    paint(); draw();
  };

  // ================================================================ 3. Ағып кететін ақша
  function parseLeaks(s) {
    return String(s || "").split(/\r?\n/).map((l) => l.split(/[,;]/).map((x) => x.trim())).filter((p) => p[0] && p.length >= 2)
      .map(([n, a, k]) => ({ n, a: Math.max(0, num(a, 0)), k: Math.max(0, num(k, 1)) })).filter((x) => x.a > 0).slice(0, 20);
  }
  T.leak = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("d", "Әр жолға: «атауы, бір реттің бағасы, айына неше рет»", "Сусын, 600, 20\nЖеткізу, 900, 8\nВидео жазылым, 2500, 1", "area")}
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Жинақтың мөлшерлемесі, жылына %</span><input type="number" name="r" min="0" max="40" step="0.5" value="10"></label></div>
      <p class="mk-note">Мөлшерлеме шартты: ақшаны жинаққа салсаң не болатынын көрсету үшін.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="Шығындар"><table class="mk-tab"><caption class="sr-only">Шығындар</caption><thead><tr><th scope="col">Шығын</th><th scope="col">Айына</th><th scope="col">Жылына</th></tr></thead><tbody data-t></tbody></table></div>
      <p class="mk-score" data-f></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("leak", null));
    live(root, () => {
      const v = h.readForm(root), L = parseLeaks(v.d), r = clamp(num(v.r, 10), 0, 40) / 100;
      const mo = L.reduce((s, x) => s + x.a * x.k, 0), i = r / 12, fv = i > 0 ? mo * (Math.pow(1 + i, 60) - 1) / i : mo * 60;
      root.querySelector("[data-s]").innerHTML = L.length ? `Жылына: <b>${tg(h, mo * 12)}</b>` : "Шығынды «атауы, бағасы, айына неше рет» деп жаз.";
      root.querySelector("[data-t]").innerHTML = L.map((x) => `<tr><th scope="row">${h.esc(x.n)}</th><td>${tg(h, x.a * x.k)}</td><td>${tg(h, x.a * x.k * 12)}</td></tr>`).join("")
        + (L.length ? `<tr><th scope="row">Барлығы</th><td><b>${tg(h, mo)}</b></td><td><b>${tg(h, mo * 12)}</b></td></tr>` : "");
      root.querySelector("[data-f]").innerHTML = L.length ? `Осы ақшаны ай сайын жинаққа салсаң, 5 жылда: <b>${tg(h, fv)}</b> (оның ${tg(h, fv - mo * 60)} - пайыз).` : "";
      const big = L.slice().sort((a, b) => b.a * b.k - a.a * a.k)[0];
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Кемінде 3 қайталанатын шығын жазылды", L.length >= 3, "Бір апта бойы шығыныңды жаз: сусын, жеткізу, жазылым, ойын."],
        [big ? `Ең үлкені: ${big.n} (${tg(h, big.a * big.k * 12)} жылына)` : "Ең үлкен шығын табылды", !!big, "Алдымен ең үлкенінен баста: азайту не тоқтату."],
      ]);
      h.put("leak", Object.assign({}, v, { month: Math.round(mo), year: Math.round(mo * 12) }));
    });
  };

  // ================================================================ 4. Қаржы жастығы
  T.cushion = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("need", "Айлық қажетті шығын, ₸", "54000", "number")}
      <label class="mk-f mk-f-s"><span>Неше айлық жастық</span><select name="k"><option value="1">1 ай</option><option value="3" selected>3 ай</option><option value="6">6 ай</option></select></label></div>
      <div class="mk-row">${h.field("have", "Қазір бар, ₸", "12000", "number")}${h.field("add", "Айына қосамын, ₸", "6000", "number")}</div>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-bud>Бюджеттен алу (қажеттілік себеті)</button></p><p class="mk-note" data-m></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("cushion", null));
    const draw = () => {
      const v = h.readForm(root), need = num(v.need, 0), k = clamp(Math.round(num(v.k, 3)), 1, 12), have = Math.max(0, num(v.have, 0)), add = Math.max(0, num(v.add, 0));
      const target = need * k, rest = Math.max(0, target - have), mon = rest === 0 ? 0 : add > 0 ? Math.ceil(rest / add) : Infinity;
      root.querySelector("[data-s]").innerHTML = need > 0 ? `Жастық: <b>${tg(h, target)}</b>` : "Айлық қажетті шығыныңды жаз.";
      root.querySelector("[data-st]").innerHTML = need > 0 ? [`${tg(h, need)} × ${k} ай = <b>${tg(h, target)}</b>`, `Қалғаны: <b>${tg(h, rest)}</b>`,
        rest === 0 ? "Жастық дайын ✓" : isFinite(mon) ? `${tg(h, rest)} / ${tg(h, add)} → <b>${mon} ай</b>` : "Айлық жарнаны жаз: әйтпесе жастық толмайды."].map((x) => `<li>${x}</li>`).join("") : "";
      const res = [
        ["Мақсатты сома есептелді", target > 0, "Айлық қажетті шығынды жаз."],
        ["Жастыққа айлық жарна бар не ол дайын", rest === 0 || add > 0, "Аз болса да тұрақты жарна бөл."],
        ["Жастыққа 24 айдан аз уақыт керек", isFinite(mon) && mon <= 24, "Алдымен бір айлық шығыннан баста, сосын үлкейт."],
        ["Кемінде 3 айлық жастық жоспарланды", k >= 3, "Бір ай - бастау, бағдар - 3-6 ай."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("cushion", Object.assign({}, v, { target: Math.round(target), months: isFinite(mon) ? mon : null, ok: res.slice(0, 3).every((x) => x[1]) }));
    };
    root.querySelector("[data-bud]").addEventListener("click", () => {
      const b = h.get("budget", {}), m = root.querySelector("[data-m]");
      if (b.need > 0) { root.querySelector("[name=need]").value = b.need; m.textContent = `Бюджеттегі қажеттілік себеті: ${tg(h, b.need)}.`; draw(); }
      else m.textContent = "Алдымен 2-сабақтағы бюджетті толтыр.";
    });
    live(root, draw);
  };

  // ================================================================ 5. Күрделі пайыз
  function barsSvg(rows, h, cap) {
    const W = 520, H = 220, L = 70, B = 28, max = Math.max(...rows.map((r) => r.bal), 1), bw = (W - L - 10) / rows.length;
    const y = (v) => H - B - (v / max) * (H - B - 12);
    let g = `<line x1="${L}" y1="${H - B}" x2="${W - 6}" y2="${H - B}" class="fn-ax"/>`;
    for (let t = 0; t <= 4; t++) { const v = max * t / 4; g += `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="fn-tk">${h.esc(h.fmt(v))}</text>`; }
    rows.forEach((r, i) => {
      const x = L + i * bw + bw * 0.15, w = bw * 0.7;
      g += `<rect x="${x.toFixed(1)}" y="${y(r.paid).toFixed(1)}" width="${w.toFixed(1)}" height="${(H - B - y(r.paid)).toFixed(1)}" class="fn-paid"/>`;
      if (r.bal > r.paid) g += `<rect x="${x.toFixed(1)}" y="${y(r.bal).toFixed(1)}" width="${w.toFixed(1)}" height="${(y(r.paid) - y(r.bal)).toFixed(1)}" class="fn-int"/>`;
      if (rows.length <= 16 || i % Math.ceil(rows.length / 12) === 0) g += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" class="fn-tk">${r.y}</text>`;
    });
    return `<svg class="fn-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${h.esc(cap)}">${g}</svg><p class="fn-leg"><span class="fn-k fn-paid"></span>Салғаның <span class="fn-k fn-int"></span>Пайыздан</p>`;
  }
  T.compound = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "P", "Бастапқы сома, ₸", 100000)}${nf(h, "add", "Айлық жарна, ₸", 10000)}</div>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Жылдық мөлшерлеме, %</span><input type="number" name="r" min="0" max="60" step="0.5" value="10"></label>
      <label class="mk-f mk-f-s"><span>Мерзімі, жыл</span><input type="number" name="y" min="1" max="50" value="10"></label>
      <label class="mk-f mk-f-s"><span>Капиталдандыру</span><select name="m"><option value="12" selected>ай сайын</option><option value="4">тоқсан сайын</option><option value="1">жыл сайын</option></select></label></div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><div data-c></div></div></div>`;
    h.fillForm(root, h.get("compound", null));
    live(root, () => {
      const v = h.readForm(root), P = Math.max(0, num(v.P, 0)), add = Math.max(0, num(v.add, 0)), r = clamp(num(v.r, 10), 0, 60) / 100;
      const Y = clamp(Math.round(num(v.y, 10)), 1, 50), m = [1, 4, 12].includes(+v.m) ? +v.m : 12, rows = grow(P, add, r, Y, m), last = rows[rows.length - 1];
      const eff = Math.pow(1 + r / m, m) - 1, dbl = eff > 0 ? Math.log(2) / Math.log(1 + eff) : Infinity, sim = simple(P, add, r, Y);
      root.querySelector("[data-s]").innerHTML = `${Y} жылда: <b>${tg(h, last.bal)}</b>`;
      root.querySelector("[data-st]").innerHTML = [`Салғаның: <b>${tg(h, last.paid)}</b>, пайыздан: <b>${tg(h, last.bal - last.paid)}</b>`,
        `Жай пайызбен болар еді: ${tg(h, sim)}. Күрделі пайыздың артықшылығы: <b>${tg(h, last.bal - sim)}</b>`,
        `Тиімді жылдық мөлшерлеме: (1 + ${pct(r)} / ${m})^${m} - 1 = <b>${pct(eff, 2)}</b>`,
        r > 0 ? `Екі есе өсу: 72 ережесі ≈ <b>${(72 / (r * 100)).toFixed(1).replace(".", ",")} жыл</b>, дәл есеп ln 2 / ln(1 + ${pct(eff, 2)}) = <b>${dbl.toFixed(1).replace(".", ",")} жыл</b>` : "Мөлшерлеме 0%: ақша тек жарнамен өседі."]
        .map((x) => `<li>${x}</li>`).join("");
      root.querySelector("[data-c]").innerHTML = barsSvg(rows.slice(1), h, `Жыл сайынғы сома: ${Y} жылда ${h.fmt(last.bal)} теңге`);
      h.put("compound", Object.assign({}, v, { final: Math.round(last.bal) }));
    });
  };

  // ================================================================ 6. Инфляция
  T.inflation = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${nf(h, "S", "Сома (не себеттің бүгінгі бағасы), ₸", 270000)}
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Депозит, жылына %</span><input type="number" name="n" min="0" max="80" step="0.1" value="12"></label>
      <label class="mk-f mk-f-s"><span>Инфляция, жылына %</span><input type="number" name="i" min="-10" max="80" step="0.1" value="9"></label>
      <label class="mk-f mk-f-s"><span>Жыл саны</span><input type="number" name="t" min="1" max="30" value="5"></label></div>
      <p class="mk-note">Мөлшерлемелер шартты. Ресми инфляцияны статистика органы жариялайды.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Жыл сайынғы баға мен депозит"><table class="mk-tab"><caption class="sr-only">Жыл сайын</caption><thead><tr><th scope="col">Жыл</th><th scope="col">Себеттің бағасы</th><th scope="col">Депозитте</th><th scope="col">Депозиттің бүгінгі күші</th></tr></thead><tbody data-t></tbody></table></div></div></div>`;
    h.fillForm(root, h.get("inflation", null));
    live(root, () => {
      const v = h.readForm(root), S = Math.max(0, num(v.S, 0)), n = num(v.n, 12) / 100, i = num(v.i, 9) / 100, t = clamp(Math.round(num(v.t, 5)), 1, 30), real = fisher(n, i);
      root.querySelector("[data-s]").innerHTML = `Нақты мөлшерлеме: <b>${pct(real, 2)}</b>`;
      root.querySelector("[data-st]").innerHTML = [`Фишер: (1 + ${pct(n)}) / (1 + ${pct(i)}) - 1 = <b>${pct(real, 2)}</b> (шамамен ${pct(n - i)})`,
        `${t} жылдан кейін себет: ${tg(h, S)} × (1 + ${pct(i)})^${t} = <b>${tg(h, S * Math.pow(1 + i, t))}</b>`,
        `Жастықтың астындағы ${tg(h, S)}-нің бүгінгі күші: <b>${tg(h, S / Math.pow(1 + i, t))}</b>`,
        real < 0 ? "Нақты мөлшерлеме теріс: депозиттегі ақша өссе де, сатып алу қабілеті азаяды." : "Нақты мөлшерлеме оң: ақша баға өсуінен озады."].map((x) => `<li>${x}</li>`).join("");
      let tr = "";
      for (let y = 1; y <= t; y++) tr += `<tr><th scope="row">${y}</th><td>${tg(h, S * Math.pow(1 + i, y))}</td><td>${tg(h, S * Math.pow(1 + n, y))}</td><td>${tg(h, S * Math.pow(1 + real, y))}</td></tr>`;
      root.querySelector("[data-t]").innerHTML = tr;
      h.put("inflation", Object.assign({}, v, { real: +real.toFixed(4) }));
    });
  };

  // ================================================================ 7. Несие кестесі
  T.loan = (root, h) => {
    root.innerHTML = `<div class="mk-row">${nf(h, "S", "Несие сомасы, ₸", 600000)}
      <label class="mk-f mk-f-s"><span>Жылдық мөлшерлеме, %</span><input type="number" name="r" min="0" max="100" step="0.1" value="24"></label>
      <label class="mk-f mk-f-s"><span>Мерзімі, ай</span><input type="number" name="n" min="1" max="360" value="12"></label></div>
      <div class="mk-out" aria-live="polite"><div class="mk-tw" tabindex="0" role="region" aria-label="Екі төлем түрін салыстыру"><table class="mk-tab"><caption class="sr-only">Екі төлем түрін салыстыру</caption><thead><tr><th scope="col"></th><th scope="col">Аннуитет</th><th scope="col">Сараланған</th></tr></thead><tbody data-c></tbody></table></div>
      <p class="mk-score" data-s></p>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Кесте</span><select name="type"><option value="ann">Аннуитет</option><option value="diff">Сараланған</option></select></label></div>
      <div class="mk-tw fn-sched" tabindex="0" role="region" aria-label="Төлем кестесі"><table class="mk-tab"><caption class="sr-only">Төлем кестесі</caption><thead><tr><th scope="col">Ай</th><th scope="col">Төлем</th><th scope="col">Пайыз</th><th scope="col">Негізгі қарыз</th><th scope="col">Қалғаны</th></tr></thead><tbody data-t></tbody></table></div></div>`;
    h.fillForm(root, h.get("loan", null));
    live(root, () => {
      const v = h.readForm(root), S = Math.max(0, num(v.S, 0)), r = clamp(num(v.r, 24), 0, 100) / 100, n = clamp(Math.round(num(v.n, 12)), 1, 360);
      if (!(S > 0)) { root.querySelector("[data-c]").innerHTML = ""; root.querySelector("[data-t]").innerHTML = ""; root.querySelector("[data-s]").textContent = "Несие сомасын жаз."; return; }
      const a = schedule(S, r, n, "ann"), d = schedule(S, r, n, "diff"), tot = (x) => x.reduce((s, q) => s + q.pay, 0), ta = tot(a), td = tot(d);
      const row = (t, x, y) => `<tr><th scope="row">${t}</th><td>${x}</td><td>${y}</td></tr>`;
      root.querySelector("[data-c]").innerHTML = row("Бірінші төлем", tg(h, a[0].pay), tg(h, d[0].pay)) + row("Соңғы төлем", tg(h, a[n - 1].pay), tg(h, d[n - 1].pay))
        + row("Жалпы төлем", tg(h, ta), tg(h, td)) + row("Артық төлем (пайыз)", `<b>${tg(h, ta - S)}</b>`, `<b>${tg(h, td - S)}</b>`);
      root.querySelector("[data-s]").innerHTML = r > 0 ? `Сараланған төлемде артық төлем <b>${tg(h, ta - td)}</b> аз, бірақ бірінші төлем <b>${tg(h, d[0].pay - a[0].pay)}</b> көп.` : "Мөлшерлеме 0%: екі түрде де тек негізгі қарыз төленеді.";
      const sch = v.type === "diff" ? d : a;
      root.querySelector("[data-t]").innerHTML = sch.map((q) => `<tr><th scope="row">${q.k}</th><td>${tg(h, q.pay)}</td><td>${tg(h, q.int)}</td><td>${tg(h, q.prin)}</td><td>${tg(h, q.rest)}</td></tr>`).join("");
      h.put("loan", Object.assign({}, v, { ann: Math.round(a[0].pay), overA: Math.round(ta - S), overD: Math.round(td - S) }));
    });
  };

  // ================================================================ 8. Жылдық тиімді мөлшерлеме: екі ұсыныс
  function offer(o) {
    const S = num(o.S, 0), r = num(o.r, NaN) / 100, n = Math.round(num(o.n, 0)), f1 = Math.max(0, num(o.f1, 0)), fm = Math.max(0, num(o.fm, 0));
    if (!(S > 0 && n >= 1 && n <= 360 && r >= 0 && f1 < S)) return null;
    const pay = annuity(S, r, n) + fm, got = S - f1;
    return { S, r, n, f1, fm, pay, got, total: pay * n + f1, cost: pay * n - got, ear: ear(got, Array(n).fill(pay)) };
  }
  T.apr = (root, h) => {
    const side = (k, t) => `<fieldset class="fn-of"><legend>${t}</legend><div class="mk-row">${h.field(k + "S", "Сомасы, ₸", "600000", "number")}
      <label class="mk-f mk-f-s"><span>Мөлшерлеме, жылына %</span><input type="number" name="${k}r" min="0" max="200" step="0.1" placeholder="18"></label>
      <label class="mk-f mk-f-s"><span>Мерзімі, ай</span><input type="number" name="${k}n" min="1" max="360" placeholder="12"></label></div>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Бір реттік комиссия, ₸</span><input type="number" name="${k}f1" min="0" placeholder="0"></label>
      <label class="mk-f mk-f-s"><span>Айлық қызмет ақысы, ₸</span><input type="number" name="${k}fm" min="0" placeholder="0"></label></div></fieldset>`;
    root.innerHTML = `<div class="fn-apr"><div class="fn-ofs">${side("a", "А ұсынысы")}${side("b", "Б ұсынысы")}</div><p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Ағасының мысалы</button></p>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="Екі ұсынысты салыстыру"><table class="mk-tab"><caption class="sr-only">Екі ұсынысты салыстыру</caption><thead><tr><th scope="col"></th><th scope="col">А</th><th scope="col">Б</th></tr></thead><tbody data-t></tbody></table></div><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("apr", null));
    root.querySelector("[data-ex]").addEventListener("click", () => { h.fillForm(root, { aS: 600000, ar: 22, an: 12, af1: 0, afm: 0, bS: 600000, br: 18, bn: 12, bf1: 30000, bfm: 1500 }); draw(); });
    const pick = (v, k) => ({ S: v[k + "S"], r: v[k + "r"], n: v[k + "n"], f1: v[k + "f1"], fm: v[k + "fm"] });
    const draw = () => {
      const v = h.readForm(root), A = offer(pick(v, "a")), B = offer(pick(v, "b")), c = (o, f) => (o ? f(o) : "-");
      const row = (t, f) => `<tr><th scope="row">${t}</th><td>${c(A, f)}</td><td>${c(B, f)}</td></tr>`;
      root.querySelector("[data-t]").innerHTML = row("Номиналды мөлшерлеме", (o) => pct(o.r)) + row("Қолға түседі", (o) => tg(h, o.got)) + row("Айлық төлем", (o) => tg(h, o.pay))
        + row("Жалпы төлем (комиссиямен)", (o) => tg(h, o.total)) + row("Несиенің бағасы", (o) => tg(h, o.cost)) + row("Жылдық тиімді мөлшерлеме", (o) => `<b>${pct(o.ear, 1)}</b>`);
      const both = !!(A && B), best = both ? (A.ear <= B.ear ? "А" : "Б") : "";
      root.querySelector("[data-s]").innerHTML = both ? `Арзаны: <b>${best} ұсынысы</b> (тиімді мөлшерлеме ${pct(Math.min(A.ear, B.ear), 1)})` : "Екі ұсыныстың сомасын, мөлшерлемесін және мерзімін жаз.";
      const res = [
        ["Екі ұсыныс та толтырылды", both, "Сомасы, мөлшерлемесі және мерзімі керек."],
        ["Тиімді мөлшерлеме номиналдыдан жоғары екенін көрдім", both && (A.ear > A.r || B.ear > B.r), "Комиссия не айлық төлемнің жиілігі тиімді мөлшерлемені өсіреді."],
        ["Арзаны тиімді мөлшерлемемен анықталды", both, "Номиналды мөлшерлеме мен жарнамаға емес, тиімді мөлшерлемеге қара."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("apr", Object.assign({}, v, { a: A ? +A.ear.toFixed(4) : null, b: B ? +B.ear.toFixed(4) : null, best, ok: both }));
    };
    live(root, draw);
  };

  // ================================================================ 9. Алаяқтық
  T.scam = (root, h) => {
    const C = h.DATA.cases || [], F = h.DATA.flags || {}, W = h.DATA.words || {};
    const st = h.get("scam", null) || {};
    root.innerHTML = `<form class="fn-cases" data-f novalidate>${C.map(([t], k) => `<fieldset class="mk-q fn-case" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> ${h.esc(t)}</legend>
      <label class="mk-opt"><input type="radio" name="c${k}" value="1"> <span>Алаяқтық</span></label><label class="mk-opt"><input type="radio" name="c${k}" value="0"> <span>Қалыпты</span></label>
      <p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>
      <h3>Өзіңе келген хабарламаны тексер</h3><div class="mk-grid2"><div>${h.field("msg", "Хабарламаның мәтіні (ешқайда жіберілмейді және сақталмайды)", "Сіз 50 000 теңге ұтып алдыңыз! SMS-кодты жіберіңіз", "area")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-ms></p><ul class="mk-res" data-mr></ul></div></div>`;
    const form = root.querySelector("[data-f]");
    (st.ans || []).forEach((a, k) => { if (a != null) { const i = form.querySelector(`input[name=c${k}][value="${a}"]`); if (i) i.checked = true; } });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = 0, empty = 0;
      const ans = C.map(([, bad, flags, why], k) => {
        const fs = form.querySelector(`[data-k="${k}"]`), p = fs.querySelector("input:checked"), good = p && (p.value === "1") === bad;
        fs.classList.toggle("is-ok", !!good); fs.classList.toggle("is-bad", !!p && !good);
        fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.toggle("is-right", !!p && (o.querySelector("input").value === "1") === bad));
        const w = fs.querySelector(".mk-why");
        w.hidden = !p;
        w.textContent = (bad ? `Белгілері: ${flags.map((f) => F[f] || f).join("; ")}. ` : "") + why;
        if (good) ok++;
        if (!p) empty++;
        return p ? +p.value : null;
      });
      root.querySelector("[data-s]").textContent = `${ok} / ${C.length} дұрыс.` + (empty ? ` Жауапсыз: ${empty}.` : ok === C.length ? " Тамаша ✓" : " Түсіндірмені оқып, қайта қара.");
      h.put("scam", { ans, score: ok });
    });
    const msg = () => {
      const t = String(h.readForm(root.querySelector(".mk-grid2")).msg || "").toLowerCase();
      const found = Object.keys(W).filter((k) => W[k].some((w) => t.includes(w)));
      root.querySelector("[data-ms]").innerHTML = t.trim() ? (found.length ? `<b>${found.length}</b> қызыл жалауша табылды: тоқта және тексер.` : "Белгілі жалауша табылмады. Бірақ бұл кепілдік емес: асықпа, жіберушіні ресми арнамен тексер.") : "";
      root.querySelector("[data-mr]").innerHTML = found.map((k) => `<li class="is-no"><b>⚑ ${h.esc(F[k] || k)}</b></li>`).join("");
    };
    root.querySelector("[name=msg]").addEventListener("input", msg);
    msg();
  };

  // ================================================================ 10. Тәуекел: портфель моделі
  T.risk = (root, h) => {
    const AS = h.DATA.assets || [["dep", "Депозит", 0.1, 0], ["bond", "Облигация", 0.11, 0.05], ["stock", "Акция", 0.14, 0.22]];
    root.innerHTML = `<div class="mk-grid2 fn-risk"><div><div class="mk-row">${nf(h, "S", "Сома, ₸", 100000)}
      <label class="mk-f mk-f-s"><span>Мерзімі, жыл</span><input type="number" name="y" min="1" max="40" value="10"></label></div>
      ${AS.slice(0, 2).map(([k, t, mu, sd]) => `<label class="mk-rng"><span>${h.esc(t)} <small>(орта ${pct(mu, 0)}, ауытқу ${pct(sd, 0)})</small></span><input type="range" name="${k}" min="0" max="100" step="5" value="${k === "dep" ? 50 : 30}"><output>0</output></label>`).join("")}
      <p class="mk-note" data-w></p>
      <div class="mk-row"><button type="button" class="btn secondary" data-p="100,0">Тек депозит</button><button type="button" class="btn secondary" data-p="50,30">Аралас</button><button type="button" class="btn secondary" data-p="0,0">Тек акция</button></div>
      <p class="mk-note">Табыс пен ауытқу шартты: бұл нақты нарықтың болжамы емес, тәуекелдің моделі. Жыл сайын үлестер қалпына келтіріледі.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><div data-c></div><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("risk", null));
    const draw = () => {
      const v = h.readForm(root), S = Math.max(1, num(v.S, 100000)), Y = clamp(Math.round(num(v.y, 10)), 1, 40);
      let d = clamp(num(v.dep, 50), 0, 100), b = clamp(num(v.bond, 30), 0, 100);
      if (d + b > 100) { b = 100 - d; root.querySelector("[name=bond]").value = b; }
      const s = 100 - d - b, w = [d / 100, b / 100, s / 100];
      root.querySelectorAll(".mk-rng").forEach((r) => { const i = r.querySelector("input"); r.querySelector("output").textContent = i.value + "%"; i.setAttribute("aria-valuetext", i.value + "%"); });
      root.querySelector("[data-w]").textContent = `Акция: ${s}% (қалғаны)`;
      const R = simulate(w, AS, Y, S, 1000, 2026);
      root.querySelector("[data-s]").innerHTML = `Медиана: <b>${tg(h, R.med)}</b>`;
      const max = R.p90 || 1, bar = (t, x) => `<li><span>${t}</span><b>${tg(h, x)}</b><span class="mk-bar" aria-hidden="true"><i style="width:${clamp(x / max * 100, 0, 100).toFixed(1)}%"></i></span></li>`;
      root.querySelector("[data-c]").innerHTML = `<ol class="mk-bars fn-rk">${bar("Нашар 10% жағдай", R.p10)}${bar("Медиана", R.med)}${bar("Жақсы 10% жағдай", R.p90)}</ol>
        <p class="mk-score">Салғанынан аз қалу ықтималдығы: <b>${pct(R.loss, 1)}</b> (1 000 жағдайдың ішінде: ${h.fmt(R.loss * 1000)})</p>`;
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Нәтиженің шашырауын көрдім (нашар мен жақсы 10%)", R.p90 > R.p10, "Тек депозитте нәтиже біреу ғана: тәуекел жоқ, өсуі баяу."],
        ["Мерзім 5 жылдан ұзақ", Y >= 5, "Қысқа мерзімде тәуекелді құрал құлдыраудан қалпына келмей қалуы мүмкін."],
      ]);
      h.put("risk", { S, y: Y, dep: d, bond: b, med: Math.round(R.med), p10: Math.round(R.p10), p90: Math.round(R.p90), loss: +R.loss.toFixed(3) });
    };
    root.addEventListener("click", (e) => {
      const p = e.target.closest("[data-p]");
      if (!p) return;
      const [d, b] = p.dataset.p.split(",");
      root.querySelector("[name=dep]").value = d; root.querySelector("[name=bond]").value = b; draw();
    });
    live(root, draw);
  };

  // ================================================================ 11. Жалақы парағы
  T.payslip = (root, h) => {
    const D = h.DATA.def || { gross: 120000, pension: 10, medical: 2, tax: 10, deduct: 0 };
    const f = (n, t, step) => `<label class="mk-f mk-f-s"><span>${t}</span><input type="number" name="${n}" min="0" max="100" step="${step || 0.1}" value="${D[n]}"></label>`;
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Есептелген жалақы (гросс), ₸</span><input type="number" name="gross" min="0" value="${D.gross}"></label>
      <div class="mk-row">${f("pension", "Зейнетақы жарнасы, %")}${f("medical", "Медициналық сақтандыру жарнасы, %")}${f("tax", "Табыс салығы, %")}</div>
      <label class="mk-f"><span>Салықтық шегерім, ₸ (заңдағы, болса)</span><input type="number" name="deduct" min="0" value="${D.deduct}"></label>
      <p class="mk-note">Әдепкі мөлшерлемелер - оқу мысалы, нақты жылдың ресми мәні емес. Нақтысын мемлекеттік кірістер органының сайтынан тексер.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ol class="mk-bars" data-o></ol><p class="mk-note" data-n></p></div></div>`;
    h.fillForm(root, h.get("payslip", null));
    live(root, () => {
      const v = h.readForm(root), G = Math.max(0, num(v.gross, 0)), p = clamp(num(v.pension, 0), 0, 100) / 100, m = clamp(num(v.medical, 0), 0, 100) / 100;
      const t = clamp(num(v.tax, 0), 0, 100) / 100, ded = Math.max(0, num(v.deduct, 0));
      const P = G * p, M = G * m, base = Math.max(0, G - P - M - ded), X = base * t, net = G - P - M - X;
      root.querySelector("[data-s]").innerHTML = `Қолға тиеді: <b>${tg(h, net)}</b>`;
      root.querySelector("[data-st]").innerHTML = [`Зейнетақы жарнасы: ${tg(h, G)} × ${pct(p)} = <b>${tg(h, P)}</b>`, `Медициналық сақтандыру: ${tg(h, G)} × ${pct(m)} = <b>${tg(h, M)}</b>`,
        `Салық салынатын табыс: ${tg(h, G)} - ${tg(h, P)} - ${tg(h, M)}${ded ? ` - ${tg(h, ded)}` : ""} = <b>${tg(h, base)}</b>`, `Табыс салығы: ${tg(h, base)} × ${pct(t)} = <b>${tg(h, X)}</b>`,
        `Қолға: ${tg(h, G)} - ${tg(h, P + M + X)} = <b>${tg(h, net)}</b> (жылына ${tg(h, net * 12)})`].map((x) => `<li>${x}</li>`).join("");
      const g = G || 1, bar = (t2, x) => `<li><span>${t2}</span><b>${pct(x / g, 0)}</b><span class="mk-bar" aria-hidden="true"><i style="width:${clamp(x / g * 100, 0, 100).toFixed(1)}%"></i></span></li>`;
      root.querySelector("[data-o]").innerHTML = G ? bar("Қолға", net) + bar("Зейнетақы шотыңа", P) + bar("Медициналық сақтандыру", M) + bar("Салық", X) : "";
      const b = h.get("budget", {});
      root.querySelector("[data-n]").textContent = b.income && G ? (Math.abs(num(b.income, 0) - net) > 1 ? `Бюджетіңдегі кіріс ${h.fmt(num(b.income, 0))} теңге: оны қолға тиетін сомамен (${h.fmt(net)}) салыстыр.` : "Бюджетің қолға тиетін сомамен құрылған ✓") : "";
      h.put("payslip", Object.assign({}, v, { net: Math.round(net) }));
    });
  };

  // ================================================================ 12. Жеке қаржы жоспары
  T.plan = (root, h) => {
    const VAGUE = h.DATA.vague || [];
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-note mk-proj" data-pj></div>
      ${h.field("debt", "Қарыз туралы шешімім", "Тұтынуға несие алмаймын; керек болса, тек тиімді мөлшерлемесін салыстырып аламын")}
      ${h.field("r1", "1-ереже", "Табыс түскен күні 25%-ын жинаққа аударамын")}${h.field("r2", "2-ереже", "10 000 теңгеден қымбат заттың алдында бір тәулік күтемін")}${h.field("r3", "3-ереже", "SMS-кодты ешкімге айтпаймын")}
      <label class="mk-f mk-f-s"><span>Жоспарды айдың нешесінде қараймын</span><input type="number" name="day" min="1" max="28" placeholder="1"></label></div>
      <div class="mk-out" aria-live="polite"><ul class="mk-res" data-r></ul><div class="mk-abs fn-plan" data-o></div>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button><button type="button" class="btn secondary" data-print>Басып шығару</button></div></div></div>`;
    h.fillForm(root, h.get("plan", null));
    const go = h.get("goal", {}), bu = h.get("budget", {}), cu = h.get("cushion", {}), ap = h.get("apr", {}), sc = h.get("scam", {}), ps = h.get("payslip", {});
    const P = [];
    if (go.name && go.monthly) P.push(["Мақсат", `${go.name}: ${h.fmt(num(go.amount, 0))} ₸, ${go.months} айда, айына ${h.fmt(go.monthly)} ₸`]);
    if (num(bu.income, 0) > 0) P.push(["Бюджет", `кіріс ${h.fmt(num(bu.income, 0))} ₸; қажеттілік ${h.fmt(bu.need || 0)}, қалау ${h.fmt(bu.want || 0)}, жинақ ${h.fmt(bu.save || 0)} (${pct((bu.save || 0) / num(bu.income, 1), 0)})`]);
    if (cu.target) P.push(["Қаржы жастығы", `${h.fmt(cu.target)} ₸` + (cu.months != null ? `, ${cu.months} айда` : "")]);
    if (ap.ok) P.push(["Несие", `екі ұсыныстың арзаны - ${ap.best} (тиімді мөлшерлеме ${pct(Math.min(ap.a, ap.b), 1)})`]);
    if (sc.score != null) P.push(["Алаяқтық", `жағдайлардың ${sc.score} / 8 дұрыс танылды`]);
    if (ps.net) P.push(["Жалақы", `қолға тиетіні ${h.fmt(ps.net)} ₸`]);
    root.querySelector("[data-pj]").innerHTML = P.length ? `<b>Алдыңғы сабақтардан:</b><ul>${P.map(([k, x]) => `<li><b>${h.esc(k)}:</b> ${h.esc(x)}</li>`).join("")}</ul>` : "Алдыңғы сабақтардың құралдарын толтырсаң, мақсатың, бюджетің мен жастығың осында жиналады.";
    let text = "";
    live(root, () => {
      const v = h.readForm(root), R = ["r1", "r2", "r3"].map((k) => String(v[k] || "").trim());
      const vague = R.flatMap((r) => words(r).filter((w) => VAGUE.includes(w)));
      const res = [
        ["Үш ереже жазылды (әрқайсысы кемінде 3 сөз)", R.every((r) => words(r).length >= 3), "Ереже - өзіңе берген нақты уәде."],
        ["Кемінде екі ережеде сан бар (%, теңге, күн)", R.filter((r) => /\d/.test(r)).length >= 2, "Саны бар ережені тексеруге болады: «25%-ын жинаққа», «24 сағат күтемін»."],
        ["Бұлыңғыр сөз жоқ", !vague.length, `«${[...new Set(vague)].join("», «")}» орнына нақты сан не әрекет жаз.`],
        ["Алдыңғы сабақтардан кемінде екі бөлік бар", P.length >= 2, "Мақсат пен бюджетті толтыр (1-2 сабақ)."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      const day = Math.round(num(v.day, 0));
      const lines = P.map(([k, x]) => [k, x]).concat(String(v.debt || "").trim() ? [["Қарыз", String(v.debt).trim()]] : [])
        .concat(R.map((r, i) => [`${i + 1}-ереже`, r]).filter((x) => x[1])).concat(day >= 1 && day <= 28 ? [["Тексеру", `ай сайын ${day}-күні, 15 минут`]] : []);
      root.querySelector("[data-o]").innerHTML = `<h3>Жеке қаржы жоспары</h3>` + (lines.length ? `<dl>${lines.map(([k, x]) => `<dt>${h.esc(k)}</dt><dd>${h.esc(x)}</dd>`).join("")}</dl>` : "<p>Жоспар осында құрастырылады.</p>");
      text = "Жеке қаржы жоспары\n" + lines.map(([k, x]) => `${k}: ${x}`).join("\n");
      h.put("plan", Object.assign({}, v, { ok: res.slice(0, 3).every((x) => x[1]) }));
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => text);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
  };

  // ================================================================ «Жеке қаржы жоспары» пакеті
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    goal: (s) => !!(s.goal || {}).ok,
    budget: (s) => !!(s.budget || {}).ok,
    cushion: (s) => !!(s.cushion || {}).ok,
    apr: (s) => !!(s.apr || {}).ok,
    scam: (s) => ((s.scam || {}).score || 0) >= 7,
    plan: (s) => !!(s.plan || {}).ok,
  });
  window.AO17Finance = { annuity, schedule, ear, fisher, grow, simple, simulate };   // тесттер үшін
})();
