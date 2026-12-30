/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Болашақ академияларының 2-модуліне ортақ көмекші (window.AO17Sim): сан оқу мен жазу, есеп тапсырмаларының тізімі, қарапайым SVG сызба.
   Академияның өз файлы (world.js, agi.js, robotics.js, quantum.js, future.js) осы файлдан кейін жүктеледі. Тапсырманың жауабы бетке
   #mk-data ішінде келеді және Python мазмұн модулінде (*_m2.py) есептеледі. Пайдаланушы мәтіні тек h.esc арқылы шығады. */
(function () {
  "use strict";
  // «98 000», «3,33», «7.5», «−2» -> сан; сан болмаса null
  const num = (s) => {
    const t = String(s == null ? "" : s).replace(/[\s ₸%]/g, "").replace("−", "-").replace(",", ".");
    return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
  };
  // ондық үтірмен және мыңдықтарды бөлінбейтін бос орынмен: 98000 -> «98 000», 3.333 (d = 2) -> «3,33»
  const dec = (x, d) => {
    const v = Number(x), s = Math.abs(v).toFixed(d), [a, b] = s.split(".");
    const g = a.length > 3 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : a;
    return (v < 0 && Number(s) !== 0 ? "−" : "") + g + (b ? "," + b : "");
  };

  /* Тапсырмалар: [{q, u, a, tol} - сан, не {q, opts: [[мән, атауы]], a} - таңдау]. Күй h.put(key, ...) ішінде ans пен ok өрісінде
     сақталады, құралдың басқа өрістері (сол кілтте) өзгермейді. Жазылған, бірақ әлі тексерілмеген жауап raw өрісінде тұрады: бет қайта ашылса,
     жоғалмайды. Жауап өзгерсе, оның ескі ✓/✗ белгісі бірден кетеді. Қайтарады { check }: құрал өз күйін сақтағанда шақыра алады. */
  function tasks(box, h, key, list, opts) {
    const o = opts || {};
    const cur = () => { const s = h.get(key, null); return s && typeof s === "object" && !Array.isArray(s) ? s : {}; };
    const obj = (x) => (x && typeof x === "object" ? x : {}), st0 = cur(), ans0 = obj(st0.ans), raw0 = obj(st0.raw);
    const q = (i) => `fx-${key}-${i}`;   // сұрақтың id-і: өріс оқылғанда сұрағы бірге айтылады
    box.innerHTML = `<ol class="fx-tasks">${list.map((t, i) => `<li data-i="${i}"><p id="${q(i)}">${h.esc(t.q)}</p>` + (t.opts
      ? `<label class="mk-f"><span>Шешім</span><select name="a${i}" aria-describedby="${q(i)}"><option value="">Таңда...</option>${t.opts.map(([v, n]) => `<option value="${h.esc(v)}">${h.esc(n)}</option>`).join("")}</select></label>`
      : `<label class="mk-f fx-in"><span>Жауап${t.u ? ", " + h.esc(t.u) : ""}</span><input name="a${i}" inputmode="decimal" autocomplete="off" aria-describedby="${q(i)}" enterkeyhint="done"></label>`)
      + `<span class="fx-r" data-r aria-live="polite"></span></li>`).join("")}</ol>
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Тексеру</button></p><p class="mk-big" data-n aria-live="polite"></p>`;
    const hint = (t) => t.h || (t.opts ? o.pick : "") || o.hint || "";   // тапсырманың өз кеңесі, таңдау сұрағына ортақ кеңес, жалпы кеңес
    const els = list.map((_, i) => box.querySelector(`[name="a${i}"]`));
    els.forEach((e, i) => { const v = raw0[i] != null ? raw0[i] : ans0[i]; if (typeof v === "string" || typeof v === "number") e.value = v; });
    els.forEach((e, i) => e.addEventListener("input", () => {
      const li = box.querySelector(`li[data-i="${i}"]`), s = cur();
      li.classList.remove("is-ok", "is-no"); li.querySelector("[data-r]").textContent = "";
      s.raw = { ...obj(s.raw), [i]: e.value.slice(0, 40) }; h.put(key, s);
    }));
    box.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && e.target.matches("input[name^=a]")) { e.preventDefault(); check(true); } });
    const check = (save) => {
      let ok = 0;
      const ans = {};
      list.forEach((t, i) => {
        const v = els[i].value.trim(), li = box.querySelector(`li[data-i="${i}"]`), r = li.querySelector("[data-r]");
        ans[i] = v;
        li.classList.remove("is-ok", "is-no");
        if (!v || (!save && raw0[i] != null && v !== String(ans0[i]))) { r.textContent = ""; return; }   // тексерілмеген жауапқа белгі қойылмайды
        let good;
        if (t.opts) good = v === String(t.a);
        else {
          const n = num(v);
          if (n === null) { li.classList.add("is-no"); r.textContent = "Сан жаз: тек цифр, бос орын және бір үтір не нүкте."; return; }
          good = Math.abs(n - Number(t.a)) <= Math.max(1e-9, Number(t.tol) || 0);
        }
        if (good) ok++;
        li.classList.add(good ? "is-ok" : "is-no");
        r.textContent = good ? "✓ Дұрыс" : "✗ Әлі емес" + (hint(t) ? ": " + hint(t) : "");
      });
      const all = ok === list.length;
      box.querySelector("[data-n]").innerHTML = `Дұрыс: <b>${ok} / ${list.length}</b>` + (all ? ". " + h.esc(o.done || "Миссия орындалды") + " ✓" : "");
      if (save) { const s = cur(); s.ans = ans; delete s.raw; s.score = ok; s.ok = !!s.ok || all; h.put(key, s); }
      return all;
    };
    box.querySelector("[data-check]").addEventListener("click", () => check(true));
    check(false);
    return { check };
  }

  /* Сызық графигі (SVG жолы): series = [{d: [[x, y], ...], cls: "a"|"b"|"c", name}], axis = {x0, x1, y0, y1, fx, fy, xt}.
     fx, fy - осьтің жазуы, xt - көлденең осьтегі белгілердің дайын тізімі. Белгілер «дөңгелек» сандарға қойылады.
     eq: екі осьтің масштабы бірдей (жердің жоспары): экранның пішініне қарай ось кеңейеді, шеңбер сопақ болып көрінбейді.
     Түстер CSS-тен (.fs-svg .a, .b, .c). Тек сандар шығады, сондықтан экрандау керек емес (атаулар h.esc-пен келеді).
     Сызба бетке түскен соң өз енімен қайта салынады: жазу экран кішірейсе де 12 px күйінде қалады, шеттегі сан кесілмейді. */
  function round(a, b, n) {   // 1, 2, 2,5 не 5 × 10ⁿ қадаммен: {v: белгілер, d: ондық таңба саны}
    const r = (b - a) / n || 1, p = 10 ** Math.floor(Math.log10(r)), k = [1, 2, 2.5, 5, 10].find((x) => x * p >= r * 0.999), st = k * p, v = [];
    for (let i = Math.ceil(a / st - 1e-9); i * st <= b + st * 1e-6; i++) v.push(i * st);
    return { v, d: Math.max(0, -Math.floor(Math.log10(p) + 1e-9) + (k === 2.5 ? 1 : 0) - (k === 10 ? 1 : 0)) };
  }
  // Белгілер мен жазуы. Жазуы дөңгелектеліп өтірік сан көрсетсе (0,025 қадамда 0,03, 0,05, 0,08), сиректеу қадам алынады
  const num1 = (t) => parseFloat(String(t).replace(/[\s\u00a0\u202f]/g, "").replace("−", "-").replace(",", "."));
  function ticks(a, b, n, f) {
    if (!f) { const r = round(a, b, n); return r.v.map((v) => [v, dec(v, r.d)]); }
    for (let k = n; k > 1; k--) {
      const L = round(a, b, k).v.map((v) => [v, f(v)]), N = L.map((x) => num1(x[1])), st = N[1] - N[0];
      if (st && N.every((x, i) => !i || Math.abs(x - N[i - 1] - st) < 1e-6 * Math.abs(st))) return L;
    }
    return [a, b].map((v) => [v, f(v)]);
  }
  function draw({ series, ax, extra }, W) {
    const H = W < 420 ? 220 : 240, R = 12, T = 10, B = 30;
    let ys = ticks(ax.y0, ax.y1, 4, ax.fy);
    const left = () => Math.max(30, Math.ceil(Math.max(...ys.map(([, t]) => String(t).length)) * 6.8) + 14);
    if (ax.eq) {
      const k = (W - left() - R) / (H - T - B), w = ax.x1 - ax.x0, q = ax.y1 - ax.y0, cx = (ax.x0 + ax.x1) / 2, cy = (ax.y0 + ax.y1) / 2, dy = Math.max(q, w / k) / 2, dx = Math.max(w, q * k) / 2;
      ax = { ...ax, x0: cx - dx, x1: cx + dx, y0: cy - dy, y1: cy + dy };
      ys = ticks(ax.y0, ax.y1, 4, ax.fy);
    }
    const xs = ax.xt ? ax.xt.map((v) => [v, ax.fx ? ax.fx(v) : dec(v, 0)]) : ticks(ax.x0, ax.x1, W < 420 ? 4 : 5, ax.fx);
    const L = left();
    const sx = (x) => L + (x - ax.x0) / (ax.x1 - ax.x0 || 1) * (W - L - R), sy = (y) => H - B - (y - ax.y0) / (ax.y1 - ax.y0 || 1) * (H - T - B);
    const path = (d) => d.map(([x, y], i) => (i ? "L" : "M") + sx(x).toFixed(1) + " " + sy(Math.max(ax.y0, Math.min(ax.y1, y))).toFixed(1)).join("");
    return [W, H, ys.map(([v, t]) => `<line class="g" x1="${L}" x2="${W - R}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}"/><text x="${L - 7}" y="${(sy(v) + 4).toFixed(1)}" text-anchor="end">${t}</text>`).join("") +
      xs.map(([v, t]) => { const x = sx(v), end = x + String(t).length * 3.4 > W - 3; return `<text x="${end ? W - 4 : x.toFixed(1)}" y="${H - 10}" text-anchor="${end ? "end" : "middle"}">${t}</text>`; }).join("") +
      (extra ? extra(sx, sy) : "") +
      series.map((s) => s.dots ? s.d.map(([x, y]) => `<circle class="${s.cls}" cx="${sx(x).toFixed(1)}" cy="${sy(y).toFixed(1)}" r="3.5"/>`).join("")
        : `<path class="${s.cls}" d="${path(s.d)}"/>`).join("")];
  }
  const live = new WeakMap(), born = [];
  const RO = window.ResizeObserver ? new ResizeObserver((es) => es.forEach(({ target: e }) => {
    const c = live.get(e), w = Math.round(e.clientWidth);
    if (!c || w < 40 || Math.abs(w - c.w) < 4) return;
    c.w = w;
    const [W, H, body] = draw(c, w);
    e.setAttribute("viewBox", `0 0 ${W} ${H}`); e.innerHTML = body;
  })) : null;
  function chart(series, ax, label, extra) {
    const c = { series, ax, extra, w: 560 }, [W, H, body] = draw(c, 560);
    if (RO && born.push(c) === 1) queueMicrotask(() => {   // жол бетке қойылған соң ғана элемент пайда болады
      document.querySelectorAll("svg[data-fs]").forEach((e) => { const x = born[+e.dataset.fs]; e.removeAttribute("data-fs"); if (x) { live.set(e, x); RO.observe(e); } });
      born.length = 0;
    });
    return `<svg class="fs-svg"${RO ? ` data-fs="${born.length - 1}"` : ""} viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${body}</svg>`;
  }
  // series-тің түсіндірмесі (легенда)
  const legend = (items) => `<p class="fs-leg">${items.map(([cls, t, dot]) => `<span><i class="${cls}${dot ? " dot" : ""}"></i>${t}</span>`).join("")}</p>`;   // dot: нүктемен салынған қатар
  // жүгірткі: [атауы, min, max, step, мән, бірлік]. label ішінде алғашқы өріс - output, сондықтан жүгірткінің аты aria-label-де
  const range = (name, t, min, max, step, v, u) => `<label><span>${t} <b><output data-o="${name}">${v}</output>${u ? " " + u : ""}</b></span>` +
    `<input type="range" name="${name}" aria-label="${t}${u ? ", " + u : ""}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;

  window.AO17Sim = { num, dec, tasks, chart, legend, range };
})();
