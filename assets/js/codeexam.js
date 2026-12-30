/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Code Exam Academy (academy/codeexam/): Machine Method қозғалтқышы. Сабақтың дерегі бетке build кезінде жазылады
   (tools/academy/codeexam.py, #ce-data): екі тілдегі код, машинаның әр қадамы, шығыс, қабылданатын жауаптар, Parsons-тың
   дұрыс реттері. Браузерде код орындалмайды: оқушының жауабы машинаның алдын ала есептелген (және g++ / javac-пен
   тексерілген) нәтижесімен салыстырылады. Бес бекет: машина, трасса, сөнетін мысал, емтихан, қайталау (Лейтнер қораптары).
   Прогресс тек осы құрылғыда: localStorage «ao17:codeexam». Интерфейс мәтіні ағылшынша (академия тілі). */
(function () {
  "use strict";
  const KEY = "ao17:codeexam";
  const root = document.querySelector("article.ce");
  const dataEl = document.getElementById("ce-data");
  if (!root || !dataEl) return;
  const D = JSON.parse(dataEl.textContent);
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (tag, attrs, html) => { const e = document.createElement(tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (html !== undefined) e.innerHTML = html; return e; };
  const LN = { cpp: "C++", java: "Java" };
  const INTERVAL = [0, 1, 3, 7, 14, 30];

  // ------------------------------------------------------------------ сақтау
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } }
  let S = load();
  S.lessons = S.lessons || {}; S.cards = S.cards || {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* жеке режим: прогресс тек осы бетте */ } }
  const LID = D.id;
  const P = () => (S.lessons[LID] = S.lessons[LID] || {});
  let lang = S.lang === "java" ? "java" : "cpp";
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  // ------------------------------------------------------------------ салыстыру
  function normCode(s) {   // Python-дағы codeexam_machine.norm_code-пен бірдей: литералдан тыс бос орын алынады, екі сөздің арасында біреуі қалады
    let out = "", q = null, bs = false, gap = false;
    const word = (c) => /[A-Za-z0-9_]/.test(c);
    for (const c of String(s).trim()) {
      if (q) { out += c; if (bs) bs = false; else if (c === "\\") bs = true; else if (c === q) q = null; }
      else if (/\s/.test(c)) gap = true;
      else {
        if (gap && out && word(out[out.length - 1]) && word(c)) out += " ";
        gap = false;
        if (c === '"' || c === "'") q = c;
        out += c;
      }
    }
    return out.replace(/;+$/, "").trimEnd();
  }
  const normOut = (s) => String(s).replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").replace(/\n+$/, "");
  function valEq(user, ans, kind) {
    const u = String(user).trim();
    if (kind === "print") return u === String(ans).trim();
    if (/^\{.*\}$/.test(ans)) {   // массив: {3, 1, 4}; жақшасыз, [ ] жақшамен не бос орынсыз жазуға да болады
      const items = (x) => x.replace(/^[{[]\s*|\s*[}\]]$/g, "").split(",").map((y) => y.trim()).filter((y, i, a) => y !== "" || a.length > 1);
      const a = items(ans), b = items(u);
      return a.length === b.length && a.every((x, i) => valEq(b[i], x, "item"));
    }
    if (ans === "true" || ans === "false") return u.toLowerCase() === ans || (u === "1" && ans === "true") || (u === "0" && ans === "false");
    if (/^'.*'$/.test(ans)) return u === ans || u === ans.slice(1, -1);
    if (/^".*"$/.test(ans)) return u === ans || u === ans.slice(1, -1);
    if (u === "" || isNaN(Number(u))) return false;
    return Number(u) === Number(ans);
  }

  // ------------------------------------------------------------------ жад: қорап және массив (қатар тұрған нөмірлі қораптар)
  function typeName(t) {
    const arr = t.endsWith("[]"), base = arr ? t.slice(0, -2) : t;
    const b = lang === "java" ? ({ bool: "boolean", string: "String" }[base] || base) : base;
    return arr ? (lang === "java" ? b + "[]" : `vector<${b}>`) : b;
  }
  function box(n, t, v, ch) {
    if (Array.isArray(v)) {
      const cells = v.map((x, i) => `<span class="ce-cell${ch === `${n}[${i}]` ? " is-ch" : ""}"><span class="ce-ci">${i}</span><span class="ce-cv">${esc(x)}</span></span>`).join("");
      return `<div class="ce-box ce-arr${ch === n ? " is-ch" : ""}" role="group" aria-label="${esc(`${n}: ${v.length} boxes, ${v.join(", ")}`)}"><span class="ce-bt">${esc(typeName(t))}</span><span class="ce-bn">${esc(n)}<small> · length ${v.length}</small></span><span class="ce-cells">${cells}</span></div>`;
    }
    return `<div class="ce-box${ch === n ? " is-ch" : ""}"><span class="ce-bt">${esc(typeName(t))}</span><span class="ce-bn">${esc(n)}</span><span class="ce-bv">${v === null ? "?" : esc(v)}</span></div>`;
  }

  // ------------------------------------------------------------------ код көрсету
  function codeList(lines, opts) {
    opts = opts || {};
    const ol = el("ol", { class: "ce-code" + (opts.cls ? " " + opts.cls : ""), "aria-label": opts.label || LN[lang] + " code" });
    ol.tabIndex = 0;   // ұзын жол көлденең айналады: пернетақтамен де жылжытуға болсын (бос жолдың өрісі өшірілгенде де)
    lines.forEach((t, i) => {
      const li = el("li", { "data-ln": i });
      li.appendChild(el("span", { class: "ce-lno", "aria-hidden": "true" }, String(i + 1)));
      if (opts.holes && opts.holes.includes(i)) {
        const ind = (t.match(/^\s*/) || [""])[0].length;
        const inp = el("input", { type: "text", class: "ce-hole", "data-hole": i, "aria-label": "Line " + (i + 1), spellcheck: "false", autocomplete: "off", autocapitalize: "off", style: "--ind:" + ind });
        li.appendChild(inp);
      } else li.appendChild(el("code", {}, esc(t) || " "));
      if (opts.notes && opts.notes[i]) li.classList.add("has-note");
      ol.appendChild(li);
    });
    return ol;
  }
  const outBox = (text, label) => `<div class="ce-out" role="group" aria-label="${esc(label || "Output")}"><pre>${esc(text) || '<span class="ce-empty">(nothing printed)</span>'}</pre></div>`;

  // ------------------------------------------------------------------ бекет күйі
  function stDone(id) {
    const p = S.lessons[id] || {};
    const d = (D.lessons || []).find((x) => x.id === id) || D;
    const exam = d.kind === "exam";
    const ex = p.exam && p.exam.best / p.exam.max >= D.pass_;
    const parts = exam ? [!!p.rule, !!ex, !!p.recall] : [!!p.rule, p.trace === 1, !!(p.fade && p.fade.r2 && p.fade.r3), !!ex, !!p.recall];
    return { done: parts.filter(Boolean).length, total: parts.length, parts };
  }
  function paintNav() {
    const st = stDone(LID);
    const ids = D.kind === "exam" ? ["rule", "exam", "recall"] : ["rule", "trace", "fade", "exam", "recall"];
    ids.forEach((id, i) => { const s = $(`[data-ce-ss="${id}"]`, root); if (s) { s.textContent = st.parts[i] ? "✓" : ""; s.setAttribute("aria-label", st.parts[i] ? "done" : "not done yet"); } });
  }
  function mark(fn) {
    fn(P());
    const st = stDone(LID);
    if (st.done === st.total && !P().done_at) P().done_at = Date.now();   // барлық бекет біткен уақыт (мұғалім журналы, assets/js/ao-acad.js)
    save(); paintNav();
  }

  // ------------------------------------------------------------------ тіл
  const views = [];
  function setLang(l) {
    lang = l; S.lang = l; save();
    $$("[data-ce-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ceLang === l)));
    views.forEach((v) => v());
  }
  $$("[data-ce-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.ceLang)));
  $$("[data-ce-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ceLang === lang)));

  // ------------------------------------------------------------------ 1. машина
  function machine(host) {
    const M = D.machine;
    let i = -1;
    host.innerHTML = "";
    const wrap = el("div", { class: "ce-mc" });
    const left = el("div", { class: "ce-mc-l" }), right = el("div", { class: "ce-mc-r" });
    const ctrl = el("div", { class: "ce-ctrl", role: "group", "aria-label": "Machine controls" },
      '<button type="button" class="btn secondary" data-m="reset">Reset</button><button type="button" class="btn secondary" data-m="back">Back</button>' +
      '<button type="button" class="btn gold" data-m="step">Step</button><button type="button" class="btn secondary" data-m="end">Run to end</button><span class="ce-pos" aria-live="polite"></span>');
    right.innerHTML = '<h4 class="ce-ph">Memory</h4><div class="ce-mem"></div><h4 class="ce-ph">Output</h4><div class="ce-tape"></div><p class="ce-note" aria-live="polite"></p>';
    wrap.append(left, right);
    host.append(wrap, ctrl);
    function draw() {
      const steps = M.steps[lang];
      left.innerHTML = "";
      left.appendChild(codeList(M.code[lang], { label: LN[lang] + " program" }));
      const s = i >= 0 ? steps[i] : null;
      if (s) { const li = $(`li[data-ln="${s.ln}"]`, left); if (li) li.classList.add("is-cur"); }
      const vars = s ? s.vars : [];
      $(".ce-mem", right).innerHTML = vars.length ? vars.map(([n, t, v]) => box(n, t, v, s && s.ch)).join("") : '<p class="ce-empty">No boxes yet.</p>';
      $(".ce-tape", right).innerHTML = `<pre>${esc(s ? s.out : "")}<span class="ce-caret" aria-hidden="true"></span></pre>`;
      $(".ce-note", right).textContent = s ? `Line ${s.ln + 1}: ${s.note}` : "Press Step to run the first line.";
      $(".ce-pos", ctrl).textContent = `Step ${Math.max(0, i + 1)} of ${steps.length}`;
      $('[data-m="step"]', ctrl).disabled = i >= steps.length - 1;
      $('[data-m="end"]', ctrl).disabled = i >= steps.length - 1;
      $('[data-m="back"]', ctrl).disabled = i < 0;
      if (i === steps.length - 1 && !P().rule) mark((p) => { p.rule = 1; });
    }
    ctrl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-m]"); if (!b) return;
      const n = M.steps[lang].length;
      i = { reset: -1, back: Math.max(-1, i - 1), step: Math.min(n - 1, i + 1), end: n - 1 }[b.dataset.m];
      draw();
    });
    views.push(() => { i = Math.min(i, M.steps[lang].length - 1); draw(); });
    draw();
  }

  // ------------------------------------------------------------------ 2. трасса
  const ASK = { decl: (s) => /^\{/.test(s.ans) ? `all values of ${s.ask}, like {1, 2}` : `value of ${s.ask}`, set: (s) => `value of ${s.ask}`, each: (s) => `value of ${s.ask}`, print: () => "printed text", cond: () => "true or false" };
  const INFO = { else: "else block runs", done: "no boxes left: loop ends", decl: "box made, no value yet" };
  function trace(host) {
    const T = D.trace;
    function draw() {
      const steps = T.steps[lang];
      host.innerHTML = "";
      const g = el("div", { class: "ce-tr" });
      const left = el("div", { class: "ce-tr-l" });
      left.appendChild(codeList(T.code[lang], { label: LN[lang] + " program to trace" }));
      const rows = steps.map((s, i) => {
        const line = T.code[lang][s.ln].trim();
        const info = s.ans === null || s.ans === undefined;
        const cell = info ? `<td class="ce-tr-info">${INFO[s.k] || INFO.decl}</td>` :
          `<td><label class="sr-only" for="tr-${i}">Step ${i + 1}, ${esc(ASK[s.k](s))}</label><input id="tr-${i}" type="text" data-tr="${i}" autocomplete="off" spellcheck="false" placeholder="${esc(ASK[s.k](s))}"></td>`;
        return `<tr data-row="${i}"><th scope="row">${i + 1}</th><td class="ce-tr-ln">${s.ln + 1}</td><td><code>${esc(line)}</code></td><td class="ce-tr-ask">${info ? "-" : esc(ASK[s.k](s))}</td>${cell}</tr>`;
      }).join("");
      const right = el("div", { class: "ce-tr-r" },
        `<div class="ce-tw" tabindex="0" role="region" aria-label="Trace table"><table class="ce-tt"><thead><tr><th scope="col">Step</th><th scope="col">Line</th><th scope="col">Statement</th><th scope="col">Write</th><th scope="col">Your answer</th></tr></thead><tbody>${rows}</tbody></table></div>` +
        `<label class="ce-lbl" for="tr-out">Whole output (${LN[lang]})</label><textarea id="tr-out" rows="3" data-tr-out spellcheck="false"></textarea>` +
        '<p class="ce-act"><button type="button" class="btn gold" data-tr-check>Check</button> <button type="button" class="btn secondary" data-tr-show>Show the machine\'s answers</button></p><div class="ce-fb" data-tr-fb aria-live="polite"></div>');
      g.append(left, right);
      host.appendChild(g);
      const saved = (P().traceAns || {})[lang] || {};
      $$("[data-tr]", host).forEach((inp) => { if (saved[inp.dataset.tr] !== undefined) inp.value = saved[inp.dataset.tr]; });
      if (saved.out !== undefined) $("[data-tr-out]", host).value = saved.out;
      $("[data-tr-check]", host).addEventListener("click", check);
      $("[data-tr-show]", host).addEventListener("click", () => {
        $$("[data-tr]", host).forEach((inp) => { inp.value = steps[+inp.dataset.tr].ans; });
        $("[data-tr-out]", host).value = T.out[lang];
        if (P().trace !== 1) mark((p) => { p.trace = "seen"; });
        check(true);
      });
    }
    function check(shown) {
      const steps = T.steps[lang];
      let ok = 0, n = 0, first = -1;
      const keep = {};
      $$(".ce-why", host).forEach((x) => x.remove());
      $$("[data-tr]", host).forEach((inp) => {
        const i = +inp.dataset.tr, s = steps[i];
        keep[i] = inp.value; n++;
        const good = valEq(inp.value, s.ans, s.k);
        const tr = inp.closest("tr");
        tr.classList.toggle("is-ok", good); tr.classList.toggle("is-no", !good && inp.value.trim() !== "");
        if (good) ok++; else if (first < 0) first = i;
      });
      const outOk = normOut($("[data-tr-out]", host).value) === normOut(T.out[lang]);
      keep.out = $("[data-tr-out]", host).value;
      mark((p) => { p.traceAns = p.traceAns || {}; p.traceAns[lang] = keep; });
      const fb = $("[data-tr-fb]", host);
      if (first >= 0) {
        const s = steps[first];
        const tr = $(`tr[data-row="${first}"]`, host);
        tr.classList.add("is-first");
        tr.insertAdjacentHTML("afterend", `<tr class="ce-why"><td colspan="5"><b>Your model split from the machine here.</b> The machine: ${esc(s.note)}</td></tr>`);
      }
      const all = ok === n && outOk;
      fb.innerHTML = `<p class="${all ? "ce-good" : "ce-bad"}">Rows correct: ${ok} / ${n}. Output: ${outOk ? "correct" : "not yet"}.${first >= 0 ? ` First split: step ${first + 1} (line ${steps[first].ln + 1}).` : ""}${all ? " Trace complete ✓" : ""}</p>` +
        (!outOk && ok === n ? `<p>Every step is right, so build the output from the print rows: print keeps the line, println ends it.</p>` : "");
      if (all && shown !== true && P().trace !== 1) mark((p) => { p.trace = 1; });
    }
    views.push(draw);
    draw();
  }

  // ------------------------------------------------------------------ 3. сөнетін мысал
  function fade(host) {
    function draw() {
      const W = D.worked, B = D.blanks, Z = D.parsons;
      const f = P().fade || {};
      host.innerHTML = "";
      // 1-раунд
      const r1 = el("div", { class: "ce-round" });
      r1.innerHTML = '<h3><span class="ce-rn">Round 1</span> Worked example</h3><p class="ce-gi">Read every line and its note. The machine\'s output is under the code.</p>';
      const g1 = el("div", { class: "ce-wk" });
      g1.appendChild(codeList(W.code[lang], { notes: W.explain, label: "Worked example" }));
      g1.appendChild(el("ul", { class: "ce-wk-n" }, Object.keys(W.explain).map((k) => `<li><b>Line ${+k + 1}</b> ${esc(W.explain[k])}</li>`).join("")));
      r1.appendChild(g1);
      r1.insertAdjacentHTML("beforeend", outBox(W.out[lang], "Output of the worked example") + `<p class="ce-act"><button type="button" class="btn ${f.r1 ? "secondary" : "gold"}" data-r1>${f.r1 ? "Read ✓" : "I have read it: next round"}</button></p>`);
      host.appendChild(r1);
      // 2-раунд
      const r2 = el("div", { class: "ce-round" + (f.r1 ? "" : " is-locked") });
      const holes = Object.keys(B.holes).map(Number);
      r2.innerHTML = `<h3><span class="ce-rn">Round 2</span> Fill the blanks</h3><p class="ce-gi">${esc(B.task)}</p>`;
      r2.appendChild(codeList(B.code[lang], { holes, label: "Program with blank lines" }));
      r2.insertAdjacentHTML("beforeend", `<p class="ce-lbl">The program must print:</p>${outBox(B.out[lang], "Expected output")}<p class="ce-act"><button type="button" class="btn gold" data-r2>Check</button> <button type="button" class="btn secondary" data-r2-show>Show an accepted answer</button></p><div class="ce-fb" data-r2-fb aria-live="polite"></div>`);
      host.appendChild(r2);
      // 3-раунд
      const r3 = el("div", { class: "ce-round" + (f.r2 ? "" : " is-locked") });
      r3.innerHTML = `<h3><span class="ce-rn">Round 3</span> Order the lines</h3><p class="ce-gi">${esc(Z.task)} Move a line with its arrows. Any order the machine can run to the same result is accepted.</p>`;
      const fixed = Z.fixed[lang].map((t) => `<li class="is-fixed"><code>${esc(t)}</code><span class="ce-lock">fixed</span></li>`).join("");
      const order = (f.order && f.order.length === Z.start.length) ? f.order : Z.start.slice();
      r3.insertAdjacentHTML("beforeend", `<ol class="ce-pz" data-pz>${fixed}${order.map((ix) => pzItem(Z.items[lang][ix], ix)).join("")}</ol><p class="ce-act"><button type="button" class="btn gold" data-r3>Check order</button></p><div class="ce-fb" data-r3-fb aria-live="polite"></div>`);
      host.appendChild(r3);
      [r2, r3].forEach((r) => { if (r.classList.contains("is-locked")) { r.setAttribute("aria-disabled", "true"); $$("input,button", r).forEach((x) => { x.disabled = true; }); $("h3", r).insertAdjacentHTML("afterend", '<p class="ce-lockmsg">Finish the round above to open this one.</p>'); } });
      $("[data-r1]", host).addEventListener("click", () => { mark((p) => { p.fade = Object.assign(p.fade || {}, { r1: 1 }); }); draw(); });
      const saved = f.blanks && f.blanks[lang];
      if (saved) $$("[data-hole]", r2).forEach((x) => { x.value = saved[x.dataset.hole] || ""; });
      $("[data-r2]", host).addEventListener("click", () => checkBlanks(r2, false));
      $("[data-r2-show]", host).addEventListener("click", () => { $$("[data-hole]", r2).forEach((x) => { x.value = B.code[lang][+x.dataset.hole].trim(); }); checkBlanks(r2, true); });
      $("[data-pz]", r3).addEventListener("click", (e) => {
        const b = e.target.closest("[data-mv]"); if (!b) return;
        const li = b.closest("li"), ol = li.parentNode;
        if (b.dataset.mv === "up" && li.previousElementSibling && !li.previousElementSibling.classList.contains("is-fixed")) ol.insertBefore(li, li.previousElementSibling);
        if (b.dataset.mv === "down" && li.nextElementSibling) ol.insertBefore(li.nextElementSibling, li);
        b.focus();
        const ord = $$("li[data-ix]", ol).map((x) => +x.dataset.ix);
        mark((p) => { p.fade = Object.assign(p.fade || {}, { order: ord }); });
        $$("li", ol).forEach((x) => x.classList.remove("is-no", "is-ok"));
      });
      $("[data-r3]", host).addEventListener("click", () => checkParsons(r3));
    }
    function pzItem(t, ix) {
      return `<li data-ix="${ix}"><code>${esc(t)}</code><span class="ce-mv"><button type="button" data-mv="up" aria-label="Move up: ${esc(t)}">↑</button><button type="button" data-mv="down" aria-label="Move down: ${esc(t)}">↓</button></span></li>`;
    }
    function checkBlanks(r2, shown) {
      const B = D.blanks;
      const vals = {};
      let ok = 0;
      const bad = [];
      $$("[data-hole]", r2).forEach((x) => {
        vals[x.dataset.hole] = x.value;
        const good = B.holes[x.dataset.hole][lang].includes(normCode(x.value));
        x.closest("li").classList.toggle("is-ok", good); x.closest("li").classList.toggle("is-no", !good);
        if (good) ok++; else bad.push(+x.dataset.hole + 1);
      });
      const all = ok === Object.keys(B.holes).length;
      mark((p) => { p.fade = Object.assign(p.fade || {}, { blanks: Object.assign((p.fade && p.fade.blanks) || {}, { [lang]: vals }) }); if (all && !shown) p.fade.r2 = 1; if (shown) p.fade.r2seen = 1; });
      $("[data-r2-fb]", r2).innerHTML = all ? `<p class="ce-good">${shown ? "These lines are accepted. Try the next round on your own." : "Both lines are accepted ✓"}</p>` :
        `<p class="ce-bad">Not accepted yet: line ${bad.join(", ")}. Write a full ${LN[lang]} statement; spaces do not matter. Hard-coded results are not accepted.</p>`;
      if (all && !shown) setTimeout(draw, 600);
    }
    function checkParsons(r3) {
      const Z = D.parsons;
      const items = Z.items[lang];
      const lis = $$("li[data-ix]", r3);
      const seq = lis.map((x) => items[+x.dataset.ix]);
      const oks = Z.ok.map((p) => p.map((ix) => items[ix]));
      const good = oks.some((o) => o.join("\n") === seq.join("\n"));
      lis.forEach((x) => x.classList.remove("is-no", "is-ok"));
      if (good) {
        lis.forEach((x) => x.classList.add("is-ok"));
        mark((p) => { p.fade = Object.assign(p.fade || {}, { r3: 1 }); });
        $("[data-r3-fb]", r3).innerHTML = `<p class="ce-good">The machine runs this order and prints the expected result ✓</p>${outBox(Z.out[lang], "Output")}`;
        return;
      }
      let k = 0;
      for (const o of oks) { let j = 0; while (j < seq.length && o[j] === seq[j]) j++; k = Math.max(k, j); }
      lis[k].classList.add("is-no");
      $("[data-r3-fb]", r3).innerHTML = `<p class="ce-bad">Lines 1 to ${k} of the movable part are fine. The marked line cannot come here yet: which box does it need, and has that box got its value?</p>`;
    }
    views.push(draw);
    draw();
  }

  // ------------------------------------------------------------------ 4. емтихан
  function exam(host) {
    const Q = D.exam;
    const max = Q.reduce((a, q) => a + q.marks, 0);
    let t0 = null, timer = null;
    function draw() {
      host.innerHTML = "";
      const b0 = P().exam, best = b0 && { best: +b0.best || 0, max: +b0.max || max };
      if (D.kind === "exam") host.insertAdjacentHTML("beforeend", '<p class="ce-clock"><button type="button" class="btn secondary" data-clock>Start the clock</button> <span data-clock-t aria-live="off">30:00 suggested</span></p>');
      if (best) host.insertAdjacentHTML("beforeend", `<p class="ce-best">Best mark so far: <b>${best.best} / ${best.max}</b>${best.best / best.max >= D.pass_ ? " · passed ✓" : ""}</p>`);
      const ol = el("ol", { class: "ce-qs" });
      Q.forEach((q, qi) => {
        const li = el("li", { class: "ce-q", "data-q": qi });
        const head = { output: "What does the program print?", bug: "Find and fix the bug.", fill: q.task }[q.type];
        li.innerHTML = `<p class="ce-qh"><span class="ce-qm">[${q.marks} marks]</span> ${esc(head)}</p>`;
        if (q.type === "output") {
          li.appendChild(codeList(q.code[lang], { label: "Question " + (qi + 1) }));
          li.insertAdjacentHTML("beforeend", `<label class="ce-lbl" for="q${qi}-a">Your answer</label><textarea id="q${qi}-a" rows="3" data-a spellcheck="false"></textarea>`);
        } else if (q.type === "bug") {
          li.insertAdjacentHTML("beforeend", `<div class="ce-qg"><div><p class="ce-lbl">It should print:</p>${outBox(q.want[lang], "Expected output")}</div><div><p class="ce-lbl">It prints:</p>${outBox(q.have[lang], "Actual output")}</div></div>`);
          li.appendChild(codeList(q.code[lang], { label: "Question " + (qi + 1) }));
          li.insertAdjacentHTML("beforeend", `<fieldset class="ce-fs"><legend>Which line is wrong?</legend>${q.code[lang].map((t, i) => t.trim() ? `<label><input type="radio" name="q${qi}-l" value="${i}"> Line ${i + 1}</label>` : "").join("")}</fieldset>` +
            `<fieldset class="ce-fs ce-fs-col"><legend>Replace it with:</legend>${q.fixes[lang].map((t, i) => `<label><input type="radio" name="q${qi}-f" value="${i}"> <code>${esc(t.trim())}</code></label>`).join("")}</fieldset>`);
        } else {
          li.insertAdjacentHTML("beforeend", `<p class="ce-lbl">The program must print:</p>${outBox(q.out[lang], "Expected output")}`);
          li.appendChild(codeList(q.code[lang], { holes: [q.hole], label: "Question " + (qi + 1) }));
        }
        li.insertAdjacentHTML("beforeend", '<div class="ce-qr" aria-live="polite"></div>');
        ol.appendChild(li);
      });
      host.appendChild(ol);
      host.insertAdjacentHTML("beforeend", '<p class="ce-act"><button type="button" class="btn gold" data-hand>Hand in</button> <button type="button" class="btn secondary" data-again hidden>Sit again</button></p><div class="ce-fb ce-total" data-total aria-live="polite"></div>');
      $("[data-hand]", host).addEventListener("click", hand);
      $("[data-again]", host).addEventListener("click", () => { stopClock(); draw(); });
      const ck = $("[data-clock]", host);
      if (ck) ck.addEventListener("click", () => { t0 = Date.now(); ck.disabled = true; tick(); timer = setInterval(tick, 1000); });
    }
    function tick() { const s = Math.floor((Date.now() - t0) / 1000); const t = $("[data-clock-t]", host); if (t) t.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")} of 30:00${s > 1800 ? " · over the suggested time" : ""}`; }
    function stopClock() { if (timer) clearInterval(timer); timer = null; }
    function hand() {
      stopClock();
      let got = 0;
      Q.forEach((q, qi) => {
        const li = $(`[data-q="${qi}"]`, host);
        let m = 0, right = "";
        if (q.type === "output") {
          const a = normOut($("[data-a]", li).value).split("\n"), w = normOut(q.out[lang]).split("\n");
          const same = a.join("\n") === w.join("\n");
          const lines = w.filter((x, i) => a[i] === x).length;
          m = same ? q.marks : Math.floor(q.marks * lines / w.length);
          right = `<p class="ce-lbl">The machine prints:</p>${outBox(q.out[lang], "Correct output")}`;
        } else if (q.type === "bug") {
          const l = $(`input[name="q${qi}-l"]:checked`, li), f = $(`input[name="q${qi}-f"]:checked`, li);
          const lineOk = l && +l.value === q.bug, fixOk = f && +f.value === q.fix;
          m = (lineOk ? 1 : 0) + (lineOk && fixOk ? q.marks - 1 : 0);
          right = `<p>Line ${q.bug + 1} → <code>${esc(q.fixes[lang][q.fix].trim())}</code></p>`;
        } else {
          const v = $("[data-hole]", li).value;
          m = q.accept[lang].includes(normCode(v)) ? q.marks : 0;
          right = `<p>Accepted: <code>${esc(q.code[lang][q.hole].trim())}</code></p>`;
        }
        got += m;
        li.classList.toggle("is-ok", m === q.marks); li.classList.toggle("is-part", m > 0 && m < q.marks); li.classList.toggle("is-no", m === 0);
        $(".ce-qr", li).innerHTML = `<p class="ce-qs-m"><b>${m} / ${q.marks}</b></p>${right}<p class="ce-scheme"><b>Mark scheme.</b> ${esc(q.scheme)}</p>`;
        $$("input,textarea", li).forEach((x) => { x.disabled = true; });
      });
      const pass = got / max >= D.pass_;
      mark((p) => { const b = p.exam && p.exam.best || 0; p.exam = { best: Math.max(b, got), max, last: got, lang }; });
      $("[data-total]", host).innerHTML = `<p class="${pass ? "ce-good" : "ce-bad"}">Score: <b>${got} / ${max}</b> (${Math.round(got / max * 100)}%). ${pass ? "Pass ✓" : `Pass mark is ${Math.ceil(max * D.pass_)}. Read the mark schemes, then sit the paper again.`}</p>`;
      $("[data-hand]", host).hidden = true; $("[data-again]", host).hidden = false;
    }
    views.push(() => { stopClock(); draw(); });
    draw();
  }

  // ------------------------------------------------------------------ 5. қайталау
  function recall(host) {
    const home = !!D.home;
    function queue() {
      const t = today();
      return D.cards_all.filter((c) => {
        const st = S.cards[c.id];
        if (home) return st && st.due <= t;
        if (c.id.startsWith(LID + "-")) return !st || st.due <= t;
        return st && st.due <= t;
      });
    }
    function draw() {
      const q = queue();
      const due = $("[data-ce-due]");
      if (due) due.textContent = String(home ? q.length : D.cards_all.filter((c) => S.cards[c.id] && S.cards[c.id].due <= today()).length);
      if (!q.length) {
        const next = Object.values(S.cards).map((x) => x.due).sort()[0];
        host.innerHTML = `<p class="ce-empty">${home && !Object.keys(S.cards).length ? "Cards appear here after you meet them in a lesson." : "Nothing due right now."}${next && next > today() ? ` Next card due on ${esc(next)}.` : ""}</p>`;
        if (!home && D.cards.every((c) => S.cards[c.id]) && !P().recall) mark((p) => { p.recall = 1; });
        return;
      }
      const c = q[0];
      const st = S.cards[c.id];
      host.innerHTML = `<div class="ce-card"><p class="ce-card-k">${st ? `Review · box ${+st.box || 1}` : "New card"} · lesson ${c.lesson || c.id.slice(1, 3).replace(/^0/, "")} · ${q.length} left</p><p class="ce-card-q">${esc(c.q)}</p>` +
        `<p class="ce-card-a" hidden>${esc(c.a)}</p><p class="ce-act"><button type="button" class="btn gold" data-rv>Show answer</button>` +
        '<button type="button" class="btn gold" data-ok hidden>I knew it</button> <button type="button" class="btn secondary" data-no hidden>Not yet</button></p></div>';
      $("[data-rv]", host).addEventListener("click", () => { $(".ce-card-a", host).hidden = false; $("[data-rv]", host).hidden = true; $("[data-ok]", host).hidden = false; $("[data-no]", host).hidden = false; $("[data-ok]", host).focus(); });
      const grade = (ok) => {
        const cur = S.cards[c.id] || { box: 0 };
        const box = ok ? Math.min(5, cur.box + 1) : 1;
        S.cards[c.id] = { box, due: addDays(ok ? INTERVAL[box] : 1) };
        save(); draw();
      };
      $("[data-ok]", host).addEventListener("click", () => grade(true));
      $("[data-no]", host).addEventListener("click", () => grade(false));
    }
    draw();
  }

  // ------------------------------------------------------------------ басты бет
  function home() {
    D.lessons.forEach((d) => {
      const st = stDone(d.id);
      const t = $(`[data-ce-lp="${d.id}"]`, root);
      const row = $(`[data-ce-row="${d.id}"]`, root);
      const started = !!S.lessons[d.id];
      if (t) t.textContent = st.done === st.total ? "Complete ✓" : started ? `${st.done} of ${st.total} stations` : "Not started";
      if (row) row.classList.toggle("is-done", st.done === st.total);
    });
    const nextL = D.lessons.find((d) => { const st = stDone(d.id); return st.done < st.total; });
    const cta = $("[data-ce-continue]", root);
    if (cta && Object.keys(S.lessons).length && nextL) { cta.href = nextL.id + ".html"; cta.textContent = nextL.kind === "exam" ? "Continue: module exam" : `Continue: lesson ${+nextL.id.slice(1)}`; }
    const r = $("[data-ce-reset]", root);
    if (r) r.addEventListener("click", () => { if (!window.confirm("Delete all Code Exam Academy progress and recall cards on this device?")) return; try { localStorage.removeItem(KEY); } catch (e) { /* бос */ } S = { lessons: {}, cards: {} }; location.reload(); });
  }

  // ------------------------------------------------------------------ іске қосу
  if (D.home) home();
  else {
    if (D.kind === "exam" && !P().rule) mark((p) => { p.rule = 1; });
    const m = $("[data-ce-machine]", root); if (m && D.machine) machine(m);
    const t = $("[data-ce-trace]", root); if (t && D.trace) trace(t);
    const f = $("[data-ce-fade]", root); if (f && D.worked) fade(f);
    const e = $("[data-ce-exam]", root); if (e && D.exam) exam(e);
    paintNav();
  }
  $$("[data-ce-recall]", root).forEach(recall);
})();
