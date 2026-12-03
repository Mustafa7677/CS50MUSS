/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Дағды академияларының кино-скролы (tools/academy/reels.py). Бетті жылжытқанда тараулар экранның ортасынан өткенде сахна ауысады:
   data-on="k" элементтері k-тараудан бастап, data-in="k" элементтері тек k-тарауда .on алады (кіру-шығу CSS transition арқылы).
   Үздіксіз прогресс: сахнада --p (0..1, бүкіл фильм) және --cp (0..1, ағымдағы тарау). Әлемдік нарықтың глобусы мен ұшу доғасы,
   Ғылыми зерттеудің 24 нүктесі - төмендегі HOOK функциялары. Қозғалысты азайту (prefers-reduced-motion не html.reduce-motion):
   transition жоқ, тарау ауысқанда сахна бірден соңғы күйіне келеді. IntersectionObserver жоқ браузерде сахна соңғы тарауда тұрады. */
(function () {
  "use strict";
  const root = document.documentElement;
  const still = root.classList.contains("reduce-motion") || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  // Тарау ауысатын сызық: телефонда сахна экранның жоғарғы жағын алады, сондықтан сызық төменірек (карточка толық көрінгенде ауысады)
  const LINE = window.matchMedia && matchMedia("(max-width: 820px)").matches ? 0.64 : 0.5;

  // ---------------------------------------------------------------- Әлемдік нарық: глобус айналады, Қазақстаннан доға ұшады
  function hookGlobal(svg, p, ch, cp) {
    const cx = 200, cy = 206, R = 150, rot = p * Math.PI;
    svg.querySelectorAll(".reel-mer").forEach((e, i) => e.setAttribute("rx", (R * Math.abs(Math.sin((i * 30 + 15) * Math.PI / 180 + rot))).toFixed(1)));
    const lam = (0.5 - p) * 1.6, phi = 48 * Math.PI / 180;
    const kx = cx + R * Math.cos(phi) * Math.sin(lam), ky = cy - R * Math.sin(phi);
    const kz = svg.querySelector(".reel-kz");
    if (kz) kz.setAttribute("transform", `translate(${kx.toFixed(1)} ${ky.toFixed(1)})`);
    const ends = (svg.getAttribute("data-ends") || "").split(";").map((s) => s.split(",").map(Number));
    const E = ends[clamp(ch, 1, ends.length) - 1];
    const arc = svg.querySelector(".reel-arc"), pl = svg.querySelector(".reel-plane");
    if (!E || !arc) return;
    const qx = (kx + E[0]) / 2, qy = Math.min(ky, E[1]) - 70;
    arc.setAttribute("d", `M${kx.toFixed(1)} ${ky.toFixed(1)}Q${qx.toFixed(1)} ${qy.toFixed(1)} ${E[0]} ${E[1]}`);
    const t = clamp(cp * 1.5, 0, 1);
    arc.style.strokeDashoffset = (1 - t).toFixed(3);
    const x = (1 - t) * (1 - t) * kx + 2 * (1 - t) * t * qx + t * t * E[0], y = (1 - t) * (1 - t) * ky + 2 * (1 - t) * t * qy + t * t * E[1];
    const dx = 2 * (1 - t) * (qx - kx) + 2 * t * (E[0] - qx), dy = 2 * (1 - t) * (qy - ky) + 2 * t * (E[1] - qy);
    if (pl) pl.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1)})`);
  }
  // ---------------------------------------------------------------- Ғылыми зерттеу: 24 нүкте тарау сайын жаңа орынға көшеді
  function hookResearch(svg, p, ch) {
    if (svg._ch === ch) return;
    svg._ch = ch;
    svg.querySelectorAll(".reel-dot").forEach((d) => {
      const xy = (d.getAttribute("data-xy") || "").split(";")[clamp(ch, 1, 5) - 1];
      if (xy) { const [x, y] = xy.split(","); d.style.transform = `translate(${x}px, ${y}px)`; }
    });
  }
  const HOOK = { global: hookGlobal, research: hookResearch };

  function init(r) {
    const stage = r.querySelector(".reel-stage"), svg = r.querySelector(".reel-svg"), list = r.querySelector(".reel-steps");
    const steps = [...r.querySelectorAll(".reel-step")], n = steps.length;
    if (!stage || !svg || !n) return;
    const parts = [...svg.querySelectorAll("[data-on],[data-in]")];
    const capN = r.querySelector("[data-reel-n]"), capT = r.querySelector("[data-reel-t]"), hook = HOOK[r.getAttribute("data-reel")];
    let ch = 0, p = 0, raf = 0;
    const paint = () => {
      raf = 0;
      if (still) p = (ch - 0.5) / n;
      else { const b = list.getBoundingClientRect(); p = clamp((innerHeight * LINE - b.top) / (b.height || 1), 0, 1); }
      const cp = still ? 1 : clamp(p * n - (ch - 1), 0, 1);
      stage.style.setProperty("--p", p.toFixed(4));
      stage.style.setProperty("--cp", cp.toFixed(4));
      if (hook) hook(svg, p, ch, cp);
    };
    const set = (k) => {
      if (k === ch) return;
      ch = k;
      stage.setAttribute("data-ch", k);
      parts.forEach((e) => {
        const on = e.getAttribute("data-on"), inn = e.getAttribute("data-in");
        e.classList.toggle("on", on != null ? k >= +on : inn.split(" ").includes(String(k)));
      });
      steps.forEach((s, i) => s.classList.toggle("is-cur", i + 1 === k));
      if (capN) capN.textContent = k;
      if (capT) capT.textContent = steps[k - 1].querySelector("h3").textContent;
      paint();
    };
    if (!("IntersectionObserver" in window)) { set(n); return; }
    r.classList.add("is-live");
    if (still) r.classList.add("is-still");
    set(1);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(steps.indexOf(e.target) + 1); }), { rootMargin: `-${LINE * 100}% 0px -${100 - LINE * 100}% 0px` });
    steps.forEach((s) => io.observe(s));
    let vis = false;
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; if (vis) ask(); }).observe(r);
    addEventListener("scroll", () => { if (vis) ask(); }, { passive: true });
    addEventListener("resize", ask);
    // Тараудың сілтемесіне не тақырыбына фокус түссе (Tab), сахна сол тарауға ауысады
    steps.forEach((s, i) => s.addEventListener("focusin", () => set(i + 1)));
  }
  const go = () => document.querySelectorAll(".reel").forEach(init);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
