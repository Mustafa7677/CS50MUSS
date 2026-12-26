/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Бота 2» (bota2.html): ЖИ-көмекші. Сервер жағы - supabase/functions/bota-ai (кілт әкімшіде, браузерде емес).
   Алдымен денсаулықты тексереді: функция орнатылмаса не кілт қосылмаса, бет мұны адал айтып, ережеге негізделген көмекшілерге
   жібереді. Сұрақ жіберу үшін AO17 аккаунтына кіру керек (күнделікті шектеу пайдаланушыға қойылады).
   Сөйлесу тек осы қойындыда (sessionStorage «ao17:bota2»), серверде мәтін сақталмайды. */
(function () {
  "use strict";
  const W = typeof window !== "undefined" ? window : globalThis;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Жауаптың мәтіні: ``` код блогы -> <pre>, `код` -> <code>, қалғаны абзацтар. HTML әрқашан экрандалады.
  function format(text) {
    return String(text || "").split(/```[a-zA-Z0-9+#-]*\n?/).map((part, i) => (i % 2
      ? `<pre><code>${esc(part.replace(/\n$/, ""))}</code></pre>`
      : part.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p).replace(/`([^`\n]+)`/g, "<code>$1</code>").replace(/\n/g, "<br>")}</p>`).join(""))).join("");
  }
  const MSG = {
    no_key: "Бота 2 әлі қосылмаған: мектептің не платформаның әкімшісі ЖИ кілтін қосқанда іске қосылады.",
    login: "Сұрақ қою үшін AO17 аккаунтына кір.",
    limit: "Бүгінгі сұрақтардың шегі бітті. Ертең қайта сұра, ал әзірге төмендегі көмекшілерді қолдан.",
    bad: "Сұрақты жаз (2000 таңбаға дейін).",
    upstream: "Бота 2 қазір жауап бере алмады. Біраздан кейін қайта көр.",
    net: "Байланыс жоқ. Интернетті тексеріп, қайта көр.",
  };

  async function init(root) {
    const K = W.CS50KZ || {};
    const state = root.querySelector(".b2-state"), chat = root.querySelector(".b2-chat"), log = root.querySelector(".b2-log"), form = root.querySelector(".b2-form"), note = root.querySelector(".b2-note");
    try { if (!W.AO && K.loadScript) await K.loadScript("assets/js/ao.js"); } catch (e) { /* төменде */ }
    const AO = W.AO;
    if (!AO) { state.textContent = MSG.net; return; }
    const FN = AO.CFG.url + "/functions/v1/bota-ai";
    let health = null;
    try { const r = await fetch(FN, { headers: { apikey: AO.CFG.key } }); health = r.ok ? await r.json() : null; } catch (e) { health = null; }
    if (!health || !health.ok) { state.innerHTML = `<b>${esc(MSG.no_key)}</b>`; return; }
    state.hidden = true;
    chat.hidden = false;
    const KEY = "ao17:bota2";
    let hist = [];
    try { hist = JSON.parse(sessionStorage.getItem(KEY) || "[]"); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; }
    const draw = () => {
      log.innerHTML = hist.length ? hist.map((t) => `<div class="b2-m b2-${t.role === "user" ? "u" : "a"}"><b>${t.role === "user" ? "Сен" : "Бота"}</b>${t.role === "user" ? `<p>${esc(t.content)}</p>` : format(t.content)}</div>`).join("") : '<p class="b2-empty">Сұрағыңды жаз: қатенің себебін, ұғымды не келесі қадамды. Бота толық шешімді бермейді - бағыт береді.</p>';
      log.scrollTop = log.scrollHeight;
    };
    draw();
    if (!AO.hasSession()) note.innerHTML = `${esc(MSG.login)} <a href="${K.ROOT_URL || ""}login.html">Кіру</a>`;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(form).entries()), q = String(v.question || "").trim();
      if (!q) { note.textContent = MSG.bad; return; }
      const btn = form.querySelector("[type=submit]");
      btn.disabled = true; note.textContent = "Бота ойланып жатыр…";
      try {
        const s = await AO.session();
        if (!s) { note.innerHTML = `${esc(MSG.login)} <a href="${K.ROOT_URL || ""}login.html">Кіру</a>`; return; }
        const r = await fetch(FN, { method: "POST", headers: { Authorization: "Bearer " + s.access_token, apikey: AO.CFG.key, "Content-Type": "application/json" },
          body: JSON.stringify({ question: q.slice(0, 2000), code: String(v.code || "").slice(0, 6000), error: String(v.error || "").slice(0, 2000), course: v.course || "", history: hist.slice(-6) }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) { note.textContent = MSG[d.error] || MSG.upstream; return; }
        hist.push({ role: "user", content: q }, { role: "assistant", content: String(d.answer || "") });
        hist = hist.slice(-12);
        try { sessionStorage.setItem(KEY, JSON.stringify(hist)); } catch (x) { /* жеке режим */ }
        form.querySelector("[name=question]").value = "";
        note.textContent = "";
        draw();
      } catch (x) {
        note.textContent = MSG.net;
      } finally { btn.disabled = false; }
    });
    root.querySelector(".b2-clear").addEventListener("click", () => { hist = []; try { sessionStorage.removeItem(KEY); } catch (x) { /* бос */ } draw(); });
  }

  W.AO17Bota2 = { format, MSG };
  if (typeof document !== "undefined") {
    const go = () => { const r = document.querySelector(".bota2"); if (r) init(r); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
})();
