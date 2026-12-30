/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
/* AO17 Ауыл режимі: интернетсіз сынып (auyl.html).
     1) Мұғалім -> оқушы: үй тапсырмасының QR-коды. Сілтеме <бет>#task=KZT1.<base64url JSON>. Ішінде лекция («python:week-2») да, академия
        сабағы («business:b01») да бола алады. Оқушы сканерлегенде тапсырма оның құрылғысына жазылады («ao17:auyl:tasks»), орындалуы
        сол құрылғыдағы прогрестен өзі есептеледі: лекция - оқылғаны, академия сабағы - тесті тапсырылғаны (f белгісі болса, фильмі де).
        Код сырттан келеді, сондықтан академия кілті каталогпен (assets/js/ao-catalog.js) тексеріледі: онда жоқ сабақ қабылданбайды.
     2) Интернетсіз жүктеу: бір академияның беттері мен файлдары «ao17-pack-a-<id>» кэшіне, дауысы «ao17-pack-au-<id>» кэшіне, ортақ
        скрипт пен стильдер «ao17-pack-base» кэшіне сақталады; бүкіл сайт - «ao17-pack-v2». Офлайнда sw.js кэштен береді (бұл кэштер
        сайт жаңарғанда өшпейді, .mp3 дәл беттегі мекенжайымен ізделеді). Бұрынғы «ao17-pack-v1» бумасы ең соңғы қосалқы
        дереккөз болып қалады: бүкіл сайт қайта сақталғанда не оқушы «Ескісін өшіру» басқанда өшеді.
     3) Оқушы -> мұғалім: KZ1 кодтары (main.js summaryData) камерамен қатарынан сканерленеді, нәтиже «cs50kz:class» кестесіне түседі.
   Сервер де, тіркелу де жоқ. Таза функциялар Node-та тексеріледі (tests/academy/auyl.test.js): module.exports. */
