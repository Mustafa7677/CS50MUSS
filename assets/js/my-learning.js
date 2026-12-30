/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Менің оқуым» бетінің жоғарғы шолуы (academy/study.html #ml, tools/academy_build.py my_learning_html).
   Тек оқушының өз құрылғысындағы нақты дерек (assets/js/ao-wings-me.js AO17Me есептейді, кабинетпен бір сан):
     * «Жалғастыру»: академияда басталған не келесі сабақ, көтерілген қанаттары;
     * басталған академиялар: аяқталған сабақ, қанат, емтихан, бүгінгі карточка және келесі сабаққа сілтеме;
     * қатарынан неше күн оқыды, ең ұзағы, белсенді күндер (yurt.js AO17Yurt.read - «Менің шаңырағым» есептейтін сан).
   Курстардағы (лекциялар) прогресті main.js myCourses() осы блоктың ішіндегі .my-courses-қа салады.
   Дерек жоқ болса, бет ештеңе ойдан қоспайды: бос күйдегі мәтін мен сілтемелер қалады. */
(function () {
  "use strict";
  const ml = document.getElementById("ml");
  if (!ml) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const root = new URL("../../", document.currentScript ? document.currentScript.src : location.href).href;
  const pct = (d, t) => (t ? Math.min(100, Math.round((100 * d) / t)) : 0);
  const bar = (a) => `<span class="ml-bar" aria-hidden="true"><i style="width:${pct(a.done, a.total)}%"></i></span>`;

  // Қатарынан күн
  function streak() {
    try {
      const Y = window.AO17Yurt;
      const st = Y && typeof Y.read === "function" ? Y.read() : null;
      if (st && (st.activeDays > 0 || st.streak > 0)) {
        const box = document.getElementById("ml-streak");
        box.querySelector(".ml-sn").textContent = st.streak;
        box.querySelector(".ml-sl").textContent = st.streak > 0 ? "күн қатарынан оқып келесің" : "күн қатарынан. Бүгін оқысаң, санақ басталады";
        box.querySelector(".ml-sb").textContent = `Ең ұзағы: ${st.best} күн · белсенді күн: ${st.activeDays}`;
        box.hidden = false;
      }
    } catch (e) { /* бұзылған жазба - күн саны көрсетілмейді */ }
  }

  function draw() {
    streak();
    const Me = window.AO17Me;
    if (!Me || !window.AO_CATALOG) return;
    const R = Me.local(), rows = R.started.filter((a) => a.type !== "course");
    if (!rows.length) {
      const e = R.started.length && ml.querySelector(".ml-empty");
      if (e) e.textContent = "Курстарың төменде тұр. Басқа академиядан сабақ ашсаң, тоқтаған жерің осы жерде көрінеді.";   // лекция оқып жүрген оқушыға «ештеңе басталмаған» демейміз
      return;
    }

    // «Жалғастыру»: соңғы ашылған академияның сабағы, басталғаны не келесісі («Келесі қадам» ережесі: ao-next.js academies())
    const open = rows.find((a) => a.cur);
    if (open) {
      const L = open.cur, box = document.getElementById("ml-resume");
      box.innerHTML = `<p class="ml-rk">${L.kind === "begun" ? "Басталған сабақ" : "Келесі сабақ"}</p>
        <h3 class="ml-rt">${esc(L.t)}</h3>
        <p class="ml-ra">${esc(open.kk)} · ${open.done} / ${open.total} сабақ аяқталды</p>
        ${L.w.length && L.have.length ? Me.marks(L) : bar(open)}
        <a class="btn gold ml-go" href="${esc(root + L.href)}">Жалғастыру</a>`;
      box.classList.add("ml-on");
    }

    // Басталған академиялар: соңғы ашылғаны бірінші; көп болса, қалғаны жабық тізімде
    const list = document.getElementById("ml-acads"), cut = rows.length > 5 ? 4 : rows.length, was = list.querySelector("details[open]");
    const item = (a) => {
      const f = [`${a.done} / ${a.total} сабақ аяқталды`];
      if (a.begun) f.push(`${a.begun} басталған`);
      if (a.wings) f.push(`${a.wings} қанат`);
      if (a.exam) f.push(`емтихан ${a.exam.best}%`);
      return `<li class="ml-ac">
        <div class="ml-acb"><h4>${esc(a.kk)}</h4>
          <p>${f.join(" · ")}</p>
          ${bar(a)}</div>
        ${a.cur ? `<a class="ml-acgo" href="${esc(root + a.cur.href)}">${a.cur.kind === "begun" ? "Жалғастыру" : "Келесі"}: ${esc(a.cur.t)}</a>` : `<span class="ml-acdone">Барлық сабақ аяқталды</span>`}
        ${a.due ? `<a class="ml-acgo" href="${esc(root + a.dueHref)}">Бүгін қайталайтын ${a.dueN} карточка</a>` : ""}
        ${a.miss ? `<a class="ml-acgo" href="${esc(root + a.missHref)}">Қате кеткен ${a.miss} сұрақты қайта шешу</a>` : ""}
      </li>`;
    };
    list.innerHTML = `<h3>Басталған академиялар</h3><ul>${rows.slice(0, cut).map(item).join("")}</ul>`
      + (cut < rows.length ? `<details class="me-more"${was ? " open" : ""}><summary>Тағы ${rows.length - cut} академия</summary><ul>${rows.slice(cut).map(item).join("")}</ul></details>` : "");
    list.hidden = false;
  }
  draw();
  document.addEventListener("ao17:me", draw);   // «Артқа» басып қайтқанда не басқа қойындыда сабақ өтілгенде
})();
