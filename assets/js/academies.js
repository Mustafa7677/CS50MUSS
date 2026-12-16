/* © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Барлық академиялар» беті (academies.html): іздеу, санат және «кімге арналған» сүзгісі.
   Карталарды tools/academy/registry.py жасайды; JS тек көрсету/жасыру. Сүзгі мекенжайда сақталады (?g=tech&for=s&q=python),
   сондықтан сілтемемен бөлісуге және «Артқа» батырмасымен қайтуға болады. JS жоқ болса - барлық академия көрінеді. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").trim();

  function init() {
    const input = $("#acat-q");
    if (!input) return;
    const cards = $$(".acat-card"), secs = $$(".acat-sec"), shown = $("#acat-shown"), empty = $(".acat-empty");
    const st = { g: "", f: "", q: "" };

    function apply(push) {
      const words = norm(st.q).split(/\s+/).filter(Boolean);
      let n = 0;
      cards.forEach((c) => {
        const ok = (!st.g || c.dataset.g === st.g) && (!st.f || (c.dataset.for || "").includes(st.f)) &&
          words.every((w) => c.dataset.q.includes(w));
        c.hidden = !ok;
        if (ok) n++;
      });
      secs.forEach((s) => { s.hidden = !$$(".acat-card", s).some((c) => !c.hidden); });
      shown.textContent = n;
      empty.hidden = n > 0;
      $$(".acat-chip[data-g]").forEach((b) => { const on = b.dataset.g === st.g; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      $$(".acat-chip[data-for]").forEach((b) => { const on = b.dataset.for === st.f; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      if (push !== false) {
        const u = new URL(location.href);
        [["g", st.g], ["for", st.f], ["q", st.q.trim()]].forEach(([k, v]) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k)));
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      }
    }

    const p = new URLSearchParams(location.search);
    st.g = $$(".acat-chip[data-g]").some((b) => b.dataset.g && b.dataset.g === p.get("g")) ? p.get("g") : "";   // тек бар бағыт (ескі ?g=intl - барлығы)
    st.f = /^[suc]$/.test(p.get("for") || "") ? p.get("for") : "";
    st.q = (p.get("q") || "").slice(0, 60);
    input.value = st.q;

    $(".acat-tools").addEventListener("click", (e) => {
      const b = e.target.closest(".acat-chip");
      if (!b) return;
      if ("g" in b.dataset) st.g = b.dataset.g; else st.f = b.dataset.for;
      apply();
    });
    let t = 0;
    input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { st.q = input.value.slice(0, 60); apply(); }, 120); });
    input.addEventListener("keydown", (e) => { if (e.key === "Escape" && input.value) { input.value = ""; st.q = ""; apply(); } });
    apply(false);
    progress(cards);
  }

  // Оқу прогресі: тек осы құрылғыда басталған академияларда (assets/js/ao-acad.js, ao-catalog.js). Басталмаса - ештеңе көрсетілмейді.
  function progress(cards) {
    const X = window.AOAcad;
    if (!X || typeof X.fromLocal !== "function") return;
    let dg;
    try { dg = X.fromLocal(window.localStorage); } catch (e) { return; }
    const by = {};
    X.academies().forEach((a) => { by[a.id] = a; });
    cards.forEach((c) => {
      const a = by[c.dataset.id], slot = $(".acat-prog", c);
      if (!a || !slot) return;
      const st = X.academyStats(a, dg);
      if (!st.total || !(st.done || st.started)) return;
      const pct = Math.round((100 * st.done) / st.total);
      slot.innerHTML = `<span class="acat-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>` +
        `<span class="acat-pt">${st.done} / ${st.total} сабақ аяқталды${st.started ? `, ${st.started} басталды` : ""}</span>`;
      slot.hidden = false;
      c.classList.add("has-prog");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
