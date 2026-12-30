/* © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Барлық академиялар» беті (academies.html): бәрі бірден көрінеді, іздеу, бағыт және «кімге» сүзгілері бірге жұмыс істейді.
   Карталарды tools/academy/registry.py жасайды; JS тек көрсетеді не жасырады. Сүзгі мекенжайда тұрады (?g=tech&for=s&full=1&q=python),
   сондықтан сілтемемен бөлісуге болады. Мәтінді салыстыру main.js-тегі AO17Search.fold арқылы: «катер» де, «қатер» де табады. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const S = () => window.AO17Search;
  const hit = (hay, w) => (S() ? S().hit(hay, w, true) > 0 : hay.includes(w));   // қысқа сөз басқа сөздің ішінен табылмайды
  const fold = (s) => (S() ? S().fold(s) : String(s || "").toLowerCase());
  // Ескі сегіз бағыттың кілттері (бұрынғы сілтемелер) жаңасына апарады
  const OLD = { core: "edu", skill: "prof", pro: "uni", intl: "uni", market: "money", d8: "uni" };

  function init() {
    const input = $("#acat-q");
    if (!input) return;
    const root = $(".acat"), aud = $("#acat-for"), full = $(".acat-full"), all = $(".acat-all"), row = $(".acat-dirs"), empty = $(".acat-empty"), count = $(".acat-count");
    const dirs = $$(".acat-dir"), secs = $$(".acat-sec");
    const cards = $$(".acat-card").map((el) => ({ el, li: el.parentElement, g: el.dataset.g, f: el.dataset.for || "", w: !!el.dataset.full, q: fold(el.dataset.q) }));
    const names = Object.fromEntries(dirs.map((d) => [d.dataset.g, $(".acat-dname", d).textContent]));
    const st = { g: "", f: "", w: false, q: "" };
    const words = (q) => fold(q).split(/\s+/).filter(Boolean);
    const find = (g, f, q, any) => { const w = words(q); return cards.filter((c) => (!g || c.g === g) && (!f || c.f.includes(f)) && (any || !st.w || c.w) && w.every((x) => hit(c.q, x))); };

    const clear = document.createElement("button");
    clear.type = "button";
    clear.textContent = "Тазалау";
    clear.addEventListener("click", () => { reset(); input.focus(); });
    count.appendChild(clear);

    function apply(push) {
      const hit = new Set(find(st.g, st.f, st.q)), n = hit.size, idle = !st.g && !st.f && !st.w && !st.q.trim();
      cards.forEach((c) => { c.li.hidden = !hit.has(c); });
      secs.forEach((s) => {
        const own = cards.filter((c) => c.g === s.dataset.g), k = own.filter((c) => hit.has(c)).length;
        s.hidden = !k;
        $(".acat-n", s).textContent = (k && k < own.length ? `${k} / ` : "") + `${own.length} академия`;   // тақырыптағы сан көрініп тұрғанмен бірдей
      });
      root.classList.toggle("acat-idle", idle);
      $("#acat-shown").textContent = n;
      $("#acat-lbl").textContent = "академия" + (idle ? "" : ": " + [st.g && names[st.g], st.f && aud.selectedOptions[0].textContent.toLowerCase(), st.w && "барлық форматы бар", st.q.trim() && `«${st.q.trim()}»`].filter(Boolean).join(", "));
      clear.hidden = idle || !n;
      dirs.forEach((d) => { const on = d.dataset.g === st.g; d.classList.toggle("on", on); on ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"); });
      all.classList.toggle("on", !st.g);
      all.setAttribute("aria-pressed", String(!st.g));
      input.parentElement.classList.toggle("is-on", !!st.q.trim());
      aud.parentElement.classList.toggle("is-on", !!st.f);
      if (full) full.setAttribute("aria-pressed", String(st.w));
      way(n);
      if (push === false) return;
      const u = new URL(location.href);
      [["g", st.g], ["for", st.f], ["full", st.w && "1"], ["q", st.q.trim()]].forEach(([k, v]) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k)));
      history.replaceState(null, "", u.pathname + u.search);
    }

    // Бос нәтиже тұйық емес: сүзгісіз табылса - соны, болмаса сабақтардан іздеуді ұсынады
    function way(n) {
      empty.hidden = n > 0;
      empty.textContent = "";
      if (n) return;
      const q = st.q.trim(), wide = find("", "", q).length;
      const other = st.g && st.f ? find("", st.f, q).length : 0, same = st.g && st.f ? find(st.g, "", q).length : 0;   // бір ғана сүзгіні алса не қалады
      const add = (tag, text, cls, on, to) => { const e = document.createElement(tag); e.textContent = text; if (cls) { e.type = "button"; e.className = cls; e.addEventListener("click", on); } (to || empty).appendChild(e); return e; };
      add("h2", "Мұндай академия табылмады");
      add("p", q && !wide ? "Басқа сөзбен жазып көр не сабақтардың ішінен ізде: сен іздеген тақырып бір академияның сабағы болуы мүмкін." : "Таңдалған сүзгілерге бірден сай келетін академия жоқ.");
      const box = add("div", "");
      const show = (text, g, f, first) => add("button", text, first ? "btn" : "btn secondary", () => { st.g = g; st.f = f; aud.value = f; apply(); input.focus({ preventScroll: true }); }, box);
      if (other) show(`${aud.selectedOptions[0].textContent}: ${other} академия`, "", st.f, true);
      if (same) show(`${names[st.g]}: ${same} академия`, st.g, "", !other);
      if (wide && (st.g || st.f) && !other && !same) show(q ? `Барлық бағыттан көрсету: ${wide}` : `Бәрін көрсету: ${wide}`, "", "", true);
      const any = st.w ? find(st.g, st.f, q, true).length : 0;   // формат сүзгісі ғана кедергі болса
      if (any) add("button", `Форматына қарамай көрсету: ${any}`, box.children.length ? "btn secondary" : "btn", () => { st.w = false; apply(); input.focus({ preventScroll: true }); }, box);
      if (q && S()) add("button", `«${q}»: сабақтардан іздеу`, wide ? "btn secondary" : "btn", () => S().open(q), box);
      if (q) add("button", "Іздеуді тазалау", "btn secondary", () => { reset(); input.focus(); }, box);
    }
    function reset() { st.g = st.f = st.q = ""; st.w = false; input.value = aud.value = ""; apply(); }

    const still = () => document.documentElement.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = (smooth) => {
      const on = $(".acat-dir.on", row) || all;
      row.scrollTo({ left: on.offsetLeft - row.offsetLeft - 40, behavior: smooth ? "smooth" : "auto" });
      // бағыт таңдалса ғана жылжиды: нәтиже жабысқақ жолақтың астынан басталады; «Бәрі» басылғанда бет орнында қалады
      if (st.g) count.parentElement.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
    };
    const pick = (g) => { st.g = st.g === g ? "" : g; apply(); show(!still()); };
    dirs.forEach((d) => d.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); pick(d.dataset.g); }));
    all.addEventListener("click", () => { st.g = ""; apply(); show(!still()); });
    aud.addEventListener("change", () => { st.f = aud.value; apply(); });
    if (full) full.addEventListener("click", () => { st.w = !st.w; apply(); });
    let t = 0;
    const typed = () => { clearTimeout(t); st.q = input.value.slice(0, 60); apply(); };
    input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(typed, 120); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && input.value) { e.preventDefault(); input.value = ""; typed(); }
      if (e.key === "Enter") {   // жалғыз нәтиже болса - бірден соған өтеді
        typed();
        const hit = find(st.g, st.f, st.q);
        if (hit.length === 1 && st.q.trim()) location.href = hit[0].el.href; else input.blur();
      }
    });

    const p = new URLSearchParams(location.search), g0 = OLD[p.get("g")] || p.get("g");
    st.g = names[g0] ? g0 : "";
    st.f = /^[suc]$/.test(p.get("for") || "") ? p.get("for") : "";
    st.w = !!full && p.get("full") === "1";
    st.q = (p.get("q") || "").slice(0, 60);
    try { root.classList.toggle("is-in", !!localStorage.getItem("ao17:auth")); } catch (e) { /* жеке режим */ }   // кірген адамға «кіру керек» белгісі керек емес
    input.value = st.q;
    aud.value = st.f;
    apply(false);
    const nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
    if (st.g && nav.type !== "back_forward") requestAnimationFrame(() => show(false));   // ?g= - бет сол бағыттан ашылады
    progress(cards);
  }

  // Оқу прогресі: тек осы құрылғыда басталған академияда, нақты сандармен (main.js AO17Search.progress, ao-acad.js)
  function progress(cards) {
    const X = window.AOAcad;
    let dg = null;
    try { dg = X && X.fromLocal(window.localStorage); } catch (e) { /* жеке режим */ }
    cards.forEach(({ el }) => {
      const s = S() && S().progress(el.dataset.id, dg), slot = $(".acat-prog", el);
      if (!s || !s.total || !(s.done || s.started)) return;
      slot.innerHTML = `<span class="acat-bar" aria-hidden="true"><i style="width:${Math.round((100 * s.done) / s.total)}%"></i></span>` +
        `<span class="acat-pt">${s.done} / ${s.total} сабақ аяқталды${s.started ? `, ${s.started} басталды` : ""}</span>`;
      slot.hidden = false;
      el.classList.add("has-prog");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
