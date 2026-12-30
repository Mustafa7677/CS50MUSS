/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. Harvard CS50 материалдары мен үшінші тарап компоненттері өз лицензияларымен қалады. */
// AO17 - Қорытынды емтихан: уақыты шектеулі, әр лекциядан сұрақ, апталар бойынша талдау.
// main.js .exam бар бетте ғана жүктейді.

(function () {
  const K = window.CS50KZ;
  const esc = K.escapeHtml;
  const store = {
    get(key, def) {
      let v;
      try { v = JSON.parse(localStorage.getItem(key)); } catch (e) { return def; }
      // бүлінген не басқа түрдегі мән - әдепкі мән
      return v != null && (def == null || (Array.isArray(def) ? Array.isArray(v) : typeof def === "object" ? typeof v === "object" && !Array.isArray(v) : typeof v === typeof def)) ? v : def;
    },
    set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} },
    del(key) { try { localStorage.removeItem(key); } catch (e) {} },
  };
  const PER_LECTURE = 2, MINUTES = 30, PASS = 70;
  const COURSE = (() => { const c = new URLSearchParams(location.search).get("course"); return ["python", "sql", "ai", "web", "cpp", "java"].includes(c) ? c : null; })();
  const SUF = COURSE ? ":" + COURSE : "";
  const RUN = "cs50kz:exam-run" + SUF, RES = "cs50kz:exam" + SUF;
  const CODE = { python: "CS50P", sql: "CS50 SQL", ai: "CS50 AI", web: "CS50 Web", cpp: "C++", java: "Java" }[COURSE] || "CS50x";
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  async function exam(el) {
    document.querySelectorAll(".ex-switch a").forEach((a) => { const on = (a.dataset.c === "x" && !COURSE) || a.dataset.c === COURSE; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); });
    if (COURSE) {
      const t = document.querySelector(".ex-title"), l = document.querySelector(".ex-lead");
      if (t) t.textContent = CODE + ": қорытынды емтихан 📝";
      if (l) l.textContent = "Курстың барлық лекциясын бір емтиханда тексеріңіз. Уақыт шектеулі, жауаптар соңында ғана ашылады. Нәтижеңіз осы курстың сертификатына жазылады.";
      document.title = CODE + " қорытынды емтихан - AO17";
    }
    await K.loadScript("assets/data/quiz.js");
    await K.loadScript(COURSE ? COURSE + "/data/lectures.js" : "assets/data/lectures.js");
    const pool = (window.CS50KZ_QUIZ || []).filter((q) => (COURSE ? q.c === COURSE : !q.c)); // әр курстың өз емтиханы
    const lecs = COURSE ? (window.CS50KZ_COURSE_LECTURES || {})[COURSE] || [] : window.CS50KZ_LECTURES || [];
    const lecOf = (q) => lecs.find((l) => q.u.startsWith(l.url)) || { id: "?", num: q.l, title: q.l, url: q.u.split("#")[0] };
    let run = store.get(RUN, null), tick = null;
    // Нәтижелер: бүлінген болса да пішіні дұрыс (best - сан не null, tries - тізім)
    const results = () => { const r = store.get(RES, {}); return { best: typeof r.best === "number" ? r.best : null, tries: Array.isArray(r.tries) ? r.tries.filter((t) => t && typeof t.p === "number") : [] }; };
    // Сақталған емтихан күйі бүлінген болса (сұрақтар тізімі жоқ) - басынан бастаймыз
    if (run && !(Array.isArray(run.qs) && run.qs.length && Array.isArray(run.ans) && Array.isArray(run.flag))) { run = null; try { localStorage.removeItem(RUN); } catch (e) {} }
    // Жадтағы сұрақтың мәтіні емес, банктегі дәл сол сұрақ шығады: сұрақтар бетке HTML болып түседі, ал жадта бөтен мәтін жатуы мүмкін
    if (run) {
      const bank = new Map(pool.map((q) => [q.u + "|" + q.q, q])), qs = run.qs.map((q) => q && bank.get(q.u + "|" + q.q));
      if (qs.every(Boolean)) { run.qs = qs; run.cur = Math.max(0, Math.min(qs.length - 1, Math.floor(+run.cur) || 0)); run.t0 = +run.t0 || 0; } else { run = null; store.del(RUN); }
    }

    function intro() {
      clearInterval(tick);
      const res = results();
      const n = lecs.length * PER_LECTURE;
      el.innerHTML = `
        <div class="ex-intro">
          <div class="ex-rules">
            <div><b>${n}</b><span>сұрақ</span></div>
            <div><b>${MINUTES}</b><span>минут</span></div>
            <div><b>${PASS}%</b><span>өту шегі</span></div>
            <div><b>${lecs.length}</b><span>лекция</span></div>
          </div>
          <ul class="ex-list">
            <li>Әр лекциядан ${PER_LECTURE} кездейсоқ сұрақ, ${pool.length} сұрақтың ішінен.</li>
            <li>Жауаптың дұрыс-бұрыстығы соңында ғана көрсетіледі, нағыз емтихандағыдай.</li>
            <li>Сұрақтар арасында еркін ауысуға және күмәнді сұрақты 🚩 белгілеуге болады.</li>
            <li>Бетті жауып қойсаңыз да емтихан сақталады, бірақ уақыт жүре береді.</li>
            <li>${PASS}% және одан жоғары жинасаңыз, нәтиже сертификатқа жазылады.</li>
          </ul>
          ${res.tries.length ? `<div class="ex-history"><b>Алдыңғы әрекеттер</b>${res.tries.slice(-6).reverse().map((t) => `<span class="${t.p >= PASS ? "ok" : ""}">${t.p}% <small>${esc(t.d)}</small></span>`).join("")}</div>` : ""}
          <button type="button" class="btn gold ex-start">${res.tries.length ? "Қайта тапсыру" : "Емтиханды бастау"} →</button>
          ${res.best != null ? `<p class="ex-best">Үздік нәтиже: <b>${res.best}%</b>${res.best >= PASS ? " · сертификатқа жазылды 🎓" : ""}</p>` : ""}
        </div>`;
      el.querySelector(".ex-start").addEventListener("click", start);
    }

    function start() {
      const byLec = {};
      pool.forEach((q) => (byLec[lecOf(q).id] ||= []).push(q));
      const qs = [];
      lecs.forEach((l) => qs.push(...shuffle((byLec[l.id] || []).slice()).slice(0, PER_LECTURE)));
      run = { qs: shuffle(qs), ans: Array(qs.length).fill(null), flag: Array(qs.length).fill(false), cur: 0, t0: Date.now() };
      store.set(RUN, run);
      play();
    }

    function play() {
      el.innerHTML = `
        <div class="ex-top">
          <div class="ex-timer" role="timer"><span class="ex-clock">⏱ <b></b></span><i><em></em></i></div>
          <button type="button" class="btn ex-finish">Аяқтау</button>
        </div>
        <div class="ex-grid" aria-label="Сұрақтар"></div>
        <div class="ex-card"></div>
        <div class="ex-nav">
          <button type="button" class="btn secondary ex-prev">← Алдыңғы</button>
          <button type="button" class="btn secondary ex-flag">🚩 Белгілеу</button>
          <button type="button" class="btn gold ex-next">Келесі →</button>
        </div>`;
      const grid = el.querySelector(".ex-grid"), card = el.querySelector(".ex-card");
      const save = () => store.set(RUN, run);
      const drawGrid = () => {
        grid.innerHTML = run.qs.map((q, i) => `<button type="button" data-i="${i}" class="${i === run.cur ? "cur" : ""} ${run.ans[i] != null ? "done" : ""} ${run.flag[i] ? "flag" : ""}" aria-label="${i + 1}-сұрақ">${i + 1}</button>`).join("");
      };
      const show = () => {
        const q = run.qs[run.cur], l = lecOf(q);
        card.innerHTML = `
          <div class="ex-meta"><span>Сұрақ ${run.cur + 1} / ${run.qs.length}</span><span>${esc(l.id === "ai" ? "AI" : l.num)}</span></div>
          <p class="mq-q">${q.q}</p>
          <div class="mq-opts ex-opts">${q.o.map((o, i) => `<button type="button" data-i="${i}" class="${run.ans[run.cur] === i ? "picked" : ""}"><span class="ex-letter">${"ABCDEF"[i]}</span>${o}</button>`).join("")}</div>`;
        el.querySelector(".ex-prev").disabled = run.cur === 0;
        el.querySelector(".ex-next").textContent = run.cur === run.qs.length - 1 ? "Тексеру →" : "Келесі →";
        el.querySelector(".ex-flag").classList.toggle("on", run.flag[run.cur]);
        drawGrid();
      };
      const go = (i) => { run.cur = Math.max(0, Math.min(run.qs.length - 1, i)); save(); show(); };
      card.addEventListener("click", (e) => {
        const b = e.target.closest(".ex-opts button");
        if (!b) return;
        run.ans[run.cur] = +b.dataset.i; save();
        card.querySelectorAll(".ex-opts button").forEach((x) => x.classList.toggle("picked", x === b));
        drawGrid();
      });
      grid.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(+b.dataset.i); });
      el.querySelector(".ex-prev").addEventListener("click", () => go(run.cur - 1));
      el.querySelector(".ex-next").addEventListener("click", () => (run.cur === run.qs.length - 1 ? finish(false) : go(run.cur + 1)));
      el.querySelector(".ex-flag").addEventListener("click", () => { run.flag[run.cur] = !run.flag[run.cur]; save(); show(); });
      el.querySelector(".ex-finish").addEventListener("click", () => finish(false));
      el.onkeydown = (e) => {
        if (e.target.closest("input, textarea")) return;
        if (e.key === "ArrowRight") go(run.cur + 1);
        else if (e.key === "ArrowLeft") go(run.cur - 1);
        else if (/^[1-6]$/.test(e.key) && +e.key <= run.qs[run.cur].o.length) card.querySelectorAll(".ex-opts button")[+e.key - 1].click();
      };
      el.tabIndex = -1;
      const clock = () => {
        const left = MINUTES * 60 - (Date.now() - run.t0) / 1000;
        if (left <= 0) return finish(true);
        el.querySelector(".ex-clock b").textContent = mmss(left);
        el.querySelector(".ex-timer em").style.width = (left / (MINUTES * 60)) * 100 + "%";
        el.querySelector(".ex-timer").classList.toggle("low", left < 300);
      };
      clearInterval(tick);
      tick = setInterval(clock, 1000);
      clock();
      if (run) show();
    }

    function finish(timeout) {
      if (!timeout) {
        const empty = run.ans.filter((a) => a == null).length;
        const flagged = run.flag.filter(Boolean).length;
        if ((empty || flagged) && !confirm(`${empty ? `${empty} сұраққа жауап берілмеген. ` : ""}${flagged ? `${flagged} сұрақ белгіленген. ` : ""}Емтиханды аяқтау керек пе?`)) return;
      }
      clearInterval(tick);
      const qs = run.qs, ans = run.ans;
      const secs = Math.min(MINUTES * 60, Math.round((Date.now() - run.t0) / 1000));
      const right = qs.filter((q, i) => ans[i] === q.a).length;
      const pct = Math.round((right / qs.length) * 100);
      const res = results();
      const d = new Date();
      if (!res.tries.length && K.outcome) K.outcome("exam1", COURSE || "x", pct);   // Ашық нәтиже тақтасы: емтиханның бірінші талпынысы
      res.tries.push({ p: pct, d: `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`, s: secs });
      res.tries = res.tries.slice(-20);
      res.best = Math.max(res.best ?? 0, pct);
      store.set(RES, res);
      store.del(RUN);
      run = null;
      K.check && K.check();
      K.bump && K.bump("trainer");
      if (pct >= PASS) K.celebrate();
      result(qs, ans, pct, right, secs, timeout, res.best);
    }

    function result(qs, ans, pct, right, secs, timeout, best) {
      const per = lecs.map((l) => {
        const mine = qs.map((q, i) => [q, i]).filter(([q]) => lecOf(q).id === l.id);
        return { l, n: mine.length, ok: mine.filter(([q, i]) => ans[i] === q.a).length };
      }).filter((x) => x.n);
      const weak = per.filter((x) => x.ok < x.n);
      const R = 54, C = 2 * Math.PI * R;
      const pass = pct >= PASS;
      el.innerHTML = `
        <div class="ex-result ${pass ? "pass" : "fail"}">
          <div class="ex-ring">
            <svg viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="${R}" class="bg"/><circle cx="70" cy="70" r="${R}" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="--to:${C * (1 - pct / 100)}"/></svg>
            <div><b>${pct}%</b><span>${right} / ${qs.length}</span></div>
          </div>
          <div class="ex-verdict">
            <h3>${pass ? (pct >= 90 ? "Үздік нәтиже! 🏆" : "Емтихан тапсырылды! 🎉") : "Бұл жолы өтпеді"}</h3>
            <p>${timeout ? "Уақыт бітті. " : ""}${pass ? "Нәтижеңіз сертификатқа жазылды." : `Өту үшін кемінде ${PASS}% керек. Төмендегі әлсіз тақырыптарды қайталап, қайта көріңіз.`}</p>
            <div class="ex-stats"><span>⏱ ${mmss(secs)}</span><span>🏅 Үздігі: ${best}%</span></div>
            <div class="ex-actions">
              ${pass ? `<a class="btn gold" href="${K.ROOT_URL}certificate.html${COURSE ? "?course=" + COURSE : ""}">Сертификатты ашу 🎓</a>` : ""}
              <button type="button" class="btn ${pass ? "secondary" : "gold"} ex-again">Қайта тапсыру</button>
            </div>
          </div>
        </div>
        <h3 class="ex-h">Лекциялар бойынша</h3>
        <div class="ex-bars">${per.map((x) => `<a class="ex-bar ${x.ok === x.n ? "full" : x.ok ? "half" : "zero"}" href="${K.ROOT_URL + x.l.url}#quiz" title="${esc(x.l.title)}"><span>${esc(x.l.id === "ai" ? "AI" : x.l.num)}</span><i><em style="--w:${(x.ok / x.n) * 100}%"></em></i><b>${x.ok}/${x.n}</b></a>`).join("")}</div>
        ${weak.length ? `<div class="callout tip"><span class="callout-title">Нені қайталау керек</span><p>${weak.map((x) => `<a href="${K.ROOT_URL + x.l.url}">${esc(x.l.num)}: ${esc(x.l.title)}</a>`).join(" · ")}</p></div>` : ""}
        <h3 class="ex-h">Жауаптарды талдау</h3>
        <div class="ex-review">${qs.map((q, i) => {
          const ok = ans[i] === q.a;
          return `<details class="ex-rv ${ok ? "ok" : "bad"}"${ok ? "" : " open"}>
            <summary><span class="ex-rv-ico">${ok ? "✓" : "✗"}</span><span class="ex-rv-n">${i + 1}.</span> <span class="ex-rv-q">${q.q}</span></summary>
            <div class="ex-rv-body">
              ${ans[i] == null ? `<p class="ex-rv-mine">Жауап берілмеген</p>` : ok ? "" : `<p class="ex-rv-mine">Сіздің жауабыңыз: ${q.o[ans[i]]}</p>`}
              <p class="ex-rv-right">Дұрыс жауап: ${q.o[q.a]}</p>
              <p>${q.e} <a href="${K.ROOT_URL + q.u}">${esc(q.l)} →</a></p>
            </div>
          </details>`;
        }).join("")}</div>`;
      el.querySelector(".ex-again").addEventListener("click", start);
      requestAnimationFrame(() => requestAnimationFrame(() => el.querySelector(".ex-ring .fg").classList.add("go")));
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (run && run.qs && run.qs.length) {
      if (Date.now() - run.t0 > MINUTES * 60 * 1000) finish(true);
      else play();
    } else intro();
  }

  document.querySelectorAll(".exam").forEach(exam);
})();
