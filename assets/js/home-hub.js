/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Басты беттің күнделікті оқу орталығы (index.html #today, tools/home_hub.py).
   Мұнда тек оқушының өз құрылғысындағы нақты дерек көрсетіледі:
     * сәлемдесу: профильде аты жазылса - атымен (cs50kz:progress.name);
     * «Жалғастыру»: академияда басталған не келесі сабақ (assets/js/ao-student.js resume, ao-acad.js, ao-catalog.js).
       Бұл үш файл академияда прогресс бар болса ғана жүктеледі; жоқ болса блок жасырын қалады.
   Курстардағы (лекциялар) прогресті main.js myCourses() осы блоктың ішіндегі .my-courses-қа салады. */
(function () {
  "use strict";
  const hub = document.querySelector(".hh");
  if (!hub) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const get = (k) => { try { return window.localStorage.getItem(k); } catch (e) { return null; } };

  // Сәлемдесу
  try {
    const name = (JSON.parse(get("cs50kz:progress") || "{}") || {}).name;
    const hi = hub.querySelector(".hh-hi");
    if (hi && typeof name === "string" && name.trim()) hi.textContent = `Сәлем, ${name.trim().split(/\s+/)[0]}!`;
  } catch (e) { /* бұзылған жазба - әдепкі сәлем қалады */ }

  // Академиядағы прогресс бар ма: ao-acad.js оқитын кілттердің бәрі «ao17:» деп басталады (3D зертхана, академиялар, бұлттағы көшірме)
  const keys = [];
  try { for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e) { return; }
  if (!keys.some((k) => k && k.startsWith("ao17:"))) return;

  const base = new URL("../../", document.currentScript ? document.currentScript.src : location.href).href;
  const load = (rel) => new Promise((ok, bad) => {
    const s = document.createElement("script");
    s.src = base + rel; s.onload = ok; s.onerror = bad;
    document.head.appendChild(s);
  });
  load("assets/js/ao-catalog.js").then(() => load("assets/js/ao-acad.js")).then(() => load("assets/js/ao-student.js")).then(() => {
    const X = window.AOAcad, S = window.AOStudent;
    if (!X || !S) return;
    const r = S.resume(X, X.fromLocal(window.localStorage));
    if (!r) return;
    const box = hub.querySelector(".hh-resume");
    const pct = r.total ? Math.round((100 * r.done) / r.total) : 0;
    box.innerHTML = `<p class="hh-rk">${r.kind === "started" ? "Басталған сабақ" : "Келесі сабақ"}</p>
      <h3 class="hh-rt">${esc(r.L.t || r.L.id)}</h3>
      <p class="hh-ra">${esc(r.a.kk)} · ${r.done} / ${r.total} сабақ аяқталды</p>
      <span class="hh-rbar" aria-hidden="true"><i style="width:${pct}%"></i></span>
      <a class="btn gold hh-rgo" href="${esc(base + X.href(r.a, r.L))}">Жалғастыру</a>`;
    box.hidden = false;
  }).catch(() => { /* желі жоқ - блок жасырын қалады */ });
})();
