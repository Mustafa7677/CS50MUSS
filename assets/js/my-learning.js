/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Менің оқуым» бетінің жоғарғы шолуы (academy/study.html #ml, tools/academy_build.py study_html).
   Тек оқушының өз құрылғысындағы нақты дерек:
     * «Жалғастыру»: академияда басталған не келесі сабақ (ao-student.js resume, ao-acad.js, ao-catalog.js);
     * басталған академиялар: әрқайсысында аяқталған сабақ саны және келесі сабаққа сілтеме (ao-acad.js academyStats);
     * серия: қатарынан неше күн оқыды, ең ұзын серия, белсенді күндер (yurt.js AO17Yurt.read - «Менің шаңырағым» есептейтін сан).
   Курстардағы (лекциялар) прогресті main.js myCourses() осы блоктың ішіндегі .my-courses-қа салады.
   Дерек жоқ болса, бет ештеңе ойдан қоспайды: бос күйдегі мәтін мен сілтемелер қалады. */
(function () {
  "use strict";
  const ml = document.getElementById("ml");
  if (!ml) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const root = new URL("../../", document.currentScript ? document.currentScript.src : location.href).href;
  const pct = (d, t) => (t ? Math.min(100, Math.round((100 * d) / t)) : 0);
  const day = (n) => `${n} күн`;

  // Серия
  try {
    const Y = window.AO17Yurt;
    const st = Y && typeof Y.read === "function" ? Y.read() : null;
    if (st && (st.activeDays > 0 || st.streak > 0)) {
      const box = document.getElementById("ml-streak");
      box.querySelector(".ml-sn").textContent = st.streak;
      box.querySelector(".ml-sl").textContent = st.streak > 0 ? "күн қатарынан оқып келесіз" : "бүгін оқысаңыз, серия басталады";
      box.querySelector(".ml-sb").textContent = `Ең ұзын серия: ${day(st.best)} · белсенді күн: ${st.activeDays}`;
      box.hidden = false;
    }
  } catch (e) { /* бұзылған жазба - серия көрсетілмейді */ }

  const X = window.AOAcad, S = window.AOStudent;
  if (!X || !S || typeof X.academies !== "function") return;
  let dg;
  try { dg = X.fromLocal(window.localStorage); } catch (e) { return; }

  // «Жалғастыру»
  const r = S.resume(X, dg);
  if (r) {
    const box = document.getElementById("ml-resume");
    box.innerHTML = `<p class="ml-rk">${r.kind === "started" ? "Басталған сабақ" : "Келесі сабақ"}</p>
      <h3 class="ml-rt">${esc(r.L.t || r.L.id)}</h3>
      <p class="ml-ra">${esc(r.a.kk)} · ${r.done} / ${r.total} сабақ аяқталды</p>
      <span class="ml-bar" aria-hidden="true"><i style="width:${pct(r.done, r.total)}%"></i></span>
      <a class="btn gold ml-go" href="${esc(root + X.href(r.a, r.L))}">Жалғастыру</a>`;
    box.classList.add("ml-on");
  }

  // Басталған академиялар: соңғы оқылғаны бірінші
  const rows = [];
  X.academies().forEach((a, order) => {
    const s = X.academyStats(a, dg);
    if (!s.done && !s.started) return;
    const lessons = Array.isArray(a.lessons) ? a.lessons : [];
    let next = null;
    for (const L of lessons) { const t = X.lessonState(a, L, dg).state; if (t === "started") { next = L; break; } if (t === "none" && !next) next = L; }
    rows.push({ a, s, next, order });
  });
  if (!rows.length) return;
  rows.sort((x, y) => (y.s.last || 0) - (x.s.last || 0) || x.order - y.order);
  const list = document.getElementById("ml-acads");
  list.querySelector("ul").innerHTML = rows.map(({ a, s, next }) => `<li class="ml-ac">
      <div class="ml-acb"><h4>${esc(a.kk)}</h4>
        <p>${s.done} / ${s.total} сабақ аяқталды${s.started ? ` · ${s.started} басталған` : ""}${s.score != null ? ` · орташа нәтиже ${s.score}%` : ""}</p>
        <span class="ml-bar" aria-hidden="true"><i style="width:${pct(s.done, s.total)}%"></i></span></div>
      ${next ? `<a class="ml-acgo" href="${esc(root + X.href(a, next))}">Келесі: ${esc(next.t || next.id)}</a>` : `<span class="ml-acdone">Барлық сабақ аяқталды</span>`}
    </li>`).join("");
  list.hidden = false;
})();
