/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md). */
/* AO17 CS Universe: тереңдік қабаты (tools/academy/ldepth.py, docs/EXPLANATION-STANDARD.md, 7-бөлім).
 * 10 деңгей навигаторы мен оқу жолы, зертхана (болжа - өлше - бақыла - түсіндір - тексер), ойлау қатесін табу,
 * «шын ба, жалған ба». Зертхана түрлері: bsearch, bits, fib, ptr, cpu (ldepth.py docstring). Сақтау: cs50kz:academy:depth = { path: "quick|full|uni", seen: { "m09.l02": [қаралған деңгейлер] } }.
 * Зертхананың сандары tools/academy/ldepth.py-дағы Python көшірмесімен бит-бит бірдей: build кезінде тексеріледі. */
(() => {
  "use strict";
  const KEY = "cs50kz:academy:depth";
  const $$ = (sel, el) => [].slice.call((el || document).querySelectorAll(sel));
  const state = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "{}");
      return s && typeof s === "object" && !Array.isArray(s) ? s : {};
    } catch (e) { return {}; }
  };
  const store = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* жеке режим */ } };
  // 10 000 және одан үлкен сан бөлінбейтін бос орынмен топталады, төрт таңбалы сан топталмайды (ldepth._grp)
  const grp = (n) => { const t = String(n); return t.length <= 4 ? t : t.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); };
  const two = (n) => (n < 10 ? "0" : "") + n;

  /* ---------- навигатор: оқу жолы және қаралған деңгейлер ---------- */
  function nav(el) {
    let paths;
    try { paths = JSON.parse(el.getAttribute("data-paths")); } catch (e) { return; }
    const key = el.getAttribute("data-key"), st = state();
    const seen = (st.seen && Array.isArray(st.seen[key]) ? st.seen[key] : []).filter((n) => n >= 1 && n <= 10);
    let cur = paths[st.path] ? st.path : "full";
    const items = $$("li[data-lv]", el), box = el.querySelector(".ad-paths"), prog = el.querySelector(".ad-prog");
    const btns = $$("button[data-path]", box);
    const paint = () => {
      const on = paths[cur];
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-path") === cur)));
      items.forEach((li) => {
        const n = +li.getAttribute("data-lv");
        li.classList.toggle("is-off", on.indexOf(n) < 0);
        li.classList.toggle("is-seen", seen.indexOf(n) >= 0);
      });
      const done = on.filter((n) => seen.indexOf(n) >= 0).length;
      prog.textContent = "Таңдалған жол: " + on.length + " деңгей" + (on.length < 10 ? " (" + on.map(two).join(", ") + ")" : "") + ". Қаралғаны: " + done + ".";
    };
    const save = () => {
      const s = state();
      s.path = cur;
      s.seen = s.seen && typeof s.seen === "object" && !Array.isArray(s.seen) ? s.seen : {};
      s.seen[key] = seen;
      store(s);
    };
    btns.forEach((b) => b.addEventListener("click", () => { cur = b.getAttribute("data-path"); paint(); save(); }));
    box.hidden = false;
    // деңгейдің бөлімі экранның жоғарғы жартысына жетсе - «қаралды»
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          const n = +e.target.getAttribute("data-depth-lv");
          io.unobserve(e.target);
          if (seen.indexOf(n) < 0) { seen.push(n); seen.sort((x, y) => x - y); paint(); save(); }
        });
      }, { rootMargin: "0px 0px -55% 0px" });
      items.forEach((li) => {
        const a = li.querySelector("a[href^='#']"), t = a && document.getElementById(a.getAttribute("href").slice(1));
        if (t && seen.indexOf(+li.getAttribute("data-lv")) < 0) { t.setAttribute("data-depth-lv", li.getAttribute("data-lv")); io.observe(t); }
      });
    }
    paint();
  }

  /* ---------- алгоритмдер: ldepth.bs_count, mulberry32, shuffled-пен бірдей ---------- */
  // сабақтағыдай жабық аралық [lo, hi]; қайтарады [индекс не -1, a[mid] неше рет қаралды]
  const bsCount = (a, x) => {
    let lo = 0, hi = a.length - 1, k = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;  // n ≤ 10⁶: lo + hi int32-ден аспайды
      k++;
      if (a[mid] === x) return [mid, k];
      if (a[mid] < x) lo = mid + 1; else hi = mid - 1;
    }
    return [-1, k];
  };
  const linCount = (a, x) => {
    let k = 0;
    for (let i = 0; i < a.length; i++) { k++; if (a[i] === x) return [i, k]; }
    return [-1, k];
  };
  const mulberry32 = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    };
  };
  // Фишер-Йейтс: j = ⌊r·(i + 1) / 2³²⌋; r·(i + 1) < 2⁴⁹ - double-да дәл, Python-дағы (r * (i + 1)) >> 32-мен бірдей
  const shuffled = (n, seed) => {
    const R = mulberry32(seed), a = new Int32Array(n);
    for (let i = 0; i < n; i++) a[i] = i;
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1) / 4294967296), t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  };
  const unsortedFound = (n, seed) => {
    const a = shuffled(n, seed);
    let f = 0;
    for (let x = 0; x < n; x++) if (bsCount(a, x)[0] >= 0) f++;
    return f;
  };
  // fib: ldepth.fib_calls (сабақтағы функция шын орындалып саналады) және memo_calls-пен бірдей
  const fibRun = (n) => {
    let k = 0;
    const f = (m) => { k++; return m < 2 ? m : f(m - 1) + f(m - 2); };
    const v = f(n);
    return [v, k];
  };
  const memoCalls = (n) => {
    const memo = new Map();
    let k = 0;
    const f = (m) => {
      k++;
      if (memo.has(m)) return memo.get(m);
      const v = m < 2 ? m : f(m - 1) + f(m - 2);
      memo.set(m, v);
      return v;
    };
    f(n);
    return k;
  };
  const fibVal = (n) => { let a = 0, b = 1; for (let i = 0; i < n; i++) { const t = a + b; a = b; b = t; } return a; };
  // cpu: ldepth.CPU_PROG пен cpu_run-пен бірдей - сабақтағы оқу процессоры, 8 биттік регистрлер
  const CPU_PROG = [["LI", 0, 0], ["LI", 1, null], ["JZ", 1, 6], ["ADD", 0, 1], ["DEC", 1], ["JMP", 2], ["OUT", 0], ["HALT"]];
  const cpuRun = (n) => {
    const R = [0, 0, 0, 0];
    let pc = 0, steps = 0, loops = 0, out = 0;
    for (;;) {
      const c = CPU_PROG[pc], op = c[0];
      steps++;
      pc++;
      if (op === "LI") R[c[1]] = (c[2] === null ? n : c[2]) & 255;
      else if (op === "ADD") { R[c[1]] = (R[c[1]] + R[c[2]]) & 255; loops++; }
      else if (op === "DEC") R[c[1]] = (R[c[1]] - 1) & 255;
      else if (op === "JZ") { if (R[c[1]] === 0) pc = c[2]; }
      else if (op === "JMP") pc = c[1];
      else if (op === "OUT") out = R[c[1]];
      if (op === "HALT" || steps > 1e5) return [steps, loops, out];
    }
  };
  const hex2 = (b) => (b < 16 ? "0" : "") + b.toString(16).toUpperCase();
  // әр түрдің өлшеу жолы мен егіз кестесінің жолы (ldepth.lab-тағы бағандармен бірдей ретпен)
  const KIND = {
    bits: {
      row: (n) => [grp(n), String(n).length, n.toString(2).length, n.toString(16).length].map(String),
      twin: (b) => [String(b), grp(String((1n << BigInt(b)) - 1n)), "0"],
    },
    fib: {
      row: (n) => { const r = fibRun(n); return [String(n), grp(r[0]), grp(r[1])]; },
      twin: (n) => [String(n), grp(2 * fibVal(n + 1) - 1), grp(memoCalls(n))],
    },
    ptr: {
      row: (k, cfg) => [String(k)].concat([1, 4, 8].map((sz) => String(cfg.base + k * sz))),
      twin: (v) => { const b = [0, 1, 2, 3].map((i) => Math.floor(v / Math.pow(256, i)) % 256); return [grp(v), b.map(hex2).join(" "), String(b[0])]; },
    },
    cpu: {
      row: (n) => { const r = cpuRun(n); return [String(n), String(r[1]), grp(r[0])]; },
      twin: (n) => [String(n), grp(n * (n + 1) / 2), String(cpuRun(n)[2])],
    },
  };
  // үлес екі мәнді цифрмен: 50%, 7%, 1,1%, 0,13%
  const pct = (p) => String(+p.toPrecision(2)).replace(".", ",") + "%";

  /* ---------- зертхана ---------- */
  function lab(el) {
    let cfg;
    try { cfg = JSON.parse(el.getAttribute("data-adlab")); } catch (e) { return; }
    if (cfg.kind !== "bsearch" && !KIND[cfg.kind]) return;
    const ns = cfg.ns.map(Number);
    // ең нашар жағдай: 0, 2, 4, ... тізімінде бәрінен үлкен 2n - сызықтық іздеу бәрін қарайды, екілік іздеу әрқашан оңға кетеді
    const row = KIND[cfg.kind] ? (n) => KIND[cfg.kind].row(n, cfg) : (n) => {
      const a = new Int32Array(n);
      for (let i = 0; i < n; i++) a[i] = 2 * i;
      return [grp(n), grp(linCount(a, 2 * n)[1]), grp(bsCount(a, 2 * n)[1])];
    };
    const form = el.querySelector(".ad-lab-pred"), fb = el.querySelector(".ad-lab-fb"), tb = el.querySelector(".ad-lab-table tbody");
    const rev = el.querySelector("[data-lab-reveal]"), res = el.querySelector(".ad-lab-res"), need = el.querySelector(".ad-lab-need");
    const truth = el.querySelector(".ad-lab-truth"), whys = $$("[data-wrong]", el);
    let guess = null, said = "";
    const got = [];
    const ready = () => {
      const ok = guess !== null && got.length >= 3;
      rev.disabled = !ok;
      if (need) need.hidden = ok;
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = String(form.p.value).trim(), t = raw.replace(/[\s\u00a0]/g, "").replace(",", ".");
      const v = /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
      if (!isFinite(v)) { fb.className = "ad-lab-fb bad"; fb.textContent = "Сан енгізіңіз, мысалы 12 не 1 000."; return; }
      guess = v;
      said = Number.isInteger(v) ? grp(v) : String(v).replace(".", ",");
      fb.className = "ad-lab-fb";
      fb.textContent = "Болжамыңыз бекітілді: " + said + ". Енді өлшеңіз.";
      // жаңа болжам - ескі салыстыру жарамсыз
      res.textContent = "";
      res.className = "ad-lab-res";
      if (truth) truth.hidden = true;
      whys.forEach((p) => { p.hidden = true; });
      ready();
    });
    $$(".ad-lab-ns [data-n]", el).forEach((btn) => {
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        const n = +btn.getAttribute("data-n");
        if (got.indexOf(n) >= 0) return;  // өлшенді: батырма фокуста қалады (disabled фокусты жоғалтар еді)
        got.push(n);
        btn.setAttribute("aria-pressed", "true");
        // жолдар n-нің өсу ретімен: заңдылық көрінеді
        const i = ns.indexOf(n), tr = document.createElement("tr");
        let after = null;
        tr.setAttribute("data-i", i);
        tr.innerHTML = row(n).map((c) => "<td>" + c + "</td>").join("");
        [].some.call(tb.children, (r) => { if (+r.getAttribute("data-i") > i) { after = r; return true; } return false; });
        tb.insertBefore(tr, after);
        ready();
      });
    });
    rev.addEventListener("click", () => {
      const d = Math.abs(guess - +cfg.answer), exact = d < 1e-9, hit = d <= Math.max(1e-9, +cfg.tol || 0);
      whys.forEach((p) => { p.hidden = hit || !(Math.abs(guess - parseFloat(p.getAttribute("data-wrong"))) <= 1e-9); });
      if (truth) truth.hidden = false;
      res.className = "ad-lab-res " + (hit ? "ok" : "bad");
      res.textContent = "Болжамыңыз: " + said + "." + (exact ? " Дәл таптыңыз." : hit ? " Өте жақын таптыңыз." : " Айырманың себебін «Түсіндір» қадамы көрсетеді.");
    });
    const tw = el.querySelector("[data-lab-twin]"), T = cfg.twin;
    if (tw && T) tw.addEventListener("click", () => {
      const t = el.querySelector("[data-twin-table]"), body = t.querySelector("tbody");
      // қайта басса - сол нәтиже (seed тұрақты): кесте қайта салынады, батырма фокуста қалады
      body.innerHTML = T.ns.map((n) => {
        if (KIND[cfg.kind]) return "<tr>" + KIND[cfg.kind].twin(n).map((c) => "<td>" + c + "</td>").join("") + "</tr>";
        const f = unsortedFound(n, T.seed);
        return "<tr><td>" + grp(n) + "</td><td>" + grp(f) + "</td><td>" + pct(100 * f / n) + "</td></tr>";
      }).join("");
      t.hidden = false;
      const why = el.querySelector(".ad-lab-twin-why");
      if (why) why.hidden = false;
    });
  }

  /* ---------- ойлау қатесін тап ---------- */
  function diag(el) {
    const btns = $$(".ad-diag-opts button", el), fol = el.querySelector(".ad-diag-follow");
    btns.forEach((b) => {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        const j = b.getAttribute("data-o"), ok = b.hasAttribute("data-ok");
        btns.forEach((x) => { x.setAttribute("aria-pressed", String(x === b)); x.classList.remove("is-ok", "is-bad"); });
        b.classList.add(ok ? "is-ok" : "is-bad");
        $$(".ad-diag-fb", el).forEach((d) => { d.hidden = d.getAttribute("data-fb") !== j; });
        if (ok) fol.hidden = false;
      });
    });
  }

  /* ---------- шын ба, жалған ба ---------- */
  function claim(el) {
    const v = el.getAttribute("data-v"), p = el.querySelector(".ad-claim-fb p"), r = el.querySelector(".ad-claim-r");
    const btns = $$(".ad-claim-btns button", el);
    btns.forEach((b) => {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        const ok = b.getAttribute("data-v") === v;
        btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        el.classList.toggle("is-ok", ok);
        el.classList.toggle("is-bad", !ok);
        r.textContent = ok ? "Дұрыс." : "Қате.";
        p.hidden = false;
      });
    });
  }

  const init = () => {
    const n = document.querySelector(".ad-depth[data-paths]");
    if (n) nav(n);
    $$(".ad-lab[data-adlab]").forEach(lab);
    $$(".ad-diag").forEach(diag);
    $$(".ad-claim[data-v]").forEach(claim);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
