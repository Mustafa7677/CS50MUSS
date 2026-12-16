/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Басты бет (index.html, tools/home_hub.py): ықшам оқу орталығы, екі нұсқа.
     * жаңа оқушы: «Қош келдің! Қандай бағытты үйренгің келеді?» - Бағытты таңдау, Академияларды шолу, «Қайдан бастаймын?»;
     * тұрақты оқушы (осы құрылғыда прогресс бар): «Қайта қош келдің! Бүгінгі оқуыңды жалғастыр.» - Соңғы сабақ, Менің прогресім.
   Мұнда тек оқушының өз құрылғысындағы нақты дерек көрсетіледі:
     * аты профильде жазылса - атымен (cs50kz:progress.name);
     * «Жалғастыру»: академияда басталған не келесі сабақ (assets/js/ao-student.js resume, ao-acad.js, ao-catalog.js).
       Бұл үш файл академияда прогресс бар болса ғана жүктеледі; жоқ болса блок жасырын қалады.
     * лекциялардағы (CS50x т.б.) прогресті main.js myCourses() осы блоктың ішіндегі .my-courses-қа салады. */
(function () {
  "use strict";
  const hub = document.querySelector(".hh");
  if (!hub || !hub.querySelector(".hh-for-new")) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const get = (k) => { try { return window.localStorage.getItem(k); } catch (e) { return null; } };
  const $ = (s) => hub.querySelector(s);
  const base = new URL("../../", document.currentScript ? document.currentScript.src : location.href).href;

  let p = {};
  try { p = JSON.parse(get("cs50kz:progress") || "{}") || {}; } catch (e) { p = {}; }
  const name = typeof p.name === "string" && p.name.trim() ? p.name.trim().split(/\s+/)[0] : "";
  const keys = [];
  try { for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e) { /* жеке режим */ }
  const acad = keys.some((k) => k && k.startsWith("ao17:"));
  const read = p.read && typeof p.read === "object" ? Object.keys(p.read).filter((k) => p.read[k]) : [];
  let lastLecture = p.last && typeof p.last.id === "string" && /^[\w:-]+$/.test(p.last.id) ? p.last.id : "";
  // басқа курстардың соңғы беті өз кілтінде (cs50kz:last:<курс>), CS50x-тің соңғысы болмаса - соны аламыз
  for (const k of keys) {
    const m = k && k.match(/^cs50kz:last:(python|sql|ai|web|cpp|java|en|math)$/);
    if (!m || lastLecture) continue;
    try { const o = JSON.parse(get(k)); if (o && typeof o.id === "string" && /^[\w-]+$/.test(o.id)) lastLecture = m[1] + ":" + o.id; } catch (e) { /* бұзылған жазба */ }
  }
  const back = acad || read.length > 0 || !!lastLecture;

  const hi = $(".hh-hi"), q = $(".hh-q");
  if (!back) {
    if (name) hi.textContent = `Қош келдің, ${name}!`;
    return;
  }
  hub.dataset.state = "back";
  hi.textContent = name ? `Қайта қош келдің, ${name}!` : "Қайта қош келдің!";
  q.textContent = "Бүгінгі оқуыңды жалғастыр.";
  $(".hh-for-new").hidden = true;
  $(".hh-for-back").hidden = false;
  const start = $(".st-start");
  if (start) start.hidden = true;
  const last = $(".hh-last");
  // Соңғы сабақ: алдымен лекциядағы соңғы бет (CS50x: lectures/week-N.html; басқа курс: <код>/lectures/week-N.html)
  if (lastLecture) {
    const [c, w] = lastLecture.includes(":") ? lastLecture.split(":") : ["", lastLecture];
    last.href = base + (c ? `${c}/lectures/${w}.html` : `lectures/${w}.html`);
  }
  if (!acad) return;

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
    const box = $(".hh-resume");
    const pct = r.total ? Math.round((100 * r.done) / r.total) : 0;
    const href = base + X.href(r.a, r.L);
    box.innerHTML = `<p class="hh-rk">${r.kind === "started" ? "Басталған сабақ" : "Келесі сабақ"}</p>
      <h3 class="hh-rt">${esc(r.L.t || r.L.id)}</h3>
      <p class="hh-ra">${esc(r.a.kk)} · ${r.done} / ${r.total} сабақ аяқталды</p>
      <span class="hh-rbar" aria-hidden="true"><i style="width:${pct}%"></i></span>
      <a class="btn gold hh-rgo" href="${esc(href)}">Жалғастыру</a>`;
    box.hidden = false;
    last.href = href;   // академиядағы сабақ бар болса - «Соңғы сабақ» соған апарады
  }).catch(() => { /* желі жоқ - блок жасырын қалады */ });
})();
