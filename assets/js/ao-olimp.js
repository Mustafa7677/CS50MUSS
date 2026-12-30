/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Олимпиадаға дайындық» (olimp.html): информатика олимпиадасының 12 түпнұсқа есебі (assets/data/olimp.js, tools/olimp.py жасайды).
   Шешім браузердегі Python-да (Pyodide) AO17 Judge-пен (assets/py/ao_judge.py) тексеріледі: алдымен мысалдар, сосын барлық тест.
   Олимпиададағыдай: жасырын тесттің кірісі көрсетілмейді, тек нәтижесі (қабылданды, қате жауап, қате, қадам шегі).
   Код, шешілген есептер мен талпыныстар тек осы құрылғыда: localStorage «ao17:olimp». */
(function () {
  "use strict";
  const W = typeof window !== "undefined" ? window : globalThis;
  const KEY = "ao17:olimp";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const STARTER = "# Кірісті input() арқылы оқы, жауапты print() арқылы шығар\nn = int(input())\n";

  // Тексерудің қорытындысы: AO17 Judge нәтижесінен олимпиаданың вердиктіне
  function verdict(res) {
    if (res.ok) return { code: "AC", text: "Қабылданды", n: res.total };
    const bad = res.results.find((r) => !r.passed) || { i: res.results.length };
    const code = bad.error === "StepLimit" ? "TL" : bad.error ? "RE" : "WA";
    const text = { TL: "Қадам шегінен асты", RE: "Орындау қатесі", WA: "Қате жауап" }[code];
    return { code, text, test: bad.i + 1, passed: res.passed, total: res.total, bad };
  }
  function summary(problems, st) {
    const by = {};
    problems.forEach((p) => { by[p.lvl] = by[p.lvl] || { solved: 0, total: 0 }; by[p.lvl].total++; if ((st.solved || {})[p.id]) by[p.lvl].solved++; });
    return by;
  }

  async function init(root) {
    const K = W.CS50KZ || {};
    const get = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
    const put = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* жеке режим */ } };
    const msg = root.querySelector(".ol-msg");
    let fail = null;
    try { if (!W.AO17_OLIMP && K.loadScript) await K.loadScript("assets/data/olimp.js"); } catch (e) { fail = e; }
    const D = W.AO17_OLIMP;
    if (!D) {
      // Есептер - жабық мазмұн (tools/gate.py). Себебі екеу: рұқсат керек не желі үзілген
      const shut = (W.AO_GATED || []).includes("assets/data/olimp.js") && ([401, 403].includes((fail || {}).status) || !(W.AO && W.AO.hasSession()));
      msg.innerHTML = shut ? `Есептер мұғалімнің сыныбына қосылған аккаунтпен ашылады: <a href="${esc(K.ROOT_URL || "")}login.html?next=olimp.html">кіру</a>.` : "Есептер жүктелмеді. Интернет байланысын тексеріп, бетті жаңарт.";
      return;
    }
    const LV = Object.fromEntries(D.levels);
    const list = root.querySelector(".ol-list"), view = root.querySelector(".ol-view");
    const me = document.querySelector('script[src*="assets/js/ao-olimp.js"]');
    const ROOT = me ? me.src.replace(/assets\/js\/ao-olimp\.js.*$/, "") : "";
    let judgeP = null;
    const judgeReady = () => {
      if (!judgeP) judgeP = (async () => {
        if (!K.getPyodide) throw new Error("Python ортасы табылмады");
        const py = await K.getPyodide();
        const r = await fetch(ROOT + "assets/py/ao_judge.py");
        if (!r.ok) throw new Error("ao_judge.py жүктелмеді");
        py.runPython(await r.text());
        return py;
      })().catch((e) => { judgeP = null; throw e; });
      return judgeP;
    };
    const judge = async (code, tests) => { const py = await judgeReady(); return JSON.parse(py.globals.get("judge_json")(code, JSON.stringify({ mode: "io", tests }))); };

    let cur = "";
    const drawList = () => {
      const st = get(), sm = summary(D.problems, st);
      list.innerHTML = D.levels.map(([lv, name]) => `<section class="ol-lv"><h2>${esc(name)} <small>${(sm[lv] || {}).solved || 0} / ${(sm[lv] || {}).total || 0}</small></h2><ol>`
        + D.problems.filter((p) => p.lvl === lv).map((p) => `<li><button type="button" class="ol-p${(st.solved || {})[p.id] ? " is-done" : ""}" data-id="${esc(p.id)}" aria-pressed="${p.id === cur}">${(st.solved || {})[p.id] ? "✓ " : ""}${esc(p.title)}<small>${esc(p.topic)}</small></button></li>`).join("")
        + "</ol></section>").join("");
    };
    const show = (id) => {
      const p = D.problems.find((x) => x.id === id);
      if (!p) { view.hidden = true; return; }
      cur = id;
      list.querySelectorAll("[data-id]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
      const st = get();
      view.hidden = false;
      view.innerHTML = `<p class="ol-meta">${esc(LV[p.lvl])} · ${esc(p.topic)}</p><h2 tabindex="-1">${esc(p.title)}</h2>${p.text}
        <h3>Кіріс</h3><p>${esc(p.input)}</p><h3>Шығыс</h3><p>${esc(p.output)}</p>
        <h3>Мысалдар</h3>${p.examples.map((e, i) => `<div class="ol-ex"><div><b>Кіріс ${i + 1}</b><pre>${esc(e.stdin)}</pre></div><div><b>Шығыс ${i + 1}</b><pre>${esc(e.stdout)}</pre></div></div>`).join("")}
        <label class="ol-ed"><span>Python-дағы шешімің</span><textarea spellcheck="false" autocapitalize="off" rows="14" aria-label="Шешімнің коды (Tab - шегініс; Esc, сосын Tab - шығу)"></textarea></label>
        <p class="ol-act"><button type="button" class="btn secondary" data-run="ex">Мысалдармен тексеру</button> <button type="button" class="btn gold" data-run="all">Жіберу (${p.tests.length} тест)</button> <button type="button" class="btn secondary" data-hint>Кеңес</button></p>
        <div class="ol-res" aria-live="polite"></div><p class="ol-hint" hidden>${esc(p.hint)}</p>
        <details class="ol-idea"${(st.solved || {})[p.id] ? "" : " hidden"}><summary>Шешімнің идеясы</summary><p>${esc(p.idea)}</p></details>`;
      const ta = view.querySelector("textarea");
      ta.value = ((st.code || {})[p.id]) || STARTER;
      ta.addEventListener("keydown", (e) => {
        if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); const a = ta.selectionStart; ta.setRangeText("    ", a, ta.selectionEnd, "end"); }
      });
      ta.addEventListener("input", () => { const s = get(); s.code = Object.assign({}, s.code, { [p.id]: ta.value.slice(0, 20000) }); put(s); });
      view.querySelector("[data-hint]").addEventListener("click", () => { view.querySelector(".ol-hint").hidden = false; });
      const out = view.querySelector(".ol-res");
      view.querySelectorAll("[data-run]").forEach((b) => b.addEventListener("click", async () => {
        const all = b.dataset.run === "all", tests = all ? p.tests : p.examples;
        view.querySelectorAll("[data-run]").forEach((x) => { x.disabled = true; });
        out.innerHTML = `<p class="ol-wait">Python жүктеліп, тексеріліп жатыр…</p>`;
        try {
          const v = verdict(await judge(ta.value, tests));
          const s = get();
          if (all) s.tries = Object.assign({}, s.tries, { [p.id]: ((s.tries || {})[p.id] || 0) + 1 });
          if (all && v.code === "AC") s.solved = Object.assign({}, s.solved, { [p.id]: Date.now() });
          put(s);
          let html = `<p class="ol-v ol-${v.code}"><b>${esc(v.text)}</b>${v.code === "AC" ? `: ${v.n} / ${v.n} тест` : `: ${v.test}-тест (${v.passed} / ${v.total} өтті)`}</p>`;
          if (v.code !== "AC") {
            if (!all) html += `<div class="ol-ex"><div><b>Күтілген</b><pre>${esc(v.bad.expect)}</pre></div><div><b>Сенің шығысың</b><pre>${esc(v.bad.got)}</pre></div></div>`;
            if (v.bad.error) html += `<p class="ol-err">${esc(v.bad.hint || "")}${v.bad.line ? ` (${v.bad.line}-жол)` : ""}</p>`;
            if (all) html += `<p class="ol-note">Олимпиададағыдай: жасырын тесттің кірісі көрсетілмейді. Шеткі жағдайларды ойла: ең кіші, ең үлкен, бірдей сандар.</p>`;
          }
          out.innerHTML = html;
          if (all && (v.code === "AC" || ((s.tries || {})[p.id] || 0) >= 3)) view.querySelector(".ol-idea").hidden = false;
          if (all && v.code === "AC") { drawList(); if (K.celebrate) try { K.celebrate(); } catch (e) { /* міндетті емес */ } }
        } catch (e) {
          out.innerHTML = `<p class="ol-err">Python жүктелмеді (интернет қажет, бірінші рет ~10 секунд). Байланысты тексеріп, қайта басыңыз.</p>`;
        }
        view.querySelectorAll("[data-run]").forEach((x) => { x.disabled = false; });
      }));
    };
    list.addEventListener("click", (e) => { const a = e.target.closest("[data-id]"); if (a) { e.preventDefault(); history.replaceState(null, "", "#" + a.dataset.id); show(a.dataset.id); const h = view.querySelector("h2"); if (h) h.focus(); } });
    drawList();
    show((location.hash || "").slice(1) || D.problems[0].id);
  }

  W.AO17Olimp = { verdict, summary };
  if (typeof document !== "undefined") {
    const go = () => { const r = document.querySelector(".ol"); if (r) init(r); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
})();
