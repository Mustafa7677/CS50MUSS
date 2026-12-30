/* © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md. tools/academy/winglite.py: формат жолағы мен «Ойын мен карточка».
   Сақтау: localStorage["ao17:<академия>"].fmt (w, g, srs). Ойын, карточка және дерегі батырма басылғанда ғана жүктеледі. */
(() => {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), nav = $("[data-wl]"), sec = $("[data-wl-src]");
  if (!nav) return;
  const ROOT = document.currentScript.src.replace(/assets\/js\/.*/, ""), LID = nav.dataset.wl, KEY = nav.dataset.wlKey, t0 = Date.now();
  const get = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  const sub = (o, k) => (o[k] && typeof o[k] === "object" ? o[k] : (o[k] = {}));
  const fmt = () => sub(get(KEY), "fmt");
  const put = (fn) => { const s = get(KEY); fn(sub(s, "fmt")); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { const K = window.CS50KZ; if (K && K.unsaved) K.unsaved(); } };
  // тест бұрынғы кілттерден оқылады: лекция, CS сабағы, зертхана, IELTS/SAT
  function tested() {
    const [t, a] = (nav.dataset.wlTest || "").split("|");
    if (t === "lec") { const q = sub(get("cs50kz:progress"), "quiz")[a]; return q && q.best / q.total >= .7; }
    if (t === "cs") return (sub(get("cs50kz:academy"), "lessons")[a] || {}).mastered;
    if (t === "lab") return Object.keys(get("ao17:lab3d")[LID] || {}).filter((k) => !/:(predict|contrast)$/.test(k)).length >= +a;
    return t === "gd" && window.AO17Tutor && AO17Tutor.mastery(a).level === "меңгерілді";
  }
  function paint() {
    const w = sub(fmt(), "w")[LID] || {};
    nav.querySelectorAll("a").forEach((a) => {
      const on = !!(a.dataset.wing === "q" ? tested() : w[a.dataset.wing]);
      a.classList.toggle("is-on", on);
      if (on) a.title = "Аяқталды"; else a.removeAttribute("title");
    });
  }
  function raise(k) {
    if ((sub(fmt(), "w")[LID] || {})[k]) return false;
    put((f) => { sub(sub(f, "w"), LID)[k] = Date.now(); });
    paint();
    return true;
  }
  const seen = (n, fn) => { if (n) new IntersectionObserver((e, o) => { if (e[0].isIntersecting && fn() !== 0) o.disconnect(); }, { threshold: .2 }).observe(n); };
  document.addEventListener("ao17:cine-end", () => raise("f"));
  seen(sec || $("#quiz"), () => (Date.now() - t0 < 45e3 ? 0 : raise("r")));
  addEventListener("focus", paint);
  document.addEventListener("click", () => setTimeout(paint, 400));
  paint();
  if (!sec) return;
  const box = $("[data-wl-box]", sec), load = (s) => CS50KZ.loadScript(s);
  const api = {
    LID, ROOT, fmt, put, sub, raise,
    esc: (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`),
    still: () => $("html").classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
  sec.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-wl-open], a[href='#wp-k']");
    if (!b) return;
    e.preventDefault();
    const k = b.dataset.wlOpen || "k";
    sec.querySelectorAll("[data-wl-open]").forEach((x) => x.setAttribute("aria-expanded", x.dataset.wlOpen === k));
    box.innerHTML = '<p role="status">Ашылып жатыр...</p>';
    try {
      await load(sec.dataset.wlSrc);
      await load("assets/js/ao-wings-lite-cards.js");
      await AO17LiteOpen(k, box, AO17Lite[LID], api, load);
    } catch (x) { box.innerHTML = '<p role="alert">Ашылмады. Интернетті тексеріп, қайта бас.</p>'; }
  });
})();
