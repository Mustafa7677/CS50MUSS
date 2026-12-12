/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 University Exam Lab: беттердің интерфейсі (academy/examlab/*.html, tools/academy/examlab.py).
   Тапсырмаларды генераторлар жасайды (xl-gen.js, xl-traps.js, xl-problems.js), кодты интерпретатор орындайды (xl-interp.js),
   меңгеру, деңгейлер, жоспар мен емтихан құрылымы - xl-core.js. Бұл файлда: тапсырма карточкасы (6 түрі, кеңес баспалдағы,
   кері байланыс, қатенің себебі), сегіз беттің әрқайсысының көрінісі, қағаз емтихан және Skill DNA (дағдылар картасы - xl-brain.js).
   Дерек тек осы құрылғыда (localStorage). */
(function () {
  "use strict";
  const XLG = window.XLG, XLC = window.XLC, XLI = window.XLI, XLB = window.XLB;
  const root = document.querySelector("[data-xl-view]");
  if (!root || !XLG || !XLC || !XLI) return;
  const VIEW = root.getAttribute("data-xl-view");
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = XLG.esc;
  const LN = { cpp: "C++", java: "Java" };
  const Q = new URLSearchParams(location.search);
  // курс беттерінен келген сілтеме (?lang=cpp|java, ?type=midterm|endterm|final) баптауды бірден орнатады
  if (Q.get("lang") === "cpp" || Q.get("lang") === "java") XLC.set("lang", Q.get("lang"));
  if (Q.get("type") && XLC.EXAMS[Q.get("type")]) XLC.set("exam", Q.get("type"));
  const S = () => XLC.load();
  const skillKk = (s) => (XLG.SKILLS[s] ? XLG.SKILLS[s][0] : s);
  const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  const tick = () => new Promise((r) => setTimeout(r, 0));
  let uidN = 0;
  const uid = (p) => `xl-${p || "u"}-${++uidN}`;
  function el(tag, attrs, html) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else e.setAttribute(k, v === true ? "" : v);
    }
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  const store = {   // жеке режимде қолжетімсіз болуы мүмкін
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* сақталмайды */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* жоқ */ } },
  };

  // ================================================================ Кодты бояу және көрсету
  const KW = new Set(("int long short double float char bool boolean void class struct public private protected static final virtual override new delete return " +
    "if else for while do switch case default break continue try catch finally throw throws const using namespace extends implements this super null nullptr " +
    "true false auto unsigned template typename abstract interface import include").split(" "));
  const LIB = new Set("string String vector map set pair unordered_map unordered_set stack queue HashMap HashSet ArrayList Scanner StringBuilder Integer Long Math System Arrays Collections cout cin endl".split(" "));
  function hl(line) {
    const re = /(\/\/.*$)|("(?:\\.|[^"\\])*")|('(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?[fL]?\b)|([A-Za-z_]\w*)|(#\s*\w+)/g;
    let out = "", last = 0, m;
    while ((m = re.exec(line))) {
      out += esc(line.slice(last, m.index));
      const t = m[0];
      if (m[1]) out += `<span class="tk-c">${esc(t)}</span>`;
      else if (m[2] || m[3]) out += `<span class="tk-s">${esc(t)}</span>`;
      else if (m[4]) out += `<span class="tk-n">${t}</span>`;
      else if (m[5]) out += KW.has(t) ? `<span class="tk-k">${t}</span>` : LIB.has(t) ? `<span class="tk-t">${t}</span>` : t;
      else out += `<span class="tk-k">${esc(t)}</span>`;
      last = m.index + t.length;
    }
    return out + esc(line.slice(last));
  }
  function codeView(src, o) {
    o = o || {};
    const lines = String(src).replace(/\n+$/, "").split("\n");
    const wrap = el("div", o.pick ? { class: "xl-code pick" } : { class: "xl-code", tabindex: "0", role: "region", "aria-label": "Код" });
    const ol = el("ol");
    lines.forEach((ln, i) => {
      const li = el("li", { "data-ln": i + 1 });
      if (o.pick) li.appendChild(el("button", { type: "button", "aria-pressed": "false", "aria-label": `${i + 1}-жол: ${ln.trim() || "бос жол"}` }, hl(ln) || " "));
      else li.innerHTML = `<code>${hl(ln) || " "}</code>`;
      ol.appendChild(li);
    });
    wrap.appendChild(ol);
    return wrap;
  }
  const pre = (s, cls) => `<pre class="${cls || "xl-pre"}" tabindex="0">${esc(s === "" ? "(бос)" : s)}</pre>`;
  function toDebugger(code, lang, input) {
    try { sessionStorage.setItem("ao17:xl-dbg", JSON.stringify({ code, lang, input: input || "" })); } catch (e) { /* жоқ */ }
    location.href = "debugger.html#open";
  }

  // ================================================================ Тексеруші: тесттерді бірінен соң бірін (бет қатып қалмасын)
  async function judgeAsync(item, src, onStep) {
    const results = [];
    let verdict = "AC", maxSteps = 0;
    for (let i = 0; i < item.tests.length; i++) {
      await tick();
      const one = XLG.judge(Object.assign({}, item, { tests: [item.tests[i]] }), src, item.lang);
      const r = Object.assign(one.results[0], { i });
      results.push(r);
      maxSteps = Math.max(maxSteps, one.maxSteps);
      if (r.v !== "AC" && verdict === "AC") verdict = r.v;
      if (onStep) onStep(i + 1, item.tests.length);
      if (r.v === "CE" || r.v === "UNSUP") break;
    }
    const passed = results.filter((x) => x.v === "AC").length;
    return { verdict, passed, total: item.tests.length, results, maxSteps };
  }
  // Қатенің себебі: студенттің қате тесттердегі шығысы белгілі қате шешімнің шығысымен бірдей ме
  async function diagnose(item, res) {
    if (res.verdict === "TLE") { const w = item.wrong.find((x) => x.kind === "tle"); return w ? { w, sure: false } : null; }
    const failed = res.results.filter((r) => r.v === "WA" && item.tests[r.i].tag !== "үлкен");
    if (!failed.length) return null;
    for (const w of item.wrong.filter((x) => x.kind === "wa")) {
      let same = true;
      for (const r of failed) {
        await tick();
        const x = XLI.run(w.code, { lang: item.lang, input: item.tests[r.i].input, maxSteps: item.limit.steps });
        if (!x.ok || XLG.normOut(x.out) !== XLG.normOut(r.got)) { same = false; break; }
      }
      if (same) return { w, sure: true };
    }
    return null;
  }
  const whyShort = (w) => w.why.split(/\.\s|:\s/)[0].replace(/\.$/, "");
  // Misconception Engine (ao-miscon.js): белгілі қате шешім табылмаса, қате хабары мен шығыс бойынша жиі қатені таниды.
  // Модуль фонда алдын ала жүктеледі; жүктелмей қалса, кері байланыс бұрынғыдай шығады.
  (function () {
    if (window.AO17Miscon) return;
    const me = Array.from(document.scripts).find((x) => /\/assets\/js\/ao17-examlab\.js/.test(x.src));
    if (!me) return;
    const sc = document.createElement("script");
    sc.src = me.src.replace(/ao17-examlab\.js(\?.*)?$/, "ao-miscon.js"); sc.async = true;
    document.head.appendChild(sc);
  })();
  function codeMiscon(item, res) {
    const MC = window.AO17Miscon;
    if (!MC || !res || !res.results) return null;
    const r = res.results.find((x) => x.v !== "AC");
    if (!r || r.v === "CE" || r.v === "UNSUP") return null;
    const t = item.tests[r.i] || {};
    return MC.diagnoseCode({ verdict: r.v, msg: r.msg, expected: t.output, got: r.got, lang: item.lang });
  }

  // ================================================================ Тапсырма карточкасы
  // mode: train (кеңес, кері байланыс), boss (кеңессіз, жауап бірден бағаланады), exam (жауап сақталады, бағаланбайды), review (дұрыс жауап көрінеді)
  const HINT_P = ["Бағыт", "Паттерн", "Псевдокод", "Толық шешім"];
  const isMcq = (k) => k === "trap" || k === "theory" || k === "pattern";
  function card(item, o) {
    o = o || {};
    const mode = o.mode || "train";
    const c = el("section", { class: `xl-card k-${item.kind}`, "aria-label": `${XLG.KINDS[item.kind]}: ${item.title}` });
    c.appendChild(el("header", { class: "xl-card-h" },
      `${o.n ? `<span class="xl-num">${esc(o.n)}</span>` : ""}<span class="xl-kind">${esc(XLG.KINDS[item.kind])}</span>` +
      `${item.tier ? `<span class="xl-tier t-${item.tier}">${esc(XLG.TIER[item.tier])}</span>` : ""}<span class="xl-lvl">${item.level}-деңгей</span>` +
      `<span class="xl-sks">${item.skills.map((s) => esc(skillKk(s))).join(", ")}</span>`));
    const st = { hints: 0, answered: false, answer: o.answer !== undefined ? o.answer : null };
    const body = el("div", { class: "xl-card-b" });
    const fb = el("div", { class: "xl-fb", "aria-live": "polite" });
    const act = el("div", { class: "xl-act" });
    c.append(body, act, fb);
    const changed = (v) => { st.answer = v; if (o.onChange) o.onChange(v); };
    let getAns = () => st.answer, cv = null, opts = [], prob = null;

    if (item.kind === "trace") {
      body.appendChild(el("p", { class: "xl-prompt" }, esc(item.prompt)));
      body.appendChild(codeView(item.code));
      if (item.input) body.appendChild(el("p", { class: "xl-input" }, `Кіріс: <code>${esc(item.input)}</code>`));
      const id = uid("a");
      const ta = el("textarea", { id, class: "xl-ans", rows: 3, spellcheck: "false", autocapitalize: "off", autocomplete: "off" });
      if (st.answer) ta.value = st.answer;
      ta.addEventListener("input", () => changed(ta.value));
      body.append(el("label", { for: id, class: "xl-lab" }, "Сенің жауабың: экранға шығатын мәтін, жолдарымен"), ta);
      getAns = () => ta.value;
      if (mode === "review") { ta.readOnly = true; }
    } else if (item.kind === "bug") {
      body.appendChild(el("p", { class: "xl-prompt" }, item.prompt));   // промптта генератордың <code> белгілері бар
      cv = codeView(item.code, { pick: true });
      body.appendChild(el("p", { class: "xl-lab" }, "Қате жолды бас:"));
      body.appendChild(cv);
      const btns = $$("button", cv);
      const pick = (n) => btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === n)));
      if (st.answer) pick(+st.answer);
      btns.forEach((b, i) => b.addEventListener("click", () => { if (st.answered || mode === "review") return; pick(i + 1); changed(i + 1); }));
    } else if (isMcq(item.kind)) {
      body.appendChild(el("p", { class: "xl-prompt" }, esc(item.prompt)));
      if (item.kind === "pattern") body.appendChild(el("div", { class: "xl-story" }, `<p>${esc(item.statement)}</p><p class="xl-lim">${esc(item.limitsText || "")}</p>`));
      if (item.code) body.appendChild(codeView(item.code));
      const fs = el("fieldset", { class: "xl-opts" + (item.kind === "pattern" ? "" : " mono") });
      fs.appendChild(el("legend", { class: "sr-only" }, "Жауап нұсқалары"));
      const name = uid("o");
      item.options.forEach((op, i) => {
        const lb = el("label", { class: "xl-opt" });
        const r = el("input", { type: "radio", name, value: i });
        if (st.answer !== null && +st.answer === i) r.checked = true;
        if (mode === "review") r.disabled = true;
        r.addEventListener("change", () => { if (!st.answered) changed(i); });
        lb.append(r, el("span", { class: "xl-ol", "aria-hidden": "true" }, "ABCD"[i]), el("span", { class: "xl-ot" }, esc(op)));
        fs.appendChild(lb);
        opts.push(lb);
      });
      body.appendChild(fs);
    } else if (item.kind === "problem") {
      prob = problemUI(item, body, st, o, mode, changed);
      getAns = prob.get;
    }

    // ---- кеңес баспалдағы (тек жаттығуда)
    const hintBox = el("ol", { class: "xl-hints" });
    let hb = null;
    if (mode === "train" && item.hints && item.hints.length) {
      hb = el("button", { type: "button", class: "btn secondary xl-hb" });
      const label = () => {
        if (st.hints >= item.hints.length) { hb.disabled = true; hb.textContent = "Кеңестер ашылды"; return; }
        hb.textContent = item.kind === "problem" ? `Кеңес ${st.hints + 1}/4: ${HINT_P[st.hints]}` : `Кеңес ${st.hints + 1}/${item.hints.length}`;
      };
      hb.addEventListener("click", () => {
        if (st.hints >= item.hints.length) return;
        let h = item.hints[st.hints];
        if (item.kind === "problem") h = h.replace(new RegExp("^" + HINT_P[st.hints] + ":\\s*"), "");   // «Паттерн: ...» - белгі бір рет
        hintBox.appendChild(el("li", {}, `<b>${item.kind === "problem" ? HINT_P[st.hints] : `${st.hints + 1}-кеңес`}.</b> ${item.kind === "problem" ? h : esc(h)}`));
        st.hints++;
        if (st.hints === 3) hintBox.appendChild(el("li", { class: "xl-hnote" }, "3-кеңестен кейін дұрыс жауап та бұл дағдыны меңгергеніңнің дәлелі болып саналмайды: жүйе осы тақырыптан тағы есеп береді."));
        label();
      });
      label();
      body.appendChild(hintBox);
    }

    // ---- тексеру және кері байланыс
    function verdict(ok, extra) {
      st.answered = true;
      extra = extra || {};
      const misc = ok ? null : extra.misc || item.title;
      if (mode !== "review") XLC.record(item, ok, { hints: st.hints, misconception: misc });
      if (hb) hb.disabled = true;
      $$("button.xl-check", act).forEach((b) => { b.disabled = true; });
      if (item.kind === "bug" && cv) {
        $$("li", cv)[item.answer - 1].classList.add("is-bug");
        if (!ok && st.answer) $$("li", cv)[st.answer - 1].classList.add("is-wrong");
      }
      if (isMcq(item.kind)) {
        opts.forEach((lb, i) => { lb.querySelector("input").disabled = true; if (i === item.answer) lb.classList.add("is-ok"); else if (+st.answer === i) lb.classList.add("is-bad"); });
      }
      let html = `<p class="xl-v ${ok ? "ok" : "bad"}">${ok ? "Дұрыс." : "Қате."}${ok && st.hints >= 3 ? " Бірақ 3-4-кеңес ашылды: бұл жауап меңгеру дәлелі ретінде саналмайды." : ""}</p>`;
      if (!ok && item.kind === "trace") html += `<div class="xl-diff"><div><p>Күтілген</p>${pre(item.answer.replace(/\n$/, ""))}</div><div><p>Сенің жауабың</p>${pre(String(st.answer || ""))}</div></div>`;
      if (!ok && item.kind === "bug") html += `<p>Қате ${item.answer}-жолда.</p>`;
      if (extra.html) html += extra.html;
      if (mode !== "boss" && item.explain) html += `<div class="xl-exp">${item.explain}</div>`;
      fb.innerHTML = html;
      const nav = el("p", { class: "xl-next" });
      if (mode !== "boss" && item.traceable && item.code && item.kind !== "problem") {
        const d = el("button", { type: "button", class: "btn secondary" }, "Visual Debugger-де қадаммен көру");
        d.addEventListener("click", () => toDebugger(item.kind === "bug" ? item.fixed : item.code, item.lang, item.input));
        nav.appendChild(d);
      }
      if (o.onNext) {
        const n = el("button", { type: "button", class: "btn gold" }, o.nextLabel || "Келесі");
        n.addEventListener("click", o.onNext);
        nav.appendChild(n);
        setTimeout(() => n.focus({ preventScroll: true }), 0);
      }
      if (nav.childNodes.length) fb.appendChild(nav);
      if (o.onDone) o.onDone(ok, extra);
    }
    function check() {
      const a = getAns();
      if (a === null || a === undefined || a === "") { fb.innerHTML = '<p class="xl-v warn">Алдымен жауап бер.</p>'; return; }
      const ok = XLG.check(item, a);
      verdict(ok, isMcq(item.kind) && !ok ? { misc: `${item.title}: «${item.options[+a]}»`.slice(0, 140) } : {});
    }
    if ((mode === "train" || mode === "boss") && item.kind !== "problem") {
      const b = el("button", { type: "button", class: "btn gold xl-check" }, "Тексеру");
      b.addEventListener("click", check);
      act.appendChild(b);
      if (hb) act.appendChild(hb);
    } else if (item.kind === "problem" && (mode === "train" || mode === "boss")) {
      prob.onSubmit = (res, dg) => {
        const ok = res.verdict === "AC";
        let html = "";
        if (!ok && dg) html += `<div class="xl-why"><p><b>${dg.sure ? "Қатенің ықтимал себебі." : "Ықтимал себеп."}</b> ${esc(dg.w.why)}</p>${dg.sure ? "<p>Қате тесттердегі шығысың дәл осы қате шешімнің шығысымен бірдей.</p>" : ""}</div>`;
        const mc = !ok && !dg && mode === "train" ? codeMiscon(item, res) : null;
        verdict(ok, { misc: dg ? whyShort(dg.w) : mc ? mc.entry.title : `${item.title}: ${XLG.VERDICT[res.verdict]}`, html, score: res.passed / res.total, res });
        const vline = mc && $(".xl-v", fb);
        if (vline) window.AO17Miscon.mount(vline, mc, { item: item.title, lang: item.lang });
      };
      if (hb) act.appendChild(hb);
    }
    if (mode === "review") {
      const a = st.answer;
      let ok;
      if (item.kind === "problem") ok = !!(a && a.total && a.passed === a.total);
      else ok = a !== null && a !== undefined && a !== "" && XLG.check(item, a);
      st.answered = true;
      if (item.kind === "bug" && cv) { $$("li", cv)[item.answer - 1].classList.add("is-bug"); if (!ok && a) $$("li", cv)[a - 1].classList.add("is-wrong"); }
      if (isMcq(item.kind)) opts.forEach((lb, i) => { if (i === item.answer) lb.classList.add("is-ok"); else if (a !== null && +a === i) lb.classList.add("is-bad"); });
      let html = `<p class="xl-v ${ok ? "ok" : "bad"}">${ok ? "Дұрыс" : a === null || a === undefined || a === "" ? "Жауап берілмеген" : "Қате"}${item.kind === "problem" && a && a.total ? `: ${a.passed} / ${a.total} тест` : ""}</p>`;
      if (item.kind === "trace" && !ok) html += `<div class="xl-diff"><div><p>Күтілген</p>${pre(item.answer.replace(/\n$/, ""))}</div><div><p>Сенің жауабың</p>${pre(String(a || ""))}</div></div>`;
      if (item.kind === "problem") html += `<details class="xl-sol"><summary>Эталон шешім</summary>${pre(item.ref)}</details>`;
      if (item.explain) html += `<div class="xl-exp">${item.explain}</div>`;
      fb.innerHTML = html;
    }
    c.xl = { st, get: () => (item.kind === "problem" ? prob.get() : getAns()), prob };
    return c;
  }

  // ---- алгоритмдік есептің бөлігі: шарт, мысалдар, редактор, іске қосу, тексеру
  function problemUI(item, body, st, o, mode, changed) {
    const api = { onSubmit: null };
    body.appendChild(el("h3", { class: "xl-ptitle" }, esc(item.prompt)));
    body.appendChild(el("div", { class: "xl-stmt" },
      `<p>${esc(item.statement)}</p><dl class="xl-io"><div><dt>Кіріс</dt><dd>${esc(item.inputFormat)}</dd></div><div><dt>Шығыс</dt><dd>${esc(item.outputFormat)}</dd></div>` +
      `<div><dt>Шектеулер</dt><dd>${esc(item.constraints)}</dd></div><div><dt>Шектер</dt><dd>уақыт ${item.limit.ms / 1000} с (браузерде ${num(item.limit.steps)} операция), жад ${item.limit.mb} MB</dd></div></dl>`));
    const ex = el("div", { class: "xl-exs" });
    item.examples.forEach((e, i) => ex.appendChild(el("div", { class: "xl-ex" }, `<p>${i + 1}-мысал</p><div><span>Кіріс</span>${pre(e.input.replace(/\n$/, ""))}</div><div><span>Шығыс</span>${pre(e.output.replace(/\n$/, ""))}</div>`)));
    body.appendChild(ex);
    const id = uid("c");
    const ta = el("textarea", { id, class: "xl-src", spellcheck: "false", autocapitalize: "off", autocomplete: "off", rows: 16 });
    const saved = typeof st.answer === "string" ? st.answer : st.answer && st.answer.code;
    ta.value = saved || item.starter;
    body.append(el("label", { for: id, class: "xl-lab" }, `Шешімің (${LN[item.lang]})`), ta);
    let ed = null;
    if (window.AO17Editor) ed = window.AO17Editor.attach(ta, { braces: true, onRun: () => runEx(), onInput: () => changed(mode === "exam" ? ta.value : ta.value) });
    else ta.addEventListener("input", () => changed(ta.value));
    if (mode === "review") ta.readOnly = true;
    const bar = el("p", { class: "xl-pbar" });
    const runB = el("button", { type: "button", class: "btn secondary" }, "Мысалдарда іске қосу");
    const subB = el("button", { type: "button", class: "btn gold xl-check" }, "Барлық тестпен тексеру");
    const resetB = el("button", { type: "button", class: "btn secondary" }, "Бастапқы код");
    const status = el("span", { class: "xl-status", role: "status" });
    const out = el("div", { class: "xl-pout", "aria-live": "polite" });
    if (mode !== "review") bar.append(runB);
    if (mode === "train" || mode === "boss") bar.append(subB);
    if (mode !== "review") bar.append(resetB);
    bar.append(status);
    body.append(bar, out);
    runB.addEventListener("click", () => runEx());
    resetB.addEventListener("click", () => { ta.value = item.starter; if (ed) ed.refresh(); changed(ta.value); });
    function errLine(r) { if (ed && r.line) ed.mark(r.line, true); }
    async function runEx() {
      runB.disabled = true; status.textContent = "Іске қосылуда...";
      if (ed) ed.mark(0);
      let html = "";
      for (let i = 0; i < item.examples.length; i++) {
        await tick();
        const e = item.examples[i];
        const r = XLI.run(ta.value, { lang: item.lang, input: e.input, maxSteps: item.limit.steps, maxDepth: 3000 });
        const ok = r.ok && XLG.normOut(r.out) === XLG.normOut(e.output);
        if (!r.ok) errLine(r.error);
        html += `<div class="xl-run ${ok ? "ok" : "bad"}"><p><b>${i + 1}-мысал: ${ok ? "дұрыс" : r.ok ? "шығыс өзгеше" : esc(XLG.VERDICT[{ limit: "TLE", syntax: "CE", unsupported: "UNSUP" }[r.error.kind] || "RE"])}</b>${!r.ok && r.error.line ? ` (${r.error.line}-жол)` : ""}</p>` +
          (r.ok ? (ok ? "" : `<div class="xl-diff"><div><p>Күтілген</p>${pre(e.output.replace(/\n$/, ""))}</div><div><p>Сенің шығысың</p>${pre(r.out.replace(/\n$/, ""))}</div></div>`) : `<p class="xl-err">${esc(r.error.msg)}</p>`) + "</div>";
      }
      out.innerHTML = html;
      status.textContent = "";
      runB.disabled = false;
    }
    subB.addEventListener("click", async () => {
      subB.disabled = runB.disabled = true;
      if (ed) ed.mark(0);
      const res = await judgeAsync(item, ta.value, (k, n) => { status.textContent = `Тест ${k} / ${n}...`; });
      status.textContent = "";
      out.innerHTML = verdictTable(item, res);
      const bad = res.results.find((r) => r.v !== "AC");
      if (bad && bad.line) errLine(bad);
      let dg = null;
      if (res.verdict === "WA" || res.verdict === "TLE") { status.textContent = "Қатенің себебі ізделуде..."; dg = await diagnose(item, res); status.textContent = ""; }
      st.answer = { code: ta.value, passed: res.passed, total: res.total };
      if (api.onSubmit) api.onSubmit(res, dg);
      if (res.verdict !== "AC" && mode === "train") { subB.disabled = runB.disabled = false; subB.classList.remove("xl-check"); }
    });
    api.get = () => ta.value;
    api.code = ta;
    return api;
  }
  function verdictTable(item, res) {
    const rows = res.results.map((r) => {
      const shown = item.tests[r.i].tag === "мысал";
      return `<tr class="${r.v === "AC" ? "ok" : "bad"}"><td>${r.i + 1}</td><td>${esc(item.tests[r.i].tag)}</td><td>${esc(XLG.VERDICT[r.v])}${r.v === "RE" && r.msg ? `: ${esc(r.msg)}` : ""}${r.v === "WA" && shown ? `<br>күтілген ${esc(item.tests[r.i].output.trim())}, сенікі ${esc(String(r.got).trim() || "(бос)")}` : ""}</td><td>${num(r.steps)}</td></tr>`;
    }).join("");
    return `<p class="xl-v ${res.verdict === "AC" ? "ok" : "bad"}">${esc(XLG.VERDICT[res.verdict])}: ${res.passed} / ${res.total} тест</p>` +
      `<div class="xl-tw"><table class="xl-vt"><caption class="sr-only">Тесттердің нәтижесі</caption><thead><tr><th scope="col">Тест</th><th scope="col">Түрі</th><th scope="col">Нәтиже</th><th scope="col">Операция</th></tr></thead><tbody>${rows}</tbody></table></div>` +
      `<p class="xl-gi">Мысалдан басқа тесттердің кірісі жасырын, тек түрі көрсетіледі: шеткі, тұзақ, кездейсоқ, үлкен. Операция шегі: ${num(item.limit.steps)}.</p>`;
  }

  // ================================================================ Ортақ: тіл мен емтихан таңдау
  function syncSettings(scope) {
    const box = $("[data-xl-settings]", scope);
    if (!box) return;
    const s = S();
    $$('input[name="xl-lang"]', box).forEach((r) => { r.checked = r.value === s.lang; });
    $$('input[name="xl-exam"]', box).forEach((r) => { r.checked = r.value === s.exam; });
    const d = $("[data-xl-date]", box);
    if (d) d.value = s.examDate || "";
  }
  function settings(scope, onChange) {
    const box = $("[data-xl-settings]", scope);
    if (!box) return;
    syncSettings(scope);
    $$('input[name="xl-lang"]', box).forEach((r) => r.addEventListener("change", () => { XLC.set("lang", r.value); if (onChange) onChange(); }));
    $$('input[name="xl-exam"]', box).forEach((r) => r.addEventListener("change", () => { XLC.set("exam", r.value); if (onChange) onChange(); }));
    const d = $("[data-xl-date]", box);
    if (d) d.addEventListener("change", () => { XLC.set("examDate", d.value); if (onChange) onChange(); });
  }
  function bars(list) {   // [{label, pct, sub}]
    return `<ul class="xl-bars">${list.map((b) => `<li><span class="xl-bl">${b.label}</span><span class="xl-bt"><i style="width:${Math.max(0, Math.min(100, b.pct))}%"></i></span><b>${b.pct === null ? "-" : b.pct + "%"}</b>${b.sub ? `<small>${b.sub}</small>` : ""}</li>`).join("")}</ul>`;
  }
  const GROUP_KK = () => Object.fromEntries(XLG.GROUPS.map(([g, en, kk]) => [g, { en, kk }]));
  function progressHtml() {
    const p = XLC.progress();
    if (!p.pre) return `<p class="xl-empty">Диагностика әлі тапсырылмаған. Ол бастапқы деңгейіңді белгілейді: дайындықтан кейінгі қорытынды емтихан осымен салыстырылады.</p><p><a class="btn gold" href="exam.html?mode=diagnostic">Диагностиканы бастау</a></p>`;
    const d = (e) => new Date(e.date).toLocaleDateString("kk-KZ");
    const G = GROUP_KK();
    let h = `<div class="xl-cmp-g"><div class="xl-cmp-c"><p>Диагностика</p><b>${p.pre.pct}%</b><small>${esc(XLC.EXAMS[p.pre.type].kk)}, ${LN[p.pre.lang]}, ${d(p.pre)}</small></div>`;
    if (!p.post) return h + `<div class="xl-cmp-c xl-cmp-wait"><p>Қорытынды емтихан</p><b>-</b><small>Дайындықтан кейін тапсыр: бұрын көрмеген нұсқалар</small></div></div>`;
    h += `<div class="xl-cmp-c"><p>Қорытынды емтихан</p><b>${p.post.pct}%</b><small>${esc(XLC.EXAMS[p.post.type].kk)}, ${LN[p.post.lang]}, ${d(p.post)}</small></div>` +
      `<div class="xl-cmp-c xl-cmp-gain"><p>Өзгеріс</p><b>${p.delta >= 0 ? "+" : ""}${p.delta}</b><small>пайыздық тармақ; нормаланған өсім ${p.gain === null ? "-" : Math.round(p.gain * 100) + "%"}</small></div></div>`;
    const gs = Object.keys(G).filter((g) => p.pre.byGroup[g] !== undefined || p.post.byGroup[g] !== undefined);
    if (gs.length) h += `<table class="xl-cmp-t"><caption>Топ бойынша, %</caption><thead><tr><th scope="col">Топ</th><th scope="col">Диагностика</th><th scope="col">Қорытынды</th></tr></thead><tbody>${gs.map((g) => `<tr><th scope="row">${esc(G[g].kk)}</th><td>${p.pre.byGroup[g] ?? "-"}</td><td>${p.post.byGroup[g] ?? "-"}</td></tr>`).join("")}</tbody></table>`;
    if (p.pre.type !== p.post.type || p.pre.lang !== p.post.lang) h += `<p class="xl-gi">Ескерту: екі емтиханның түрі не тілі әртүрлі, салыстыру дәл емес.</p>`;
    return h + `<p class="xl-gi">Нормаланған өсім = (қорытынды − диагностика) / (100 − диагностика): қалған мүмкіндіктің қанша бөлігі игерілді.</p>`;
  }
  const lect = (l) => `../../${l.href}`;   // academy/examlab/ -> cpp|java/lectures/
  function planHtml() {
    const P = XLC.plan();
    if (!P.steps.length) return `<p class="xl-empty">Жоспар жауаптарыңнан құралады. Диагностикадан не бірнеше жаттығудан кейін осы жерде әлсіз тақырыптар шығады.</p>`;
    let h = P.days ? `<p class="xl-gi">Емтиханға ${P.days} күн қалды: күніне шамамен ${P.perDay} тапсырма.</p>` : "";
    const lang = S().lang;
    h += `<ol class="xl-plan">${P.steps.map((s) => {
      const rt = XLB ? XLB.roots(s.skill, lang) : [];
      const les = XLB ? XLB.lessons(s.skill, lang)[0] : null;
      return `<li><p><b>${esc(s.kk)}</b> <small>${esc(s.why)}</small></p>` +
        (rt.length ? `<p class="xl-root">Алдымен: ${rt.map((r) => `<a href="dna.html#sk-${r}">${esc(skillKk(r))}</a> <small>${Math.round(XLC.mastery(r) * 100)}%</small>`).join(", ")}. Бұл дағды соған сүйенеді.</p>` : "") +
        `<ul>${s.todo.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` +
        `<p class="xl-plan-a"><a href="train.html?skill=${s.skill}">Жаттығу</a>${les ? ` <a href="${lect(les)}">Дәріс: ${esc(les.title)}</a>` : ""}${XLG.PBY && XLG.PBY[s.skill] ? ` <a href="patterns.html#${s.skill}">Көрнекі түсіндіру</a> <a href="problems.html?pattern=${s.skill}">Есептер</a>` : ""}</p></li>`;
    }).join("")}</ol>`;
    if (P.misconceptions.length) h += `<h3>Жиі қате түсініктер</h3><ul class="xl-misc">${P.misconceptions.map(([k, n]) => `<li>${esc(k)} <small>${n} рет</small></li>`).join("")}</ul>`;
    return h;
  }

  // ================================================================ 1. Басты бет
  function hub() {
    const refresh = () => {
      const G = GROUP_KK();
      for (const g of XLC.profile()) {
        const li = $(`[data-xl-profile] li[data-g="${g.id}"]`);
        if (!li) continue;
        $(".xl-pf-n", li).innerHTML = `<span lang="en">${esc(g.en)}</span><small>${esc(G[g.id].kk)}, ${g.tried} / ${g.total} дағды тексерілді</small>`;
        $(".xl-pf-bar i", li).style.width = g.pct + "%";
        $(".xl-pf-v", li).textContent = g.pct + "%";
      }
      $("[data-xl-progress]").innerHTML = progressHtml();
      $("[data-xl-plan]").innerHTML = planHtml();
      const lv = $("[data-xl-levels]");
      lv.innerHTML = "";
      for (const L of XLG.LEVELS) {
        const s = XLC.levelState(L.n);
        const state = s.passed ? "passed" : s.unlocked ? "open" : "locked";
        const li = el("li", { class: `xl-lvi is-${state}` });
        li.innerHTML = `<p class="xl-lvn"><b>${L.n}</b><span lang="en">${esc(L.en)}</span></p><p class="xl-lvk">${esc(L.kk)}</p>` +
          `<p class="xl-lvm"><span class="xl-bt"><i style="width:${Math.round(s.avg * 100)}%"></i></span><small>меңгеру ${Math.round(s.avg * 100)}%</small></p>` +
          `<p class="xl-lvs">${s.passed ? `Boss өтілді (${Math.round(s.boss.best * 100)}%)` : s.unlocked ? (s.boss ? `Boss: ең жақсы ${Math.round(s.boss.best * 100)}%` : s.ready ? "Boss-қа дайынсың" : "Ашық") : `${L.n - 1}-деңгейдің Boss-ын өт`}</p>` +
          (s.unlocked ? `<p class="xl-lva"><a href="train.html?level=${L.n}">Жаттығу</a> <a href="train.html?boss=${L.n}">Boss Fight</a></p>` : "");
        lv.appendChild(li);
      }
      ticket();
    };
    // ---- билет: нөмірі - сид; басқа билет сол жерде жиналады
    let tkSeed = +(Q.get("seed")) || 100000 + Math.floor(Math.random() * 800000);
    function ticket() {
      const s = S(), E = XLC.EXAMS[s.exam];
      $("[data-tk-no]").textContent = String(tkSeed);
      $("[data-tk-type]").textContent = E.kk;
      $("[data-tk-lang]").textContent = LN[s.lang];
      $("[data-tk-min]").textContent = `${E.min} минут`;
      $("[data-tk-sec]").innerHTML = E.sections.map(([sid, n, pts]) => `<li><span>${esc(XLC.SECTION[sid].kk)}</span><span>${n} × </span><b>${pts} ұпай</b></li>`).join("");
      $("[data-tk-take]").href = `exam.html?seed=${tkSeed}&type=${s.exam}`;
      $("[data-tk-paper]").href = `exam.html?paper=1&seed=${tkSeed}&type=${s.exam}`;
      // бірінші сұрақтың алдын ала көрінісі: билет сидімен жасалған теория бөлімінің бірінші тапсырмасы
      let q = null;
      try { const ex = XLC.assemble(s.exam, "practice", tkSeed); q = ex.sections[0].items[0] || null; } catch (e) { q = null; }
      const box = $("[data-tk-q]");
      if (!q) { box.hidden = true; return; }
      box.hidden = false;
      $("[data-tk-code]").innerHTML = q.code ? esc(q.code.split("\n").filter((l) => l.trim()).slice(-7).join("\n")) : esc(q.statement || "");
      $("[data-tk-prompt]").textContent = q.prompt;
    }
    $("[data-tk-new]").addEventListener("click", () => { tkSeed = 100000 + Math.floor(Math.random() * 800000); ticket(); });
    settings(root, refresh);
    // syllabus
    const sylT = $("[data-xl-syl-text]"), sylO = $("[data-xl-syl-out]");
    const sylShow = (r) => {
      const s = S();
      if (!s.syllabus) { sylO.innerHTML = r ? `<p class="xl-empty">Мәтіннен таныс тақырып табылмады. Тақырыптарды ағылшынша не орысша атап көр: arrays, recursion, inheritance...</p>` : ""; return; }
      sylO.innerHTML = `<p>Анықталған тақырыптар (${s.syllabus.skills.length}):</p><ul class="xl-tags">${s.syllabus.skills.map((k) => `<li>${esc(skillKk(k))}</li>`).join("")}</ul>` +
        (r ? `<p class="xl-gi">${r.lang ? `Тіл: ${LN[r.lang]}. ` : ""}${r.exam ? `Емтихан: ${XLC.EXAMS[r.exam].kk}. ` : ""}Жаттығу мен емтихан енді осы тақырыптардан құралады.</p>` : "");
    };
    $("[data-xl-syl-go]").addEventListener("click", () => {
      const t = sylT.value.trim();
      if (!t) { sylO.innerHTML = '<p class="xl-v warn">Алдымен syllabus мәтінін қой.</p>'; return; }
      const r = XLC.applySyllabus(t);
      syncSettings(root);
      sylShow(r); refresh();
    });
    $("[data-xl-syl-clear]").addEventListener("click", () => { XLC.set("syllabus", null); sylShow(null); refresh(); });
    sylShow(null);
    $("[data-xl-reset]").addEventListener("click", () => {
      if (!confirm("Барлық прогресс, емтихан нәтижелері мен жоспар осы құрылғыдан өшеді. Жалғастыру керек пе?")) return;
      XLC.reset(); store.del(RUN_KEY); location.reload();
    });
    const startA = $("[data-xl-start]");
    if (XLC.load().exams.some((e) => e.mode === "diagnostic")) { startA.textContent = "Қорытынды емтихан"; startA.href = "exam.html?mode=post"; }
    refresh();
  }

  // ================================================================ 2. Жаттығу және Boss Fight
  function train() {
    const stage = $("[data-xl-stage]");
    const tally = $("[data-xl-tally]");
    const sess = { n: 0, ok: 0 };
    const showTally = () => { tally.textContent = sess.n ? `Осы сеанста: ${sess.ok} / ${sess.n} дұрыс` : ""; };
    const boss = +Q.get("boss");
    if (boss) return bossFight(boss, stage);
    let level = +Q.get("level") || XLC.maxUnlocked();
    const skill = Q.get("skill") || "";
    const kindSel = $("[data-xl-kind]");
    kindSel.value = Q.get("kind") || "";
    const lv = $("[data-xl-lvls]");
    const maxU = XLC.maxUnlocked();
    if (level > maxU) level = maxU;
    for (const L of XLG.LEVELS) {
      const lb = el("label", { class: "xl-chip" + (L.n > maxU ? " is-locked" : ""), title: L.n > maxU ? `${L.n - 1}-деңгейдің Boss-ын өткенде ашылады` : L.kk });
      const r = el("input", { type: "radio", name: "xl-lv", value: L.n });
      r.checked = L.n === level; r.disabled = L.n > maxU;
      r.addEventListener("change", () => { level = L.n; next(); });
      lb.append(r, document.createTextNode(String(L.n)));
      lv.appendChild(lb);
    }
    kindSel.addEventListener("change", next);
    const bc = $("[data-xl-boss-cta]");
    function bossCta() {
      const s = XLC.levelState(level);
      bc.innerHTML = s.passed ? `<p>${level}-деңгейдің Boss-ы өтілді. <a href="train.html?boss=${level}">Қайта тапсыру</a></p>` :
        `<p>${s.ready ? "<b>Boss-қа дайынсың.</b> " : ""}${level}-деңгейдің Boss Fight-ы: 5 тапсырма, кеңессіз, кемінде 80%. <a class="btn ${s.ready ? "gold" : "secondary"}" href="train.html?boss=${level}">Boss Fight</a></p>`;
    }
    if (skill) bc.insertAdjacentHTML("beforebegin", `<p class="xl-focus">Тақырып: <b>${esc(skillKk(skill))}</b> <a href="train.html">Аралас жаттығу</a></p>`);
    function next() {
      bossCta();
      const kind = kindSel.value;
      if (kind && !XLG.list((t) => t.kind === kind && t.level <= level && t.langs.includes(S().lang)).length) {
        const lo = Math.min(...XLG.list((t) => t.kind === kind).map((t) => t.level));
        stage.innerHTML = `<p class="xl-v warn">«${esc(XLG.KINDS[kind])}» тапсырмалары ${lo}-деңгейден басталады.</p>${kind === "problem" ? '<p><a class="btn secondary" href="problems.html">Есептер беті: барлық есеп ашық</a></p>' : ""}`;
        return;
      }
      let item;
      try { item = XLC.next({ level, kind: kindSel.value || undefined, skill: skill || undefined }); }
      catch (e) { stage.innerHTML = `<p class="xl-v bad">Тапсырма жасалмады: ${esc(e.message)}</p>`; return; }
      stage.innerHTML = "";
      stage.appendChild(card(item, { mode: "train", onDone: (ok) => { sess.n++; if (ok) sess.ok++; showTally(); bossCta(); }, onNext: () => { next(); stage.scrollIntoView({ block: "start", behavior: "smooth" }); } }));
    }
    next();
  }
  function bossFight(n, stage) {
    const L = XLG.LEVELS[n - 1];
    const s = XLC.levelState(n);
    $("[data-xl-filters]").hidden = true;
    const head = $(".xl-ph");
    head.innerHTML = `<h1>Boss Fight: ${n}-деңгей</h1><p class="xl-gi"><span lang="en">${esc(L.en)}</span>: ${esc(L.kk)}.</p>`;
    if (!s.unlocked) { stage.innerHTML = `<p class="xl-v warn">Бұл деңгей әлі ашылмаған: алдымен ${n - 1}-деңгейдің Boss-ын өт.</p><p><a class="btn secondary" href="train.html?boss=${n - 1}">${n - 1}-деңгейдің Boss-ы</a></p>`; return; }
    stage.innerHTML = `<div class="xl-boss-intro"><p>5 тапсырма, кеңессіз. Әр жауап бірден бағаланады, түсіндірме соңында. Кемінде 80% (4 / 5) жинасаң, ${n < 7 ? `${n + 1}-деңгей ашылады` : "бүкіл жол аяқталады"}.</p>${s.boss ? `<p>Бұрынғы ең жақсы нәтиже: ${Math.round(s.boss.best * 100)}% (${s.boss.tries} рет)</p>` : ""}<p><button type="button" class="btn gold" data-go>Бастау</button></p></div>`;
    $("[data-go]", stage).addEventListener("click", () => {
      const items = XLC.bossSet(n);
      const got = [], cards = [];
      let i = 0;
      const step = () => {
        stage.innerHTML = `<ol class="xl-dots" aria-label="Boss Fight барысы">${items.map((_, k) => `<li class="${k < got.length ? (got[k] >= 1 ? "ok" : got[k] > 0 ? "part" : "bad") : k === i ? "cur" : ""}"><span class="sr-only">${k + 1}</span></li>`).join("")}</ol>`;
        const cd = card(items[i], {
          mode: "boss", n: `${i + 1} / ${items.length}`,
          onDone: (ok, extra) => { got.push(items[i].kind === "problem" && extra && extra.score !== undefined ? extra.score : ok ? 1 : 0); },
          nextLabel: i + 1 < items.length ? "Келесі" : "Нәтиже",
          onNext: () => { i++; if (i < items.length) step(); else done(); },
        });
        cards.push(cd);
        stage.appendChild(cd);
      };
      const done = () => {
        const score = got.reduce((a, b) => a + b, 0) / items.length;
        const b = XLC.recordBoss(n, score);
        stage.innerHTML = `<div class="xl-boss-res ${score >= 0.8 ? "win" : "lose"}"><p class="xl-big">${Math.round(score * 100)}%</p><p>${score >= 0.8 ? (n < 7 ? `Boss жеңілді. ${n + 1}-деңгей ашылды.` : "Соңғы Boss жеңілді: барлық 7 деңгей өтілді.") : "Бұл жолы 80%-ға жетпеді. Әлсіз тақырыптарды жаттығып, қайта кел: келесі Boss басқа тапсырмалардан құралады."}</p>` +
          `<p><a class="btn gold" href="${score >= 0.8 && n < 7 ? `train.html?level=${n + 1}` : `train.html?level=${n}`}">Жаттығуға</a> <a class="btn secondary" href="index.html">Басты бет</a></p><p class="xl-gi">Ең жақсы нәтиже: ${Math.round(b.best * 100)}%, әрекет: ${b.tries}</p></div><h2 class="xl-h2">Тапсырмалар мен түсіндірме</h2>`;
        items.forEach((it, k) => stage.appendChild(card(it, { mode: "review", n: k + 1, answer: cards[k].xl.st.answer })));
      };
      step();
    });
  }

  // ================================================================ 3. Visual Debugger
  function debuggerView() {
    const XLS = window.XLS || { cpp: [], java: [] };
    const langSel = $("[data-dbg-lang]"), smpSel = $("[data-dbg-sample]"), note = $("[data-dbg-note]");
    const src = $("[data-dbg-src]"), inp = $("[data-dbg-in]"), status = $("[data-dbg-status]");
    const view = $("[data-dbg-view]"), timeBar = $("[data-dbg-time]"), slider = $("[data-dbg-slider]"), pos = $("[data-dbg-pos]");
    const stackEl = $("[data-dbg-stack]"), heapEl = $("[data-dbg-heap]"), outEl = $("[data-dbg-out]"), notesEl = $("[data-dbg-notes]");
    const ed = window.AO17Editor ? window.AO17Editor.attach(src, { braces: true, onRun: () => run() }) : null;
    let trace = [], k = 0, lines = [], timer = null, lastErr = null;
    langSel.value = S().lang;
    function fillSamples() {
      smpSel.innerHTML = `<option value="">Өз кодым</option>` + XLS[langSel.value].map((x, i) => `<option value="${i}">${esc(x[1])}</option>`).join("");
    }
    function loadSample(i) {
      const x = XLS[langSel.value][i];
      if (!x) return;
      src.value = x[3]; inp.value = ""; if (ed) ed.refresh();
      note.innerHTML = `<b>${esc(skillKk(x[2]))}.</b> ${esc(x[4])}`;
    }
    fillSamples();
    langSel.addEventListener("change", () => { fillSamples(); smpSel.value = "0"; loadSample(0); clear(); });
    smpSel.addEventListener("change", () => { if (smpSel.value !== "") { loadSample(+smpSel.value); clear(); } else note.textContent = ""; });
    // басқа беттен келген код (тапсырма карточкасы)
    let handed = null;
    try { handed = JSON.parse(sessionStorage.getItem("ao17:xl-dbg") || "null"); sessionStorage.removeItem("ao17:xl-dbg"); } catch (e) { handed = null; }
    if (handed && handed.code) {
      langSel.value = handed.lang === "java" ? "java" : "cpp"; fillSamples(); smpSel.value = "";
      src.value = handed.code; inp.value = handed.input || ""; if (ed) ed.refresh();
      note.textContent = "Тапсырманың коды ашылды: қадаммен орындап, әр айнымалының өзгерісін бақыла.";
      setTimeout(run, 0);
    } else { const qs = Math.max(0, XLS[langSel.value].findIndex((x) => x[0] === Q.get("sample"))); smpSel.value = String(qs); loadSample(qs); }
    function clear() { trace = []; timeBar.hidden = true; view.innerHTML = '<p class="xl-empty">«Қадаммен орындау» батырмасын бас.</p>'; stackEl.innerHTML = heapEl.innerHTML = notesEl.innerHTML = ""; outEl.textContent = ""; status.textContent = ""; if (ed) ed.mark(0); }
    function run() {
      stop();
      const r = XLI.run(src.value, { lang: langSel.value, input: inp.value, trace: true, maxSteps: 2e6, traceCap: 3000 });
      lastErr = r.error;
      if (r.error && r.error.kind === "syntax" && (!r.trace || !r.trace.length)) {
        status.innerHTML = `<span class="bad">${esc(XLG.VERDICT.CE)}${r.error.line ? `, ${r.error.line}-жол` : ""}: ${esc(r.error.msg)}</span>`;
        if (ed && r.error.line) ed.mark(r.error.line, true);
        return;
      }
      if (r.error && r.error.kind === "unsupported" && (!r.trace || !r.trace.length)) { status.innerHTML = `<span class="bad">${esc(r.error.msg)}</span>`; return; }
      trace = r.trace || [];
      lines = src.value.split("\n");
      status.textContent = r.ok ? `${trace.length} қадам${trace.length >= 3000 ? " (алғашқы 3000-ы көрсетіледі)" : ""}` : `${trace.length} қадам; бағдарлама қатемен тоқтады`;
      if (r.leaks && r.leaks.length) status.textContent += `; босатылмаған жад: ${r.leaks.length} нысан (delete жоқ)`;
      if (!trace.length) { view.innerHTML = '<p class="xl-empty">Бағдарлама бірде-бір жолды орындамады.</p>'; return; }
      timeBar.hidden = false;
      slider.max = trace.length - 1;
      go(0);
    }
    function valHtml(v) {
      if (v.kind === "arr" && v.items) return `<span class="xl-arr">${v.items.map((x, i) => `<span><i>${i}</i>${esc(x)}</span>`).join("")}</span>`;
      if (v.kind === "ptr") return `<span class="xl-ptr">${esc(v.s)}</span>`;
      return `<code>${esc(v.s)}</code>`;
    }
    function go(i) {
      k = Math.max(0, Math.min(trace.length - 1, i));
      slider.value = k;
      const s = trace[k];
      pos.textContent = s.end ? `Қадам ${k + 1} / ${trace.length}, бағдарлама аяқталды` : `Қадам ${k + 1} / ${trace.length}, ${s.line}-жол`;
      view.innerHTML = "";
      const cv = codeView(src.value);
      const li = s.end ? null : $$("li", cv)[s.line - 1];
      if (li) { li.classList.add(s.error ? "is-err" : "is-cur"); li.setAttribute("aria-current", "step"); }
      view.appendChild(cv);
      if (li) { const top = li.offsetTop - view.clientHeight / 2; view.scrollTop = Math.max(0, top); }
      if (ed) ed.mark(s.end ? 0 : s.line, !!s.error);
      stackEl.innerHTML = s.fr.slice().reverse().map((f, j) => `<div class="xl-frame${j === 0 ? " top" : ""}"><p><b>${esc(f.fn)}</b>${f.self ? ` <small>this → #${f.self}</small>` : ""}<small>${f.line}-жол</small></p>` +
        (f.vars.length ? `<dl>${f.vars.map((v) => `<div><dt>${esc(v.n)} <small>${esc(v.t)}</small></dt><dd>${valHtml(v)}</dd></div>`).join("")}</dl>` : '<p class="xl-empty">айнымалы жоқ</p>') + "</div>").join("") || '<p class="xl-empty">Стек бос</p>';
      heapEl.innerHTML = s.heap.length ? s.heap.map((h) => `<div class="xl-hobj${h.alive === false ? " dead" : ""}"><p><b>#${h.id}</b> ${esc(h.cls || h.kind)}${h.alive === false ? " <small>босатылды</small>" : ""}</p>` +
        (h.fields && h.fields.length ? `<dl>${h.fields.map((f) => `<div><dt>${esc(f.n)}${f.owner && f.owner !== h.cls ? ` <small>${esc(f.owner)}</small>` : ""}</dt><dd>${valHtml(f)}</dd></div>`).join("")}</dl>` : h.items ? valHtml({ kind: "arr", items: h.items }) : "") + "</div>").join("")
        : `<p class="xl-empty">${langSel.value === "java" ? "Java-да нысандар мен массивтер үйіндіде: стектегі айнымалылар оларға сілтейді." : "Үйінді бос: new-мен жасалған тірі нысан жоқ."}</p>`;
      outEl.textContent = s.out || "";
      const ns = [];
      for (let j = Math.max(0, k - 2); j <= k; j++) for (const n of trace[j].notes || []) ns.push([j === k, n]);
      notesEl.innerHTML = (s.error ? `<li class="bad">${esc(s.error.msg)}</li>` : "") + (ns.map(([cur, n]) => `<li class="${cur ? "cur" : ""}">${esc(n)}</li>`).join("") || (s.error ? "" : s.end ? '<li class="xl-empty">Бағдарлама аяқталды: шығыс толық.</li>' : '<li class="xl-empty">Бұл қадамда ерекше оқиға жоқ.</li>'));
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; $("[data-dbg-play]").textContent = "▶"; $("[data-dbg-play]").setAttribute("aria-label", "Ойнату"); } }
    $("[data-dbg-run]").addEventListener("click", run);
    $$("[data-go]", timeBar).forEach((b) => b.addEventListener("click", () => { stop(); const g = b.dataset.go; go(g === "first" ? 0 : g === "last" ? trace.length - 1 : g === "prev" ? k - 1 : k + 1); }));
    slider.addEventListener("input", () => { stop(); go(+slider.value); });
    $("[data-dbg-play]").addEventListener("click", (e) => {
      if (timer) return stop();
      if (k >= trace.length - 1) go(0);
      e.currentTarget.textContent = "⏸"; e.currentTarget.setAttribute("aria-label", "Тоқтату");
      timer = setInterval(() => { if (k >= trace.length - 1) stop(); else go(k + 1); }, 650);
    });
    view.addEventListener("keydown", (e) => { if (!trace.length) return; if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); go(k + 1); } if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); go(k - 1); } });
    void lastErr;
  }

  // ================================================================ 4. Паттерндер
  function patterns() {
    const tabs = $("[data-pt-tabs]"), panel = $("[data-pt-panel]");
    const P = XLG.PATTERNS;
    let cur = (location.hash || "").slice(1);
    if (!P.some((p) => p.id === cur)) cur = P[0].id;
    P.forEach((p, i) => {
      const b = el("button", { type: "button", role: "tab", id: `pt-${p.id}`, "aria-controls": "pt-panel", "aria-selected": "false", tabindex: "-1", "data-p": p.id },
        `<span class="xl-pt-i">${i + 1}</span>${esc(p.kk)} <small lang="en">${esc(p.en)}</small>`);
      b.addEventListener("click", () => show(p.id, true));
      tabs.appendChild(b);
    });
    tabs.addEventListener("keydown", (e) => {
      const bs = $$("[role=tab]", tabs), i = bs.findIndex((b) => b.dataset.p === cur);
      let j = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % bs.length;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + bs.length) % bs.length;
      if (e.key === "Home") j = 0;
      if (e.key === "End") j = bs.length - 1;
      if (j !== null) { e.preventDefault(); show(bs[j].dataset.p, true); bs[j].focus(); }
    });
    panel.id = "pt-panel";
    function show(id, push) {
      cur = id;
      $$("[role=tab]", tabs).forEach((b) => { const on = b.dataset.p === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
      panel.setAttribute("aria-labelledby", `pt-${id}`);
      if (push) history.replaceState(null, "", "#" + id);
      const p = XLG.PBY[id], lang = S().lang;
      const m = Math.round(XLC.mastery(id) * 100);
      const probs = XLG.PROBLEMS.filter((d) => d.pattern === id);
      panel.innerHTML = `<div class="xl-pt-head"><h2>${esc(p.kk)} <small lang="en">${esc(p.en)}</small></h2><p class="xl-pt-m">Меңгеру: <b>${m}%</b></p></div><p class="xl-pt-idea">${esc(p.idea)}</p>` +
        `<div class="xl-pt-g"><div class="xl-pt-txt"><h3>Есептегі белгілері</h3><ul>${p.signals.map((s) => `<li>${esc(s)}</li>`).join("")}</ul><h3>Күрделілігі</h3><p>${esc(p.cx)}</p>` +
        `<h3>Жиі қателер</h3><ul>${p.mistakes.map((s) => `<li>${esc(s)}</li>`).join("")}</ul><h3>Үлгі код (${LN[lang]})</h3><div data-tpl></div></div>` +
        `<div class="xl-demo" data-demo></div></div>` +
        `<h3>Осы паттерннің есептері</h3><ul class="xl-pt-probs">${probs.map((d) => `<li><a href="problems.html#${d.id}"><span class="xl-tier t-${d.tier}">${esc(XLG.TIER[d.tier])}</span>${esc(d.title)}</a></li>`).join("")}</ul>` +
        `<p class="xl-cta"><a class="btn gold" href="problems.html?pattern=${id}">Есеп шығару</a> <a class="btn secondary" href="train.html?kind=pattern">Паттернді тану жаттығуы</a></p>`;
      $("[data-tpl]", panel).appendChild(codeView(p.tpl[lang] || p.tpl.cpp));
      demo($("[data-demo]", panel), id);
    }
    show(cur, false);
    window.addEventListener("hashchange", () => { const id = location.hash.slice(1); if (XLG.PBY[id] && id !== cur) show(id, false); });
  }
  function demo(box, pid) {
    const ds = XLG.demos(pid);
    let d = 0, f = 0, timer = null;
    box.innerHTML = `<h3>5 көрнекі жағдай</h3><div class="xl-dtabs" role="group" aria-label="Жағдайлар">${ds.map((x, i) => `<button type="button" data-d="${i}" aria-pressed="false">${esc(x.title)}</button>`).join("")}</div>` +
      `<div class="xl-dstage" data-stage></div><p class="xl-dnote" data-note aria-live="polite"></p>` +
      `<div class="xl-dctl"><button type="button" data-f="prev" aria-label="Артқа">◀</button><button type="button" data-play aria-label="Ойнату">▶</button><button type="button" data-f="next" aria-label="Алға">▶|</button><span data-pos></span></div>`;
    const stage = $("[data-stage]", box), note = $("[data-note]", box), posE = $("[data-pos]", box), play = $("[data-play]", box);
    function render() {
      const fr = ds[d].frames[f];
      $$("[data-d]", box).forEach((b, i) => b.setAttribute("aria-pressed", String(i === d)));
      const ptrAt = {};
      for (const [name, idx] of Object.entries(fr.ptr || {})) if (idx !== null && idx !== undefined && idx >= 0) (ptrAt[idx] = ptrAt[idx] || []).push(name);
      const win = fr.win || null, hlS = new Set(fr.hl || []);
      stage.innerHTML = `<div class="xl-cells" style="--n:${fr.a.length}">${fr.a.map((v, i) => `<div class="xl-cell${hlS.has(i) ? " hl" : ""}${win && i >= win[0] && i <= win[1] ? " win" : ""}"><span class="xl-ci">${i}</span><span class="xl-cv">${esc(v)}</span><span class="xl-cp">${(ptrAt[i] || []).map(esc).join(" ")}</span></div>`).join("")}</div>` +
        (fr.aux && fr.aux.length ? `<table class="xl-aux"><tbody>${fr.aux.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>` : "");
      note.textContent = fr.note || "";
      posE.textContent = `${f + 1} / ${ds[d].frames.length}`;
    }
    const stop = () => { if (timer) { clearInterval(timer); timer = null; play.textContent = "▶"; play.setAttribute("aria-label", "Ойнату"); } };
    $$("[data-d]", box).forEach((b) => b.addEventListener("click", () => { stop(); d = +b.dataset.d; f = 0; render(); }));
    $$("[data-f]", box).forEach((b) => b.addEventListener("click", () => { stop(); f = Math.max(0, Math.min(ds[d].frames.length - 1, f + (b.dataset.f === "next" ? 1 : -1))); render(); }));
    play.addEventListener("click", () => {
      if (timer) return stop();
      if (f >= ds[d].frames.length - 1) f = 0;
      play.textContent = "⏸"; play.setAttribute("aria-label", "Тоқтату");
      timer = setInterval(() => { if (f >= ds[d].frames.length - 1) stop(); else { f++; render(); } }, 1100);
      render();
    });
    render();
  }

  // ================================================================ 5. Тұзақтар
  function traps() {
    const stage = $("[data-xl-stage]"), tally = $("[data-xl-tally]");
    const lang = S().lang;
    const tpls = XLG.list((t) => (t.kind === "trap" || t.kind === "theory") && t.langs.includes(lang));
    const skills = [...new Set(tpls.flatMap((t) => t.skills))];
    const box = $("[data-trap-skills]");
    let cur = Q.get("skill") || "";
    const sess = { n: 0, ok: 0 };
    const mk = (v, lbl) => { const lb = el("label", { class: "xl-chip" }); const r = el("input", { type: "radio", name: "xl-tsk", value: v }); r.checked = v === cur; r.addEventListener("change", () => { cur = v; next(); }); lb.append(r, document.createTextNode(lbl)); box.appendChild(lb); };
    mk("", "Барлығы");
    skills.forEach((s) => mk(s, skillKk(s)));
    function next() {
      const pool = tpls.filter((t) => !cur || t.skills.includes(cur));
      const t = pool[Math.floor(Math.random() * pool.length)];
      const it = XLG.make(t.id, 1 + Math.floor(Math.random() * 1e6), lang);
      stage.innerHTML = "";
      stage.appendChild(card(it, { mode: "train", onDone: (ok) => { sess.n++; if (ok) sess.ok++; tally.textContent = `Осы сеанста: ${sess.ok} / ${sess.n} дұрыс`; }, onNext: next }));
    }
    next();
  }

  // ================================================================ 6. Алгоритмдік есептер
  function problems() {
    const list = $("[data-pr-list]"), stage = $("[data-xl-stage]");
    const lang = S().lang;
    const solved = new Set(S().history.filter((h) => h.kind === "problem" && h.ok).map((h) => h.id.split(":")[0]));
    const only = Q.get("pattern");
    function renderList() {
      const rows = XLG.PATTERNS.filter((p) => !only || p.id === only).map((p) => {
        const ps = XLG.PROBLEMS.filter((d) => d.pattern === p.id);
        return `<li><p class="xl-pr-p"><a href="patterns.html#${p.id}">${esc(p.kk)}</a><small>меңгеру ${Math.round(XLC.mastery(p.id) * 100)}%</small></p><ul>${["easy", "medium", "hard"].map((tr) => ps.filter((d) => d.tier === tr).map((d) =>
          `<li><a href="#${d.id}" class="${solved.has(d.id) ? "is-solved" : ""}"><span class="xl-tier t-${tr}">${esc(XLG.TIER[tr])}</span>${esc(d.title)}${solved.has(d.id) ? '<span class="xl-done">шешілді</span>' : ""}</a></li>`).join("")).join("")}</ul></li>`;
      }).join("");
      list.innerHTML = `<ul class="xl-prl">${rows}</ul>${only ? `<p><a href="problems.html">Барлық паттерн</a></p>` : ""}`;
    }
    function open(id, seed) {
      const d = XLG.PROBLEMS.find((x) => x.id === id);
      if (!d) { list.hidden = false; stage.innerHTML = ""; renderList(); return; }
      list.hidden = true;
      const it = XLG.make(id, seed || 1 + Math.floor(Math.random() * 1e6), lang);
      stage.innerHTML = `<p class="xl-back"><a href="problems.html${only ? `?pattern=${only}` : ""}">Барлық есеп</a></p>`;
      const c = card(it, {
        mode: "train",
        onDone: (ok) => { if (ok) solved.add(id); },
        nextLabel: "Жаңа нұсқа",
        onNext: () => { open(id); window.scrollTo({ top: 0, behavior: "smooth" }); },
      });
      stage.appendChild(c);
      const nb = el("p", { class: "xl-pbar" });
      const nv = el("button", { type: "button", class: "btn secondary" }, "Жаңа нұсқа: басқа шарт пен тесттер");
      nv.addEventListener("click", () => open(id));
      nb.appendChild(nv);
      stage.appendChild(nb);
      document.title = `${it.prompt} - Exam Lab - AO17`;
    }
    let seedQ = +Q.get("seed") || 0;   // ?seed=N#p-id - белгілі нұсқа (мұғалім сілтемесі, тест)
    const route = () => { const id = location.hash.slice(1); if (id) { open(id, seedQ || undefined); seedQ = 0; } else { list.hidden = false; stage.innerHTML = ""; renderList(); } };
    window.addEventListener("hashchange", route);
    route();
  }

  // ================================================================ 7. Емтихан (экранда және қағазда)
  const RUN_KEY = "ao17:examlab:run";
  function exam() {
    const setup = $("[data-ex-setup]"), runEl = $("[data-ex-run]"), resEl = $("[data-ex-result]"), paperEl = $("[data-ex-paperview]");
    const hasDiag = () => S().exams.some((e) => e.mode === "diagnostic");
    let mode = Q.get("mode") || (Q.get("seed") ? "practice" : hasDiag() ? "practice" : "diagnostic");
    if (mode === "diagnostic" && hasDiag()) mode = "post";
    const modeR = $$('input[name="xl-mode"]', setup);
    const planBox = $("[data-ex-plan]");
    function plan() {
      const s = S(), E = XLC.EXAMS[s.exam];
      modeR.forEach((r) => {
        r.checked = r.value === mode;
        const lb = r.closest("label");
        r.disabled = (r.value === "diagnostic" && hasDiag()) || (r.value === "post" && !hasDiag());
        lb.classList.toggle("is-off", r.disabled);
      });
      const tot = E.sections.reduce((a, x) => a + x[1], 0);
      planBox.innerHTML = `<table class="xl-ex-t"><caption>${esc(E.kk)}, ${LN[s.lang]}: ${E.min} минут, ${tot} тапсырма, 100 ұпай</caption><thead><tr><th scope="col">Бөлім</th><th scope="col">Тапсырма</th><th scope="col">Ұпай</th></tr></thead><tbody>` +
        E.sections.map(([sid, n, pts]) => `<tr><th scope="row">${esc(XLC.SECTION[sid].kk)}${E.tiers[sid] ? ` <small>(${E.tiers[sid].map((t) => XLG.TIER[t].toLowerCase()).join(", ")})</small>` : ""}</th><td>${n}</td><td>${pts}</td></tr>`).join("") + "</tbody></table>" +
        (hasDiag() ? "" : '<p class="xl-gi">Диагностика әлі тапсырылмаған: алдымен соны тапсыр, қорытынды емтихан онымен салыстырылады.</p>') +
        (s.syllabus ? `<p class="xl-gi">Syllabus бойынша: ${s.syllabus.skills.map(skillKk).join(", ")}.</p>` : "");
    }
    modeR.forEach((r) => r.addEventListener("change", () => { mode = r.value; plan(); }));
    settings(setup, plan);
    plan();
    const seedQ = +Q.get("seed") || 0;
    $("[data-ex-go]").addEventListener("click", () => { const ex = XLC.assemble(S().exam, mode, mode === "practice" && seedQ ? seedQ : undefined); start({ type: ex.type, mode: ex.mode, lang: ex.lang, seedBase: ex.seedBase, started: Date.now(), answers: {} }, ex); });
    $("[data-ex-paper]").addEventListener("click", () => paper(XLC.assemble(S().exam, "paper", seedQ || undefined)));
    // үзілген емтиханды жалғастыру
    const saved = store.get(RUN_KEY);
    if (Q.get("paper")) { paper(XLC.assemble(S().exam, "paper", seedQ || undefined)); return; }
    if (saved && saved.seedBase && Date.now() - saved.started < (XLC.EXAMS[saved.type].min + 30) * 60000) {
      const b = el("div", { class: "xl-resume" }, `<p>Аяқталмаған емтихан бар: ${esc(XLC.EXAMS[saved.type].kk)}, ${LN[saved.lang]}, билет № ${saved.seedBase}.</p>`);
      const go = el("button", { type: "button", class: "btn gold" }, "Жалғастыру");
      const drop = el("button", { type: "button", class: "btn secondary" }, "Тастау");
      go.addEventListener("click", () => { XLC.set("lang", saved.lang); start(saved, XLC.assemble(saved.type, saved.mode, saved.seedBase)); });
      drop.addEventListener("click", () => { store.del(RUN_KEY); b.remove(); });
      b.append(go, document.createTextNode(" "), drop);
      setup.insertBefore(b, setup.firstChild.nextSibling);
    }

    function start(run, ex) {
      setup.hidden = true; resEl.hidden = true; runEl.hidden = false;
      store.set(RUN_KEY, run);
      const all = [];
      ex.sections.forEach((s) => s.items.forEach((it) => all.push({ s, it })));
      const endAt = run.started + ex.min * 60000;
      runEl.innerHTML = `<div class="xl-run-h"><p class="xl-run-t"><b>${esc(XLC.EXAMS[ex.type].kk)}</b> <span>${LN[ex.lang]}</span> <span>Билет № ${ex.seedBase}</span> <span>${{ diagnostic: "Диагностика", practice: "Жаттығу емтиханы", post: "Қорытынды емтихан" }[ex.mode]}</span></p>` +
        `<p class="xl-timer" data-timer role="timer" aria-live="off"></p><button type="button" class="btn gold" data-finish>Аяқтау</button></div>` +
        `<nav class="xl-qnav" aria-label="Сұрақтар">${ex.sections.map((s) => `<div><p>${esc(s.kk)}</p><ol>${s.items.map((it) => { const g = all.findIndex((x) => x.it === it); return `<li><button type="button" data-q="${g}">${g + 1}</button></li>`; }).join("")}</ol></div>`).join("")}</nav>` +
        `<div class="xl-qbox" data-qbox></div><p class="xl-qmove"><button type="button" class="btn secondary" data-prev>Алдыңғы</button> <button type="button" class="btn secondary" data-next>Келесі</button></p>`;
      const qbox = $("[data-qbox]", runEl), timerEl = $("[data-timer]", runEl);
      const cards = new Map();
      let qi = 0;
      const answered = (it) => { const a = run.answers[it.id]; return a !== undefined && a !== null && a !== "" && !(it.kind === "problem" && a === it.starter); };
      function mark() { $$("[data-q]", runEl).forEach((b) => { const g = +b.dataset.q; b.classList.toggle("done", answered(all[g].it)); b.classList.toggle("cur", g === qi); b.setAttribute("aria-current", g === qi ? "step" : "false"); b.setAttribute("aria-label", `${g + 1}-сұрақ${answered(all[g].it) ? ", жауап берілген" : ""}`); }); }
      function showQ(g) {
        qi = Math.max(0, Math.min(all.length - 1, g));
        const { s, it } = all[qi];
        if (!cards.has(it.id)) cards.set(it.id, card(it, { mode: "exam", n: `${qi + 1} / ${all.length}`, answer: run.answers[it.id], onChange: (v) => { run.answers[it.id] = v; store.set(RUN_KEY, run); mark(); } }));
        qbox.innerHTML = `<p class="xl-qsec">${esc(s.kk)}: ${s.pts} ұпай, ${s.items.length} тапсырма</p>`;
        qbox.appendChild(cards.get(it.id));
        if (runEl.getBoundingClientRect().top < 0) qbox.scrollIntoView({ block: "start" });
        $("[data-prev]", runEl).disabled = qi === 0;
        $("[data-next]", runEl).disabled = qi === all.length - 1;
        mark();
      }
      $$("[data-q]", runEl).forEach((b) => b.addEventListener("click", () => showQ(+b.dataset.q)));
      $("[data-prev]", runEl).addEventListener("click", () => showQ(qi - 1));
      $("[data-next]", runEl).addEventListener("click", () => showQ(qi + 1));
      let finished = false;
      const iv = setInterval(() => {
        const left = Math.max(0, endAt - Date.now());
        const m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
        timerEl.textContent = `${m}:${String(sec).padStart(2, "0")}`;
        timerEl.classList.toggle("low", left < 5 * 60000);
        if (left <= 0 && !finished) { finished = true; clearInterval(iv); finish(true); }
      }, 500);
      $("[data-finish]", runEl).addEventListener("click", () => {
        const empty = all.filter((x) => !answered(x.it)).length;
        if (!confirm(empty ? `${empty} сұраққа жауап берілмеген. Емтиханды аяқтау керек пе?` : "Емтиханды аяқтау керек пе?")) return;
        finished = true; clearInterval(iv); finish(false);
      });
      async function finish(timeUp) {
        runEl.innerHTML = `<div class="xl-grading"><p class="xl-big">${timeUp ? "Уақыт бітті" : "Тексерілуде"}</p><p data-gs role="status">Алгоритмдік есептер барлық тестпен тексерілуде...</p></div>`;
        const gs = $("[data-gs]", runEl);
        const answers = {}, misc = {};
        for (const { it } of all) {
          const a = run.answers[it.id];
          if (it.kind !== "problem") { answers[it.id] = a; if (isMcq(it.kind) && a !== undefined && a !== null && +a !== it.answer) misc[it.id] = `${it.title}: «${it.options[+a]}»`.slice(0, 140); continue; }
          const code = typeof a === "string" ? a : a && a.code;
          if (!code || code === it.starter) { answers[it.id] = { passed: 0, total: it.tests.length, code: "" }; continue; }
          const res = await judgeAsync(it, code, (k, n) => { gs.textContent = `«${it.prompt}»: тест ${k} / ${n}`; });
          answers[it.id] = { passed: res.passed, total: res.total, code, verdict: res.verdict };
          if (res.verdict !== "AC") { const dg = res.verdict === "WA" || res.verdict === "TLE" ? await diagnose(it, res) : null; if (dg) misc[it.id] = whyShort(dg.w); }
        }
        const r = XLC.finish(ex, answers, misc);
        store.del(RUN_KEY);
        runEl.hidden = true;
        result(ex, answers, r, run);
      }
      showQ(0);
      window.addEventListener("beforeunload", (e) => { if (!finished && !runEl.hidden) { e.preventDefault(); e.returnValue = ""; } });
    }
    function result(ex, answers, r, run) {
      resEl.hidden = false;
      const used = Math.round((Date.now() - run.started) / 60000);
      const G = GROUP_KK();
      const byG = S().exams[S().exams.length - 1].byGroup;
      resEl.innerHTML = `<header class="xl-ph"><h1>Нәтиже: ${r.pct}%</h1><p class="xl-gi">${esc(XLC.EXAMS[ex.type].kk)}, ${LN[ex.lang]}, билет № ${ex.seedBase}. ${r.score} / ${r.max} ұпай, ${used} минут.</p></header>` +
        `<div class="xl-two"><section class="xl-sec"><h2>Бөлімдер</h2>${bars(r.bySection.map((s) => ({ label: esc(s.kk), pct: Math.round((s.got / s.max) * 100), sub: `${s.got} / ${s.max} ұпай` })))}</section>` +
        `<section class="xl-sec"><h2>Дағды топтары</h2>${bars(Object.keys(byG).map((g) => ({ label: esc(G[g].kk), pct: byG[g] })))}</section></div>` +
        (ex.mode === "post" || ex.mode === "diagnostic" ? `<section class="xl-sec"><h2>Диагностика және қорытынды емтихан</h2>${progressHtml()}</section>` : "") +
        `<section class="xl-sec"><h2>Әлсіз тақырыптар және жоспар</h2>${planHtml()}</section>` +
        `<p class="xl-cta"><a class="btn gold" href="train.html">Жаттығуға</a> <a class="btn secondary" href="dna.html">Skill DNA</a> <a class="btn secondary" href="exam.html">Жаңа емтихан</a></p>` +
        `<h2 class="xl-h2">Жауаптарды талдау</h2><div data-review></div>`;
      const rv = $("[data-review]", resEl);
      let g = 0;
      ex.sections.forEach((s) => { rv.appendChild(el("h3", { class: "xl-qsec" }, `${esc(s.kk)}`)); s.items.forEach((it) => { g++; rv.appendChild(card(it, { mode: "review", n: g, answer: answers[it.id] })); }); });
      window.scrollTo({ top: 0 });
    }
    // ---- қағаз нұсқа: билет, жауап орны және жеке беттегі жауап кілті
    function paper(ex) {
      setup.hidden = true; paperEl.hidden = false;
      const E = XLC.EXAMS[ex.type];
      let g = 0;
      const key = [];
      const secs = ex.sections.map((s) => `<section class="pp-sec"><h2>${esc(s.kk)} <small>${s.pts} ұпай</small></h2>${s.items.map((it) => {
        g++;
        let q = `<div class="pp-q"><p class="pp-n">${g}.</p><div>`;
        if (it.kind === "problem") {
          q += `<p><b>${esc(it.prompt)}</b> <small>(${esc(XLG.TIER[it.tier])})</small></p><p>${esc(it.statement)}</p><p><i>Кіріс:</i> ${esc(it.inputFormat)} <i>Шығыс:</i> ${esc(it.outputFormat)} <i>Шектеулер:</i> ${esc(it.constraints)}</p>` +
            it.examples.map((e, i) => `<div class="pp-ex"><p>${i + 1}-мысал</p>${pre(e.input.replace(/\n$/, ""))}${pre(e.output.replace(/\n$/, ""))}</div>`).join("") + '<div class="pp-lines tall"></div>';
          key.push(`<li><b>${g}.</b> ${esc(it.prompt)}: эталон шешім${pre(it.ref, "xl-pre pp-small")}</li>`);
        } else {
          q += `<p>${it.kind === "bug" ? it.prompt : esc(it.prompt)}</p>`;
          if (it.kind === "pattern") q += `<p>${esc(it.statement)}</p>`;
          if (it.code) q += `<pre class="xl-pre pp-code" tabindex="0">${it.code.replace(/\n+$/, "").split("\n").map((l, i) => `<span>${String(i + 1).padStart(2, " ")}</span>  ${esc(l)}`).join("\n")}</pre>`;
          if (isMcq(it.kind)) q += `<ol class="pp-opts">${it.options.map((o) => `<li>${esc(o)}</li>`).join("")}</ol>`;
          else if (it.kind === "bug") q += '<p class="pp-ans">Қате жол: ______</p>';
          else q += '<div class="pp-lines"></div>';
          key.push(`<li><b>${g}.</b> ${isMcq(it.kind) ? `${"ABCD"[it.answer]}) ${esc(it.options[it.answer])}` : it.kind === "bug" ? `${it.answer}-жол` : `<code>${esc(it.answer.replace(/\n$/, "").replace(/\n/g, " ⏎ "))}</code>`}</li>`);
        }
        return q + "</div></div>";
      }).join("")}</section>`).join("");
      paperEl.innerHTML = `<div class="pp-bar"><button type="button" class="btn gold" data-print>Басып шығару</button> <label class="xl-chk"><input type="checkbox" data-withkey checked> Жауап кілтін қоса басу</label> <a class="btn secondary" href="exam.html?seed=${ex.seedBase}&type=${ex.type}">Осы билетті экранда тапсыру</a> <a class="btn secondary" href="exam.html">Артқа</a></div>` +
        `<div class="pp"><header class="pp-h"><p class="pp-brand">AO17 University Exam Lab</p><h1>${esc(E.kk)}: ${LN[ex.lang]}</h1><dl><div><dt>Билет</dt><dd>№ ${ex.seedBase}</dd></div><div><dt>Уақыты</dt><dd>${E.min} минут</dd></div><div><dt>Ұпай</dt><dd>100</dd></div></dl>` +
        `<p class="pp-who">Аты-жөні: ______________________ Тобы: ________ Күні: ____________</p><p class="pp-rule">Компиляторсыз, кеңессіз. «Код не басады?» сұрақтарына экранға шығатын мәтінді жолдарымен жаз. Алгоритмдік есептің шешімін ${LN[ex.lang]}-та жаз.</p></header>${secs}` +
        `<section class="pp-key" data-key><h2>Жауап кілті: билет № ${ex.seedBase}</h2><ol>${key.join("")}</ol><p class="xl-gi">Алгоритмдік есептің ұпайы өткен тесттердің үлесімен беріледі: шешімді экрандағы «Есептер» бетінде тексеруге болады.</p></section></div>`;
      $("[data-print]", paperEl).addEventListener("click", () => window.print());
      const wk = $("[data-withkey]", paperEl);
      const upd = () => $("[data-key]", paperEl).classList.toggle("pp-nokey", !wk.checked);
      wk.addEventListener("change", upd); upd();
    }
  }

  // ================================================================ 8. Skill DNA және дағдылар картасы (xl-brain.js)
  const STATE_KK = { proven: "Дәлелденген", learning: "Үйреніп жатыр", untested: "Тексерілмеген", na: "Бұл тілде тапсырма жоқ" };
  const MODE_KK = { diagnostic: "диагностика", practice: "жаттығу емтиханы", post: "қорытынды емтихан" };
  const dDate = (t) => (t ? new Date(t).toLocaleDateString("kk-KZ") : "-");
  // Дәлел: кез келген емтихан, өтілген Boss Fight, емтихансыз шешілген есеп (толық шешім ашылмаған: 3-4 кеңес дәлел емес)
  function evidence() {
    const st = S(), out = [], seen = new Set();
    for (const e of st.exams) out.push({ kind: "exam", t: e.date, e });
    for (const [n, b] of Object.entries(st.boss)) if (b.passed) out.push({ kind: "boss", t: b.at || 0, n: +n, b });
    for (const h of st.history) {
      if (h.kind !== "problem" || !h.ok || h.ex || h.h >= 3) continue;
      const [tid, seed, lg] = h.id.split(":");
      if (seen.has(tid + ":" + seed + ":" + lg)) continue;
      seen.add(tid + ":" + seed + ":" + lg);
      out.push({ kind: "problem", t: h.t, tid, seed: +seed, lang: lg, h: h.h });
    }
    return out.sort((a, b) => b.t - a.t);
  }
  function dna() {
    if (!XLB) return;
    const XLS = window.XLS || { cpp: [], java: [] };
    const strand = $("[data-dna-strand]"), sumEl = $("[data-dna-sum]"), nextEl = $("[data-dna-next]"), rootsEl = $("[data-dna-roots]");
    const mapEl = $("[data-dna-map]"), det = $("[data-dna-detail]"), evEl = $("[data-dna-ev]"), tbl = $("[data-dna-table]");
    const ids = XLG.GROUPS.flatMap(([g]) => Object.keys(XLG.SKILLS).filter((s) => XLG.SKILLS[s][1] === g));
    const G = GROUP_KK();
    const lang = () => S().lang;
    const pct = (s) => Math.round(XLC.mastery(s) * 100);
    const info = (s) => S().skills[s] || { p: XLC.mastery(s), n: 0, c: 0, t: 0 };
    const has = (st) => st === "proven" || st === "learning";
    let sel = (location.hash.match(/^#sk-(\w+)$/) || [])[1] || null;
    if (sel && !XLG.SKILLS[sel]) sel = null;
    const chip = (k) => { const st = XLB.state(k, lang()); return `<button type="button" class="xl-skc is-${st}" data-pick="${k}">${esc(skillKk(k))} <small>${has(st) ? pct(k) + "%" : "-"}</small></button>`; };

    function render() {
      const L = lang();
      const states = Object.fromEntries(ids.map((s) => [s, XLB.state(s, L)]));
      // ---- тізбек: бір баған - бір дағды
      strand.innerHTML = XLG.GROUPS.map(([g, en]) => {
        const sks = ids.filter((s) => XLG.SKILLS[s][1] === g);
        return `<li style="--n:${sks.length}"><ol>${sks.map((s) => `<li><a class="xl-gene is-${states[s]}" href="#sk-${s}" data-sk="${s}" style="--p:${has(states[s]) ? pct(s) : 0}%" ` +
          `aria-label="${esc(skillKk(s))}: ${STATE_KK[states[s]].toLowerCase()}${has(states[s]) ? ", " + pct(s) + "%" : ""}"><i></i></a></li>`).join("")}</ol>` +
          `<p><span lang="en">${esc(en)}</span><small>${esc(G[g].kk)}</small></p></li>`;
      }).join("");
      const n = (k) => ids.filter((s) => states[s] === k).length;
      const ev = evidence();
      sumEl.innerHTML = `<div><dt>Дәлелденген</dt><dd>${n("proven")}<small> / ${ids.length - n("na")}</small></dd></div><div><dt>Үйреніп жатыр</dt><dd>${n("learning")}</dd></div>` +
        `<div><dt>Тексерілмеген</dt><dd>${n("untested")}</dd></div><div><dt>Дәлел</dt><dd>${ev.length}</dd></div>`;
      // ---- келесі қадам және түп себеп
      const fr = XLB.frontier(L, 3);
      nextEl.innerHTML = (fr.length ? `<ol class="xl-dna-l">${fr.map((s) => { const les = XLB.lessons(s, L)[0];
        return `<li><p>${chip(s)} <small>${XLB.levelOf(s)}-деңгей${has(states[s]) ? "" : ", әлі тексерілмеген"}</small></p><p class="xl-plan-a"><a href="train.html?skill=${s}">Жаттығу</a>${les ? ` <a href="${lect(les)}">Дәріс: ${esc(les.title)}</a>` : ""}${XLG.PBY && XLG.PBY[s] ? ` <a href="patterns.html#${s}">Паттерн</a>` : ""}</p></li>`; }).join("")}</ol>`
        : `<p class="xl-empty">Ашық қадам жоқ: дағдылар дәлелденген не алғышарттары әлі бекімеген.</p>`) +
        (S().exams.length ? "" : `<p class="xl-gi">Диагностикалық емтихан көп дағдыны бір отырыста тексереді: <a href="exam.html?mode=diagnostic">диагностиканы бастау</a>.</p>`);
      const w = XLC.weak(8).filter((x) => states[x.id] !== "na");
      const rows = w.map((x) => ({ x, r: XLB.roots(x.id, L) })).filter((o) => o.r.length);
      rootsEl.innerHTML = !w.length ? `<p class="xl-empty">Әлсіз дағды жоқ: кемінде 2 жауабы бар әрі меңгеруі 60%-дан төмен дағды табылмады.</p>`
        : !rows.length ? `<p class="xl-empty">Әлсіз дағдылардың алғышарттары бекіген, себеп дағдының өзінде: ${w.map((x) => esc(x.kk)).join(", ")}.</p>`
        : `<ul class="xl-dna-l">${rows.map(({ x, r }) => `<li><p><b>${esc(x.kk)}</b> <small>${x.p}%, ${x.n} жауап</small></p><p class="xl-root">Алдымен: ${r.map(chip).join(" ")}</p></li>`).join("")}</ul>`;
      // ---- карта: деңгей бағандары, түйіндер - батырмалар, сызықтар - SVG
      mapEl.innerHTML = `<svg class="xl-edges" aria-hidden="true" focusable="false"></svg>` + XLG.LEVELS.map((Lv) => `<section class="xl-mcol"><h3>${Lv.n}-деңгей <small lang="en">${esc(Lv.en)}</small></h3><ul>` +
        Lv.skills.map((s) => `<li><button type="button" class="xl-node is-${states[s]}" id="sk-${s}" data-node="${s}" aria-pressed="false"><span>${esc(skillKk(s))}</span>` +
          `<small>${states[s] === "na" ? "бұл тілде жоқ" : states[s] === "untested" ? "тексерілмеген" : pct(s) + "%"}</small></button></li>`).join("") + "</ul></section>").join("");
      // ---- дәлелдер
      evEl.innerHTML = !ev.length ? `<p class="xl-empty">Әлі дәлел жоқ. Дәлел - тапсырылған емтихан, өтілген Boss Fight не толық шешімді ашпай шығарылған есеп.</p><p class="xl-cta"><a class="btn gold" href="exam.html?mode=diagnostic">Диагностиканы бастау</a></p>`
        : `<div class="xl-tw" tabindex="0" role="region" aria-label="Дәлелдер кестесі"><table class="xl-ev"><thead><tr><th scope="col">Күні</th><th scope="col">Дәлел</th><th scope="col">Нәтиже</th><th scope="col">Қайта ашу</th></tr></thead><tbody>` +
          ev.slice(0, 60).map((x) => {
            if (x.kind === "exam") {
              const e = x.e;
              return `<tr><td>${dDate(x.t)}</td><td>${esc(XLC.EXAMS[e.type].kk)}, ${LN[e.lang]}: ${MODE_KK[e.mode] || esc(e.mode)}${e.syl ? " <small>(syllabus бойынша)</small>" : ""}</td><td>${e.pct}% <small>${e.score} / ${e.max} ұпай</small></td>` +
                `<td><a href="exam.html?paper=1&amp;seed=${e.seedBase}&amp;type=${e.type}&amp;lang=${e.lang}">Билет № ${e.seedBase}</a></td></tr>`;
            }
            if (x.kind === "boss") return `<tr><td>${dDate(x.t)}</td><td>Boss Fight: ${x.n}-деңгей</td><td>${Math.round(x.b.best * 100)}% <small>${x.b.tries} әрекет</small></td><td><small>кездейсоқ жиналады</small></td></tr>`;
            const d = XLG.PROBLEMS.find((p) => p.id === x.tid);
            return `<tr><td>${dDate(x.t)}</td><td>Есеп: ${esc(d ? d.title : x.tid)} <small>${d ? esc(XLG.TIER[d.tier]) + ", " : ""}${LN[x.lang] || esc(x.lang)}</small></td><td>барлық тест <small>${x.h ? x.h + " кеңес" : "кеңессіз"}</small></td>` +
              `<td><a href="problems.html?seed=${x.seed}&amp;lang=${x.lang}#${x.tid}">Нұсқа № ${x.seed}</a></td></tr>`;
          }).join("") + "</tbody></table></div>";
      // ---- барлық дағды
      tbl.innerHTML = `<table class="xl-ev xl-skt"><thead><tr><th scope="col">Дағды</th><th scope="col">Топ</th><th scope="col">Деңгей</th><th scope="col">Меңгеру</th><th scope="col">Дұрыс / жауап</th><th scope="col">Соңғы жауап</th><th scope="col">Күйі</th></tr></thead><tbody>` +
        ids.map((s) => { const i = info(s), st = states[s];
          return `<tr class="is-${st}"><th scope="row"><a href="#sk-${s}" data-sk="${s}">${esc(skillKk(s))}</a></th><td>${esc(G[XLG.SKILLS[s][1]].kk)}</td><td>${XLB.levelOf(s)}</td><td>${has(st) ? pct(s) + "%" : "-"}</td><td>${i.n ? `${i.c} / ${i.n}` : "-"}</td><td>${i.n ? dDate(i.t) : "-"}</td><td>${STATE_KK[st]}</td></tr>`; }).join("") + "</tbody></table>";
      pick(sel || fr[0] || "types");
    }
    function edges() {
      const svg = $(".xl-edges", mapEl);
      if (!svg) return;
      if (getComputedStyle(svg).display === "none") { svg.innerHTML = ""; return; }
      const box = mapEl.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${Math.round(box.width)} ${Math.round(box.height)}`);
      const pos = (s) => { const r = $(`[data-node="${s}"]`, mapEl).getBoundingClientRect(); return { l: r.left - box.left, r: r.right - box.left, y: r.top - box.top + r.height / 2 }; };
      const f = (v) => Math.round(v * 10) / 10;
      const all = [];
      for (const s of ids) for (const p of XLB.pre(s)) {
        const a = pos(p), b = pos(s), on = !!sel && (s === sel || p === sel);
        const d = XLB.levelOf(p) === XLB.levelOf(s)
          ? `M${f(a.l)} ${f(a.y)}C${f(a.l - 18)} ${f(a.y)} ${f(b.l - 18)} ${f(b.y)} ${f(b.l)} ${f(b.y)}`   // бір деңгейдің ішінде: сол жақтағы доға
          : (() => { const dx = Math.max(10, (b.l - a.r) / 2); return `M${f(a.r)} ${f(a.y)}C${f(a.r + dx)} ${f(a.y)} ${f(b.l - dx)} ${f(b.y)} ${f(b.l)} ${f(b.y)}`; })();
        all.push([on, `<path class="xl-edge${on ? " is-on" : ""}" d="${d}" data-e="${p}-${s}"/>`]);
      }
      svg.innerHTML = all.filter((x) => !x[0]).concat(all.filter((x) => x[0])).map((x) => x[1]).join("");   // таңдалғанның сызықтары үстінде
    }
    function detail(s) {
      const L = lang(), st = XLB.state(s, L), i = info(s);
      const pre = XLB.pre(s), post = XLB.after(s), les = XLB.lessons(s, L), rt = XLB.roots(s, L);
      const smp = (XLS[L] || []).filter((x) => x[2] === s);
      det.innerHTML = `<h3>${esc(skillKk(s))} <small>${XLB.levelOf(s)}-деңгей, ${esc(G[XLG.SKILLS[s][1]].kk)}</small></h3>` +
        `<p class="xl-nd-st is-${st}">${STATE_KK[st]}${st === "na" ? `: бұл дағдының тапсырмалары тек ${L === "cpp" ? "Java" : "C++"} тілінде` : i.n ? `: меңгеру ${pct(s)}%, ${i.n} жауап (${i.c} дұрыс), соңғысы ${dDate(i.t)}` : ": әлі жауап жоқ"}.</p>` +
        (rt.length ? `<p class="xl-root">Алдымен: ${rt.map(chip).join(" ")}. Бұл дағды соларға сүйенеді.</p>` : "") +
        `<dl class="xl-nd-dl"><div><dt>Алғышарттары</dt><dd>${pre.length ? pre.map(chip).join(" ") : "жоқ: бастапқы дағды"}</dd></div>` +
        `<div><dt>Осыған сүйенеді</dt><dd>${post.length ? post.map(chip).join(" ") : "жоқ"}</dd></div>` +
        `<div><dt>${LN[L]} дәрісі</dt><dd>${les.length ? les.map((l) => `<a href="${lect(l)}">${l.week}-апта: ${esc(l.title)}</a>`).join("<br>") : XLG.PBY && XLG.PBY[s] ? "Дәрісте жеке бөлім жоқ: паттерн бетінде 5 көрнекі жағдай бар." : "Дәрісте жеке бөлім жоқ."}</dd></div>` +
        (smp.length ? `<div><dt>Visual Debugger</dt><dd>${smp.map((x) => `<a href="debugger.html?lang=${L}&amp;sample=${x[0]}">${esc(x[1])}</a>`).join("<br>")}</dd></div>` : "") + "</dl>" +
        (st === "na" ? "" : `<p class="xl-plan-a"><a href="train.html?skill=${s}">Жаттығу</a>${XLG.PBY && XLG.PBY[s] ? ` <a href="patterns.html#${s}">Паттерн: ${esc(XLG.PBY[s].kk)}</a> <a href="problems.html?pattern=${s}">Есептер</a>` : ""}${s === "complex" ? ' <a href="problems.html">Қиын есептер</a>' : ""}</p>`);
    }
    function pick(s, go) {
      if (!XLG.SKILLS[s]) return;
      sel = s;
      $$("[data-node]", mapEl).forEach((b) => {
        const k = b.dataset.node;
        b.setAttribute("aria-pressed", String(k === s));
        b.classList.toggle("is-pre", XLB.pre(s).includes(k));
        b.classList.toggle("is-post", XLB.after(s).includes(k));
      });
      detail(s); edges();
      if (go) { try { history.replaceState(null, "", "#sk-" + s); } catch (e) { /* файлдан ашылғанда */ } $(`#sk-${s}`).scrollIntoView({ block: "center" }); }
    }
    root.addEventListener("click", (e) => {
      const t = e.target.closest("[data-pick], [data-sk], [data-node]");
      if (!t || !root.contains(t)) return;
      if (t.dataset.node) { pick(t.dataset.node); return; }
      e.preventDefault();
      pick(t.dataset.pick || t.dataset.sk, true);
    });
    settings(root, render);
    render();
    if (sel && location.hash) $(`#sk-${sel}`).scrollIntoView({ block: "center" });
    if (window.ResizeObserver) new ResizeObserver(() => edges()).observe(mapEl);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(edges);
    $("[data-dna-print]").addEventListener("click", () => window.print());
    $("[data-dna-json]").addEventListener("click", () => {
      const L = lang(), iso = (t) => (t ? new Date(t).toISOString() : null);
      const data = {
        format: "ao17-skill-dna", version: 1, generated: iso(Date.now()), lang: L,
        note: "Деректер тек құрылғыда сақталған, сервер тексермеген. Билет пен есептің нөмірі бойынша сол сұрақтарды AO17 Exam Lab-та қайта ашуға болады.",
        skills: ids.map((s) => { const i = info(s); return { id: s, name: skillKk(s), group: XLG.SKILLS[s][1], level: XLB.levelOf(s), state: XLB.state(s, L), mastery: Math.round(XLC.mastery(s) * 100) / 100, answers: i.n, correct: i.c, last: iso(i.t), prerequisites: XLB.pre(s) }; }),
        evidence: evidence().map((x) => x.kind === "exam" ? { kind: "exam", date: iso(x.t), exam: x.e.type, mode: x.e.mode, lang: x.e.lang, ticket: x.e.seedBase, pct: x.e.pct, syllabus: x.e.syl || null }
          : x.kind === "boss" ? { kind: "boss", date: iso(x.t), level: x.n, best: x.b.best, tries: x.b.tries }
          : { kind: "problem", date: iso(x.t), problem: x.tid, variant: x.seed, lang: x.lang, hints: x.h }),
      };
      const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" })), download: "ao17-skill-dna.json" });
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    });
  }

  const VIEWS = { hub, train, debugger: debuggerView, patterns, traps, problems, exam, dna };
  const run = () => { try { (VIEWS[VIEW === "index" ? "hub" : VIEW] || (() => {}))(); } catch (e) { root.insertAdjacentHTML("beforeend", `<p class="xl-v bad">Exam Lab жүктелмеді: ${esc(e.message)}</p>`); throw e; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
