/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Дизайн академиясының 12 құралы (tools/academy/design.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Портфолиоға дайын дизайн пакетін» белгілейді.
   Палитра (3-сабақ), қаріп шкаласы (4) және тор (5) сақталады да, 12-сабақтағы токендер экспорты оларды бір дизайн жүйесіне жинайды.
   Контраст WCAG 2.x формуласымен есептеледі. Барлық есеп браузерде, дерек ешқайда жіберілмейді. */
(function () {
  "use strict";
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/\s/g, "")); return isFinite(x) ? x : d; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");

  // Сақталған дерек бүлінген болса, құрал бәрібір ашылады: тек жай мәндер алынады
  const plain = (o) => (o && typeof o === "object" && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== "object")) : null);
  // «Сынап көр» аяқталған мәнді қарайды: «44» теріліп жатқандағы «4» не таңдағышпен өтіп бара жатқан түс сынақты орындамайды, қате өріс те саналмайды
  const calm = (tried) => { let t = 0; return (s, bad, e) => {
    clearTimeout(t); if (bad.length) return;
    if (e && e.type === "input" && !e.target.matches("select, [type=checkbox]")) t = setTimeout(() => tried(s), 700); else tried(s);
  }; };

  // ---------------------------------------------------------------- өрістер: сан мен HEX коды
  // type="number" емес: үтір де, нүкте де оқылады. ↑↓ пернелері санды бірге, Shift-пен онға өзгертеді
  const nf = (name, label, val) => `<label class="mk-f mk-f-s"><span>${label}</span><input type="text" inputmode="decimal" data-num name="${name}" value="${val}" autocomplete="off"></label>`;
  const WARN = '<div aria-live="polite"><ul class="mk-res" data-w></ul></div>';
  const warn = (root, bad) => {
    const w = root.querySelector("[data-w]"), t = bad.map(([a, b]) => `<li class="is-no"><b>${a}</b><small>${b}</small></li>`).join("");
    if (w.innerHTML !== t) w.innerHTML = t;
  };
  const strict = (s) => { const t = String(s == null ? "" : s).replace(/\s|px$/gi, "").replace("−", "-").replace(",", "."); return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) ? +t : NaN; };
  // L: [name, атауы, әдепкі, ең азы, ең көбі, бүтін бе]. Шектен шыққан сан үнсіз түзетілмейді: оқушы нені есепке алғанымызды көреді
  function limits(root, L, bad) {
    const out = {};
    L.forEach(([k, label, d, a, b, int]) => {
      const f = root.querySelector(`[name="${k}"]`), raw = strict(f.value), x = isFinite(raw) ? clamp(int ? Math.round(raw) : raw, a, b) : clamp(d, a, b), ok = raw === x;
      if (ok) f.removeAttribute("aria-invalid"); else { f.setAttribute("aria-invalid", "true"); bad.push([a === b ? `${label}: бұл жерде тек ${dc(a)} болады` : `${label}: ${dc(a)}-${dc(b)} арасындағы ${int ? "бүтін " : ""}сан керек`, `Есепке алынған мән: ${dc(x)}.`]); }
      out[k] = x;
    });
    return out;
  }
  function restore(root, h, o) {
    h.fillForm(root, o);
    root.querySelectorAll("[data-num]").forEach((f) => { f.value = f.value.replace(".", ","); });
    root.addEventListener("keydown", (e) => {
      const f = e.target; if (!f.matches || !f.matches("[data-num]") || !/^Arrow(Up|Down)$/.test(e.key)) return;
      const x = strict(f.value); if (!isFinite(x)) return;
      e.preventDefault();
      f.value = String(+(x + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1)).toFixed(3)).replace(".", ",");
      f.dispatchEvent(new Event("input", { bubbles: true })); f.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  // Түс: таңдағыш және HEX коды қатар (телефондағы таңдағышқа кодты тере алмайсың)
  const cf = (name, label, val) => `<label class="mk-f mk-f-s"><span>${label}</span><input type="color" name="${name}" value="${val}"></label>
      <label class="mk-f mk-f-s"><span>${label}: HEX коды</span><input data-hex="${name}" value="${val}" maxlength="9" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`;
  function hexes(root, bad) {
    root.querySelectorAll("[data-hex]").forEach((f) => {
      const c = root.querySelector(`[name="${f.dataset.hex}"]`), m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(f.value.trim()), on = document.activeElement === f;
      if (on && m) c.value = "#" + (m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]).toLowerCase();
      if (on && !m) { f.setAttribute("aria-invalid", "true"); bad.push(["HEX коды толық емес", `Коды # белгісінен және 0-9, a-f таңбаларынан тұрады, мысалы #0369a1. Әзірге ${c.value} түсі тұр.`]); return; }
      f.removeAttribute("aria-invalid");
      if (!on) f.value = c.value;
    });
  }

  const hexBlur = (root, draw) => root.addEventListener("focusout", (e) => { if (e.target.matches("[data-hex][aria-invalid]")) setTimeout(draw); });   // жарамсыз код шыққанда түстің өз кодына қайтады

  // ---------------------------------------------------------------- түс: hex, HSL, WCAG контрасты
  const HEX = /^#[0-9a-f]{6}$/i;
  const okHex = (s, d) => (HEX.test(String(s || "").trim()) ? String(s).trim().toLowerCase() : d);
  const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const hex = (r, g, b) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
  function toHsl(x) {
    const [r, g, b] = rgb(x).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l * 100];
    const s = d / (1 - Math.abs(2 * l - 1));
    let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hh = (hh * 60 + 360) % 360;
    return [hh, s * 100, l * 100];
  }
  function fromHsl(hh, s, l) {
    hh = ((hh % 360) + 360) % 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hh / 60) % 2 - 1)), m = l - c / 2;
    const [r, g, b] = hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] : hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x];
    return hex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  const lum = (x) => { const c = rgb(x).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const r2 = (r) => String(Math.floor(r * 100 + 1e-6) / 100).replace(".", ",");   // WCAG: дөңгелектеп өткізуге болмайды, сондықтан төмен қарай
  const dc = (x) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(x);   // оқырманға шығатын сан: үтірмен, мыңдығы бос орынмен
  const hue = (x) => Math.round(((x % 360) + 360) % 360) % 360;
  // Түстің реңкін сақтап, ашықтығын ғана өзгертіп, шекке жететін ең жақын нұсқа
  function nearest(fg, bg, min) {
    if (ratio(fg, bg) >= min) return fg;
    const [hh, s, l] = toHsl(fg);
    for (let d = 1; d <= 100; d++) {
      for (const L of [l - d, l + d]) {
        if (L < 0 || L > 100) continue;
        const c = fromHsl(hh, s, L);
        if (ratio(c, bg) >= min) return c;
      }
    }
    return null;
  }

  // ================================================================ 1. Ою құрастырушы
  const SHP = {
    muyiz: ["M0 -12C0 -38 30 -44 33 -64C35 -80 18 -88 10 -78C4 -70 14 -61 21 -68", false],
    romb: ["M0 -26L12 -48L0 -70L-12 -48Z", true],
    tumar: ["M0 -24L16 -64L-6 -58Z", true],
    zhapyraq: ["M0 -20C24 -34 24 -66 0 -86C8 -62 6 -40 0 -20Z", true],
  };
  const SYM = new Set(["romb"]);   // өзі айналық симметриялы пішін: айнадағы жұбы дәл үстіне түседі
  const mirrored = (v) => !!v.mir && !SYM.has(v.shape);
  function ornSvg(v, size) {
    const n = clamp(Math.round(num(v.n, 4)), 2, 12), sw = clamp(num(v.sw, 4), 1, 10), [d, closed] = SHP[v.shape] || SHP.muyiz;
    const fg = okHex(v.fg, "#be185d"), bg = okHex(v.bg, "#fff7ed");
    let g = "";
    for (let i = 0; i < n; i++) {
      const a = +(360 / n * i).toFixed(3);
      g += `<path d="${d}" transform="rotate(${a})"/>`;
      if (mirrored(v)) g += `<path d="${d}" transform="rotate(${a}) scale(-1 1)"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="${size}" height="${size}" role="img" aria-label="Ою: ${n} рет айналмалы симметрия">`
      + `<rect x="-100" y="-100" width="200" height="200" fill="${bg}"/><g fill="${fg}" fill-opacity="${closed ? 0.28 : 0}" stroke="${fg}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${g}<circle r="9" fill-opacity="1"/></g></svg>`;
  }
  T.ornament = (root, h) => {
    const S = h.DATA.shapes || [];
    root.innerHTML = `<div class="mk-grid2"><div>
      <label class="mk-f"><span>Пішін</span><select name="shape">${S.map(([k, t]) => `<option value="${k}">${h.esc(t)}</option>`).join("")}</select></label>
      <div class="mk-row">${nf("n", "Айналу саны (2-12)", 4)}${nf("sw", "Жуандығы (1-10)", 4)}</div>${WARN}
      <label class="mk-chk"><input type="checkbox" name="mir" checked> Айналық симметрия (әр пішіннің айнадағы жұбы)</label>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Пішіннің түсі</span><input type="color" name="fg" value="#be185d"></label>
      <label class="mk-f mk-f-s"><span>Фон</span><input type="color" name="bg" value="#fff7ed"></label></div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-orn" data-o></div><p class="mk-score" data-s></p><p class="mk-orn-s"><span data-small></span> 32 пиксельде осылай көрінеді</p>
      <p class="mk-note" data-n></p><ul class="mk-res" data-r></ul>
      <div class="mk-row"><span class="mk-note">SVG коды:</span> <button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    restore(root, h, plain(h.get("ornament", null)));
    const seen = {};
    const tried = calm(h.tries(root, "ornament", [
      ["Элемент санын 12-ге жеткіз, бірақ айналу саны 8-ден аспасын.", (x) => x.count === 12 && x.n <= 8, "Айна әр бұрылыстағы пішінді екі еселейді: бұрылыс аз болса да, өрнек толыға түседі."],
      ["Айналық симметрияны қосып-өшіргенде суреті де, элемент саны да өзгермейтін пішінді тап.", (x) => SYM.has(x.shape) && x.seen.has(true) && x.seen.has(false), "Ромбтың оң жағы мен сол жағы онсыз да бірдей: айнадағы жұбы дәл өзінің үстіне түседі."],
      ["Қою фонға белгі жаса: кіші өлшемдегі үш тексерістен де өтсін.", (x) => x.dark && x.all, "Контрастқа қай түстің ашық екені маңызды емес: арақатынас екі жаққа бірдей есептеледі. Ал сызықты кіші өлшем талап етеді."],
    ]));
    const draw = (e) => {
      const bad = [], v = Object.assign(h.readForm(root), limits(root, [["n", "Айналу саны", 4, 2, 12, true], ["sw", "Сызық жуандығы", 4, 1, 10]], bad)), n = v.n, sw = v.sw, px = Math.floor(sw * 16 + 1e-6) / 100;   // 32 / 200; дөңгелектеп өткізілмейді
      warn(root, bad);
      const fg = okHex(v.fg, "#be185d"), bg = okHex(v.bg, "#fff7ed"), cr = ratio(fg, bg);
      const count = n * (mirrored(v) ? 2 : 1);
      root.querySelector("[data-o]").innerHTML = ornSvg(v, 240);
      root.querySelector("[data-small]").innerHTML = ornSvg(v, 32);
      root.querySelector("[data-s]").innerHTML = `Айналмалы симметрия: <b>${n}</b> рет, әр бұрылыс <b>${dc(360 / n)}°</b>. Элемент саны: <b>${count}</b>.`;
      const res = [
        ["Пішін мен фонның контрасты кемінде 3:1 (" + r2(cr) + ":1)", cr >= 3, "Графикалық белгіге 3:1 керек: түстердің біреуін қоюлат не ашықтат."],
        [`Сызық 32 пиксельде жоғалмайды (қалыңдығы ${h.dec(px, 2)} px)`, px >= 1, "1 пиксельден жіңішке сызық экранда бозарып кетеді: жуандығын 7-ге дейін көтер."],
        ["Айналу саны тым көп емес", n <= 8, "8-ден көп қайталанса, кіші өлшемде пішін бір дақ болып көрінеді."],
      ], all = res.every((x) => x[1]);
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      root.querySelector("[data-n]").textContent = v.mir && SYM.has(v.shape) ? "Ромб онсыз да айналық симметриялы: айнадағы жұбы өзінің үстіне түсіп, жаңа элемент қоспайды."
        : all ? "Белгі кіші өлшемде де танылады: қосымшаның иконкасына қоюға болады." : cr < 3 ? "Пішін фонмен араласып тұр: алдымен екі түстің бірін қоюлат не ашықтат." : "Үлкен өлшемде жақсы, бірақ кіші белгіге әлі дайын емес: қызыл тармақты түзет.";
      h.put("ornament", { shape: v.shape, n, sw, mir: !!v.mir, fg, bg });
      (seen[v.shape] = seen[v.shape] || new Set()).add(!!v.mir);
      tried({ n, count, shape: v.shape, seen: seen[v.shape], all, dark: lum(bg) < 0.179 }, bad, e);
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => ornSvg(h.readForm(root), 240));
    draw();
  };

  // ================================================================ 2. Контраст тексерушісі
  T.contrast = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>
      <div class="mk-row">${cf("fg", "Мәтін", "#ffffff")}</div><div class="mk-row">${cf("bg", "Фон", "#38bdf8")}</div>${WARN}
      <div class="mk-cprev" data-p></div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-n></p><div class="mk-tw" tabindex="0" role="region" aria-label="WCAG деңгейлерінің кестесі"><table class="mk-tab"><thead><tr><th scope="col">Деңгей</th><th scope="col">Шек</th><th scope="col">Нәтиже</th></tr></thead><tbody data-t></tbody></table></div>
      <div data-fix></div></div></div>`;
    h.fillForm(root, plain(h.get("contrast", null)));
    const pairs = new Set(), mid = {};
    const tried = calm(h.tries(root, "contrast", [
      ["Мәтін мен фонның түсін орындарымен ауыстыр. Қатынасқа не болады?", (x) => x.fg !== x.bg && pairs.has(`${x.bg} ${x.fg}`), "Қатынас өзгермейді: формулада әрқашан ашық түс қоюына бөлінеді, қайсысы мәтін екені маңызды емес."],
      ["Ірі тақырыпқа жарайтын, ал ұсақ мәтінге жарамайтын жұп тап.", (x) => x.r >= 3 && x.r < 4.5, "Әріп ірілесе, көзге жеңілірек контраст та жетеді. Сол жұппен ұсақ мәтін жазсаң, оқылмай қалады."],
      ["Ақ фонда да, қара фонда да кәдімгі мәтінге (AA) жарайтын бір түс тап.", (x) => Object.values(x.mid).some((m) => m.w && m.k), "Ақпен қатынасы мен қарамен қатынасының көбейтіндісі әрқашан 21. Екеуі де 4,5-тен асатын жер өте тар."],
    ]));
    const LV = [["AA, кәдімгі мәтін", 4.5], ["AA, ірі мәтін", 3], ["AAA, кәдімгі мәтін", 7], ["AAA, ірі мәтін", 4.5], ["Белгі мен өріс жиегі", 3]];
    const draw = (e) => {
      const bad = []; hexes(root, bad); warn(root, bad);
      const v = h.readForm(root), fg = okHex(v.fg, "#ffffff"), bg = okHex(v.bg, "#38bdf8"), r = ratio(fg, bg), pass = r >= 4.5;
      // Мысал әдейі SVG: нашар контрастты көрсету оның мақсаты, ал экран оқу құралына мәтін aria-label-мен беріледі
      root.querySelector("[data-p]").innerHTML = `<svg viewBox="0 0 320 100" width="100%" role="img" aria-label="Мысал: ${fg} мәтін ${bg} фонда, контраст ${r2(r)}:1">`
        + `<rect width="320" height="100" rx="14" fill="${bg}"/><text x="20" y="44" fill="${fg}" font-size="25" font-weight="700">Кітапты брондау</text>`
        + `<text x="20" y="76" fill="${fg}" font-size="15">14 күнге алуға болады.</text></svg>`;
      root.querySelector("[data-s]").innerHTML = `Контраст: <b>${r2(r)}:1</b>`;
      root.querySelector("[data-t]").innerHTML = LV.map(([t, m]) => `<tr><th scope="row">${t}</th><td>${dc(m)}:1</td><td class="${r >= m ? "is-ok" : "is-no"}">${r >= m ? "✓ өтеді" : "✗ өтпейді"}</td></tr>`).join("");
      root.querySelector("[data-n]").textContent = r >= 7 ? "Күн түскен экранда да, көзі нашар көретін адамға да оқылады: кез келген мәтінге жарайды." : pass ? "Кәдімгі мәтінге жарайды. Ұзақ оқылатын бетке бұдан да жоғары контраст жайлырақ."
        : r >= 3 ? "Тек ірі тақырып пен белгіге жарайды: ұсақ мәтін мұндай фонда нашар оқылады." : "Мәтінге де, белгіге де жетпейді: жарықта адам жазуды көрмей қалуы мүмкін.";
      const fx = root.querySelector("[data-fix]");
      if (pass) fx.innerHTML = "";
      else {
        const a = nearest(fg, bg, 4.5), b = nearest(bg, fg, 4.5);
        fx.innerHTML = `<h3 style="margin-top:16px">Ең жақын түзету (AA)</h3><ul class="mk-tips">${a ? `<li>Мәтінді өзгертсең: <span class="mk-sw" style="background:${a}"></span><code>${a}</code> (${r2(ratio(a, bg))}:1) <button type="button" class="mk-link" data-use="fg" data-c="${a}" aria-label="Мәтінге ${a} түсін қолдану">Қолдану</button></li>` : ""}
          ${b ? `<li>Фонды өзгертсең: <span class="mk-sw" style="background:${b}"></span><code>${b}</code> (${r2(ratio(fg, b))}:1) <button type="button" class="mk-link" data-use="bg" data-c="${b}" aria-label="Фонға ${b} түсін қолдану">Қолдану</button></li>` : ""}</ul>`;
      }
      h.put("contrast", { fg, bg, ratio: +r.toFixed(2), pass });
      pairs.add(`${fg} ${bg}`);
      [[fg, bg], [bg, fg]].forEach(([c, o]) => { const k = o === "#ffffff" ? "w" : o === "#000000" ? "k" : ""; if (k && pass) (mid[c] = mid[c] || {})[k] = true; });
      tried({ fg, bg, r, mid }, bad, e);
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    hexBlur(root, draw);
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-use]"); if (!b) return;
      const f = root.querySelector(`[name=${b.dataset.use}]`); f.value = b.dataset.c; draw(); f.focus();
    });
    draw();
  };

  // ================================================================ 3. Палитра
  const TONES = [[50, 97], [100, 93], [200, 86], [300, 77], [400, 66], [500, 55], [600, 45], [700, 36], [800, 27], [900, 18]];
  const scale = (hh, s) => TONES.map(([k, l]) => [k, fromHsl(hh, l > 90 || l < 25 ? Math.min(s, 70) : s, l)]);
  const HARM = { mono: [0], analog: [0, 30, -30], comp: [0, 180], triad: [0, 120, 240] };
  function roles(base, harm) {
    const [hh, s] = toHsl(base), hs = (HARM[harm] || HARM.mono).map((d) => hh + d);
    const sc = hs.map((x) => scale(x, s)), t = (i, k) => sc[i].find((x) => x[0] === k)[1];
    // Таңдалған түс ақ мәтінді көтерсе, негізгі рөл - соның өзі. Тым ашық болса, шкаладан жететін алғашқы тон алынады
    const own = ratio("#ffffff", base) >= 4.5, tone = own ? 0 : [600, 700, 800, 900].find((k) => ratio("#ffffff", t(0, k)) >= 4.5) || 900;
    const ai = sc.length > 1 ? 1 : 0;
    return { sc, hs, tone, grey: s < 5, r: { primary: own ? base : t(0, tone), bg: t(0, 50), surface: "#ffffff", text: t(0, 900), accent: t(ai, ai ? 300 : 200) } };
  }
  T.palette = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${cf("base", "Негізгі түс", "#0369a1")}
      <label class="mk-f"><span>Үйлесім</span><select name="harm"><option value="mono">Монохром</option><option value="analog">Аналогтық</option><option value="comp">Комплементар</option><option value="triad">Триада</option></select></label></div>${WARN}
      <div data-sc></div></div>
      <div class="mk-out" aria-live="polite"><h3>Бес рөл</h3><ul class="mk-roles" data-ro></ul><p class="mk-note" data-n></p><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul>
      <div class="mk-row"><span class="mk-note">CSS айнымалылары:</span> <button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    h.fillForm(root, plain(h.get("palette", null)));
    const NM = { primary: "Негізгі", bg: "Фон", surface: "Карточка фоны", text: "Мәтін", accent: "Екпін" };
    const css = (r) => `:root {\n${Object.keys(NM).map((k) => `  --color-${k}: ${r[k]};`).join("\n")}\n}`;
    let cur = null;
    const seen = {};
    const tried = calm(h.tries(root, "palette", [
      ["Негізгі түске тимей, үш түрлі үйлесімді аш: бес рөлдің қайсысы өзгереді?", (x) => x.seen.size >= 3, "Тек екпін ауысады: қалған төрт рөл негізгі түстің өзінен шығады, сондықтан беттің негізі тыныш қалады."],
      ["Бес жұптың кемінде біреуі AA-дан өтпей қалатын негізгі түс тап.", (x) => x.n < x.all, "Ақ карточкада өткен түс бояулы фонда өтпеуі мүмкін. Сондықтан әр жұп бөлек тексеріледі."],
      ["Негізгісі қызыл, екпіні жасыл болатын палитра құр.", (x) => x.sb > 40 && x.lb > 15 && x.lb < 75 && (x.hb <= 15 || x.hb >= 345) && x.ha >= 85 && x.ha <= 160, "Шеңберде қызылдың қарсысында көгілдір тұр, ал жасылға дейін 120°. Мұндай қадамды триада береді."],
    ]));
    const draw = (e) => {
      const bad = []; hexes(root, bad); warn(root, bad);
      const v = h.readForm(root), base = okHex(v.base, "#0369a1"), P = roles(base, v.harm), r = P.r; cur = r;
      root.querySelector("[data-sc]").innerHTML = P.sc.map((row, i) => `<p class="mk-tone-h">${i ? "Үйлесімді түс" : "Негізгі түс"}: ${P.grey ? "реңксіз" : hue(P.hs[i]) + "°"}</p>
        <ol class="mk-tones">${row.map(([k, c]) => `<li style="background:${c};color:${ratio(c, "#ffffff") >= ratio(c, "#000000") ? "#fff" : "#000"}"><b>${k}</b><span>${c}</span></li>`).join("")}</ol>`).join("");
      root.querySelector("[data-ro]").innerHTML = Object.keys(NM).map((k) => `<li><span class="mk-sw" style="background:${r[k]}"></span><b>${NM[k]}</b> <code>${r[k]}</code></li>`).join("");
      const pairs = [["Мәтін фонда", r.text, r.bg], ["Мәтін карточка фонында", r.text, r.surface], ["Ақ мәтін негізгі батырмада", "#ffffff", r.primary],
        ["Негізгі түс (сілтеме) фонда", r.primary, r.bg], ["Мәтін екпін түсінде", r.text, r.accent]];
      const deep = P.sc[0].find(([k, c]) => k >= 600 && ratio("#ffffff", c) >= 4.6 && ratio(c, r.bg) >= 4.6);   // қоры бар: сол түс қайта енгізілгенде фон сәл өзгереді
      const res = pairs.map(([t, a, b], i) => [`${t}: ${r2(ratio(a, b))}:1`, ratio(a, b) >= 4.5, i === 4 ? "AA-ға 4,5:1 керек: басқа үйлесім таңда, мысалы монохром."
        : `AA-ға 4,5:1 керек: негізгі түсті қоюлат.${deep ? ` Мысалы, шкаланың ${deep[0]} тоны жарайды: ${deep[1]}.` : ""}`]);
      const n = res.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${res.length}</b> жұп AA-дан өтеді.`;
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      root.querySelector("[data-n]").textContent = P.grey ? "Ақтың, қараның және сұрдың реңкі жоқ: үйлесімді ауыстырсаң да, екпін сұр күйінде қалады."
        : P.tone ? `Таңдаған түсің ақ мәтінге тым ашық, сондықтан негізгі рөлге сол реңктің ${P.tone} тоны алынды.` : "Таңдаған түсіңнің өзі негізгі рөлге алынды: ақ мәтін оның үстінде анық оқылады.";
      h.put("palette", { base, harm: v.harm || "mono", roles: r, ok: n === res.length });
      (seen[base] = seen[base] || new Set()).add(v.harm);
      const [hb, sb, lb] = toHsl(base);
      tried({ seen: seen[base], n, all: res.length, hb, sb, lb, ha: hue(P.hs[P.hs.length > 1 ? 1 : 0]) }, bad, e);
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    hexBlur(root, draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => css(cur || {}));
    draw();
  };

  // ================================================================ 4. Қаріп шкаласы
  const LEVELS = [["small", "Кіші мәтін", -1], ["body", "Мәтін", 0], ["h4", "Ішкі тақырып", 1], ["h3", "Тақырып 3", 2], ["h2", "Тақырып 2", 3], ["h1", "Басты тақырып", 4]];
  const sizes = (b, q) => Object.fromEntries(LEVELS.map(([k, , p]) => [k, Math.round(b * Math.pow(q, p))]));
  T.type = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf("base", "Негіз (px)", 16)}
      <label class="mk-f" style="flex-basis:220px"><span>Қатынас</span><select name="ratio">${[["1.125", "1,125 (үлкен секунда)"], ["1.2", "1,2 (кіші терция)"], ["1.25", "1,25 (үлкен терция)"], ["1.333", "1,333 (кварта)"], ["1.5", "1,5 (квинта)"], ["1.618", "1,618 (алтын қима)"]]
        .map(([k, t]) => `<option value="${k}"${k === "1.25" ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      ${nf("width", "Блоктың ені (px)", 720)}</div>${WARN}
      <div class="mk-tsc" data-p></div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-tw" tabindex="0" role="region" aria-label="Қаріп деңгейлері"><table class="mk-tab"><thead><tr><th scope="col">Деңгей</th><th scope="col">Өлшем</th><th scope="col">Жол аралығы</th></tr></thead><tbody data-t></tbody></table></div>
      <p class="mk-score" style="margin-top:14px" data-s></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul><pre class="mk-pre" tabindex="0" aria-label="CSS" data-css></pre><div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    restore(root, h, plain(h.get("type", null)));
    let css = "";
    const tried = calm(h.tries(root, "type", [
      ["Блоктың енін 720 px қалдырып, жол ұзындығының тексерісінен өт.", (x) => x.w === 720 && x.ok, "Әріп ірілесе, сол енге таңба аз сыяды: блок пен қаріпті бірге таңдайды."],
      ["Мәтін 16 px болып қалсын, ал басты тақырып оның бес есесінен үлкен болсын.", (x) => x.b === 16 && x.sz.h1 / x.b > 5, "Басты тақырып мәтіннен төрт қадам жоғары: қатынас төрт рет көбейтіледі, сондықтан аз өзгеріс те қатты сезіледі."],
      ["Қатынасты 1,5 етіп, үш тексерістің бәрінен өт.", (x) => x.q === 1.5 && x.all, "Үлкен қатынас тақырыпты өсіріп қана қоймай, кіші мәтінді де кішірейтеді: негізді қоса көтеруге тура келеді."],
    ]));
    const draw = (e) => {
      const bad = [], v = Object.assign(h.readForm(root), limits(root, [["base", "Негіз", 16, 10, 32], ["width", "Блоктың ені", 720, 200, 1600]], bad)), b = v.base, q = clamp(num(v.ratio, 1.25), 1.05, 2), w = v.width;
      warn(root, bad);
      const sz = sizes(b, q), cpl = Math.round(w / (b * 0.5)), ok = cpl >= 45 && cpl <= 75;
      const lh = (k) => (k === "body" || k === "small" ? 1.5 : 1.2);
      root.querySelector("[data-t]").innerHTML = LEVELS.slice().reverse().map(([k, t]) => `<tr><th scope="row">${t}</th><td>${sz[k]} px</td><td>${dc(lh(k))}</td></tr>`).join("");
      root.querySelector("[data-p]").innerHTML = LEVELS.slice().reverse().map(([k, t]) => `<p style="font-size:${sz[k]}px;line-height:${lh(k)}"><span>${sz[k]}</span> ${k === "body" || k === "small" ? "Қазақ әріптері: ә ғ қ ң ө ұ ү һ і" : t}</p>`).join("");
      root.querySelector("[data-s]").innerHTML = `Жолға шамамен <b>${cpl}</b> таңба сыяды.`;
      root.querySelector("[data-n]").textContent = `Басты тақырып мәтіннен ${dc(sz.h1 / sz.body)} есе үлкен. ` + (q < 1.25 ? "Мұндай шкала мәтіні көп, тыныш бетке лайық." : q < 1.3 ? "Мақалаға да, қосымшаға да қолайлы орта шкала." : "Мұндай шкала плакат пен лендингке лайық: ұсақ деңгейлерін тексер.");
      const res = [
        ["Жол ұзындығы 45-75 таңба", ok, cpl > 75 ? `Блокты ${Math.floor(75 * b * 0.5)} px-ке дейін тарылт не қаріпті үлкейт.` : `Блокты кемінде ${Math.ceil(45 * b * 0.5)} px-ке дейін кеңейт не қаріпті кішірейт.`],
        ["Мәтін кемінде 16 px", b >= 16, "Экранда 16 px-тен кіші мәтін оқуға ауыр."],
        ["Кіші мәтін кемінде 12 px", sz.small >= 12, "Сурет асты мен ескерту оқылмай қалады: негізді көтер не қатынасты кішірейт."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      css = `:root {\n${LEVELS.map(([k]) => `  --font-${k}: ${sz[k]}px;`).join("\n")}\n  --lh-body: 1.5;\n  --lh-head: 1.2;\n  --measure: ${Math.min(75, Math.max(45, cpl)) / 2}em; /* ${Math.min(75, Math.max(45, cpl))} таңба */\n}`;
      root.querySelector("[data-css]").textContent = css;
      h.put("type", { base: b, ratio: q, width: w, sizes: sz, cpl, ok });
      tried({ b, q, w, sz, ok, all: res.every((x) => x[1]) }, bad, e);
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => css);
    draw();
  };

  // ================================================================ 5. Тор
  const SPACE = [4, 8, 16, 24, 32, 48, 64];
  T.grid = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">
      ${nf("w", "Контейнер (px)", 1200)}${nf("c", "Баған саны", 12)}${nf("g", "Аралық, gutter (px)", 24)}${nf("m", "Өріс, margin (px)", 0)}${nf("k", "Карточка неше баған алады", 3)}</div>${WARN}
      <div class="mk-gridp" data-g aria-hidden="true"></div><p class="mk-note">8 пиксельдік бос орын жүйесі: ${SPACE.join(", ")} px.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-c></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul></div></div>`;
    restore(root, h, plain(h.get("grid", null)));
    const tried = calm(h.tries(root, "grid", [
      ["Телефон торы: контейнер 360 px, 4 баған. 8 пиксельдік жүйеден шықпай, бағанның енін 70 px қыл.", (x) => x.W === 360 && x.C === 4 && Math.abs(x.col - 70) < .05 && x.r4, "Екі өріс пен үш аралыққа барлығы 80 px кетеді: бірін кеңейтсең, екіншісі тарылады."],
      ["Бір қатарға тең бес карточка сыйғыз: соңында бос баған қалмасын.", (x) => x.per === 5 && !x.rest && x.fits, "Он екі баған беске тең бөлінбейді: торды әдетпен емес, карточканың санына қарай таңдайды."],
      ["1200 px контейнер мен 12 бағанды қалдырып, тек аралықты өсір: баған жоғалатын шекті 5 px дәлдікпен тап.", (x) => x.W === 1200 && x.C === 12 && !x.M && !x.fits && x.G <= 114.1, "12 бағанның арасында 11 аралық бар: әрқайсысы 1200 / 11 ≈ 109 px-ке жеткенде, бағанға орын қалмайды."],
    ]));
    const draw = (e) => {
      const bad = [], v = limits(root, [["w", "Контейнер", 1200, 100, 4000], ["c", "Баған саны", 12, 1, 24, true], ["g", "Аралық", 24, 0, 400], ["m", "Өріс", 0, 0, 400]], bad), W = v.w, C = v.c, G = v.g, M = v.m;
      const k = limits(root, [["k", "Карточканың бағаны", 3, 1, C, true]], bad).k, col = (W - 2 * M - (C - 1) * G) / C, card = k * col + (k - 1) * G, per = Math.floor(C / k), rest = C % k;
      const fits = col > 0;
      warn(root, bad);
      root.querySelector("[data-s]").innerHTML = fits ? `Бағанның ені: <b>${dc(col)} px</b>` : `<b>Баған сыймайды</b>`;
      root.querySelector("[data-c]").innerHTML = fits ? `Карточка ${k} баған: <b>${dc(card)} px</b>, қатарға <b>${per}</b> карточка сыяды.` : "";
      root.querySelector("[data-g]").innerHTML = fits ? `<div style="grid-template-columns:repeat(${C},1fr);column-gap:${(100 * G / (W - 2 * M)).toFixed(3)}%;margin:0 ${(100 * M / W).toFixed(3)}%">${Array.from({ length: C }, (_, i) => `<i style="opacity:${i >= per * k ? .3 : Math.floor(i / k) % 2 ? .65 : 1}"></i>`).join("")}</div>` : "";
      root.querySelector("[data-n]").textContent = !fits ? `Аралықтар мен өрістің өзіне ${dc(2 * M + (C - 1) * G)} px керек, ал контейнер ${dc(W)} px.`
        : rest ? `Қатардың соңында бос қалатын баған саны: ${rest}. Сызбада олар бозарып тұр.` : per > 1 ? "Карточкалар қатарды түгел толтырып, шеткі сызыққа дәл тіреледі." : "Карточка бүкіл енді алады: тар экранға осы жарайды.";
      const r8 = (x) => x % 4 === 0;   // ұсақ жерге 4 px-ке дейін
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Баған сыяды", fits, "Аралық не өріс тым үлкен: оларды кішірейт не баған санын азайт."],
        ["Аралық пен өріс 4-ке еселі (8 пиксельдік жүйе)", r8(G) && r8(M), "Мысалы 16, 24 не 32 px таңда."],
        ["Карточка қатарды тең толтырады", C % k === 0, `${C} баған ${k} бағандық карточкаға тең бөлінбейді: соңында бос орын қалады.`],
      ]);
      h.put("grid", { w: W, c: C, g: G, m: M, k, col: +col.toFixed(1), ok: fits });
      tried({ W, C, G, M, col, fits, per, rest, r4: r8(G) && r8(M) }, bad, e);
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 6. Wireframe
  T.wire = (root, h) => {
    const B = h.DATA.blocks || [], BY = Object.fromEntries(B.map((b) => [b[0], b]));
    const DEF = ["header", "hero", "text", "list", "search", "footer"];
    let list = (h.get("wire", null) || {}).blocks;
    list = Array.isArray(list) ? list.filter((k) => Array.isArray(BY[k])).slice(0, 12) : DEF.slice();
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row"><label class="mk-f"><span>Блок</span><select name="add">${B.map(([k, t]) => `<option value="${k}">${h.esc(t)}</option>`).join("")}</select></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-add>Қосу</button></p></div>
      ${WARN}<ol class="mk-wl" data-l></ol></div>
      <div class="mk-out" aria-live="polite"><div class="mk-wf"><figure><figcaption>Телефон</figcaption><div class="mk-wf-p" data-p></div></figure><figure style="flex:1 1 130px;min-width:0"><figcaption>Компьютер</figcaption><div class="mk-wf-d" data-d></div></figure></div>
      <p class="mk-score" data-s></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul></div></div>`;
    const tried = h.tries(root, "wire", [
      ["Баннерді ең жоғарыда қалдырып, бес ереженің бәрін орында.", (x) => x.list[0] === "hero" && x.n === 5, "Баннердің өзі кедергі емес: басты әрекет содан кейін бірден тұрса, экранды айналдырмай-ақ көрінеді."],
      ["Блоктарды азайта бер: бес ережеден өтетін ең шағын экранды тап.", (x) => x.list.length === 3 && x.n === 5, "Навигация, басты әрекет және мазмұн: экранға осы үшеуі жетеді. Қалған блок өз орнын дәлелдеуі керек."],
      ["Тізім де, карточка да, пішін де бар, бірақ бәрібір 5 / 5 алатын экран құр.", (x) => ["list", "cards", "form"].every((k) => x.list.includes(k)) && x.n === 5, "Мазмұн көп болса да, басты әрекет оның алдында тұрса, адам жоғалтпайды: блок санынан гөрі реті маңызды."],
    ]);
    const box = (k, wide) => { const [, t, ht, kind] = BY[k]; const inner = k === "cards" ? `<span class="mk-wf-g${wide ? " is-w" : ""}">${"<i></i>".repeat(wide ? 4 : 2)}</span>` : ""; return `<div class="mk-wb is-${kind}" style="height:${Math.round(ht * (wide ? 0.55 : 0.5))}px"><span>${h.esc(t)}</span>${inner}</div>`; };
    const draw = (focusSel, bad) => {
      warn(root, bad || []);
      root.querySelector("[data-l]").innerHTML = list.map((k, i) => `<li><span>${h.esc(BY[k][1])}</span>
        <button type="button" class="mk-x" data-mv="-1" data-i="${i}" aria-label="${h.esc(BY[k][1])}: жоғары"${i ? "" : " disabled"}>↑</button>
        <button type="button" class="mk-x" data-mv="1" data-i="${i}" aria-label="${h.esc(BY[k][1])}: төмен"${i < list.length - 1 ? "" : " disabled"}>↓</button>
        <button type="button" class="mk-x" data-rm="${i}" aria-label="${h.esc(BY[k][1])}: алып тастау">×</button></li>`).join("");
      root.querySelector("[data-p]").innerHTML = list.map((k) => box(k, false)).join("");
      root.querySelector("[data-d]").innerHTML = list.filter((k) => k !== "tabbar").map((k) => box(k, true)).join("");
      const cta = list.filter((k) => BY[k][3] === "cta");
      let top = 0; for (const k of list) { if (BY[k][3] === "cta") break; top += BY[k][2]; }
      const res = [
        ["Басты әрекет біреу", cta.length === 1, cta.length ? "Басты әрекеттер бір-бірімен таласып тұр: біреуін қалдыр." : "Басты әрекет жоқ: іздеу не басты батырма қос."],
        ["Навигация бар", list.some((k) => BY[k][3] === "nav"), "Тақырып жолағын не төменгі навигацияны қос."],
        ["Басты әрекет экранның жоғарғы бөлігінде", cta.length > 0 && top < 320, "Басты әрекетті жоғары көтер: адам оны айналдырмай көруі керек."],
        ["Мазмұн бар", list.some((k) => ["list", "cards", "text", "form"].includes(k)), "Тізім, карточка, мәтін не пішін қос."],
        ["Блок саны 3-8", list.length >= 3 && list.length <= 8, list.length > 8 ? "Экран тым толы: маңыздыларын қалдыр." : "Блок тым аз."],
      ];
      const n = res.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${res.length}</b> ереже орындалды.`;
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      root.querySelector("[data-n]").textContent = !list.length ? "Экран бос: тізімнен блок таңдап қос." : !cta.length ? "Адам бұл экранда не істейтінін түсінбейді: іздеу де, басты батырма да жоқ."
        : top >= 320 ? `Телефонда басты әрекеттің үстіндегі блоктардың биіктігі ${top} px: ол айналдырмай көрінетін жерден төмен қалды.` : n === res.length ? "Қаңқа дайын: біреуге көрсетіп, басты әрекетті бірден таба ма, соны байқа." : "Басты әрекет бірден көрінеді. Қызыл ережені түзетсең, қаңқа дайын.";
      h.put("wire", { blocks: list, score: n });
      tried({ list, n });
      if (focusSel) { const f = root.querySelector(focusSel); if (f && !f.disabled) f.focus(); }
    };
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-add")) { const full = list.length >= 12; if (!full) list.push(root.querySelector("[name=add]").value); draw("", full ? [["Экранға ең көбі 12 блок сыяды", "Жаңасын қосу үшін алдымен біреуін алып таста."]] : []); return; }
      if (b.dataset.mv) { const i = +b.dataset.i, j = i + +b.dataset.mv; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; draw(`[data-i="${j}"][data-mv="${b.dataset.mv}"]`); return; }
      if (b.dataset.rm) { list.splice(+b.dataset.rm, 1); draw(); }
    });
    draw();
  };

  // ================================================================ 7. Job story
  T.jobs = (root, h) => {
    // Түбір мен зат есімнің жалғаулары: «батырмасын», «экранда», «мәзірден». «Хабарламады» - етістік, сондықтан ол сөзге «-ды» алынбайды
    const END = (dy) => `(?:лар|лер|дар|дер|тар|тер)?(?:ымыз|іміз|мыз|міз|ың|ің|ым|ім|сы|сі|м|ң|ы|і)?(?:ның|нің|дың|дің|тың|тің|ны|ні|ді|${dy ? "ды|" : ""}н|ға|ге|на|не|а|е|да|де|нда|нде|дан|ден|нан|нен|ндан|нден|мен|бен|сыз|сіз|дағы|дегі|ндағы|ндегі)?`;
    const B = "(?<![\\p{L}\\p{N}])", Z = "(?![\\p{L}\\p{N}])";
    const solRe = (w) => new RegExp(/^[a-z]+$/.test(w) ? `${B}${w}s?${Z}`
      // «қосымша сабақ» - сын есім: жалғаусыз тұрса, артынан әрекет сөзі не тыныс белгісі келгенде ғана бағдарлама
      : w === "қосымша" ? `${B}${w}(?:(?=\\p{L})${END(1)}${Z}|${Z}(?!\\s+(?!арқылы|ашып|жүкте|жаса|керек|болса)[\\p{L}\\p{N}]))`
        : `${B}${w}${END(w !== "хабарлама")}${Z}`, "u");
    const SOL = (h.DATA.sol || []).map((w) => w.toLowerCase()).filter((w, i, L) => !L.some((x) => x !== w && x.length > 4 && w.startsWith(x))).map(solRe);
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("w", "Қашан (жағдай)", "сабаққа реферат жазып отырғанда", "area")}${h.field("q", "Мен қалаймын (ниет)", "тақырыпқа сай кітаптың кітапханада бар-жоғын білгім келеді", "area")}
      ${h.field("s", "Сонда (нәтиже)", "үзілісте барып алып үлгеремін", "area")}<div class="mk-row"><button type="button" class="btn gold" data-add>Тізімге қосу</button> <button type="button" class="btn secondary" data-ex>Мысалды толтыру</button></div>${WARN}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-pitch" data-o hidden></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul><h3>Мен жинаған мақсаттар</h3><ol class="mk-tips" data-l></ol><p class="mk-note" data-e>Әзірге бос: үш job story жаз.</p></div></div>`;
    root.querySelectorAll("textarea").forEach((t) => { t.setAttribute("autocapitalize", "none"); });   // бөліктер сөйлемнің ортасында тұрады
    const st = h.get("jobs", null) || {}, saved = Array.isArray(st.list) ? st.list.filter((x) => typeof x === "string").slice(0, 10) : [];
    h.fillForm(root, st.draft && typeof st.draft === "object" ? st.draft : null);
    // «Қашан», «мен», «сонда» сөйлемде бар: оқушы оны қайта жазса, екі рет шықпайды; соңғы нүкте де біреу болады
    const LEAD = { w: /^қашан[\s,:-]+/iu, q: /^мен[\s,:-]+/iu, s: /^сонда[\s,:-]+/iu };
    const part = (v, k) => String(v[k] || "").replace(/\s+/g, " ").trim().replace(LEAD[k], "").replace(/[\s.,;!?…]+$/, "");
    const story = (v) => `Қашан ${part(v, "w") || "..."}, мен ${part(v, "q") || "..."}, сонда ${part(v, "s") ? part(v, "s") + "." : "..."}`;
    const len = (v) => ["w", "q", "s"].map((k) => h.words(part(v, k)));
    const hits = (v) => { const all = `${v.w} | ${v.q} | ${v.s}`.toLowerCase(); return SOL.map((re) => (re.exec(all) || [""])[0]).filter(Boolean); };
    const test = (v) => {
      const hit = hits(v), n = len(v);
      return [["Жағдай нақты (кемінде 3 сөз)", n[0] >= 3, "Қай жерде, қашан, не істеп отырғанда?", "w"], ["Ниет жазылған (кемінде 3 сөз)", n[1] >= 3, "Адам не білгісі не істегісі келеді?", "q"],
        ["Нәтиже жазылған (кемінде 3 сөз)", n[2] >= 3, "Сонда адамның өмірінде не жақсарады?", "s"], ["Шешім сөзі жоқ", !hit.length, `Шешімді кейін таңдаймыз. Мына сөздің орнына адамның өз ісін жаз: «${hit.join("», «")}».`, ["w", "q", "s"].find((k) => hits({ w: "", q: "", s: "", [k]: v[k] }).length)]];
    };
    const start = (t) => (/^қашан (.*?), мен (.*), сонда /.exec(t.toLowerCase()) || []).slice(1);   // [жағдай, ниет]: тек нәтижесі бөлек жұп екі ниет емес
    let slipped = false;
    const tried = h.tries(root, "jobs", [
      ["Мақсатыңа әдейі шешім сөзін қос, сосын сол ойды ол сөзсіз қайта жаз.", (x) => x.slipped && x.ok, "Сөз кетті, мақсат қалды: енді оған батырма да, адам да, қағаз тізім де жауап бола алады."],
      ["Үш бөлігі қосылып он екі сөзден аспайтын, төрт тексерістен де өтетін мақсат жаз.", (x) => x.ok && x.words <= 12, "Қысқа мақсат есте қалады. Ұзарып кетсе, ішінде екі бөлек мақсат жүрген болуы мүмкін."],
      ["Бір жағдайдан екі түрлі ниет шығарып, екеуін де тізімге қос.", (x) => x.list.some((a, i) => x.list.some((b, j) => i < j && start(a)[0] === start(b)[0] && start(a)[1] !== start(b)[1])), "Жағдай бірдей болса да, адамға әр сәтте басқа нәрсе керек: сұхбатта екеуін де сұрау керек."],
    ]);
    const draw = (bad) => {
      const v = h.readForm(root), any = [v.w, v.q, v.s].some((x) => x.trim()), res = test(v), ok = res.every((x) => x[1]), n = len(v);
      warn(root, Array.isArray(bad) ? bad : []);
      const o = root.querySelector("[data-o]"); o.hidden = !any; o.textContent = any ? story(v) : "";
      root.querySelector("[data-ex]").hidden = any;
      root.querySelector("[data-n]").textContent = !any ? "Үш бөлікті өз сөзіңмен толтыр не дайын мысалды аш: құрал оны төрт ережемен тексереді." : ok ? "Төрт ережеден де өтті: тізімге қосуға болады." : "Қызыл тармақтар түзелгенше, мақсат тізімге қосылмайды.";
      if (any) root.querySelector("[data-n]").textContent += ` Үш бөліктегі сөз саны: ${n[0] + n[1] + n[2]}.`;
      root.querySelector("[data-r]").innerHTML = any ? checks(h, res) : "";
      root.querySelector("[data-l]").innerHTML = saved.map((t, i) => `<li>${h.esc(t)} <button type="button" class="mk-x" data-rm="${i}" aria-label="${i + 1}-мақсатты өшіру">×</button></li>`).join("");
      root.querySelector("[data-e]").hidden = saved.length > 0;
      h.put("jobs", { list: saved, draft: { w: v.w, q: v.q, s: v.s } });
      if (!res[3][1] && n.every((x) => x >= 3)) slipped = true;
      tried({ ok, slipped, words: n[0] + n[1] + n[2], list: saved });
      return res;
    };
    root.addEventListener("input", draw);
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-ex")) {
        root.querySelectorAll("textarea").forEach((t) => { t.value = t.placeholder; });
        draw(); root.querySelector("[name=w]").focus(); return;
      }
      if (b.hasAttribute("data-add")) {
        const v = h.readForm(root), no = test(v).find((x) => !x[1]);
        if (no) { draw([["Тізімге әлі қосылмады", no[2]]]); root.querySelector(`[name=${no[3] || "w"}]`).focus(); return; }
        if (saved.length >= 10) { draw([["Тізімде 10 мақсат бар: одан көбі сыймайды", "Мәтінің орнында тұр. Маңызы азын өшіріп, қайта қос."]]); return; }
        if (saved.includes(story(v))) { draw([["Бұл мақсат тізімде бар", "Жағдайын не ниетін өзгертіп көр."]]); return; }
        saved.push(story(v));
        root.querySelectorAll("textarea").forEach((t) => { t.value = ""; });
        draw(); root.querySelector("[name=w]").focus(); return;
      }
      if (b.dataset.rm) { saved.splice(+b.dataset.rm, 1); draw(); }
    });
    draw();
  };

  // ================================================================ 8. Пайдаланушы жолы
  const FLOW_SAMPLE = "Кіру\nСынып таңдау\nІздеу\nСүзгі\nНәтиже\n? Кітап бар ма?\n- Иә → Кітап беті\n- Жоқ\nКітап беті\nКүн таңдау\nРастау\nХабар";
  const FLOW_MAX = 40, clip = (t, n) => (t.length > n ? t.slice(0, n - 1).trim() + "…" : t);
  function parseFlow(t) {
    const out = [];
    String(t || "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, FLOW_MAX).forEach((s) => {
      if (/^[-–—•]\s*/.test(s)) {
        const last = out[out.length - 1]; if (!last || last.k !== "d") return;
        const [lab, to] = s.replace(/^[-–—•]\s*/, "").split(/\s*(?:→|[-–—=]+>)\s*/);   // телефон «->»-ді «–>» қылып жіберуі мүмкін
        last.br.push({ lab: lab || "", to: (to || "").trim() });
      } else if (s.startsWith("?")) out.push({ k: "d", t: s.replace(/^\?\s*/, ""), br: [] });
      else out.push({ k: "s", t: s });
    });
    return out;
  }
  function flowSvg(F, h) {
    const W = 320;
    let y = 10, end = 0, g = "";
    F.forEach((n, i) => {
      const cy = y + 20;
      if (i) g += `<line x1="92" y1="${end}" x2="92" y2="${y}" class="ln"/>`;
      if (n.k === "s") g += `<rect x="8" y="${y}" width="168" height="40" rx="8"/><text x="92" y="${cy + 5}" text-anchor="middle">${h.esc(clip(n.t, 22))}</text>`;
      else {
        g += `<path d="M92 ${y - 2}L176 ${cy}L92 ${y + 42}L8 ${cy}Z" class="dm"/><text x="92" y="${cy + 5}" text-anchor="middle">${h.esc(clip(n.t, 18))}</text>`;
        n.br.forEach((b, j) => { const by = y + j * 22; g += `<line x1="176" y1="${cy}" x2="190" y2="${by + 10}" class="ln"/><text x="194" y="${by + 14}" class="br${b.to ? "" : " dead"}">${h.esc(clip(b.lab + (b.to ? " → " + b.to : " → ?"), 19))}</text>`; });
      }
      end = y + (n.k === "s" ? 40 : 42);
      y = Math.max(y + 54, n.k === "d" ? y + n.br.length * 22 + 8 : 0);   // тармағы көп шешім келесі қадамға мінгеспейді
    });
    return `<svg viewBox="0 0 ${W} ${Math.max(y, 60)}" width="100%" role="img" aria-label="Пайдаланушы жолының сызбасы, түйін саны: ${F.length}">${g}</svg>`;
  }
  T.flow = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Қадамдар (әр жолға біреу; «?» - шешім, «- Иә → ...» - тармақ, «→» орнына сызықша мен «&gt;» жазуға болады)</span><textarea name="t" rows="13" maxlength="2000" placeholder="Кіру&#10;Іздеу&#10;? Кітап бар ма?&#10;- Иә → Брондау&#10;- Жоқ → Кезекке тұру"></textarea></label>
      ${WARN}<div class="mk-row"><button type="button" class="btn secondary" data-sample>Дананың алғашқы жолы</button> <button type="button" class="btn secondary" data-back hidden>Өз мәтініме қайту</button></div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul><div class="mk-flow" data-o></div></div></div>`;
    const area = root.querySelector("[name=t]"), old = h.get("flow", null);
    area.value = old && typeof old.t === "string" ? old.t : FLOW_SAMPLE;   // алғаш ашқанда Дананың жолы тұрады: оны бірден қысқартып көруге болады
    let own = "";
    const tried = h.tries(root, "flow", [
      ["Сызбадағы әр шешімнің барлық тармағын аяқта: бірде-бір тұйық қалмасын.", (x) => x.dec > 0 && x.dead === 0 && x.steps > 1, "«Жоқ» деген жауап та жолдың бір бөлігі: адам енді не істерін сол жерден оқиды."],
      ["Жолды 5 қадамға дейін қысқарт, бірақ шешім нүктесі мен оның екі тармағы қалсын.", (x) => x.steps >= 3 && x.steps <= 5 && x.dec > 0 && x.dead === 0, "Жүйе өзі білетін не әдепкі мәнмен толтыратын қадам жоғалды, ал адамның мақсаты сол күйі қалды."],
      ["Кемінде екі шешімі бар, бірақ тұйығы жоқ, 7 қадамнан аспайтын жол сыз.", (x) => x.dec > 1 && x.dead === 0 && x.steps > 1 && x.steps <= 7, "Әр жаңа сұрақ кемінде екі жауап қосады: шешім көбейген сайын ойланатын соңы да көбейеді."],
    ]);
    const draw = () => {
      const text = area.value, L = text.split("\n").map((x) => x.trim()).filter(Boolean), bad = [];
      const F = parseFlow(text), steps = F.filter((n) => n.k === "s").length, dec = F.filter((n) => n.k === "d");
      const lone = L.slice(0, FLOW_MAX).filter((x) => /^[-–—•]/.test(x)).length - dec.reduce((a, d) => a + d.br.length, 0);
      if (L.length > FLOW_MAX) bad.push(["Сызбаға алғашқы 40 жол ғана алынды", "Ұзын жолды екі бөлек сызбаға бөл."]);
      if (L.slice(0, FLOW_MAX).some((x) => !/^[-–—•?]/.test(x) && /→|[-–—=]>/.test(x))) bad.push(["Бір жолда бірнеше қадам тұр", "Әр қадамды бөлек жолға жаз: құрал бір жолды бір қадам деп санайды."]);
      if (lone > 0) bad.push([`Сұрақсыз қалған тармақ саны: ${lone}`, "«- » жолы «?» белгісінен басталған сұрақтың астында тұруы керек."]);
      if (text.length >= 2000) bad.push(["Мәтін 2000 таңбаға толды", "Қадамның атын қысқарт: екі-үш сөз жетеді."]);
      warn(root, bad);
      const dead = dec.reduce((a, d) => a + d.br.filter((b) => !b.to).length + Math.max(0, 2 - d.br.length), 0);
      const open = dec.find((d) => d.br.length < 2 || d.br.some((b) => !b.to)), stop = open && open.br.find((b) => !b.to);
      root.querySelector("[data-s]").innerHTML = F.length ? `<b>${steps}</b> қадам, <b>${dec.length}</b> шешім, <b>${dead}</b> тұйық тармақ.` : "Қадамдарды жаз не үлгіні аш.";
      root.querySelector("[data-n]").textContent = !F.length ? "" : stop ? `«${clip(open.t, 60)}» сұрағында «${clip(stop.lab || "?", 40)}» деген адам әрі қарай не істерін білмейді.` : open ? `«${clip(open.t, 60)}» сұрағына кемінде екі жауап тармағын жаз.`
        : steps > 7 ? "Тұйық жоқ, бірақ жол ұзын: жүйе өзі білетін не әдепкі мәнмен толтыратын қадамды ізде." : dec.length ? "Жол қысқа әрі тұйықсыз: адам кез келген жауаптан кейін қайда барарын біледі." : "Жол түзу. Ойдағыдай болмай қалатын сәтті тауып, оған «?» белгісімен шешім қос.";
      root.querySelector("[data-r]").innerHTML = F.length ? checks(h, [
        ["Қадам саны 7-ден аспайды", steps <= 7, "Жүйе білетін не әдепкі мәнмен толтыруға болатын қадамды алып таста."],
        ["Әр шешімнің екі тармағы да аяқталады", dead === 0, "«- Жоқ → Кезекке тұру» сияқты, әр тармаққа келесі әрекетті жаз."],
        ["Жол сұрақпен үзілмей, қадаммен бітеді", F[F.length - 1].k === "s", "Соңғы жол адамға нәтижені көрсетсін, мысалы хабар."],
      ]) : "";
      root.querySelector("[data-o]").innerHTML = F.length ? flowSvg(F, h) : "";
      h.put("flow", { t: text.slice(0, 2000), steps, dec: dec.length, dead });
      tried({ steps, dec: dec.length, dead });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-sample]").addEventListener("click", () => {
      if (area.value.trim() && area.value !== FLOW_SAMPLE) { own = area.value; root.querySelector("[data-back]").hidden = false; }   // оқушының мәтіні жоғалмайды
      area.value = FLOW_SAMPLE; draw();
    });
    root.querySelector("[data-back]").addEventListener("click", (e) => { area.value = own; e.target.hidden = true; draw(); area.focus(); });
    draw();
  };

  // ================================================================ 9. Қолжетімділік аудиті
  T.a11y = (root, h) => {
    const I = h.DATA.items || [];
    root.innerHTML = `<div class="mk-grid2"><div><fieldset class="mk-cq mk-a11"><legend>Өз экраныңда тексер</legend>${I.map(([k, t]) => `<label><input type="checkbox" name="${k}"> ${h.esc(t)}</label>`).join("")}</fieldset>
      <div class="mk-row">${nf("tw", "Батырманың ені (px)", 32)}${nf("th", "Биіктігі (px)", 32)}${nf("tp", "Айналасындағы бос орын, padding (px)", 0)}</div>${WARN}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-t></p><div data-g></div><p class="mk-note">Ашық түсті жер - басылатын аумақ, қоюы - белгінің өзі. Үзік сызық - салыстыруға 44 × 44 px.</p><h3>Түзетулер</h3><ul class="mk-tips" data-f></ul></div></div>`;
    restore(root, h, plain(h.get("a11y", null)));
    const tried = calm(h.tries(root, "a11y", [
      ["Ені 80 px-тен асатын, бірақ WCAG 2.2 AA-дан өтпей қалатын батырма құр.", (x) => x.tw > 80 && x.mn < 24, "Саусақ нысананың тар жағынан мүлт кетеді, сондықтан енінің үлкені биіктігінің кішісін өтемейді."],
      ["Белгінің өзі 20 × 20 px болып қалсын, ал басылатын аумағын 44 px-ке жеткіз.", (x) => x.tw === 20 && x.th === 20 && x.mn >= 44, "Бос орын екі жақтан қосылады: әр шетіне 12 px берсең, аумақ 24 px-ке кеңейеді, ал сурет өзгермейді."],
      ["Дананың түзетуге дейінгі аудитін қалпына келтір: дәл төрт тармақ белгіленбей қалсын.", (x) => x.open.length === 4 && ["alt", "keyboard", "focus", "color"].every((k) => x.open.includes(k)), "Tab, фокус, сурет сипаттамасы, тек түспен берілген хабар: төртеуін де көзбен қарап отырып байқамайсың, тексеру керек."],
    ]));
    const draw = (e) => {
      const bad = [], z = limits(root, [["tw", "Батырманың ені", 32, 1, 400], ["th", "Биіктігі", 32, 1, 400], ["tp", "Бос орын", 0, 0, 100]], bad);
      warn(root, bad);
      const v = h.readForm(root), n = I.filter(([k]) => v[k]).length, aw = z.tw + 2 * z.tp, ah = z.th + 2 * z.tp, mn = Math.min(aw, ah);
      root.querySelector("[data-s]").innerHTML = `Аудит: <b>${n} / ${I.length}</b>`;
      root.querySelector("[data-t]").innerHTML = `Басылатын аумақ: <b>${dc(aw)} × ${dc(ah)} px</b>. ` + (mn >= 44 ? "Саусаққа ыңғайлы: екі жағы да 44 px-тен кем емес ✓" : mn >= 24 ? "WCAG 2.2 AA шегінен (24 px) өтеді, бірақ саусаққа 44 px жайлырақ." : "✗ Бір жағы 24 px-тен кіші. Батырманың айналасына бос орын қос.");
      const bw = Math.max(aw, 44) + 4, bh = Math.max(ah, 44) + 4, box = (w, x, o) => `<rect x="${(bw - w) / 2}" y="${(bh - x) / 2}" width="${w}" height="${x}" rx="${Math.min(8, w / 4, x / 4)}" ${o}/>`;
      root.querySelector("[data-g]").innerHTML = `<svg viewBox="0 0 ${bw} ${bh}" width="${bw}" height="${bh}" style="display:block;max-width:100%;max-height:260px;margin:4px 0 8px" role="img" aria-label="Басылатын аумақ ${dc(aw)} × ${dc(ah)} px, белгінің өзі ${dc(z.tw)} × ${dc(z.th)} px">`
        + box(aw, ah, 'fill="var(--a2)" fill-opacity=".28"') + box(z.tw, z.th, 'fill="var(--a2)"') + box(44, 44, 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 3"') + "</svg>";
      root.querySelector("[data-f]").innerHTML = I.filter(([k]) => !v[k]).map(([, t, f]) => `<li><b>${h.esc(t)}.</b> ${h.esc(f)}</li>`).join("") || "<li>Он тармақ та орындалды ✓</li>";
      h.put("a11y", Object.assign({}, v, { score: n, target: mn }));
      tried({ ...z, mn, open: I.map(([k]) => k).filter((k) => !v[k]) }, bad, e);
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 10. Эвристикалық бағалау
  const SEV = ["0 - мәселе емес", "1 - косметика", "2 - кіші", "3 - үлкен", "4 - апат"];
  T.heur = (root, h) => {
    const HH = h.DATA.h || [];
    root.innerHTML = `<p data-exb><button type="button" class="btn secondary" data-ex>Мысалды толтыру</button> <span class="mk-note">Дананың екі мәселесі өз эвристикасына түседі, қалғанын өзің жазасың.</span></p><div class="mk-heur">${HH.map(([k, t, en, q], i) => `<fieldset class="mk-hq"><legend>${i + 1}. ${h.esc(t)} <span lang="en">${h.esc(en)}</span></legend><p class="mk-note">${h.esc(q)}</p>
      <div class="mk-row">${h.field("n_" + k, "Мәселе (бос қалдыруға болады)", "", "area")}<label class="mk-f mk-f-s" style="flex-basis:190px"><span>Ауырлығы</span><select name="s_${k}">${SEV.map((s, j) => `<option value="${j}">${s}</option>`).join("")}</select></label></div></fieldset>`).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="Мәселелер ауырлығымен"><table class="mk-tab"><thead><tr><th scope="col">Ауырлығы</th><th scope="col">Эвристика</th><th scope="col">Мәселе</th></tr></thead><tbody data-t></tbody></table></div><p class="mk-note" data-n></p></div>`;
    h.fillForm(root, plain((h.get("heur", null) || {}).f));
    const EX = { status: ["Брондаудан кейін ешқандай хабар шықпайды: кітап брондалды ма, белгісіз", 4], prevention: ["«Кітапты жою» мен «Брондауды тоқтату» бір түсті, бір орында тұр", 3] };
    const tried = h.tries(root, "heur", [
      ["Бір апат пен кемінде бір косметиканы тауып, кестеде қалай тұрғанын қара.", (x) => x.cnt[3] === 1 && x.cnt[0] > 0, "Реті жазылған кезегімен емес, ауырлығымен құрылады: косметика қанша көп болса да, апат бірінші түзетіледі."],
      ["Кемінде үш мәселе жаз, бірақ біреуі де «үлкен» не «апат» болмасын.", (x) => x.n >= 3 && x.max <= 2, "Мұндай экранды шығара беруге болады: кіші мәселелер келесі жаңартудың жоспарына кіреді."],
      ["Кемінде бес мәселе жина, бірақ ауырлығы 3-4 болатыны біреу не екеу ғана болсын.", (x) => x.n >= 5 && x.cnt[2] + x.cnt[3] >= 1 && x.cnt[2] + x.cnt[3] <= 2, "Бәрі «апат» болса, баға ештеңе айтпайды: алдымен нені түзету керегі тек айырма болғанда көрінеді."],
    ]);
    const draw = () => {
      const v = h.readForm(root), typed = HH.filter(([k]) => String(v["n_" + k] || "").trim()).length, blank = HH.filter(([k]) => +v["s_" + k] > 0 && !String(v["n_" + k] || "").trim()).length;
      root.querySelector("[data-exb]").hidden = typed > 0;
      const L = HH.map(([k, t]) => ({ t, s: +v["s_" + k] || 0, n: String(v["n_" + k] || "").trim() })).filter((x) => x.n && x.s > 0).sort((a, b) => b.s - a.s);
      const cnt = [1, 2, 3, 4].map((s) => L.filter((x) => x.s === s).length), mx = L.length ? L[0].s : 0;
      root.querySelector("[data-s]").innerHTML = `<b>${L.length}</b> мәселе: апат ${cnt[3]}, үлкен ${cnt[2]}, кіші ${cnt[1]}, косметика ${cnt[0]}.`;
      root.querySelector("[data-t]").innerHTML = L.map((x) => `<tr><td class="${x.s >= 3 ? "is-no" : ""}">${x.s}</td><th scope="row">${h.esc(x.t)}</th><td>${h.esc(x.n)}</td></tr>`).join("") || `<tr><td colspan="3">Мәселені жазып, ауырлығын таңда.</td></tr>`;
      root.querySelector("[data-n]").textContent = mx >= 3 ? `Алдымен ауырлығы 3-4 мәселені түзет (${cnt[2] + cnt[3]}), сосын қайта тексер.` : L.length ? "Ауыр мәселе жоқ: кіші мәселелерді жоспарға қос." : "Бір экранды ашып, он сұраққа бір-бірден жауап бер: күмән тудырғанын жаз.";
      if (typed > L.length) root.querySelector("[data-n]").textContent += ` Ауырлығы 0 болғандықтан кестеге кірмеген жазба: ${typed - L.length}.`;
      if (blank) root.querySelector("[data-n]").textContent += ` Ауырлығы таңдалып, мәселесі жазылмаған эвристика: ${blank}.`;
      h.put("heur", { f: v, n: L.length, max: mx });
      tried({ n: L.length, max: mx, cnt });
    };
    root.querySelector("[data-ex]").addEventListener("click", () => {
      Object.entries(EX).forEach(([k, [t, sv]]) => { const f = root.querySelector(`[name="n_${k}"]`); if (f) { f.value = t; root.querySelector(`[name="s_${k}"]`).value = sv; } });
      draw(); const f = root.querySelector("[name=n_status]"); if (f) f.focus();
    });
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 11. Юзабилити-тест және SUS
  const susScore = (a) => (a.length === 10 && a.every((x) => x >= 1 && x <= 5) ? 2.5 * a.reduce((s, x, i) => s + (i % 2 === 0 ? x - 1 : 5 - x), 0) : null);
  T.sus = (root, h) => {
    const Q = h.DATA.q || [];
    const st = h.get("sus", null) || {};
    let np = clamp(Math.round(num(st.np, 3)), 1, 8);
    const tasks = ["Кітапты табу", "Кітапты брондау", "Мерзімді ұзарту"].map((t, i) => (Array.isArray(st.tasks) && typeof st.tasks[i] === "string" ? st.tasks[i].slice(0, 80) : t));
    const okm = Array.isArray(st.ok) ? st.ok : [], ans = Array.isArray(st.a) ? st.a : [];
    // Сабақтың мысалы: бес сыныптас, іздеу 5 / 5, брондау 4 / 5, ұзарту 2 / 5, орташасы 71 (әр адамның бағалары үлгі үшін құрастырылған)
    const EX = { a: ["5251425243", "4252424242", "4242434242", "4242334243", "3343334333"], ok: ["111", "111", "110", "110", "100"] };
    const tried = h.tries(root, "sus", [
      ["Бір қатысушы он тұжырымның бәріне бірдей баға қойсын. Балы қанша болады?", (x) => x.a.some((r) => r.length === 10 && r[0] && r.every((v) => v === r[0])), "Бәріне 1 қойса да, 5 қойса да - 50: оң тұжырым не қосса, теріс тұжырым соны шегереді. Ойланбай толтырғанды осылай байқайсың."],
      ["Үш тапсырманы да бәрі орындаған, бірақ орташа SUS 50-ден төмен болатын нәтиже құр.", (x) => x.avg !== null && x.avg < 50 && x.ok.length > 0 && x.ok.every((r) => r.every(Boolean)), "Адам тапсырманы бітірсе де, қиналып бітіруі мүмкін. Сондықтан орындалуы мен пікірі бөлек өлшенеді."],
      ["Орташа SUS 68-ден жоғары болсын, бірақ бір қатысушының балы 50-ге де жетпесін.", (x) => x.avg > 68 && x.sc.some((s) => s !== null && s < 50), "Жақсы орташаның артында қиналған адам жасырынып қалады: оның қай жерде тоқтағанын бөлек қара."],
    ]);
    let bad = [];
    const render = () => {
      root.innerHTML = `<div class="mk-row"><label class="mk-f mk-f-s"><span>Қатысушы саны (1-8)</span><input type="text" inputmode="numeric" name="np" value="${np}" autocomplete="off"></label><p class="mk-f mk-f-b" data-exb><button type="button" class="btn secondary" data-ex>Мысалды толтыру</button></p></div>${WARN}
        <h3>Тапсырмалар</h3><div class="mk-tw" tabindex="0" role="region" aria-label="Тапсырмалардың орындалуы"><table class="mk-tab mk-sus"><thead><tr><th scope="col">Тапсырма</th>${Array.from({ length: np }, (_, p) => `<th scope="col">Қ${p + 1}</th>`).join("")}<th scope="col">Орындалды</th></tr></thead>
        <tbody>${tasks.map((t, i) => `<tr><th scope="row"><input name="t${i}" maxlength="80" value="${h.esc(t)}" aria-label="${i + 1}-тапсырманың аты"></th>${Array.from({ length: np }, (_, p) => `<td><input type="checkbox" data-ok="${p}-${i}" aria-label="Қатысушы ${p + 1}: ${h.esc(t)}"${(okm[p] || [])[i] ? " checked" : ""}></td>`).join("")}<td data-tr="${i}"></td></tr>`).join("")}</tbody></table></div>
        <h3>SUS сауалнамасы (1 - мүлде келіспеймін, 5 - толық келісемін)</h3><div class="mk-tw" tabindex="0" role="region" aria-label="SUS жауаптары"><table class="mk-tab mk-sus"><thead><tr><th scope="col">Тұжырым</th>${Array.from({ length: np }, (_, p) => `<th scope="col">Қ${p + 1}</th>`).join("")}</tr></thead>
        <tbody>${Q.map(([en, kk], qi) => `<tr><th scope="row" style="white-space:normal;min-width:9rem"><span lang="en" style="min-width:0">${qi + 1}. ${h.esc(en)}</span><small>${h.esc(kk)}</small></th>${Array.from({ length: np }, (_, p) => `<td><select data-a="${p}-${qi}" aria-label="Қатысушы ${p + 1}, ${qi + 1}-сұрақ"><option value="">-</option>${[1, 2, 3, 4, 5].map((x) => `<option${(ans[p] || [])[qi] === x ? " selected" : ""}>${x}</option>`).join("")}</select></td>`).join("")}</tr>`).join("")}
        <tr><th scope="row">SUS балы</th>${Array.from({ length: np }, (_, p) => `<td data-sc="${p}"></td>`).join("")}</tr></tbody></table></div>
        <div class="mk-out" style="margin-top:16px" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-n></p></div>`;
      warn(root, bad);
      calc();
    };
    const calc = () => {
      for (let p = 0; p < np; p++) {
        okm[p] = [0, 1, 2].map((i) => { const c = root.querySelector(`[data-ok="${p}-${i}"]`); return !!(c && c.checked); });
        ans[p] = Q.map((_, qi) => { const s = root.querySelector(`[data-a="${p}-${qi}"]`); return s && s.value ? +s.value : 0; });
      }
      tasks.forEach((_, i) => { const t = root.querySelector(`[name=t${i}]`); if (t) tasks[i] = t.value.slice(0, 80); root.querySelectorAll(`[data-ok$="-${i}"]`).forEach((c) => { c.setAttribute("aria-label", `Қатысушы ${+c.dataset.ok.split("-")[0] + 1}: ${tasks[i]}`); }); });
      const sc = ans.slice(0, np).map(susScore);
      sc.forEach((s, p) => { root.querySelector(`[data-sc="${p}"]`).textContent = s === null ? "-" : dc(s); });
      tasks.forEach((_, i) => { const n = okm.slice(0, np).filter((r) => r[i]).length; root.querySelector(`[data-tr="${i}"]`).textContent = `${n} / ${np}`; });
      const done = sc.filter((s) => s !== null), avg = done.length ? done.reduce((a, b) => a + b, 0) / done.length : 0;
      root.querySelector("[data-s]").innerHTML = done.length ? `Орташа SUS: <b>${dc(avg)}</b> (${done.length} адам)` : "Кемінде бір қатысушының он жауабын толтыр.";
      const rows = ans.slice(0, np), half = rows.filter((r) => r.some(Boolean) && !r.every(Boolean)).length, by = tasks.map((_, i) => okm.slice(0, np).filter((r) => r[i]).length), low = Math.min(...by), least = tasks.filter((_, i) => by[i] === low).map((t) => `«${t.trim() || "аты жоқ"}»`).join(", "), marked = by.some(Boolean);
      root.querySelector("[data-exb]").hidden = rows.some((r) => r.some(Boolean)) || marked;
      root.querySelector("[data-n]").textContent = (!done.length ? "" : avg > 68 ? "Әдебиетте жиі келтірілетін орташа деңгейден (шамамен 68) жоғары." : avg === 68 ? "Әдебиетте жиі келтірілетін орташа деңгеймен (шамамен 68) бірдей." : "Жиі келтірілетін орташа деңгейден (шамамен 68) төмен: " + (marked && low < np ? "ең аз орындалған тапсырмадан бастап түзет." : "қай тұжырымға ең нашар баға қойылғанын қара."))
        + (!done.length ? "" : !marked ? " Тапсырмалардың орындалуын да белгіле." : low < np ? ` Ең аз орындалғаны: ${least} (${low}\u00a0/\u00a0${np}).` : "") + (half ? ` Он жауабы толмағандықтан есепке кірмеген қатысушы: ${half}.` : "");
      h.put("sus", { np, tasks, ok: okm.slice(0, np), a: ans.slice(0, np), n: done.length, avg: +avg.toFixed(1) });
      tried({ a: rows, ok: okm.slice(0, np), sc, avg: done.length ? avg : null });
    };
    root.addEventListener("change", (e) => {
      if (!e.target.isConnected) return;   // innerHTML ауысқанда алынған өріс те change жібереді
      if (e.target.name === "np") {
        const raw = strict(e.target.value), v = isFinite(raw) ? clamp(Math.round(raw), 1, 8) : np;
        bad = raw === v ? [] : [["Қатысушы саны: 1-8 арасындағы бүтін сан керек", `Есепке алынған мән: ${v}.`]];
        if (v === np) { e.target.value = v; warn(root, bad); return; }
        calc(); np = v; render(); const f = root.querySelector("[name=np]"); if (f) f.focus(); return;
      }
      calc();
    });
    root.addEventListener("input", (e) => { if (e.target.name && /^t\d$/.test(e.target.name)) calc(); });
    root.addEventListener("click", (e) => {
      if (!e.target.closest("[data-ex]")) return;
      np = EX.a.length; bad = [];
      EX.a.forEach((r, p) => { ans[p] = [...r].map(Number); okm[p] = [...EX.ok[p]].map((x) => x === "1"); });
      render(); const f = root.querySelector("[name=np]"); if (f) f.focus();
    });
    render();
  };

  // ================================================================ 12. Токендер экспорты
  T.tokens = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Токендердің префиксі (латынша)</span><input name="pre" value="ks" maxlength="12" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
      <div class="mk-row">${cf("pr", "Негізгі түс токені", "#0369a1")}</div>${WARN}<p class="mk-note" data-n></p><p data-resb hidden><button type="button" class="btn secondary" data-reset>Палитраның түсіне қайтару</button></p>
      <ul class="mk-res" data-src></ul><div class="mk-tk-prev" data-p></div></div>
      <div class="mk-out"><h3>CSS айнымалылары</h3><pre class="mk-pre" tabindex="0" aria-label="CSS айнымалылары" data-css></pre><div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div>
      <h3 style="margin-top:18px">JSON токендері</h3><pre class="mk-pre" tabindex="0" aria-label="JSON токендері" data-json></pre><div class="mk-row"><button type="button" class="btn secondary" data-copyj>Көшіру</button></div></div></div>`;
    const pal = h.get("palette", null), ty = h.get("type", null), gr = h.get("grid", null), old = h.get("tokens", null) || {};
    const okP = !!(pal && pal.roles && HEX.test(pal.roles.primary)), okT = !!(ty && ty.sizes && num(ty.sizes.body, 0) > 0), okG = !!(gr && num(gr.c, 0) > 0 && gr.ok !== false);
    const D0 = roles("#0369a1", "comp").r, P0 = Object.fromEntries(Object.keys(D0).map((k) => [k, okP ? okHex(pal.roles[k], D0[k]) : D0[k]])), main = okHex(P0.primary, "#0369a1");
    h.fillForm(root, { pre: typeof old.pre === "string" && old.pre ? old.pre : "ks", pr: okHex(old.pr, main) });
    let css = "", json = "";
    const tried = calm(h.tries(root, "tokens", [
      ["Әр айнымалы өз жобаңның атынан басталатындай қыл.", (x) => x.pre !== "ks" && /[a-z].*[a-z0-9]/.test(x.pre), "Префикс екі жобаның токендерін шатастырмайды: бір бетте екеуінің де --color-text айнымалысы болуы мүмкін."],
      ["Бір ғана токенді ауыстырып, батырманың жазуын AA-дан өтпейтін қылып бүлдір.", (x) => x.own && x.r < 4.5, "Токен жақсы шешімді де, қатені де бүкіл өнімге бірден таратады: сондықтан ауыстырған сайын контраст қайта тексеріледі."],
      ["Мектептің түсі - жасыл. Негізгі токенді соған ауыстыр, бірақ батырмадағы ақ жазу AA-дан өтсін.", (x) => x.own && x.r >= 4.5 && x.hsl[0] >= 85 && x.hsl[0] <= 165 && x.hsl[1] > 25 && x.hsl[2] >= 12, "CSS-те бір-ақ жол өзгерді, ал батырма жаңа түске көшті. Жасылдың ашық реңктері ақ жазуға жарамайды."],
    ]));
    const draw = (e) => {
      const bad = []; hexes(root, bad);
      const f = h.readForm(root), pr = okHex(f.pr, main), own = pr !== main, P = Object.assign({}, P0, { primary: pr }), r = ratio("#ffffff", pr);
      const S = Object.fromEntries(Object.entries(sizes(16, 1.25)).map(([k, x]) => [k, okT ? num(ty.sizes[k], x) : x]));
      const G = okG ? gr : { w: 1200, c: 12, g: 24 };
      const typed = String(f.pre || "").trim(), pre = typed.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 12) || "ks";
      if (pre !== typed.toLowerCase()) bad.push([typed ? "Префикске тек a-z, 0-9 және сызықша жарайды" : "Префикс бос", `Есепке алынғаны: ${pre}.`]);
      warn(root, bad);
      root.querySelector("[data-n]").textContent = `Батырмадағы ақ жазудың контрасты ${r2(r)}:1. ` + (r >= 4.5 ? own ? "Бір токен ауысты, AA сақталды: қалған айнымалыға тиіскен жоқсың." : "AA-дан өтеді. Осы бір токенді ауыстырып, төмендегі батырмаға қара." : "AA-дан өтпейді: бір токеннің қатесі ол қолданылған әр батырмаға тарайды.");
      root.querySelector("[data-resb]").hidden = !own;
      const col = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, okHex(c, "#000000")]));
      const fs = Object.fromEntries(Object.entries(S).map(([k, x]) => [k, clamp(Math.round(num(x, 16)), 8, 120)]));
      const sp = Object.fromEntries(SPACE.map((x, i) => [String(i + 1), x]));
      css = `:root {\n${Object.entries(col).map(([k, c]) => `  --${pre}-color-${k}: ${c};`).join("\n")}\n${Object.entries(fs).map(([k, x]) => `  --${pre}-font-${k}: ${x}px;`).join("\n")}\n`
        + `${Object.entries(sp).map(([k, x]) => `  --${pre}-space-${k}: ${x}px;`).join("\n")}\n  --${pre}-container: ${num(G.w, 1200)}px;\n  --${pre}-columns: ${num(G.c, 12)};\n  --${pre}-gutter: ${num(G.g, 24)}px;\n  --${pre}-radius: 8px;\n}`;
      json = JSON.stringify({
        color: Object.fromEntries(Object.entries(col).map(([k, c]) => [k, { $type: "color", $value: c }])),
        font: Object.fromEntries(Object.entries(fs).map(([k, x]) => [k, { $type: "dimension", $value: `${x}px` }])),
        space: Object.fromEntries(Object.entries(sp).map(([k, x]) => [k, { $type: "dimension", $value: `${x}px` }])),
        grid: { container: { $type: "dimension", $value: `${num(G.w, 1200)}px` }, columns: { $type: "number", $value: num(G.c, 12) }, gutter: { $type: "dimension", $value: `${num(G.g, 24)}px` } },
      }, null, 2);
      root.querySelector("[data-css]").textContent = css;
      root.querySelector("[data-json]").textContent = json;
      const src = [["Палитра 3-сабақтан", okP, "3-сабақтың құралында палитраңды құр: әзірге үлгі түстер тұр."], ["Қаріп шкаласы 4-сабақтан", okT, "4-сабақта шкалаңды құр: әзірге 16 px пен 1,25."], ["Тор 5-сабақтан", okG, gr && gr.ok === false ? "Торыңда бағанға орын қалмаған: 5-сабаққа қайтып, аралықты азайт." : "5-сабақта торыңды есепте: әзірге 12 баған."]];
      root.querySelector("[data-src]").innerHTML = checks(h, src);
      const VN = { primary: "--tp", bg: "--tbg", surface: "--tsf", text: "--ttx", accent: "--tac" };
      const vars = Object.entries(col).map(([k, c]) => `${VN[k] || "--tx"}:${c}`).join(";") + `;--tfb:${fs.body}px;--tfh:${fs.h3}px`;
      root.querySelector("[data-p]").innerHTML = `<div class="mk-tk" style="${vars}"><p class="mk-tk-h">Физика, 10-сынып</p><p class="mk-tk-t">Кітапханада 3 дана бар. 14 күнге алуға болады.</p>
        <span class="mk-tk-in">Сыныбың: 10 «Ә»</span><span class="mk-tk-b">Брондау</span><span class="mk-tk-a">Жаңа</span></div>`;
      h.put("tokens", Object.assign({ pre, ok: src.every((x) => x[1]) }, own ? { pr } : {}));
      tried({ pre, own, r, hsl: toHsl(pr) }, bad, e);
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    hexBlur(root, draw);
    root.querySelector("[data-reset]").addEventListener("click", () => { root.querySelector("[name=pr]").value = main; draw(); root.querySelector("[name=pr]").focus(); });
    h.copyBtn(root.querySelector("[data-copy]"), () => css);
    h.copyBtn(root.querySelector("[data-copyj]"), () => json);
    draw();
  };

  // ================================================================ «Портфолиоға дайын дизайн пакеті»
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    contrast: (s) => !!(s.contrast || {}).pass,
    palette: (s) => !!(s.palette || {}).ok,
    type: (s) => !!(s.type || {}).ok,
    heur: (s) => ((s.heur || {}).n || 0) >= 5,
    sus: (s) => ((s.sus || {}).n || 0) >= 3,
    tokens: (s) => !!(s.tokens || {}).ok,
  });
  window.AO17Design = { ratio, nearest, toHsl, fromHsl, susScore, parseFlow };   // тесттер үшін
})();
