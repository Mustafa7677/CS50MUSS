/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 World Simulator академиясының 8 құралы (tools/academy/world.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен миссия пакетін белгілейді.
   Барлық дерек (бағам, сұраныс, операция, шара) ойдан алынған және бетке #mk-data ішінде келеді. Пайдаланушы мәтіні тек h.esc не
   textContent арқылы шығады. Дерек тек осы құрылғыда (localStorage «ao17:world»): fx, ledger, fraud, launch; 2-модуль (world_m2.py, ортақ
   көмекші assets/js/fsim.js): unit, abtest; 3-модуль (world_m3.py): bayes, queue; «Сынап көр» - tries. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {}, S = window.AO17Sim;
  const NB = "\u00a0";
  // бекітілген таңбамен: 3920 -> «3 920», −0.5 -> «−0,5»; «−0,00» шықпайды
  const dec = (x, d) => {
    const v = Number(x), s = Math.abs(v).toFixed(d || 0), [a, b] = s.split(".");
    return (v < 0 && Number(s) !== 0 ? "−" : "") + a.replace(/\B(?=(\d{3})+$)/g, NB) + (b ? "," + b : "");
  };
  const short = (x, d) => { const t = dec(x, d); return t.includes(",") ? t.replace(/,?0+$/, "") : t; };   // артық нөлсіз: «80», «33,3»
  const pct = (p) => short(p * 100, 1) + "%";
  const money = (tiyn) => {   // тиын -> «1 234,56»
    const v = Math.abs(tiyn);
    return (tiyn < 0 ? "−" : "") + dec(Math.floor(v / 100)) + "," + String(v % 100).padStart(2, "0");
  };
  const toCents = (s) => {   // «117 500,00» не «117500.00» -> 11750000; сан болмаса null
    const t = String(s || "").replace(/[\s₸$]/g, "").replace("−", "-").replace(",", ".");
    if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return null;
    const [a, b = ""] = t.replace("-", "").split(".");
    return (t.startsWith("-") ? -1 : 1) * (Number(a) * 100 + Number((b + "00").slice(0, 2)));
  };
  const obj = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : null;
  const txt = (v) => typeof v === "string" || typeof v === "number" ? String(v) : "";   // бүлінген жазба өріске «[object Object]» болып түспейді
  /* Сан өрісін оқу: бос, сан емес не шектен тыс мән үнсіз ауыстырылмайды, себебі say тізіміне түседі.
     o = {lo, hi, def, int, big, u}; big - «10.000» де, «10,000» да он мың. */
  const read = (inp, name, o, say) => {
    const raw = inp.value.trim(), big = /^[-+]?[1-9]\d{0,2}(?:[.,]\d{3})+$/, n0 = say.length;
    let t = raw.replace(/[\s₸$%]/g, "").replace("−", "-");
    t = o.big && big.test(t) ? t.replace(/[.,]/g, "") : t.replace(",", ".");
    let x = /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
    const now = (y) => `Әзірге есепте ${short(y, 2)}${o.u || ""}.`;
    if (!raw || !isFinite(x)) { x = o.def; say.push(`${name}: ${raw ? "санмен жаз" : "бос тұр"}. ${now(x)}`); }
    else if (o.int && !Number.isInteger(x)) { x = Math.min(o.hi, Math.max(o.lo, Math.round(x))); say.push(`${name}: бүтін сан керек. ${now(x)}`); }
    else if (x < o.lo || x > o.hi) { const y = x < o.lo ? o.lo : o.hi; x = y; say.push(`${name}: ${short(o.lo, 2)} - ${short(o.hi, 2)} аралығында болсын. ${now(y)}`); }
    if (say.length > n0) inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
    return x;
  };
  const WARN = '<p class="mk-note" data-w style="color:var(--bad)"></p>';
  const kvs = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");

  // ---- жүгірткі: F = [кілт, атауы, min, max, қадам, бірлік, ондық таңба]; мәні бірлігімен бірге оң жақта тұрады
  const rng = ([k, t, a, b, s, u], v) => `<label><span>${t} <output data-o="${k}"></output></span><input type="range" name="${k}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
  const slide = (root, F, v) => F.forEach(([k, , , , , u, d]) => {
    const i = root.querySelector(`input[name="${k}"]`), t = dec(Number(i.value), d) + (u === "%" ? u : u ? NB + u : "");
    v[k] = Number(i.value); i.setAttribute("aria-valuetext", t); root.querySelector(`[data-o="${k}"]`).textContent = t;
  });
  const start = (B, F, st) => {   // сақталған мән бүлінген болса, бастапқысы алынады
    const v = {}, old = obj(st && st.v) || {};
    F.forEach(([k]) => { v[k] = typeof old[k] === "number" && isFinite(old[k]) ? old[k] : B[k]; });
    return v;
  };
  /* Сызба: ені беттегі орнына тең, сондықтан телефонда да жазуы кішіреймейді. ax = {x, y: [белгілер], fx, fy, l: сол жақ шет} */
  const plot = (box) => {
    let last = null, w = 0;
    const draw = (series, ax, label, ref) => {
      last = [series, ax, label, ref]; w = box.clientWidth;
      const W = Math.max(260, w || 520), H = W < 420 ? 210 : 240, L = ax.l || 42, R = 24, T0 = 12, B = 26;
      const x0 = ax.x[0], x1 = ax.x[ax.x.length - 1], y0 = ax.y[0], y1 = ax.y[ax.y.length - 1];
      const sx = (x) => (L + (x - x0) / (x1 - x0) * (W - L - R)).toFixed(1), sy = (y) => (H - B - (Math.max(y0, Math.min(y1, y)) - y0) / (y1 - y0) * (H - T0 - B)).toFixed(1);
      box.innerHTML = `<svg class="fs-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">` +
        ax.y.map((y) => `<line class="g" x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}"/><text x="${L - 6}" y="${+sy(y) + 4}" text-anchor="end">${ax.fy(y)}</text>`).join("") +
        ax.x.map((x) => `<text x="${sx(x)}" y="${H - 8}" text-anchor="middle">${ax.fx(x)}</text>`).join("") +
        `<line class="ref" x1="${L}" x2="${W - R}" y1="${sy(ref)}" y2="${sy(ref)}"/>` +
        series.map((s) => s.dots ? s.d.map(([x, y]) => `<circle class="${s.cls}" cx="${sx(x)}" cy="${sy(y)}" r="${s.r || 3.5}"/>`).join("")
          : `<path class="${s.cls}" d="${s.d.map(([x, y], i) => (i ? "L" : "M") + sx(x) + " " + sy(y)).join("")}"/>`).join("") + "</svg>";
    };
    if (window.ResizeObserver) new ResizeObserver(() => { if (last && box.clientWidth && box.clientWidth !== w) draw(...last); }).observe(box);
    return draw;
  };
  const legend = (items) => S.legend(items);
  const lab = (F, v, base, title) => `<div class="fs-lab"><div><div data-chart></div><div data-leg></div></div><div class="fs-ctl">
        ${F.map((f) => rng(f, v[f[0]])).join("")}
        <p class="fs-btns"><button type="button" data-base>${base}</button></p></div></div>
      <ul class="fs-kv" data-kv aria-live="polite"></ul><p class="mk-note" data-msg aria-live="polite"></p>
      <h3>${title}</h3><div data-tasks></div>`;

  // ================================================================ 1. Валюта үстелі
  T.fx = (root, h) => {
    const rates = h.DATA.rates || [], tasks = h.DATA.tasks || [], FREQ = [[1, "жылына бір рет"], [2, "жарты жылда бір"], [4, "тоқсан сайын"], [12, "ай сайын"], [365, "күн сайын"]];
    const cur = () => obj(h.get("fx", null)) || {}, st = cur(), ans = obj(st.ans) || {}, L = Object.assign({ sum: "100 000", cur: "USD", n: "1", r: "10", f: "12" }, obj(st.lab));
    const spread = (b, s) => dec((Number(s) - Number(b)) / Number(b) * 100, 2) + "%";
    root.innerHTML = `<table class="mk-tab fx-board"><caption>Global Bank бағам тақтасы, 1 бірлік үшін теңгемен (шартты)</caption>
        <thead><tr><th scope="col">Валюта</th><th scope="col">Банк сатып алады</th><th scope="col">Банк сатады</th><th scope="col">Спред</th></tr></thead>
        <tbody>${rates.map(([c, n, b, s]) => `<tr><th scope="row"><b>${h.esc(c)}</b> <small>${h.esc(n)}</small></th><td>${h.esc(b.replace(".", ","))}</td><td>${h.esc(s.replace(".", ","))}</td><td>${spread(b, s)}</td></tr>`).join("")}</tbody></table>
      <h3>Барып-қайту: теңге → валюта → теңге</h3>
      <div class="mk-row" style="align-items:flex-start">${h.field("lsum", "Бастапқы сома, ₸", "100 000", "number")}
        <label class="mk-f"><span>Валюта</span><select name="lcur">${rates.map(([c]) => `<option>${h.esc(c)}</option>`).join("")}</select></label>${h.field("ln", "Неше рет барып-қайтады", "1", "number")}</div>
      <div aria-live="polite"><p class="mk-big" data-trip></p><p class="mk-note" data-msg></p>${WARN}</div>
      <h3>Депозит: жарнамадағы сан мен шын табыс</h3>
      <div class="mk-row" style="align-items:flex-start">${h.field("lr", "Жылдық мөлшерлеме, %", "10", "number")}
        <label class="mk-f"><span>Пайыз қалай қосылады</span><select name="lf">${FREQ.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label></div>
      <div aria-live="polite"><p class="mk-big" data-dep></p><p class="mk-note" data-dmsg></p>${WARN.replace("data-w", "data-dw")}</div>
      <h3>Миссия: алты өтінім</h3>
      <ol class="fx-tasks">${tasks.map((t, i) => `<li data-i="${i}"><p id="fxq${i}">${h.esc(t.q)}</p>
        <label class="mk-f fx-in"><span>Жауап, ${h.esc(t.u)}</span><input name="a${i}" type="text" inputmode="decimal" autocomplete="off" placeholder="мысалы 1 234,56" aria-describedby="fxq${i}"></label>
        <span class="fx-r" data-r aria-live="polite"></span></li>`).join("")}</ol>
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Тексеру</button> <button type="button" class="btn secondary" data-reset>Тазалау</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>`;
    const $ = (s) => root.querySelector(s), inputs = [...root.querySelectorAll("input[name^=a]")], LF = { sum: "lsum", cur: "lcur", n: "ln", r: "lr", f: "lf" };
    inputs.forEach((inp, i) => { inp.value = ans[i] = txt(ans[i]); });
    Object.keys(LF).forEach((k) => { const e = $(`[name=${LF[k]}]`), was = e.value; e.value = txt(L[k]); if (e.selectedIndex === -1) e.value = was; });
    const tried = h.tries(root, "fx", [
      ["Бір рет барып-қайтқанда 5 000 ₸-ден көп жоғалт. Сома 100 000 ₸-ден аспасын.", (x) => x.n === 1 && x.sum <= 1e7 && x.lost > 5e5, "Спред неғұрлым кең болса, дәл сол сомадан банкте соғұрлым көп ақша қалады."],
      ["Еуромен бірнеше рет барып-қайт: ақшаның кемінде оннан бірі банкте қалатын ең аз айналым санын тап.", (x) => x.cur === "EUR" && x.sum >= 1e5 && x.share >= 0.1 && x.before < 0.1, "1,6% аз көрінеді, бірақ әр айналымда қайта алынады: ұсақ пайыз қайталанғанда ірі шығынға айналады."],
      ["Жарнамасына 12%-дан артық жазбай, тиімді мөлшерлемесі 12,6%-дан асатын депозит құр.", (x) => x.r <= 12 && x.eff > 12.6, "Шын табыс мөлшерлеменің өзіне ғана емес, пайыз қаншалықты жиі қосылатынына да байланысты."],
    ]);
    const play = () => {
      const say = [], say2 = [], c = $("[name=lcur]").value, r = rates.find((x) => x[0] === c) || rates[0];
      const sum = Math.round(read($("[name=lsum]"), "Бастапқы сома", { lo: 100, hi: 1e9, def: 1e5, big: true, u: " ₸" }, say) * 100), n = read($("[name=ln]"), "Барып-қайту саны", { lo: 1, hi: 60, def: 1, int: true }, say);
      const buy = toCents(r[2]), sell = toCents(r[3]);
      let m = sum, before = 0;
      for (let i = 0; i < n; i++) {   // сатып алынатын валюта төмен дөңгелектенеді, теңгедегі қалдық клиентте қалады
        before = 1 - m / sum;
        const got = Math.floor(m * 100 / sell);
        m = m - Math.round(got * sell / 100) + Math.round(got * buy / 100);
      }
      const lost = sum - m, share = lost / sum, once = (sell - buy) / sell;
      $("[data-trip]").innerHTML = `Қайтқаны: <b>${money(m)}${NB}₸</b><br>Банкте қалғаны: <b>${money(lost)}${NB}₸</b> (${dec(share * 100, 2)}%)`;
      $("[data-msg]").textContent = n === 1 ? `Бағам өзгерген жоқ, бірақ ақша кеміді. Клиент қымбат алып, арзан сатты: айырмасы - спред. Бұл валютада бір айналым шамамен ${dec(once * 100, 2)}% алады.`
        : `Әр айналым қалған ақшаның шамамен ${dec(once * 100, 2)}%-ын алады.${share >= 0.5 ? " Ақшаның жартысынан көбі енді банкте." : " Бағам бір орнында тұрса да, шығын жинала береді."}`;
      $("[data-w]").textContent = say.join(" ");
      const rate = read($("[name=lr]"), "Жылдық мөлшерлеме", { lo: 0.1, hi: 60, def: 10, u: "%" }, say2), f = +$("[name=lf]").value, eff = (Math.pow(1 + rate / 100 / f, f) - 1) * 100;
      $("[data-dep]").innerHTML = `Жарнамада: <b>${short(rate, 2)}%</b>, тиімді мөлшерлеме: <b>${dec(eff, 2)}%</b>`;
      $("[data-dmsg]").textContent = f === 1 ? "Пайыз жылына бір-ақ рет қосылса, жарнамадағы сан мен шын табыс бірдей."
        : `Қосылған пайызға да пайыз есептеледі: жарнамадағы саннан артығы - ${dec(eff - rate, 2)} пайыздық тармақ. Екі депозитті осы тиімді санмен салыстыр.`;
      $("[data-dw]").textContent = say2.join(" ");
      const l = {}; Object.keys(LF).forEach((k) => { l[k] = $(`[name=${LF[k]}]`).value.slice(0, 40); });
      h.put("fx", Object.assign(cur(), { lab: l }));
      if (!say.length && !say2.length) tried({ cur: c, sum, n, lost, share, before, r: rate, eff });
    };
    const check = (save) => {
      let ok = 0, n = 0;
      tasks.forEach((t, i) => {
        const v = inputs[i].value.trim(), li = $(`li[data-i="${i}"]`), r = li.querySelector("[data-r]");
        ans[i] = v;
        li.classList.remove("is-ok", "is-no");
        if (!v) { r.textContent = ""; return; }
        n++;
        const c = toCents(v), a = toCents(t.a);
        if (c === null) { li.classList.add("is-no"); r.textContent = "Сан жаз: тек цифр, бос орын және бір үтір не нүкте. Үтірден кейін ең көбі екі таңба."; return; }
        const good = c === a;
        if (good) ok++;
        li.classList.add(good ? "is-ok" : "is-no");
        r.textContent = good ? "✓ Дұрыс" : "✗ Әлі емес: " + (Math.abs(c - a) <= 100 && a > 1000 ? "өте жақын, дөңгелектеуді тексер." : t.q.includes("%") ? "пайыз әр ай сайын жаңа сомаға қосылатынын тексер." : "клиент сата ма, сатып ала ма? Бағамды соған қарап таңда.");
      });
      $("[data-n]").innerHTML = `Дұрыс: <b>${ok} / ${tasks.length}</b>` + (ok === tasks.length ? ". Валюта үстелі дайын ✓" : n ? ". Миссия пакеті үшін бәрі дұрыс болуы керек." : "");
      if (save) { const s = cur(); h.put("fx", Object.assign(s, { ans, score: ok, ok: !!s.ok || ok === tasks.length })); }
    };
    Object.values(LF).forEach((k) => $(`[name=${k}]`).addEventListener("input", play));
    inputs.forEach((x, i) => {
      x.addEventListener("input", () => {   // терілген жауап бірден сақталады; бағасы «Тексеру» басылғанда шығады
        const li = x.closest("li"); li.classList.remove("is-ok", "is-no"); li.querySelector("[data-r]").textContent = "";
        ans[i] = x.value.slice(0, 60); h.put("fx", Object.assign(cur(), { ans, score: null }));
      });
      x.addEventListener("keydown", (e) => { if (e.key === "Enter") check(true); });
    });
    $("[data-check]").addEventListener("click", () => check(true));
    $("[data-reset]").addEventListener("click", () => { inputs.forEach((x) => { x.value = ""; }); check(true); });
    play();
    if (typeof st.score === "number") check(false); else $("[data-n]").innerHTML = `Дұрыс: <b>0 / ${tasks.length}</b>`;
  };

  // ================================================================ 2. Кітап: сегіз сұраныс
  T.ledger = (root, h) => {
    const D = h.DATA, reqs = D.reqs || [], opts = D.opts || [], ans = D.ans || [], accs = D.accounts || [];
    const names = Object.fromEntries(accs);
    const [fn, fd, fmin] = D.fee || [5, 1000, 10000];
    const fee = (a) => Math.max(fmin, Math.floor((a * fn + Math.floor(fd / 2)) / fd));
    const why = { ok: "ереже бойынша орындалады", funds: "қалдық сома мен комиссияға жетпейді", dup: "бұл кілт бұрын өңделген",
                  hold: `сома ${dec((D.limit || 1e8) / 100)}${NB}₸-ден асады`, bad: "сома оң бүтін сан емес" };
    const cur = () => obj(h.get("ledger", null)) || {}, st = cur(), pick0 = Array.isArray(st.pick) ? st.pick : [];
    const desc = (r) => r.kind === "deposit" ? `Қолма-қол салым: ${h.esc(names[r.dst])} шотына ${money(r.amt)}${NB}₸`
      : `Аударым: ${h.esc(names[r.src])} → ${h.esc(names[r.dst])}, ${money(r.amt)}${NB}₸`;
    root.innerHTML = `<ol class="lg-reqs">${reqs.map((r, i) => `<li data-i="${i}"><p id="lgq${i}"><code>${h.esc(r.key)}</code> ${desc(r)}</p>
        <label class="mk-f"><span>${i + 1}-сұраныстың шешімі</span><select name="d${i}" aria-describedby="lgq${i}"><option value="">Таңда...</option>${opts.map(([v, t]) => `<option value="${v}">${h.esc(t)}</option>`).join("")}</select></label>
        <span class="fx-r" data-r aria-live="polite"></span></li>`).join("")}</ol>
      <p class="mk-cta"><button type="button" class="btn gold" data-run>Кітапқа жазу</button> <button type="button" class="btn secondary" data-reset>Тазалау</button></p>
      <div data-out aria-live="polite"></div>`;
    const sels = [...root.querySelectorAll("select")];
    sels.forEach((s, i) => { s.value = pick0[i] || ""; if (s.selectedIndex < 0) s.value = ""; });
    const tried = h.tries(root, "ledger", [
      ["Соңында Айгерімнің шотында 1 ₸-ден 100 ₸-ге дейін ғана қалсын, ешбір қалдық теріске түспесін.", (x) => x.bal.aig >= 100 && x.bal.aig <= 10000 && x.low >= 0, "Осындай шекарада комиссияны ұмытқан тексеріс бірден көрінеді: бірнеше жүз теңге қалдықты минусқа түсіреді."],
      ["Кассада 0 ₸ тұрсын, ал банктің комиссия кірісі бәрібір пайда болсын.", (x) => x.cash === 0 && x.fee > 0, "Ақша ауадан шыққан жоқ: комиссия мен аударым клиенттің минусына жазылды, ал бәрінің қосындысы әлі 0."],
      ["Ережеге қайшы сұранысты орында, бірақ үш инварианттың үшеуі де ✓ болып қалсын.", (x) => x.rogue && x.sound, "Инвариант есептің тепе-теңдігін күзетеді. Кілт пен лимитті ол көрмейді, сондықтан оларға бөлек ереже керек."],
    ]);
    const run = (save) => {
      const pick = sels.map((s) => s.value);
      const bal = Object.fromEntries(accs.map(([a]) => [a, 0]));
      let cash = 0, feeInc = 0, right = 0, low = 0, lowAt = "";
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
        accs.forEach(([a, n]) => { if (bal[a] < low) { low = bal[a]; lowAt = `${n}, ${r.key} операциясынан кейін: ${money(low)}${NB}₸`; } });   // соңында емес, әр операциядан кейін
      });
      const total = Object.values(bal).reduce((a, b) => a + b, 0), keys = journal.map(([k]) => k), dup = keys.find((k, i) => keys.indexOf(k) !== i);
      const inv = [
        ["Әр жазбаның сомасы оң, дебеті кредитіне тең", journal.every(([, , , a]) => a > 0)],
        ["Клиенттер қалдығы + комиссия кірісі = касса", total + feeInc === cash],
        ["Ешбір операциядан кейін клиент қалдығы теріс емес" + (lowAt ? ` (${lowAt})` : ""), low >= 0],
      ];
      const sound = inv.every(([, v]) => v), done = pick.filter(Boolean).length, ok = right === reqs.length && sound;
      const note = ok ? "Сегіз сұраныс та ереже бойынша шешілді, ақшаның қайдан келіп, қайда кеткені журналда көрініп тұр."
        : !journal.length ? "Журнал бос: оған тек «Орындау» деп шешілген сұраныстар жазылады. Бірінші сұраныстан баста."
        : !sound ? "Кітап бұзылды. ✗ тұрған шартты оқы да, оны қай жазба бұзғанын журналдан тап."
        : dup || right < done ? "Есеп тепе-тең, бірақ кемінде бір шешім ережеге сай емес: ✗ белгісі бар сұранысты қайта қара." : "Әзірге бәрі орнында. Қалған сұраныстарға да шешім таңда.";
      root.querySelector("[data-out]").innerHTML = `<div class="mk-tw" tabindex="0" role="region" aria-label="Журнал"><table class="mk-tab lg-j"><caption>Журнал: орындалған операциялар</caption>
          <thead><tr><th scope="col">Кілт</th><th scope="col">Дебет</th><th scope="col">Кредит</th><th scope="col">Сома, ₸</th><th scope="col">Комиссия, ₸</th></tr></thead>
          <tbody>${journal.map(([k, d, c, a, f]) => `<tr><td><code>${h.esc(k)}</code></td><td>${h.esc(d)}</td><td>${h.esc(c)}</td><td>${money(a)}</td><td>${f ? money(f) : "-"}</td></tr>`).join("") || '<tr><td colspan="5">Әзірге ештеңе орындалған жоқ.</td></tr>'}</tbody></table></div>
        <p class="mk-note">Қалдықтар: ${accs.map(([a, n]) => `${h.esc(n)} <b>${money(bal[a])}${NB}₸</b>`).join(", ")} · комиссия кірісі <b>${money(feeInc)}${NB}₸</b> · касса <b>${money(cash)}${NB}₸</b></p>
        <ul class="lg-inv">${journal.length ? inv.map(([t, v]) => `<li class="${v ? "is-ok" : "is-no"}">${v ? "✓" : "✗"} ${h.esc(t)}</li>`).join("") : ""}${dup ? `<li class="is-no">✗ Инварианттан бөлек тексеріс: <code>${h.esc(dup)}</code> кілті журналға екі рет жазылған</li>` : ""}</ul>
        <p class="mk-big">Дұрыс шешім: <b>${right} / ${reqs.length}</b>${ok ? ". Кітап дайын ✓" : ""}</p><p class="mk-note" data-msg>${note}</p>`;
      if (save) h.put("ledger", { pick, right, ok: !!cur().ok || ok });
      if (journal.length) tried({ bal, low, cash, fee: feeInc, sound, rogue: pick.some((p, i) => p === "ok" && ans[i] !== "ok") });
    };
    sels.forEach((s) => s.addEventListener("change", () => {   // таңдау бірден сақталады, бағасы «Кітапқа жазу» басылғанда шығады
      const li = s.closest("li"); li.classList.remove("is-ok", "is-no"); li.querySelector("[data-r]").textContent = "";
      h.put("ledger", Object.assign(cur(), { pick: sels.map((x) => x.value), right: null }));
    }));
    root.querySelector("[data-run]").addEventListener("click", () => run(true));
    root.querySelector("[data-reset]").addEventListener("click", () => { sels.forEach((s) => { s.value = ""; }); run(true); });
    if (pick0.some(Boolean) && st.right === null) { const keep = sels.map((s) => s.value); sels.forEach((s) => { s.value = ""; }); run(false); sels.forEach((s, i) => { s.value = keep[i]; });
      root.querySelector("[data-msg]").textContent = "Таңдауың сақтаулы. Нәтижесін көру үшін «Кітапқа жазу» батырмасын бас."; } else run(false);
  };

  // ================================================================ 3. Фрод зертханасы
  T.fraud = (root, h) => {
    const D = h.DATA, tx = D.tx || [], [n0, n1] = D.night || [0, 5], [gRec, gPrec] = D.goal || [0.8, 0.7];
    const st = obj(h.get("fraud", null)) || {}, c = Object.assign({ a: true, amt: 500000, g: false, n: false, v: false, vel: D.vel[2] }, obj(st.cfg));   // алғашқы күй - сабақтағы мысал
    const opt = (arr, cur, f) => arr.map((x) => `<option value="${x}"${x === cur ? " selected" : ""}>${f(x)}</option>`).join("");
    root.innerHTML = `<fieldset class="fr-rules"><legend>Ережелер: біреуі іске қосылса, операция тексеруге жіберіледі</legend>
        <label><input type="checkbox" name="a"${c.a ? " checked" : ""}> Сома &gt; <select name="amt" aria-label="Сома шегі">${opt(D.amounts, c.amt, (x) => dec(x) + NB + "₸")}</select></label>
        <label><input type="checkbox" name="g"${c.g ? " checked" : ""}> Жаңа құрылғы <b>және</b> Қазақстаннан тыс</label>
        <label><input type="checkbox" name="n"${c.n ? " checked" : ""}> Түнгі уақыт: ${String(n0).padStart(2, "0")}:00-${String(n1).padStart(2, "0")}:59</label>
        <label><input type="checkbox" name="v"${c.v ? " checked" : ""}> Соңғы сағатта ≥ <select name="vel" aria-label="Операция санының шегі">${opt(D.vel, c.vel, String)}</select> операция</label></fieldset>
      <div data-out aria-live="polite"></div>
      <p class="mk-note"><b>${tx.length} операция</b> (ойдан алынған). «Шынында» бағаны - қауіпсіздік бөлімінің тексерісі.</p>
      <div class="mk-tw fr-wrap" tabindex="0" role="region" aria-label="Операциялар кестесі"><table class="mk-tab fr-tx">
        <thead><tr><th scope="col">ID</th><th scope="col">Жүйе</th><th scope="col">Шынында</th><th scope="col">Сома, ₸</th><th scope="col">Ел</th><th scope="col">Сағат</th><th scope="col">Құрылғы</th><th scope="col">1 сағатта</th></tr></thead>
        <tbody>${tx.map((t) => `<tr data-id="${h.esc(t[0])}"><td>${h.esc(t[0])}</td><td data-s style="white-space:nowrap"></td><td>${t[6] ? "алаяқтық" : "адал"}</td><td>${dec(t[1])}</td><td>${h.esc(t[2])}</td><td>${String(t[3]).padStart(2, "0")}:00</td><td>${t[4] ? "жаңа" : "таныс"}</td><td style="color:inherit;font-weight:inherit">${t[5]}</td></tr>`).join("")}</tbody></table></div>`;
    const f = root.querySelector("fieldset"), el = (n) => f.querySelector(`[name=${n}]`);
    const tried = h.tries(root, "fraud", [
      ["10 алаяқтықтың кемінде 9-ын ұста, бірақ тексеруге бірде-бір адал клиент түспесін.", (x) => x.tp >= 9 && x.fp === 0, "Екі тар ереже әртүрлі алаяқтықты ұстап, бірін-бірі толықтырды: тар ереже адал клиентке сирек тиеді."],
      ["Енді 10 алаяқтықтың бәрін ұста, бекер түскен адал клиент біреуден аспасын.", (x) => x.fn === 0 && x.tp > 0 && x.fp <= 1, "Соңғы алаяқтықты ұстау үшін ереже кеңейіп, оған адал клиент те ілінді: толықтықтың бағасы - осы."],
      ["Тек сома ережесін қалдыр. Шекті төмендеткенде толықтық та, дәлдік те қатар өсетін сәтті тап.", (x) => x.both, "Шек төмендегенде дәлдік әдетте түседі, бірақ әрдайым емес: бәрі сол аралықта кім тұрғанына байланысты."],
    ]);
    let last = null;
    const draw = () => {
      ["a", "g", "n", "v"].forEach((k) => { c[k] = el(k).checked; });
      c.amt = +el("amt").value; c.vel = +el("vel").value;
      let tp = 0, fp = 0, fnn = 0, tn = 0;
      tx.forEach(([id, amt, cc, hour, nw, cnt, y]) => {
        const hit = (c.a && amt > c.amt) || (c.g && nw && cc !== "KZ") || (c.n && hour >= n0 && hour <= n1) || (c.v && cnt >= c.vel);
        if (hit && y) tp++; else if (hit) fp++; else if (y) fnn++; else tn++;
        const row = root.querySelector(`tr[data-id="${id}"]`);
        const cell = row.querySelector("[data-s]");
        cell.textContent = hit ? (y ? "ұсталды (TP)" : "бекер (FP)") : (y ? "өтіп кетті (FN)" : "өтті (TN)");
        cell.style.color = hit && y ? "var(--ok)" : hit || y ? "var(--bad)" : ""; cell.style.fontWeight = hit || y ? "700" : "";
        row.className = hit ? (y ? "is-ok" : "is-no") : (y ? "is-no" : "");
      });
      const on = tp + fp > 0, prec = on ? tp / (tp + fp) : 0, rec = tp + fnn ? tp / (tp + fnn) : 0, ok = rec >= gRec && prec >= gPrec, rules = ["a", "g", "n", "v"].filter((k) => c[k]).length;
      const note = !rules ? "Бірде-бір ереже қосылмаған: жүйе бәрін өткізіп тұр, алаяқтықтың бәрі өтіп кетті. Бір ережені қос."
        : !on ? "Қосылған ереже бірде-бір операцияны ұстаған жоқ, сондықтан дәлдікті есептейтін ештеңе жоқ. Шегін өзгертіп көр."
        : `Өтіп кеткен алаяқтық: ${fnn}, бекер тексерілетін адал клиент: ${fp}. ` + (ok ? "Мақсатқа жеттің ✓ Енді бизнеске түсіндір: осы екі санның қайсысы банкке қымбатқа түседі?"
          : rec < gRec && prec < gPrec ? "Екі мақсатқа да жетпедің: алаяқтық өтіп жатыр, ал ұсталғанның ішінде адал клиенттің үлесі үлкен. Басқа белгіні сынап көр."
          : rec < gRec ? `Ұсталғанның көбі дұрыс, бірақ алаяқтықтың ${rec < 0.5 ? "көбі" : "бір бөлігі"} әлі өтіп жатыр. Басқа белгіге қарайтын ереже қос.` : "Алаяқтық ұсталып жатыр, бірақ адал клиенттер тым көп ілінеді. Бір ережені тарылт не өшір.");
      root.querySelector("[data-out]").innerHTML = `<table class="mk-tab fr-cm"><caption>Шатасу матрицасы</caption>
          <thead><tr><td></td><th scope="col">Шынында алаяқтық</th><th scope="col">Шынында адал</th></tr></thead>
          <tbody><tr><th scope="row">Жүйе ұстады</th><td>TP = <b>${tp}</b></td><td>FP = <b>${fp}</b></td></tr><tr><th scope="row">Жүйе өткізді</th><td>FN = <b>${fnn}</b></td><td>TN = <b>${tn}</b></td></tr></tbody></table>
        <div class="mk-grid2"><p class="mk-big ${rec >= gRec ? "is-ok" : "is-no"}">Толықтық (recall): <b>${pct(rec)}</b><br><small>мақсат ≥ ${pct(gRec)}</small></p><p class="mk-big ${prec >= gPrec ? "is-ok" : "is-no"}">Дәлдік (precision): <b>${on ? pct(prec) : "-"}</b><br><small>мақсат ≥ ${pct(gPrec)}</small></p></div>
        <p class="mk-note" data-msg>${note}</p>`;
      // ешкімді ұстамаған шектен кейінгі алғашқы дәлдік «өсті» деп саналмайды: оның алдында дәлдік болмаған
      const only = c.a && rules === 1, both = only && !!last && c.amt < last.amt && prec > last.prec + 1e-9 && rec > last.rec + 1e-9;
      last = only && on ? { amt: c.amt, prec, rec } : null;
      h.put("fraud", { cfg: c, tp, fp, fn: fnn, prec, rec, ok: !!(obj(h.get("fraud", null)) || {}).ok || ok });
      tried({ tp, fp, fn: fnn, both });
    };
    f.addEventListener("change", (e) => {
      if (e.target.name === "amt") el("a").checked = true;   // шегін өзгертсе, ереженің өзі де қосылады: әйтпесе ештеңе өзгермейтіндей көрінеді
      if (e.target.name === "vel") el("v").checked = true;
      draw();
    });
    draw();
  };

  // ================================================================ 4. Іске қосу кеңесі
  T.launch = (root, h) => {
    const D = h.DATA, ctrl = D.ctrl || [], en = D.en || [], min = D.min || 6;
    const cur = () => obj(h.get("launch", null)) || {}, st = cur(), sel0 = Array.isArray(st.sel) ? st.sel : [], note0 = obj(st.note) || {};
    const PH = { what: "We are launching a school library app...", who: "Students and teachers in...", risk: "The main risk is... To control it, we...", next: "The next review is on Monday, 15 March, at..." };
    root.innerHTML = `<p class="mk-note">Бақылау шаралары (оқуға арналған шартты модель). Шараны белгіле: құны мен қалған тәуекел бірден есептеледі.</p>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Бақылау шаралары"><table class="mk-tab ln-tab">
        <thead><tr><th scope="col">Шара</th><th scope="col">Құны, млн${NB}₸</th><th scope="col">Тәуекел, ұпай</th><th scope="col">1${NB}млн ₸-ге, ұпай</th></tr></thead>
        <tbody>${ctrl.map((c) => `<tr><td style="width:auto;text-align:left"><label><input type="checkbox" style="scroll-margin-bottom:170px" name="${h.esc(c[0])}"${sel0.includes(c[0]) ? " checked" : ""}> ${h.esc(c[1])}</label>${c[5] ? ' <b class="ln-m">міндетті</b>' : ""}<br><small>${h.esc(c[2])}</small></td><td>${c[3]}</td><td>${c[4] ? "−" + c[4] : "0"}</td><td>${c[3] ? short(c[4] / c[3], 2) : "-"}</td></tr>`).join("")}</tbody></table></div>
      <div class="mk-grid2" data-sum aria-live="polite" style="position:sticky;bottom:0;z-index:2;margin:10px 0 0;padding:8px 12px;gap:0 20px;border:1px solid var(--border);border-radius:12px;background:var(--surface)"></div>
      <p class="mk-note" data-msg aria-live="polite"></p>
      <h3 class="ln-h">Launch note: серіктестерге ағылшынша хабарлама</h3>
      <div class="ln-en" lang="en">${en.map(([k, q]) => `<label class="mk-f"><span>${h.esc(q)}</span><textarea name="${h.esc(k)}" rows="3" spellcheck="true" maxlength="2000" placeholder="${h.esc(PH[k] || "")}"></textarea><small data-w="${h.esc(k)}" lang="kk"></small></label>`).join("")}</div>
      <pre class="mk-pre" data-note lang="en" style="white-space:pre-wrap;overflow-wrap:anywhere" hidden></pre>
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Хабарламаны тексеру</button> <button type="button" class="btn secondary" data-copy hidden>Көшіру</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>`;
    const $ = (s) => root.querySelector(s), area = (k) => $(`textarea[name="${k}"]`), pre = $("[data-note]"), cp = $("[data-copy]");
    en.forEach(([k]) => { area(k).value = txt(note0[k]); });
    const tried = h.tries(root, "launch", [
      ["Бюджеттен кемінде 38 млн ₸ жұмса, міндетті екі шара да енсін, ал тәуекел бәрібір 50 ұпайдан төмен түспесін.", (x) => x.cost >= 38 && x.cost <= D.budget && !x.miss && x.risk >= 50, "Көп жұмсау - қауіпсіз болу емес: тәуекелді сома емес, әр миллионның неше ұпай алып тастағаны шешеді."],
      ["Басқарманың барлық шартын орында да, қолда кемінде 10 млн ₸ қалдыр.", (x) => x.ok && D.budget - x.cost >= 10, "Міндетті екеуінен кейін 1 млн ₸-ге ең көп ұпай беретін шаралардан бастасаң, бюджеттің төрттен бірі үнемделеді."],
      ["Бюджеті де, тәуекелі де мақсатқа сай, бірақ реттеуші бәрібір тоқтататын жоспар құр.", (x) => x.cost <= D.budget && x.risk <= D.target && x.miss > 0, "Заң талабы ұпаймен алмастырылмайды: лицензия жоқ жерде жақсы есептің пайдасы жоқ."],
    ]);
    const plan = () => {
      const sel = ctrl.filter((c) => $(`input[name="${c[0]}"]`).checked);
      const cost = sel.reduce((a, c) => a + c[3], 0), risk = D.base - sel.reduce((a, c) => a + c[4], 0);
      const miss = ctrl.filter((c) => c[5] && !sel.includes(c)), inB = cost <= D.budget, inR = risk <= D.target, ok = inB && inR && !miss.length;
      const say = [];
      if (miss.length) say.push((inB && inR ? "Сандар мақсатқа сай, бірақ бұл жоспармен іске қосуға болмайды. " : "") + "Реттеушінің міндетті шарасы енгізілмеген: " + miss.map((c) => h.esc(c[1])).join("; ") + ".");
      if (!inB) say.push(`Бюджеттен артық: ${cost - D.budget}${NB}млн${NB}₸. Міндетті емес шаралардың ішінен 1 млн ₸-ге ең аз ұпай беретінін алып таста.`);
      else if (!miss.length && !inR) say.push(`Мақсатқа дейін тағы ${risk - D.target} ұпай қалды, ал қолда ${D.budget - cost}${NB}млн${NB}₸ бар.`);
      if (ok) say.push(`Жоспар басқарманың шартына сай ✓ Қолда қалғаны: ${D.budget - cost}${NB}млн${NB}₸.`);
      $("[data-sum]").innerHTML = `<p class="mk-big ${inB ? "is-ok" : "is-no"}" style="margin:0">Құны: <b>${cost} / ${D.budget}${NB}млн${NB}₸</b></p>
        <p class="mk-big ${inR ? "is-ok" : "is-no"}" style="margin:0">Қалған тәуекел: <b>${risk}</b> <small style="white-space:nowrap">ұпай, мақсат ≤ ${D.target}</small></p>`;
      $("[data-msg]").innerHTML = say.join(" ");
      tried({ cost, risk, miss: miss.length, ok });
      return { sel: sel.map((c) => c[0]), ok };
    };
    // Құны мен тәуекелі тізім бойымен бірге жүреді: телефонда соңғы шараны белгілегенде де көрініп тұрады (төменгі мәзірдің үстінде)
    const place = () => { const nav = matchMedia("(max-width: 1023px)").matches && document.querySelector(".bnav"); $("[data-sum]").style.bottom = (nav ? nav.offsetHeight : 0) + 8 + "px"; };
    place(); setTimeout(place, 600); addEventListener("resize", place);
    const cyr = /\p{Script=Cyrillic}/u, uniq = (t) => new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu)).size;
    const noteCheck = (show) => {
      const vals = {}, bad = [];
      en.forEach(([k, q]) => {
        const v = area(k).value.trim(), n = h.words(v);
        vals[k] = v;
        const why = !v ? "бос" : cyr.test(v) ? "кириллица бар: тек ағылшынша жаз" : n < min ? `сөз саны: ${n}, кемінде ${min} керек` : uniq(v) < 4 ? "бір сөз қайталана береді: толық сөйлем жаз" : "";
        const tip = /\b(soon|later|maybe|asap)\b/i.test(v) ? " Кеңес: «soon», «maybe» сияқты сөздің орнына нақты күн не сан жаз." : k === "next" && !/\d/.test(v) ? " Кеңес: күні мен сағатын санмен жаз." : n > 60 ? " Кеңес: ұзақ шықты, екі-үш сөйлемге сыйдыр." : "";
        if (show) $(`[data-w="${k}"]`).textContent = why ? "✗ " + why : `✓ Сөз саны: ${n}.${tip}`;
        if (why) bad.push(q);
      });
      return { vals, ok: !bad.length };
    };
    const noteText = (vals) => ["Subject: Global Bank launch", "", ...en.map(([k, q]) => `${q}\n${vals[k]}\n`), "Global Bank launch team"].join("\n");
    const save = (p, n) => h.put("launch", { sel: p.sel, note: n.vals, planOk: p.ok, noteOk: n.ok, ok: !!cur().ok || (p.ok && n.ok) });
    const review = () => {
      const p = plan(), n = noteCheck(true);
      pre.hidden = cp.hidden = !n.ok;
      pre.textContent = n.ok ? noteText(n.vals) : "";
      $("[data-n]").textContent = p.ok && n.ok ? "Миссия 001 аяқталды: Global Bank нарыққа шығуға дайын ✓" : !n.ok ? "Хабарламаның ✗ белгіленген бөлігін түзет." + (p.ok ? "" : " Жоспар да әлі шартқа сай емес.") : "Хабарлама дайын. Енді жоспарды басқарманың шартына сай ет.";
      return [p, n];
    };
    $("tbody").addEventListener("change", () => { $("[data-n]").textContent = ""; save(plan(), noteCheck(false)); });
    $(".ln-en").addEventListener("input", (e) => {   // мәтін терілген бойда сақталады; ескі тексеріс пен ескі дайын мәтін алынып тасталады
      $(`[data-w="${e.target.name}"]`).textContent = ""; $("[data-n]").textContent = ""; pre.hidden = cp.hidden = true;
      const n = noteCheck(false), s = cur();
      h.put("launch", Object.assign(s, { sel: s.sel || [], note: n.vals, noteOk: false }));
    });
    $("[data-check]").addEventListener("click", () => save(...review()));
    h.copyBtn(cp, () => pre.textContent);
    if (st.noteOk) review(); else plan();
  };

  // ================================================================ 2-модуль (world_m2.py): юнит-экономика және A/B тест
  T.unit = (root, h) => {
    const B = h.DATA.base || {}, F = [["arpu", "ARPU, айына", 1000, 15000, 100, "₸", 0], ["margin", "Маржа", 30, 95, 1, "%", 0],
      ["churn", "Кету, айына", 1, 15, 0.5, "%", 1], ["cac", "CAC", 2000, 80000, 200, "₸", 0]];
    const v = start(B, F, obj(h.get("unit", null)));
    root.innerHTML = lab(F, v, "Qadam деректері", "Миссия: инвесторға алты жауап");
    const ins = [...root.querySelectorAll("input[type=range]")], draw = plot(root.querySelector("[data-chart]"));
    const tried = h.tries(root, "unit", [
      ["CAC 29 400 ₸ болып тұрсын. Қарапайым есеппен өтелу 6 ай не одан аз болсын.", (x) => x.cac === 29400 && x.pay < 6.05, "Өтелуді төлем мен маржа қысқартады. Кетуді қанша өзгертсең де, бұл сан қозғалмайды: оның әсері LTV-де."],
      ["LTV/CAC 3-тен жоғары, бірақ клиент тартуға кеткен ақша бір жылдан кеш қайтатын өнім құр.", (x) => x.ratio > 3 && x.pay > 12, "Клиенттер ұзақ қалса, қатынас әдемі шығады. Бірақ алғашқы жыл бойы жарнаманы басқа ақшамен төлеуге тура келеді."],
      ["Қарапайым есеп 12 айдан ерте өтеледі десін, бірақ әр клиент бәрібір шығын әкелсін.", (x) => x.pay < 12 && x.ratio < 1, "Кету жоғары болса, клиенттің көбі өтелу күніне жетпей кетеді. Бір көрсеткішке ғана қарау осылай алдайды."],
    ]);
    root.querySelector("[data-leg]").innerHTML = legend([["", "Когортада қалғандар, %"], ["b", "CAC-тың өтелген үлесі (бір клиентке), %"], ["ref", "50%"]]);
    const calc = () => {
      slide(root, F, v);
      const c = v.arpu * v.margin / 100, ch = v.churn / 100, ltv = c / ch, pay = v.cac / c, ratio = ltv / v.cac;
      let half = 1; while (Math.pow(1 - ch, half) >= 0.5) half++;
      root.querySelector("[data-kv]").innerHTML = kvs([["Үлес табыс, айына", dec(c) + NB + "₸"], ["LTV", dec(ltv) + NB + "₸"], ["LTV/CAC", dec(ratio, 2)],
        ["Өтелу (қарапайым есеп)", dec(pay, 1) + NB + "ай"], ["Жартысынан азы қалады", half + "-ай"]]);
      const back = ltv > v.cac * (1 + 1e-9) ? Math.max(1, Math.ceil(Math.log(1 - v.cac * ch / c) / Math.log(1 - ch) - 1e-9)) : 0;   // кететін клиенттерді ескерген өтелу
      const tail = `Кететін клиенттерді де ескерсек, CAC ${dec(back)}-айда толық қайтады.`;
      root.querySelector("[data-msg]").textContent = !back ? "Клиент тартуға кеткен ақша ешқашан толық қайтпайды: клиенттің көбі оған дейін кетіп қалады. Мұндай өнімде өсу шығынды көбейтеді."
        : ratio < 3 ? `Клиент тартуды өтейді, бірақ қоры аз: әр 1 ₸ орнына ${dec(ratio, 2)}${NB}₸ қайтады, ал жалақы мен кеңсе әлі есепте жоқ. ${tail}`
        : pay > 12 ? `Қатынас жақсы, бірақ ақша ұзақ қайтады. ${tail} Оған дейін жарнаманы қай ақшамен төлейсің?`
        : `Клиент өзін ақтайды: тартуға кеткен әр 1 ₸ орнына ${dec(ratio, 2)}${NB}₸ үлес табыс қайтады. ${tail}`;
      const ret = [], cum = [];
      for (let t = 0; t <= 24; t++) { const r = Math.pow(1 - ch, t); ret.push([t, r * 100]); cum.push([t, c * (1 - r) / ch / v.cac * 100]); }
      draw([{ d: ret, cls: "a" }, { d: cum, cls: "b" }], { x: [0, 6, 12, 18, 24], y: [0, 25, 50, 75, 100], fx: (x) => x + (x === 24 ? "-ай" : ""), fy: (y) => y + "%" },
        "Когортаның 24 айы: қалған клиенттер үлесі және CAC-тың өтелген үлесі", 50);
      h.put("unit", Object.assign(obj(h.get("unit", null)) || {}, { v: Object.assign({}, v) }));
      tried({ cac: v.cac, pay, ratio });
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = B[i.name]; }); calc(); });
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "unit", h.DATA.tasks || [], { hint: "формуланы және бірлікті (₸, ай, %) тексер", done: "Инвесторға жауап дайын" });
  };

  T.abtest = (root, h) => {
    const X = h.DATA.exp || [], AL = h.DATA.alpha || 0.05, N = ["na", "xa", "nb", "xb"];
    // erfc: Абрамовиц-Стиган 7.1.26 (қатесі < 1,5·10⁻⁷), x ≥ 0
    const erfc = (x) => { const t = 1 / (1 + 0.3275911 * x); return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x); };
    root.innerHTML = `<div class="fs-ctl"><div class="fs-btns" role="group" aria-label="Тәжірибе">${X.map((e, i) => `<button type="button" data-x="${i}" aria-pressed="false">${i + 1}. ${h.esc(e[0])}</button>`).join("")}</div>
      <div class="fs-kv">${[["na", "A: келуші"], ["xa", "A: жазылым"], ["nb", "B: келуші"], ["xb", "B: жазылым"]].map(([n, t]) => h.field(n, t, "", "number")).join("")}</div>
      ${WARN}<ul class="fs-kv" data-kv aria-live="polite"></ul><p class="mk-note" data-msg aria-live="polite"></p><p class="mk-note" data-g aria-live="polite"></p></div>
      <h3>Миссия: бес тапсырма</h3><div data-tasks></div>`;
    const $ = (s) => root.querySelector(s), f = (n) => $(`[name="${n}"]`), btns = [...root.querySelectorAll("[data-x]")];
    const tried = h.tries(root, "abtest", [
      ["B-ның конверсиясы A-дан кемінде екі есе жоғары, бірақ айырма маңызды емес болатын дерек ойлап тап.", (x) => x.pa > 0 && x.pb >= 2 * x.pa - 1e-9 && x.p >= AL, "Топ шағын болса, «екі есе өсті» дегеннің артында бірнеше адам ғана тұруы мүмкін."],
      ["Екі топ тең, конверсия A-да 5%, B-да 5,6% болсын. Топты үлкейте бер: айырма қашан маңызды болады?", (x) => Math.abs(x.pa - 0.05) < 5e-4 && Math.abs(x.pb - 0.056) < 5e-4 && x.na === x.nb && x.p < AL, "Конверсиялар өзгерген жоқ, тек кездейсоқ шу азайды. Сондықтан топ көлемі тест басталмай тұрып есептеледі."],
      ["Өсім 0,1 пайыздық тармақтан аспасын, бірақ айырма бәрібір маңызды шықсын.", (x) => x.d > 0 && x.d <= 0.001 + 1e-12 && x.p < AL, "Миллион келушіде титтей айырма да маңызды шығады. Маңызды - пайдалы деген сөз емес: табысын бөлек есепте."],
    ]);
    let g = null, at = null;
    const calc = () => {
      const say = [], old = obj(h.get("abtest", null)) || {}, big = { lo: 1, hi: 1e9 };
      // бұл жерде қате санның орнына басқа мән алынбайды: үлестің бәрі төрт санға тәуелді
      const val = (n, name, lo) => { const t = [], x = read(f(n), name, { lo, hi: big.hi, def: 0, int: true, big: true }, t); t.forEach((s) => say.push(s.replace(/ Әзірге есепте.*$/, ""))); return x; };
      const na = val("na", "A тобы, келуші", 1), xa = val("xa", "A тобы, жазылым", 0), nb = val("nb", "B тобы, келуші", 1), xb = val("xb", "B тобы, жазылым", 0);
      if (!say.length) [["A", na, xa, "xa"], ["B", nb, xb, "xb"]].forEach(([k, n, x, e]) => { if (x > n) { say.push(`${k} тобында жазылым келушіден көп: олай болмайды.`); f(e).setAttribute("aria-invalid", "true"); } });
      h.put("abtest", Object.assign(old, { v: { x: at, n: N.map((n) => f(n).value.slice(0, 20)) } }));
      $("[data-w]").textContent = say.join(" ");
      $("[data-g]").textContent = say.length ? "" : g ? `Қорғаныс метрикасы «${g[0]}»: A - ${dec(g[1] * 100, 1)}%, B - ${dec(g[2] * 100, 1)}%. Рұқсат етілген нашарлау: ${dec(g[3], 1)} пайыздық тармақ.` : "Бұл - өз сандарың: қорғаныс метрикасы берілмеген.";
      if (say.length) { $("[data-kv]").innerHTML = ""; $("[data-msg]").textContent = "Төрт сан да дұрыс болғанда нәтиже шығады."; return; }
      const pa = xa / na, pb = xb / nb, p = (xa + xb) / (na + nb), se = Math.sqrt(p * (1 - p) * (1 / na + 1 / nb)), z = se ? (pb - pa) / se : 0;
      const pv = se ? Math.min(1, erfc(Math.abs(z) / Math.SQRT2)) : 1, se2 = Math.sqrt(pa * (1 - pa) / na + pb * (1 - pb) / nb), d = pb - pa, lo = d - 1.96 * se2, hi = d + 1.96 * se2, k = Math.round(pv * 1000), dg = d && Math.min(Math.abs(lo), Math.abs(hi)) < 5e-5 ? 3 : 2;   // шеті нөлге жақын болса, «0,00» емес, «0,004» шығады
      $("[data-kv]").innerHTML = kvs([["A конверсиясы", dec(pa * 100, 2) + "%"], ["B конверсиясы", dec(pb * 100, 2) + "%"], ["z", dec(z, 2)], ["p мәні", pv < 0.0001 ? "&lt; 0,0001" : dec(pv, 4)],
        ["95% аралық, пайыздық тармақ", dec(lo * 100, dg) + " ... " + dec(hi * 100, dg)], ["Маңызды ма (α = " + dec(AL, 2) + ")", pv < AL ? "иә" : "жоқ"]]);
      $("[data-msg]").textContent = !se ? "Екі топта да нәтиже бірдей: не ешкім жазылмаған, не бәрі жазылған. Салыстыратын айырма жоқ."
        : !d ? "Екі конверсия дәл бірдей: бұл деректе айырма жоқ. Бірақ одан нұсқалар шынымен бірдей деген қорытынды шықпайды." : (k ? `Нұсқалар шынымен бірдей болса да, мұндай не одан үлкен айырма 1 000 тәжірибеде шамамен ${dec(k)} рет кездейсоқ шығар еді. ` : "Нұсқалар шынымен бірдей болса, мұндай айырма 1 000 тәжірибеде бір рет те дерлік шықпас еді. ")
          + (lo > 0 ? "95% аралық түгел нөлден жоғары: өсімнің ең аз және ең көп шамасын содан көр." : hi < 0 ? "95% аралық түгел нөлден төмен: B нұсқасы A-дан нашар." : "95% аралықтың ішінде нөл бар: шын айырма өсім де, құлдырау да болуы мүмкін.")
          + ((pv < AL) !== (lo > 0 || hi < 0) ? " Бұл - шекаралық жағдай: p мәні мен аралық екі түрлі формуламен есептеледі, сондықтан бірі «иә», бірі «жоқ» деп тұр. Дерек әлі аз." : "")
          + (Math.min(xa, na - xa, xb, nb - xb) < 10 ? " Топтардың бірінде оқиға саны 10-ға жетпейді, сондықтан z-тест тек шамалап көрсетеді." : "");
      tried({ na, nb, pa, pb, d, p: pv });
    };
    const mark = () => btns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.x === at)));
    const choose = (i) => { const e = X[i]; N.forEach((n, k) => { f(n).value = dec(e[k + 1]); }); g = e[5]; at = i; mark(); calc(); };
    btns.forEach((b) => b.addEventListener("click", () => choose(+b.dataset.x)));
    N.forEach((n) => f(n).addEventListener("input", () => { g = null; at = null; mark(); calc(); }));
    const was = obj((obj(h.get("abtest", null)) || {}).v);
    if (was && was.x === null && Array.isArray(was.n)) { N.forEach((n, k) => { f(n).value = txt(was.n[k]); }); calc(); } else choose(was && X[was.x] ? was.x : 0);
    S.tasks($("[data-tasks]"), h, "abtest", h.DATA.tasks || [], { hint: "формуланы, ережені және қорғаныс метрикасын тексер", done: "Релиз шешімдері дайын" });
  };

  // ================================================================ 3-модуль (world_m3.py): скрининг тесті және қабылдау бөлімінің кезегі
  // world_m3.bayes: 10 000 адамның табиғи жиілігі
  const bayesRun = (prev, sens, spec, pop) => {
    const sick = pop * prev / 100, tp = sick * sens / 100, fp = (pop - sick) * (1 - spec / 100), fn = sick - tp, tn = pop - sick - fp;
    return { sick, tp, fn, fp, tn, ppv: 100 * tp / (tp + fp), npv: 100 * tn / (tn + fn) };
  };
  T.bayes = (root, h) => {
    const B = h.DATA.base || {}, F = [["prev", "Таралу", 0.1, 50, 0.1, "%", 1], ["sens", "Сезімталдық", 50, 99.9, 0.1, "%", 1], ["spec", "Ерекшелік", 50, 99.9, 0.1, "%", 1]];
    const pop = B.pop || 10000, v = start(B, F, obj(h.get("bayes", null)));
    root.innerHTML = lab(F, v, "Жарық деректері", "Миссия: бас дәрігерге алты жауап");
    const ins = [...root.querySelectorAll("input[type=range]")], draw = plot(root.querySelector("[data-chart]"));
    const tried = h.tries(root, "bayes", [
      ["Таралу 2%, ерекшелік 95% болып қалсын. Сезімталдықты 99%-дан асырып, PPV-ге не болғанын қара.", (x) => x.prev === 2 && x.spec === 95 && x.sens > 99, "Ауруды өткізіп алу азайды, ал PPV екі-ақ тармаққа өсті: жалған оң сау адамдардан шығады, олар өзгерген жоқ."],
      ["Енді таралу 2%, сезімталдық 90% тұрғанда PPV-ді 50%-дан асыр.", (x) => x.prev === 2 && x.sens === 90 && x.ppv > 50, "Жалған оңның бәрі 9 800 сау адамнан шығады: ерекшелік сәл ғана өссе де, олардың саны күрт азаяды."],
      ["Сезімталдығы да, ерекшелігі де 99%-дан төмен емес тест ал, бірақ оң нәтиженің жартысынан көбі жалған болсын.", (x) => x.sens >= 99 && x.spec >= 99 && x.ppv < 50 - 1e-9, "«Дәлдігі 99%» деген сөз жеткіліксіз: ауру тым сирек болса, ең жақсы тесттің де дабылы көбіне жалған."],
    ]);
    root.querySelector("[data-leg]").innerHTML = legend([["", "PPV, таралу 0-50%"], ["b", "Қазіргі таралу", true], ["ref", "50%"]]);
    const calc = () => {
      slide(root, F, v);
      const r = bayesRun(v.prev, v.sens, v.spec, pop), lr = v.sens / (100 - v.spec);
      // адам саны бүтін болып шығады, төрт ұяшықтың қосындысы дәл pop болады
      const sick = Math.round(r.sick), tp = Math.round(r.tp + 1e-9), fp = Math.round(r.fp + 1e-9), fn = sick - tp, tn = pop - sick - fp;
      root.querySelector("[data-kv]").innerHTML = kvs([["Шын оң", dec(tp)], ["Жалған теріс", dec(fn)], ["Жалған оң", dec(fp)], ["Шын теріс", dec(tn)],
        ["Тест оң шыққан", dec(tp + fp) + NB + "адам"], ["PPV", dec(r.ppv, 2) + "%"], ["NPV", dec(r.npv, 2) + "%"], ["LR+", dec(lr, 2)]]);
      root.querySelector("[data-msg]").textContent = `${dec(pop)} адамның ішінде ауруы: ${dec(sick)}. Тест оң деген адам саны: ${dec(tp + fp)}, оның шынымен ауруы: ${dec(tp)}. `
        + (lr < 1 + 1e-9 ? "Бұл тест ештеңе айтпайды: ауру адамда да, сау адамда да бірдей жиі оң шығады, сондықтан PPV таралудың өзіне тең."
          : Math.abs(r.ppv - 50) < 0.5 ? "Оң нәтиженің шамамен тең жартысы жалған: мұндай жауап тиын лақтырғанмен бірдей, екінші тест керек."
          : r.ppv < 50 ? "Оң нәтиженің көбі жалған дабыл: адамға «ауырып тұрсың» емес, «тағы тексерілейік» деу керек."
          : r.ppv < 90 ? "Оң нәтиженің көбі шын, бірақ жалған дабыл әлі де бар: шешімді бір тестпен шығаруға ерте."
          : "Бұл топта оң нәтиже өте сенімді. Енді теріс нәтижеге де қара: өткізіп алынған ауру аз ба?");
      const d = [];
      for (let x = 0; x <= 50.001; x += 0.5) d.push([x, x ? bayesRun(x, v.sens, v.spec, pop).ppv : 0]);
      draw([{ d, cls: "a" }, { d: [[v.prev, r.ppv]], cls: "b", dots: true, r: 5 }], { x: [0, 10, 20, 30, 40, 50], y: [0, 25, 50, 75, 100], fx: (x) => x + "%", fy: (y) => y + "%" },
        "Оң нәтиженің болжамдық мәні (PPV) таралуға қарай", 50);
      h.put("bayes", Object.assign(obj(h.get("bayes", null)) || {}, { v: { prev: v.prev, sens: v.sens, spec: v.spec } }));
      tried({ prev: v.prev, sens: v.sens, spec: v.spec, ppv: r.ppv });
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = B[i.name]; }); calc(); });
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "bayes", h.DATA.tasks || [], { hint: "төрт ұяшықты 10 000 адамға қолмен есептеп көр", done: "Бас дәрігерге жауап дайын" });
  };

  // world_m3.erlang: M/M/c, Эрланг C; ρ ≥ 1 болса null (16,5 / 1,1 сияқты бөлуде қалған 10⁻¹⁵ қате ρ = 1-ді тұрақты деп көрсетпесін)
  const erlang = (lam, mu, c) => {
    const a = lam / mu, r = a / c;
    if (r >= 1 - 1e-9) return null;
    let s = 0, f = 1;
    for (let k = 0; k < c; k++) { if (k) f *= a / k; s += f; }
    const t = f * a / c / (1 - r), pw = t / (s + t), wq = pw / (c * mu - lam);   // f·a/c = aᶜ/c!
    return { r, pw, wq: 60 * wq, w: 60 * (wq + 1 / mu), lq: lam * wq };
  };
  T.queue = (root, h) => {
    const D = h.DATA.base || {}, tgt = D.target || 10, B = { lam: D.lam, mu: D.mu, c: 6 }, CM = 20;
    const F = [["lam", "Келу жиілігі λ, сағатына", 1, 30, 0.5, "науқас", 1], ["mu", "Бір дәрігер μ, сағатына", 0.5, 6, 0.1, "науқас", 1], ["c", "Дәрігер саны c", 1, CM, 1, "", 0]];
    const v = start(B, F, obj(h.get("queue", null)));
    root.innerHTML = lab(F, v, "Жарық деректері", "Миссия: кезекшілік ұсынысы");
    const ins = [...root.querySelectorAll("input[type=range]")], draw = plot(root.querySelector("[data-chart]"));
    const tried = h.tries(root, "queue", [
      ["Дәрігер қоспа: c\u00a0=\u00a06, λ\u00a0=\u00a012. Орташа күтуді 5 минуттан төмен түсір.", (x) => x.c === 6 && x.lam === 12 && x.q.wq < 5, "Әр науқасқа екі-үш минут аз кетсе, күту екі еседен көп қысқарады: мысалы, құжатты кезекте тұрып толтырса."],
      ["5 дәрігер, μ\u00a0=\u00a02,5. 10 минут шегінен шықпай, сағатына ең көбі неше науқас қабылдауға болатынын тап.", (x) => x.c === 5 && x.mu === 2.5 && x.q.wq <= tgt && x.up > tgt, "Бес дәрігердің жалпы қуаты - 12,5 науқас, ал шекке сыятыны содан төрттен бірдей аз: қалғаны - қажетті қор."],
      ["Науқас екі есе көбейсін: λ\u00a0=\u00a024, μ\u00a0=\u00a02,5. Дәрігер 12-ден аз болсын, бірақ күту 10 минут шегінен аспасын.", (x) => x.lam === 24 && x.mu === 2.5 && x.c < 12 && x.q.wq <= tgt, "Науқас екі есе өсті, ал дәрігер екі есе керек болмады: ортақ бір кезек үлкен бөлімде тиімдірек."],
    ]);
    root.querySelector("[data-leg]").innerHTML = legend([["", "Wq, минут (120 минуттан асқаны шетте тұрады)"], ["b", "Қазіргі дәрігер саны", true], ["ref", "Күту шегі " + dec(tgt) + " мин"]]);
    const calc = () => {
      slide(root, F, v);
      const a = v.lam / v.mu, q = erlang(v.lam, v.mu, v.c), c0 = Math.floor(a + 1e-9) + 1, cap = v.c * v.mu, less = v.c > 1 ? erlang(v.lam, v.mu, v.c - 1) : null;
      root.querySelector("[data-kv]").innerHTML = kvs([["Жүктеме a = λ/μ", dec(a, 2)], ["Ең аз c", String(c0)], ["Дәрігер жүктемесі ρ", dec(a / v.c * 100, 2) + "%"]].concat(q
        ? [["P(күту)", dec(q.pw * 100, 2) + "%"], ["Орташа күту Wq", dec(q.wq, 1) + NB + "мин"], ["Бөлімдегі уақыт W", dec(q.w, 1) + NB + "мин"], ["Кезекте орта есеппен", dec(q.lq, 2) + NB + "науқас"]]
        : [["Кезек", "шексіз өседі: ρ ≥ 1"]]));
      root.querySelector("[data-msg]").textContent = !q ? `Кезек тоқтаусыз өседі. Сағатына келетіні: ${short(v.lam, 1)}, қабылдауға болатыны: ${short(cap, 1)}. ` + (c0 > CM ? `Мұнда ${CM} дәрігер де жетпейді: алдымен λ-ны азайт не μ-ды көтер.` : "Қабылдау келуден артық болуы керек, тең болса да жетпейді.")
        : q.wq > tgt ? `Орташа күту ${dec(tgt)} минут шегінен асты. Артығы: ${dec(q.wq - tgt, 1)}${NB}мин.` + (q.r >= 0.9 ? " Дәрігерлер түгел бос емес дерлік: кездейсоқ іркілісті тарқататын уақыт қалмаған." : " Бір жүгірткіні ғана қозғап көр: қайсысы күтуді көбірек қысқартады?")
        : `Күту ${dec(tgt)} минут шегіне сыяды. Дәрігер уақытының бос бөлігі: ${dec((1 - q.r) * 100)}%. ` + (less && less.wq <= tgt ? "Бұл артығымен жетеді: бір дәрігерді басқа ауысымға қойсаң да, күту шектен аспайды." : "Ол босқа кеткен уақыт емес: кезекті дәл сол тарқатады.");
      // бөлгіштер бүтін: ұзындығы 4-ке еселі, қазіргі c әрдайым көрінеді
      const x0 = Math.min(c0, Math.max(1, v.c)), step = Math.max(1, Math.ceil((Math.max(c0 + 4, v.c) - x0) / 6)), n = Math.ceil((Math.max(c0 + 4, v.c) - x0) / step), d = [];
      for (let c = c0; c <= x0 + n * step; c++) { const e = erlang(v.lam, v.mu, c); if (e) d.push([c, e.wq]); }
      draw([{ d, cls: "a" }, { d, cls: "a", dots: true }, { d: q ? [[v.c, q.wq]] : [], cls: "b", dots: true, r: 6 }],
        { x: Array.from({ length: n + 1 }, (_, i) => x0 + i * step), y: [0, 30, 60, 90, 120], fx: (x) => x, fy: (y) => y + " мин", l: 58 }, "Орташа күту уақыты дәрігер санына қарай", tgt);
      h.put("queue", Object.assign(obj(h.get("queue", null)) || {}, { v: { lam: v.lam, mu: v.mu, c: v.c } }));
      if (q) { const up = erlang(v.lam + 0.5, v.mu, v.c); tried({ lam: v.lam, mu: v.mu, c: v.c, q, up: up ? up.wq : Infinity }); }
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = B[i.name]; }); calc(); });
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
