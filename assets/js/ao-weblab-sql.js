/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Веб-әзірлеу» зертханасы: SQL (SQLite, assets/vendor/sqljs). Жеке ағында (Worker) жұмыс істейді: тоқтамайтын сұрау бетті қатырмайды,
// ата бет ағынды тоқтатып, жаңасын ашады. Әр іске қосу дерекқордың жаңа көшірмесінде өтеді.
//   { id, op: "run", key, db, sql, probe, max } -> { ok, sets: [{ cols, rows, n } | { did, n }], err: { msg, line }, probe: [...] }
//   { id, op: "ready" } - SQLite файлы жүктелді
//   { id, op: "open", sess, key, db } · { id, op: "exec", sess, mode: "all" | "get" | "run" | "exec", q, p } · { op: "close", sess }
(() => {
  "use strict";
  const inWorker = typeof importScripts === "function" && typeof document === "undefined";
  let ready = null;
  const sql = () => (ready = ready || (async () => {
    if (inWorker) { importScripts("../vendor/sqljs/sql-wasm.js"); return self.initSqlJs({ locateFile: (f) => new URL("../vendor/sqljs/" + f, self.location.href).href }); }
    return self.initSqlJs({ locateFile: (f) => window.CS50KZ.ROOT_URL + "assets/vendor/sqljs/" + f });
  })().catch((e) => { ready = null; throw e; }));

  const bytes = new Map();   // дайын дерекқор бір рет құрылады, кейін көшірмесі алынады
  async function open(key, script) {
    const S = await sql();
    if (!script) return new S.Database();
    const id = key + ":" + script.length;
    if (!bytes.has(id)) { const d = new S.Database(); d.run(script); bytes.set(id, d.export()); d.close(); }
    const db = new S.Database(bytes.get(id));
    db.run("PRAGMA foreign_keys = ON");   // сыртқы кілт тексеріледі, генератор да осылай тексереді (tools/webdev/db.py)
    return db;
  }

  const lineOf = (s, i) => s.slice(0, i).split("\n").length;
  const quiet = (s) => s.replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));   // мәтін мен түсініктеме іздеуге кедергі болмайды
  /** Қате тұрған жер: SQLite оны айтпайды, сондықтан хабардағы сөз бойынша табамыз. from - қате нұсқаудың басы. */
  function where(db, all, from, msg) {
    const st = all.slice(from), lead = /^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/|;)*/.exec(st)[0].length, q = quiet(st);
    let m = /near "([^"]+)": syntax error/.exec(msg);
    if (m) {
      for (let i = q.indexOf(m[1], lead); i >= 0; i = q.indexOf(m[1], i + 1)) {   // сөз бірнеше рет кездессе: сол жерге дейінгі бөлігі дәл осы қатені бере ме
        try { db.prepare(st.slice(lead, i + m[1].length)).free(); } catch (e) { if (String(e.message).includes(`near "${m[1]}"`)) return lineOf(all, from + i); }
      }
    }
    m = /(?:no such column|no such table|no such function|ambiguous column name|has no column named|unknown column "|table|near)[: ]+"?([\w\u0400-\u04ff.]+)/.exec(msg);
    if (m) { const w = m[1].split(".").pop(), i = q.slice(lead).search(new RegExp(`(?<![\\w\\u0400-\\u04ff])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w\\u0400-\\u04ff])`, "i")); if (i >= 0) return lineOf(all, from + lead + i); }
    m = /unrecognized token: "([^"]{1,12})/.exec(msg);
    if (m) { const i = st.indexOf(m[1], lead); if (i >= 0) return lineOf(all, from + i); }
    if (/incomplete input/.test(msg)) return lineOf(all, all.replace(/\s+$/, "").length);
    return lineOf(all, from + lead);
  }
  const DML = /^(?:insert|update|delete|replace)$/i;
  function script(db, text, max) {
    const sets = [], it = db.iterateStatements(text);
    let from = 0;
    for (;;) {
      try {
        const r = it.next();
        if (r.done) return { sets };
        const st = r.value, cols = st.getColumnNames(), src = st.getSQL();
        const word = (/^(?:\s|--[^\n]*\n|\/\*[\s\S]*?\*\/|;)*(?:with\b[\s\S]*?\)\s*(?=insert|update|delete|replace))?([a-z]+)/i.exec(src) || ["", ""])[1].toUpperCase();
        if (cols.length) {
          const rows = [];
          let n = 0;
          while (st.step()) if (++n <= max) rows.push(st.get()); else if (n > 100000) break;
          sets.push({ cols, rows, n, did: DML.test(word) ? word : undefined });
        } else { st.step(); sets.push({ did: word, n: DML.test(word) ? db.getRowsModified() : 0 }); }
        from = text.length - it.getRemainingSQL().length;
      } catch (e) {
        const msg = String(e.message || e);
        return { sets, err: { msg, line: where(db, text, from, msg) } };
      }
    }
  }

  const live = new Map();
  async function answer(q) {
    if (q.op === "ready") { await sql(); return {}; }   // сұраудың 5 секундтық шегіне SQLite файлының жүктелуі кірмейді
    if (q.op === "run") {
      const db = await open(q.key, q.db);
      try {
        const out = script(db, q.sql, q.max || 2000);
        if (q.probe && !out.err) out.probe = script(db, q.probe, q.max || 2000).sets;
        return out;
      } finally { db.close(); }
    }
    if (q.op === "open") { live.set(q.sess, await open(q.key, q.db)); return {}; }
    if (q.op === "close") { const d = live.get(q.sess); live.delete(q.sess); if (d) d.close(); return {}; }
    const db = live.get(q.sess);
    if (!db) throw new Error("дерекқор жабылып қалған");
    if (q.mode === "exec") { db.run(q.q); return { res: null }; }
    const st = db.prepare(q.q);
    try {
      const p = q.p || [];
      if (p.length) st.bind(p.length === 1 && p[0] && typeof p[0] === "object" && !(p[0] instanceof Uint8Array) ? p[0] : p);
      const cols = st.getColumnNames(), rows = [], obj = () => Object.fromEntries(st.get().map((v, i) => [cols[i], v]));
      while (st.step()) { rows.push(obj()); if (q.mode === "get" || rows.length >= 5000) break; }
      if (q.mode === "run") { const r = db.exec("SELECT last_insert_rowid()"); return { res: { changes: db.getRowsModified(), lastID: r[0].values[0][0] } }; }
      return { res: q.mode === "get" ? rows[0] : rows };
    } finally { st.free(); }
  }
  if (inWorker) {
    self.onmessage = async (e) => {
      let r;
      try { r = { ok: true, ...(await answer(e.data)) }; } catch (x) { r = { ok: false, error: String((x && x.message) || x) }; }
      self.postMessage({ id: e.data.id, ...r });
    };
  } else self.AO17SQL = { answer };
})();
