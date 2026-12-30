/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. Harvard CS50 материалдары мен үшінші тарап компоненттері өз лицензияларымен қалады. */
/* AO17: «Менің кабинетім» - шаңырақ, жетістіктер, ойындардағы жеке рекордтар (profile.html, #cabinet).
   Барлық сан - осы құрылғыдағы нақты деректен (localStorage). Басқа адамдармен рейтинг ЖОҚ (сервер жоқ): жеке рекордтар ғана.
   Академия жетістіктері (assets/js/ao-wings-me.js: badges) тек осы жерде көрінеді: олар K.achievements() санына қосылмайды,
   сондықтан мұғалімге не бұлтқа кететін қорытынды өзгермейді. */
(function () {
  /* main.js window.CS50KZ-ді DOMContentLoaded ішінде жасайды: defer-скрипт одан ерте жүреді, сондықтан іске қосуды күтеміз */
  const start = function () {
  const K = window.CS50KZ, Me = window.AO17Me, Y = window.AO17Yurt;
  const box = document.querySelector(".cabinet");
  if (!K || !box) return;
  const esc = K.escapeHtml;
  const GAMES = { runner: "Code Runner", bughunt: "Bug Hunter", battle: "Code Battle", algo: "Algorithm Race", sqlescape: "SQL Escape Room", memory: "Memory Master", webbuilder: "Web Builder", binary: "Binary Challenge", oracle: "Output Oracle", enmatch: "Word Match", enspell: "Spell It", enbuild: "Sentence Builder", enarticle: "Article Rush", enbugfix: "Bug Report Fixer" };
  const level = (xp) => Math.floor(Math.sqrt(xp / 40)) + 1;
  const item = (a) => `<li class="${a.done ? "done" : ""}"><b>${esc(a.name)}</b><span>${esc(a.desc)}</span>${a.done || !a.cur ? "" : `<small>${a.cur} / ${a.goal}</small>`}</li>`;

  function yurt() {
    if (!Y) return "";
    const st = Y.read(), sg = Y.stage(st.total);
    return `<div class="cab-yurt"><canvas class="cab-cv" width="432" height="540" role="img" aria-label="Қазақ үйі: ${esc(sg.name)}, ${st.total} әрекет"></canvas>
      <div><p class="cab-k">Менің шаңырағым</p><h3>${esc(sg.name)}</h3><p>${st.total ? `${st.total} әрекет жиналды.` : "Алғашқы үш әрекеттен кейін кереге қойылады."} ${sg.next ? `«${esc(sg.nextName)}» кезеңіне ${sg.left} әрекет қалды.` : "Бұл - ең жоғарғы кезең."}</p>
        <p class="cab-go"><a class="btn secondary" href="yurt.html">Шаңырақты ашу</a></p></div></div>`;
  }

  function draw() {
    const g = K.readJson("cs50kz:games", {}), ids = Object.keys(GAMES), of = (id) => (g[id] && typeof g[id] === "object" ? g[id] : {});
    const xp = ids.reduce((n, id) => n + (+of(id).xp || 0), 0), plays = ids.reduce((n, id) => n + (+of(id).plays || 0), 0), lv = level(xp), next = 40 * lv ** 2;
    const ach = K.achievements(), done = ach.filter((a) => a.done);
    const mine = Me && window.AO_CATALOG ? Me.badges(Me.local()) : [], got = mine.filter((b) => b.done).length;
    // ең жақын үшеуі: басталып қойғаны, үлесі бойынша; ештеңе басталмаса, тізімнің басынан
    const near = ach.filter((a) => !a.done).map((a, i) => [a, a.cur / a.goal, i]).sort((x, y) => y[1] - x[1] || x[2] - y[2]).slice(0, 3).map((x) => x[0]);
    const rest = ach.filter((a) => !a.done && !near.includes(a));
    const rows = ids.sort((a, b) => (+of(b).plays || 0) - (+of(a).plays || 0)).map((id) => `<tr><td>${esc(GAMES[id])}</td><td>${+of(id).best || "-"}</td><td>${+of(id).plays || 0}</td></tr>`).join("");
    const open = [...box.querySelectorAll("details")].map((d) => d.open);
    box.innerHTML = `
      <h2>Шаңырақ пен жетістіктер</h2>
      <div class="cab-top">${yurt()}
        <div class="cab-stats"><div>${done.length + got ? `<b>${done.length + got} / ${ach.length + mine.length}</b><span>жетістік алынды</span>` : `<b>${ach.length + mine.length}</b><span>жетістік алда тұр</span>`}</div>
          ${plays ? `<div><b>${plays}</b><span>ойын ойналды</span></div><div><b>${lv}</b><span>ойын деңгейі, ${xp} XP</span></div>` : ""}</div></div>
      ${mine.length ? `<h3>Академиядағы белестер</h3>
      <ul class="cab-me">${mine.map((b) => `<li class="${b.done ? "done" : ""}">${Me.icon(b.ic)}<b>${esc(b.name)}</b><span>${esc(b.desc)}</span>${b.done ? "<small>алынды</small>" : b.goal > 1 && b.cur ? `<small>${b.cur}${b.note} / ${b.goal}${b.note}</small>` : ""}</li>`).join("")}</ul>` : ""}
      ${done.length ? `<h3>Алынған жетістіктер</h3><ul class="cab-ach">${done.map(item).join("")}</ul>` : ""}
      <h3>${done.length ? "Ең жақын тұрғаны" : "Неден бастауға болады"}</h3>
      <ul class="cab-ach">${near.map(item).join("")}</ul>
      ${rest.length ? `<details class="cab-more"><summary>Қалған ${rest.length} жетістік</summary><ul class="cab-ach">${rest.map(item).join("")}</ul></details>` : ""}
      <details class="cab-more"><summary>Ойындардағы рекордтарым</summary>
        <p class="cab-note">Ойын деңгейі ${lv}. Келесіге ${Math.max(0, next - xp)} XP қалды. <a href="games.html">Ойындарға өту</a></p>
        <div class="table-wrap"><table class="cab-table"><thead><tr><th>Ойын</th><th>Рекорд</th><th>Неше рет</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
    box.querySelectorAll("details").forEach((d, i) => { if (open.length === box.querySelectorAll("details").length) d.open = open[i]; });
    const cv = box.querySelector(".cab-cv");
    if (cv) Y.draw(cv, Y.read(), { time: false });
  }
  draw();
  document.addEventListener("cs50kz:games", draw);
  document.addEventListener("ao17:me", draw);
};
  if (window.CS50KZ) start(); else document.addEventListener("DOMContentLoaded", start);
})();
