/* © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Барлық академиялар» беті (academies.html): алты бағыт, іздеу және «кімге арналған» сүзгісі. Академиялар бағытты
   басқанда ғана ашылады, іздеу кез келген академияны бірден табады (Enter - жалғыз нәтижеге өту).
   Карталарды tools/academy/registry.py жасайды; JS тек көрсету/жасыру. Сүзгі мекенжайда сақталады (?g=tech&for=s&q=python),
   сондықтан сілтемемен бөлісуге және «Артқа» батырмасымен қайтуға болады. JS жоқ болса - барлық академия көрінеді. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").trim();

  // Бағыттың кілті: алты бағыттың бірі, «all» (барлығы) не бос (тек бағыттар). Ескі сегіз бағыттың кілттері жаңасына апарады.
  const OLD = { core: "edu", skill: "prof", pro: "uni", intl: "uni", market: "money", d8: "uni" };

  function init() {
    const input = $("#acat-q");
    if (!input) return;
    const root = document.querySelector(".acat") || document.body;
    const cards = $$(".acat-card"), secs = $$(".acat-sec"), shown = $("#acat-shown"), lbl = $("#acat-lbl"), empty = $(".acat-empty");
    const dirs = $$(".acat-dir"), all = $(".acat-all");
    const keys = dirs.map((d) => d.dataset.g);
    const st = { g: "", f: "", q: "" };

    function apply(push) {
      const words = norm(st.q).split(/\s+/).filter(Boolean);
      // іздеу бәрінен табады; бағыт не «кімге» сүзгісі таңдалмаса - академиялар жасырын, тек алты бағыт көрінеді
      const idle = !words.length && !st.g && !st.f;
      const g = words.length || st.g === "all" ? "" : st.g;
      let n = 0;
      cards.forEach((c) => {
        const ok = !idle && (!g || c.dataset.g === g) && (!st.f || (c.dataset.for || "").includes(st.f)) &&
          words.every((w) => c.dataset.q.includes(w));
        c.hidden = !ok;
        if (ok) n++;
      });
      secs.forEach((s) => { s.hidden = !$$(".acat-card", s).some((c) => !c.hidden); });
      root.classList.toggle("acat-idle", idle);
      root.classList.toggle("acat-picked", !idle);
      shown.textContent = idle ? cards.length : n;
      lbl.textContent = idle ? `академия ${keys.length} бағытта. Бағытты таңдаңыз.` : "академия көрсетілген";
      empty.hidden = idle || n > 0;
      dirs.forEach((d) => { const on = !words.length && d.dataset.g === st.g; d.classList.toggle("on", on); on ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"); });
      all.classList.toggle("on", st.g === "all");
      all.setAttribute("aria-pressed", st.g === "all");
      $$(".acat-chip[data-for]").forEach((b) => { const on = b.dataset.for === st.f; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      if (push !== false) {
        const u = new URL(location.href);
        [["g", st.g], ["for", st.f], ["q", st.q.trim()]].forEach(([k, v]) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k)));
        history.replaceState(null, "", u.pathname + u.search);
      }
    }

    const p = new URLSearchParams(location.search);
    const g0 = OLD[p.get("g")] || p.get("g");
    st.g = keys.includes(g0) || g0 === "all" ? g0 : "";   // тек бар бағыт
    st.f = /^[suc]$/.test(p.get("for") || "") ? p.get("for") : "";
    st.q = (p.get("q") || "").slice(0, 60);
    input.value = st.q;

    const pick = (g) => {
      st.g = st.g === g && g !== "all" ? "" : g;   // қайта басса - бағыт жабылады
      if (st.q) { st.q = ""; input.value = ""; }
      apply();
      const sec = st.g && st.g !== "all" && document.getElementById(`acat-${st.g}`);
      if (sec) sec.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    dirs.forEach((d) => d.addEventListener("click", (e) => { e.preventDefault(); pick(d.dataset.g); }));
    all.addEventListener("click", () => pick(st.g === "all" ? "" : "all"));
    $(".acat-tools").addEventListener("click", (e) => {
      const b = e.target.closest(".acat-chip[data-for]");
      if (!b) return;
      st.f = b.dataset.for;
      apply();
    });
    let t = 0;
    input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { st.q = input.value.slice(0, 60); apply(); }, 120); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && input.value) { input.value = ""; st.q = ""; apply(); }
      if (e.key === "Enter") {   // іздеу тікелей академияға: жалғыз нәтиже болса - соған өтеді
        clearTimeout(t);
        st.q = input.value.slice(0, 60);
        apply();
        const vis = cards.filter((c) => !c.hidden);
        if (vis.length === 1 && st.q.trim()) location.href = vis[0].href;
      }
    });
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
