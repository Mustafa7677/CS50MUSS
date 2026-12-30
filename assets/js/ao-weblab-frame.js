/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Веб-әзірлеу» зертханасы: құмсалғыштың ішіндегі бөлік. Бұл функция бетте орындалмайды: оның мәтіні оқушы коды іске қосылатын
// iframe-ге (sandbox="allow-scripts allow-forms", түпнұсқасы бөлек) бірінші болып салынады да, мыналарды орнатады:
//   консоль, қате ұстаушы, цикл сақшысы, localStorage мен fetch-тің оқу нұсқасы («оқу сервері»), терезелердің (alert) орнына жазба,
//   сілтеме мен форманы беттен шығармай орындау, тапсырма тексерушінің көмекшілері ($, click, type, css, color…).
// Ата бетпен тек MessagePort арқылы сөйлеседі. cfg пішіні: ao-weblab.js, assemble().
window.AO17WebLabFrame = function (cfg) {
  "use strict";
  const W = window, D = document, me = D.currentScript;
  D.querySelectorAll("[data-wd-boot]").forEach((x) => x.remove());
  me.remove();
  if (cfg.nodoctype && D.doctype) D.doctype.remove();   // оқушы doctype жазбаған болса, DOM-да да жоқ болып көрінеді
  const TEST = cfg.mode === "test";
  const later = W.setTimeout.bind(W), cancel = W.clearTimeout.bind(W), now = performance.now.bind(performance);
  const ch = new MessageChannel(), port = ch.port1, post = (m) => port.postMessage(m);
  W.parent.postMessage({ wd: cfg.tok }, "*", [ch.port2]);
  const hide = (o, k, v) => Object.defineProperty(o, k, { value: v, configurable: true, writable: true, enumerable: false });
  const str = (x) => { try { return String(x); } catch (e) { return "?"; } };

  // ---------------------------------------------------------------- цикл сақшысы: L - цикл денесі, A - жады жинайтын цикл, T - уақыт күтетін цикл, F - функция басы
  const LIMIT = cfg.limit || 2000, CAP = 15e6, CAPA = 3e6;
  const STOP = { wd: "stop" };
  const beat = new MessageChannel();
  let armed = false, t0 = 0, loops = 0, calls = 0, dead = false;
  beat.port1.onmessage = () => { armed = false; };   // жаңа кезек басталды: алдыңғы жұмыс бітіпті
  const arm = () => { armed = true; t0 = now(); loops = 0; beat.port2.postMessage(0); };
  const die = (why, id) => { dead = true; post({ t: "dead", why, id }); throw STOP; };
  const guard = (cap) => (id) => { if (dead) throw STOP; if (!armed) arm(); if (++loops > cap) die("count", id); if (!(loops & 63) && now() - t0 > LIMIT) die("time", id); };
  hide(W, "__wdL", guard(CAP));
  hide(W, "__wdA", guard(CAPA));
  hide(W, "__wdF", () => { if (dead) throw STOP; if (!armed) arm(); if (!(++calls & 127) && now() - t0 > LIMIT) die("time", -1); });
  hide(W, "__wdT", (id) => { if (dead) throw STOP; if (!armed) arm(); if (!(++calls & 63) && now() - t0 > LIMIT * 1.6) die("time", id); });
  // eval пен new Function ішіндегі код талданбайды, сондықтан ондағы цикл тоқтатылмас еді
  const NF = Function, noLoop = (c) => { if (typeof c === "string" && /\b(?:for|while|do)\b/.test(c)) throw new Error("eval, new Function және мәтін күйіндегі setTimeout ішінде цикл құмсалғышта орындалмайды"); return c; };
  hide(W, "__wdE", noLoop);
  hide(W, "Function", new Proxy(NF, { construct: (f, a) => { noLoop(a[a.length - 1]); return new f(...a); }, apply: (f, _t, a) => { noLoop(a[a.length - 1]); return f(...a); } }));
  for (const k of ["setTimeout", "setInterval"]) { const f = W[k].bind(W); W[k] = (c, ...a) => f(noLoop(c), ...a); }
  const fnText = Function.prototype.toString;
  const unguard = (s) => {   // сақшы шақырулары оқушыға көрінбейді
    for (let i; (i = s.indexOf("(__wdF(),")) >= 0;) { let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === "(") d++; else if (s[j] === ")" && !--d) break; } s = s.slice(0, i) + s.slice(i + 9, j) + s.slice(j + 1); }
    return s.replace(/;?__wd[LAFT]\(\d*\);/g, "");
  };
  hide(Function.prototype, "toString", function () { return unguard(fnText.call(this)); });

  // ---------------------------------------------------------------- мәнді консольдегідей жазу: [[түрі, мәтіні], …]
  const elName = (e) => e.localName + (e.id ? "#" + e.id : "") + [...(e.classList || [])].map((c) => "." + c).join("");
  const settled = new WeakMap();
  for (const k of ["resolve", "reject"]) Promise[k] = new Proxy(Promise[k], { apply(f, self, a) { const p = Reflect.apply(f, self, a); if (!a[0] || typeof a[0].then !== "function") settled.set(p, [k === "resolve" ? "fulfilled" : "rejected", a[0]]); return p; } });
  function parts(v, depth, seen) {   // қысқа бір жолдық пішін
    const t = typeof v, P = (c, s) => [[c, s]];
    if (t === "string") return P("s", JSON.stringify(v));
    if (t === "number") return P("n", Object.is(v, -0) ? "-0" : String(v));
    if (t === "bigint") return P("n", v + "n");
    if (t === "boolean" || v === null || v === undefined) return P("b", String(v));
    if (t === "symbol") return P("s", v.toString());
    if (t === "function") { const s = unguard(fnText.call(v)); return P("f", /^class\b/.test(s) ? "class " + (v.name || "") : "ƒ " + (v.name || "") + "()"); }
    if (v === W) return P("f", "Window {…}");
    if (v instanceof Error) return P("e", errText(v));
    if (v instanceof Date) return P("n", isNaN(v) ? "Invalid Date" : v.toString());
    if (v instanceof RegExp) return P("s", String(v));
    if (v instanceof Node) {
      if (v.nodeType === 9) return P("t", "#document");
      if (v.nodeType !== 1) return P("t", v.nodeType === 3 ? JSON.stringify(v.data) : "#" + str(v.nodeName).replace("#", ""));
      if (depth) return P("t", elName(v));
      const h = cleanHtml(v.outerHTML);
      return P("t", h.length < 110 && !h.includes("\n") ? h : cleanHtml(v.cloneNode(false).outerHTML).replace("></", ">…</"));
    }
    if (v instanceof Event) return [["f", v.constructor.name + " "], ["p", "{"], ["k", "type"], ["p", ": "], ["s", JSON.stringify(v.type)], ["p", ", "], ["k", "target"], ["p", ": "], ...(v.target ? parts(v.target, 1, seen) : P("b", "null")), ["p", ", …}"]];
    if (seen.has(v)) return P("p", "[Circular]");
    const sub = new Set(seen).add(v), out = [], many = (list, a, b, one) => {
      out.push(["p", a]);
      list.slice(0, 100).forEach((x, i) => { if (i) out.push(["p", ", "]); one(x); });
      if (list.length > 100) out.push(["p", `, … тағы ${list.length - 100}`]);
      out.push(["p", b]);
      return out;
    };
    const go = (x) => out.push(...parts(x, depth + 1, sub));
    const name = (Object.getPrototypeOf(v) && v.constructor && v.constructor !== Object && v.constructor.name) || "";
    if (Array.isArray(v) || ArrayBuffer.isView(v) || v instanceof NodeList || v instanceof HTMLCollection || v instanceof DOMTokenList) {
      const pre = Array.isArray(v) ? "" : `${name}(${v.length}) `;
      if (depth > 4) return P("p", `${pre || "Array(" + v.length + ") "}[…]`);
      if (pre) out.push(["f", pre]);
      const list = [];
      for (let i = 0, gap = 0; i <= v.length && list.length < 102; i++) { if (i < v.length && Array.isArray(v) && !(i in v)) { gap++; continue; } if (gap) { list.push({ gap }); gap = 0; } if (i < v.length) list.push({ v: v[i] }); }
      return many(list, "[", v.length > 101 && list.length > 100 ? `, … барлығы ${v.length}]` : "]", (x) => (x.gap ? out.push(["b", `бос орын × ${x.gap}`]) : go(x.v)));
    }
    if (v instanceof Map) { out.push(["f", `Map(${v.size}) `]); return depth > 4 ? [...out, ["p", "{…}"]] : many([...v], "{", "}", ([a, b]) => { go(a); out.push(["p", " => "]); go(b); }); }
    if (v instanceof Set) { out.push(["f", `Set(${v.size}) `]); return depth > 4 ? [...out, ["p", "{…}"]] : many([...v], "{", "}", go); }
    if (v instanceof Promise) { const s = settled.get(v); return s ? [["f", "Promise "], ["p", "{<" + s[0] + ">: "], ...parts(s[1], depth + 1, sub), ["p", "}"]] : [["f", "Promise "], ["p", "{<pending>}"]]; }
    if (v instanceof FormData || v instanceof Headers || v instanceof URLSearchParams) { out.push(["f", name + " "]); return many([...v], "{", "}", ([a, b]) => { out.push(["k", a], ["p", ": "]); go(b); }); }
    if (v instanceof String || v instanceof Number || v instanceof Boolean) return [["f", name + " "], ["p", "{"], ...parts(v.valueOf(), 1, seen), ["p", "}"]];
    if (depth > 4) return P("p", (name ? name + " " : "") + "{…}");
    if (name) out.push(["f", name + " "]);
    const keys = Reflect.ownKeys(v).filter((k) => Object.prototype.propertyIsEnumerable.call(v, k));
    return many(keys, "{", "}", (k) => {
      const d = Object.getOwnPropertyDescriptor(v, k);
      out.push(["k", typeof k === "symbol" ? k.toString() : /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(k) ? k : JSON.stringify(k)], ["p", ": "]);
      if (d && d.get) out.push(["p", "(...)"]); else go(v[k]);
    });
  }
  const flat = (p) => p.map((x) => x[1]).join("");
  function pretty(v, ind) {   // ұзын массив пен объект бірнеше жолға бөлінеді
    const one = parts(v, 0, new Set());
    const box = v && typeof v === "object" && (Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype || v instanceof Map || v instanceof Set || (v.constructor && one[0] && one[0][0] === "f" && !(v instanceof Node) && !(v instanceof Event) && !ArrayBuffer.isView(v) && !(v instanceof Promise)));
    if (!box || flat(one).length + ind.length < 76 || ind.length > 6 || flat(one).length > 6000) return one;
    const pad = "\n" + ind + "  ", out = [], arr = Array.isArray(v);
    const open = one.findIndex((x) => x[0] === "p" && /^[[{]$/.test(x[1]));
    if (open < 0) return one;
    out.push(...one.slice(0, open + 1));
    const items = arr ? v.slice(0, 100).map((x) => [null, x]) : v instanceof Map ? [...v].slice(0, 100) : v instanceof Set ? [...v].slice(0, 100).map((x) => [null, x]) : Object.keys(v).map((k) => [k, v[k]]);
    items.forEach(([k, x], i) => {
      out.push(["p", (i ? "," : "") + pad]);
      if (v instanceof Map) out.push(...parts(k, 1, new Set([v])), ["p", " => "]); else if (k !== null) out.push(["k", /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(k) ? k : JSON.stringify(k)], ["p", ": "]);
      out.push(...(x === v ? [["p", "[Circular]"]] : pretty(x, ind + "  ")));
    });
    const size = arr ? v.length : v.size || items.length;
    if (size > items.length) out.push(["p", `,${pad}… тағы ${size - items.length}`]);
    out.push(["p", "\n" + ind + (arr ? "]" : "}")]);
    return out;
  }
  const errText = (e) => { const n = str(e.name || "Error"), m = str(e.message); return m ? n + ": " + m : n; };

  // ---------------------------------------------------------------- консоль
  const logs = [], logged = [], alerts = [];
  let queue = [], total = 0, group = 0, flushing = false;
  const flush = () => { flushing = false; if (queue.length) { post({ t: "log", l: queue }); queue = []; } };
  function send(k, p, extra) {
    if (++total > 700) { if (total === 701) { queue.push({ k: "note", p: [["", "Консольге тым көп жол шықты: қалғаны көрсетілмейді."]], g: 0 }); } return; }
    queue.push(Object.assign({ k, p, g: group }, extra));
    if (!flushing) { flushing = true; queueMicrotask(flush); }
  }
  const note = (s) => send("note", [["", s]]);
  const text = (v) => (typeof v === "string" ? v : flat(typeof v === "function" ? [["f", unguard(fnText.call(v))]] : parts(v, 0, new Set())));
  function format(args) {   // «%s, %d» үлгісі және бос орынмен жалғау
    const a = [...args], out = [];
    if (typeof a[0] === "string" && a.length > 1 && /%[sdifoOc%]/.test(a[0])) {
      let i = 1;
      const s = a[0].replace(/%([sdifoOc%])/g, (m, c) => { if (c === "%") return "%"; if (i >= a.length) return m; const v = a[i++]; return c === "c" ? "" : c === "d" || c === "i" ? (typeof v === "number" ? String(Math.trunc(v)) : "NaN") : c === "f" ? String(Number(v)) : text(v); });
      return [s, ...a.slice(i)];
    }
    out.push(...a);
    return out;
  }
  function log(k, args) {
    let a = format(args);
    if (cfg.react && typeof a[0] === "string") {   // React-тың оқушыға керек емес хабарлары
      if (/React DevTools|Consider adding an error boundary/.test(a.join(" "))) return;
      if (k === "error") a = [a.map(text).join(" ").replace(/\n\s+at [\s\S]*$/, "").replace(/ ?(?:See|Learn more[^:]*:|For more info[^:]*:|Visit) https:\/\/(?:react\.dev|reactjs\.org)\S*(?: for (?:more information|tips[^.]*))?\.?/g, "").replace(/\s+$/, "")];
    }
    logs.push(a.map(text).join(" "));
    logged.push([...args]);
    const p = [];
    a.forEach((v, i) => { if (i) p.push(["", " "]); if (typeof v === "string") p.push(["", v]); else p.push(...(typeof v === "function" ? [["f", text(v)]] : pretty(v, ""))); });
    const err = a.find((v) => v instanceof Error);
    send(k, p, err ? { at: position(err) } : null);
  }
  const counts = {}, timers = {}, C = {};
  for (const [name, k] of [["log", "log"], ["info", "info"], ["debug", "log"], ["warn", "warn"], ["error", "error"], ["trace", "log"]]) C[name] = (...a) => log(k, a);
  C.dir = (v) => log("log", [v]);
  C.dirxml = C.dir;
  C.assert = (ok, ...a) => { if (!ok) log("error", ["Assertion failed" + (a.length ? ":" : ""), ...a]); };
  C.count = (l = "default") => log("log", [`${l}: ${(counts[l] = (counts[l] || 0) + 1)}`]);
  C.countReset = (l = "default") => { counts[l] = 0; };
  C.time = (l = "default") => { timers[l] = now(); };
  C.timeLog = (l = "default", ...a) => log("log", [`${l}: ${(now() - (timers[l] || now())).toFixed(2)} ms`, ...a]);
  C.timeEnd = (l = "default") => { C.timeLog(l); delete timers[l]; };
  C.group = (...a) => { if (a.length) log("group", a); group++; };
  C.groupCollapsed = C.group;
  C.groupEnd = () => { group = Math.max(0, group - 1); };
  C.clear = () => { logs.length = 0; logged.length = 0; queue = []; total = 0; post({ t: "clear" }); };
  C.table = (v, only) => {
    if (!v || typeof v !== "object") return log("log", [v]);
    const rows = Array.isArray(v) ? v.map((x, i) => [i, x]) : v instanceof Map ? [...v] : Object.entries(v), cols = [];
    rows.forEach(([, r]) => { if (r && typeof r === "object") Object.keys(r).forEach((k) => cols.includes(k) || cols.push(k)); });
    const show = only || cols, plain = rows.some(([, r]) => !r || typeof r !== "object"), cell = (x) => (x === undefined ? "" : text(x));
    logs.push(text(v));
    logged.push([v]);
    send("table", [["", ""]], { head: ["(индекс)", ...show, ...(plain ? ["Мәні"] : [])], rows: rows.slice(0, 100).map(([i, r]) => { const o = r && typeof r === "object"; return [cell(i), ...show.map((k) => (o ? cell(r[k]) : "")), ...(plain ? [o ? "" : cell(r)] : [])]; }) });
  };
  for (const k of ["timeStamp", "profile", "profileEnd"]) C[k] = () => {};
  C.createTask = () => ({ run: (f) => f() });   // React-тың әзірлеуші нұсқасы осыларды іздейді
  hide(W, "console", C);

  // ---------------------------------------------------------------- қателер: хабар, файл, жол
  const urls = new Map();   // blob мекенжайы -> оқушының файлы
  const known = new Set(cfg.names || []);
  const own = (u) => (urls.has(u) ? urls.get(u).replace(/#\d+$/, "") : known.has(u) ? u : null);
  function position(err) {   // стектегі оқушы файлына тиесілі бірінші жол
    for (const line of str(err && err.stack).split("\n")) {
      const m = /(?:\(|@|at )?((?:blob:|about:|https?:)?[^\s()@]+?):(\d+)(?::(\d+))?\)?$/.exec(line.trim());
      if (m && own(m[1])) return { f: own(m[1]), l: +m[2], c: +m[3] || 0 };
    }
    return null;
  }
  const tidy = (m) => str(m).replace(/^Uncaught (?!\(in)/, "").replace(/Failed to execute '(?:append|appendChild|insertBefore)' on '\w+': (?=\S)/, "").replace(/wd-mod:(?=react)/g, "").replace(/wd-mod:/g, "./").replace(/(\.html)#\d+/g, "$1").replace(/blob:[^\s'"]+/g, (u) => (own(u) ? "./" + own(u) : u));
  let cur = null, failed = 0;
  function report(err, msg, file, line, col, async) {
    if (err === STOP || dead) return;
    failed++;
    let text = tidy(msg);
    if (err instanceof Error) text = tidy(errText(err)); else if (err !== null && err !== undefined) text = "Uncaught " + (typeof err === "string" ? err : flat(parts(err, 0, new Set())));
    let at = file && own(file) ? { f: own(file), l: line, c: col } : null;
    if (!at || !at.l) at = (err instanceof Error && position(err)) || at;
    if (!at && cur) at = { f: cur.f, l: line || 0, c: col || 0 };
    send("err", [["", (async ? "Uncaught (in promise) " : "") + text]], { at, msg: text });
  }
  const oops = [];   // тексеру кезінде қателерді көмекшілер де көреді
  W.addEventListener("error", (e) => {
    if (e.target && e.target !== W && e.target.nodeType) return;
    e.preventDefault();
    oops.push(e.error || e.message);
    report(e.error, e.message, e.filename, e.lineno, e.colno);
    if (waiting) settle();
  }, true);
  W.addEventListener("unhandledrejection", (e) => { e.preventDefault(); oops.push(e.reason); report(e.reason, "", "", 0, 0, true); if (waiting) settle(); });

  // ---------------------------------------------------------------- сақтағыш: ата бет сақтап тұрады, сондықтан бет қайта ашылса да қалады
  let dirtyStore = false;
  const saved = cfg.store || {};
  const tellStore = () => { if (!dirtyStore) { dirtyStore = true; queueMicrotask(() => { dirtyStore = false; post({ t: "store", l: local.dump(), s: session.dump(), a: api.state() }); }); } };
  function storage(init) {
    const m = new Map(Object.entries(init || {}));
    const S = {
      getItem: (k) => (m.has(str(k)) ? m.get(str(k)) : null), setItem: (k, v) => { m.set(str(k), str(v)); tellStore(); }, removeItem: (k) => { m.delete(str(k)); tellStore(); }, clear: () => { m.clear(); tellStore(); }, key: (i) => [...m.keys()][i] ?? null,
    };
    const proxy = new Proxy(S, {
      get: (_, k) => (k === "length" ? m.size : k in S ? S[k] : k === Symbol.toStringTag ? "Storage" : typeof k === "string" && m.has(k) ? m.get(k) : undefined),
      set: (_, k, v) => { S.setItem(k, v); return true; }, deleteProperty: (_, k) => { S.removeItem(k); return true; }, has: (_, k) => k in S || m.has(k),
      ownKeys: () => [...m.keys()], getOwnPropertyDescriptor: (_, k) => (m.has(k) ? { value: m.get(k), enumerable: true, configurable: true, writable: true } : undefined),
    });
    return { proxy, dump: () => Object.fromEntries(m) };
  }
  const local = storage(saved.l), session = storage(saved.s);
  Object.defineProperty(W, "localStorage", { configurable: true, get: () => local.proxy });
  Object.defineProperty(W, "sessionStorage", { configurable: true, get: () => session.proxy });
  const jar = new Map();
  Object.defineProperty(D, "cookie", { configurable: true, get: () => [...jar].map(([k, v]) => `${k}=${v}`).join("; "), set: (s) => { const [kv, ...rest] = str(s).split(";"), i = kv.indexOf("="); const k = kv.slice(0, i).trim(); if (rest.some((x) => /max-age\s*=\s*-?0*$|max-age\s*=\s*-|expires\s*=.*19[67]\d/i.test(x))) jar.delete(k); else jar.set(k, kv.slice(i + 1).trim()); } });

  // ---------------------------------------------------------------- терезелер, сілтеме, форма, басқа бетке өту
  const replies = [], visited = [], sent = [];
  W.alert = (m) => { alerts.push(m === undefined ? "" : str(m)); note(`alert терезесі: ${m === undefined ? "" : str(m)}`); };
  W.confirm = (m) => { alerts.push(str(m)); const r = replies.length ? !!replies.shift() : true; note(`confirm терезесі: ${str(m)} (жауап: ${r ? "OK" : "Cancel"})`); return r; };
  W.prompt = (m, d) => { alerts.push(str(m)); const r = replies.length ? replies.shift() : d === undefined ? null : str(d); note(`prompt терезесі: ${str(m)} (жауап: ${r === null ? "null" : JSON.stringify(r)})`); return r; };
  for (const k of ["XMLHttpRequest", "WebSocket", "EventSource", "Worker", "SharedWorker", "RTCPeerConnection", "webkitRTCPeerConnection"]) if (k in W) W[k] = function () { throw new Error(k === "XMLHttpRequest" ? "XMLHttpRequest құмсалғышта жоқ, оның орнына fetch қолдан" : k + " құмсалғышта жұмыс істемейді: интернет жоқ"); };
  try { navigator.sendBeacon = () => false; } catch (e) { /* ескі браузер */ }
  W.print = () => note("print(): құмсалғышта басып шығару терезесі ашылмайды.");
  W.open = (u) => { note(`window.open: ${str(u || "")} - құмсалғышта жаңа терезе ашылмайды.`); return null; };
  try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (s) => { note("Алмасу буферіне: " + str(s)); return Promise.resolve(); }, readText: () => Promise.resolve("") } }); } catch (e) { /* ескі браузер */ }
  if (!W.crypto.randomUUID) W.crypto.randomUUID = () => { const b = W.crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join(""); return h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"); };
  // салыстырмалы жол ашық тұрған беттің бумасынан есептеледі: tagam/qurt.html ішіндегі ../index.html -> index.html
  const outside = (u) => /^[a-z][a-z0-9+.-]*:|^\/\//i.test(u);
  const abs = (u) => { const p = u[0] === "/" ? [] : (cfg.page || "").split("/").slice(0, -1); for (const s of u.replace(/[?#].*$/, "").split("/")) { if (s === "..") p.pop(); else if (s && s !== ".") p.push(s); } return p.join("/"); };
  const pageOf = (u) => { const L = cfg.pages || [], a = abs(u); let d = a; try { d = decodeURIComponent(a); } catch (e) { /* бұзық таңба */ } return [a, d, (d ? d + "/" : "") + "index.html"].find((x) => L.includes(x)) || ""; };
  function go(href, how) {   // href - оқушы жазған мекенжай
    href = str(href).trim();
    if (href.startsWith("#") || href === "") { let id = href.slice(1); try { id = decodeURIComponent(id); } catch (e) { /* бұзық таңба */ } if (id && !D.getElementById(id) && id !== "top") note(`#${id}: бетте ондай id жоқ.`); location.hash = href.slice(1); if (!href || href === "#") W.scrollTo(0, 0); return; }
    visited.push(href);
    if (/^(mailto|tel|sms):/i.test(href)) return note(`${href}: құмсалғышта пошта не телефон бағдарламасы ашылмайды, нағыз бетте ашылады.`);
    if (/^javascript:/i.test(href)) { try { (0, eval)(href.slice(11)); } catch (e) { report(e, ""); } return; }
    if (!outside(href) && pageOf(href)) return TEST ? undefined : post({ t: "nav", page: pageOf(href), hash: (/#.*$/.exec(href) || [""])[0] });
    if (outside(href)) return note(`${how || "Сілтеме"}: ${href}. Құмсалғышта басқа сайт ашылмайды, нағыз бетте осы мекенжайға өтеді.`);
    note(`${href}: мұндай бет табылмады (404).${(cfg.pages || []).length > 1 ? " Бар беттер: " + cfg.pages.join(", ") + "." : ""}`);
  }
  const setA = Element.prototype.setAttribute, getA = Element.prototype.getAttribute, hasA = Element.prototype.hasAttribute, delA = Element.prototype.removeAttribute;
  const linkOf = (e) => { const p = e.composedPath ? e.composedPath() : [e.target]; return p.find((x) => x.nodeType === 1 && /^(a|area)$/i.test(x.localName) && (hasA.call(x, "href") || hasA.call(x, "xlink:href"))); };
  W.addEventListener("click", (e) => {
    const a = linkOf(e);
    if (!a || hasA.call(a, "data-wd-href")) return;
    const h = getA.call(a, "href");
    setA.call(a, "data-wd-href", h);
    setA.call(a, "href", "javascript:void 0");   // браузердің өзі ешқайда өтпейді, кейін біз орындаймыз
    later(() => {
      delA.call(a, "data-wd-href");
      if (getA.call(a, "href") === "javascript:void 0") setA.call(a, "href", h);
      if (!e.defaultPrevented && !dead) { if (hasA.call(a, "download")) note(`${h}: құмсалғышта файл жүктелмейді.`); else go(h); }
    }, 0);
  }, true);
  const formData = (f, by) => { const o = {}; let d; try { d = by ? new FormData(f, by) : new FormData(f); } catch (e) { d = new FormData(f); } for (const [k, v] of d) { const x = v instanceof File ? v.name : v; o[k] = k in o ? [].concat(o[k], x) : x; } return o; };
  function sendForm(f, by) {
    const method = (getA.call(by || f, by && hasA.call(by, "formmethod") ? "formmethod" : "method") || getA.call(f, "method") || "get").toUpperCase();
    const action = (by && getA.call(by, "formaction")) || getA.call(f, "action") || "", d = formData(f, by);
    sent.push({ method, action, data: d });
    const q = new URLSearchParams(Object.entries(d).flatMap(([k, v]) => [].concat(v).map((x) => [k, x]))).toString();
    if (method === "DIALOG") return;
    if (!TEST) post({ t: "sent", method, action, q: decodeURIComponent(q.replace(/\+/g, " ")), page: action && !outside(action) ? pageOf(action) : "" });
  }
  W.addEventListener("submit", (e) => {
    const f = e.target, by = e.submitter, m = getA.call(f, "method"), fm = by && getA.call(by, "formmethod");
    if ((m || "").toLowerCase() === "dialog" || (fm || "").toLowerCase() === "dialog") return;
    setA.call(f, "method", "dialog");   // сұрау желіге кетпейді
    if (fm) delA.call(by, "formmethod");
    const back = () => { if (m === null) delA.call(f, "method"); else setA.call(f, "method", m); if (fm) setA.call(by, "formmethod", fm); };
    later(() => { back(); if (!e.defaultPrevented && !dead) sendForm(f, by); }, 0);
  }, true);
  HTMLFormElement.prototype.submit = function () { sendForm(this, null); };

  // ---------------------------------------------------------------- суреттер мен дыбыс: оқушының жолы DOM-да сол қалпында көрінеді
  const files = cfg.assets || {};
  const URL_ATTR = { IMG: ["src", "srcset"], SOURCE: ["src", "srcset"], AUDIO: ["src"], VIDEO: ["src", "poster"], TRACK: ["src"], INPUT: ["src"], EMBED: ["src"], IFRAME: ["src"] };
  const asset = (u) => { u = str(u).trim(); if (/^(data|blob):/i.test(u) || !u) return u; const k = outside(u) ? "" : abs(u); return Object.prototype.hasOwnProperty.call(files, k) ? files[k] : ""; };
  const missing = new Set();
  function resolve(name, v, tag) {
    if (tag === "IFRAME") return "about:blank";
    const one = (u) => { const r = asset(u); if (!r && u && !missing.has(u)) { missing.add(u); note(/^([a-z]+:)?\/\//i.test(u) ? `${u}: құмсалғышта интернет жоқ, сондықтан сыртқы файл ашылмайды.` : `${u}: файл табылмады (404).${Object.keys(files).length ? " Бар файлдар: " + Object.keys(files).join(", ") + "." : ""}`); } return r || "data:,"; };
    return name === "srcset" ? str(v).split(",").map((s) => { const [u, ...d] = s.trim().split(/\s+/); return u ? [one(u), ...d].join(" ") : ""; }).filter(Boolean).join(", ") : one(str(v));
  }
  const watched = (el, k) => el.namespaceURI === "http://www.w3.org/1999/xhtml" && URL_ATTR[el.tagName] && URL_ATTR[el.tagName].includes(k);
  const setUrl = (el, k, v) => { setA.call(el, "data-wd-" + k, v); setA.call(el, k, resolve(k, v, el.tagName)); };
  Element.prototype.setAttribute = function (k, v) { const n = str(k).toLowerCase(); if (watched(this, n)) setUrl(this, n, str(v)); else setA.call(this, k, v); };
  Element.prototype.getAttribute = function (k) { const n = str(k).toLowerCase(); return watched(this, n) && hasA.call(this, "data-wd-" + n) ? getA.call(this, "data-wd-" + n) : n === "href" && hasA.call(this, "data-wd-href") ? getA.call(this, "data-wd-href") : getA.call(this, k); };
  Element.prototype.removeAttribute = function (k) { const n = str(k).toLowerCase(); if (watched(this, n)) delA.call(this, "data-wd-" + n); delA.call(this, k); };
  for (const [Cls, k] of [[HTMLImageElement, "src"], [HTMLImageElement, "srcset"], [HTMLMediaElement, "src"], [HTMLVideoElement, "poster"], [HTMLSourceElement, "src"], [HTMLSourceElement, "srcset"], [HTMLTrackElement, "src"], [HTMLInputElement, "src"], [HTMLIFrameElement, "src"]]) {
    const d = Object.getOwnPropertyDescriptor(Cls.prototype, k);
    if (d) Object.defineProperty(Cls.prototype, k, { configurable: true, enumerable: true, get() { const v = getA.call(this, "data-wd-" + k); return v === null ? d.get.call(this) : k === "srcset" ? v : new URL(v, D.baseURI).href; }, set(v) { setUrl(this, k, str(v)); } });
  }
  const TAGS = /<(img|source|audio|video|track|embed|iframe|input)\b([^>]*)>/gi;
  const dress = (h) => str(h).replace(TAGS, (m, t, a) => `<${t}${a.replace(/(\s)(src|srcset|poster)\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+)/gi, (x, s, k, v) => { const u = v.replace(/^["']|["']$/g, ""), n = k.toLowerCase(); return URL_ATTR[t.toUpperCase()].includes(n) ? `${s}${n}="${resolve(n, u, t.toUpperCase()).replace(/"/g, "&quot;")}" data-wd-${n}="${u.replace(/"/g, "&quot;")}"` : x; })}>`);
  const cleanHtml = (h) => str(h).replace(/ (src|srcset|poster|href)="[^"]*"((?: [\w-]+(?:="[^"]*")?)*?) data-wd-\1="([^"]*)"/g, ' $1="$3"$2').replace(/ data-wd-(?:h|f|fv|fw|a)=""/g, "");
  for (const k of ["innerHTML", "outerHTML"]) { const d = Object.getOwnPropertyDescriptor(Element.prototype, k); Object.defineProperty(Element.prototype, k, { configurable: true, enumerable: true, get() { const h = d.get.call(this); return h.includes("data-wd-") ? cleanHtml(h) : h; }, set(v) { v = v === null ? "" : str(v); d.set.call(this, this.localName !== "template" && /<(img|source|audio|video|track|embed|iframe|input)\b/i.test(v) ? dress(v) : v); } }); }
  const insHtml = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (w, h) { insHtml.call(this, w, dress(h)); };

  // ---------------------------------------------------------------- күн/түн режимі мен «қозғалысты азайту»: тексеруде әрдайым бірдей болуы керек
  const look = { scheme: cfg.scheme || "light", motion: cfg.motion || "no-preference" };
  const ON = "(min-width: 0px)", OFF = "(max-width: 0px)";
  const media = (q) => q.replace(/\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)/gi, (_, v) => (v.toLowerCase() === look.scheme ? ON : OFF)).replace(/\(\s*prefers-reduced-motion\s*(?::\s*(reduce|no-preference)\s*)?\)/gi, (_, v) => ((v || "reduce").toLowerCase() === look.motion ? ON : OFF));
  const css = (t) => media(t).replace(/(^|[{;\s])color-scheme\s*:\s*(?:light\s+dark|dark\s+light)\b/gi, (_, a) => `${a}--wd-scheme: 1; color-scheme: ${look.scheme}`);
  const sheets = [];   // [элемент, бастапқы CSS]
  const lists = new Set(), nativeMM = W.matchMedia.bind(W);
  W.matchMedia = (q) => {
    q = str(q);
    if (!/prefers-(color-scheme|reduced-motion)/i.test(q)) return nativeMM(q);
    const on = new EventTarget(), L = { media: q, get matches() { return nativeMM(media(q)).matches; }, onchange: null, addEventListener: on.addEventListener.bind(on), removeEventListener: on.removeEventListener.bind(on), dispatchEvent: on.dispatchEvent.bind(on), addListener: (f) => on.addEventListener("change", f), removeListener: (f) => on.removeEventListener("change", f) };
    lists.add([L, L.matches]);
    return L;
  };
  function setLook(o) {
    Object.assign(look, o);
    sheets.forEach(([el, t]) => { const n = css(t); if (el.textContent !== n) el.textContent = n; });
    lists.forEach((x) => { const m = x[0].matches; if (m !== x[1]) { x[1] = m; const e = new Event("change"); e.matches = m; e.media = x[0].media; x[0].dispatchEvent(e); if (typeof x[0].onchange === "function") x[0].onchange(e); } });
    if (faked) fakeRules(true);
  }

  // ---------------------------------------------------------------- фокус: жасырын терезе беттің фокусын тартып алмайды, күйі бәрібір көрінеді
  let vf = null, faked = false;
  const nFocus = HTMLElement.prototype.focus, nBlur = HTMLElement.prototype.blur, nActive = Object.getOwnPropertyDescriptor(Document.prototype, "activeElement");
  const active = () => (vf && vf.isConnected ? vf : nActive.get.call(D) || D.body);
  Object.defineProperty(D, "activeElement", { configurable: true, get: active });
  const hasFocus = D.hasFocus.bind(D);
  if (TEST) D.hasFocus = () => true;
  const FOCUS = "a[href],area[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex],[contenteditable=''],[contenteditable=true],audio[controls],video[controls]";
  const canFocus = (el) => el.matches(FOCUS) && !el.closest("[inert]") && !(el.closest("fieldset[disabled]") && !el.closest("legend")) && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  function mark(el, on) { const f = on ? setA : delA; f.call(el, "data-wd-f", ""); f.call(el, "data-wd-fv", ""); for (let p = el; p && p.nodeType === 1; p = p.parentElement) f.call(p, "data-wd-fw", ""); }
  function vfocus(el) {
    const old = active() === D.body ? null : active();
    if (old === el) return;
    const ev = (t, on, other, b) => on && on.dispatchEvent(new FocusEvent(t, { bubbles: b, composed: true, relatedTarget: other || null }));
    if (old) { mark(old, false); vf = null; ev("blur", old, el, false); ev("focusout", old, el, true); }
    vf = el || null;
    if (el) { mark(el, true); if (TEST) fakeRules(); ev("focus", el, old, false); ev("focusin", el, old, true); }
  }
  HTMLElement.prototype.focus = function (o) { if (!canFocus(this)) return; if (!TEST && hasFocus()) { if (vf) vfocus(null); nFocus.call(this, o); } else { vfocus(this); if (!TEST && !(o && o.preventScroll) && W.scrollY >= 0) { const r = this.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) this.scrollIntoView({ block: "nearest" }); } } };
  HTMLElement.prototype.blur = function () { if (vf === this) vfocus(null); else nBlur.call(this); };
  W.addEventListener("focusin", (e) => { if (e.isTrusted && vf) { mark(vf, false); vf = null; } }, true);
  /** :hover, :focus… ережелерінің атрибутпен жұмыс істейтін көшірмесі: тексеру тінтуірсіз де күйді көре алады. */
  function fakeRules(again) {
    if (faked && !again) return;
    faked = true;
    const map = [[/:focus-visible/g, "[data-wd-fv]"], [/:focus-within/g, "[data-wd-fw]"], [/:focus(?!-)/g, "[data-wd-f]"], [/:hover/g, "[data-wd-h]"], [/:active/g, "[data-wd-a]"]];
    const walk = (box) => {
      for (let i = box.cssRules.length - 1; i >= 0; i--) {
        const r = box.cssRules[i];
        if (r.selectorText && /:(hover|active|focus)/.test(r.selectorText) && !/data-wd-/.test(r.selectorText)) { let t = r.selectorText; map.forEach(([a, b]) => { t = t.replace(a, b); }); try { box.insertRule(t + r.cssText.slice(r.cssText.indexOf("{")), i + 1); } catch (e) { /* түсініксіз ереже */ } }
        if (r.cssRules && r.cssRules.length) walk(r);
      }
    };
    for (const s of D.styleSheets) try { walk(s); } catch (e) { /* оқылмайтын стиль */ }
  }
  const finish = () => { getComputedStyle(D.documentElement).color; D.getAnimations().forEach((a) => { if (W.CSSTransition && a instanceof CSSTransition) try { a.finish(); } catch (e) { /* шексіз */ } }); };

  // ---------------------------------------------------------------- оқу сервері: fetch("/api/…")
  const api = (() => {
    const HERO = [{ id: 1, name: "Айша", age: 16, city: "Алматы" }, { id: 2, name: "Ерлан", age: 17, city: "Астана" }, { id: 3, name: "Дана", age: 15, city: "Шымкент" }, { id: 4, name: "Санжар", age: 16, city: "Астана" }, { id: 5, name: "Мадина", age: 17, city: "Ақтөбе" }];
    const base = {
      "/api/students": HERO,
      "/api/books": [{ id: 1, title: "Дала кітабы", author: "А. Серік", year: 2019, available: true }, { id: 2, title: "Жұлдызды түн", author: "Г. Нұр", year: 2021, available: false }, { id: 3, title: "Код және күй", author: "Т. Әли", year: 2024, available: true }, { id: 4, title: "Өзен бойы", author: "А. Серік", year: 2016, available: true }],
      "/api/products": [{ id: 1, name: "Дәптер", price: 350, stock: 40 }, { id: 2, name: "Қалам", price: 120, stock: 0 }, { id: 3, name: "Рюкзак", price: 14500, stock: 6 }, { id: 4, name: "Сызғыш", price: 200, stock: 25 }],
      "/api/todos": [{ id: 1, title: "Математика есебі", done: true }, { id: 2, title: "Кітап оқу", done: false }, { id: 3, title: "Бөлме жинау", done: false }],
      "GET /api/weather": { body: { city: "Астана", temp: -12, wind: 6, text: "Қарлы" } },
      "GET /api/slow": { delay: 2500, body: { ok: true, text: "Баяу жауап" } },
      "GET /api/empty": { body: [] },
      "GET /api/error": { status: 500, body: { error: "Сервердегі қате" } },
      "GET /api/broken": { text: "<h1>Бұл JSON емес</h1>", type: "text/html" },
    };
    const copy = (x) => JSON.parse(JSON.stringify(x));
    const table = {}, routes = [];
    let wait = TEST ? 40 : 450;
    const add = (key, v) => {
      const m = /^(?:([A-Z]+)\s+)?(\/?\S+)$/.exec(key.trim());
      if (!m) return;
      const path = "/" + m[2].replace(/^\//, "");
      if (Array.isArray(v) && !m[1]) { table[path] = copy(v); return; }
      const full = v && typeof v === "object" && !Array.isArray(v) && ["status", "delay", "body", "text"].some((k) => k in v);
      routes.unshift({ method: m[1] || "GET", path, r: full ? v : { body: v } });
    };
    Object.entries(base).forEach(([k, v]) => add(k, v));
    Object.entries(cfg.api || {}).forEach(([k, v]) => add(k, v));
    Object.entries(saved.a || {}).forEach(([k, v]) => { table[k] = copy(v); });
    const first = JSON.stringify(table), log = [], live = [];
    const match = (pat, path) => { const a = pat.split("/"), b = path.split("/"), p = {}; if (a.length !== b.length) return null; for (let i = 0; i < a.length; i++) if (a[i][0] === ":") p[a[i].slice(1)] = decodeURIComponent(b[i]); else if (a[i] !== b[i]) return null; return p; };
    const TEXT = { 200: "OK", 201: "Created", 204: "No Content", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 422: "Unprocessable Content", 429: "Too Many Requests", 500: "Internal Server Error", 503: "Service Unavailable" };
    async function handle(method, url, bodyText) {
      const path = url.pathname.replace(/(.)\/$/, "$1");
      let body;
      try { body = bodyText ? JSON.parse(bodyText) : undefined; } catch (e) { body = bodyText; }
      for (const s of live) {   // server.js ішінде жазылған маршруттар
        const p = s.method === method && match(s.path, path);
        if (!p) continue;
        const res = { code: 200, out: undefined, type: "application/json", done: false };
        await new Promise((ok, no) => {
          const R = { status: (n) => { res.code = n; return R; }, json: (x) => { res.out = JSON.stringify(x); ok(); return R; }, send: (x) => { if (typeof x === "string") { res.out = x; res.type = "text/html"; } else res.out = JSON.stringify(x); ok(); return R; }, sendStatus: (n) => { res.code = n; ok(); return R; }, end: () => { ok(); return R; } };
          later(() => no(new Error("server.js жауап қайтармады: res.json(…) шақырылмаған")), 5000);
          Promise.resolve().then(() => s.fn({ method, path, params: p, query: Object.fromEntries(url.searchParams), body, headers: {} }, R)).catch(no);
        }).catch((e) => { report(e, ""); res.code = 500; res.out = JSON.stringify({ error: "Сервер қатесі" }); });
        return { status: res.code, body: res.out, type: res.type };
      }
      const r = routes.find((x) => x.method === method && match(x.path, path));
      if (r) return { status: r.r.status || 200, delay: r.r.delay, body: "text" in r.r ? r.r.text : r.r.body === undefined ? undefined : JSON.stringify(r.r.body), type: r.r.type };
      const base = Object.keys(table).find((k) => path === k || (path.startsWith(k + "/") && !path.slice(k.length + 1).includes("/")));
      if (!base) return { status: 404, body: JSON.stringify({ error: "Мұндай мекенжай жоқ: " + path }) };
      const list = table[base], id = path === base ? null : decodeURIComponent(path.slice(base.length + 1)), i = list.findIndex((x) => String(x.id) === id);
      if (id !== null && i < 0) return { status: 404, body: JSON.stringify({ error: `id = ${id} табылмады` }) };
      const js = (x) => JSON.stringify(x), obj = body && typeof body === "object" && !Array.isArray(body);
      if (method === "GET" && id === null) {
        let out = [...list];
        const q = Object.fromEntries(url.searchParams), lim = +q.limit || 0, page = +q.page || 1;
        for (const [k, v] of Object.entries(q)) if (k === "q") out = out.filter((x) => Object.values(x).some((y) => typeof y === "string" && y.toLowerCase().includes(v.toLowerCase()))); else if (!["limit", "page"].includes(k)) out = out.filter((x) => String(x[k]) === v);
        return { status: 200, body: js(lim ? out.slice((page - 1) * lim, page * lim) : out) };
      }
      if (method === "GET") return { status: 200, body: js(list[i]) };
      if (method === "DELETE" && id !== null) { list.splice(i, 1); tellStore(); return { status: 204 }; }
      if (!obj) return { status: 400, body: js({ error: "Сұрау денесі JSON объектісі болуы керек" }) };
      if (method === "POST" && id === null) { const x = { id: list.reduce((m, y) => Math.max(m, +y.id || 0), 0) + 1, ...body }; list.push(x); tellStore(); return { status: 201, body: js(x) }; }
      if ((method === "PUT" || method === "PATCH") && id !== null) { list[i] = method === "PUT" ? { ...body, id: list[i].id } : { ...list[i], ...body, id: list[i].id }; tellStore(); return { status: 200, body: js(list[i]) }; }
      return { status: 405, body: js({ error: `${method} бұл мекенжайда жұмыс істемейді` }) };
    }
    async function fetch(input, init) {
      const req = input instanceof Request ? input : null, raw = req ? req.url : str(input), o = init || {};
      const method = str(o.method || (req && req.method) || "GET").toUpperCase(), signal = o.signal || (req && req.signal);
      const abort = () => (signal && signal.reason instanceof Error ? signal.reason : new DOMException("signal is aborted without reason", "AbortError"));
      if (signal && signal.aborted) throw abort();
      const isApi = /^(?:https?:\/\/[^/]+)?\/?api(?:\/|$)/.test(raw) && !/^https?:\/\/(?!(?:localhost|127\.0\.0\.1)(?::\d+)?\/)/.test(raw) || new RegExp("^" + location.ancestorOrigins?.[0] + "/api/").test(raw);
      const file = outside(raw) ? raw : abs(raw);
      if (!isApi && !(file in (cfg.files || {}))) {
        if (/^([a-z]+:)?\/\//i.test(raw)) { note(`fetch: ${raw}. Құмсалғышта интернет жоқ: сұрау тек оқу серверіне (/api/…) барады.`); throw new TypeError("Failed to fetch"); }
        note(`GET ${raw} 404: мұндай файл да, мекенжай да жоқ.`);
        return make(404, "", "text/plain", raw);
      }
      const body = o.body !== undefined && o.body !== null ? (o.body instanceof FormData || o.body instanceof URLSearchParams ? JSON.stringify(Object.fromEntries(o.body)) : str(o.body)) : req && method !== "GET" ? await req.text() : "";
      if (body && (method === "GET" || method === "HEAD")) throw new TypeError("Failed to execute 'fetch' on 'Window': Request with GET/HEAD method cannot have body.");
      const url = new URL(raw.replace(/^(?!https?:|\/)/, "/"), "https://oqu.server"), t = now();
      let give = null;
      log.push({ method, url: url.pathname + url.search, body: (() => { try { return body ? JSON.parse(body) : undefined; } catch (e) { return body; } })() });
      const answer = isApi ? handle(method, url, body) : Promise.resolve({ status: 200, body: cfg.files[file], type: /json$/.test(file) ? "application/json" : "text/plain", delay: 30 });
      const r = await answer, left = Math.max(0, (r.delay !== undefined ? (TEST ? Math.min(r.delay, r.delay > 1000 ? 600 : 150) : r.delay) : wait) - (now() - t));
      await new Promise((ok, no) => { const id = later(ok, left); give = () => { cancel(id); no(abort()); }; if (signal) signal.addEventListener("abort", give, { once: true }); });
      if (signal && give) signal.removeEventListener("abort", give);
      if (!TEST) send("net", [["", `${method} ${url.pathname}${decodeURIComponent(url.search)}`]], { status: r.status });
      return make(r.status, r.body, r.type || "application/json", url.href);
    }
    function make(status, body, type, href) {
      const res = new Response(status === 204 || body === undefined ? null : body, { status, statusText: TEXT[status] || "", headers: { "content-type": type + (type === "application/json" ? "" : "; charset=utf-8") } });
      Object.defineProperty(res, "url", { value: href });
      return res;
    }
    return {
      fetch, log, live, add, wait: (ms) => { wait = ms; }, state: () => (JSON.stringify(table) === first && !saved.a ? undefined : copy(table)),
    };
  })();
  W.fetch = (a, b) => api.fetch(a, b);

  // ---------------------------------------------------------------- дерекқор: SQL ата беттің SQLite ағынында орындалады
  let rid = 0;
  const calls2 = new Map();
  const rpc = (m) => new Promise((ok, no) => { const id = ++rid; calls2.set(id, [ok, no]); post(Object.assign({ t: "rpc", id }, m)); });
  if (cfg.db) {
    const run = (mode) => (q, ...p) => rpc({ mode, q: str(q), p: (p.length === 1 && Array.isArray(p[0]) ? p[0] : p).map((x) => (typeof x === "boolean" ? +x : x === undefined ? null : x)) });
    hide(W, "db", { all: run("all"), get: run("get"), run: run("run"), exec: run("exec") });
  }
  if (cfg.server) {
    const app = {};
    for (const m of ["get", "post", "put", "patch", "delete"]) app[m] = (path, ...fn) => { api.live.push({ method: m.toUpperCase(), path: str(path).replace(/(.)\/$/, "$1"), fn: fn[fn.length - 1] }); return app; };
    app.use = () => app;
    app.listen = (_p, cb) => { if (typeof cb === "function") cb(); return app; };
    hide(W, "app", app);
  }

  // ---------------------------------------------------------------- оқушы кодын іске қосу
  const S = cfg.scripts || [], deferred = [], mods = new Map();
  let waiting = 0, parsed = false, onReady = [];
  const settle = () => { if (waiting > 0 && !--waiting) checkReady(); };
  function compiles(code) { try { new NF(code); return true; } catch (e) { return !(e instanceof SyntaxError); } }
  function classic(s) {
    if (s.skip) return;
    const el = D.createElement("script"), code = s.raw === undefined ? s.c : compiles(s.raw) && compiles(s.c) ? s.c : s.raw;
    el.text = code + "\n//# sourceURL=" + s.f;
    const old = cur;
    cur = s;
    try { D.head.append(el); } finally { cur = old; el.remove(); }
  }
  function moduleTag(code) {
    const el = D.createElement("script");
    el.type = "module";
    waiting++;
    el.onerror = () => { if (waiting) settle(); };
    el.textContent = code + ";__wd.done()\n//# sourceURL=wd-entry";
    D.head.append(el);
    el.remove();
  }
  const NEED = /(["'])wd-mod:([^"'\n]+)\1/g;
  const made = new Map();
  const blob = (c) => URL.createObjectURL(new Blob([c], { type: "text/javascript" }));
  function moduleUrl(f, path) {   // importmap жоқ ескі браузерде тәуелділік алдымен дайындалады
    if (made.has(f)) return made.get(f);
    if (path.includes(f)) throw new Error("Файлдар бірін-бірі айналып импорттап тұр: " + [...path, f].join(" -> "));
    const u = blob(cfg.mods[f].replace(NEED, (_, q, g) => q + moduleUrl(g, [...path, f]) + q));
    made.set(f, u);
    urls.set(u, f);
    return u;
  }
  function reactModule(name) {
    const R = W.AO17RE, m = { react: R.React, "react/jsx-runtime": R.jsx, "react/jsx-dev-runtime": R.jsx, "react-dom": R.dom, "react-dom/client": R.client }[name];
    const list = Object.keys(m).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== "default");
    return `const m = __wd.lib(${JSON.stringify(name)}); export default m; export const { ${list.map((k, i) => `${k}: e${i}`).join(", ")} } = m;`.replace(/export const \{ (.*) \} = m;/, (_, l) => `const { ${l} } = m; export { ${list.map((k, i) => `e${i} as ${k}`).join(", ")} };`);
  }
  if (cfg.mods && Object.keys(cfg.mods).length) {
    if (cfg.react) for (const n of ["react", "react/jsx-runtime", "react/jsx-dev-runtime", "react-dom", "react-dom/client"]) cfg.mods[n] = reactModule(n);
    if (HTMLScriptElement.supports && HTMLScriptElement.supports("importmap")) {
      const map = {};
      for (const f of Object.keys(cfg.mods)) { const u = blob(cfg.mods[f]); map["wd-mod:" + f] = u; urls.set(u, f); }
      const el = D.createElement("script");
      el.type = "importmap";
      el.textContent = JSON.stringify({ imports: map });
      D.head.append(el);
      el.remove();
    } else for (const f of Object.keys(cfg.mods)) try { moduleUrl(f, []); } catch (e) { report(e, ""); }
  }
  const imp = (f) => (made.size ? moduleUrl(f, []) : "wd-mod:" + f);
  function runModule(s) { if (!s.skip) moduleTag(`import ${JSON.stringify(imp(s.f))}`); }
  hide(W, "__wd", {
    run(k) {   // HTML-дегі <script> орнында тұрған шақыру: тегтің атрибуты мен мәтіні қалпына келеді
      const s = S[k], el = D.currentScript;
      if (el) { for (const a of Object.keys(s.a || {})) setA.call(el, a, s.a[a]); el.textContent = s.src ? "" : s.text || ""; if (!s.src) el.textContent = s.text; }
      if (s.skip) return;
      if (s.t === "module" || s.defer) deferred.push(s); else classic(s);
    },
    css(k) { const el = D.currentScript.previousElementSibling; D.currentScript.remove(); sheets.push([el, cfg.css[k]]); el.textContent = css(cfg.css[k]); },
    done: () => settle(), lib: (n) => ({ react: W.AO17RE.React, "react/jsx-runtime": W.AO17RE.jsx, "react/jsx-dev-runtime": W.AO17RE.jsx, "react-dom": W.AO17RE.dom, "react-dom/client": W.AO17RE.client }[n]),
    mod(f, ev, get) { mods.set(f, { ev, get }); },
    set loc(v) { go(v, "location"); }, go: (v) => go(v, "location"), reload: () => { visited.push("reload"); if (!TEST) post({ t: "nav", page: "", hash: "" }); },
    mount(App) {
      if (typeof App !== "function" && !(App && App.$$typeof)) throw new TypeError(`${cfg.react.app}: export default компонент (функция) болуы керек, қазір ${App === null ? "null" : typeof App}`);
      let el = D.getElementById("root");
      if (!el) { el = D.createElement("div"); el.id = "root"; D.body.prepend(el); }
      W.AO17RE.client.createRoot(el).render(W.AO17RE.React.createElement(App));
    },
  });

  // ---------------------------------------------------------------- дайын болу сәті
  const macro = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  const tick = async () => { await macro(); await macro(); await new Promise((r) => later(r, 0)); await macro(); };
  let loaded = false, isReady = false;
  async function checkReady() {
    if (!loaded || waiting || isReady) return;
    isReady = true;
    await tick();
    const af = D.querySelector("[autofocus]");
    if (af && active() === D.body) vfocus(af);
    onReady.forEach((f) => f());
    onReady = null;
    flush();
    post({ t: "ready", title: D.title, h: height(), failed });
    if (!TEST) { sizes(); titles(); }
  }
  const height = () => { const b = D.body, h = D.documentElement; if (!b) return 0; const m = getComputedStyle(b); return Math.ceil(Math.max(b.getBoundingClientRect().bottom + W.scrollY + (parseFloat(m.marginBottom) || 0), b.scrollHeight + (b.scrollHeight > b.clientHeight ? 0 : 0), h.scrollHeight > h.clientHeight ? h.scrollHeight : 0)); };
  function sizes() { let last = height(), n = 0; const up = () => { const h = height(); if (Math.abs(h - last) > 2 && n < 40) { n++; last = h; post({ t: "size", h }); } }; if (W.ResizeObserver) new ResizeObserver(up).observe(D.body); }
  function titles() { let last = D.title; new MutationObserver(() => { if (D.title !== last) { last = D.title; post({ t: "title", s: last }); } }).observe(D.head, { childList: true, subtree: true, characterData: true }); }
  D.addEventListener("readystatechange", () => {
    if (D.readyState !== "interactive" || parsed) return;
    parsed = true;
    if (cfg.server) classic(cfg.server);
    deferred.forEach((s) => (s.t === "module" ? runModule(s) : classic(s)));
    (cfg.entry || []).forEach((s) => (s.t === "module" ? runModule(s) : classic(s)));
    if (cfg.react && cfg.react.app) moduleTag(`import App from ${JSON.stringify(imp(cfg.react.app))};__wd.mount(App)`);
    if (waiting) later(() => { if (waiting) { waiting = 0; checkReady(); } }, 4000);
  });
  W.addEventListener("load", () => { loaded = true; checkReady(); });
  const nWrite = D.write.bind(D);
  D.write = (...a) => { if (D.readyState === "loading") nWrite(...a); else { note("document.write бет жүктеліп болған соң бүкіл мазмұнды өшіреді."); D.body.innerHTML = a.join(""); } };
  D.writeln = (...a) => D.write(...a, "\n");

  // ---------------------------------------------------------------- тексеру көмекшілері
  let H = null;
  function helpers(files) {
    files = files || {};
    class Fail extends Error {}
    let miss = "";
    const q = (sel, box) => { try { return [...(box || D).querySelectorAll(sel)].filter((x) => !hasA.call(x, "data-wd")); } catch (e) { throw new Fail(`Селектор қате жазылған: ${sel}`); } };
    const $ = (s, box) => { const r = q(s, box)[0] || null; if (!r) miss = s; return r; };
    const $$ = (s, box) => { const r = q(s, box); if (!r.length) miss = s; return r; };
    const need = (el, what) => { if (typeof el === "string") el = $(el); if (!el || (el.nodeType !== 1 && el.nodeType !== 9)) throw new Fail(miss ? `Бетте «${miss}» селекторына сай элемент табылмады.` : `${what}: элемент табылмады.`); return el; };
    const fire = (el, Cls, type, o) => el.dispatchEvent(new Cls(type, Object.assign({ bubbles: true, cancelable: true, composed: true, view: W }, o)));
    const setter = (el, k) => { const P = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement; return Object.getOwnPropertyDescriptor(P.prototype, k).set; };
    const changed = (el) => { fire(el, Event, "input", { cancelable: false }); fire(el, Event, "change", { cancelable: false }); };
    const hex = (n) => Math.round(n).toString(16).padStart(2, "0");
    let pen = null;
    function hue(v) {   // кез келген түс -> #rrggbb
      v = str(v).trim();
      let m = /^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+)(%?))?\)$/.exec(v);
      if (!m) {
        if (!CSS.supports("color", v)) return v;
        pen = pen || D.createElement("canvas").getContext("2d", { willReadFrequently: true });
        pen.clearRect(0, 0, 1, 1); pen.fillStyle = v; pen.fillRect(0, 0, 1, 1);
        const d = pen.getImageData(0, 0, 1, 1).data;
        m = [0, d[0], d[1], d[2], d[3] / 255];
      }
      const a = m[4] === undefined ? 1 : m[5] ? m[4] / 100 : +m[4];
      return a === 0 ? "transparent" : "#" + hex(m[1]) + hex(m[2]) + hex(m[3]) + (a < 0.999 ? hex(a * 255) : "");
    }
    const eq = (a, b, seen = []) => {
      if (Object.is(a, b)) return true;
      if (typeof a !== "object" || typeof b !== "object" || !a || !b || seen.some((x) => x[0] === a && x[1] === b)) return typeof a === "object" && a !== null && seen.some((x) => x[0] === a && x[1] === b);
      const s = [...seen, [a, b]];
      if (a instanceof Date && b instanceof Date) return +a === +b;
      if (a instanceof Set && b instanceof Set) return a.size === b.size && [...a].every((x) => b.has(x) || [...b].some((y) => eq(x, y, s)));
      if (a instanceof Map && b instanceof Map) return a.size === b.size && [...a].every(([k, v]) => b.has(k) && eq(v, b.get(k), s));
      if (Array.isArray(a) !== Array.isArray(b)) return false;
      const ka = Object.keys(a), kb = Object.keys(b);
      return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && eq(a[k], b[k], s));
    };
    let cmp = null;   // нәтиже тұрған жердегі өтпеген бірінші салыстыру: хабарда екі жағы да көрінеді
    const near = (a, b, tol = 1) => Math.abs(Number(a) - Number(b)) <= tol;
    const keep = (ok, o, a, b, tol) => { if (!ok && !cmp) cmp = { o, a, b, tol }; return ok; };
    const OPS = { "===": (a, b) => a === b, "==": (a, b) => a == b, "!==": (a, b) => a !== b, "!=": (a, b) => a != b, "<": (a, b) => a < b, "<=": (a, b) => a <= b, ">": (a, b) => a > b, ">=": (a, b) => a >= b };   // eslint-disable-line eqeqeq
    const compare = { op: (o, a, b) => keep(OPS[o](a, b), o, a, b), eq: (a, b) => keep(eq(a, b), "===", a, b), near: (a, b, t) => keep(near(a, b, t), "near", a, b, t === undefined ? 1 : t) };
    const LAT = { а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", і: "i", һ: "h", А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", У: "Y", Х: "X", І: "I" };
    const alike = (s) => [...s].map((c) => LAT[c] || c).join("");
    const show = (v, i) => { let s = typeof v === "string" ? v : flat(parts(v, 1, new Set())); const max = typeof v === "string" ? 64 : 110; if (s.length > max) { const a = typeof v === "string" ? Math.max(0, i - 24) : 0; s = (a ? "…" : "") + s.slice(a, a + max) + (a + max < s.length ? "…" : ""); } return "`" + (typeof v === "string" ? JSON.stringify(s) : s).replace(/`/g, "'") + "`"; };
    function differ() {
      if (!cmp) return "";
      let { o, a, b } = cmp;
      if (typeof b === "boolean" || typeof a === "boolean") return "";
      if ((b === null || b === undefined) && a instanceof Element) return `${show(a)} элементі бетте әлі тұр, ол болмауы керек.`;
      if (a instanceof Node || b instanceof Node) return "";
      let pre = "", hint = "";
      if (typeof a === "string" && typeof b === "string" && /^===?$/.test(o)) {
        const x = a.split("\n"), y = b.split("\n");
        if (y.length > 1 || x.length > 1) { const i = [...x, ...y].findIndex((_, k) => x[k] !== y[k]); if (i >= 0) { pre = `${i + 1}-жол. `; a = x[i]; b = y[i]; } }
        if (a === undefined) return `${pre}Мұнда ${show(b)} шығуы керек еді, бірақ бұл жол жоқ.`;
        if (b === undefined) return `${pre}Мұнда артық жол шықты: ${show(a)}.`;
        const f = (s) => s.replace(/\s+/g, " ").trim();
        if (alike(a) === alike(b)) hint = " Екеуі бірдей көрінеді, бірақ кей әріп басқа алфавиттен: ағылшынша «a» мен қазақша «а» - екі бөлек таңба."; else if (f(a) === f(b) || a.replace(/\s/g, "") === b.replace(/\s/g, "")) hint = " Айырмасы бос орында ғана."; else if (a.toLowerCase() === b.toLowerCase()) hint = " Айырмасы бас әріп пен кіші әріпте."; else if (f(a.replace(/[.,!?:;«»"'-]/g, "")) === f(b.replace(/[.,!?:;«»"'-]/g, ""))) hint = " Айырмасы тыныс белгісінде.";
      }
      let i = 0;
      if (typeof a === "string" && typeof b === "string") while (i < a.length && a[i] === b[i]) i++;
      const was = `${pre}Қазір: ${a === null || a === undefined ? `жоқ (\`${a}\`)` : a === "" ? "бос мәтін" : show(a, i)}.`, want = show(b, i);
      if (/^!==?$/.test(o)) return `${was} Дәл осы мән болмауы керек.`;
      return `${was} Керегі: ${o === "<=" ? want + " не одан аз" : o === ">=" ? want + " не одан көп" : o === "<" ? want + " мәнінен кіші" : o === ">" ? want + " мәнінен үлкен" : o === "near" ? want + " шамасында" : b === "" ? "бос мәтін" : want}.${hint}`;
    }
    const focusOf = (el) => { for (let p = el; p && p.nodeType === 1; p = p.parentElement) if (canFocus(p)) return p; return null; };
    const label = (el) => (el.closest ? el.closest("label") : null);
    async function click(el) {
      el = need(el, "click");
      const off = el.closest("button,input,select,textarea,option");
      if (off && (off.disabled || off.matches(":disabled"))) { await tick(); return false; }
      const o = { button: 0, detail: 1 };
      if (fire(el, PointerEvent, "pointerdown", { ...o, isPrimary: true, pointerType: "mouse" }) && fire(el, MouseEvent, "mousedown", o)) vfocus(focusOf(el) || (label(el) && label(el).control) || null);
      fire(el, PointerEvent, "pointerup", { ...o, isPrimary: true, pointerType: "mouse" });
      fire(el, MouseEvent, "mouseup", o);
      const by = el.closest("button,input"), f = by && by.form && /^(submit|image)$/.test(by.type) ? by.form : null;
      if (f && !f.noValidate && !by.formNoValidate && [...f.elements].some((x) => x.willValidate && !x.validity.valid)) { if (fire(el, MouseEvent, "click", o) === false) { /* тоқтатылды */ } else f.checkValidity(); } else el.click ? el.click() : fire(el, MouseEvent, "click", o);
      await tick();
      return true;
    }
    async function type(el, text, opt) {
      el = need(el, "type");
      if (!el.matches("input,textarea,[contenteditable]")) throw new Fail(`type(): <${el.localName}> - мәтін өрісі емес.`);
      if (el.disabled || el.readOnly) { await tick(); return; }
      vfocus(el);
      text = str(text);
      if (el.isContentEditable && !("value" in el)) { el.textContent = (opt && opt.add ? el.textContent : "") + text; fire(el, InputEvent, "input", { data: text, inputType: "insertText" }); await tick(); return; }
      const set = setter(el, "value"), whole = /^(date|time|month|week|datetime-local|color|range|file)$/.test(el.type), start = opt && opt.add ? el.value : "";
      if (!(opt && opt.add) && el.value !== "") { set.call(el, ""); fire(el, InputEvent, "input", { data: null, inputType: "deleteContentBackward", cancelable: false }); await macro(); }
      let v = start;
      for (const c of whole ? [text] : text) {
        if (el.maxLength >= 0 && v.length + c.length > el.maxLength) break;
        const key = c === "\n" ? "Enter" : c;
        if (!whole && !fire(el, KeyboardEvent, "keydown", { key })) continue;
        if (!whole && !fire(el, InputEvent, "beforeinput", { data: c, inputType: "insertText" })) continue;
        v = (whole ? "" : el.type === "number" ? v : el.value) + c;
        set.call(el, v);
        fire(el, InputEvent, "input", { data: c, inputType: "insertText", cancelable: false });
        if (!whole) fire(el, KeyboardEvent, "keyup", { key });
        await macro();
      }
      fire(el, Event, "change", { cancelable: false });
      await tick();
    }
    const CODES = { Enter: "Enter", " ": "Space", Space: "Space", Escape: "Escape", Tab: "Tab", Backspace: "Backspace", Delete: "Delete" };
    async function press(el, combo) {
      if (typeof el === "string" && combo === undefined) { combo = el; el = null; }
      el = el ? need(el, "press") : active();
      const p = str(combo) === "+" ? ["+"] : str(combo).split("+"), last = p.pop() || "+", key = { Space: " ", Esc: "Escape", Up: "ArrowUp", Down: "ArrowDown", Left: "ArrowLeft", Right: "ArrowRight" }[last] || last, has = (n) => p.some((x) => x.toLowerCase() === n);
      const o = { key, code: CODES[key] || (/^[a-z]$/i.test(key) ? "Key" + key.toUpperCase() : /^\d$/.test(key) ? "Digit" + key : key), ctrlKey: has("ctrl"), shiftKey: has("shift"), altKey: has("alt"), metaKey: has("meta") || has("cmd") };
      if (el !== D.body && el !== D && canFocus(el)) vfocus(el);
      const go = fire(el, KeyboardEvent, "keydown", o);
      if (go && key === "Tab") {
        const list = [...D.querySelectorAll(FOCUS)].filter((x) => canFocus(x) && x.tabIndex >= 0 && !(x.type === "radio" && x.name && !x.checked && [...D.getElementsByName(x.name)].some((y) => y.checked && y.form === x.form)));
        const order = [...list.filter((x) => x.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex), ...list.filter((x) => x.tabIndex === 0)], i = order.indexOf(active());
        vfocus(order[o.shiftKey ? (i < 0 ? order.length : i) - 1 : i + 1] || null);
      } else if (go && (key === "Enter" || key === " ") && el.matches && !o.ctrlKey && !o.altKey) {
        const btn = el.matches("button,summary,input[type=submit],input[type=button],input[type=reset]");
        if (btn || (key === "Enter" && el.matches("a[href]")) || (key === " " && el.matches("input[type=checkbox],input[type=radio]"))) { if (!el.disabled) { fire(el, KeyboardEvent, "keyup", o); await clickQuiet(el); return; } } else if (key === "Enter" && el.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file])") && el.form) {
          const b = [...el.form.elements].find((x) => /^(submit|image)$/.test(x.type) && x.matches("button,input"));
          if (b) { if (!b.disabled) await clickQuiet(b); } else if ([...el.form.elements].filter((x) => x.matches("input") && !/^(checkbox|radio|hidden|button|reset)$/.test(x.type)).length === 1) await submit(el.form);
        }
      } else if (go && /^Arrow/.test(key) && el.matches && el.matches("input[type=radio]") && el.name) {
        const g = [...D.getElementsByName(el.name)].filter((x) => x.type === "radio" && !x.disabled && x.form === el.form), i = g.indexOf(el), n = g[(i + (/Down|Right/.test(key) ? 1 : g.length - 1)) % g.length];
        if (n) { vfocus(n); n.click(); }
      }
      fire(el, KeyboardEvent, "keyup", o);
      await tick();
    }
    const clickQuiet = async (el) => { const f = el.form && /^(submit|image)$/.test(el.type) ? el.form : null; if (f && !f.noValidate && [...f.elements].some((x) => x.willValidate && !x.validity.valid)) { if (fire(el, MouseEvent, "click", {})) f.checkValidity(); } else el.click(); await tick(); };
    async function submit(f) {
      f = need(f, "submit");
      if (!(f instanceof HTMLFormElement)) f = f.closest("form") || need(null, "submit");
      if (!f.noValidate && !f.checkValidity()) { await tick(); return false; }
      let was = false;
      const h = () => { was = true; };
      W.addEventListener("submit", h, { capture: true, once: true });
      f.requestSubmit([...f.elements].find((x) => /^(submit|image)$/.test(x.type) && !x.disabled) || undefined);
      W.removeEventListener("submit", h, true);
      await tick();
      return was;
    }
    async function check(el, on = true) {
      el = need(el, "check");
      if (!el.matches("input[type=checkbox],input[type=radio]")) throw new Fail("check(): жалауша не ауыстырғыш батырма керек.");
      if (el.disabled || el.checked === !!on) { await tick(); return; }
      vfocus(el);
      el.click();
      await tick();
    }
    async function select(el, v) {
      el = need(el, "select");
      if (!(el instanceof HTMLSelectElement)) throw new Fail("select(): <select> элементі керек.");
      const want = [].concat(v).map(str), opt = [...el.options], hit = want.map((w) => opt.find((o) => o.value === w) || opt.find((o) => o.textContent.trim() === w));
      if (hit.some((x) => !x)) throw new Fail(`Тізімде «${want.filter((_, i) => !hit[i]).join(", ")}» нұсқасы жоқ.`);
      vfocus(el);
      if (el.multiple) opt.forEach((o) => { o.selected = hit.includes(o); }); else setter(el, "value").call(el, hit[0].value);
      changed(el);
      await tick();
    }
    let hovered = [];
    async function hover(el) {
      hovered.forEach((x) => delA.call(x, "data-wd-h"));
      hovered = [];
      if (el !== null) {
        el = need(el, "hover");
        fakeRules();
        for (let p = el; p && p.nodeType === 1; p = p.parentElement) { setA.call(p, "data-wd-h", ""); hovered.push(p); }
        fire(el, PointerEvent, "pointerover", { pointerType: "mouse" }); fire(el, MouseEvent, "mouseover"); hovered.forEach((x) => x.dispatchEvent(new MouseEvent("mouseenter"))); fire(el, MouseEvent, "mousemove");
      }
      finish();
      await tick();
      finish();
    }
    async function focus(el) { el = need(el, "focus"); fakeRules(); if (!canFocus(el)) throw new Fail(`<${el.localName}> элементіне пернетақтамен фокус қою мүмкін емес.`); vfocus(el); finish(); await tick(); }
    const css = (el, prop, pseudo) => { el = need(el, "css"); finish(); const s = getComputedStyle(el, pseudo || null), k = str(prop); return k.startsWith("--") ? s.getPropertyValue(k).trim() : k in s ? s[k] : s.getPropertyValue(k); };
    const visible = (el) => { if (typeof el === "string") el = D.querySelector(el); if (!el || !el.isConnected) return false; const s = getComputedStyle(el), r = el.getBoundingClientRect(); if (s.visibility !== "visible" || (!r.width && !r.height) || !el.getClientRects().length) return false; for (let p = el; p; p = p.parentElement) if (+getComputedStyle(p).opacity === 0) return false; return true; };
    const all = () => Object.keys(files).map((k) => files[k]).join("\n");
    const textOf = (el) => { el = need(el, "text"); return (el.textContent || "").replace(/\s+/g, " ").trim(); };
    const get = (n) => { for (const m of mods.values()) try { return m.ev(n); } catch (e) { if (!(e instanceof ReferenceError) || !/not defined|Can't find/.test(e.message)) throw e; } return (0, eval)(n); };
    return {
      Fail, differ, compare, miss: () => miss, clear: () => { miss = ""; cmp = null; }, setFiles(f) { files = f || {}; },
      api: {
        $, $$, text: textOf, css, rect: (el) => { finish(); return need(el, "rect").getBoundingClientRect(); }, click, type, press, check, select, submit, hover, focus, tick, eq, visible, get,
        wait: async (ms) => { await new Promise((r) => later(r, ms)); await tick(); },
        near,
        color: (el, prop) => (prop === undefined && typeof el === "string" ? hue(el) : (finish(), hue(css(el, prop || "color")))),
        src: (f) => { if (f === undefined) return all(); if (!(f in files)) throw new Fail(`${f} деген файл жоқ.`); return files[f]; },
        uses: (re, f) => { const t = f ? files[f] || "" : all(); return typeof re === "string" ? t.includes(re) : new RegExp(re.source, re.flags.replace("g", "")).test(t); },
        data: (f) => formData(need(f, "data")), logs, logged, alerts, sent, visited, requests: api.log, replies,
        mod: async (f) => { const m = mods.get(f); if (m && m.get) return m.get(); throw new Fail(`${f} модулі жүктелмеген.`); },
        server: { set: (k, v) => api.add(k, v), delay: (ms) => api.wait(ms), fail: (k, status = 500) => api.add(k, { status, body: { error: "Сервер қатесі" } }) },
        scheme: async (v) => { setLook({ scheme: v }); finish(); await tick(); }, motion: async (v) => { setLook({ motion: v }); finish(); await tick(); },
        width: () => { throw new Fail("width() жоқ: экран енін тексеру атына жаз (@w360)."); }, reload: () => { throw new Fail("await reload(); бөлек жол болып жазылуы керек."); },
      },
    };
  }
  function explain(e) {   // тексеру кезінде шыққан қате оқушыға түсінікті болуы керек
    if (H && e instanceof H.Fail) return e.message;
    if (!(e instanceof Error)) return str(e);
    const m = e.message, miss = H && H.miss();
    if (miss && e instanceof TypeError && /null|undefined/.test(m)) return `Бетте «${miss}» селекторына сай элемент табылмады.`;
    const r = e instanceof ReferenceError && (/^([\w$]+) is not defined|variable: ([\w$]+)/.exec(m) || []);
    if (r && (r[1] || r[2])) return `\`${r[1] || r[2]}\` деген атау табылмады: код ішінде дәл осылай жарияланған ба?`;
    if (/^Cannot access '([\w$]+)' before/.test(m)) return `\`${RegExp.$1}\` әлі дайын емес: код осы жерге жетпей қате беріп тоқтаған.`;
    if (e instanceof TypeError && /^([\w$.]+) is not a function/.test(m)) return `\`${RegExp.$1}\` - функция емес.`;
    return e.constructor === Error ? m : errText(e);
  }
  async function test(m) {
    if (!isReady) await new Promise((r) => onReady.push(r));
    if (!H) H = helpers(m.files); else H.setFiles(m.files);
    H.clear();
    const names = new Map();
    Object.entries(cfg.tops || {}).forEach(([f, l]) => l.forEach((n) => { if (!names.has(n)) names.set(n, f); }));
    const own = H.api;
    const scope = new Proxy({}, {
      has: (_, k) => typeof k === "string" && (k === "out" || k === "__cmp" || k in own || names.has(k)),
      get: (_, k) => { if (k === Symbol.unscopables) return undefined; if (k === "__cmp") return H.compare; if (k === "out") return logs.join("\n"); if (k in own) return own[k]; const f = mods.get(names.get(k)); if (!f) throw new ReferenceError(k + " is not defined"); return f.ev(k); },
      set: (_, k, v) => { const f = mods.get(names.get(k)); if (f) { W.__wdV = v; f.ev(`${k} = __wdV`); } return true; },
    });
    const build = (body) => new NF("__s", `with (__s) { return (async function () {\n${body}\n})(); }`);
    let ok = false, msg = "", kind = "";
    try {
      let fn;
      try { fn = build(`return (${m.code.replace(/;\s*$/, "")}\n);`); } catch (e) { fn = build(m.code); }
      let id;
      const r = await Promise.race([fn(scope), new Promise((_, no) => { id = later(() => no(new H.Fail(`Тексеру ${Math.round((m.timeout || 5000) / 1000)} секундта бітпеді: күткен әрекет болмады.`)), m.timeout || 5000); })]).finally(() => cancel(id));
      if (r === true) ok = true; else if (typeof r === "string") msg = r; else {
        kind = r === false ? "false" : r === undefined ? "undefined" : r === null ? "null" : "value";
        msg = H.differ() || (!r && H.miss() ? `Бетте «${H.miss()}» селекторына сай элемент табылмады.` : "");
      }
      if (ok && dead) ok = false;
    } catch (e) { kind = e instanceof SyntaxError ? "syntax" : e === STOP ? "stop" : "error"; msg = e === STOP ? "" : explain(e); if (kind === "syntax") msg = errText(e); }
    flush();
    post({ t: "res", id: m.id, ok, msg, kind, out: logs.slice(-3).join("\n").slice(0, 300) });
  }
  port.onmessage = (e) => {
    const m = e.data;
    if (m.t === "test") test(m);
    else if (m.t === "look") setLook(m.look);
    else if (m.t === "hash") { const el = D.getElementById(m.hash); if (el) { location.hash = m.hash; } }
    else if (m.t === "rpc") { const c = calls2.get(m.id); calls2.delete(m.id); if (c) { if (m.err) { const er = new Error(m.err); er.name = "SQLiteError"; c[1](er); } else c[0](m.res); } }
    else if (m.t === "out") { const f = () => post({ t: "out", id: m.id, logs: logs.slice(0, 400), failed, errs: oops.slice(0, 5).map((x) => (x instanceof Error ? errText(x) : str(x))) }); if (isReady) f(); else onReady.push(f); }
  };
};
