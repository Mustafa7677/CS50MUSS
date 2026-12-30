/* © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md. tools/academy/winglite.py: формат жолағы мен «Ойын мен карточка».
   Сақтау: localStorage["ao17:<академия>"].fmt (w, g, srs). Ойын, карточка және дерегі батырма басылғанда ғана жүктеледі. */
(() => {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), nav = $("[data-wl]"), sec = $("[data-wl-src]");
  if (!nav) return;
  const ROOT = document.currentScript.src.replace(/assets\/js\/.*/, ""), LID = nav.dataset.wl, KEY = nav.dataset.wlKey, t0 = Date.now();
  const obj = (v) => v && typeof v === "object" && !Array.isArray(v);   // бүлінген жад бетті сындырмайды
  const get = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return obj(v) ? v : {}; } catch (e) { return {}; } };
  const sub = (o, k) => (obj(o[k]) ? o[k] : (o[k] = {}));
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
  // «Мәтін»: оқушы сабақтың соңына жетті және бетте 45 секундтан кем болған жоқ (ерте жетсе, сол жерде тұрған уақыты да саналады)
  const end = sec || $("#quiz");
  if (end) {
    let at = 0;
    const o = new IntersectionObserver((e) => { at = e[e.length - 1].isIntersecting; read(); }, { threshold: .2 });
    const read = () => { const left = t0 + 45e3 - Date.now(); if (!at) return; if (left > 0) setTimeout(read, left); else { o.disconnect(); at = 0; raise("r"); } };
    o.observe(end);
  }
  document.addEventListener("ao17:cine-end", () => raise("f"));
  addEventListener("focus", paint);
  document.addEventListener("click", () => setTimeout(paint, 400));
  paint();
  if (!sec) return;
  let open = "";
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
    const k = b.dataset.wlOpen || "k", mark = (v) => sec.querySelectorAll("[data-wl-open]").forEach((x) => x.setAttribute("aria-expanded", x.dataset.wlOpen === v));
    if (k === open) return b.dataset.wlOpen && box.scrollIntoView({ block: "nearest" });   // екі рет басу ойынды басынан бастамайды
    open = k;
    mark(k);
    box.innerHTML = '<p role="status">Ашылып жатыр...</p>';
    try {
      await load(sec.dataset.wlSrc);
      await load("assets/js/ao-wings-lite-cards.js");
      if (k === open) await AO17LiteOpen(k, box, AO17Lite[LID], api, load, () => k === open);   // баяу желіде соңғы таңдалғаны ғана ашылады
    } catch (x) { if (k !== open) return; open = ""; mark(""); box.innerHTML = '<p role="alert">Ашылмады. Интернетті тексеріп, қайта бас.</p>'; }
  });
})();
