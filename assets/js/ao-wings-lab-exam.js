/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Технология академияларының емтиханы (tools/academy/techexam.py) ортақ қозғалтқышпен жүреді: assets/js/ao-wings-exam.js.
   Мұнда бөлім - 3D зертхана, сабақ бетінде сегіз қанаттың зәкірлері жоқ, review.html беті де жоқ. Сондықтан қозғалтқыш салған
   сілтеме мен сөз экранға шықпай тұрып зертхананың өзіне бұрылады. Ештеңе сақтамайды. */
(function () {
  "use strict";
  const app = document.querySelector(".wx-lab [data-wx-app]");
  if (!app) return;
  const WORD = { "Қандай сұрақ болады": "Емтихан қалай өтеді", "Тек өзің белгілеген бөлімдерден.": "Тек өзің белгілеген зертханалардан.", "Модуль бойынша": "Зертхана бойынша", "Қай модульдер?": "Қай зертханалар?", "Кемінде бір модульді белгіле.": "Кемінде бір зертхананы белгіле." };
  const go = { "#wp-f": ["#s-film"], "#wp-k": ["#wl-play", "Ойын мен карточка"], "#tool": ["", "3D моделі"] };
  function fix() {
    app.querySelectorAll('a[href="review.html"]').forEach((a) => {
      if (a.closest(".wx-foot")) a.remove();
      else { a.href = "index.html"; a.textContent = "Алдымен академияның сабақтарын қарап шығу"; }
    });
    app.querySelectorAll(".wx-go a").forEach((a) => {
      const [page, id] = a.getAttribute("href").split("#"), to = go["#" + id];
      if (!to || a.dataset.lab) return;
      a.dataset.lab = "1";
      a.setAttribute("href", to[0] ? page + to[0] : `../3d/app/index.html#${page.split("/").pop().replace(".html", "")}`);
      if (to[1]) a.lastChild.textContent = to[1];
    });
    // мұнда сұрақтың түрі біреу ғана: оны әр жерде атаудың мәні жоқ
    app.querySelectorAll(".wx-kinds, .wx-kind").forEach((n) => n.remove());
    app.querySelectorAll(".wx-rk > span").forEach((n) => { const t = n.firstChild; if (t && t.nodeType === 3 && t.data.includes("· Негізі ")) t.data = t.data.replace("· Негізі ", ""); });
    app.querySelectorAll("h2, legend, .wx-opt b, .wx-opt small, .wx-err").forEach((n) => { if (WORD[n.textContent]) n.textContent = WORD[n.textContent]; });
  }
  new MutationObserver(fix).observe(app, { childList: true, subtree: true });
})();