(function (root) {
  "use strict";
  const HAS_DOM = typeof document !== "undefined" && typeof window !== "undefined";
  const PREFIX = "KZT1.", TASKS = "ao17:auyl:tasks", PACKS = "ao17:packs", SITE = "ao17:packs:site", PACK = "ao17-pack-v2", BASE = "ao17-pack-base", MAX = 40;
  const COURSES = ["x", "python", "sql", "ai", "web", "cpp", "java", "en", "math"];
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

  // ------------------------------------------------------------------ base64url (UTF-8)
  function b64url(s) {
    const b = typeof Buffer !== "undefined" ? Buffer.from(s, "utf8").toString("base64") : btoa(Array.from(new TextEncoder().encode(s), (x) => String.fromCharCode(x)).join(""));
    return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64url(s) {
    let b = s.replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    if (typeof Buffer !== "undefined") return Buffer.from(b, "base64").toString("utf8");
    return new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
  }

  // ------------------------------------------------------------------ кілттер мен каталог
  let CAT = null;
  const setCatalog = (c) => { CAT = c && Array.isArray(c.academies) ? c : null; };
  const catalog = () => CAT || (HAS_DOM && window.AO_CATALOG && Array.isArray(window.AO_CATALOG.academies) ? window.AO_CATALOG : null);
  const isCourse = (k) => { const m = /^([a-z]+):(week-(\d{1,3})|ai)$/.exec(k); return !!m && COURSES.includes(m[1]) && (m[2] !== "ai" || m[1] === "x"); };
  const isLesson = (k) => /^[a-z][a-z0-9]{1,15}:[a-z][a-z0-9-]{1,47}$/.test(k) && !isCourse(k);
  /** Академия сабағы: {a, L} не null. */
  function find(k) {
    const c = catalog(), p = String(k).split(":"), a = c && c.academies.find((x) => x.id === p[0]), L = a && a.lessons.find((x) => x.id === p[1]);
    return L ? { a, L } : null;
  }
  /** Сабақ кілті: «x:week-3», «x:ai», «math:week-40», «business:b01». loose - каталогсыз, тек пішіні тексеріледі (код жасағанда). */
  const validKey = (k, loose) => typeof k === "string" && (isCourse(k) || (isLesson(k) && (loose ? !catalog() || !!find(k) : !!find(k))));
  const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, " ").trim().slice(0, n);
  /** Күнтізбеде бар күн ғана: «2026-02-31» сырттан келсе, мерзімі жоқ деп саналады. */
  const realDay = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof d === "string" ? d : ""), x = m && new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return !!x && x.toISOString().slice(0, 10) === d; };
  function normTask(t, loose) {
    t = obj(t);
    const k = [...new Set((Array.isArray(t.k) ? t.k : []).filter((x) => validKey(x, loose)))].slice(0, MAX);
    if (!k.length) return null;
    const out = { v: 1, c: clean(t.c, 60), t: clean(t.t, 80) || "Тапсырма", d: realDay(t.d) ? t.d : "", m: clean(t.m, 200), k };
    if (t.f && k.some(isLesson)) out.f = 1;   // фильмі де керек: тек академия сабағына қатысты
    return out;
  }
  /** Бос өрістер кодқа кірмейді: QR неғұрлым қысқа болса, соғұрлым алыстан оқылады. */
  function pack(n) { const o = {}; Object.keys(n).forEach((x) => { if (n[x] !== "") o[x] = n[x]; }); return PREFIX + b64url(JSON.stringify(o)); }
  function encodeTask(t) { const n = normTask(t, true); return n ? pack(n) : null; }
  function raw(code) {
    const m = /KZT1\.([A-Za-z0-9_-]{4,3000})/.exec(String(code || ""));
    if (!m) return null;
    try { const d = JSON.parse(unb64url(m[1])); return d && d.v === 1 ? d : null; } catch (e) { return null; }
  }
  /** Код сырттан келеді: қатаң тексеріс, жарамсыз болса null. */
  function decodeTask(code) { const d = raw(code); return d ? normTask(d) : null; }
  /** Кодта академия сабағы бар ма: оны қабылдау үшін каталог жүктелуі керек. */
  const needsCatalog = (code) => { const d = raw(code); return !!d && Array.isArray(d.k) && d.k.some((k) => typeof k === "string" && isLesson(k)); };

  // ------------------------------------------------------------------ сілтеме мен орындалу
  const lessonHref = (a, L) => (a.type === "lab" ? `academy/3d/${L.lab}/${L.id}.html` : `academy/${a.id}/${L.id}.html`);
  function itemHref(k) {
    const p = k.split(":");
    if (isCourse(k)) return p[0] === "x" ? "lectures/" + p[1] + ".html" : p[0] + "/lectures/" + p[1] + ".html";
    const f = find(k);
    return f ? lessonHref(f.a, f.L) : `academy/${p[0]}/${p[1]}.html`;
  }
  const progressId = (k) => { const p = k.split(":"); return p[0] === "x" ? p[1] : k; };
  /** Академия сабағының күйі құрылғыдағы прогрестен: {quiz, w: көтерілген қанаттар}. get - localStorage.getItem сияқты функция. */
  function lessonState(k, get) {
    const J = (x) => { try { return obj(JSON.parse(get(x))); } catch (e) { return {}; } }, f = find(k);
    if (!f || !get) return { quiz: false, w: {} };
    const st = J("ao17:" + f.a.id), w = obj(obj(obj(st.fmt).w)[f.L.id]);
    if (f.a.type === "lab") {
      const n = new Set((Array.isArray(J("ao17:lab3d")[f.L.id]) ? J("ao17:lab3d")[f.L.id] : []).filter((q) => typeof q === "string" && !/:(predict|contrast)$/.test(q))).size;
      return { quiz: f.L.q > 0 && n >= f.L.q, w };
    }
    if (f.a.type === "ce") return { quiz: !!obj(obj(J("ao17:codeexam").lessons)[f.L.id]).done_at, w };
    return { quiz: obj(obj(st.lessons)[f.L.id]).quiz === true, w };
  }
  /** read - cs50kz:progress.read; today - «YYYY-MM-DD»; get - localStorage.getItem; films(k) - сабақта фильм бар ма (белгісіз болса, бар деп саналады). */
  function status(task, read, today, get, films) {
    read = read || {};
    const items = task.k.map((k) => {
      if (isCourse(k)) return { k, href: itemHref(k), done: !!read[progressId(k)] };
      const s = lessonState(k, get), film = !!task.f && (!films || films(k));
      return { k, href: itemHref(k), done: s.quiz && (!film || !!s.w.f), quiz: s.quiz, w: s.w, film };
    });
    const done = items.filter((x) => x.done).length;
    return { items, done, total: items.length, complete: done === items.length, late: !!(task.d && today && today > task.d && done < items.length) };
  }
  /** Тізімге қосу: бірдей тапсырма қайта қосылмайды (ескі, ұзын жазылған коды да), ең жаңасы басында, ең көбі 30. */
  function addTask(list, code) {
    const t = decodeTask(code);
    list = (Array.isArray(list) ? list : []).filter((x) => x && typeof x.code === "string");
    if (!t) return { list, added: false };
    const c = pack(t), same = (x) => { const o = x.code === c ? t : decodeTask(x.code); return !!o && pack(o) === c; };
    const out = list.filter((x) => !same(x));
    out.unshift({ code: c, at: Date.now() });
    return { list: out.slice(0, 30), added: true, task: t };
  }

  // ------------------------------------------------------------------ интернетсіз жүктеу: не керек
  /** sitemap.xml-ден сайт беттерінің салыстырмалы жолдары (prefix берілсе - тек сол бөлім). Сайттың түбірі - бірінші <loc>
      (sitemap жария мекенжаймен жазылған, ал бет басқа мекенжайда ашылуы мүмкін: жолдар ағымдағы түбірге қосылады). */
  function packUrls(xml, prefix) {
    const out = [], rx = /<loc>\s*([^<\s]+)\s*<\/loc>/g;
    let m, base = null;
    while ((m = rx.exec(String(xml)))) {
      const u = m[1].replace(/&amp;/g, "&");
      if (base === null) base = u.replace(/[^/]*$/, "");
      if (u.indexOf(base) !== 0) continue;
      const rel = u.slice(base.length);
      if (/^[a-z]+:|\.\./i.test(rel) || (prefix && rel.indexOf(prefix) !== 0)) continue;
      if (!out.includes(rel)) out.push(rel);
    }
    return out;
  }
  /** Беттің өз файлдары: script src, stylesheet, img/source src (тек осы сайт, бейне емес). */
  function assetsOf(html, pageUrl, base) {
    const out = [], rx = /<(?:script[^>]*\ssrc|link[^>]*\shref|img[^>]*\ssrc|source[^>]*\ssrc)=["']([^"'#]+)["']/gi;
    let m;
    while ((m = rx.exec(String(html)))) {
      if (/^link/i.test(m[0].slice(1)) && !/rel=["'](?:stylesheet|manifest|icon)/i.test(m[0])) continue;
      let u;
      try { u = new URL(m[1], pageUrl).href.split("#")[0]; } catch (e) { continue; }
      if (u.indexOf(base) !== 0 || /\.(mp4|webm|mov|mp3)(\?|$)/i.test(u)) continue;
      if (!out.includes(u)) out.push(u);
    }
    return out;
  }
  /** Академияның беттері: каталогтағы сабақтар, картадағы беттер, басты беті. */
  function academyPages(id, xml) {
    const c = catalog(), a = c && c.academies.find((x) => x.id === id), s = c && (c.site || []).find((x) => x.id === id), more = c && obj(c.more)[id];
    const out = [(s && s.h) || `academy/${id}/index.html`].concat(a ? a.lessons.map((L) => lessonHref(a, L)) : (more || []).map((r) => r[1]), packUrls(xml || "", `academy/${id}/`));
    return [...new Set(out.map((u) => u.split("#")[0]).filter((u) => /^[a-z0-9][\w./-]*\.html$/i.test(u) && !u.includes("..")))];
  }
  /** Беттегі дыбыс: мекенжайы дәл беттегідей (нұсқа белгісімен), сонда sw.js оны таба алады. */
  const audioOf = (html, base) => [...new Set((String(html).match(/assets\/audio\/[\w./-]+\.mp3(?:\?[\w.=&-]+)?/g) || []).map((x) => base + x))];
  /** Талап бойынша жүктелетін файлдар: беттің data-* белгілері мен скрипттің ішіндегі «assets/...» жолдары; стильдің url()-дері. */
  function lateOf(text, url, base) {
    const out = [], add = (x, from) => { try { const u = new URL(x, from).href.split("#")[0]; if (u.indexOf(base) === 0) out.push(u); } catch (e) { /* жол емес */ } };
    if (/\.css$/.test(url)) for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) { if (!/^data:|^(?:#|%23)/.test(m[1])) add(m[1], url); }
    if (/\.js$/.test(url)) for (const m of text.matchAll(/["'`]((?:assets|academy)\/[\w./-]+\.(?:js|css|svg|webp|jpg|png|woff2|json|wasm))["'`]/g)) add(m[1], base);
    if (/\.html$/.test(url)) for (const m of text.matchAll(/\sdata-[\w-]+="([^"\s]+\.(?:js|css|svg|webp|jpg|png|json))"/g)) add(m[1], /^(?:assets|academy)\//.test(m[1]) ? base : url);
    return [...new Set(out)];
  }
  /** Сабақ-фильмнің суреттері: жолдарын ao-wings.js өзі құрастырады, сондықтан беттен де, скрипттен де табылмайды.
      Тізім assets/img/wings/*.svg файлдарымен бірдей болуы керек (tests/academy/auyl.test.js тексереді). */
  const FILM = [].concat(...["b", "m", "ml", "n"].map((w) => ["calm", "happy", "laugh", "think", "worried", "wow"].map((m) => `${w}-${m}`)),
    ["city", "class", "lab", "market", "night", "office", "sea", "space", "steppe", "yurt"].map((b) => "bg-" + b)).map((f) => `assets/img/wings/${f}.svg`);
  /** Жабық беттің қабығы (tools/gate.py): мазмұны серверде, сондықтан бумаға кірмейді. */
  const isShell = (html) => html.length < 3000 && html.includes("ao-gate.js");
  /** Академия бумасына кіретін, бірақ бетте көрсетілмейтін файлдар: бары ғана алынады. */
  const EXTRA = (id) => [...FILM, "komekshi.html", "assets/js/ao-komekshi.js", "assets/data/quiz.js", "assets/js/ao-a11y.js", "assets/css/academies.css", "assets/js/ao-wings-games.js", "assets/css/ao-wings-games.css", "assets/js/ao-wings-class.js", "assets/css/ao-wings-class.css", "assets/js/ao-auyl.js", "assets/vendor/qrcode/qrcode.js",
    "assets/js/ao-catalog.js", "assets/js/ao-acad.js", `academy/${id}/exam.html`, `academy/${id}/review.html`, `academy/${id}/bank.js`, `academy/${id}/plan.js`, "academy/plan-index.js"];
  /** Файл көлемі адам тілінде: «820 КБ», «3,4 МБ». */
  const size = (n) => (n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " КБ" : (n / 1048576).toFixed(n < 104857600 ? 1 : 0).replace(".", ",") + " МБ");
  const cacheOf = (id, rel) => (/\.mp3(\?|$)/.test(rel) ? "ao17-pack-au-" + id : rel.indexOf("assets/") === 0 ? BASE : "ao17-pack-a-" + id);

  const API = { encodeTask, decodeTask, needsCatalog, setCatalog, validKey, find, itemHref, progressId, lessonState, status, addTask, packUrls, assetsOf, academyPages, audioOf, lateOf, cacheOf, size, isShell, PACK, PACKS, TASKS, EXTRA, FILM };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (!HAS_DOM) return;
  root.AO17Auyl = API;

  // ================================================================== бет
  const K = window.CS50KZ;
  if (!K) return;
  const ROOT = K.ROOT_URL, esc = K.escapeHtml;
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* сақтау қолжетімсіз */ } };
  const ls = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  /** Сақталған тізім бүлінген болса да, бет ашылуы керек: жарамды жазбалары ғана алынады. */
  const tasks = () => { const l = J(TASKS, []); return Array.isArray(l) ? l.filter((x) => x && typeof x.code === "string") : []; };
  const packs = () => { const o = obj(J(PACKS, {})), out = {}; Object.keys(o).forEach((id) => { const m = obj(o[id]); if (/^\d{4}-\d{2}-\d{2}$/.test(m.at)) out[id] = { at: m.at, n: +m.n || 0, b: +m.b || 0, au: m.au ? 1 : 0, ok: m.ok ? 1 : 0, v: String(m.v || ""), t: String(m.t || ""), h: String(m.h || "") }; }); return out; };
  const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const MON = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
  const day = (d) => { const p = d.split("-").map(Number); return `${p[2]} ${MON[p[1] - 1] || ""}`; };
  const course = (id) => (K.COURSE_META || []).find((c) => c.id === id);
  const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
  const CHECK = ic('<path d="M20 6 9 17l-5-5"/>');
  /** Кілттің аты: [атауы, қайдан]. */
  function label(k) {
    const p = k.split(":"), f = isCourse(k) ? null : find(k);
    if (f) return [f.L.t, f.a.kk];
    const c = course(p[0]) || { name: p[0] };
    const n = p[1] === "ai" ? "AI" : K.unitLabel ? K.unitLabel(p[0], +p[1].slice(5)) : +p[1].slice(5) + "-сабақ", t = titleOf(k);
    return [t && t !== n ? `${n}: ${t}` : n, c.name];
  }
  /** Лекцияның аты («Массивтер») курстың өз тізімінде: керек курсы ғана жүктеледі. */
  const titleOf = (k) => { const p = k.split(":"), l = (p[0] === "x" ? window.CS50KZ_LECTURES : obj(window.CS50KZ_COURSE_LECTURES)[p[0]]) || [], h = `lectures/${p[1]}.html`, m = l.find((x) => x.url && String(x.url).endsWith(h)); return m && m.title ? String(m.title) : ""; };
  const loadTitles = (ids) => Promise.all([...new Set(ids)].map((c) => K.loadScript(c === "x" ? "assets/data/lectures.js" : `${c}/data/lectures.js`).catch(() => {})));
  const loadCatalog = () => (catalog() ? Promise.resolve() : K.loadScript("assets/js/ao-catalog.js"));

  // Сілтемемен келген тапсырманы қабылдау (кез келген бетте)
  const hm = /[#&]task=(KZT1\.[A-Za-z0-9_-]+)/.exec(location.hash);
  const arrived = !hm ? Promise.resolve(false) : (needsCatalog(hm[1]) ? loadCatalog() : Promise.resolve()).then(() => {
    const r = addTask(tasks(), hm[1]);
    history.replaceState(null, "", location.pathname + location.search);
    if (r.added) S(TASKS, r.list);
    K.toast(r.added ? "Тапсырма жазылды: " + r.task.t : "Тапсырма коды қате");
    return r.added;
  }).catch(() => { K.toast("Тапсырманы тексере алмадым. Интернетті қосып, кодты қайта сканерле."); return false; });

  const page = document.querySelector(".auyl");
  if (!page) return;
  const $ = (s, r) => (r || page).querySelector(s), $$ = (s, r) => [...(r || page).querySelectorAll(s)];
  const FMT = [["r", "Оқу", "s1"], ["f", "Көру", "wp-f"], ["a", "Тыңдау", "wp-a"], ["c", "Комикс", "wp-c"], ["t", "Құрал", "tool"], ["s", "Жағдаят", "wp-s"], ["g", "Ойын", "wp-g"], ["k", "Карточка", "wp-k"]];
  const formats = (k) => { const p = k.split(":"); return obj(obj(window.AO17Formats)[p[0]])[p[1]] || ""; };
  const hasFilm = (k) => !window.AO17Formats || formats(k).includes("f");

  // ------------------------------------------------------------------ 1) оқушы: менің тапсырмаларым
  let undo = null;
  function drawMine() {
    const box = $("[data-au-mine]"), read = obj(obj(J("cs50kz:progress", {})).read), today = todayKey();
    const rows = tasks().map((x) => { const t = decodeTask(x.code); return t ? { x, t, s: status(t, read, today, ls, hasFilm) } : null; }).filter(Boolean);
    const back = undo ? '<p class="au-undo" role="status">Тапсырма өшірілді. <button type="button" class="au-link-b" data-au-undo>Қайтару</button></p>' : "";
    if (!rows.length) { box.innerHTML = back + '<p class="au-empty">Мұғалімнің QR-кодын телефон камерасымен сканерлесең, тапсырма осында жазылады.</p>'; return; }
    box.innerHTML = back + rows.map((r) => {
      const open = r.s.items.find((it) => !it.done), when = r.t.d ? `Мерзімі: ${day(r.t.d)}` : "";
      return `<article class="au-task${r.s.complete ? " done" : ""}"><header><h3>${esc(r.t.t)}</h3><p>${[r.t.c, when].filter(Boolean).map(esc).join(" · ")}${r.s.late ? '<em class="au-late">мерзімі өтті</em>' : ""}</p></header>
        ${r.t.m ? `<p class="au-msg">${esc(r.t.m)}</p>` : ""}
        <ol>${r.s.items.map((it) => {
          const [t, from] = label(it.k), fs = isCourse(it.k) ? "" : formats(it.k), todo = isCourse(it.k) ? "" : it.film ? ` Керегі: фильм ${it.w.f ? "көрілді" : "әлі көрілмеді"}, тест ${it.quiz ? "тапсырылды" : "әлі тапсырылмады"}.` : ` Керегі: тест ${it.quiz ? "тапсырылды" : "әлі тапсырылмады"}.`;
          return `<li class="${it.done ? "ok" : ""}"><i class="au-st">${it.done ? CHECK : ""}</i><div><a href="${esc(ROOT + it.href)}">${esc(t)}</a><small>${esc(from)}.${todo}</small>${fs.length > 2 ? `<ul class="au-fm" aria-label="Сабақтың форматтары">${FMT.filter((f) => fs.includes(f[0])).map((f) => `<li><a href="${esc(ROOT + it.href)}#${f[2]}"${it.w && it.w[f[0]] ? ' class="on"' : ""}>${f[1]}${it.w && it.w[f[0]] ? '<span class="sr-only">, өттің</span>' : ""}</a></li>`).join("")}<li><a href="${esc(ROOT + it.href)}#quiz"${it.quiz ? ' class="on"' : ""}>Тест${it.quiz ? '<span class="sr-only">, тапсырдың</span>' : ""}</a></li></ul>` : ""}</div></li>`;
        }).join("")}</ol>
        <footer><span class="au-bar" aria-hidden="true"><i style="transform:scaleX(${r.s.done / r.s.total})"></i></span><p class="au-progress">${r.s.done}/${r.s.total} орындалды</p>${open ? `<a class="btn gold" href="${esc(ROOT + open.href)}">${r.s.done ? "Жалғастыру" : "Бастау"}</a>` : ""}<button type="button" class="au-del" data-code="${esc(r.x.code)}" aria-label="${esc(r.t.t)}: тапсырманы өшіру">Өшіру</button></footer></article>`;
    }).join("");
  }
  page.addEventListener("click", (e) => {
    const b = e.target.closest(".au-del, [data-au-undo]");
    if (!b) return;
    const list = tasks();
    if (b.matches(".au-del")) { undo = list; S(TASKS, list.filter((x) => x.code !== b.dataset.code)); } else { S(TASKS, undo); undo = null; }
    drawMine();
    const f = $("[data-au-undo]") || $("#my h2"); if (f) { if (f.tagName === "H2") f.tabIndex = -1; f.focus(); }
  });

  // ------------------------------------------------------------------ 2) мұғалім: үй тапсырмасы
  const picked = new Set();
  function initGive() {
    const f = $("[data-au-form]"), sel = $("[data-au-course]", f), list = $("[data-au-items]", f), chosen = $("[data-au-chosen]", f), film = $("[data-au-film]", f), out = $("[data-au-qr]"), C = catalog();
    const groups = C ? (C.groups || [["", "Академиялар"]]).map(([g, name]) => [name, C.academies.filter((a) => a.g === g || !g).map((a) => ["a:" + a.id, a.kk])]) : [];
    groups.push(["Курстардың лекциялары", (K.COURSE_META || []).map((c) => [c.id, `${c.name}: ${c.title}`])]);
    sel.innerHTML = groups.filter((g) => g[1].length).map(([n, os]) => `<optgroup label="${esc(n)}">${os.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("")}</optgroup>`).join("");
    const keys = (v) => {
      if (v.slice(0, 2) === "a:") { const a = C.academies.find((x) => x.id === v.slice(2)); return a.lessons.map((L) => a.id + ":" + L.id); }
      if (v === "x") return (K.ORDER || []).map((w) => "x:" + w);
      return Array.from({ length: (course(v) || {}).total || 0 }, (_, i) => `${v}:week-${i}`);
    };
    const drawItems = async () => {
      const now = sel.value;
      if (now.slice(0, 2) !== "a:") { await loadTitles([now]); if (sel.value !== now) return; }
      list.innerHTML = keys(sel.value).map((k, i) => { const fs = formats(k), has = fs.length > 2 ? `<small>${FMT.filter((x) => "facsg".includes(x[0]) && fs.includes(x[0])).map((x) => x[1].toLowerCase()).join(", ")}</small>` : "";
        return `<label><input type="checkbox" value="${esc(k)}"${picked.has(k) ? " checked" : ""}><span>${isCourse(k) ? "" : `<b>${i + 1}</b> `}${esc(label(k)[0])}${has}</span></label>`; }).join("");
      list.scrollTop = 0;
    };
    const drawChosen = () => {
      const ks = [...picked];
      chosen.innerHTML = ks.length ? `<ul class="au-chips" aria-label="Таңдалған сабақтар">${ks.map((k) => `<li><span>${esc(label(k)[0])}<small>${esc(label(k)[1])}</small></span><button type="button" data-rm="${esc(k)}" aria-label="${esc(label(k)[0])}: алып тастау">${ic('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>')}</button></li>`).join("")}</ul>` : '<p class="au-empty">Сабақ әлі таңдалған жоқ.</p>';
      film.hidden = !ks.some((k) => isLesson(k) && formats(k).includes("f"));
    };
    sel.addEventListener("change", drawItems);
    list.addEventListener("change", (e) => {
      const k = e.target.value;
      if (e.target.checked && picked.size >= MAX) { e.target.checked = false; K.toast(`Бір тапсырмаға ${MAX} сабақтан артық сыймайды`); return; }
      if (e.target.checked) picked.add(k); else picked.delete(k);
      drawChosen();
    });
    chosen.addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (!b) return; picked.delete(b.dataset.rm); drawChosen(); $$("input", list).forEach((x) => { x.checked = picked.has(x.value); }); const n = $("[data-rm]", chosen) || sel; n.focus(); });
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = (n) => $(`[name=${n}]`, f).value, ks = [...picked], one = ks.length ? label(ks[0])[0].slice(0, 56) + (ks.length > 1 ? ` және тағы ${ks.length - 1}` : "") : "";
      const code = encodeTask({ c: v("c"), t: v("t") || one, d: v("d"), m: v("m"), k: ks, f: !film.hidden && $("[name=f]", f).checked ? 1 : 0 });
      if (!code) { out.innerHTML = '<p class="au-err" role="alert">Кемінде бір сабақты белгіле.</p>'; return; }
      const url = ROOT + "auyl.html#task=" + code, t = decodeTask(code) || { t: one || "Тапсырма", c: "", d: "", m: "" };
      out.innerHTML = `<div class="au-qrbox"><div class="au-qrimg"></div><div class="au-qrt"><h3 tabindex="-1">${esc(t.t)}</h3><p class="au-qm">${[t.c, t.d ? "Мерзімі: " + day(t.d) : "", `${ks.length} сабақ`].filter(Boolean).map(esc).join(" · ")}</p>${t.m ? `<p class="au-qn">${esc(t.m)}</p>` : ""}
          <ul>${ks.slice(0, 8).map((k) => `<li>${esc(label(k)[0])}</li>`).join("")}${ks.length > 8 ? `<li>тағы ${ks.length - 8}</li>` : ""}</ul>
          <p class="au-how">Оқушы телефон камерасымен сканерлейді, тапсырма соның құрылғысына жазылады.</p>
          <label class="au-f au-noprint" for="au-link">Сілтемесі<input id="au-link" class="au-link" readonly value="${esc(url)}"></label>
          <p class="au-noprint au-acts"><button type="button" class="btn secondary au-copy">Сілтемені көшіру</button> <button type="button" class="btn secondary" data-au-print>Басып шығару</button></p></div></div>`;
      $(".au-copy", out).addEventListener("click", () => { const i = $(".au-link", out); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject(new Error())).then(() => K.toast("Көшірілді"), () => { document.execCommand("copy"); K.toast("Көшірілді"); }); });
      $("[data-au-print]", out).addEventListener("click", () => {
        document.body.classList.add("au-printing");
        const off = () => { document.body.classList.remove("au-printing"); removeEventListener("afterprint", off); };
        addEventListener("afterprint", off); window.print(); setTimeout(off, 1500);
      });
      K.loadScript("assets/vendor/qrcode/qrcode.js").then(() => {
        const q = window.qrcode(0, url.length > 500 ? "L" : "M"); q.addData(url); q.make();
        const g = $(".au-qrimg", out); g.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
        const s = $("svg", g); s.setAttribute("role", "img"); s.setAttribute("aria-label", "Тапсырманың QR-коды");
      }).catch(() => { $(".au-qrimg", out).textContent = "QR салынбады: сілтемені көшіріп жібер."; });
      $("h3", out).focus({ preventScroll: true });
      out.scrollIntoView({ block: "nearest" });
    });
    // auyl.html?lesson=business/b01: сабақ жоспарынан келгенде сабақ белгіленіп тұрады
    const want = (new URLSearchParams(location.search).get("lesson") || "").replace("/", ":");
    if (validKey(want)) { picked.add(want); if (isLesson(want)) sel.value = "a:" + want.split(":")[0]; $("#give").scrollIntoView(); }
    drawItems(); drawChosen();
  }

  // ------------------------------------------------------------------ 3) мұғалім: сыныпты камерамен жинау
  function initScan() {
    const scanB = $("[data-au-scan]"), scanOut = $("[data-au-scanout]");
    if (!("BarcodeDetector" in window) || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
      scanB.hidden = true;
      scanOut.textContent = "Бұл браузер бетте QR оқи алмайды. Оқушының кодын телефонның өз камерасымен сканерле: мұғалім беті ашылып, оқушы өзі қосылады.";
      return;
    }
    let stream = null, timer = null;
    const seen = {};
    const stop = () => { clearInterval(timer); timer = null; if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; scanB.textContent = "Камерамен сканерлеу"; const v = $(".au-video"); if (v) v.remove(); };
    scanB.addEventListener("click", () => {
      if (stream) return stop();
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((s) => {
        stream = s; scanB.textContent = "Тоқтату";
        const v = document.createElement("video"); v.className = "au-video"; v.setAttribute("playsinline", ""); v.muted = true; v.srcObject = s;
        scanB.parentNode.after(v); v.play();
        const det = new window.BarcodeDetector({ formats: ["qr_code"] });
        timer = setInterval(() => {
          det.detect(v).then((codes) => codes.forEach((c) => {
            const m = /KZ1\.[A-Za-z0-9_-]+/.exec(c.rawValue || "");
            if (!m || seen[m[0]] || !K.parseCode) return;
            const d = K.parseCode(m[0]);
            if (!d) return;
            seen[m[0]] = 1;
            const cl = J("cs50kz:class", []), cls = Array.isArray(cl) ? cl.filter(Boolean) : [], i = cls.findIndex((x) => (d.i && x.i ? x.i === d.i : String(x.n).toLowerCase() === d.n.toLowerCase()));
            if (i >= 0) cls[i] = d; else cls.push(d);
            S("cs50kz:class", cls);
            scanOut.textContent = "Қосылды: " + d.n + ". Сыныпта " + cls.length + " оқушы.";
          })).catch(() => { /* кадр оқылмады */ });
        }, 400);
      }).catch(() => { scanOut.textContent = "Камераға рұқсат берілмеді."; });
    });
  }

  // ------------------------------------------------------------------ 4) интернетсіз жүктеу
  const rel = (u) => u.slice(ROOT.length);
  async function pool(list, n, fn) { const q = list.slice(); await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }
  // Бұл белгімен сұралған файлды sw.js желіден тікелей береді: өз кэшіне екінші рет сақтамайды, баяу желіде ескісін қайтармайды
  const NET = { "x-ao17-pack": "1" };
  const get = async (u, signal) => { const r = await fetch(u, { cache: "no-cache", signal, headers: NET }); if (!r.ok || r.redirected) { const e = new Error("HTTP " + r.status); e.code = r.status; throw e; } return r; };
  /** Сурет пен дауыстың көлемі жүктемей-ақ белгілі: сервердің Content-Length жауабы. */
  const weigh = async (u, signal) => { const r = await fetch(u, { method: "HEAD", cache: "no-cache", signal, headers: NET }); if (!r.ok) { const e = new Error("HTTP " + r.status); e.code = r.status; throw e; } return +r.headers.get("content-length") || 0; };
  /** sw.js-тің қазіргі нұсқасы (кэшінің аты): бума қай шығарылымда сақталғанын білу үшін. */
  const release = async () => (await caches.keys()).filter((k) => /^cs50kz-v/.test(k)).pop() || "";
  /** Бумаға салу. Сол файл sw.js кэшінде де болса, ол да жаңарады: әйтпесе интернетсіз ескісі ашылады. */
  async function keep(name, u, r) {
    const now = await release();
    if (now) { const c = await caches.open(now); if (await c.match(u)) await c.put(u, r.clone()); }
    await (await caches.open(name)).put(u, r);
  }
  /** Сақталған көшірме серверде тұрғанымен бірдей ме: мәтін сөзбе-сөз, сурет пен дауыс көлемімен салыстырылады. */
  async function same(name, u, text, len) {
    const r = (await caches.has(name)) && (await (await caches.open(name)).match(u));
    if (!r) return false;
    if (text !== null) return (await r.text()) === text;
    const n = +r.headers.get("content-length") || 0;
    return !n || !len || n === len;
  }
  const full = (e) => e && (e.name === "QuotaExceededError" || /quota/i.test(e.message || ""));
  /** Академияның файлдары: беттері мен скрипттері оқылып (мәтін, сақталғанда қайта жүктелмейді), сурет пен дауыстың тізімі мен көлемі шығады. */
  async function survey(id, signal, step) {
    const xml = await get(ROOT + "sitemap.xml", signal).then((r) => r.text()).catch((e) => { if (e.name === "AbortError") throw e; return ""; });
    const files = new Map(), audio = new Map(), good = new Set(), pages = academyPages(id, xml).map((x) => ROOT + x), extra = EXTRA(id).map((x) => ROOT + x), late = [];
    let python = false, done = 0, lost = 0, shut = 0;
    const scan = async (u) => {
      if (files.has(u)) return;
      files.set(u, 0);
      try {
        const name = cacheOf(id, rel(u));
        if (!/\.(html|css|js|svg|json)$/.test(u)) { const n = await weigh(u, signal); files.set(u, n); if (await same(name, u, null, n)) good.add(u); step(++done); return; }
        const b = await (await get(u, signal)).blob(), text = await b.text();
        if (/\.html$/.test(u) && isShell(text)) { files.delete(u); shut++; step(++done); return; }
        files.set(u, b.size);
        if (await same(name, u, text)) good.add(u);
        if (/\.html$/.test(u)) { assetsOf(text, u, ROOT).forEach((x) => late.push(x)); audioOf(text, ROOT).forEach((x) => audio.set(x, 0)); python = python || /"lang":"python"/.test(text); }
        if (!/\/main\.js$|\/ao-auyl\.js$|\/ao-catalog\.js$|plan\.js$|bank\.js$/.test(u)) lateOf(text, u, ROOT).forEach((x) => late.push(x));
      } catch (e) { if (e.name === "AbortError") throw e; files.delete(u); if (!e.code || e.code >= 500) lost++; }
      step(++done);
    };
    await pool(pages, 4, (u) => scan(u));
    await pool(extra, 4, (u) => scan(u));
    for (let i = 0; i < 3 && late.length; i++) { const q = [...new Set(late.splice(0))].filter((u) => !files.has(u)); await pool(q, 6, (u) => scan(u)); }
    await pool([...audio.keys()], 4, async (u) => { try { const n = await weigh(u, signal); audio.set(u, n); if (await same(cacheOf(id, rel(u)), u, null, n)) good.add(u); } catch (e) { if (e.name === "AbortError") throw e; audio.delete(u); if (!e.code || e.code >= 500) lost++; } });
    if (lost) throw new Error("offline");   // бір файлы тексерілмей қалса, көлемі де, бумасы да толық емес болып шығады
    return { id, files, audio, good, shut, python, pages: [...files.keys()].filter((u) => /\.html$/.test(u)).length };
  }
  function initPack() {
    const box = $("[data-au-pack]"), sel = $("[data-au-ac]", box), plan = $("[data-au-plan]", box), run = $("[data-au-run]", box), bar = $("progress", box), info = $("[data-au-packinfo]", box), saved = $("[data-au-saved]", box), sizeB = $("[data-au-size]", box), C = catalog();
    let job = null, V = null;
    const say = (t) => { info.textContent = t; };
    const names = C ? (C.site ? C.site : C.academies).map((a) => [a.id, a.kk]) : [], nameOf = (id) => (names.find((x) => x[0] === id) || [id, id])[1], homeOf = (id) => (((C && C.site) || []).find((x) => x.id === id) || {}).h || `academy/${id}/index.html`;
    sel.innerHTML = names.map(([id, kk]) => `<option value="${esc(id)}">${esc(kk)}</option>`).join("");
    const from = (new URLSearchParams(location.search).get("lesson") || "").split("/")[0]; if (names.some((x) => x[0] === from)) sel.value = from;
    if (!("caches" in window)) { say("Бұл браузер беттерді интернетсіз сақтай алмайды: Chrome, Edge не Safari-дің жаңа нұсқасын қолдан."); $$("button", box).forEach((b) => { b.disabled = true; }); return; }
    const store = () => { if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then((e) => { if (e.usage) $("[data-au-storage]", box).textContent = `Осы құрылғыда сайт алып тұрған орын: ${size(e.usage)}.`; }).catch(() => {}); };
    const busy = (on) => { run.hidden = !on; bar.value = 0; [sizeB, sel, ...$$("[data-au-go], [data-au-get], [data-del], [data-re]", box)].forEach((b) => { b.disabled = on; }); };
    const siteNote = () => { const m = obj(J(SITE, null)); return /^\d{4}-\d{2}-\d{2}$/.test(m.at) ? { at: m.at, n: +m.n || 0, b: +m.b || 0, ok: m.ok ? 1 : 0, v: String(m.v || "") } : null; };
    /** Бұрынғы шығарылымның бумасы бар ма (белгісін sw.js қояды); old(false) буманы да, белгіні де өшіреді. */
    const old = async (stay) => {
      const now = await release(), c = now && (await caches.open(now)), u = ROOT + "__old-pack";
      if (stay === false) { await caches.delete("ao17-pack-v1"); return c ? c.delete(u) : false; }
      return !!(c && (await c.match(u)) && (await caches.has("ao17-pack-v1")));
    };
    const drawSaved = async () => {
      const M = packs(), now = await release(), rows = [], stale = (m) => !!(m.v && now && m.v !== now);
      const row = (id, name, m, au) => `<li><div>${name}<small>${[m.ok ? "" : "толық емес", m.n ? `${m.n} файл, ${size(m.b)}` : ""].filter(Boolean).join(", ")}${au ? ", дауысымен" : ""} · ${esc(day(m.at))}${m.ok && stale(m) ? ". Содан бері сайт жаңарды" : ""}</small></div><button type="button" class="btn secondary" data-re="${esc(id)}" aria-label="${esc(id === "*" ? "Бүкіл сайт" : nameOf(id))}: ${m.ok ? "жаңарту" : "жалғастыру"}">${m.ok ? "Жаңарту" : "Жалғастыру"}</button>`;
      for (const id of Object.keys(M)) if (await caches.has("ao17-pack-a-" + id)) rows.push(row(id, `<a href="${esc(ROOT + homeOf(id))}">${esc(nameOf(id))}</a>`, M[id], M[id].au) + `<button type="button" class="au-del" data-del="${esc(id)}" aria-label="${esc(nameOf(id))}: құрылғыдан өшіру">Өшіру</button></li>`);
      const W = siteNote();
      if (W && (await caches.has(PACK))) rows.push(row("*", "<b>Бүкіл сайт</b>", W) + '<button type="button" class="au-del" data-del="*" aria-label="Бүкіл сайт: құрылғыдан өшіру">Өшіру</button></li>');
      saved.innerHTML = (await old() ? '<p class="au-note">Сайт жаңарды. Бұрын жүктелген беттер интернетсіз әлі ашылады, бірақ олар ескі нұсқа: керегін қайта жүктеп ал.</p><button type="button" class="btn secondary" data-del="old">Ескісін өшіру</button>' : "") + (rows.length ? `<h3>Осы құрылғыда сақталған</h3><ul class="au-have">${rows.join("")}</ul>` : "");
    };
    /** Бос орын алдын ала тексеріледі: жарты жолда тоқтағанша, бірден айтқан дұрыс. */
    const room = async (need) => { const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => ({})) : {}; const free = (e.quota || 0) - (e.usage || 0); return e.quota && free < need ? free : null; };
    const wrap = async (fn) => {
      if (job) return;
      if (!navigator.onLine) { say("Қазір интернет жоқ. Байланыс барда қайта бас."); return; }
      // Басылған батырма бұғатталып не жоғалып кетеді: пернетақта фокусы алдымен «Тоқтатуға», соңында келесі қадамға өтеді
      const stop = $("[data-au-stop]", box), mine = box.contains(document.activeElement);
      job = new AbortController(); busy(true); if (mine) stop.focus({ preventScroll: true });
      try { await fn(job.signal); } catch (e) {
        say(e.name === "AbortError" ? "Тоқтатылды. Сақталып үлгергені өшпейді: қайта бассаң, қалған жерінен жалғасады." : full(e) ? "Құрылғыда орын жетпеді. Бос орын ашып, қайта бас: сақталғаны қалады." : "Сервермен байланыс үзілді. Интернетті тексеріп, қайта бас: қалған жерінен жалғасады.");
      }
      const here = document.activeElement === stop;
      job = null; busy(false); store(); await drawSaved();
      if (here) (plan.hidden ? sizeB : $("[data-au-go]", plan)).focus({ preventScroll: true });
    };
    async function look(id, signal) {
      plan.hidden = true; bar.removeAttribute("value"); say("Академияның беттері оқылып жатыр...");
      V = await survey(id, signal, (n) => say(`Тексерілді: ${n} файл`));
      const sum = (m) => [...m.values()].reduce((a, x) => a + x, 0), left = (m) => { let n = 0; for (const [u, b] of m) if (!V.good.has(u)) n += b; return n; };   // жоғы да, серверде өзгергені де
      if (!V.pages) { V = null; say("Бұл академияның беттері мұғалімнің сыныбына қосылған аккаунтпен ашылады, сондықтан құрылғыға сақталмайды."); return; }
      V.b = sum(V.files); V.ab = sum(V.audio); V.left = left(V.files); V.aleft = left(V.audio);
      const was = packs()[id], part = (l, b) => (l === 0 ? "сақталған" : l < b ? `${size(b)}, қалғаны ${size(l)}` : size(b));
      plan.innerHTML = `<h3>${esc(nameOf(id))}</h3><dl><div><dt>${V.pages} бет және олардың файлдары</dt><dd>${part(V.left, V.b)}</dd></div>${V.audio.size ? `<div><dt><label class="au-ch"><input type="checkbox" data-au-withaudio${!was || was.au ? " checked" : ""}> <span>Дауысы: ${V.audio.size} аудио</span></label></dt><dd>${part(V.aleft, V.ab)}</dd></div>` : ""}</dl>
        ${V.shut ? `<p class="au-note">Тағы ${V.shut} бет мұғалімнің сыныбына қосылған аккаунтпен ашылады: олар бумаға кірмейді.</p>` : ""}${V.python ? '<p class="au-note">Python код зертханасы интернетпен ғана іске қосылады, қалған бөлімдер толық жұмыс істейді.</p>' : ""}<button type="button" class="btn gold" data-au-go></button>`;
      const go = $("[data-au-go]", plan), a = $("[data-au-withaudio]", plan), paint = () => { const n = V.left + (a && a.checked ? V.aleft : 0); go.textContent = n ? `Жүктеу, ${size(n)}` : "Бәрін қайта жүктеу"; };
      if (a) a.addEventListener("change", paint);
      paint(); plan.hidden = false; say("");
    }
    async function save(signal, quiet) {
      const id = V.id, a = $("[data-au-withaudio]", plan), withA = !!(a && a.checked), isPage = (u) => /\.html$/.test(u), keys = [...V.files.keys()], now = await release();
      // Файлдары алдымен, беттері соңынан: жүктеу жарты жолда үзілсе де, сақталған бет стилімен, скриптімен ашылады
      const list = [...keys.filter((u) => !isPage(u)), ...keys.filter(isPage), ...(withA ? V.audio.keys() : [])];
      const fresh = !quiet && V.left === 0 && (!withA || V.aleft === 0), M = packs(), total = V.b + (withA ? V.ab : 0), need = fresh ? 0 : V.left + (withA ? V.aleft : 0), free = await room(need);
      if (free !== null) { say(`Орын жетпейді: ${size(need)} керек, ал бос орын ${size(Math.max(0, free))}. Құрылғыдан артық файлдарды өшіріп, қайта бас.`); return; }
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      let b = 0, n = 0, bad = 0, err = null, noted = Date.now();
      bar.max = Math.max(1, total);
      const note = () => { bar.value = b; say(`${n} / ${list.length} файл, ${size(b)} / ${size(total)}`); if (Date.now() - noted > 1000) { noted = Date.now(); mark(false); } };   // бет жабылып қалса да, сақталғаны дұрыс көрінеді
      const mark = (ok) => { M[id] = { at: todayKey(), n, b, au: withA ? 1 : 0, ok: ok ? 1 : 0, v: now, t: nameOf(id), h: homeOf(id) }; S(PACKS, M); };
      await caches.open("ao17-pack-a-" + id);   // беттері әлі түспесе де, үзілген бума тізімде тұрады: оны жалғастыруға не өшіруге болады
      mark(false);
      try {
        await pool(list, 4, async (u) => {
          const name = cacheOf(id, rel(u)), len = V.files.get(u) || V.audio.get(u) || 0;
          if (err) return;
          if (fresh || !V.good.has(u)) {
            try { const r = await get(u, signal); await keep(name, u, r); V.good.add(u); } catch (e) { if (e.name === "AbortError" || full(e)) { err = e; throw e; } bad++; return; }
          }
          if (err) return;   // орын біткені туралы хабарды қалған жүктеулер баспасын
          n++; b += len; note();
        });
      } finally { mark(!bad && n === list.length); }
      if (bad) { say(`${bad} файл алынбады, қалғаны сақталды. «Жалғастыру» бассаң, тек соларды жүктейді.`); V = null; plan.hidden = true; return; }
      plan.hidden = true; V = null;
      say(`${nameOf(id)} сақталды: ${n} файл, ${size(b)}. Енді интернетсіз де ашылады.`);
    }
    sizeB.addEventListener("click", () => wrap((s) => look(sel.value, s)));
    sel.addEventListener("change", () => { plan.hidden = true; V = null; say(""); });
    $("[data-au-stop]", box).addEventListener("click", () => { if (job) job.abort(); });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-au-go], [data-au-get], [data-del], [data-re]");
      if (!b || job) return;
      if (b.matches("[data-au-go]")) wrap((s) => save(s));
      else if (b.dataset.re === "*") wrap(whole);
      else if (b.dataset.re) { sel.value = b.dataset.re; wrap(async (s) => { await look(b.dataset.re, s); if (V) await save(s, true); }); }
      else if (b.dataset.del === "old") (async () => { await old(false); await drawSaved(); store(); say("Ескі беттер құрылғыдан өшірілді."); sel.focus(); })();
      else if (b.dataset.del === "*") (async () => { await caches.delete(PACK); try { localStorage.removeItem(SITE); } catch (e) { /* сақтау қолжетімсіз */ } await drawSaved(); store(); say("Бүкіл сайттың бумасы құрылғыдан өшірілді."); sel.focus(); })();
      else if (b.dataset.del) { const id = b.dataset.del; (async () => { await caches.delete("ao17-pack-a-" + id); await caches.delete("ao17-pack-au-" + id); const M = packs(); delete M[id]; S(PACKS, M); if (!Object.keys(M).length) await caches.delete(BASE); await drawSaved(); store(); say(`${nameOf(id)} құрылғыдан өшірілді.`); sel.focus(); })(); }
      else wrap(whole);
    });
    /** Бүкіл сайт: sitemap-тағы барлық бет, олардың файлдары және беттен көрінбейтіндері (фильм суреттері, жоспар, сұрақ қоры).
        Көлемі алдын ала белгісіз, сондықтан саны көрсетіледі. Бүгін үзілген жүктеу жалғасады, басқа кезде бәрі серверден қайта алынады. */
    async function whole(signal) {
      const was = siteNote(), now = await release(), again = !!(was && !was.ok && was.at === todayKey() && was.v === now);
      const first = packUrls(await get(ROOT + "sitemap.xml", signal).then((r) => r.text()), "").concat(...((C && C.academies) || []).map((a) => EXTRA(a.id))).map((r) => ROOT + r);
      const seen = new Set(first), queue = [...seen], cache = await caches.open(PACK);
      let n = 0, bytes = 0, bad = 0, noted = 0, err = null;
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      const mark = (ok) => S(SITE, { at: todayKey(), n, b: bytes, ok: ok ? 1 : 0, v: now });
      const step = async () => {
        while (queue.length && !err) {
          const u = queue.shift();
          try {
            let r = again ? await cache.match(u) : null;
            const got = !r; if (got) r = await get(u, signal);
            const b = await r.clone().blob(), text = /\.(html|css|js)$|\/$/.test(u) ? await b.text() : "", page = /\.html$|\/$/.test(u);
            if (page && isShell(text)) { seen.delete(u); await cache.delete(u); continue; }
            if (got) await keep(PACK, u, r);
            n++; bytes += b.size;
            (page ? assetsOf(text, u, ROOT) : []).concat(/\/ao-auyl\.js$|\/ao-catalog\.js$|plan\.js$|bank\.js$/.test(u) ? [] : lateOf(text, page && !/\.html$/.test(u) ? u + "index.html" : u, ROOT)).forEach((x) => { if (!seen.has(x)) { seen.add(x); queue.push(x); } });
          } catch (e) {
            if (e.name === "AbortError" || full(e)) { err = e; throw e; }
            if (e.code && e.code < 500) seen.delete(u); else bad++;   // сайтта жоқ файл есепке кірмейді
          }
          if (err) return;   // біреуі тоқтаса, бәрі тоқтайды: соңғы хабар орнында қалады
          bar.max = seen.size; bar.value = n;
          say(`${n} / ${seen.size} файл, ${size(bytes)}`);
          if (Date.now() - noted > 2000) { noted = Date.now(); mark(false); }
        }
      };
      mark(false);
      try { await Promise.all([step(), step(), step(), step(), step(), step()]); } finally { mark(false); }
      if (bad) { say(`${bad} файл алынбады, қалған ${n} файл сақталды (${size(bytes)}). «Жалғастыру» бассаң, тек жетпегенін жүктейді.`); return; }
      for (const q of await cache.keys()) if (!seen.has(q.url)) await cache.delete(q);   // сайттан алынған беттер
      mark(true); await old(false);
      say(`Сайт сақталды: ${n} файл, ${size(bytes)}.`);
    }
    store(); drawSaved();
  }

  // ------------------------------------------------------------------ іске қосу
  initScan();
  Promise.all([loadCatalog().catch(() => {}), K.loadScript("academy/plan-index.js").catch(() => {}), arrived]).then(([, , added]) => {
    drawMine(); initGive(); initPack();
    page.dataset.ready = "1";
    const cs = tasks().flatMap((x) => (decodeTask(x.code) || { k: [] }).k).filter(isCourse).map((k) => k.split(":")[0]);
    if (cs.length) loadTitles(cs).then(drawMine);
    if (added) { const h = $("#my h2"); h.tabIndex = -1; h.scrollIntoView({ block: "start" }); h.focus({ preventScroll: true }); }
    else if (/^#(my|give|pack|collect)$/.test(location.hash)) $(location.hash).scrollIntoView();
  });
  addEventListener("pageshow", (e) => { if (e.persisted) drawMine(); });
})(typeof window !== "undefined" ? window : this);
