/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Компонент рентгені»: React-те қай компонент қайта салынды және неге. Екі бөлігі бар:
//   PROBE - құмсалғыштың ішінде React-тен бұрын орындалатын жазғыш. Ол React-тің __REACT_DEVTOOLS_GLOBAL_HOOK__ есігі арқылы
//           компонент функциясының әр НАҒЫЗ шақыруын, әр хукты, әр setState пен эффектіні жазады, болжам жасамайды.
//   Қалғаны - ата беттегі көрініс: бет, ағаш, себеп тізбегі, эффект реті, тізім, уақытта артқа жүру.
(function () {
  "use strict";
  const X = window.AO17WX;
  if (!X) return;

  // ==================================================================================================
  // Құмсалғыш ішіндегі жазғыш. Бұл функция бетте орындалмайды: оның мәтіні AO17WX.frame({ inject }) арқылы салынады.
  // ==================================================================================================
  /** Хук -> рентгендегі түрі. Жазғыш та, код оқитын бөлік те осы кестені пайдаланады. */
  const HOOKS = { useState: "state", useReducer: "reducer", useRef: "ref", useMemo: "memo", useCallback: "callback", useContext: "context", useEffect: "effect", useLayoutEffect: "layout", useInsertionEffect: "insertion", useImperativeHandle: "handle", useId: "id", useTransition: "transition", useDeferredValue: "deferred", useSyncExternalStore: "store", use: "use", useDebugValue: "debug", useActionState: "action", useFormState: "action", useOptimistic: "optimistic", useEffectEvent: "event", useHostTransitionStatus: "form" };

  const PROBE = function (api, HOOK) {
    "use strict";
    const W = window, D = document, E = W.Element.prototype;
    const MAX = { commits: 300, nodes: 400, html: 300000, short: 64, full: 900, sig: 4000, items: 60, keys: 24, calls: 600, storm: 60, slow: 90 };
    const soon = W.setTimeout.bind(W), raf = W.requestAnimationFrame.bind(W), now = performance.now.bind(performance);
    const nHtml = Object.getOwnPropertyDescriptor(E, "outerHTML").get, setA = E.setAttribute, delA = E.removeAttribute, box = E.getBoundingClientRect;
    const post = (m) => { try { api.post(m); } catch (e) { /* көшірілмейтін мән */ } };
    let broken = false;
    /** Жазғыштың өз қатесі оқушының кодына ешқашан өтпейді: қате шықса, жазу тоқтайды, бет жүре береді. */
    const safe = (fn) => { if (broken) return undefined; try { return fn(); } catch (e) { broken = true; post({ t: "fail", s: String((e && e.stack) || e) }); return undefined; } };
    try { W.console.timeStamp = undefined; } catch (e) { /* React өнімділік жазбасын консольге шығармауы үшін */ }

    // ---------------------------------------------------------------- оқушының файлдары: blob мекенжайы -> файл аты
    const files = new Map(), texts = new WeakMap(), nBlob = W.Blob, nUrl = W.URL.createObjectURL;
    W.Blob = function (parts, o) { const b = new nBlob(parts, o); if (parts && typeof parts[0] === "string") texts.set(b, parts[0].slice(0, 20000)); return b; };
    W.Blob.prototype = nBlob.prototype;
    W.URL.createObjectURL = function (b) {
      const u = nUrl.call(W.URL, b), m = /__wd\.mod\(("(?:[^"\\]|\\.)*")/.exec(texts.get(b) || "");
      if (m) files.set(u, JSON.parse(m[1]).replace(/#\d+$/, ""));
      return u;
    };
    /** Стектегі оқушы жолдары, ішкісінен сыртқысына қарай. React-тің компонентті шақырған жеріне жеткенде тоқтайды. */
    function trace(stack) {
      const out = [];
      for (const s of String(stack || "").split("\n")) {
        if (/react[_-]stack[_-]bottom[_-]frame/.test(s)) break;
        const m = /((?:blob:|about:|https?:)[^\s()@]+?):(\d+)(?::(\d+))?\)?\s*$/.exec(s);
        const f = m && files.get(m[1]);
        if (!f) continue;
        const n = /^\s*at (?:async )?(?:new )?([^\s(]+) \(/.exec(s) || /^([^@\s]*)@/.exec(s);
        out.push([n ? n[1].replace(/^.*[./]/, "") : "", f, +m[2], +m[3] || 0]);
      }
      return out;
    }
    function here() {
      const was = Error.stackTraceLimit;
      Error.stackTraceLimit = 40;
      const s = new Error("").stack;
      Error.stackTraceLimit = was;
      return trace(s);
    }

    // ---------------------------------------------------------------- мәнді қысқа жазу. [түрі, қысқа мәтіні, нысан нөмірі, толық мәтіні]
    const nums = new WeakMap();
    let num = 0;
    const idOf = (o) => { let n = nums.get(o); if (!n) nums.set(o, (n = ++num)); return n; };
    const isEl = (v) => v && typeof v === "object" && typeof v.$$typeof === "symbol" && /element/.test(String(v.$$typeof));
    const nameOf = (t) => { if (!t) return ""; if (typeof t === "string") return t; if (typeof t === "function") return t.displayName || t.name || ""; if (typeof t === "object") return t.displayName || nameOf(t.render || t.type) || ""; return typeof t === "symbol" ? String(t).replace(/^Symbol\(react\.(.*)\)$/, "$1") : ""; };
    const own = (o, k) => { const d = Object.getOwnPropertyDescriptor(o, k); return d && d.get ? undefined : d ? d.value : undefined; };
    function text(v, room, depth, seen) {
      const t = typeof v;
      if (t === "string") return JSON.stringify(v.length > room ? v.slice(0, Math.max(8, room - 3)) + "…" : v);
      if (t === "number") return Object.is(v, -0) ? "-0" : String(v);
      if (t === "bigint") return v + "n";
      if (v === null || t !== "object" && t !== "function") return String(v);
      if (t === "function") return /^class\b/.test(Function.prototype.toString.call(v)) ? "class " + (v.name || "") : "ƒ " + (v.name || "") + "()";
      if (v === W) return "window";
      if (isEl(v)) return "<" + (nameOf(v.type) || "Компонент") + (v.key === null ? "" : ` key=${JSON.stringify(v.key)}`) + ">";
      if (v instanceof W.Node) return v.nodeType === 1 ? "<" + v.localName + (v.id ? "#" + v.id : "") + ">" : v.nodeType === 3 ? JSON.stringify(v.data.slice(0, 20)) : v.nodeName;
      if (v instanceof W.Error) return (v.name || "Error") + ": " + v.message;
      if (v instanceof W.Date) return isNaN(v) ? "Invalid Date" : v.toISOString().slice(0, 16).replace("T", " ");
      if (v instanceof W.RegExp) return String(v);
      if (v instanceof W.Promise) return "Promise";
      if (v instanceof W.Event) return v.type + " оқиғасы";
      if (seen.includes(v)) return "↻";
      if (depth <= 0) return Array.isArray(v) ? `[${v.length ? "…" : ""}]` : "{…}";
      const next = [...seen, v], out = [];
      let used = 0, more = 0;
      const put = (s) => { if (used + s.length > room && out.length) { more++; return false; } out.push(s); used += s.length + 2; return true; };
      const each = (list, fn) => { for (let i = 0; i < list.length; i++) if (!put(fn(list[i], i))) { more = list.length - i; break; } };
      const sub = (x) => text(x, Math.max(16, Math.min(room - used, room * 0.6)), depth - 1, next), tail = () => (more ? (out.length ? ", …" : "…") : "");
      const cls = v.constructor && v.constructor !== Object && v.constructor !== Array ? (v.constructor.name || "") : "";
      if (Array.isArray(v)) { each(v, sub); return "[" + out.join(", ") + tail() + "]"; }
      if (v instanceof W.Map) { each([...v], ([a, b]) => sub(a) + " => " + sub(b)); return `Map(${v.size}) {` + out.join(", ") + tail() + "}"; }
      if (v instanceof W.Set) { each([...v], sub); return `Set(${v.size}) {` + out.join(", ") + tail() + "}"; }
      if (ArrayBuffer.isView(v)) return `${cls}(${v.length})`;
      each(Object.keys(v), (k) => (/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(k) ? k : JSON.stringify(k)) + ": " + (Object.getOwnPropertyDescriptor(v, k).get ? "(…)" : sub(v[k])));
      return (cls ? cls + " " : "") + "{" + out.join(", ") + tail() + "}";
    }
    const KIND = (v) => { const t = typeof v; return v === null || t === "undefined" || t === "boolean" ? "b" : t === "string" ? "s" : t === "number" || t === "bigint" ? "n" : t === "function" ? "f" : t === "symbol" ? "s" : isEl(v) ? "e" : Array.isArray(v) ? "a" : v instanceof W.Node ? "d" : "o"; };
    /** Мәннің жазбасы: кейін нысан өзгерсе де, мәтіні сол сәттегі күйінде қалады. */
    function P(v) {
      try {
        const k = KIND(v), s = text(v, MAX.short, 3, []), r = [k, s, v !== null && (typeof v === "object" || typeof v === "function") ? idOf(v) : 0];
        if (/…/.test(s)) { const l = text(v, MAX.full, 5, []); if (l !== s) r.push(l); }
        return r;
      } catch (e) { return ["o", "?", 0]; }
    }
    /** Мазмұнның қолтаңбасы: нысан сол баяғы, бірақ іші өзгерген бе не нысан жаңа, бірақ мазмұны бірдей ме. */
    const sig = (v) => { try { if (typeof v === "function") return "ƒ" + Function.prototype.toString.call(v).slice(0, MAX.sig); return v !== null && typeof v === "object" ? text(v, MAX.sig, 6, []) : text(v, 200, 0, []); } catch (e) { return "?"; } };
    /** Екі мәннің айырмасы: same = "content" болса, нысан жаңа, ал мазмұны бірдей. */
    const diff = (a, aSig, b) => { const o = { from: null, to: P(b) }; if (b !== null && typeof b === "object" && !isEl(b) || typeof b === "function") { if (sig(b) === aSig) o.same = 1; } return o; };

    // ---------------------------------------------------------------- даналар: бір компоненттің (не тегтің) бір орны - бір дана
    const insts = new WeakMap(), types = new WeakMap(), ctxs = new WeakMap(), names = new WeakMap();
    let seq = 0, tseq = 0, cseq = 0;
    const COMP = { 0: 1, 1: 1, 11: 1, 15: 1 };
    function instOf(f) {
      let a = insts.get(f) || (f.alternate && insts.get(f.alternate));
      if (!a) a = { id: ++seq, calls: 0, renders: 0, fiber: null, outer: null, hooks: [], props: null, psig: null, up: null, seg: null, born: 0 };
      if (insts.get(f) !== a) insts.set(f, a);
      return a;
    }
    let newTypes = {}, newCtx = {};
    const fnOf = (f) => (f.tag === 11 ? f.type.render : f.type);
    function typeInfo(fn) {
      let t = types.get(fn);
      if (!t) {
        types.set(fn, (t = { id: ++tseq, n: nameOf(fn), src: sig(fn), sites: [], def: null, at: names.get(fn) || null }));
        tell(t);
      }
      return t;
    }
    const tell = (t) => { newTypes[t.id] = { n: t.n, sites: t.sites, def: t.def, at: t.at }; };
    function ctxInfo(c) {
      let t = ctxs.get(c);
      if (!t) ctxs.set(c, (t = { id: ++cseq, n: c.displayName || "", at: null }));
      if (!t.told) { t.told = 1; newCtx[t.id] = { n: c.displayName || t.n, at: t.at }; }
      return t;
    }

    // ---------------------------------------------------------------- не болып жатыр: оқиға, таймер, эффект, салу
    let tick = null, fx = null, call = null, inner = 0, strict = false;
    for (const k of ["setTimeout", "setInterval", "requestAnimationFrame"]) {
      const f = W[k].bind(W);
      W[k] = function (fn, ms, ...a) {
        if (typeof fn !== "function") return f(fn, ms, ...a);
        return f(function (...x) { const was = tick; tick = [k, +ms || 0]; try { return fn.apply(this, x); } finally { tick = was; } }, ms, ...a);
      };
    }
    const cut = (r) => [r.left, r.top, r.width, r.height].map((x) => Math.round(x * 10) / 10);
    const short = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
    /** Оқиға болған элемент: оқушы оны қалай атар еді. */
    function what(el) {
      if (!el || el.nodeType !== 1) return { g: "", s: "" };
      const hit = el.closest("button,a,summary,label,input,select,textarea,option,[role=button],li") || el, g = hit.localName, r = { g, s: "", r: cut(box.call(hit)) };
      if (/^(input|select|textarea)$/.test(g)) { const l = hit.labels && hit.labels[0]; r.s = short((l && l.textContent) || hit.getAttribute("aria-label") || hit.placeholder || hit.name || "", 24); r.y = hit.type; if (!/^(password|checkbox|radio)$/.test(hit.type)) r.v = short(hit.value, 24); } else r.s = short(hit.getAttribute("aria-label") || hit.textContent, 24);
      return r;
    }
    function trigger() {
      if (fx) return { k: "effect", i: fx.i, h: fx.h, e: fx.k };
      if (call) return { k: "render", i: call.a.id };
      const e = W.event;
      if (e && e.type && e.target && e.type !== "message") return Object.assign({ k: "event", e: e.type }, what(e.target));
      if (tick) return { k: "timer", e: tick[0], ms: tick[1] };
      return { k: "later" };
    }

    // ---------------------------------------------------------------- әлі бекітілмеген жұмыс (draft) және соңғы бекітілген (last)
    let draft = null, last = null, commits = 0, full = false, blocked = null, noops = [], streak = 0, rootHit = false, slow = 0;
    const fresh = () => ({ calls: [], ups: [], fx: [], open: false, before: null, html: null });
    draft = fresh();
    const mo = new W.MutationObserver(() => {});
    const watch = () => mo.observe(D, { childList: true, subtree: true, characterData: true, characterDataOldValue: true, attributes: true, attributeOldValue: true });

    /** Компонент функциясы шақырылды. */
    function begin(f) {
      if (full) return;
      if (!draft.open) openDraft();
      const a = instOf(f), prev = draft.calls.length ? draft.calls[draft.calls.length - 1] : null;
      call = { a, f, strict, again: !!(prev && prev.a === a && !strict), t: typeInfo(fnOf(f)), hooks: [], wait: false };
      a.calls++;
      draft.calls.push(call);
    }
    function openDraft() {   // бет әлі өзгерген жоқ: енгізілген мәтіндердің осы сәттегі күйі керек
      draft.open = true;
      const moved = mo.takeRecords().some((r) => !/^data-wd/.test(r.attributeName || ""));
      if (!commits) return;
      draft.before = typed();
      if (slow < 3 && (moved || D.querySelector("input,textarea,select,details"))) draft.html = shoot();
    }

    // ---------------------------------------------------------------- хуктар: React-тің өз диспетчері, біз тек жазып отырамыз
    const wraps = new WeakMap(), mine = new WeakSet(), setters = new WeakMap(), reducers = new WeakMap();
    const STATE = { state: 1, reducer: 1, optimistic: 1, action: 1, store: 1, deferred: 1, transition: 1 };
    const EFFECT = { effect: 1, layout: 1, insertion: 1 };
    const idle = (d) => d.useState === d.useEffect;
    function wrapDispatcher(d) {
      let w = wraps.get(d);
      if (w) return w;
      w = {};
      for (const k of Object.keys(d)) {
        const f = d[k], kind = HOOK[k];
        w[k] = typeof f !== "function" || !kind ? f : function (...a) {
          if (inner || !call || full || broken) return f.apply(d, a);
          const c = call, h = c.hooks.length, rec = { k: kind, v: undefined };
          c.hooks.push(rec);
          safe(() => before(c, h, rec, a));
          inner++;
          let out;
          try { out = f.apply(d, a); } catch (e) { rec.wait = c.wait = !(e instanceof W.Error) || /Suspense Exception/.test(e.message); throw e; } finally { inner--; }
          const r = safe(() => after(c, h, rec, a, out));
          return r === undefined ? out : r.out;
        };
      }
      wraps.set(d, w);
      mine.add(w);
      return w;
    }
    function before(c, h, rec, a) {
      const s = c.t.sites[h];
      if (!s || s.k !== rec.k) {   // хуктың кодтағы орны: бір компонент түріне бір-ақ рет
        const p = here();
        c.t.sites[h] = { k: rec.k, p };
        if (!c.t.def && p.length) c.t.def = p[p.length - 1].slice(1, 3);
        tell(c.t);
      }
      if (EFFECT[rec.k]) { rec.deps = Array.isArray(a[1]) ? a[1] : null; if (typeof a[0] === "function") a[0] = effect(a[0], c, h, rec); } else if (rec.k === "memo" || rec.k === "callback") rec.deps = Array.isArray(a[1]) ? a[1] : null; else if (rec.k === "handle") rec.deps = Array.isArray(a[2]) ? a[2] : null;
      if (rec.k === "reducer" && typeof a[0] === "function") a[0] = reducer(a[0]);
      if (rec.k === "context") rec.ctx = ctxInfo(a[0]);
      if (rec.k === "use" && a[0] && typeof a[0].then !== "function") rec.ctx = ctxInfo(a[0]);
    }
    function after(c, h, rec, a, out) {
      const pair = Array.isArray(out) && STATE[rec.k];
      rec.v = pair ? out[0] : rec.k === "ref" ? out && out.current : rec.k === "debug" ? a[0] : out;
      if (rec.k === "ref") rec.ref = out;
      if (rec.k === "state" || rec.k === "reducer" || rec.k === "optimistic" || rec.k === "action") {
        const s = setter(out[1], c.a, h, rec.k);
        if (!strict || s.info.val === undefined) { s.info.val = rec.v; s.info.next = rec.v; s.info.sig = sig(rec.v); s.info.show = P(rec.v); }
        const list = out.slice();
        list[1] = s;
        return { out: list };
      }
      return undefined;
    }

    // ---------------------------------------------------------------- setState: кім, қай жолда, қандай мәннен қандай мәнге
    function setter(native, a, h, kind) {
      let s = setters.get(native);
      if (s) { if (s.info.a !== a || s.info.h !== h) Object.assign(s.info, { a, h }); return s; }
      const info = { a, h, kind, val: undefined, next: undefined, sig: "", show: null };
      s = function (...x) {
        if (full || broken) return native(...x);
        if (blocked && fx) return undefined;
        const u = safe(() => note(info, x));
        inner++;
        try { return native(...x); } finally { inner--; if (u) safe(() => judge(u, info)); }
      };
      try { Object.defineProperty(s, "name", { value: native.name }); } catch (e) { /* аты маңызды емес */ }
      s.info = info;
      setters.set(native, s);
      return s;
    }
    function note(info, x) {
      const u = { i: info.a.id, h: info.h, by: trigger(), at: null, fn: 0, from: null, to: null, same: 0, mut: 0 }, p = here();
      if (p.length) u.at = p[0].slice(1, 3);
      if (T() && T().T) u.tr = 1;
      if (info.kind === "reducer" || info.kind === "action") { u.act = P(x[0]); u.red = 1; } else if (typeof x[0] === "function") {
        const fn = x[0];
        u.fn = 1;
        x[0] = (prev) => { const s0 = sig(prev), p0 = P(prev), next = fn(prev); safe(() => { u.from = p0; u.to = P(next); u.same = +Object.is(prev, next); if (u.same && sig(next) !== s0) u.mut = 1; info.next = next; }); return next; };
      } else {
        const same = Object.is(info.next, x[0]), v = x[0];
        u.same = +same;
        if (same && v !== null && typeof v === "object" && Object.is(info.val, v) && info.sig && sig(v) !== info.sig) u.mut = 1;   // нысан сол, іші өзгерген
        u.from = u.mut ? info.show : P(info.next);
        u.to = P(v);
        info.next = v;
      }
      draft.ups.push(u);
      return u;
    }
    /** Мән өзгермеген болса, React ештеңе салмауы мүмкін: оны да көрсету керек. */
    function judge(u) {
      if (!u.same || call) return;
      noops.push(u);
      if (noops.length > 1) return;
      const n = commits, c = draft.calls.length;
      const ch = new W.MessageChannel();
      ch.port1.onmessage = () => { ch.port1.close(); const list = noops; noops = []; if (commits !== n || draft.calls.length !== c || full || draft.ups.some((x) => !x.same)) return; safe(() => still(list)); };
      ch.port2.postMessage(0);
    }
    /** Ештеңе салынбаған сәт: setState сол баяғы мәнмен шақырылды. */
    function still(list) {
      flush();
      draft.ups = draft.ups.filter((u) => !list.includes(u));
      const seen = list.some((u) => u.mut || u.by.k === "event");   // эффект пен таймердің бос әрекеті жеке сәт болмайды
      post(seen ? { t: "still", ups: list, html: once(shoot()), size: size() } : { t: "quiet", n: commits, ups: list });
    }
    function reducer(fn) {
      let r = reducers.get(fn);
      if (!r) { r = function (state, action) { const s0 = P(state), g = sig(state), next = fn(state, action); safe(() => { const u = draft.ups.find((x) => x.red && !x.seen && x.act[1] === P(action)[1]); if (u) { u.seen = 1; u.from = s0; u.to = P(next); u.same = +Object.is(state, next); if (u.same && sig(next) !== g) u.mut = 1; } }); return next; }; reducers.set(fn, r); }
      return r;
    }

    // ---------------------------------------------------------------- эффектілер: тазалау мен орнатудың шын реті
    function effect(fn, c, h, rec) {
      const log = (p, again) => {
        const e = { p, i: c.a.id, h, k: rec.k, s: again ? 1 : 0 };
        if (!last || (strict ? draft.open : rec.k !== "effect")) draft.fx.push(e); else if (last.done) post({ t: "fx", n: last.m.n, fx: [e] }); else last.m.fx.push(e);
      };
      return function () {
        const was = fx;
        safe(() => log("set", strict));
        fx = { i: c.a.id, h, k: rec.k };
        let out;
        try { out = fn.apply(this, arguments); } finally { fx = was; }
        if (typeof out !== "function") return out;
        rec.clean = true;
        return function () {
          const w = fx;
          safe(() => log("clean", strict));
          fx = { i: c.a.id, h, k: rec.k, clean: 1 };
          try { return out.apply(this, arguments); } finally { fx = w; }
        };
      };
    }

    // ---------------------------------------------------------------- React-пен байланыс
    let R = null, raw = null;
    const T = () => (R ? R.currentDispatcherRef : null);
    const hook = {
      renderers: new Map(), supportsFiber: true, isDisabled: false, checkDCE() {}, onCommitFiberUnmount() {},
      inject(r) {
        R = r;
        hook.renderers.set(1, r);
        const slot = r.currentDispatcherRef;
        raw = slot.H;
        Object.defineProperty(slot, "H", {
          configurable: true, enumerable: true,
          get() { return raw && call && !inner && !full && !mine.has(raw) && !idle(raw) ? wrapDispatcher(raw) : raw; },
          set(v) {
            raw = v;
            if (!v || mine.has(v)) return;
            if (idle(v)) { if (!inner) call = null; return; }
            if (inner) return;
            const f = r.getCurrentFiber();
            if (f && COMP[f.tag]) safe(() => begin(f));
          },
        });
        return 1;
      },
      setStrictMode(id, on) { strict = on; },
      onScheduleFiberRoot() { rootHit = true; },
      onCommitFiberRoot(id, root, pr, err) { call = null; safe(() => commit(root, err)); },
      onPostCommitFiberRoot() { if (last && !last.done) safe(flush); },
    };
    Object.defineProperty(W, "__REACT_DEVTOOLS_GLOBAL_HOOK__", { value: hook, configurable: true, enumerable: false });

    // ---------------------------------------------------------------- беттің суреті: скриптсіз HTML, өрістердегі мәнімен бірге
    const inert = D.implementation.createHTMLDocument("");
    const FIELD = "input,textarea,select,option,canvas,details";
    let shot = "";
    function shoot() {
      const live = D.documentElement, copy = inert.importNode(live, true), a = live.querySelectorAll(FIELD), b = copy.querySelectorAll(FIELD);
      a.forEach((x, i) => {
        const y = b[i], t = x.localName;
        if (!y) return;
        if (t === "input") { if (/^(checkbox|radio)$/.test(x.type)) { if (x.checked) setA.call(y, "checked", ""); else delA.call(y, "checked"); } else if (x.type !== "file") setA.call(y, "value", x.value); } else if (t === "textarea") y.textContent = x.value; else if (t === "option") { if (x.selected) setA.call(y, "selected", ""); else delA.call(y, "selected"); } else if (t === "canvas") { try { const im = inert.createElement("img"); setA.call(im, "src", x.toDataURL()); setA.call(im, "width", x.width); setA.call(im, "height", x.height); y.replaceWith(im); } catch (e) { /* оқылмайтын сурет */ } }
      });
      copy.querySelectorAll("script").forEach((x) => x.remove());
      copy.querySelectorAll("*").forEach((x) => { for (const t of [...x.attributes]) if (/^on/i.test(t.name) || (/^(href|src|action|formaction)$/i.test(t.name) && /^\s*javascript:/i.test(t.value))) delA.call(x, t.name); });
      const h = nHtml.call(copy);
      return h.length > MAX.html ? null : h;
    }
    const once = (h) => { if (h === shot) return 1; shot = h; return h; };   // бұрынғыдай болса, қайта жібермейміз
    const size = () => { const h = D.documentElement, b = D.body; return { w: W.innerWidth, h: W.innerHeight, x: Math.round(W.scrollX), y: Math.round(W.scrollY), full: b ? Math.ceil(Math.max(box.call(b).bottom + W.scrollY + (parseFloat(getComputedStyle(b).marginBottom) || 0), h.scrollHeight > h.clientHeight ? h.scrollHeight : 0)) : 0 }; };

    // ---------------------------------------------------------------- тізім: динамикалық массивтен шыққан балалар
    const lists = new Map();   // тізімнің иесі -> [{ a, nodes }]
    function tops(f, out) {   // компоненттің беттегі ең үстіңгі түйіндері
      if (f.tag === 5 || f.tag === 26 || f.tag === 27 || f.tag === 6) { if (f.stateNode) out.push(f.stateNode); return out; }
      if (f.tag === 4 || (f.tag === 22 && f.memoizedState !== null)) return out;
      for (let c = f.child; c; c = c.sibling) tops(c, out);
      return out;
    }
    /** Компоненттің беттегі орны. Портал арқылы басқа жерге салынса, сол жері. */
    function place(f) { const n = tops(f, []); if (n.length) return area(n); const p = []; (function look(x) { for (let c = x.child; c; c = c.sibling) if (c.tag === 4) for (let k = c.child; k; k = k.sibling) tops(k, p); else look(c); })(f); return p.length ? area(p) : null; }
    function area(nodes) {
      let q = null;
      for (const n of nodes) {
        let r;
        if (n.nodeType === 3) { const g = D.createRange(); g.selectNodeContents(n); r = g.getBoundingClientRect(); } else { r = box.call(n); if (!r.width && !r.height && n.firstElementChild && getComputedStyle(n).display === "contents") { const s = area([...n.childNodes].filter((x) => x.nodeType === 1 || x.nodeType === 3)); if (s) r = { left: s[0], top: s[1], right: s[0] + s[2], bottom: s[1] + s[3], width: s[2], height: s[3] }; } }
        if (!r || (!r.width && !r.height)) continue;
        q = q ? [Math.min(q[0], r.left), Math.min(q[1], r.top), Math.max(q[2], r.right), Math.max(q[3], r.bottom)] : [r.left, r.top, r.right, r.bottom];
      }
      return q ? cut({ left: q[0], top: q[1], width: q[2] - q[0], height: q[3] - q[1] }) : null;
    }
    const FORM = "input,textarea,select";
    function values(nodes) {   // адам енгізген мән: React-тің state-інде емес, DOM түйінінің өзінде тұрады
      const out = [];
      for (const n of nodes) {
        if (n.nodeType !== 1) continue;
        for (const x of [...(n.matches(FORM) ? [n] : []), ...n.querySelectorAll(FORM)]) {
          if (/^(checkbox|radio)$/.test(x.type)) out.push(["c", x.checked ? 1 : 0]); else if (!/^(hidden|submit|button|reset|image|file|password)$/.test(x.type)) out.push(["v", short(x.value, 24)]);
        }
      }
      return out.slice(0, 4);
    }
    function label(nodes) {
      let s = "", all = "";
      for (const n of nodes) {
        if (n.nodeType === 3) { s += n.data + " "; continue; }
        const w = D.createTreeWalker(n, 4);
        for (let t; (t = w.nextNode()) && s.length < 80;) { all += t.data + " "; const p = t.parentElement.closest("button,a,select,textarea,option"); if (!p || !n.contains(p) || p === n) s += t.data + " "; }
      }
      return short(s.trim() ? s : all, 28);
    }
    const typed = () => { const o = {}; lists.forEach((l, id) => { o[id] = l.map((x) => values(x.nodes)); }); return o; };
    /** Массивтен шыққан балалар ма? Кодта қатар жазылған тегтердің массивін React қатырып қояды (freeze), map() нәтижесін қатырмайды. */
    function dynamic(f) {
      if (!f.child) return false;
      const p = f.tag === 7 ? f.memoizedProps : f.memoizedProps && typeof f.memoizedProps === "object" ? own(f.memoizedProps, "children") : null;
      if (Array.isArray(p) && (f.tag === 7 || f.tag === 5 || f.tag === 27 || f.tag === 10)) return !Object.isFrozen(p);
      return !!(COMP[f.tag] && f.child.sibling && f.child.key !== null);
    }

    // ---------------------------------------------------------------- бекіту: ағашты оқып, не болғанын есептейміз
    let tree = new Map(), wide = new Map();
    const kindOf = (f) => (COMP[f.tag] ? "fn" : f.tag === 10 ? "ctx" : f.tag === 13 || f.tag === 31 ? "wait" : "");
    const segOf = (f) => { const n = f.tag === 5 || f.tag === 27 || f.tag === 26 ? f.type : COMP[f.tag] ? "" : f.tag === 7 ? "" : String(f.tag); return [n, f.key, f.index]; };
    /** Компонент неге салынды: әр себеп жеке жазылады. */
    function reasons(a, f, c, owner) {
      const why = [], old = a.props, p = f.memoizedProps;
      a.hooks.forEach((x, h) => {
        const y = c.hooks[h];
        if (!y || y.k !== x.k || Object.is(x.v, y.v)) return;
        if (STATE[x.k]) why.push(Object.assign({ k: x.k === "store" ? "store" : "state", h }, diff(x.v, x.sig, y.v), { from: x.p || P(x.v) }));
        else if (x.ctx) why.push(Object.assign({ k: "context", h, c: x.ctx.id }, diff(x.v, x.sig, y.v), { from: x.p || P(x.v) }));
      });
      if (old && old !== p) {
        const ks = new Set([...Object.keys(old), ...Object.keys(p)]), ch = [];
        ks.forEach((k) => { const u = own(old, k), v = own(p, k); if (!Object.is(u, v)) ch.push(Object.assign({ n: k }, diff(u, a.psig ? a.psig[k] : null, v), { from: (a.pshow && a.pshow[k]) || P(u) })); });
        if (ch.length) why.push({ k: "props", ch: ch.slice(0, MAX.keys) });
        if (owner) why.push({ k: "parent", i: owner.id });
      }
      if (draft.ups.some((u) => u.i === a.id) && !why.some((w) => w.k === "state" || w.k === "store")) why.push({ k: "asked" });
      if (c.wait || draft.calls.some((x) => x.a === a && x.wait)) why.push({ k: "wait" });
      return why;
    }
    const depsOf = (rec, old) => {   // тәуелділік: қайсысы өзгерді
      if (!rec.deps) return { d: null, run: 1 };
      const d = rec.deps.slice(0, 12).map(P);
      if (!old || !old.deps) return { d, run: 1, first: 1 };
      const ch = [];
      rec.deps.forEach((v, i) => { if (!Object.is(v, old.deps[i])) ch.push([i, old.dshow ? old.dshow[i] : null, sig(v) === (old.dsig || [])[i] && v !== null && /^(object|function)$/.test(typeof v) ? 1 : 0]); });
      return ch.length ? { d, run: 1, ch } : { d, run: 0 };
    };
    function commit(root, err) {
      flush();
      if (full) return;
      const t0 = now();
      if (!draft.open) { draft.open = true; draft.before = commits ? typed() : null; }
      const recs = mo.takeRecords(), was = tree, seen = new Map(), out = [], data = {}, found = [], calls = new Map(), rects = {}, born = [], klass = [];
      commits++;
      for (const c of draft.calls) { const o = calls.get(c.a) || { n: 0, s: 0, list: [] }; o.n++; if (c.strict) o.s++; o.list.push(c); calls.set(c.a, o); }
      let hidden = 0, total = 0;
      const rootId = instOf(root.current).id;
      function visit(f, up, depth, upInst, live, wrap, pass) {
        const kind = kindOf(f), a = instOf(f);
        a.up = upInst;
        a.seg = segOf(f);
        if (wrap) { a.seg = [a.seg[0], wrap.key, wrap.index]; a.up = instOf(wrap).up; }
        let me = up, alive = live, d = depth, node = null;
        if (f.tag === 14) { visit(f.child, up, depth, a, live, f, pass); return; }
        if (kind) {
          total++;
          seen.set(a, 1);
          node = { i: a.id, p: up, d: depth, k: kind, root: rootId };
          if (hidden) node.hid = 1;
          const key = wrap ? wrap.key : f.key;
          if (key !== null) node.key = key;
          if (kind === "fn") { alive = component(f, a, node, wrap, live, pass, out.length < MAX.nodes); pass = null; } else {
            if (kind === "ctx") { const c = f.type && f.type._context ? f.type._context : f.type, v = own(f.memoizedProps, "value"); node.c = ctxInfo(c).id; node.v = P(v); if (a.born && !Object.is(a.val, v)) { node.ch = 1; node.from = a.show; if (sig(v) === a.sig && v !== null && typeof v === "object") node.same = 1; } a.val = v; a.show = node.v; a.sig = sig(v); }
            if (kind === "wait") node.s = f.memoizedState !== null ? "wait" : "";
            if (!a.born) { a.born = commits; node.new = 1; }
          }
          if (out.length < MAX.nodes) out.push(node);
          me = a.id;
          d = depth + 1;
        } else if (!a.born) a.born = commits;
        if (kind !== "fn") {   // дәл сол элемент қайта берілсе, React оның ішіне кірмейді
          if (live && a.fiber && a.fiber !== f && a.props === f.memoizedProps) pass = f._debugOwner ? instOf(f._debugOwner) : live;
          a.props = f.memoizedProps;
        }
        a.fiber = f;
        if (dynamic(f)) found.push([f, a, up]);
        const hide = f.tag === 22 && f.memoizedState !== null;
        if (hide) hidden++;
        for (let c = f.child; c; c = c.sibling) visit(c, me, d, a, alive, null, pass);
        if (hide) hidden--;
        if (kind === "fn" && a.shown === commits && !hidden) { const r = place(f); if (r) rects[a.id] = r; }
      }
      function component(f, a, node, wrap, live, pass, rich) {
        const fn = fnOf(f), t = typeInfo(fn), C = calls.get(a), outer = wrap || f, memo = f.tag === 15 || !!wrap;
        if (rich) a.shown = commits;
        node.t = t.id;
        if (memo) node.m = wrap && wrap.type.compare ? 2 : 1;
        if (f.mode & 8) node.strict = 1;
        const src = wrap || f, o = src._debugOwner ? instOf(src._debugOwner) : null;
        if (o) node.o = o.id;
        const isNew = !a.born, moved = a.outer !== outer;
        let s = "", c = C ? C.list[C.list.length - 1] : null;
        if (f.tag === 1) {   // класс компоненті: шақыруын React белгісінен білеміз
          if (isNew || (a.fiber !== f && f.flags & 1)) { c = { hooks: [], wait: false }; const n = f.mode & 8 ? 2 : 1; a.calls += n; node.cc = n; klass.push([t.id, a.id, n, n - 1, 0, 0]); }
          node.cls = 1;
        }
        if (isNew) { s = "mount"; a.born = commits; a.renders++; born.push(a); if (rich && src._debugStack) { const p = trace(src._debugStack.stack); if (p.length) a.at = p[0].slice(1, 3); } } else if (c) { s = f === a.fiber ? "lost" : f.tag === 1 || f.flags & 1 ? "render" : "check"; if (s === "render") a.renders++; } else if (live && moved || pass) s = "skip";
        if (s) node.s = s;
        if (C) { node.cc = C.n; if (C.s) node.sc = C.s; }
        node.c = a.calls;
        node.r = a.renders;
        node.b = a.born;
        if (a.at) node.at = a.at;
        const own1 = o && calls.has(o) ? o : null;
        let up = own1;
        if (!up && live) up = live;
        if (!rich) { if (s === "mount" || s === "render") a.hooks = c.hooks; } else if (s === "render") node.why = f.tag === 1 ? classWhy(a, f, up) : reasons(a, f, c, up);
        else if (s === "check" || s === "lost") node.why = draft.ups.some((u) => u.i === a.id) ? [{ k: "asked" }] : [];
        else if (s === "skip") node.why = [memo && moved && !pass && o && calls.has(o) && !cached(o, calls.get(o), outer.elementType) ? { k: "memo", n: Object.keys(f.memoizedProps || {}).length } : { k: "same", i: o ? o.id : 0 }];
        if (rich && (s === "mount" || s === "render" || s === "check")) {
          const p = f.memoizedProps || {}, hooks = (c.hooks.length || s !== "check" ? c.hooks : []).map((x, h) => {
            const old = a.hooks[h] && a.hooks[h].k === x.k ? a.hooks[h] : null, q = { k: x.k, v: EFFECT[x.k] ? null : P(x.v) };
            if (x.ctx) q.c = x.ctx.id;
            if (x.deps !== undefined) Object.assign(q, depsOf(x, s === "mount" ? null : old));
            if (x.k === "memo" || x.k === "callback") q.kept = old && Object.is(old.v, x.v) ? 1 : 0;
            x.sig = EFFECT[x.k] ? "" : sig(x.v);
            x.p = q.v;
            if (x.deps) { x.dshow = q.d; x.dsig = x.deps.slice(0, 12).map(sig); }
            return q;
          });
          const props = {};
          a.psig = {};
          a.pshow = {};
          Object.keys(p).slice(0, MAX.keys).forEach((k) => { const v = own(p, k); props[k] = a.pshow[k] = P(v); a.psig[k] = sig(v); });
          data[a.id] = { props, hooks };
          if (f.tag === 1) data[a.id].state = f.memoizedState ? Object.fromEntries(Object.keys(f.memoizedState).slice(0, MAX.keys).map((k) => [k, P(own(f.memoizedState, k))])) : null;
          if (c.hooks.length || s !== "check") a.hooks = c.hooks;
          a.state = f.memoizedState;
          a.stateShow = data[a.id].state;
        }
        a.props = f.memoizedProps;
        a.outer = outer;
        a.t = t;
        a.key = node.key;
        return s === "mount" || s === "render" ? a : null;
      }
      /** Иесі салынғанымен, элементтің өзін useMemo сақтап қалған ба. */
      function cached(o, C, type) {
        const has = (v, d) => (Array.isArray(v) ? v.slice(0, 50).some((x) => has(x, d)) : isEl(v) && (v.type === type || (d > 0 && v.props && has(own(v.props, "children"), d - 1))));
        return C.list[C.list.length - 1].hooks.some((x, h) => x.k === "memo" && x.v && typeof x.v === "object" && (o.hooks[h] === x || (o.hooks[h] && Object.is(o.hooks[h].v, x.v))) && has(x.v, 4));
      }
      function classWhy(a, f, up) {
        const why = [], x = a.state || {}, y = f.memoizedState || {};
        if (x !== y) new Set([...Object.keys(x), ...Object.keys(y)]).forEach((k) => { if (!Object.is(x[k], y[k])) why.push({ k: "state", n: k, from: (a.stateShow || {})[k] || P(x[k]), to: P(y[k]) }); });
        const c = { hooks: [], wait: false }, h = a.hooks;
        a.hooks = [];
        why.push(...reasons(a, f, c, up).filter((x) => x.k !== "asked"));
        a.hooks = h;
        return why;
      }
      const first = root.current.child;
      for (let c = first; c; c = c.sibling) visit(c, 0, 0, null, rootHit ? instOf(root.current) : null, null, null);
      tree = new Map([...was].filter(([a, r]) => r !== rootId).concat([...seen].map(([a]) => [a, rootId])));
      // жоғалған даналар және олардың орнына келгендер
      const gone = [];
      if (born.length > 300) born.length = 300;
      was.forEach((r, a) => {
        if (r !== rootId || seen.has(a) || !a.t || gone.length >= 120) return;
        const g = { i: a.id, t: a.t.id }, near = born.filter((b) => !b.pair && (b.t === a.t || b.t.src === a.t.src));
        if (a.key !== undefined) g.key = a.key;
        let best = null, why = null;
        for (const b of near) { const w = path(a, b); if (!best || w.rank < why.rank) { best = b; why = w; } }
        if (best) { best.pair = a; g.re = best.id; g.why = why; }
        gone.push(g);
      });
      born.forEach((b) => { b.pair = null; });
      const list = found.slice(0, 12).map(([f, a, up]) => listOf(f, a, up));
      for (const id of [...lists.keys()]) if (!found.some((x) => x[1].id === id)) lists.delete(id);
      const html = slow < 3 ? shoot() : null, sz = size();
      const before = draft.html ? once(draft.html) : 0;
      const m = {
        t: "commit", n: commits, root: rootId, first: commits === 1 ? 1 : 0, err: err ? 1 : 0, rootHit: rootHit ? 1 : 0, ups: draft.ups.map((u) => Object.assign({}, u)), nodes: out, total, data, types: newTypes, ctx: newCtx, gone,
        calls: tally(draft.calls).concat(klass), lists: list, dom: changes(recs), html: once(html), before, size: sz, rects, fx: draft.fx, lite: slow >= 3 ? 1 : 0,
      };
      newTypes = {};
      newCtx = {};
      rootHit = false;
      const loop = draft.ups.length > 0 && draft.ups.every((u) => u.by.k === "effect");
      streak = loop ? streak + 1 : 0;
      draft = fresh();
      last = { m, done: false };
      soon(() => { if (last && last.m === m && !last.done) safe(flush); }, 150);
      if (slow < 3) slow = now() - t0 > MAX.slow ? slow + 1 : 0;   // бет тым ауыр болса, суретін түсіруді тоқтатамыз
      if (streak >= MAX.storm && !blocked) { blocked = m.ups[0]; post({ t: "storm", i: blocked.i, h: blocked.h, by: blocked.by, n: streak }); }
      if (commits >= MAX.commits) { full = true; soon(() => { safe(flush); post({ t: "full", n: commits }); }, 200); }
    }
    /** Функциялардың нағыз шақырылу саны: [компонент түрі, дана, рет, StrictMode қайталауы, бір салудағы қайталау, күтіп тоқтағаны]. */
    function tally(list) {
      const by = new Map();
      for (const c of list) { let r = by.get(c.a); if (!r) by.set(c.a, (r = [c.t.id, c.a.id, 0, 0, 0, 0])); r[2]++; if (c.strict) r[3]++; if (c.again) r[4]++; if (c.wait) r[5]++; }
      return [...by.values()].slice(0, MAX.calls);
    }
    function flush() { if (last && !last.done) { last.done = true; post(last.m); } }
    /** Екі дананың жолын салыстыру: React оны неге «басқа» деп санады. */
    function path(a, b) {
      if (b.t !== a.t) return { k: "nested", rank: 3 };   // функция мәтіні сол, бірақ өзі жаңа: компонент басқа компоненттің ішінде жазылған
      let x = a, y = b, w = { k: "place", rank: 2 };
      for (let i = 0; x && y && i < 200; i++, x = x.up, y = y.up) {
        if (x === y) break;
        const s = x.seg, r = y.seg;
        if (!s || !r) break;
        if (s[1] !== r[1]) w = { k: "key", from: s[1], to: r[1], rank: 1 }; else if (s[0] !== r[0]) w = { k: "tag", from: s[0], to: r[0], rank: 1 }; else if (s[2] !== r[2]) w = { k: "index", from: s[2], to: r[2], rank: 2 };
      }
      return w;
    }
    function listOf(f, a, up) {
      const items = [], keep = [];
      let n = 0, keys = 0, nums2 = 0;
      for (let c = f.child; c; c = c.sibling) {
        n++;
        if (c.key !== null) { keys++; if (c.key === String(c.index)) nums2++; }
        if (items.length >= MAX.items) continue;
        const nodes = tops(c, []), x = c.tag === 14 ? c.child : c;
        keep.push({ a: instOf(x), nodes });
        items.push({ i: instOf(x).id, key: c.key, x: c.index, n: typeof c.type === "string" ? c.type : nameOf(c.type), fn: COMP[x.tag] ? 1 : 0, s: label(nodes), v: values(nodes), r: area(nodes) });
      }
      const old = draft.before && draft.before[a.id];
      lists.set(a.id, keep);
      let host = f;
      while (host && host.tag !== 5 && host.tag !== 27 && host.tag !== 3) host = host.return;
      return { p: a.id, up, g: host && host.type ? host.type : "", items, n, keys: !keys ? "none" : keys < n ? "some" : nums2 === n ? "index" : "own", was: old || null };
    }
    /** Беттегі нағыз өзгеріс: React неше түйінге тиді. */
    function changes(recs) {
      const add = new Set(), del = new Set(), txt = [], at = new Map();
      for (const r of recs) {
        if (r.type === "childList") { r.addedNodes.forEach((x) => add.add(x)); r.removedNodes.forEach((x) => del.add(x)); } else if (r.type === "characterData") { if (r.oldValue !== r.target.data) txt.push([short(r.oldValue, 40), short(r.target.data, 40)]); } else if (!/^data-wd/.test(r.attributeName)) at.set(r.target.localName + " " + r.attributeName, 1);
      }
      let a = 0, d = 0, m = 0, tx = 0;
      add.forEach((x) => { if (del.has(x)) { if (x.isConnected) m++; } else if (x.isConnected) { if (x.nodeType === 3 && del.size) tx++; else a++; } });
      del.forEach((x) => { if (!add.has(x) && !x.isConnected) { if (x.nodeType === 3 && tx) return; d++; } });
      const spots = new Set(), rs = [];
      add.forEach((x) => { if (x.isConnected) spots.add(x.nodeType === 1 ? x : x.parentElement); });
      recs.forEach((r) => { if (r.type === "characterData" ? r.oldValue !== r.target.data : r.type === "attributes" && !/^data-wd/.test(r.attributeName)) spots.add(r.type === "attributes" ? r.target : r.target.parentElement); });
      for (const x of spots) { if (rs.length >= 24) break; if (x && x.isConnected && x !== D.documentElement && x !== D.body) { const q = box.call(x); if (q.width && q.height) rs.push(cut(q)); } }
      return { add: a, del: d, move: m, text: txt.slice(0, 12), nt: txt.length + tx, attr: [...at.keys()].slice(0, 12), na: at.size, r: rs };
    }

    // ---------------------------------------------------------------- беттегі орындар, нұсқау, өзі басып көрсету
    let asked = 0;
    const places = () => {   // айналдырғанда не өлшем өзгергенде
      if (asked) return;
      asked = raf(() => { asked = 0; safe(() => { const r = {}; tree.forEach((_, a) => { if (a.t && a.fiber && a.shown) { const q = place(a.fiber); if (q) r[a.id] = q; } }); post({ t: "rects", r, size: size() }); }); });
    };
    W.addEventListener("scroll", places, { capture: true, passive: true });
    W.addEventListener("resize", places);
    D.addEventListener("load", places, true);
    D.addEventListener("transitionend", places, true);
    let fiberKey = "", pick = false, overId = 0;
    function owner(node) {   // нүктедегі ең ішкі компонент
      for (let n = node; n; n = n.parentNode) {
        if (!fiberKey || !(fiberKey in n)) fiberKey = Object.keys(n).find((k) => k.startsWith("__reactFiber$")) || fiberKey;
        let f = fiberKey && n[fiberKey];
        for (; f; f = f.return) if (COMP[f.tag]) { const a = insts.get(f) || (f.alternate && insts.get(f.alternate)); return a ? a.id : 0; }
      }
      return 0;
    }
    W.addEventListener("pointermove", (e) => { if (!pick) return; const i = safe(() => owner(e.target)) || 0; if (i !== overId) { overId = i; post({ t: "over", i }); } }, true);
    D.addEventListener("pointerleave", () => { if (pick && overId) { overId = 0; post({ t: "over", i: 0 }); } });
    for (const k of ["click", "pointerdown", "mousedown", "pointerup", "mouseup", "touchstart", "touchend"]) W.addEventListener(k, (e) => {
      if (!pick) return;
      e.stopImmediatePropagation();
      if (k === "click") { e.preventDefault(); post({ t: "pick", i: safe(() => owner(e.target)) || 0 }); } else if (k === "mousedown") e.preventDefault();
    }, { capture: true, passive: false });
    const find = (s) => { const [q, n] = String(s).split(/\s*@\s*/); return D.querySelectorAll(q)[+n || 0] || null; };
    async function act(m) {   // мысалдағы әрекет: элементті көрсетеді, сосын адам сияқты басады не жазады
      const el = find(m.sel);
      if (!el) return post({ t: "acted", id: m.id, ok: 0 });
      if (el.scrollIntoView) { const r = box.call(el); if (r.top < 0 || r.bottom > W.innerHeight) el.scrollIntoView({ block: "center" }); }
      post({ t: "aim", id: m.id, r: cut(box.call(el)) });
      await new Promise((r) => soon(r, m.ms === undefined ? 620 : m.ms));
      if (!el.isConnected) return post({ t: "acted", id: m.id, ok: 0 });
      if (m.do === "type") {
        const set = Object.getOwnPropertyDescriptor(el.localName === "textarea" ? W.HTMLTextAreaElement.prototype : W.HTMLInputElement.prototype, "value").set;
        for (const ch of m.text) { set.call(el, el.value + ch); el.dispatchEvent(new W.InputEvent("input", { bubbles: true, data: ch, inputType: "insertText" })); await new Promise((r) => soon(r, m.ms === 0 ? 0 : 70)); }
      } else if (m.do === "select") { const set = Object.getOwnPropertyDescriptor(W.HTMLSelectElement.prototype, "value").set; set.call(el, m.text); el.dispatchEvent(new W.Event("change", { bubbles: true })); } else el.click();
      soon(() => post({ t: "acted", id: m.id, ok: 1 }), 0);
      return undefined;
    }
    api.on((m) => {
      if (m.t === "act") act(m); else if (m.t === "pick") { pick = !!m.on; overId = 0; D.documentElement.style.cursor = pick ? "crosshair" : ""; } else if (m.t === "rects") places(); else if (m.t === "shot") post({ t: "shot", html: safe(shoot), size: size() });
    });

    // ---------------------------------------------------------------- қателер мен дайындық
    W.addEventListener("error", (e) => {
      if (e.target && e.target !== W && e.target.nodeType) return;
      const x = e.error;
      if (x && x.wd === "stop") { post({ t: "dead" }); return; }
      const p = x && x.stack ? trace(x.stack) : [];
      safe(flush);
      post({ t: "err", s: x instanceof W.Error ? (x.name || "Error") + ": " + x.message : String(e.message || x), at: p.length ? p[0].slice(1, 3) : files.has(e.filename) ? [files.get(e.filename), e.lineno] : null, n: commits });
    }, true);
    W.addEventListener("unhandledrejection", (e) => { const x = e.reason; const p = x && x.stack ? trace(x.stack) : []; post({ t: "err", s: x instanceof W.Error ? (x.name || "Error") + ": " + x.message : String(x), at: p.length ? p[0].slice(1, 3) : null, n: commits, async: 1 }); });
    D.addEventListener("readystatechange", () => {
      if (D.readyState !== "interactive") return;
      W.Blob = nBlob;
      W.URL.createObjectURL = nUrl;
      safe(() => {
        const N = W.AO17RE && W.AO17RE.React, M = N && (N.default || N);   // default - өзгертуге болатын нысан, қалғаны одан оқылады
        if (!M) { post({ t: "none" }); return; }
        const site = (k, keep) => { const f = M[k]; M[k] = function (...a) { const r = f.apply(this, a); safe(() => { const p = here(); if (p.length) keep(r, p[0].slice(1, 3), a); }); return r; }; };
        site("createContext", (c, at) => { ctxs.set(c, { id: ++cseq, n: "", at }); });
        const inside = (r, at, a) => { if (typeof a[0] === "function" && !a[0].name) names.set(a[0], at); };
        site("memo", inside);
        site("forwardRef", inside);
        const C = M.Component && M.Component.prototype;
        if (C) for (const k of ["setState", "forceUpdate"]) { const f = C[k]; C[k] = function (...a) { if (!full) safe(() => { const g = this._reactInternals, p = here(); if (g) draft.ups.push({ i: instOf(g).id, h: -1, by: trigger(), at: p.length ? p[0].slice(1, 3) : null, fn: 0, from: null, to: a[0] && typeof a[0] === "object" ? P(a[0]) : null, same: 0, mut: 0 }); }); return f.apply(this, a); }; }
      });
      watch();
      if (W.ResizeObserver && D.body) new W.ResizeObserver(places).observe(D.body);
    });
  };
  const INJECT = `(api) => (${PROBE})(api, ${JSON.stringify(HOOKS)})`;

  X.add("component", { title: "Компонент", probe: INJECT, can: (p) => p.kind === "react", presets: [], mount: () => ({}) });
})();
