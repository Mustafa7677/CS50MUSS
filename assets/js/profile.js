/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. Harvard CS50 материалдары мен үшінші тарап компоненттері өз лицензияларымен қалады. */
// AO17 - Менің профилім: жеке ID, прогресті басқа құрылғыға көшіру (код, QR, файл).
// Деректер біріктіріледі (merge): ешнәрсе өшірілмейді, әр көрсеткіштің ең жақсысы сақталады.
// Академиялардың прогресі (ao17:<id>) тек осы беттегі код, QR және файлға қосылады (w өрісі, assets/js/ao-wings-me.js: pack).
// Бұлт (cloud.js) пен мектеп кабинеті (ao.js) snapshot(false) жібереді: оның құрамына бұл өріс кірмейді (tests/e2e/wings-me.spec.js).
// main.js .profile бар бетте ғана жүктейді.
// Келген дерек (код, сілтеме, файл, бұлт) сақталмас бұрын ao-shape.js арқылы тексеріледі: пішінге сай келмегені алынып тасталады.
// Бөтен код бұлтты да, KZ-ID-ді де үнсіз ауыстырмайды: applyData тек прогресті біріктіреді, қалғанын бет бөлек сұрайды (ask, adopt).

(function () {
  const K = window.CS50KZ;
  const esc = K.escapeHtml;
  const PREFIX = "KZP1.";

  // Пішін тексергіші (ao-shape.js) жүктелмесе, ешқандай бөтен дерек қабылданбайды
  const shape = async () => {
    if (!window.AO17Shape) await K.loadScript("assets/js/ao-shape.js").catch(() => { throw new Error("тексеру файлы жүктелмеді, интернетті қарап, қайта байқап көр"); });
    return window.AO17Shape;
  };

  // ---------- localStorage көмекшілері ----------
  const raw = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const sameKind = (v, d) => v != null && (d == null || (Array.isArray(d) ? Array.isArray(v) : typeof d === "object" ? typeof v === "object" && !Array.isArray(v) : typeof v === typeof d));
  const get = (k, d) => { try { const v = JSON.parse(raw(k)); return sameKind(v, d) ? v : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const keys = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) {} return out; };

  // Прогресс кілттері (QR-ға сыятын «жеңіл» бөлік) және код жобалары (тек файлда)
  // Құрылғыға тән баптаулар мен КІРУ ДЕРЕКТЕРІ ешқашан синхрондалмайды/экспортталмайды
  // (cloud - оқушының кіру коды, tclasses - мұғалімнің сынып құпиясөздері)
  const SKIP = new Set(["cs50kz:prefs", "cs50kz:class", "cs50kz:profile", "flask:url", "cs50kz:theme", "cs50kz:cloud", "cs50kz:tclasses"]);
  // ao17cs:exam - AO17 CS сынақтарының нәтижесі (мұғалім панелі: «Нәтижелер», пилот есебі)
  // cs50kz:exam-run[:курс] - тоқтап тұрған емтиханның сұрақтары: олар бетке HTML болып шығады, сондықтан кодқа да кірмейді, кодтан да алынбайды
  const isProgress = (k) => !SKIP.has(k) && !/^cs50kz:exam-run(?::|$)/.test(k) && (k.startsWith("cs50kz:") || k.startsWith("check:") || k === "ao17cs:exam");
  const isDraft = (k) => !SKIP.has(k) && /^(ag|pg|hp|flask):/.test(k);

  function snapshot(full) {
    const d = {};
    keys().forEach((k) => {
      if (isProgress(k) || (full && isDraft(k))) {
        const v = raw(k);
        if (window.AO17Shape && window.AO17Shape.isRaw(k)) { d[k] = v; return; }   // мәтін сол күйі сақталған кілт (қолжазба, күн)
        try { d[k] = JSON.parse(v); } catch (e) { d[k] = v; }
      }
    });
    const p = K.profile();
    return { v: 1, id: p.id, n: (get("cs50kz:progress", {}).name || ""), t: Date.now(), d };
  }
  const cloudOn = () => { const cl = get("cs50kz:cloud", {}); return cl.on && cl.secret ? cl : null; };

  /** Осы беттен шығатын жинақ: snapshot + бұлтқа кіру кілті (бұлт қосулы болса) + академиялардың прогресі (сабақ id-лері, сандар, уақыттар;
   *  оқушы жазған мәтін кірмейді). Кілт тек осында: snapshot-ты cloud.js пен ao.js серверге жібереді, оған кілт кірмеуі керек. */
  function outgoing(full) {
    const cl = cloudOn(), o = snapshot(full);
    if (cl) o.c = { s: cl.secret, k: cl.cls || null }; // оқушының жаңа құрылғысы бұлтқа қосыла алсын (сол құрылғы бөлек сұрайды)
    const w = window.AO17Me ? window.AO17Me.pack(raw, { full }) : null;
    if (w) o.w = w;
    return o;
  }

  // ---------- Сығу (deflate) + base64url ----------
  const b64 = (bytes) => { let s = ""; bytes.forEach((b) => (s += String.fromCharCode(b))); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64 = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(s + "===".slice((s.length + 3) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); };
  const MAX = 20e6;   // ашылған жинақтың шегі (байт): браузердің бүкіл жадынан да үлкен, бірақ «сығылған бомба» бетті қатырмайды
  const BIG = "код тым үлкен: сайт мұндай код жасамайды";
  async function pipe(bytes, stream, max = Infinity) {
    const from = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = [];
    let n = 0;
    for (;;) {
      const { done, value } = await from.read();
      if (done) break;
      n += value.length;
      if (n > max) { from.cancel().catch(() => {}); throw new Error(BIG); }
      parts.push(value);
    }
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  async function encode(obj) {
    const json = new TextEncoder().encode(JSON.stringify(obj));
    if ("CompressionStream" in window) return PREFIX + "z" + b64(await pipe(json, new CompressionStream("deflate-raw")));
    return PREFIX + "j" + b64(json);
  }
  async function decode(code) {
    const m = String(code).trim().match(/KZP1\.([zj])([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("KZP1. деп басталатын код табылмады");
    if (m[2].length > MAX) throw new Error(BIG);
    let obj;
    try {
      let bytes = unb64(m[2]);
      if (m[1] === "z") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"), MAX);
      obj = JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) { throw e.message === BIG ? e : new Error("код бүлінген не толық көшірілмеген"); }
    if (!isObj(obj) || obj.v !== 1 || !isObj(obj.d)) throw new Error("Код бүлінген");
    return obj;
  }

  // ---------- Біріктіру ережелері ----------
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
  const maxNum = (a, b) => Math.max(+a || 0, +b || 0);
  function unionObj(a, b) { return Object.assign({}, b || {}, a || {}); } // бар мәндер сақталады
  function mergeKey(k, mine, theirs) {
    if (mine == null) return theirs;
    if (theirs == null) return mine;
    if (k.startsWith("check:") && Array.isArray(mine) && Array.isArray(theirs)) {
      const n = Math.max(mine.length, theirs.length);
      return Array.from({ length: n }, (_, i) => !!(mine[i] || theirs[i]));
    }
    if (/^cs50kz:exam:[a-z]+$/.test(k) && isObj(mine) && isObj(theirs)) k = "cs50kz:exam"; // курстың өз емтиханы: ең жақсысы сақталады
    if (k === "cs50kz:academy" && isObj(mine) && isObj(theirs)) { // CS Universe: сабақтар біртіндеп біріктіріледі (бір сабақта - ең көп ілгерілегені)
      const A = isObj(mine.lessons) ? mine.lessons : {}, B = isObj(theirs.lessons) ? theirs.lessons : {}, lessons = Object.assign({}, B, A);
      const rank = (r) => (isObj(r) ? (r.mastered ? 1e6 : 0) + (+r.score || 0) * 1e3 + Object.keys(isObj(r.ex) ? r.ex : {}).length : -1);
      Object.keys(A).forEach((id) => {
        if (!isObj(B[id])) return;
        const top = rank(B[id]) > rank(A[id]) ? B[id] : A[id], low = top === A[id] ? B[id] : A[id];
        const ex = unionObj(top.ex, low.ex);
        Object.keys(ex).forEach((x) => { const was = isObj(low.ex) && low.ex[x]; if (was && was.code && isObj(ex[x]) && !ex[x].code) ex[x] = Object.assign({}, ex[x], { code: was.code }); }); // кодсыз жазба жазылған кодты өшірмейді
        lessons[id] = Object.assign({}, low, top, { ex, reflect: unionObj(A[id].reflect, B[id].reflect) });
      });
      return Object.assign({}, theirs, mine, { lessons });
    }
    switch (k) {
      case "ao17cs:exam": { // AO17 CS сынақтары: әр режимде ең жақсысы, ең соңғысы (уақыты бойынша) және ең алғашқысы (пилоттың бастапқы деңгейі)
        const t = (v) => (typeof v === "number" ? v : Date.parse(v) || 0);
        const hasFirst = (x) => x.first != null && x.firstAt != null;
        const out = Object.assign({}, theirs);
        Object.entries(mine).forEach(([m, a]) => {
          const b = out[m];
          if (!isObj(a)) return;
          if (!isObj(b)) { out[m] = a; return; }
          const late = t(a.at) >= t(b.at) ? a : b;
          const f = hasFirst(a) && hasFirst(b) ? (t(a.firstAt) <= t(b.firstAt) ? a : b) : hasFirst(a) ? a : hasFirst(b) ? b : null;
          const top = (+a.best || 0) >= (+b.best || 0) ? a : b;
          out[m] = { best: maxNum(a.best, b.best), bestAt: top.bestAt || top.at || null, last: late.last, at: late.at, runs: maxNum(a.runs, b.runs),
            first: f ? f.first : null, firstAt: f ? f.firstAt : null };
        });
        return out;
      }
      case "cs50kz:progress": {
        const quiz = Object.assign({}, theirs.quiz || {});
        Object.entries(mine.quiz || {}).forEach(([id, q]) => { if (isObj(q) && (!quiz[id] || (q.best || 0) >= (quiz[id].best || 0))) quiz[id] = q; });
        return { read: unionObj(mine.read, theirs.read), quiz, last: mine.last || theirs.last || null, name: mine.name || theirs.name || "" };
      }
      case "cs50kz:days": // бір күн екі құрылғыда - көбі сақталады (қайта синхрондағанда екі есе өспейді)
      case "cs50kz:cards": {
        const out = Object.assign({}, theirs);
        Object.entries(mine).forEach(([id, box]) => (out[id] = maxNum(box, out[id])));
        return out;
      }
      case "cs50kz:daily": {
        const base = (theirs.best || 0) > (mine.best || 0) ? theirs : mine;
        return Object.assign({}, base, { best: maxNum(mine.best, theirs.best), streak: maxNum(mine.streak, theirs.streak) });
      }
      case "cs50kz:certs": { // курс бойынша ең ерте берілген күн сақталады
        const out = Object.assign({}, theirs);
        Object.entries(mine).forEach(([c, v]) => { if (!isObj(out[c]) || (isObj(v) && String(v.d || "9") < String(out[c].d || "9"))) out[c] = v; });
        return out;
      }
      case "cs50kz:exam": {
        const seen = new Set(), tries = [];
        [theirs.tries, mine.tries].flatMap((x) => (Array.isArray(x) ? x : [])).forEach((t) => { const s = JSON.stringify(t); if (!seen.has(s)) { seen.add(s); tries.push(t); } });
        const best = Math.max(mine.best ?? -1, theirs.best ?? -1);
        return { best: best < 0 ? null : best, tries: tries.slice(-20) };
      }
      case "cs50kz:week": {
        if (mine.id !== theirs.id) return (mine.id || "") > (theirs.id || "") ? mine : theirs;
        const out = Object.assign({}, mine);
        Object.keys(theirs).forEach((x) => { if (typeof theirs[x] === "number") out[x] = maxNum(mine[x], theirs[x]); });
        out.done = !!(mine.done || theirs.done);
        return out;
      }
      case "cs50kz:mystery": case "cs50kz:mystery2":
        return Object.assign({}, theirs, mine, { solved: !!(mine.solved || theirs.solved), hints: maxNum(mine.hints, theirs.hints), notes: mine.notes || theirs.notes || "", q: mine.q || theirs.q || "" });
    }
    if (k === "cs50kz:first") return [mine, theirs].sort()[0]; // сайтқа алғаш келген күн: ең ертесі
    if (typeof mine === "number" || typeof theirs === "number") return maxNum(mine, theirs);
    if (Array.isArray(mine) && Array.isArray(theirs)) return [...new Set([...theirs, ...mine].map((x) => JSON.stringify(x)))].map((x) => JSON.parse(x));
    if (isObj(mine) && isObj(theirs)) return unionObj(mine, theirs);
    return mine; // код жобалары мен мәтіндер: бар нұсқа сақталады
  }

  function summary() {
    const p = get("cs50kz:progress", {});
    let tasks = 0;
    keys().forEach((k) => { if (k.startsWith("check:")) { const a = get(k, []); if (a.length && a.every(Boolean)) tasks++; } });
    const q = Object.values(p.quiz || {}).filter(isObj), n = (x) => (Number.isFinite(+x) ? +x : 0); // бетке де, мұғалім кестесіне де сан ғана шығады
    const total = q.reduce((a, x) => a + n(x.total), 0), exam = get("cs50kz:exam", {}).best;
    return {
      read: Object.keys(p.read || {}).length,
      tasks,
      quiz: total ? Math.round((q.reduce((a, x) => a + n(x.best), 0) / total) * 100) : null,
      exam: exam == null ? null : n(exam),
      ach: document.querySelectorAll ? (K.achievements ? K.achievements().filter((a) => a.done).length : null) : null,
    };
  }

  async function importCode(code) {
    const obj = await decode(code);
    await shape();
    return take(obj);
  }

  // Бөтен код браузердің орнын түгел алып қоймасын: әйтпесе қысқа сілтеме жадты толтырып, оқушының келесі сабақтары сақталмай қалар еді.
  // Жазар алдында ROOM кілтімен SPARE таңбалық орын ұсталады, соңында босатылады. SNAP - бұлт пен мектеп кабинетіне сыятын көлем (байт).
  const ROOM = "ao17:room", SPARE = 300000, SNAP = 1.8e6;
  let tight = false;
  const size = (s) => new Blob([s || ""]).size;
  const store = (k, s) => {   // false - орын жоқ
    if (tight && s.length > (raw(k) || "").length) return false;
    try { localStorage.setItem(k, s); return true; } catch (e) { return false; }
  };
  function take(obj, opts) {
    try { localStorage.setItem(ROOM, " ".repeat(SPARE)); tight = false; } catch (e) { tight = true; }
    try {
      let full = false;   // браузердің орны толып қалса, оқушыға шынын айтамыз
      const w = isObj(obj.w) && window.AO17Me ? window.AO17Me.mergeInto(raw, (k, v) => { if (!store(k, v)) full = true; }, obj.w) : 0;
      const r = applyData(obj, opts);
      r.w = w; r.full = r.full || full;
      if (w) document.dispatchEvent(new CustomEvent("ao17:me"));
      return r;
    } finally {
      tight = false;
      try { localStorage.removeItem(ROOM); } catch (e) { /* сақтау қолжетімсіз */ }
    }
  }

  /** Келген деректі (код, файл не бұлт) осы құрылғыға біріктіру. Алдымен ao-shape.js жүктелуі керек (importCode пен CS50KZ_SYNC.ready күтеді).
   *  ID мен бұлтқа тимейді: код басқаныкі болуы мүмкін. Кодта басқа ID не бұлтқа кіру кілті болса, оны r.ask айтады: бет бөлек сұрап, «Иә» десе adopt(r.ask).
   *  Кодтағы бағдарламалар да бірден қосылмайды (олар сайттың өз бетінде орындалады): саны r.ask.code-та, «Иә» десе take(obj, { code: true }).
   *  opts.account - оқушының өз аккаунтынан (бұлт, мектеп кабинеті) келген дерек: ID сол аккаунттікі. */
  function applyData(obj, opts = {}) {
    const S = window.AO17Shape;
    if (!S) throw new Error("тексеру файлы жүктелмеді");
    const from = S.account(obj), before = summary(), id = K.profile().id, cl = cloudOn();
    const all = S.data(obj.d), own = opts.account || opts.code || (cl && from.id === id && from.s === cl.secret);   // own - өз аккаунты не «Иә» деген жауап
    const merged = (k, v) => mergeKey(k, S.isRaw(k) ? S.clean(k, raw(k) || undefined) : get(k, null), v);
    let n = 0, full = false, left = opts.account ? Infinity : SNAP - keys().filter(isProgress).reduce((sum, k) => sum + size(k + raw(k)), 0);
    Object.entries(own ? all : S.marks(all)).forEach(([k, v]) => {
      if (!(isProgress(k) || isDraft(k)) || (opts.code && !S.isProgram(k))) return;   // «Иә»: қалған прогресс бірінші ретте қосылған
      let s;
      try { s = merged(k, v); if (!S.isRaw(k)) s = JSON.stringify(s); } catch (e) { return; } // осы құрылғыдағы мән бүлінген: оған тимейміз, қалған кілттер біріктіріле береді
      if (s === raw(k)) return;
      const grow = isProgress(k) ? size(k + s) - (raw(k) == null ? 0 : size(k + raw(k))) : 0;
      if ((grow > 0 && grow > left) || !store(k, s)) { full = true; return; }
      left -= grow; n++;
    });
    // сұрауды күтіп тұрған бағдарламалар: мұнда әлі жоқтары ғана саналады (кілттердің реті маңызды емес)
    const flat = (x) => JSON.stringify(x, (f, v) => (isObj(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
    const code = own ? 0 : Object.keys(all).filter((k) => {
      if (!S.isProgram(k) || !(isProgress(k) || isDraft(k))) return false;
      try { return flat(merged(k, all[k])) !== flat(S.isRaw(k) ? S.clean(k, raw(k) || undefined) : get(k, null)); } catch (e) { return false; }
    }).length;
    let ask = null;
    if (opts.account) { if (from.id && !(cl && id !== from.id)) setId(from.id); }
    else if (from.id && (from.s ? !(cl && id === from.id) : id !== from.id && !cl)) ask = Object.assign({ mine: id }, from);
    if (code) ask = Object.assign(ask || { mine: id, only: true }, ask ? null : { id: from.id, n: from.n, s: null }, { code, obj });
    const p = get("cs50kz:progress", {});
    if (!p.name && from.n) { p.name = from.n; put("cs50kz:progress", p); }
    const after = summary();
    K.check && K.check();
    return { n, full, before, after, from, ask };
  }
  function setId(id) {
    const prof = K.profile();
    if (prof.id !== id) { prof.prev = (Array.isArray(prof.prev) ? prof.prev : []).concat(prof.id); prof.id = id; }
    prof.synced = Date.now();
    put("cs50kz:profile", prof);
  }
  /** Оқушы «Иә» деді: кодтағы ID осы құрылғыға өтеді, код бұлттан болса - бұлт қосылып, бірден синхрондалады.
   *  Кілтті алдымен сервер тексереді (cloud.js: login): жарамсыз кілт оқушының өз ID-ін де, бұрынғы кіру кодын да өшірмейді. */
  async function adopt(ask) {
    if (!ask.s) { setId(ask.id); return; }
    if (!window.CS50KZ_CLOUD) await K.loadScript("assets/js/cloud.js");
    await window.CS50KZ_CLOUD.login(ask.id, ask.s);
  }

  // ---------- Белсенділік күнтізбесі (соңғы 40 апта, GitHub стилі) ----------
  const MON = ["қаң", "ақп", "нау", "сәу", "мам", "мау", "шіл", "там", "қыр", "қаз", "қар", "жел"];
  const MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
  function calendar(days) {
    const WEEKS = 40, key = K.dayKey;
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const dow = (today.getDay() + 6) % 7; // дүйсенбі = 0
    const start = new Date(today); start.setDate(today.getDate() - dow - (WEEKS - 1) * 7);
    const level = (n) => (!n ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4);
    let cells = "", months = "", lastM = -1, active = 0, total = 0;
    for (let w = 0; w < WEEKS; w++) {
      const first = new Date(start); first.setDate(start.getDate() + w * 7);
      const soon = new Date(first); soon.setDate(first.getDate() + 14);
      if (first.getMonth() !== lastM && (w || soon.getMonth() === first.getMonth())) { months += `<span style="grid-column:${w + 1}">${MON[first.getMonth()]}</span>`; lastM = first.getMonth(); }
      else if (!w) lastM = first.getMonth();
      for (let d = 0; d < 7; d++) {
        const day = new Date(first); day.setDate(first.getDate() + d);
        if (day > today) { cells += `<i class="fut"></i>`; continue; }
        const n = +days[key(day)] || 0;
        if (n) { active++; total += n; }
        const label = `${day.getDate()} ${MONTHS[day.getMonth()]}: ${n ? n + " әрекет" : "белсенділік жоқ"}`;
        cells += `<i class="l${level(n)}" title="${label}"></i>`; // жалпы мағына .cal-g role="img" белгісінде
      }
    }
    // Қатарынан күндер: бүгін әлі ештеңе жасамаса, кешеден бастап санаймыз
    let streak = 0, best = 0, run = 0;
    const d = new Date(today);
    if (!days[key(d)]) d.setDate(d.getDate() - 1);
    while (days[key(d)]) { streak++; d.setDate(d.getDate() - 1); }
    Object.keys(days).sort().forEach((k, i, arr) => {
      const prev = i && new Date(arr[i - 1] + "T12:00:00");
      run = prev && Math.round((new Date(k + "T12:00:00") - prev) / 86_400_000) === 1 ? run + 1 : 1; // DST: 23/25 сағаттық күн
      if (days[k]) best = Math.max(best, run);
    });
    const tip = !active ? "Бір сабақтың кез келген форматын өтсең, бүгінгі күн боялады."
      : days[key(today)] ? "Бүгін де оқыдың." : streak ? `Бүгін бір әрекет жасасаң, ${streak + 1} күн қатарынан болады.` : "Бүгінгі бір әрекеттен жаңа қатар басталады.";
    return `<div class="cal-head"><h3>Белсенділік</h3>
        <div class="cal-kpi"><span><b>${streak}</b> күн қатарынан</span><span><b>${best}</b> күн ең ұзағы</span><span><b>${active}</b> белсенді күн</span><span><b>${total}</b> әрекет</span></div></div>
      <div class="cal-wrap" tabindex="0" role="group" aria-label="Белсенділік торы"><div class="cal">
        <div class="cal-m" style="grid-template-columns:repeat(${WEEKS},var(--c))">${months}</div>
        <div class="cal-d"><span>Дс</span><span></span><span>Ср</span><span></span><span>Жм</span><span></span><span></span></div>
        <div class="cal-g" role="img" aria-label="Соңғы ${WEEKS} аптада ${active} белсенді күн">${cells}</div>
      </div></div>
      <div class="cal-foot"><p>${tip}</p><span class="cal-leg">аз <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> көп</span></div>`;
  }

  // ---------- «Менің сертификаттарым»: әр курстың екі деңгейі ----------
  const CERT_COURSES = [["x", "CS50x"], ["python", "CS50P"], ["sql", "CS50 SQL"], ["ai", "CS50 AI"], ["web", "CS50 Web"], ["cpp", "C++"], ["java", "Java"]];
  function certsHtml() {
    if (!K.certStatus) return "";
    const rows = CERT_COURSES.map(([id, name]) => {
      const st = K.certStatus(id), c = st.crit;
      const base = K.ROOT_URL + "certificate.html" + (id === "x" ? "" : "?course=" + id);
      const vhref = base + (id === "x" ? "?" : "&") + "tier=verified";
      const okN = Object.values(c).filter((x) => x.ok).length;
      return `<li class="pfc-row" data-course="${id}">
        <b class="pfc-name">${esc(name)}</b>
        <a class="pfc-tier ${st.learning ? "got" : ""}" data-tier="learn" href="${base}"><span>Оқу сертификаты</span><small>${st.learning ? "алынды" : `${c.lectures.cur}/${c.lectures.goal} лекция`}</small></a>
        <a class="pfc-tier gold ${st.verified ? "got" : ""}" data-tier="verified" href="${vhref}"><span>Расталған білім сертификаты</span><small>${st.verified ? "алынды" : `${okN}/4 шарт орындалды`}</small></a>
      </li>`;
    }).join("");
    return `<h3>Менің сертификаттарым</h3><p class="pf-small">Әр курстың екі деңгейі бар: оқу (лекциялар оқылды) және расталған (емтихан, тапсырмалар, тест нәтижесімен). Нәтижелер осы құрылғыда сақталады.</p><ul class="pfc-list">${rows}</ul>`;
  }

  // ---------- Бет ----------
  // Телефон камерасы оқитын QR-дың шегі: сілтеме осыдан ұзын болса, академиялар QR мен кодқа емес, файлға ғана кіреді
  const QR_MAX = 1700;
  async function page(el) {
    // Курстар, сандар мен күнтізбе кабинеттің «Оқуым» бөлігінде тұрады (#learn), профиль картасы мен көшіру - осы жерде
    const learn = document.getElementById("learn") || el, $ = (s) => el.querySelector(s) || learn.querySelector(s);
    const render = () => {
      const s = summary(), p = get("cs50kz:progress", {}), total = K.totalLectures ? K.totalLectures() : 0;
      $(".pf-id").textContent = K.profile().id;
      const on = !!cloudOn();
      el.querySelectorAll(".pf-secret").forEach((x) => (x.hidden = !on));
      const readAll = Object.keys(p.read || {}).filter((k) => p.read[k]).length;
      K.myCourses && K.myCourses($(".my-courses"), { title: "Курстарым" });
      const nums = [[total ? `${Math.min(readAll, total)}/${total}` : readAll, "лекция мен сабақ оқылды", readAll], [s.tasks, "тапсырма орындалды", s.tasks],
        [s.quiz + "%", "лекция тесттерінің орташасы", s.quiz], [s.exam + "%", "қорытынды емтихан", s.exam]].filter((x) => x[2]);
      const st = $(".pf-stats"); st.hidden = !nums.length;
      st.innerHTML = nums.map(([v, t]) => `<div><b>${esc(String(v))}</b><small>${t}</small></div>`).join("");
      const nm = $(".pf-name");
      if (document.activeElement !== nm) nm.value = p.name || "";
      $(".pf-certs").innerHTML = certsHtml();
      const days = window.AO17Me ? window.AO17Me.days(raw) : get("cs50kz:days", {}), cal = $(".pf-cal");
      cal.hidden = !Object.values(days).some(Boolean); // бірде-бір белсенді күн жоқ: бос тор көрсетілмейді
      cal.innerHTML = calendar(days);
      const cw = $(".cal-wrap"); cw.scrollLeft = cw.scrollWidth; // тар экранда соңғы апталар көрінсін
    };
    learn.insertAdjacentHTML("afterbegin", `
      <section class="pf-cal" aria-label="Белсенділік күнтізбесі"></section>
      <section class="my-courses" aria-label="Менің курстарым" hidden></section>
      <div class="pf-stats"></div>`);
    el.innerHTML = (learn === el ? el.innerHTML : "") + `
      <div class="pf-card">
        <div class="pf-avatar"><img src="${K.ROOT_URL}assets/img/seal.svg" alt="" width="84" height="84"></div>
        <div class="pf-main">
          <label class="pf-label">Аты-жөнің<input class="pf-name" type="text" maxlength="40" placeholder="Мысалы: Аружан Серікқызы" autocomplete="name"></label>
          <div class="pf-idrow"><span class="pf-label">Жеке ID</span><code class="pf-id"></code><button type="button" class="btn secondary pf-copy-id">Көшіру</button></div>
          <p class="pf-note">ID - сенің оқушы нөмірің. Ол мұғалімге жіберілетін кодта да тұрады, сондықтан басқа телефоннан жіберсең де, мұғалім сені таниды.</p>
        </div>
      </div>
      <div class="pf-grid">
        <section class="pf-box">
          <h3>Басқа құрылғыға апару</h3>
          <p>Кодта бүкіл прогресің тұрады: лекция, тест, тапсырма, жетістік және академиялардағы қанаттар мен карточкалар. Жаңа телефонда QR-ды сканерле не кодты көшіріп қой.</p>
          <button type="button" class="btn gold pf-make">Кодты жасау</button>
          <p class="pf-small pf-secret" hidden>Кодта бұлтқа кіру кілтің де бар. Оны ешкімге берме: кілтті алған адам сенің ID-іңмен кіре алады.</p>
          <div class="pf-out" hidden>
            <p class="pf-qnote" role="status"></p>
            <div class="pf-qr"></div>
            <div class="share-code"><code class="pf-code" tabindex="0"></code><button type="button" class="btn gold pf-copy">Көшіру</button></div>
            <p class="pf-small">Код ұзын болса, QR орнына оны мессенджермен өзіңе жібер.</p>
          </div>
          <h4>Толық көшірме файлы</h4>
          <p>Прогреспен бірге код алаңдарында жазған кодтарың да сақталады. Академия құралдарына жазған мәтіндерің мен жобаларың файлға да, кодқа да кірмейді: олар осы құрылғыда қалады.</p>
          <button type="button" class="btn secondary pf-file">Файлды жүктеп алу</button>
          <p class="pf-small pf-secret" hidden>Файлда да бұлтқа кіру кілтің бар: оны ешкімге берме.</p>
        </section>
        <section class="pf-box">
          <h3>Осы құрылғыда жалғастыру</h3>
          <p>Басқа құрылғыда жасалған кодты қой не көшірме файлын таңда. Екі прогресс <b>біріктіріледі</b>: мұндағы ештеңе өшпейді, әр көрсеткіштің ең жақсысы қалады.</p>
          <textarea class="pf-in" rows="4" placeholder="KZP1.…" spellcheck="false" aria-label="Прогресс коды"></textarea>
          <div class="pf-actions">
            <button type="button" class="btn gold pf-import">Біріктіру</button>
            <label class="btn secondary pf-upload">Файлдан<input type="file" accept=".json,application/json"></label>
          </div>
          <div class="pf-result" aria-live="polite"></div>
          <div class="pf-ask" role="alertdialog" aria-labelledby="pf-ask-t" aria-describedby="pf-ask-d" hidden></div>
        </section>
      </div>
      <section class="pf-box pf-cloud" aria-live="polite"><p class="pf-small">Бұлт жүктелуде…</p></section>
      <section class="pf-box pf-certs" id="certs" aria-label="Менің сертификаттарым"></section>
      <section class="pf-box pf-teacher" id="teacher">
        <h3>Мұғалімге есеп жіберу</h3>
        <p>Мұғалімге қысқа есеп-код жібер: ол оны <a href="${K.ROOT_URL}teacher.html">мұғалім бетіне</a> қосады. Кодта ID-ің бар, сондықтан жаңа код сыныптағы сенің жолыңды жаңартады.</p>
        <button type="button" class="btn secondary share-progress">Мұғалімге жіберу</button>
      </section>`;

    el.querySelector(".pf-name").addEventListener("input", (e) => {
      const p = get("cs50kz:progress", {}); p.name = e.target.value.trim(); put("cs50kz:progress", p);
    });
    const copy = async (t) => { try { await navigator.clipboard.writeText(t); K.toast("Көшірілді"); } catch (e) { K.toast("Көшіру мүмкін болмады"); } };
    el.querySelector(".pf-copy-id").addEventListener("click", () => copy(K.profile().id));

    el.querySelector(".pf-make").addEventListener("click", async () => {
      const base = K.ROOT_URL.replace(/^file:.*/, "https://mustafa7677.github.io/CS50MUSS/") + "profile.html#import=";
      const all = outgoing(false);
      let code = await encode(all), left = false;
      if (all.w && (base + code).length > QR_MAX) { delete all.w; code = await encode(all); left = true; } // академиялар QR-ға сыймайды: файлмен апарылады
      el.querySelector(".pf-qnote").textContent = left ? "Академиялардағы прогресің QR-ға сыймады, сондықтан бұл кодқа кірген жоқ. Оны төмендегі толық көшірме файлымен апар." : all.w ? "Кодта академиялардағы прогресің де бар." : "";
      const out = el.querySelector(".pf-out");
      out.hidden = false;
      el.querySelector(".pf-code").textContent = code;
      const url = base + code;
      const qrBox = el.querySelector(".pf-qr");
      qrBox.innerHTML = "";
      try {
        if (!window.qrcode) await K.loadScript("assets/vendor/qrcode/qrcode.js");
        const qr = window.qrcode(0, "L");
        qr.addData(url);
        qr.make();
        qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      } catch (e) {
        qrBox.innerHTML = `<p class="pf-small">Прогресс тым көп, QR-ға сыймады: кодты не файлды қолдан.</p>`;
      }
      K.mark && K.mark("sync");
    });
    el.querySelector(".pf-copy").addEventListener("click", () => copy(el.querySelector(".pf-code").textContent));
    el.querySelector(".pf-file").addEventListener("click", async () => {
      const blob = new Blob([JSON.stringify({ format: "cs50kz-backup", code: await encode(outgoing(true)) })], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `cs50kz-${K.profile().id}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });

    // Кодта басқа ID не бұлтқа кіру кілті болса: прогресс онсыз да біріктірілді, ал ID мен бұлтты оқушы бөлек шешеді (әдепкісі - «Жоқ»).
    // cloud.js-тегі #login= сілтемесі де осы сұрақпен өтеді: onYes - «Иә» дегенде adopt орнына орындалатын кіру
    let asking = null;
    function askAccount(ask, onYes) {
      const q = el.querySelector(".pf-ask");
      asking = ask;
      q.hidden = !ask;
      if (!ask) { q.innerHTML = ""; return; }
      const who = `<b>${esc(ask.id)}</b>${ask.n ? ` (${esc(ask.n)})` : ""}`, moved = ask.mine !== ask.id;
      q.innerHTML = `<h4 id="pf-ask-t">${ask.only ? "Бағдарлама кодтары қосылсын ба?" : ask.s ? "Осы құрылғы бұлтқа қосылсын ба?" : "ID-ің ауыссын ба?"}</h4>
        <p id="pf-ask-d">${ask.only
          ? `Кодта жазылған бағдарламалар бар${ask.id ? `, ID: ${who}` : ", бірақ кімдікі екені көрсетілмеген"}. «Иә» десең, олар сенің код алаңдарыңа қосылады. Бөтен бағдарламаны іске қоссаң, ол сенің прогресің мен кіру деректеріңе жете алады.`
          : ask.s
          ? `${onYes ? "Сілтемеде" : "Кодта"} бұлтқа кіру кілті бар, ID: ${who}. «Иә» десең, атың мен прогресің осы ID-дің бұлтына жіберіліп тұрады${moved ? `, ал сенің ID-ің ${esc(ask.mine)} орнына ${esc(ask.id)} болады` : ""}.`
          : `Код басқа ID-мен жасалған: ${who}. «Иә» десең, сенің ID-ің ${esc(ask.mine)} орнына ${esc(ask.id)} болады, мұғалімге баратын есепте де сол тұрады.`}${ask.code && !ask.only ? " Кодтағы бағдарламаларың да сонда ғана қосылады." : ""}${ask.s && moved && cloudOn() ? " Қазіргі ID-ің мен кіру кодыңды алдымен жазып ал: бұрынғы бұлтыңа тек солармен қайта кіресің." : ""} ${onYes ? "Сілтеме" : "Код"} өзіңдікі болса ғана келіс.</p>
        <div class="pf-actions"><button type="button" class="btn gold pf-no">Жоқ</button><button type="button" class="btn secondary pf-yes">Иә</button></div>`;
      const done = (t) => { q.hidden = true; q.innerHTML = ""; el.querySelector(".pf-result").insertAdjacentHTML("beforeend", `<br><small>${esc(t)}</small>`); render(); el.querySelector(".pf-in").focus({ preventScroll: true }); };
      q.querySelector(".pf-no").addEventListener("click", () => done((ask.only ? "" : `ID-ің өзгерген жоқ: ${ask.mine}.` + (ask.s ? " Бұлт баптауы да бұрынғыдай." : "")) + (ask.code ? " Бағдарлама кодтары қосылған жоқ." : "")));
      q.querySelector(".pf-yes").addEventListener("click", async () => {
        if (onYes) { q.hidden = true; q.innerHTML = ""; el.querySelector(".pf-in").focus({ preventScroll: true }); onYes(); return; }
        q.querySelectorAll("button").forEach((b) => (b.disabled = true));   // екі рет басылмасын: бұлт жауабын күтіп тұр
        const said = [];
        if (ask.code) said.push(take(ask.obj, { code: true }).full ? "Бағдарлама кодтарының бәріне орын жетпеді." : "Бағдарлама кодтары қосылды.");
        if (!ask.only) {
          try { await adopt(ask); said.unshift(`Енді ID-ің: ${ask.id}.` + (ask.s ? " Бұлт қосылды." : "")); }
          catch (e) { said.unshift(`ID-ің өзгерген жоқ: ${ask.mine}. ` + (e.auth ? "Кодтағы кіру кілтін бұлт танымады." : "Бұлтқа қосылу мүмкін болмады: интернетті тексеріп, кодты қайта қой.")); }
        }
        if (asking === ask) done(said.join(" "));   // осы арада басқа код қойылса, оның сұрағы жабылмайды
      });
      q.querySelector(".pf-no").focus();
    }
    window.CS50KZ_SYNC.askAccount = askAccount;

    async function doImport(code) {
      const res = el.querySelector(".pf-result");
      askAccount(null);
      try {
        const r = await importCode(code);
        if (r.full) throw new Error("браузерде орын жетпеді, кодтағы прогрестің бір бөлігі сақталмады");
        const d = (k) => r.after[k] - r.before[k];
        askAccount(r.ask);
        res.className = "pf-result ok";
        res.innerHTML = `<b>Прогресс біріктірілді.</b> ` + (r.w ? "Академиялардағы қанаттар, тесттер мен карточкалар қосылды. " : "") +
          (r.n ? `Лекция: ${+r.after.read}/12${d("read") ? ` (+${d("read")})` : ""} · тапсырма: ${+r.after.tasks}${d("tasks") ? ` (+${d("tasks")})` : ""}` +
            (r.after.exam != null ? ` · емтихан: ${+r.after.exam}%` : "") : r.w ? "" : r.ask && r.ask.code ? "Кодта жаңадан тек бағдарламалар бар." : "Жаңа дерек жоқ: бұл құрылғыда бәрі бар екен.") +
          (r.from.n ? `<br><small>Оқушы: ${esc(r.from.n)} · ID ${esc(r.from.id || "-")}</small>` : "");
        el.querySelector(".pf-in").value = "";
        K.celebrate && (r.n || r.w) && K.celebrate();
        render();
      } catch (e) {
        res.className = "pf-result bad";
        res.textContent = /орын жетпеді/.test(e.message) ? "Толық біріктірілмеді: " + e.message + "." : "Код оқылмады: " + (e.message || e) + "." + (/интернет|тым үлкен/.test(e.message) ? "" : " Кодты басынан аяғына дейін толық көшіргеніңді тексер.");
      }
    }
    el.querySelector(".pf-import").addEventListener("click", () => doImport(el.querySelector(".pf-in").value));
    el.querySelector(".pf-upload input").addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try { const j = f.size > MAX ? {} : JSON.parse(await f.text()); doImport(isObj(j) && typeof j.code === "string" ? j.code : ""); } catch (err) { doImport(""); }
      e.target.value = "";
    });

    // QR арқылы ашылған сілтеме: #import=KZP1... Прогресс сұраусыз біріктіріледі (ештеңе өшпейді), ID мен бұлтты askAccount сұрайды
    const importHash = () => {
      const m = location.hash.match(/import=(KZP1\.[A-Za-z0-9_-]+)/);
      if (!m) return;
      history.replaceState(null, "", location.pathname);
      el.querySelector(".pf-in").value = m[1];
      doImport(m[1]);
    };
    importHash();
    window.addEventListener("hashchange", importHash); // профиль ашық тұрғанда сілтеме басылса да
    render();
    document.addEventListener("cs50kz:week", render);
    document.addEventListener("cs50kz:synced", render);
    document.addEventListener("ao17:me", render);
  }

  const ready = shape().catch(() => null); // applyData-ны тікелей шақыратындар (cloud.js, ao.js) осыны күтеді
  window.CS50KZ_SYNC = { ready, encode, decode, importCode, applyData, adopt, snapshot, mergeKey, summary };
  document.querySelectorAll(".profile").forEach(page);
})();
