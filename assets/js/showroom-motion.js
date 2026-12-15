/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
   8D академияларының (толқын, SE, IS) скролмен қозғалысы, showroom стилінің жалғасы (assets/css/showroom.css, 9-бөлім).
   Бетті жылжытқанда: жоғарыда сары прогресс сызығы толады; кіріспе (hero) төмен батып, сөнеді, белгішесі айналады;
   кіріспеден кейін академияның ағылшынша атауы үлкен контур әріппен көлденең жылжиды; әр бөлім экранға кіргенде мазмұны
   астынан көтеріліп, жоғарғы жиегінде сары сызық созылады; маршрут кезеңдері кезекпен шығады; бөлім тақырыбы саңылаудан көтеріледі, оң жақта бөлімнің контур нөмірі жылжиды; 8D студиясы сәл үлкейіп ашылады.
   Мәндер тек CSS айнымалылары (--sr-p, --sr-h, --sr-x, --sr-in): JS жоқ болса не қозғалыс азайтылса (prefers-reduced-motion,
   html.reduce-motion, html.lite) бет бұрынғыдай, бәрі орнында тұрады. */
(() => {
  "use strict";
  const root = document.documentElement;
  const main = document.getElementById("main");
  if (!main || !document.body.classList.contains("ao-acad") || !main.querySelector(".acx-hero, .mk-hero")) return;
  const mq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const still = () => root.classList.contains("reduce-motion") || root.classList.contains("lite") || !!(mq && mq.matches);
  if (still()) return;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  main.classList.add("sr-motion");
  const bar = document.createElement("div");
  bar.className = "sr-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  const hero = main.querySelector(":scope > .acx-hero, :scope > .mk-hero");
  const en = hero && hero.querySelector(".acx-en, .mk-en");
  let strip = null, line = null;
  if (hero && en && en.textContent.trim()) {
    strip = document.createElement("div");
    strip.className = "sr-strip";
    strip.setAttribute("aria-hidden", "true");
    line = document.createElement("span");
    line.textContent = (en.textContent.trim() + "  ·  ").repeat(4);
    strip.appendChild(line);
    hero.insertAdjacentElement("afterend", strip);
  }
  const items = [...main.querySelectorAll(":scope > section, :scope > aside, :scope > nav.acx-others, :scope > section .acx-stages > li")];
  // әр бөлімнің оң жағында контур нөмір (01, 02...): бөлім экранға кіргенде қарсы жылжиды
  const nums = [...main.querySelectorAll(":scope > section, :scope > aside, :scope > nav.acx-others")].filter((el) => el.querySelector(":scope > h2")).map((el, i) => {
    const n = document.createElement("span");
    n.className = "sr-num";
    n.setAttribute("aria-hidden", "true");
    n.textContent = String(i + 1).padStart(2, "0");
    el.appendChild(n);
    return n;
  });

  let ticking = false, on = true;
  function frame() {
    ticking = false;
    if (!on) return;
    if (still()) { stop(); return; }
    const h = window.innerHeight || root.clientHeight;
    const max = root.scrollHeight - h;
    bar.style.setProperty("--sr-p", max > 0 ? clamp(window.scrollY / max, 0, 1).toFixed(4) : "0");
    if (hero) {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--sr-h", clamp(-r.top / Math.max(r.height, 1), 0, 1).toFixed(3));
    }
    if (strip) {
      const r = strip.getBoundingClientRect();
      if (r.bottom > 0 && r.top < h) line.style.setProperty("--sr-x", ((h - r.top) * 0.5).toFixed(1));
    }
    items.forEach((el) => {
      const top = el.getBoundingClientRect().top;
      const v = clamp((h - top) / (h * 0.32), 0, 1).toFixed(3);
      if (el.dataset.srIn !== v) { el.dataset.srIn = v; el.style.setProperty("--sr-in", v); }
    });
  }
  const ask = () => { if (!ticking && on) { ticking = true; requestAnimationFrame(frame); } };
  function stop() {
    on = false;
    main.classList.remove("sr-motion");
    bar.remove();
    if (strip) strip.remove();
    nums.forEach((n) => n.remove());
    window.removeEventListener("scroll", ask);
    window.removeEventListener("resize", ask);
  }
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask);
  if (mq && mq.addEventListener) mq.addEventListener("change", ask);
  if (window.MutationObserver) new MutationObserver(ask).observe(root, { attributes: true, attributeFilter: ["class"] });
  frame();
})();
