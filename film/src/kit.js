/* © 2026 AO17 командасы. Академия фильмдерінің деректі сахна жинағы (kit): film/src/academy-kit.html осыны қолданады.
   Сахна мен сызба Python-да жиналады (tools/film_kit.py, tools/film_*.py), бұл файл тек оларды жүргізеді.
   Әр элемент өз қозғалысын data-a атрибутында жазады; p - сахнаның прогресі, 0-ден 1-ге дейін:
     in a b               пайда болады (мөлдірлік 0 -> 1, p ∈ [a, b])
     out a b              жоғалады (1 -> 0)
     draw a b             сызық сызылады (pathLength = 1)
     lit a                p ≥ a болса .lit класы қосылады
     count a b x y [d]    мәтіндегі сан x-тен y-ке жетеді (d - үтірден кейінгі таңба саны)
     move a b dx dy       (dx, dy) ығысудан өз орнына келеді
     grow a b [s0]        s0 (әдепкі 0) масштабтан 1-ге өседі; бастау нүктесі CSS-те (transform-origin)
     rot a b d0 d1        d0°-тан d1°-қа бұрылады
     along a b id         id жолымен жүреді (элемент 0,0 нүктесінде салынады)
     type a b             мәтін әріптеп жазылады
   Бір элементте бірнеше әрекет болуы мүмкін: data-a="in .1 .2; move .1 .3 0 40".
   Камера: сахнаның data-cam="z0 z1 x0 x1 y0 y1". Қозғалыс азайтылса, әр сахна бірден толық күйінде көрінеді (p = 1). */
(() => {
  "use strict";
  const { $, $$, seg, lerp, io, eo } = window.AO17Kit;
  const cfg = JSON.parse($("#film-cfg").textContent);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sep = cfg.lang === "en" ? [",", "."] : [" ", ","];
  const nf = (v, d) => {
    const s = Math.abs(v).toFixed(d), [i, f] = s.split(".");
    return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, sep[0]) + (f ? sep[1] + f : "");
  };

  function parse(el) {
    const ops = el.dataset.a.split(";").map((s) => s.trim().split(/\s+/)).filter((x) => x[0]).map(([k, ...a]) => ({ k, a: a.map((v) => (isNaN(+v) ? v : +v)) }));
    const it = { el, ops, last: {}, fade: ops.some((o) => o.k === "in" || o.k === "out"), tf: ops.some((o) => ["move", "grow", "rot", "along"].includes(o.k)) };
    for (const o of ops) {
      if (o.k === "draw") { el.setAttribute("pathLength", 1); el.style.strokeDasharray = 1; el.style.strokeDashoffset = 1; }
      if (o.k === "type") it.full = el.textContent;
      if (o.k === "along") { o.path = document.getElementById(o.a[2]); o.len = o.path.getTotalLength(); }
    }
    return it;
  }
  function set(it, key, v, fn) { if (it.last[key] !== v) { it.last[key] = v; fn(v); } }
  function apply(it, p) {
    let op = 1, tx = 0, ty = 0, sc = 1, rot = 0;
    for (const o of it.ops) {
      const k = seg(p, o.a[0], o.a[1]);
      switch (o.k) {
        case "in": op *= eo(k); break;
        case "out": op *= 1 - k; break;
        case "draw": set(it, "d", (1 - eo(k)).toFixed(4), (v) => { it.el.style.strokeDashoffset = v; }); break;
        case "lit": set(it, "l", p >= o.a[0], (v) => it.el.classList.toggle("lit", v)); break;
        case "count": set(it, "t", nf(lerp(o.a[2], o.a[3], eo(k)), o.a[4] || 0), (v) => { it.el.textContent = v; }); break;
        case "move": { const e = 1 - eo(k); tx += o.a[2] * e; ty += o.a[3] * e; break; }
        case "grow": sc *= lerp(o.a.length > 2 ? o.a[2] : 0, 1, eo(k)); break;
        case "rot": rot += lerp(o.a[2], o.a[3], io(k)); break;
        case "along": { const pt = o.path.getPointAtLength(o.len * io(k)); tx += pt.x; ty += pt.y; break; }
        case "type": set(it, "t", it.full.slice(0, Math.round(it.full.length * k)), (v) => { it.el.textContent = v; }); break;
      }
    }
    if (it.fade) set(it, "o", op.toFixed(3), (v) => { it.el.style.opacity = v; });
    if (it.tf) set(it, "f", `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`, (v) => { it.el.style.transform = v; });
  }

  const inner = $$("#stage .sc").map((sc) => {
    const items = $$("[data-a]", sc).map(parse);
    const c = (sc.dataset.cam || "1 1.06 0 0 0 0").split(/\s+/).map(Number);
    return (p, s, ctx) => {
      const q = still ? 1 : p;
      for (const it of items) apply(it, q);
      return { z: lerp(c[0], c[1], io(p)), x: lerp(c[2], c[3], p) * (ctx.portrait ? .3 : 1), y: lerp(c[4], c[5], p) };
    };
  });
  window.AO17Engine({
    dur: cfg.dur, drone: cfg.drone, ambient: cfg.ambient, i18n: cfg.i18n, inner,
    beat: (ch, thump) => thump(ch === inner.length - 1 ? 41 : 52, ch === inner.length - 1 ? 2.2 : 1.1, ch === inner.length - 1 ? .7 : .4),
  });
})();
