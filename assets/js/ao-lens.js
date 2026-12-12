// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
// «Бір ұғым, бес түсіндіру»: түсіндіру тәсілін ауыстырғыш (tools/math_lens.py, docs/EXPLANATION-STANDARD.md, 8-бөлім).
// Кез келген бетте қайта қолданылады: <section class="ao-lens"> ішінде role="tablist" қойындылары (data-lens) және
// role="tabpanel" панельдері (сол data-lens) болса жеткілікті. JS жоқ болса, барлық түсіндіру қатар көрінеді.
// Таңдау бүкіл платформаға ортақ: localStorage кілті ao17:lens, мәні - тәсілдің id-і («simple», «analogy», ...).
// Бір бетте бірнеше блок болса, бәрі бірге ауысады. Пернетақта: ← → Home End (WAI-ARIA tabs, автоматты таңдау).
(() => {
  "use strict";
  const KEY = "ao17:lens";
  const $$ = (sel, el) => [].slice.call((el || document).querySelectorAll(sel));
  const read = () => { try { const v = localStorage.getItem(KEY); return typeof v === "string" && /^[a-z]{2,16}$/.test(v) ? v : null; } catch (e) { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* жеке режим: таңдау тек осы бетте */ } };

  function select(box, id, focus) {
    const tabs = $$('[role="tab"]', box);
    const tab = tabs.find((t) => t.getAttribute("data-lens") === id) || tabs[0];
    if (!tab) return;
    const cur = tab.getAttribute("data-lens");
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    $$('[role="tabpanel"]', box).forEach((p) => { p.hidden = p.getAttribute("data-lens") !== cur; });
    box.setAttribute("data-lens-now", cur);
    if (focus) tab.focus();
  }

  function selectAll(id, origin, focus) {
    $$(".ao-lens.is-on").forEach((b) => select(b, id, focus && b === origin));
  }

  function init(box) {
    if (box.classList.contains("is-on")) return;
    const list = box.querySelector('[role="tablist"]');
    const tabs = $$('[role="tab"]', box);
    if (!list || !tabs.length) return;
    box.classList.add("is-on");
    list.hidden = false;
    $$(".ao-lens-next", box).forEach((p) => { p.hidden = false; });
    select(box, read(), false);
    const pick = (t, focus) => {
      const id = t.getAttribute("data-lens");
      save(id);
      selectAll(id, box, focus);
      box.dispatchEvent(new CustomEvent("ao-lens", { bubbles: true, detail: { lens: id } }));
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => pick(t, true));
      t.addEventListener("keydown", (e) => {
        const k = e.key;
        let j = null;
        if (k === "ArrowRight" || k === "ArrowDown") j = (i + 1) % tabs.length;
        else if (k === "ArrowLeft" || k === "ArrowUp") j = (i - 1 + tabs.length) % tabs.length;
        else if (k === "Home") j = 0;
        else if (k === "End") j = tabs.length - 1;
        if (j === null) return;
        e.preventDefault();
        pick(tabs[j], true);
      });
    });
    // «Келесі түсіндіру»: келесі қойынды (соңғысынан кейін - біріншісі), фокус жаңа қойындыға, блоктың басы көрінеді
    $$("[data-lens-next]", box).forEach((b) => b.addEventListener("click", () => {
      const now = box.getAttribute("data-lens-now");
      const i = tabs.findIndex((t) => t.getAttribute("data-lens") === now);
      pick(tabs[(i + 1) % tabs.length], true);
      if (list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: "start" });
    }));
  }

  function boot() { $$(".ao-lens").forEach(init); }
  // басқа қойындыда таңдау өзгерсе, осы бет те ауысады
  window.addEventListener("storage", (e) => { if (e.key === KEY && e.newValue) selectAll(e.newValue, null, false); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.AO17_LENS = { key: KEY, boot };
})();
