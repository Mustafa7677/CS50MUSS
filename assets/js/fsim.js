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
    const g = a.length > 4 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : a;
    return (v < 0 && Number(s) !== 0 ? "−" : "") + g + (b ? "," + b : "");
  };

  /* Тапсырмалар: [{q, u, a, tol} - сан, не {q, opts: [[мән, атауы]], a} - таңдау]. Күй h.put(key, ...) ішінде ans пен ok өрісінде
     сақталады, құралдың басқа өрістері (сол кілтте) өзгермейді. Қайтарады { check }: құрал өз күйін сақтағанда шақыра алады. */
  function tasks(box, h, key, list, opts) {
    const o = opts || {};
    const cur = () => { const s = h.get(key, null); return s && typeof s === "object" && !Array.isArray(s) ? s : {}; };
    const st0 = cur(), ans0 = st0.ans && typeof st0.ans === "object" ? st0.ans : {};
    box.innerHTML = `<ol class="fx-tasks">${list.map((t, i) => `<li data-i="${i}"><p>${h.esc(t.q)}</p>` + (t.opts
      ? `<label class="mk-f"><span>Шешім</span><select name="a${i}"><option value="">Таңда...</option>${t.opts.map(([v, n]) => `<option value="${h.esc(v)}">${h.esc(n)}</option>`).join("")}</select></label>`
      : `<label class="mk-f fx-in"><span>Жауап${t.u ? ", " + h.esc(t.u) : ""}</span><input name="a${i}" inputmode="decimal" autocomplete="off"></label>`)
      + `<span class="fx-r" data-r aria-live="polite"></span></li>`).join("")}</ol>
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Тексеру</button></p><p class="mk-big" data-n aria-live="polite"></p>`;
    const els = list.map((_, i) => box.querySelector(`[name="a${i}"]`));
    els.forEach((e, i) => { if (ans0[i] != null) e.value = ans0[i]; });
    const check = (save) => {
      let ok = 0;
      const ans = {};
      list.forEach((t, i) => {
        const v = els[i].value.trim(), li = box.querySelector(`li[data-i="${i}"]`), r = li.querySelector("[data-r]");
        ans[i] = v;
        li.classList.remove("is-ok", "is-no");
        if (!v) { r.textContent = ""; return; }
        let good;
        if (t.opts) good = v === String(t.a);
        else {
          const n = num(v);
          if (n === null) { li.classList.add("is-no"); r.textContent = "Сан жаз: тек цифр, бос орын және бір үтір не нүкте."; return; }
          good = Math.abs(n - Number(t.a)) <= Math.max(1e-9, Number(t.tol) || 0);
        }
        if (good) ok++;
        li.classList.add(good ? "is-ok" : "is-no");
        r.textContent = good ? "✓ Дұрыс" : "✗ Әлі емес" + (o.hint ? ": " + o.hint : "");
      });
      const all = ok === list.length;
      box.querySelector("[data-n]").innerHTML = `Дұрыс: <b>${ok} / ${list.length}</b>` + (all ? ". " + h.esc(o.done || "Миссия орындалды") + " ✓" : "");
      if (save) { const s = cur(); s.ans = ans; s.score = ok; s.ok = !!s.ok || all; h.put(key, s); }
      return all;
    };
    box.querySelector("[data-check]").addEventListener("click", () => check(true));
    check(false);
    return { check };
  }

  /* Сызық графигі (SVG жолы): series = [{d: [[x, y], ...], cls: "a"|"b"|"c", name}], axis = {x0, x1, y0, y1, xl, yl}.
     Түстер CSS-тен (.fs-svg .a, .b, .c). Тек сандар шығады, сондықтан экрандау керек емес (атаулар h.esc-пен келеді). */
  function chart(series, ax, label, extra) {
    const W = 560, H = 240, L = 46, R = 10, T = 10, B = 30;
    const sx = (x) => L + (x - ax.x0) / (ax.x1 - ax.x0 || 1) * (W - L - R), sy = (y) => H - B - (y - ax.y0) / (ax.y1 - ax.y0 || 1) * (H - T - B);
    const path = (d) => d.map(([x, y], i) => (i ? "L" : "M") + sx(x).toFixed(1) + " " + sy(Math.max(ax.y0, Math.min(ax.y1, y))).toFixed(1)).join("");
    const ticks = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
    const fy = ax.fy || ((v) => dec(v, Math.abs(ax.y1 - ax.y0) < 5 ? 2 : 0)), fx = ax.fx || ((v) => dec(v, 0));
    return `<svg class="fs-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">` +
      ticks(ax.y0, ax.y1, 4).map((v) => `<line class="g" x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${L - 6}" y="${sy(v) + 4}" text-anchor="end">${fy(v)}</text>`).join("") +
      ticks(ax.x0, ax.x1, 4).map((v) => `<text x="${sx(v)}" y="${H - 10}" text-anchor="middle">${fx(v)}</text>`).join("") +
      (extra ? extra(sx, sy) : "") +
      series.map((s) => s.dots ? s.d.map(([x, y]) => `<circle class="${s.cls}" cx="${sx(x).toFixed(1)}" cy="${sy(y).toFixed(1)}" r="3.5"/>`).join("")
        : `<path class="${s.cls}" d="${path(s.d)}"/>`).join("") + `</svg>`;
  }
  // series-тің түсіндірмесі (легенда)
  const legend = (items) => `<p class="fs-leg">${items.map(([cls, t]) => `<span><i class="${cls}"></i>${t}</span>`).join("")}</p>`;
  // жүгірткі: [атауы, min, max, step, мән, бірлік]
  const range = (name, t, min, max, step, v, u) => `<label><span>${t} <output data-o="${name}">${v}</output>${u ? " " + u : ""}</span>` +
    `<input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;

  window.AO17Sim = { num, dec, tasks, chart, legend, range };
})();
