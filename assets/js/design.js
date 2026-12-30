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
  const r2 = (r) => (Math.floor(r * 100) / 100).toFixed(2).replace(".", ",");   // WCAG: дөңгелектеп өткізуге болмайды, сондықтан төмен қарай
  const dc = (x) => String(+x.toFixed(1)).replace(".", ",");   // оқырманға шығатын бөлшек: үтірмен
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
  function ornSvg(v, size) {
    const n = clamp(Math.round(num(v.n, 4)), 2, 12), sw = clamp(num(v.sw, 4), 1, 10), [d, closed] = SHP[v.shape] || SHP.muyiz;
    const fg = okHex(v.fg, "#be185d"), bg = okHex(v.bg, "#fff7ed");
    let g = "";
    for (let i = 0; i < n; i++) {
      const a = +(360 / n * i).toFixed(3);
      g += `<path d="${d}" transform="rotate(${a})"/>`;
      if (v.mir) g += `<path d="${d}" transform="rotate(${a}) scale(-1 1)"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="${size}" height="${size}" role="img" aria-label="Ою: ${n} рет айналмалы симметрия">`
      + `<rect x="-100" y="-100" width="200" height="200" fill="${bg}"/><g fill="${fg}" fill-opacity="${closed ? 0.28 : 0}" stroke="${fg}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${g}<circle r="9" fill-opacity="1"/></g></svg>`;
  }
  T.ornament = (root, h) => {
    const S = h.DATA.shapes || [];
    root.innerHTML = `<div class="mk-grid2"><div>
      <label class="mk-f"><span>Пішін</span><select name="shape">${S.map(([k, t]) => `<option value="${k}">${h.esc(t)}</option>`).join("")}</select></label>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Айналу саны (2-12)</span><input type="number" name="n" min="2" max="12" value="4"></label>
      <label class="mk-f mk-f-s"><span>Сызық жуандығы</span><input type="number" name="sw" min="1" max="10" value="4"></label></div>
      <label class="mk-chk"><input type="checkbox" name="mir" checked> Айналық симметрия (әр пішіннің айнадағы жұбы)</label>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Пішіннің түсі</span><input type="color" name="fg" value="#be185d"></label>
      <label class="mk-f mk-f-s"><span>Фон</span><input type="color" name="bg" value="#fff7ed"></label></div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-orn" data-o></div><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul>
      <p class="mk-orn-s"><span data-small></span> 32 пиксельде осылай көрінеді</p>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    h.fillForm(root, h.get("ornament", null));
    const draw = () => {
      const v = h.readForm(root), n = clamp(Math.round(num(v.n, 4)), 2, 12), sw = num(v.sw, 4);
      const fg = okHex(v.fg, "#be185d"), bg = okHex(v.bg, "#fff7ed"), cr = ratio(fg, bg);
      root.querySelector("[data-o]").innerHTML = ornSvg(v, 240);
      root.querySelector("[data-small]").innerHTML = ornSvg(v, 32);
      root.querySelector("[data-s]").innerHTML = `Айналмалы симметрия: <b>${n}</b> рет, әр бұрылыс <b>${dc(360 / n)}°</b>. Элемент саны: <b>${n * (v.mir ? 2 : 1)}</b>.`;
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Пішін мен фонның контрасты кемінде 3:1 (" + r2(cr) + ":1)", cr >= 3, "Графикалық белгіге 3:1 керек: түстердің біреуін қоюлат не ашықтат."],
        ["Сызық 32 пиксельде жоғалмайды", sw >= 3, "Кішкентай өлшемде жіңішке сызық көрінбейді: жуандығын кемінде 3 қой."],
        ["Айналу саны тым көп емес", n <= 8, "8-ден көп қайталанса, кіші өлшемде пішін бір дақ болып көрінеді."],
      ]);
      h.put("ornament", { shape: v.shape, n, sw, mir: !!v.mir, fg, bg });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => ornSvg(h.readForm(root), 240));
    draw();
  };

  // ================================================================ 2. Контраст тексерушісі
  T.contrast = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Мәтіннің түсі</span><input type="color" name="fg" value="#ffffff"></label>
      <label class="mk-f mk-f-s"><span>Фонның түсі</span><input type="color" name="bg" value="#38bdf8"></label></div>
      <div class="mk-cprev" data-p></div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="WCAG деңгейлерінің кестесі"><table class="mk-tab"><thead><tr><th scope="col">Деңгей</th><th scope="col">Шек</th><th scope="col">Нәтиже</th></tr></thead><tbody data-t></tbody></table></div>
      <div data-fix></div></div></div>`;
    h.fillForm(root, h.get("contrast", null));
    const LV = [["AA, кәдімгі мәтін", 4.5], ["AA, ірі мәтін", 3], ["AAA, кәдімгі мәтін", 7], ["AAA, ірі мәтін", 4.5], ["Белгі мен өріс жиегі", 3]];
    const draw = () => {
      const v = h.readForm(root), fg = okHex(v.fg, "#ffffff"), bg = okHex(v.bg, "#38bdf8"), r = ratio(fg, bg), pass = r >= 4.5;
      // Мысал әдейі SVG: нашар контрастты көрсету оның мақсаты, ал экран оқу құралына мәтін aria-label-мен беріледі
      root.querySelector("[data-p]").innerHTML = `<svg viewBox="0 0 320 100" width="100%" role="img" aria-label="Мысал: ${fg} мәтін ${bg} фонда, контраст ${r2(r)}:1">`
        + `<rect width="320" height="100" rx="14" fill="${bg}"/><text x="20" y="44" fill="${fg}" font-size="25" font-weight="700">Кітапты брондау</text>`
        + `<text x="20" y="76" fill="${fg}" font-size="15">14 күнге алуға болады.</text></svg>`;
      root.querySelector("[data-s]").innerHTML = `Контраст: <b>${r2(r)}:1</b>`;
      root.querySelector("[data-t]").innerHTML = LV.map(([t, m]) => `<tr><th scope="row">${t}</th><td>${dc(m)}:1</td><td class="${r >= m ? "is-ok" : "is-no"}">${r >= m ? "✓ өтеді" : "✗ өтпейді"}</td></tr>`).join("");
      const fx = root.querySelector("[data-fix]");
      if (pass) fx.innerHTML = `<p class="mk-note">Кәдімгі мәтін AA-дан өтеді.</p>`;
      else {
        const a = nearest(fg, bg, 4.5), b = nearest(bg, fg, 4.5);
        fx.innerHTML = `<h3>Ең жақын түзету (AA)</h3><ul class="mk-tips">${a ? `<li>Мәтінді өзгертсең: <span class="mk-sw" style="background:${a}"></span><code>${a}</code> (${r2(ratio(a, bg))}:1) <button type="button" class="mk-link" data-use="fg" data-c="${a}">Қолдану</button></li>` : ""}
          ${b ? `<li>Фонды өзгертсең: <span class="mk-sw" style="background:${b}"></span><code>${b}</code> (${r2(ratio(fg, b))}:1) <button type="button" class="mk-link" data-use="bg" data-c="${b}">Қолдану</button></li>` : ""}</ul>`;
      }
      h.put("contrast", { fg, bg, ratio: +r.toFixed(2), pass });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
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
    const [hh, s0] = toHsl(base), s = Math.max(s0, 35), hs = (HARM[harm] || HARM.mono).map((d) => hh + d);
    const sc = hs.map((x) => scale(x, s)), t = (i, k) => sc[i].find((x) => x[0] === k)[1];
    const primary = [600, 700, 800, 900].map((k) => t(0, k)).find((c) => ratio("#ffffff", c) >= 4.5) || t(0, 900);
    const ai = sc.length > 1 ? 1 : 0;
    return { sc, hs, r: { primary, bg: t(0, 50), surface: "#ffffff", text: t(0, 900), accent: t(ai, ai ? 300 : 200) } };
  }
  T.palette = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row"><label class="mk-f mk-f-s"><span>Негізгі түс</span><input type="color" name="base" value="#0369a1"></label>
      <label class="mk-f"><span>Үйлесім</span><select name="harm"><option value="mono">Монохром</option><option value="analog">Аналогтық</option><option value="comp">Комплементар</option><option value="triad">Триада</option></select></label></div>
      <div data-sc></div></div>
      <div class="mk-out" aria-live="polite"><h3>Бес рөл</h3><ul class="mk-roles" data-ro></ul><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul>
      <div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    h.fillForm(root, h.get("palette", null));
    const NM = { primary: "Негізгі", bg: "Фон", surface: "Карточка фоны", text: "Мәтін", accent: "Екпін" };
    const css = (r) => `:root {\n${Object.keys(NM).map((k) => `  --color-${k}: ${r[k]};`).join("\n")}\n}`;
    let cur = null;
    const draw = () => {
      const v = h.readForm(root), base = okHex(v.base, "#0369a1"), P = roles(base, v.harm), r = P.r; cur = r;
      root.querySelector("[data-sc]").innerHTML = P.sc.map((row, i) => `<p class="mk-tone-h">${i ? "Үйлесімді түс" : "Негізгі түс"}: ${Math.round(((P.hs[i] % 360) + 360) % 360)}°</p>
        <ol class="mk-tones">${row.map(([k, c]) => `<li style="background:${c};color:${ratio(c, "#ffffff") >= ratio(c, "#000000") ? "#fff" : "#000"}"><b>${k}</b><span>${c}</span></li>`).join("")}</ol>`).join("");
      root.querySelector("[data-ro]").innerHTML = Object.keys(NM).map((k) => `<li><span class="mk-sw" style="background:${r[k]}"></span><b>${NM[k]}</b> <code>${r[k]}</code></li>`).join("");
      const pairs = [["Мәтін фонда", r.text, r.bg], ["Мәтін карточка фонында", r.text, r.surface], ["Ақ мәтін негізгі батырмада", "#ffffff", r.primary],
        ["Негізгі түс (сілтеме) фонда", r.primary, r.bg], ["Мәтін екпін түсінде", r.text, r.accent]];
      const res = pairs.map(([t, a, b]) => [`${t}: ${r2(ratio(a, b))}:1`, ratio(a, b) >= 4.5, "AA-ға 4,5:1 керек: негізгі түсті өзгерт не үйлесімді ауыстыр."]);
      const n = res.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${res.length}</b> жұп AA-дан өтеді.`;
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("palette", { base, harm: v.harm || "mono", roles: r, ok: n === res.length });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => css(cur || {}));
    draw();
  };

  // ================================================================ 4. Қаріп шкаласы
  const LEVELS = [["small", "Кіші мәтін", -1], ["body", "Мәтін", 0], ["h4", "Ішкі тақырып", 1], ["h3", "Тақырып 3", 2], ["h2", "Тақырып 2", 3], ["h1", "Басты тақырып", 4]];
  const sizes = (b, q) => Object.fromEntries(LEVELS.map(([k, , p]) => [k, Math.round(b * Math.pow(q, p))]));
  T.type = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row"><label class="mk-f mk-f-s"><span>Негіз (px)</span><input type="number" name="base" min="12" max="24" value="16"></label>
      <label class="mk-f"><span>Қатынас</span><select name="ratio">${[["1.125", "1,125 (кіші секунда)"], ["1.2", "1,2 (кіші терция)"], ["1.25", "1,25 (үлкен терция)"], ["1.333", "1,333 (кварта)"], ["1.5", "1,5 (квинта)"], ["1.618", "1,618 (алтын қима)"]]
        .map(([k, t]) => `<option value="${k}"${k === "1.25" ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="mk-f mk-f-s"><span>Мәтін блогының ені (px)</span><input type="number" name="width" min="200" max="1600" value="720"></label></div>
      <div class="mk-tsc" data-p></div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-tw" tabindex="0" role="region" aria-label="Қаріп деңгейлері"><table class="mk-tab"><thead><tr><th scope="col">Деңгей</th><th scope="col">Өлшем</th><th scope="col">Жол аралығы</th></tr></thead><tbody data-t></tbody></table></div>
      <p class="mk-score" data-s></p><ul class="mk-res" data-r></ul><pre class="mk-pre" tabindex="0" aria-label="CSS" data-css></pre><div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div></div></div>`;
    h.fillForm(root, h.get("type", null));
    let css = "";
    const draw = () => {
      const v = h.readForm(root), b = clamp(num(v.base, 16), 10, 32), q = clamp(num(v.ratio, 1.25), 1.05, 2), w = clamp(num(v.width, 720), 100, 3000);
      const sz = sizes(b, q), cpl = Math.round(w / (b * 0.5)), ok = cpl >= 45 && cpl <= 75;
      const lh = (k) => (k === "body" || k === "small" ? 1.5 : k === "h4" ? 1.3 : 1.2);
      root.querySelector("[data-t]").innerHTML = LEVELS.slice().reverse().map(([k, t]) => `<tr><th scope="row">${t}</th><td>${sz[k]} px</td><td>${dc(lh(k))}</td></tr>`).join("");
      root.querySelector("[data-p]").innerHTML = LEVELS.slice().reverse().map(([k, t]) => `<p style="font-size:${sz[k]}px;line-height:${lh(k)}"><span>${sz[k]}</span> ${k === "body" || k === "small" ? "Қазақ әріптері: ә ғ қ ң ө ұ ү һ і" : t}</p>`).join("");
      root.querySelector("[data-s]").innerHTML = `Жолға шамамен <b>${cpl}</b> таңба сияды.`;
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Жол ұзындығы 45-75 таңба", ok, cpl > 75 ? `Блокты ${Math.round(75 * b * 0.5)} px-ке дейін тарылт не қаріпті үлкейт.` : `Блокты ${Math.round(45 * b * 0.5)} px-тен кеңейт.`],
        ["Мәтін кемінде 16 px", b >= 16, "Экранда 16 px-тен кіші мәтін оқуға ауыр."],
        ["Деңгейлер бір-бірінен ажыратылады", q >= 1.125, "Қатынас тым кіші: тақырыптар мәтіннен ерекшеленбейді."],
      ]);
      css = `:root {\n${LEVELS.map(([k]) => `  --font-${k}: ${sz[k]}px;`).join("\n")}\n  --lh-body: 1.5;\n  --lh-head: 1.2;\n  --measure: ${Math.min(75, Math.max(45, cpl))}ch;\n}`;
      root.querySelector("[data-css]").textContent = css;
      h.put("type", { base: b, ratio: q, width: w, sizes: sz, cpl, ok });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => css);
    draw();
  };

  // ================================================================ 5. Тор
  const SPACE = [4, 8, 16, 24, 32, 48, 64];
  T.grid = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">
      <label class="mk-f mk-f-s"><span>Контейнер (px)</span><input type="number" name="w" min="240" max="2560" value="1200"></label>
      <label class="mk-f mk-f-s"><span>Баған саны</span><input type="number" name="c" min="1" max="24" value="12"></label>
      <label class="mk-f mk-f-s"><span>Аралық, gutter (px)</span><input type="number" name="g" min="0" max="96" value="24"></label>
      <label class="mk-f mk-f-s"><span>Өріс, margin (px)</span><input type="number" name="m" min="0" max="160" value="0"></label>
      <label class="mk-f mk-f-s"><span>Карточка неше баған алады</span><input type="number" name="k" min="1" max="24" value="3"></label></div>
      <div class="mk-gridp" data-g aria-hidden="true"></div><p class="mk-note">8 пиксельдік бос орын жүйесі: ${SPACE.join(", ")} px.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-c></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("grid", null));
    const draw = () => {
      const v = h.readForm(root), W = clamp(num(v.w, 1200), 1, 9999), C = clamp(Math.round(num(v.c, 12)), 1, 24), G = clamp(num(v.g, 24), 0, 999), M = clamp(num(v.m, 0), 0, 999);
      const k = clamp(Math.round(num(v.k, 3)), 1, C), col = (W - 2 * M - (C - 1) * G) / C, card = k * col + (k - 1) * G, per = Math.floor(C / k);
      const fits = col > 0;
      root.querySelector("[data-s]").innerHTML = fits ? `Бағанның ені: <b>${dc(col)} px</b>` : `<b>Баған сыймайды</b>`;
      root.querySelector("[data-c]").innerHTML = fits ? `Карточка ${k} баған: <b>${dc(card)} px</b>, қатарға <b>${per}</b> карточка сияды.` : "";
      root.querySelector("[data-g]").innerHTML = fits ? `<div style="grid-template-columns:repeat(${C},1fr);column-gap:${(100 * G / W).toFixed(3)}%;margin:0 ${(100 * M / W).toFixed(3)}%">${"<i></i>".repeat(C)}</div>` : "";
      const r8 = (x) => x % 4 === 0;
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Баған сыяды", fits, "Аралық не өріс тым үлкен: оларды кішірейт не баған санын азайт."],
        ["Аралық пен өріс 4-ке еселі (8 пиксельдік жүйе)", r8(G) && r8(M), "Мысалы 16, 24 не 32 px таңда."],
        ["Карточка қатарды тең толтырады", C % k === 0, `${C} баған ${k} бағандық карточкаға тең бөлінбейді: соңында бос орын қалады.`],
      ]);
      h.put("grid", { w: W, c: C, g: G, m: M, k, col: +col.toFixed(1), ok: fits });
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 6. Wireframe
  T.wire = (root, h) => {
    const B = h.DATA.blocks || [], BY = Object.fromEntries(B.map((b) => [b[0], b]));
    const DEF = ["header", "hero", "text", "list", "search", "footer"];
    let list = (h.get("wire", null) || {}).blocks;
    list = Array.isArray(list) ? list.filter((k) => BY[k]).slice(0, 12) : DEF.slice();
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row"><label class="mk-f"><span>Блок</span><select name="add">${B.map(([k, t]) => `<option value="${k}">${h.esc(t)}</option>`).join("")}</select></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-add>Қосу</button></p></div>
      <ol class="mk-wl" data-l></ol></div>
      <div class="mk-out" aria-live="polite"><div class="mk-wf"><figure><figcaption>Телефон</figcaption><div class="mk-wf-p" data-p></div></figure><figure><figcaption>Компьютер</figcaption><div class="mk-wf-d" data-d></div></figure></div>
      <p class="mk-score" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    const box = (k, wide) => { const [, t, ht, kind] = BY[k]; const inner = k === "cards" ? `<span class="mk-wf-g${wide ? " is-w" : ""}">${"<i></i>".repeat(wide ? 4 : 2)}</span>` : ""; return `<div class="mk-wb is-${kind}" style="height:${Math.round(ht * (wide ? 0.55 : 0.5))}px"><span>${h.esc(t)}</span>${inner}</div>`; };
    const draw = (focusSel) => {
      root.querySelector("[data-l]").innerHTML = list.map((k, i) => `<li><span>${h.esc(BY[k][1])}</span>
        <button type="button" class="mk-x" data-mv="-1" data-i="${i}" aria-label="${h.esc(BY[k][1])}: жоғары"${i ? "" : " disabled"}>↑</button>
        <button type="button" class="mk-x" data-mv="1" data-i="${i}" aria-label="${h.esc(BY[k][1])}: төмен"${i < list.length - 1 ? "" : " disabled"}>↓</button>
        <button type="button" class="mk-x" data-rm="${i}" aria-label="${h.esc(BY[k][1])}: алып тастау">×</button></li>`).join("");
      root.querySelector("[data-p]").innerHTML = list.map((k) => box(k, false)).join("");
      root.querySelector("[data-d]").innerHTML = list.filter((k) => k !== "tabbar").map((k) => box(k, true)).join("");
      const cta = list.filter((k) => BY[k][3] === "cta");
      let top = 0; for (const k of list) { if (BY[k][3] === "cta") break; top += BY[k][2]; }
      const res = [
        ["Басты әрекет біреу", cta.length === 1, cta.length ? "Екі басты әрекет таласады: біреуін қалдыр." : "Басты әрекет жоқ: іздеу не басты батырма қос."],
        ["Навигация бар", list.some((k) => BY[k][3] === "nav"), "Тақырып жолағын не төменгі навигацияны қос."],
        ["Басты әрекет экранның жоғарғы бөлігінде", cta.length > 0 && top < 320, "Басты әрекетті жоғары көтер: адам оны айналдырмай көруі керек."],
        ["Мазмұн бар", list.some((k) => ["list", "cards", "text", "form"].includes(k)), "Тізім, карточка, мәтін не пішін қос."],
        ["Блок саны 3-8", list.length >= 3 && list.length <= 8, list.length > 8 ? "Экран тым толы: маңыздыларын қалдыр." : "Блок тым аз."],
      ];
      const n = res.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${res.length}</b> ереже орындалды.`;
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      h.put("wire", { blocks: list, score: n });
      if (focusSel) { const f = root.querySelector(focusSel); if (f && !f.disabled) f.focus(); }
    };
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-add")) { if (list.length < 12) list.push(root.querySelector("[name=add]").value); draw(); return; }
      if (b.dataset.mv) { const i = +b.dataset.i, j = i + +b.dataset.mv; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; draw(`[data-i="${j}"][data-mv="${b.dataset.mv}"]`); return; }
      if (b.dataset.rm) { list.splice(+b.dataset.rm, 1); draw(); }
    });
    draw();
  };

  // ================================================================ 7. Job story
  T.jobs = (root, h) => {
    const SOL = (h.DATA.sol || []).map((w) => w.toLowerCase());
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("w", "Қашан (жағдай)", "сабаққа реферат жазып отырғанда", "area")}${h.field("q", "Мен қалаймын (ниет)", "тақырыпқа сай кітаптың кітапханада бар-жоғын білгім келеді", "area")}
      ${h.field("s", "Сонда (нәтиже)", "үзілісте барып алып үлгеремін", "area")}<button type="button" class="btn gold" data-add>Тізімге қосу</button></div>
      <div class="mk-out" aria-live="polite"><p class="mk-pitch" data-o></p><ul class="mk-res" data-r></ul><h3>Мен жинаған мақсаттар</h3><ol class="mk-tips" data-l></ol><p class="mk-note" data-e>Әзірге бос: үш job story жаз.</p></div></div>`;
    const st = h.get("jobs", null) || {}, saved = Array.isArray(st.list) ? st.list.slice(0, 10) : [];
    h.fillForm(root, st.draft || null);
    const story = (v) => `Қашан ${String(v.w || "").trim()}, мен ${String(v.q || "").trim()}, сонда ${String(v.s || "").trim()}.`;
    const test = (v) => {
      const all = `${v.w} ${v.q} ${v.s}`.toLowerCase(), hit = SOL.filter((w) => new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, "u").test(all));
      return [["Жағдай нақты (кемінде 3 сөз)", h.words(v.w) >= 3, "Қай жерде, қашан, не істеп отырғанда?"], ["Ниет жазылған (кемінде 3 сөз)", h.words(v.q) >= 3, "Адам не білгісі не істегісі келеді?"],
        ["Нәтиже жазылған (кемінде 3 сөз)", h.words(v.s) >= 3, "Сонда адамның өмірінде не жақсарады?"], ["Шешім сөзі жоқ", !hit.length, `Шешімді кейін таңдаймыз: «${hit.join("», «")}» сөзін адамның әлемінен жаз.`]];
    };
    const draw = () => {
      const v = h.readForm(root), res = test(v);
      root.querySelector("[data-o]").textContent = h.words(v.w) + h.words(v.q) + h.words(v.s) ? story(v) : "";
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      root.querySelector("[data-l]").innerHTML = saved.map((t, i) => `<li>${h.esc(t)} <button type="button" class="mk-x" data-rm="${i}" aria-label="${i + 1}-мақсатты өшіру">×</button></li>`).join("");
      root.querySelector("[data-e]").hidden = saved.length > 0;
      h.put("jobs", { list: saved, draft: { w: v.w, q: v.q, s: v.s } });
      return res;
    };
    root.addEventListener("input", draw);
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-add")) {
        const v = h.readForm(root);
        if (!test(v).every((x) => x[1])) { draw(); root.querySelector("[data-r] .is-no") && root.querySelector("[name=w]").focus(); return; }
        if (saved.length < 10) saved.push(story(v));
        root.querySelectorAll("textarea").forEach((t) => { t.value = ""; });
        draw(); root.querySelector("[name=w]").focus(); return;
      }
      if (b.dataset.rm) { saved.splice(+b.dataset.rm, 1); draw(); }
    });
    draw();
  };

  // ================================================================ 8. Пайдаланушы жолы
  const FLOW_SAMPLE = "Кіру\nСынып таңдау\nІздеу\nСүзгі\nНәтиже\n? Кітап бар ма?\n- Иә → Кітап беті\n- Жоқ\nКүн таңдау\nРастау\nХабар";
  function parseFlow(t) {
    const out = [];
    String(t || "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 40).forEach((s) => {
      if (/^[-–—]\s*/.test(s)) {
        const last = out[out.length - 1]; if (!last || last.k !== "d") return;
        const [lab, to] = s.replace(/^[-–—]\s*/, "").split(/\s*(?:→|->)\s*/);
        last.br.push({ lab: lab || "", to: (to || "").trim() });
      } else if (s.startsWith("?")) out.push({ k: "d", t: s.replace(/^\?\s*/, ""), br: [] });
      else out.push({ k: "s", t: s });
    });
    return out;
  }
  function flowSvg(F, h) {
    const W = 360, Y = 54;
    let y = 10, g = "";
    F.forEach((n, i) => {
      const cy = y + 20;
      if (i) g += `<line x1="110" y1="${y - Y + 40}" x2="110" y2="${y}" class="ln"/>`;
      if (n.k === "s") g += `<rect x="20" y="${y}" width="180" height="40" rx="8"/><text x="110" y="${cy + 5}" text-anchor="middle">${h.esc(n.t.slice(0, 22))}</text>`;
      else {
        g += `<path d="M110 ${y - 2}L200 ${cy}L110 ${y + 42}L20 ${cy}Z" class="dm"/><text x="110" y="${cy + 5}" text-anchor="middle">${h.esc(n.t.slice(0, 18))}</text>`;
        n.br.forEach((b, j) => { const by = y + j * 22; g += `<line x1="200" y1="${cy}" x2="216" y2="${by + 10}" class="ln"/><text x="220" y="${by + 14}" class="br${b.to ? "" : " dead"}">${h.esc((b.lab + (b.to ? " → " + b.to : " → ?")).slice(0, 22))}</text>`; });
      }
      y += Y;
    });
    return `<svg viewBox="0 0 ${W} ${Math.max(y, 60)}" width="100%" role="img" aria-label="Пайдаланушы жолының сызбасы: ${F.length} түйін">${g}</svg>`;
  }
  T.flow = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Қадамдар (әр жолға біреу; «?» - шешім, «- Иә → ...» - тармақ)</span><textarea name="t" rows="12" placeholder="Кіру&#10;Іздеу&#10;? Кітап бар ма?&#10;- Иә → Брондау&#10;- Жоқ → Кезекке тұру"></textarea></label>
      <button type="button" class="btn secondary" data-sample>Дананың алғашқы жолы</button></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul><div class="mk-flow" data-o></div></div></div>`;
    h.fillForm(root, h.get("flow", null));
    const draw = () => {
      const F = parseFlow(root.querySelector("[name=t]").value), steps = F.filter((n) => n.k === "s").length, dec = F.filter((n) => n.k === "d");
      const dead = dec.reduce((a, d) => a + d.br.filter((b) => !b.to).length + (d.br.length < 2 ? 1 : 0), 0);
      root.querySelector("[data-s]").innerHTML = F.length ? `<b>${steps}</b> қадам, <b>${dec.length}</b> шешім, <b>${dead}</b> тұйық тармақ.` : "Қадамдарды жаз не үлгіні аш.";
      root.querySelector("[data-r]").innerHTML = F.length ? checks(h, [
        ["Қадам саны 7-ден аспайды", steps <= 7, "Біле тұра сұрайтын не әдепкі мәнмен толтыруға болатын қадамды алып таста."],
        ["Әр шешімнің екі тармағы да аяқталады", dead === 0, "«- Жоқ → Кезекке тұру» сияқты, әр тармаққа келесі әрекетті жаз."],
        ["Жол растаумен не нәтижемен бітеді", F.length > 0 && F[F.length - 1].k === "s", "Соңғы қадам адамға нәтижені көрсетсін: хабар, растау."],
      ]) : "";
      root.querySelector("[data-o]").innerHTML = F.length ? flowSvg(F, h) : "";
      h.put("flow", { t: root.querySelector("[name=t]").value.slice(0, 2000), steps, dec: dec.length, dead });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-sample]").addEventListener("click", () => { root.querySelector("[name=t]").value = FLOW_SAMPLE; draw(); });
    draw();
  };

  // ================================================================ 9. Қолжетімділік аудиті
  T.a11y = (root, h) => {
    const I = h.DATA.items || [];
    root.innerHTML = `<div class="mk-grid2"><div><fieldset class="mk-cq mk-a11"><legend>Өз экраныңда тексер</legend>${I.map(([k, t]) => `<label><input type="checkbox" name="${k}"> ${h.esc(t)}</label>`).join("")}</fieldset>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Батырманың ені (px)</span><input type="number" name="tw" min="1" max="400" value="32"></label>
      <label class="mk-f mk-f-s"><span>Биіктігі (px)</span><input type="number" name="th" min="1" max="400" value="32"></label></div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-score" data-t></p><h3>Түзетулер</h3><ul class="mk-tips" data-f></ul></div></div>`;
    h.fillForm(root, h.get("a11y", null));
    const draw = () => {
      const v = h.readForm(root), n = I.filter(([k]) => v[k]).length, mn = Math.min(num(v.tw, 0), num(v.th, 0));
      root.querySelector("[data-s]").innerHTML = `Аудит: <b>${n} / ${I.length}</b>`;
      root.querySelector("[data-t]").innerHTML = mn >= 44 ? `Нысана <b>${mn} px</b>: ыңғайлы (44 px және одан үлкен) ✓` : mn >= 24 ? `Нысана <b>${mn} px</b>: WCAG 2.2 AA шегінен (24 px) өтеді, бірақ 44 px ұсынылады.` : `Нысана <b>${mn} px</b>: ✗ 24 px-тен кіші. Басылатын аумақты бос орынмен үлкейт.`;
      root.querySelector("[data-f]").innerHTML = I.filter(([k]) => !v[k]).map(([, t, f]) => `<li><b>${h.esc(t)}.</b> ${h.esc(f)}</li>`).join("") || "<li>Он тармақ та орындалды ✓</li>";
      h.put("a11y", Object.assign({}, v, { score: n, target: mn }));
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 10. Эвристикалық бағалау
  const SEV = ["0 - мәселе емес", "1 - косметика", "2 - кіші", "3 - үлкен", "4 - апат"];
  T.heur = (root, h) => {
    const HH = h.DATA.h || [];
    root.innerHTML = `<div class="mk-heur">${HH.map(([k, t, en, q], i) => `<fieldset class="mk-hq"><legend>${i + 1}. ${h.esc(t)} <span lang="en">${h.esc(en)}</span></legend><p class="mk-note">${h.esc(q)}</p>
      <div class="mk-row">${h.field("n_" + k, "Мәселе (бос қалдыруға болады)", "", "area")}<label class="mk-f mk-f-s"><span>Ауырлығы</span><select name="s_${k}">${SEV.map((s, j) => `<option value="${j}">${s}</option>`).join("")}</select></label></div></fieldset>`).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="Мәселелер ауырлығымен"><table class="mk-tab"><thead><tr><th scope="col">Ауырлығы</th><th scope="col">Эвристика</th><th scope="col">Мәселе</th></tr></thead><tbody data-t></tbody></table></div><p class="mk-note" data-n></p></div>`;
    h.fillForm(root, (h.get("heur", null) || {}).f || null);
    const draw = () => {
      const v = h.readForm(root);
      const L = HH.map(([k, t]) => ({ t, s: +v["s_" + k] || 0, n: String(v["n_" + k] || "").trim() })).filter((x) => x.n && x.s > 0).sort((a, b) => b.s - a.s);
      const cnt = [1, 2, 3, 4].map((s) => L.filter((x) => x.s === s).length), mx = L.length ? L[0].s : 0;
      root.querySelector("[data-s]").innerHTML = `<b>${L.length}</b> мәселе: апат ${cnt[3]}, үлкен ${cnt[2]}, кіші ${cnt[1]}, косметика ${cnt[0]}.`;
      root.querySelector("[data-t]").innerHTML = L.map((x) => `<tr><td class="${x.s >= 3 ? "is-no" : ""}">${x.s}</td><th scope="row">${h.esc(x.t)}</th><td>${h.esc(x.n)}</td></tr>`).join("") || `<tr><td colspan="3">Мәселені жазып, ауырлығын таңда.</td></tr>`;
      root.querySelector("[data-n]").textContent = mx >= 3 ? `Алдымен ауырлығы 3-4 мәселені түзет (${cnt[2] + cnt[3]}), сосын қайта тексер.` : L.length ? "Ауыр мәселе жоқ: кіші мәселелерді жоспарға қос." : "";
      h.put("heur", { f: v, n: L.length, max: mx });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 11. Юзабилити-тест және SUS
  const susScore = (a) => (a.length === 10 && a.every((x) => x >= 1 && x <= 5) ? 2.5 * a.reduce((s, x, i) => s + (i % 2 === 0 ? x - 1 : 5 - x), 0) : null);
  T.sus = (root, h) => {
    const Q = h.DATA.q || [];
    const st = h.get("sus", null) || {};
    let np = clamp(Math.round(num(st.np, 3)), 1, 8);
    const tasks = Array.isArray(st.tasks) && st.tasks.length === 3 ? st.tasks.slice() : ["Кітапты табу", "Кітапты брондау", "Мерзімді ұзарту"];
    const okm = Array.isArray(st.ok) ? st.ok : [], ans = Array.isArray(st.a) ? st.a : [];
    const render = () => {
      root.innerHTML = `<div class="mk-row"><label class="mk-f mk-f-s"><span>Қатысушы саны (1-8)</span><input type="number" name="np" min="1" max="8" value="${np}"></label></div>
        <h3>Тапсырмалар</h3><div class="mk-tw" tabindex="0" role="region" aria-label="Тапсырмалардың орындалуы"><table class="mk-tab mk-sus"><thead><tr><th scope="col">Тапсырма</th>${Array.from({ length: np }, (_, p) => `<th scope="col">Қ${p + 1}</th>`).join("")}<th scope="col">Орындалды</th></tr></thead>
        <tbody>${tasks.map((t, i) => `<tr><th scope="row"><input name="t${i}" value="${h.esc(t)}" aria-label="${i + 1}-тапсырманың аты"></th>${Array.from({ length: np }, (_, p) => `<td><input type="checkbox" data-ok="${p}-${i}" aria-label="Қатысушы ${p + 1}: ${h.esc(t)}"${(okm[p] || [])[i] ? " checked" : ""}></td>`).join("")}<td data-tr="${i}"></td></tr>`).join("")}</tbody></table></div>
        <h3>SUS сауалнамасы (1 - мүлде келіспеймін, 5 - толық келісемін)</h3><div class="mk-tw" tabindex="0" role="region" aria-label="SUS жауаптары"><table class="mk-tab mk-sus"><thead><tr><th scope="col">Тұжырым</th>${Array.from({ length: np }, (_, p) => `<th scope="col">Қ${p + 1}</th>`).join("")}</tr></thead>
        <tbody>${Q.map(([en, kk], qi) => `<tr><th scope="row"><span lang="en">${qi + 1}. ${h.esc(en)}</span><small>${h.esc(kk)}</small></th>${Array.from({ length: np }, (_, p) => `<td><select data-a="${p}-${qi}" aria-label="Қатысушы ${p + 1}, ${qi + 1}-сұрақ"><option value="">-</option>${[1, 2, 3, 4, 5].map((x) => `<option${(ans[p] || [])[qi] === x ? " selected" : ""}>${x}</option>`).join("")}</select></td>`).join("")}</tr>`).join("")}
        <tr><th scope="row">SUS балы</th>${Array.from({ length: np }, (_, p) => `<td data-sc="${p}"></td>`).join("")}</tr></tbody></table></div>
        <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p class="mk-note" data-n></p></div>`;
      calc();
    };
    const calc = () => {
      for (let p = 0; p < np; p++) {
        okm[p] = [0, 1, 2].map((i) => { const c = root.querySelector(`[data-ok="${p}-${i}"]`); return !!(c && c.checked); });
        ans[p] = Q.map((_, qi) => { const s = root.querySelector(`[data-a="${p}-${qi}"]`); return s && s.value ? +s.value : 0; });
      }
      tasks.forEach((_, i) => { const t = root.querySelector(`[name=t${i}]`); if (t) tasks[i] = t.value.slice(0, 80); });
      const sc = ans.slice(0, np).map(susScore);
      sc.forEach((s, p) => { root.querySelector(`[data-sc="${p}"]`).textContent = s === null ? "-" : dc(s); });
      tasks.forEach((_, i) => { const n = okm.slice(0, np).filter((r) => r[i]).length; root.querySelector(`[data-tr="${i}"]`).textContent = `${n} / ${np}`; });
      const done = sc.filter((s) => s !== null), avg = done.length ? done.reduce((a, b) => a + b, 0) / done.length : 0;
      root.querySelector("[data-s]").innerHTML = done.length ? `Орташа SUS: <b>${dc(avg)}</b> (${done.length} адам)` : "Кемінде бір қатысушының он жауабын толтыр.";
      root.querySelector("[data-n]").textContent = done.length ? (avg >= 68 ? "Әдебиетте жиі келтірілетін орташа деңгейден (шамамен 68) жоғары." : "Жиі келтірілетін орташа деңгейден (шамамен 68) төмен: ең аз орындалған тапсырмадан бастап түзет.") : "";
      h.put("sus", { np, tasks, ok: okm.slice(0, np), a: ans.slice(0, np), n: done.length, avg: +avg.toFixed(1) });
    };
    root.addEventListener("change", (e) => {
      if (!e.target.isConnected) return;   // innerHTML ауысқанда алынған өріс те change жібереді
      if (e.target.name === "np") {
        const v = clamp(Math.round(num(e.target.value, 3)), 1, 8);
        if (v === np) return;
        calc(); np = v; render(); const f = root.querySelector("[name=np]"); if (f) f.focus(); return;
      }
      calc();
    });
    root.addEventListener("input", (e) => { if (e.target.name && /^t\d$/.test(e.target.name)) calc(); });
    render();
  };

  // ================================================================ 12. Токендер экспорты
  T.tokens = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Токендердің префиксі (латынша)</span><input name="pre" value="ks" maxlength="12"></label>
      <ul class="mk-res" data-src></ul><div class="mk-tk-prev" data-p></div></div>
      <div class="mk-out"><h3>CSS айнымалылары</h3><pre class="mk-pre" tabindex="0" aria-label="CSS айнымалылары" data-css></pre><div class="mk-row"><button type="button" class="btn secondary" data-copy>Көшіру</button></div>
      <h3>JSON токендері</h3><pre class="mk-pre" tabindex="0" aria-label="JSON токендері" data-json></pre><div class="mk-row"><button type="button" class="btn secondary" data-copyj>Көшіру</button></div></div></div>`;
    h.fillForm(root, h.get("tokens", null));
    let css = "", json = "";
    const draw = () => {
      const pal = h.get("palette", null), ty = h.get("type", null), gr = h.get("grid", null);
      const P = pal && pal.roles ? pal.roles : roles("#0369a1", "comp").r;
      const S = ty && ty.sizes ? ty.sizes : sizes(16, 1.25);
      const G = gr && gr.c ? gr : { w: 1200, c: 12, g: 24 };
      const pre = (String(h.readForm(root).pre || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 12)) || "ks";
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
      const src = [["Палитра 3-сабақтан", !!(pal && pal.roles), "3-сабақтың құралында палитраңды құр: әзірге әдепкі түстер."], ["Қаріп шкаласы 4-сабақтан", !!(ty && ty.sizes), "4-сабақта шкалаңды құр: әзірге 16 px пен 1,25."], ["Тор 5-сабақтан", !!(gr && gr.c), "5-сабақта торыңды есепте: әзірге 12 баған."]];
      root.querySelector("[data-src]").innerHTML = checks(h, src);
      const VN = { primary: "--tp", bg: "--tbg", surface: "--tsf", text: "--ttx", accent: "--tac" };
      const vars = Object.entries(col).map(([k, c]) => `${VN[k] || "--tx"}:${c}`).join(";") + `;--tfb:${fs.body}px;--tfh:${fs.h3}px`;
      root.querySelector("[data-p]").innerHTML = `<div class="mk-tk" style="${vars}"><p class="mk-tk-h">Физика, 10-сынып</p><p class="mk-tk-t">Кітапханада 3 дана бар. 14 күнге алуға болады.</p>
        <span class="mk-tk-in">Сыныбың: 10 «Ә»</span><span class="mk-tk-b">Брондау</span><span class="mk-tk-a">Жаңа</span></div>`;
      h.put("tokens", { pre, ok: src.every((x) => x[1]) });
    };
    root.addEventListener("input", draw);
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
