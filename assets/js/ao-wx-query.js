/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Сұрау рентгені»: дерекқор SELECT-ті қалай орындайды. Кезеңдерді ao-wx-sqlplan.js жеке ағында SQLite-тың өзіне есептетеді, мұнда - көрінісі.
//   Қадамдар: жазылу реті мен орындалу реті, қозғалатын жолдар, басқан жолдың ізі (қайдан шықты, неге түсіп қалды), ішкі сұрауға кіру
//   Индекс:   бірдей іздеудің екі түрі қатар, дерекқор файлының нағыз беттерімен
//   Кестелер: құрылымы, байланыстары, жолдары
(function () {
  "use strict";
  const X = window.AO17WX, { h, esc, icon, calm } = X;
  const FILE = "query.sql";

  // ---------- Ашық беттің өз дерекқоры: сынып кітапханасы ----------
  const HOME = `CREATE TABLE pupils (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  grade INTEGER,
  invited_by INTEGER REFERENCES pupils(id)
);
CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER
);
CREATE TABLE loans (
  id INTEGER PRIMARY KEY,
  pupil_id INTEGER NOT NULL REFERENCES pupils(id),
  book_id INTEGER NOT NULL REFERENCES books(id),
  taken TEXT NOT NULL
);
CREATE TABLE returns (
  loan_id INTEGER PRIMARY KEY REFERENCES loans(id),
  day TEXT NOT NULL
);
CREATE TABLE marathon (
  pupil_id INTEGER NOT NULL REFERENCES pupils(id),
  month TEXT NOT NULL,
  pages INTEGER NOT NULL,
  PRIMARY KEY (pupil_id, month)
);
INSERT INTO pupils VALUES (1, 'Айша', 7, NULL), (2, 'Ерлан', 8, 1), (3, 'Дана', 7, 1), (4, 'Тимур', NULL, 2), (5, 'Аружан', 9, NULL), (6, 'Санжар', 8, 5), (7, 'Мадина', NULL, 3), (8, 'Нұрлан', 9, 4);
INSERT INTO books VALUES (1, 'Жұлдыз санаған қыз', 'ғылым', 3200), (2, 'Дала ертегілері', 'ертегі', 2400), (3, 'Тас дәуірінің сыры', 'тарих', 4100), (4, 'Сандар неге керек', 'ғылым', 2800), (5, 'Қоңыр аюдың қысы', 'ертегі', 1900), (6, 'Керуен жолы', 'тарих', 3900), (7, 'Айдағы бақ', 'ғылым', 3600), (8, 'Жел мен жапырақ', 'поэзия', 1500), (9, 'Тұлпардың ізімен', 'ертегі', 2700), (10, 'Көне қала қазбасы', 'тарих', NULL);
INSERT INTO loans VALUES (1, 1, 3, '2026-03-02'), (2, 2, 1, '2026-03-03'), (3, 5, 6, '2026-03-05'), (4, 3, 2, '2026-03-09'), (5, 1, 7, '2026-03-16'), (6, 6, 4, '2026-03-17'), (7, 8, 9, '2026-03-20'), (8, 2, 10, '2026-04-01'), (9, 4, 5, '2026-04-03'), (10, 5, 8, '2026-04-06'), (11, 3, 1, '2026-04-10'), (12, 1, 6, '2026-04-13');
INSERT INTO returns VALUES (1, '2026-03-12'), (2, '2026-03-19'), (3, '2026-03-19'), (4, '2026-03-23'), (5, '2026-03-30'), (7, '2026-04-02'), (8, '2026-04-15'), (10, '2026-04-13');
INSERT INTO marathon VALUES (1, '2026-01', 210), (2, '2026-01', 340), (3, '2026-01', 150), (5, '2026-01', 290), (1, '2026-02', 380), (2, '2026-02', 260), (6, '2026-02', 380), (8, '2026-02', 190), (3, '2026-03', 420), (5, '2026-03', 360), (6, '2026-03', 240), (1, '2026-03', 310);`;

  const PRESETS = [
    { id: "kim-qaytarmady", t: "Кім кітапты қайтармады", about: "Алынған кітап пен қайтарылған кітап екі бөлек кестеде тұр. Жұбы жоқ жолдарды LEFT JOIN табады.",
      sql: "SELECT p.name, l.taken\nFROM loans AS l\nJOIN pupils AS p ON p.id = l.pupil_id\nLEFT JOIN returns AS r ON r.loan_id = l.id\nWHERE r.loan_id IS NULL\nORDER BY l.taken;\n" },
    { id: "orta-baga", t: "Санат бойынша орта баға", about: "Он кітап төрт топқа жиналады, әр топтан бір ғана жол қалады. HAVING кіші топты алып тастайды.",
      sql: "SELECT category, COUNT(*) AS books, AVG(price) AS avg_price\nFROM books\nGROUP BY category\nHAVING COUNT(*) >= 3\nORDER BY avg_price DESC;\n" },
    { id: "null", t: "NULL неге жоғалды", about: "Жетінші сыныпта емес оқушылар керек еді. Тимур мен Мадина неге тізімде жоқ?",
      sql: "SELECT name, grade\nFROM pupils\nWHERE grade <> 7;\n" },
    { id: "tereze", t: "Терезе функциясы: әр айдың үздігі", about: "RANK әр айдың ішінде орын береді, жолдарды жинап жібермейді. Ақпанда бірінші орын екеу.",
      sql: "WITH ranked AS (\n  SELECT pupil_id, month, pages,\n         RANK() OVER (PARTITION BY month ORDER BY pages DESC) AS place\n  FROM marathon\n)\nSELECT r.month, p.name, r.pages\nFROM ranked AS r\nJOIN pupils AS p ON p.id = r.pupil_id\nWHERE r.place = 1\nORDER BY r.month;\n" },
    { id: "indeks", t: "Индекс не береді", about: "Бір іздеудің екі түрі: бүкіл кестені парақтау және индекспен бірден табу. Беттер мен жолдар нағыз файлдан саналады.", tab: "index",
      sql: "SELECT *\nFROM loans\nWHERE pupil_id = 3;\n" },
    { id: "ishki", t: "Ішкі сұрау: орташадан қымбат", about: "Жақшадағы сұрау әр кітап үшін қайта орындалады. Жолды басып, сол жолдың өз орташасын көр.",
      sql: "SELECT b.title, b.category, b.price\nFROM books AS b\nWHERE b.price > (\n  SELECT AVG(x.price)\n  FROM books AS x\n  WHERE x.category = b.category\n);\n" },
    { id: "tizbek", t: "Рекурсия: кім кімді шақырды", about: "Айша достарын үйірмеге шақырды, олар өз достарын. Тізбек айналым сайын ұзарады.",
      sql: "WITH RECURSIVE chain(id, name, step) AS (\n  SELECT id, name, 0 FROM pupils WHERE name = 'Айша'\n  UNION ALL\n  SELECT p.id, p.name, chain.step + 1\n  FROM chain\n  JOIN pupils AS p ON p.invited_by = chain.id\n)\nSELECT step, name FROM chain;\n" },
    { id: "update", t: "UPDATE: алдымен және кейін", about: "Қай жол өзгереді, қайсысы орнында қалады: шарт алдымен әр жолда тексеріледі.",
      sql: "UPDATE books\nSET price = price * 90 / 100\nWHERE category = 'ғылым' AND price > 3000;\n" },
  ];

  // ---------- Есепші ағын: әр панельдің өзінікі, тоқтамаса жабылады ----------
  const LIMIT = 6000;
  function engine() {
    let wk = null, ready = null, seq = 0;
    const wait = new Map();
    const stop = (why) => { if (wk) wk.terminate(); wk = ready = null; wait.forEach((w) => { clearTimeout(w.t); w.no(new Error(why)); }); wait.clear(); };
    const post = (m, ms) => new Promise((ok, no) => { const id = ++seq; wait.set(id, { ok, no, t: setTimeout(() => stop(ms === LIMIT ? "slow" : "load"), ms) }); wk.postMessage({ ...m, id }); });
    function start() {
      wk = new Worker(X.ROOT + "assets/js/ao-wx-sqlplan.js");
      wk.onmessage = (e) => { const w = wait.get(e.data.id); if (!w) return; wait.delete(e.data.id); clearTimeout(w.t); if (e.data.err) w.no(Object.assign(new Error(e.data.err), { at: e.data.at })); else w.ok(e.data.r); };
      wk.onerror = (e) => { e.preventDefault(); stop("load"); };
      return post({ op: "hello" }, 30000);
    }
    return { async ask(m) { ready = ready || start(); await ready; return post(m, LIMIT); }, stop };
  }

  /** Дерекқордың скрипті: ашық бетте өзіміздікі, сабақта курстың жабық файлынан. */
  async function scriptOf(p) {
    if (!p.db) return p.lab ? "" : HOME;
    if (p.db === "bos") return "";
    if (!(window.CS50KZ_WEBDEV_DB || {})[p.db]) await X.script("assets/data/webdev-db.js");
    const s = (window.CS50KZ_WEBDEV_DB || {})[p.db];
    if (!s) throw new Error("load");
    return s;
  }

  // ---------- Мәндер мен мәтін ----------
  const sql = (t) => `<code class="wx-hl xq-c">${X.highlight(String(t).replace(/\s+/g, " ").trim(), "sql")}</code>`;
  const short = (t, n = 60) => { t = String(t).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
  const b = (n) => `<b>${esc(typeof n === "number" ? sp(n) : n)}</b>`, sp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const nm = (n) => `<b class="xq-nm">${esc(n)}</b>`;
  const hexOf = (v) => "x'" + Array.from(v.slice(0, 8), (x) => x.toString(16).padStart(2, "0")).join("").toUpperCase() + (v.length > 8 ? "…" : "") + "'";
  /** Ұяшықтағы мән. Ұзын бөлшек сан қысқарады, толық мәні жолдың ізінде тұр. */
  function cell(v) {
    if (v === null || v === undefined) return '<i class="xq-null">NULL</i>';
    if (typeof v === "number") { const s = String(v), i = s.indexOf("."); return i > 0 && !/e/.test(s) && s.length - i > 5 ? esc(s.slice(0, i + 5)) + "…" : esc(s); }
    if (typeof v === "string") return v === "" ? '<i class="xq-null">бос мәтін</i>' : esc(v);
    return esc(hexOf(v));
  }
  const plain = (v) => (v === null || v === undefined ? "NULL" : typeof v === "object" ? hexOf(v) : String(v));
  const LOGIC = { 1: ["yes", "✓", "ақиқат"], 0: ["no", "✕", "жалған"], n: ["nul", "?", "белгісіз"] };
  const logic = (v) => LOGIC[v === null ? "n" : v ? 1 : 0];

  // ---------- Қадамның сөйлемі ----------
  const FN = { COUNT: "санайды", SUM: "қосады", AVG: "орташасын табады", MIN: "ең кішісін алады", MAX: "ең үлкенін алады" };
  const list = (a) => a.map((x) => sql(x)).join(", ");
  const nulls = (k) => (k.nul ? ` NULL - белгісіз мән. Онымен салыстырудың жауабы да белгісіз, сондықтан ондай жол өтпейді.` : "");
  const SAY = {
    with: (k, s) => (s.flat ? `${nm(k.name)} дайын: ${b(k.n)} жол. Әрі қарай ол кәдімгі кесте сияқты қолданылады.` : `WITH ішіндегі ${nm(k.name)} сұрауы бірінші орындалады. Одан ${b(k.n)} жол шығады.`),
    from: (k) => { const s = k.src, t = s.kind === "sub" ? `Жақшадағы сұраудың ${b(k.n)} жолы енді кесте орнына жүреді.` : s.kind === "cte" ? `${nm(s.name)} - WITH ішінде дайындалған кесте. Одан ${b(k.n)} жол алынады.` : s.kind === "view" ? `${nm(s.name)} - көрініс (view): сақталған сұрау. Одан ${b(k.n)} жол шығады.` : `Бәрі FROM сөзінен басталады. ${nm(s.name)} кестесінен ${b(k.n)} жол алынды.`; return t + (s.given && s.kind !== "sub" && s.al !== s.name ? ` Бұл сұрауда оның қысқа аты - ${nm(s.al)}.` : ""); },
    pair: (k) => {
      const t = nm(k.src.given ? k.src.al : k.src.name || k.src.al);
      if (k.free) return `Байланыс шарты жоқ, сондықтан әр жол әр жолмен жұптасады: ${b(k.l)} × ${b(k.r)} = ${b(k.n)}.`;
      return `Әр жолға ${t} кестесінен жұп ізделеді. Шарты - ${sql(k.on)}. ${b(k.pairs)} жұп табылды${k.loneL ? `, ${b(k.loneL)} жолдың жұбы жоқ` : ", жұпсыз жол қалған жоқ"}.`;
    },
    merge: (k) => {
      const L = /LEFT|FULL/.test(k.type) && k.loneL, R = /RIGHT|FULL/.test(k.type) && k.loneR, lost = (/LEFT|FULL/.test(k.type) ? 0 : k.loneL) + (/RIGHT|FULL/.test(k.type) ? 0 : 0);
      return `Жұптар бір жолға біріктірілді, енді ${b(k.n)} жол.` + (L || R ? ` Жұбы жоқ ${b((L || 0) + (R || 0))} жол да сақталды: бос бағандарына NULL жазылды.` : "") + (lost ? ` Жұбы жоқ ${b(lost)} жол түсіп қалды.` : "") + (k.many && !k.free ? " Бірнеше жұбы бар жол қайталанады." : "");
    },
    test: (k) => {
      const g = k.of === "group", w = g ? "топта" : "жолда", head = g ? "HAVING дайын топтарды тексереді." : k.dml ? `Алдымен WHERE тексеріледі: қай жол ${k.dml === "delete" ? "өшеді" : "өзгереді"}?` : "WHERE әр жолды жеке тексереді.";
      const sub = (k.subs || []).filter((x) => x.once), one = sub.length === 1 && sub[0].value !== undefined ? ` Ішкі сұрау бір-ақ рет орындалды, жауабы - ${sql(plain(sub[0].value))}.` : "";
      return `${head}${one} Шарт ${b(k.yes)} ${w} ақиқат, ${b(k.no)} ${w} жалған${k.nul ? `, ${b(k.nul)} ${w} белгісіз` : ""}.${nulls(k)}`;
    },
    kept: (k) => (k.no + k.nul ? `Шарты ақиқат болған ${b(k.yes)} ${k.of === "group" ? "топ" : "жол"} қалды, ${b(k.no + k.nul)} ${k.of === "group" ? "топ" : "жол"} түсіп қалды.` : `Шарт бәрінде ақиқат: ${b(k.yes)} ${k.of === "group" ? "топ" : "жол"} түгел қалды.`),
    gather: (k) => `GROUP BY ${list(k.keys)} мәні бірдей жолдарды бір жерге жинайды. ${b(k.rows)} жолдан ${b(k.n)} топ шықты.`,
    fold: (k) => {
      const f = [...new Set(k.aggs.map((x) => x.split("(")[0].toUpperCase()))].filter((x) => FN[x]), what = f.length ? ` ${f.map((x) => `${x} ${FN[x]}`).join(", ")}.` : "";
      return (k.one ? `GROUP BY жоқ, сондықтан ${b(k.rows)} жолдың бәрі бір топ болып, бір жолға жиналады.` : `Әр топ бір жолға жиналды: ${b(k.rows)} жолдан ${b(k.n)} жол.`) + what
        + (k.nulls.length ? ` ${sql(k.nulls[0].arg)} бағанындағы ${b(k.nulls[0].n)} NULL есепке кірмейді.` : "") + (k.mixed.length ? ` Абайла: ${sql(k.mixed[0].t)} GROUP BY ішінде жоқ, ${k.mixed[0].top ? `SQLite оны ${sql(k.mixed[0].top)} табылған жолдан алады` : "SQLite топтың кез келген жолының мәнін береді"}.` : "");
    },
    part: (k) => `Терезе функциясы жолдарды жинап жібермейді. ${k.part.length ? `Олар ${list(k.part)} бойынша ${b(k.parts)} бөлікке бөлінді` : "Барлық жол бір бөлік болады"}${k.ord.length ? `, әр бөліктің іші ${k.ord.map((o) => sql(o.t) + (o.desc ? " кемуімен" : "")).join(", ")} реттелді` : ""}.`,
    win: (k) => `${list(k.fns.map((f) => short(f, 70)))} әр жолдың жанына өз мәнін жазады. Жол саны өзгермейді: ${b(k.n)}.${k.framed ? " Жолды бас: қай жолдардан есептелгені көрінеді." : ""}`,
    select: (k) => (k.empty ? "Кесте жоқ, сондықтан SELECT өрнектерді бірден есептейді." : k.star ? "SELECT * барлық бағанды алады." : `Жазылуда бірінші тұрған SELECT енді ғана орындалады. ${k.calc ? `${b(k.calc)} баған есептеледі, барлығы ${b(k.keep)} баған қалады.` : `${b(k.keep)} баған қалады${k.lost ? ", қалғаны кетеді" : ""}.`}`),
    distinct: (k) => `DISTINCT бірдей жолдардың біреуін ғана қалдырады: ${b(k.rows)} жолдан ${b(k.n)} жол.`,
    order: (k) => `ORDER BY жолдарды ${k.keys.map((o) => sql(o.t) + (o.desc ? " кему ретімен" : " өсу ретімен")).join(", ")} орналастырады.${k.nul ? " SQLite NULL мәнін ең кіші деп есептейді." : ""}`,
    limit: (k) => `LIMIT тек керек жолдарды қалдырады: ${k.off ? `алдыңғы ${b(k.off)} жол аттап өтіледі, ` : ""}${b(k.n)} жол алынады${k.rest ? `, қалған ${b(k.rest)} жол кесіледі` : ""}.${k.sorted ? "" : " ORDER BY жоқ, сондықтан дәл осы жолдар шығатынына кепілдік жоқ."}`,
    done: (k) => `Нәтиже дайын: ${b(k.n)} жол, ${b(k.cols)} баған. SQLite-тың тура жауабымен салыстырылды, айырмасы жоқ.${k.sorted || k.n < 2 ? "" : " ORDER BY жоқ, сондықтан жолдардың ретіне сенуге болмайды."}`,
    side: (k) => (k.i ? "" : `Екі сұраудың нәтижесі қосылады. Біріншісі ${b(k.n)} жол берді.`),
    stack: (k) => ({ "UNION ALL": `Екінші сұрау ${b(k.r)} жол берді. UNION ALL екеуін түгел қосады.`, UNION: `Екінші сұрау ${b(k.r)} жол берді. UNION қайталанған жолдарды бір-ақ рет алады.`, INTERSECT: `Екінші сұрау ${b(k.r)} жол берді. INTERSECT екеуінде де бар жолдарды ғана қалдырады.`, EXCEPT: `Екінші сұрау ${b(k.r)} жол берді. EXCEPT біріншіден екіншісінде бар жолдарды алып тастайды.` }[k.op]),
    set: (k) => `${b(k.l)} және ${b(k.r)} жолдан ${b(k.n)} жол қалды.`,
    seed: (k) => `Рекурсия бастапқы бөліктен басталады: ${b(k.n)} жол.`,
    turn: (k) => `${b(k.g + "-айналым")}. Алдыңғы айналымның ${b(k.from)} жолынан ${b(k.n)} жаңа жол шықты.`,
    skip: (k) => `${b(k.from)} - ${b(k.to)} айналымдар дәл солай өтеді, оларды аттап өттік.`,
    stop: (k) => `${b(k.g + "-айналым")}. Жаңа жол шықпады, сондықтан рекурсия тоқтайды.`,
    recdone: (k) => `Барлығы ${b(k.laps)} айналымнан ${b(k.n)} жол жиналды.`,
    before: (k) => `Өзгеріске дейін ${nm(k.src.name)} кестесінде ${b(k.n)} жол бар.`,
    nowhere: (k) => `WHERE жоқ. Сондықтан ${k.dml === "delete" ? "DELETE" : "UPDATE"} кестедегі ${b(k.n)} жолдың бәріне қатысты.`,
    act: (k) => (k.dml === "delete" ? `${b(k.del)} жол өшірілді.` : k.dml === "update" ? `${b(k.upd + k.add)} жолда ${list(k.set)} жаңа мән алды.${k.same > 0 ? ` ${b(k.same)} жолда жаңа мән ескісімен бірдей болды.` : ""}` : `${b(k.add)} жаңа жол қосылды.${k.upd ? ` ${b(k.upd)} жол жаңартылды.` : ""}${k.del ? ` ${b(k.del)} ескі жол ауыстырылды.` : ""}${k.auto.length ? ` ${list(k.auto)} жазылмаған еді, мәнін SQLite өзі қойды.` : ""}`),
    side2: (k) => `${nm(k.t)} кестесі де өзгерді: ${[k.del && `${b(k.del)} жол өшті`, k.upd && `${b(k.upd)} жол жаңарды`, k.add && `${b(k.add)} жол қосылды`].filter(Boolean).join(", ")}. Себебі - кестелер арасындағы байланыс не триггер.`,
    after: (k) => `Енді ${nm(k.t)} кестесінде ${b(k.n)} жол бар${k.from === k.n ? "" : `, бұрын ${b(k.from)} еді`}.${k.d ? "" : " Ештеңе өзгерген жоқ."} Рентген көшірмеде жұмыс істейді, сабақтағы дерек бұзылмайды.`,
    error: (k) => `SQLite нұсқауды тоқтатты: ${sql(k.msg)}. Кестеде ештеңе өзгерген жоқ.`,
  };
  const say = (s) => { const k = s.say, f = k.k === "side" && k.t ? SAY.side2 : SAY[k.k]; return f ? f(k, s) : ""; };
  const JOINS = (s) => (s.join ? (s.join.type === "," || !s.join.type ? "JOIN" : /JOIN/.test(s.join.type) ? s.join.type : s.join.type + " JOIN") : "JOIN");
  const NAME = { with: "WITH", from: "FROM", where: "WHERE", group: "GROUP BY", having: "HAVING", window: "OVER", select: "SELECT", distinct: "DISTINCT", order: "ORDER BY", limit: "LIMIT", done: "Нәтиже", part: "1-сұрау", seed: "Бастау", turn: "Айналым", side: "Салдары", stop: "Қате" };
  const nameOf = (s) => (s.ph === "join" ? JOINS(s) : s.ph === "set" ? s.say.op || s.say.k : s.ph === "act" ? s.say.dml.toUpperCase() : s.ph === "group" && s.say.one ? "Жинақтау" : s.ph === "done" && s.say.k === "after" ? "Кейін" : s.ph === "from" && s.say.k === "before" ? "Алдымен" : NAME[s.ph] || s.ph);

  // ---------- Себеп пен қате ----------
  /** Шарттың бір бөлігі туралы сөйлем: NULL <> 7 - белгісіз … */
  function reason(w) {
    const v = logic(w.v)[2], t = sql(w.t);
    if (w.v === null && w.k === "in" && w.neg && !/^NULL\b/.test(w.t)) return `${t} - ${v}. Тізімнің ішінде NULL бар, сондықтан NOT IN «жоқ» деп кесіп айта алмайды.`;
    if (w.v === null) return `${t} - ${v}. NULL-мен салыстырудың жауабы да NULL.`;
    return `${t} - ${v}.`;
  }
  const WHY = {
    paren: () => "JOIN жақша ішінде жазылған.", big: (i) => `Аралық жолдар тым көп${i && i.n > 20000 ? `: ${sp(i.n)}` : ""}. Рентген 20 000 жолға дейін көрсетеді.`,
    alias: () => "Екі кестенің аты бірдей.", rowid: () => "Кестенің жолдарын ажырататын нөмірі жоқ.", order: () => "ORDER BY өрнегі шыққан бағандардың ешқайсысына сай келмейді.", rec: () => "Рекурсияның бұл түрі айналымдарға бөлінбейді.", parse: () => "Сұрауда рентген әлі танымайтын жазылу бар.",
  };
  const random = (t) => /\brandom(blob)?\s*\(|\bchanges\s*\(|\blast_insert_rowid\s*\(/i.test(t);
  const whyNot = (r) => (random(r.sql) ? "Сұрауда random() сияқты функция бар: әр орындалғанда жауабы басқа болады." : WHY[r.why] ? WHY[r.why](r.info) : "Кезеңдердің қорытындысы тура жауаппен дәл келмеді.");
  let ERR = null;
  const explain = async (msg) => { try { ERR = ERR || (window.AO17WebLabErr ? Promise.resolve() : X.script("assets/js/ao-weblab-err.js")); await ERR; return window.AO17WebLabErr.explain({ msg, kind: "sql" }) || ""; } catch (e) { ERR = null; return ""; } };
  const ticks = (t) => esc(t).replace(/`([^`]+)`/g, '<code class="xq-c">$1</code>');

  // ---------- Кесте: әр жол - бөлек жолақ, кілті бойынша танылады ----------
  const COLORS = 8;
  const rowsOf = (s) => (s.view === "pair" ? [...s.left.rows, ...s.right.rows] : s.view === "stack" ? [...s.top.rows, ...s.low.rows] : s.rel.rows);
  const colsOf = (s) => (s.view === "pair" ? [...s.left.cols, ...s.right.cols] : s.view === "stack" ? s.top.cols : s.rel.cols);
  const srcOf = (R, s) => (s.sc === undefined ? R.src : (R.scopes[s.sc] || {}).src) || [];
  const isNum = (rows, j) => { let n = 0, t = 0; for (const r of rows) { const v = r.v[j]; if (typeof v === "number") n++; else if (v !== null) t++; } return n > 0 && !t; };

  /** Жолдың сол жақтағы белгісі: [таңба, класы, экран оқу құралына мәтін]. */
  function mark(s, r, side) {
    const k = s.say.k;
    if (r.c) { const l = logic(r.c.v); return [l[1], l[0], "шарт " + l[2]]; }
    if (side) return r.m ? [r.m > 1 ? "×" + r.m : "•", "pair", r.m + " жұбы бар"] : ["∅", "lone", "жұбы жоқ"];
    if (r.st === "new") return ["+", "yes", "жаңа жол"];
    if (r.st === "gone") return ["−", "no", "өшірілген жол"];
    if (r.st === "upd") return ["✎", "upd", "өзгерген жол"];
    if (r.st === "drop") return ["✕", "no", "алынып тасталады"];
    if (r.st === "dup") return ["=", "nul", "екі жақта да бар"];
    if (r.size !== undefined) return ["×" + r.size, "size", r.size + " жолдан жиналған"];
    if (r.dup > 1) return ["×" + r.dup, "size", r.dup + " бірдей жол"];
    if (r.out) return ["✂", "nul", "кесіледі"];
    if (r.nul && k === "merge") return ["∅", "lone", "жұбы жоқ"];
    return [String(r.i + 1), "", ""];
  }

  /** Кестенің DOM-ы. o: { R, all: барлық баған, pick(k), sel: белгіленген кілттер, side } */
  function table(s, rel, o) {
    const conds = s.cond ? s.cond.heads : [], src = srcOf(o.R, s), marks = new Set(s.marks || []);
    const cols = rel.cols.map((c, j) => ({ ...c, j })).filter((c) => c.used !== false || o.all || marks.has(c.id)), hid = rel.cols.length - cols.length;
    const num = new Map(cols.map((c) => [c.id, isNum(rel.rows, c.j)])), t = h("table.xq-t"), ths = new Map(), rows = new Map();
    // Бірінші қатар: бағандар қай кестеден келген
    const band = h("tr.xq-band"), hr = h("tr");
    const bands = cols.some((c) => c.si !== undefined && src[c.si]);
    if (bands) {
      band.append(h("td.xq-mk"), ...conds.map(() => h("td")));
      for (let i = 0; i < cols.length;) { let n = 1; while (i + n < cols.length && cols[i + n].si === cols[i].si) n++; const q = src[cols[i].si]; band.append(q ? h("th.xq-src.s" + (cols[i].si % 4), { scope: "colgroup", colspan: n }, h("span", null, q.given && q.name && q.name !== q.al ? [q.name + " ", h("em", null, q.al)] : q.name || q.al)) : h("td", { colspan: n })); i += n; }
    }
    hr.append(h("td.xq-mk"), ...conds.map((x) => h("th.xq-ck", { scope: "col", title: x.t, html: `<code class="wx-hl">${X.highlight(short(x.t, 34), "sql")}</code>` })));
    for (const c of cols) {
      const at = (s.marks || []).indexOf(c.id), dir = s.dirs && at >= 0 ? s.dirs[at] : "", name = c.kind === "win" ? short(c.h, 30) : short(c.h, 34);
      const th = h("th" + (c.si !== undefined ? ".s" + (c.si % 4) : "") + (num.get(c.id) ? ".num" : "") + (marks.has(c.id) ? ".is-mark" : "") + (c.kind ? ".k-" + c.kind : ""), { scope: "col", "aria-sort": dir ? (dir === "desc" ? "descending" : "ascending") : null, title: c.t && c.t !== c.h ? c.t : c.h.length > 30 ? c.h : null }, name);
      if (c.pk) th.prepend(h("i.xq-key", { title: "бастапқы кілт", "aria-label": "бастапқы кілт" }, "◆"));
      if (dir) th.append(h("i.xq-dir", { "aria-hidden": "true" }, dir === "desc" ? " ▼" : " ▲"));
      ths.set(c.id, th);
      hr.append(th);
    }
    const head = h("thead", null, bands ? band : null, hr), body = h("tbody"), width = 1 + conds.length + cols.length;
    const wideRow = (cls, ...kids) => h("tr." + cls, null, h("td", { colspan: width }, h("div.xq-stick", null, ...kids)));
    let last = -1, g = null, cutAt = false;
    const labels = new Map((s.groups || []).map((x) => [x.g, x]));
    rel.rows.forEach((r) => {
      if (s.groups && r.g !== g) { g = r.g; const l = labels.get(g); body.append(wideRow(`xq-gh.g${g % COLORS}`, h("b", null, l ? l.t.map((x) => `${short(x[0], 24)} = ${plain(x[1])}`).join(", ") : ""), h("span", null, l ? `${l.n} жол` : ""))); } else if (!s.groups && r.i > last + 1) body.append(wideRow("xq-gap", `⋯ ${sp(r.i - last - 1)} жол`));
      last = r.i;
      if (s.cut && r.out === "cut" && !cutAt) { cutAt = true; body.append(wideRow("xq-cut", "✂ осы жерден кесіледі")); }
      const m = mark(s, r, o.side), logicCls = r.c ? ".is-" + logic(r.c.v)[0] : "", cls = (r.st ? ".st-" + r.st : "") + (r.out ? ".is-out" : "") + (r.g !== undefined ? ".g" + (r.g % COLORS) : "") + logicCls + (o.side && !r.m ? ".is-lone" : "");
      const btn = h("button.xq-b" + (m[1] ? "." + m[1] : ""), { type: "button", tabindex: -1, "aria-pressed": "false", "aria-label": `${r.i + 1}-жол${m[2] ? ", " + m[2] : ""}. Ізін көру` }, m[0]);
      const tr = h("tr.xq-r" + cls, { "data-k": r.k }, h("td.xq-mk", null, btn));
      if (r.c) r.c.parts.forEach((p) => { const l = logic(p.v); tr.append(h("td.xq-ck." + l[0], { title: l[2], html: `<i aria-hidden="true">${l[1]}</i><span>${p.t ? esc(short(p.t, 40)) : l[2]}</span><span class="sr-only"> ${l[2]}</span>` })); });
      for (const c of cols) {
        const v = r.v[c.j], isNew = r.was && c.j in r.was, made = v === null && r.nul && r.nul.includes(c.si);
        const td = h("td" + (c.si !== undefined ? ".s" + (c.si % 4) : "") + (num.get(c.id) ? ".num" : "") + (made ? ".made" : "") + (isNew ? ".upd" : "") + (r.auto && r.auto.includes(c.j) ? ".auto" : "") + (marks.has(c.id) ? ".is-mark" : "") + (c.kind ? ".k-" + c.kind : ""), { html: isNew ? `<s>${cell(r.was[c.j])}</s> ${cell(v)}` : cell(v) });
        if (typeof v === "string" && v.length > 26) td.title = v;
        tr.append(td);
      }
      rows.set(r.k, { tr, cols: ths });
      body.append(tr);
    });
    if (!rel.rows.length) body.append(wideRow("xq-gap", "жол жоқ")); else if (!s.groups && rel.n > last + 1) body.append(wideRow("xq-gap", `⋯ тағы ${sp(rel.n - last - 1)} жол`));
    t.append(head, body);
    return { t, ths, rows, hid };
  }

  /** Бір қадамның көрінісі: { el, rows: кілт -> жол, cols: баған -> тақырып, hid }. */
  function view(s, o) {
    const el = h("div.xq-view", { tabindex: 0, role: "region", "aria-label": nameOf(s) + ": жолдар" }), V = { el, rows: new Map(), cols: new Map(), hid: 0, links: null };
    const take = (x) => { x.rows.forEach((v, k) => V.rows.set(k, v)); x.ths.forEach((v, k) => V.cols.set(k, v)); V.hid += x.hid; return x.t; };
    if (s.view === "pair") {
      const name = (q) => h("p.xq-cap", null, q), L = table(s, s.left, { ...o, side: "l" }), Rr = table(s, s.right, { ...o, side: "r" }), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "xq-links");
      svg.setAttribute("aria-hidden", "true");
      void name;
      el.classList.add("is-pair");
      el.append(h("div.xq-pair", null, h("div.xq-side.l", null, take(L)), svg, h("div.xq-side.r", null, take(Rr))));
      V.links = () => threads(s, V, svg);
    } else if (s.view === "stack") {
      const a = table(s, s.top, o), c = table(s, s.low, o);
      el.append(h("p.xq-cap", null, s.say.i > 1 ? "Осыған дейінгі нәтиже" : "1-сұрау"), take(a), h("p.xq-cap", null, `${s.say.i + 1}-сұрау`), take(c));
    } else el.append(take(table(s, s.rel, o)));
    return V;
  }

  /** JOIN жұптарының сызықтары. Жолдардың орны өлшенеді, сондықтан өлшем өзгерсе қайта сызылады. */
  function threads(s, V, svg) {
    const box = svg.parentNode.getBoundingClientRect(), w = svg.getBoundingClientRect().width || 56, mid = (k) => { const r = V.rows.get(k); if (!r) return null; const q = r.tr.getBoundingClientRect(); return q.top - box.top + q.height / 2; };
    const order = new Map(s.left.rows.map((r, i) => [r.k, i]));
    let out = "";
    s.links.forEach(([a, c]) => { const y = mid(a), z = mid(c); if (y === null || z === null) return; const i = order.get(a) || 0; out += `<path class="g${i % 4}" data-a="${esc(a)}" data-b="${esc(c)}" pathLength="1" style="--i:${Math.min(i, 24)}" d="M0 ${y.toFixed(1)}C${(w * 0.55).toFixed(1)} ${y.toFixed(1)} ${(w * 0.45).toFixed(1)} ${z.toFixed(1)} ${w.toFixed(1)} ${z.toFixed(1)}"/>`; });
    const stub = (list, x0, x1) => list.forEach((r) => { if (r.m) return; const y = mid(r.k); if (y !== null) out += `<path class="lone" d="M${x0} ${y.toFixed(1)}H${x1}"/><circle class="lone" cx="${x1}" cy="${y.toFixed(1)}" r="3"/>`; });
    stub(s.left.rows, 0, 12);
    stub(s.right.rows, w, w - 12);
    svg.style.height = svg.parentNode.offsetHeight + "px";
    svg.innerHTML = out;
  }

  // ---------- Екі көршілес қадамның байланысы: қай жол қайсысынан шықты ----------
  function relate(A, B) {
    const memo = B.links1 || (B.links1 = new Map());
    if (memo.has(A)) return memo.get(A);
    const from = new Set(rowsOf(A).map((r) => r.k)), next = new Map(), prev = new Map(), ac = new Set(colsOf(A).map((c) => c.id)), col = new Map(), back = new Map();
    for (const r of rowsOf(B)) { let p = (r.p || [r.k]).filter((k) => from.has(k)); if (!p.length && A.sc === B.sc && from.has(r.k) && !(r.p && !r.p.length)) p = [r.k]; if (!p.length) continue; prev.set(r.k, p); p.forEach((k) => { if (!next.has(k)) next.set(k, []); next.get(k).push(r.k); }); }
    for (const c of colsOf(B)) { const o = c.from && ac.has(c.from) ? c.from : ac.has(c.id) ? c.id : null; if (o) { col.set(c.id, o); if (!back.has(o)) back.set(o, c.id); } }
    const L = { next, prev, col, back };
    memo.set(A, L);
    return L;
  }
  const flipped = (L) => ({ next: L.prev, prev: L.next, col: L.back, back: L.col });

  /** Жолдың ізі: осы жолдың барлық тегі мен ұрпағы. Қайтатыны - әр қадамдағы кілттер жиыны. */
  function lineage(R, i, k) {
    if (!R.up) {   // тек бір рет: әр жолдың ата жолдары (қадам, кілт)
      const has = R.steps.map((s) => new Set(rowsOf(s).map((r) => r.k)));
      const seek = (j, key, sc) => { for (let a = j - 1; a >= 0; a--) if (has[a].has(key) && (sc === undefined || R.steps[a].sc === sc.v)) return a; return -1; };
      R.up = R.steps.map((s, j) => { const m = new Map(); rowsOf(s).forEach((r) => { const list1 = r.p ? r.p.map((p) => [seek(j, p), p]) : [[seek(j, r.k, { v: s.sc }), r.k]]; m.set(r.k, list1.filter((x) => x[0] >= 0)); }); return m; });
      R.down = R.steps.map(() => new Map());
      R.up.forEach((m, j) => m.forEach((ps, key) => ps.forEach(([a, p]) => { const d = R.down[a]; if (!d.has(p)) d.set(p, []); d.get(p).push([j, key]); })));
    }
    const sets = R.steps.map(() => new Set()), go = (map) => { const q = [[i, k]], seen = new Set(); while (q.length) { const [j, key] = q.pop(), id = j + "|" + key; if (seen.has(id)) continue; seen.add(id); sets[j].add(key); (map[j].get(key) || []).forEach((x) => q.push(x)); } };
    go(R.up);
    go(R.down);
    return sets;
  }

  // ---------- Қозғалыс: жолдар ескі орнынан жаңасына жылжиды (FLIP) ----------
  const EASE = "cubic-bezier(.22,.8,.24,1)";
  function measure(V, box) {
    const top = new Map(), left = new Map(), q = box.getBoundingClientRect();
    V.rows.forEach((r, k) => { const x = r.tr.getBoundingClientRect(); top.set(k, { y: x.top - q.top, h: x.height }); });
    V.cols.forEach((th, id) => { const x = th.getBoundingClientRect(); left.set(id, { x: x.left - q.left, w: x.width }); });
    return { top, left, w: q.width, h: q.height };
  }
  /** Ескі көріністен жаңасына өту. L - байланыс (алға не артқа), T - ұзақтығы. Қайтарғаны: тоқтататын функция. */
  function morph(box, Old, New, L, T) {
    const a = measure(Old, box), z = measure(New, box), runs = [], near = (g) => g && g.y > -g.h - 60 && g.y < a.h + 60, clip = (y) => Math.max(-70, Math.min(a.h + 40, y));
    const go = (el, frames, opt) => runs.push(el.animate(frames, { duration: T, easing: EASE, fill: "both", ...opt }));
    const cellsOf = (r) => { const td = [...r.tr.children], ids = [...r.cols.keys()], off = td.length - ids.length; return ids.map((id, j) => [id, td[off + j]]); };
    Old.el.classList.add("is-old");
    let n = 0;
    const lag = () => Math.min(n++ * 16, 240);
    // Жаңа жолдар
    New.rows.forEach((r, k) => {
      const to = z.top.get(k), ps = (L.prev.get(k) || []).filter((p) => a.top.has(p));
      if (!near(to) && !ps.some((p) => near(a.top.get(p)))) return;
      if (!ps.length) { go(r.tr, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: T * 0.6, delay: T * 0.3 + lag() }); return; }
      const lead = T * 0.08 + lag();
      const cells = cellsOf(r).map(([id, td]) => { const oc = L.col.get(id), src = oc ? ps.filter((p) => Old.rows.get(p).cols.has(oc)) : []; return { td, src, dx: src.length && a.left.has(oc) ? a.left.get(oc).x - z.left.get(id).x : 0, dy: src.length ? clip(a.top.get(src[0]).y) - to.y : 0 }; });
      const first = cells[0], solid = cells.length && cells.every((c) => c.src.length === 1 && Math.abs(c.dx - first.dx) < 1.5 && c.dy === first.dy);
      if (solid) { if (Math.abs(first.dx) > 1 || Math.abs(first.dy) > 1) go(r.tr, [{ transform: `translate(${first.dx}px, ${first.dy}px)` }, { transform: "none" }], { delay: lead }); return; }
      const mk = r.tr.firstElementChild, dy = cells.find((c) => c.src.length === 1);
      go(mk, [{ opacity: 0, transform: dy ? `translateY(${dy.dy}px)` : "none" }, { opacity: 1, transform: "none" }], { delay: lead });
      cells.forEach((c) => {
        if (c.src.length === 1) go(c.td, [{ transform: `translate(${c.dx}px, ${c.dy}px)` }, { transform: "none" }], { delay: lead });
        else if (c.src.length > 1) go(c.td, [{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { delay: lead, duration: T * 1.15 });
        else go(c.td, [{ opacity: 0, transform: "translateX(14px)" }, { opacity: 1, transform: "none" }], { duration: T * 0.6, delay: lead + T * 0.45 });
      });
      [...r.tr.children].slice(1, r.tr.children.length - cells.length).forEach((td) => go(td, [{ opacity: 0 }, { opacity: 1 }], { duration: T * 0.5, delay: lead + T * 0.2 }));
    });
    // Ескі жолдар: кеткені сырғып өшеді, жиналғаны өз тобына ұшады
    Old.rows.forEach((r, k) => {
      const from = a.top.get(k), ns = (L.next.get(k) || []).filter((x) => z.top.has(x));
      if (!near(from) && !ns.some((x) => near(z.top.get(x)))) { r.tr.style.visibility = "hidden"; return; }
      if (!ns.length) { r.tr.classList.add("is-gone"); go(r.tr, [{ opacity: 1, transform: "none" }, { opacity: 0.85, transform: "translateX(6px)", offset: 0.3 }, { opacity: 0, transform: "translateX(46px)" }], { duration: T * 0.9, delay: Math.min(n++ * 6, 120) }); return; }
      r.tr.firstElementChild.style.visibility = "hidden";
      const all = [...r.tr.children], cs = cellsOf(r);
      all.slice(1, all.length - cs.length).forEach((td) => go(td, [{ opacity: 1 }, { opacity: 0 }], { duration: T * 0.3 }));
      cs.forEach(([id, td]) => {
        const nc = L.back.get(id), to = nc ? ns.filter((x) => New.rows.get(x).cols.has(nc)) : [];
        if (!to.length) { go(td, [{ opacity: 1 }, { opacity: 0 }], { duration: T * 0.35 }); return; }
        const many = (L.prev.get(to[0]) || []).filter((p) => Old.rows.has(p) && Old.rows.get(p).cols.has(id)).length > 1;
        if (!many) { td.style.visibility = "hidden"; return; }
        const t = z.top.get(to[0]), x = z.left.get(nc);
        go(td, [{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: `translate(${x.x - a.left.get(id).x}px, ${clip(t.y) - from.y}px)`, opacity: 0 }], { delay: Math.min(n++ * 8, 160) });
      });
    });
    // Тақырыптар
    New.cols.forEach((th, id) => { const oc = L.col.get(id), o = oc && a.left.get(oc), x = z.left.get(id); if (o) { if (Math.abs(o.x - x.x) > 1) go(th, [{ transform: `translateX(${o.x - x.x}px)` }, { transform: "none" }]); } else go(th, [{ opacity: 0 }, { opacity: 1 }], { duration: T * 0.6, delay: T * 0.4 }); });
    New.el.querySelectorAll(".xq-gh, .xq-gap, .xq-cut, .xq-band, .xq-cap").forEach((x) => go(x, [{ opacity: 0 }, { opacity: 1 }], { duration: T * 0.5, delay: T * 0.5 }));
    Old.el.querySelectorAll("thead, .xq-gh, .xq-gap, .xq-cut, .xq-cap, .xq-links").forEach((x) => go(x, [{ opacity: 1 }, { opacity: 0 }], { duration: T * 0.25 }));
    let over = false;
    const end = () => { if (over) return; over = true; clearTimeout(t); runs.forEach((r) => { try { r.cancel(); } catch (e) { /* бітіп кеткен */ } }); Old.el.remove(); };
    const t = setTimeout(end, T * 1.6 + 420);
    Promise.all(runs.map((r) => r.finished)).then(end, () => {});
    return end;
  }

  // ---------- Жолдың ізі: сөзбен ----------
  const label = (s, r, src) => {
    const cs = colsOf(s), pk = cs.map((c, j) => [c, j]).filter(([c]) => c.pk && (r.v.length === cs.length ? r.v[cs.indexOf(c)] !== null : true)), one = pk.slice(0, 1).map(([c, j]) => `${c.h} ${plain(r.v[j])}`)[0];
    return (src ? src + ", " : "") + (one || `${r.i + 1}-жол`);
  };
  function calc(p) {   // AVG(price) = (3200 + 2800) / 2
    if (!p.vals || p.star || p.dis) return "";
    const v = p.vals.filter((x) => x !== undefined && x !== null), s = v.slice(0, 8).map((x) => (typeof x === "number" ? +x.toFixed(4) : `'${short(x, 14)}'`)), more = v.length > 8 ? ", …" : "";
    if (!v.length) return "";
    if (p.f === "sum" || p.f === "total") return s.join(" + ") + (more ? " + …" : "");
    if (p.f === "avg") return `(${s.join(" + ")}${more ? " + …" : ""}) / ${v.length}`;
    if (p.f === "min" || p.f === "max") return `${p.f === "min" ? "ең кішісі" : "ең үлкені"}: ${s.join(", ")}${more}`;
    return "";
  }
  function trail(R, sets, i) {
    const out = [], pick1 = (j) => { const S = R.steps[j]; return rowsOf(S).filter((r) => sets[j].has(r.k)); };
    let was = 0, dead = false;
    R.steps.forEach((s, j) => {
      if (dead || s.skip) return;
      const rs = pick1(j), n = rs.length, r = rs[0], k = s.say.k, src = srcOf(R, s), add = (t, cls) => out.push({ j, t, cls: cls || "" });
      if (!n) {
        if (!was || R.steps[j - 1].sc !== s.sc) return;
        const c = R.steps[j - 1];
        if (k === "merge") add("жұбы болмағаны үшін түсіп қалды", "no"); else if (k === "kept") { const last = pick1(j - 1); add(last[0] && last[0].c ? "түсіп қалды. " + last[0].c.why.map(reason).join(" ") : "түсіп қалды", "no"); } else if (k === "part" || k === "fold") { was = 0; return; } else if (c.view === "stack") add("екінші сұрауға байланысты алынып тасталды", "no"); else if (k === "skip" || s.in || R.steps[j - 1].in) return; else add("әрі қарай көрсетілген жолдардың ішінде жоқ", "nul");
        dead = true;
        return;
      }
      if (k === "from" || k === "before") add(n === 1 ? `${nm(s.src && s.src.name ? s.src.name : (src[0] || {}).al || "")} кестесінен: ${esc(label(s, r))}` : `${n} жол алынды`);
      else if (k === "with") add(n === 1 ? `${nm(s.say.name)} ішіндегі ${r.i + 1}-жол` : `${nm(s.say.name)} ішіндегі ${n} жол`);
      else if (k === "pair") { const l = rs.filter((x) => s.left.rows.includes(x)), rr = rs.filter((x) => s.right.rows.includes(x)); if (l.length === 1) add(l[0].m ? `${l[0].m} жұп табылды` : "жұбы табылмады", l[0].m ? "" : "nul"); else if (rr.length === 1 && !l.length) add(`${nm(s.src.name || s.src.al)} кестесінен: ${esc(label({ view: "table", rel: s.right }, rr[0]))}${rr[0].m ? "" : ", жұбы жоқ"}`); }
      else if (k === "merge") add(n > 1 ? `${n} жолға айналды: жұбы бірнешеу` : r.nul ? "жұбы жоқ жағына NULL жазылды" : "жұбымен бір жол болды");
      else if (k === "test") rs.slice(0, 3).forEach((x) => add(`${n > 1 ? x.i + 1 + "-жол: " : ""}${x.c.why.map(reason).join(" ")}`, logic(x.c.v)[0]));
      else if (k === "gather") { const g = (s.groups || []).find((x) => x.g === r.g); if (n === 1 && g) add(`${g.t.map((x) => sql(`${x[0]} = ${lit1(x[1])}`)).join(", ")} тобына барды, ол топта ${g.n} жол`); }
      else if (k === "fold") { if (n === 1) add(`${r.size} жол бір жолға жиналды`); }
      else if (k === "part") { const g = (s.groups || []).find((x) => x.g === r.g); if (g && n === 1) add(`${g.t.map((x) => sql(`${x[0]} = ${lit1(x[1])}`)).join(", ")} бөлігінде`); }
      else if (k === "win") { if (n === 1) add(s.rel.cols.filter((c) => c.kind === "win").slice(-s.say.fns.length).map((c) => `${sql(short(c.h.split(/\bover\b/i)[0], 30))} = ${b(plain(r.v[s.rel.cols.indexOf(c)]))}`).join(", ") + (r.fr ? `, есепке ${r.fr.length} жол кірді` : "")); }
      else if (k === "distinct") { if (r.dup > 1) add(`бірдей ${r.dup} жол бір жолға айналды`); }
      else if (k === "order") { if (n === 1) add(`реттегенде ${r.i + 1}-орынға тұрды`); }
      else if (k === "limit") rs.slice(0, 1).forEach((x) => { add(x.out ? `LIMIT оны ${x.out === "skip" ? "аттап өтті" : "кесіп тастады"}` : "LIMIT ішінде қалды", x.out ? "no" : "yes"); if (x.out && n === 1) dead = true; });
      else if (k === "done") add(n === 1 ? `нәтиженің ${r.i + 1}-жолы` : `нәтижеде ${n} жол`, "yes");
      else if (k === "after") { if (n) add("кестеде тұр", "yes"); }
      else if (k === "act") add(r.st === "gone" ? "өшірілді" : r.st === "upd" ? Object.keys(r.was).map((c) => `${sql(s.rel.cols[c].h)} ${esc(plain(r.was[c]))} → ${b(plain(r.v[c]))}`).join(", ") : r.st === "new" ? "жаңа жол болып қосылды" : "өзгерген жоқ", r.st === "gone" ? "no" : r.st ? "yes" : "");
      else if (k === "stack") add(r.st === "drop" ? "екінші сұрауда бар, алынып тасталады" : r.st === "dup" ? "екі сұрауда да бар" : "қалады", r.st === "drop" ? "no" : "");
      else if (k === "seed") add("бастапқы жол");
      else if (k === "turn" && r.st === "new" && n === 1) add(`${s.say.g}-айналымда пайда болды`);
      was = n;
    });
    void i;
    return out;
  }
  const lit1 = (v) => (typeof v === "string" ? `'${v}'` : plain(v));

  // ---------- Сұраудың картасы: жазылу ретімен жолдар, орындалу ретімен нөмірлер ----------
  const base = (id) => id.replace(/^(?:n\d+:)+/, "");
  function layout(R) {
    const src = R.sql, rows = [], inline = (c) => /^(distinct|agg)$/.test(base(c.id)), top = [], st = [];
    R.clauses.map((c) => ({ ...c, kids: [], inl: [] })).sort((x, y) => x.s - y.s || y.e - x.e).forEach((c) => { while (st.length && st[st.length - 1].e <= c.s) st.pop(); const up = st[st.length - 1]; if (!up) top.push(c); else if (inline(c)) up.inl.push(c); else up.kids.push(c); st.push(c); });
    const gap = (a, z, depth) => { const t = src.slice(a, z), w = t.trim(); if (!w) return; if (w.length < 3 && rows.length) rows[rows.length - 1].tail += w; else rows.push({ a: a + t.indexOf(w[0]), z: a + t.trimEnd().length, depth, tail: "" }); };
    (function go(list1, a, z, depth) {
      let i = a;
      for (const c of list1) {
        gap(i, c.s, depth);
        if (!c.kids.length) rows.push({ c, a: c.s, z: c.e, depth, tail: "" }); else {
          rows.push({ c, a: c.s, z: c.s + src.slice(c.s, c.kids[0].s).trimEnd().length, depth, tail: "" });
          go(c.kids, c.kids[0].s, c.kids[c.kids.length - 1].e, depth + 1);
          const t = src.slice(c.kids[c.kids.length - 1].e, c.e);
          if (t.trim() === ")" && !/\n/.test(t)) rows[rows.length - 1].tail += ")"; else if (t.trim()) rows.push({ a: c.e - t.trimStart().length, z: c.e, depth, tail: "" });
        }
        i = c.e;
      }
      gap(i, z, depth);
    })(top, 0, src.length, 0);
    return rows;
  }
  function clauseHtml(R, w) {
    const src = R.sql, col = w.a - (src.lastIndexOf("\n", w.a - 1) + 1), cutLead = (t) => t.replace(new RegExp(`\\n[ \\t]{0,${col}}`, "g"), "\n");
    let out = "", i = w.a;
    for (const c of (w.c ? w.c.inl : []).filter((x) => x.s >= w.a && x.e <= w.z)) { out += X.highlight(cutLead(src.slice(i, c.s)), "sql") + `<span class="xq-in" data-cl="${esc(c.id)}">${c.no ? `<i class="xq-no">${c.no}</i>` : ""}${X.highlight(cutLead(src.slice(c.s, c.e)), "sql")}</span>`; i = c.e; }
    return out + X.highlight(cutLead(src.slice(i, w.z)) + w.tail, "sql");
  }

  // ---------- Қадамдар: карта, кезеңдер жолағы, сахна, жолдың ізі ----------
  const WAIT = { pair: 2600, merge: 1900, test: 2600, kept: 1500, gather: 2000, fold: 2400, part: 2300, win: 2400, act: 2200, stack: 2400, set: 1700, order: 1900, done: 1600 };
  /** Бір сұраудың рентгені. o: { R, wide, enter(item, vals, title), step } -> { el, fit(wide), destroy, at } */
  function player(o) {
    const R = o.R, n = R.steps.length, S = { at: -1, sel: null, sets: null, all: false, wide: o.wide };
    const mapBox = h("div.xq-map"), strip = h("div.xq-strip", { role: "group", "aria-label": "Орындалу реті" }), sayBox = h("div.xq-say"), stage = h("div.xq-stage"), foot = h("div.xq-foot"), card = h("section.xq-card", { "aria-label": "Жолдың ізі", hidden: true }), timeBox = h("div.xq-time");
    const el = h("div.xq-play", null, h("div.xq-left", null, mapBox), h("div.xq-right", null, strip, sayBox, stage, foot), card, timeBox);
    let V = null, stop = null, dead = false;

    // Карта
    const lines = layout(R), firstOf = (id) => R.steps.findIndex((s) => s.cl === id);
    const items = lines.map((w) => {
      const c = w.c, go1 = c ? firstOf(c.id) : -1, inner = h("code.wx-hl", { html: clauseHtml(R, w) }), no = h("span.xq-no" + (c && c.no ? "" : ".none"), { "aria-hidden": "true" }, c && c.no ? String(c.no) : "");
      const x = go1 >= 0 ? h("button.xq-cl", { type: "button", "data-cl": c.id, "aria-label": `${c.no ? c.no + "-кезек. " : ""}${short(R.sql.slice(w.a, w.z), 90)}`, onclick: (e) => { const t = e.target.closest(".xq-in"); go(t ? firstOf(t.dataset.cl) : go1, "user"); } }, no, inner) : h("div.xq-cl.idle", null, no, inner);
      x.style.setProperty("--d", w.depth);
      return x;
    });
    const thread = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    thread.setAttribute("class", "xq-thread");
    thread.setAttribute("aria-hidden", "true");
    mapBox.append(h("p.xq-cap", null, "Сұрауың. Нөмірлер - орындалу реті"), h("div.xq-lines", null, thread, ...items));

    // Кезеңдер жолағы
    const chips = [];
    R.steps.forEach((s, j) => { const p = chips[chips.length - 1], key = s.cl + "|" + s.ph + "|" + (s.sc ?? ""); if (p && p.key === key) { p.to = j; p.n = s.n; } else chips.push({ key, from: j, to: j, n: s.n, s }); });
    const noOf = new Map(R.clauses.map((c) => [c.id, c.no])), most = Math.max(1, ...chips.map((c) => c.n));
    let box = null, path = "";
    chips.forEach((c) => {
      const where = (c.s.in || []).join(" › ");
      if (where !== path) { path = where; box = where ? h("div.xq-box", { role: "group", "aria-label": where }, h("span.xq-boxt", null, where)) : null; if (box) strip.append(box); }
      const no = noOf.get(c.s.cl);
      c.el = h("button.xq-ph", { type: "button", "data-ph": c.s.ph, onclick: () => go(c.from, "user") }, h("span.xq-pt", null, no ? h("i.xq-no", { "aria-hidden": "true" }, String(no)) : null, nameOf(c.s)), h("span.xq-pn", null, `${sp(c.n)} жол`), h("i.xq-fun", { "aria-hidden": "true", style: { "--w": Math.max(4, Math.round((Math.log(c.n + 1) / Math.log(most + 1)) * 100)) + "%" } }));
      (box || strip).append(c.el);
    });

    const say1 = X.say(sayBox);
    const title = (j) => { const s = R.steps[j], no = noOf.get(s.cl); return (no ? no + "-кезек, " : "") + nameOf(s) + `, ${sp(s.n)} жол`; };
    const time = X.timeline(timeBox, { n, at: 0, ms: 1700, wait: (i) => WAIT[R.steps[i].say.k] || 1700, label: title, on: (i) => paint(i), keys: o.keys, marks: chips.map((c) => ({ i: c.from, t: nameOf(c.s) })) });
    const go = (j, by) => { if (j < 0) return; if (j === S.at) { paint(j, true); return; } time.go(j); paint(j); void by; };

    // Сахнаның биіктігі сұрау бойы өзгермейді: батырмалар орнынан жылжымайды
    const coarse = () => matchMedia("(pointer: coarse)").matches;
    function size() {
      const rh = coarse() ? 47 : 35, most1 = Math.max(...R.steps.map((s) => { const r = s.view === "pair" ? Math.max(s.left.rows.length, s.right.rows.length) + 1 : s.view === "stack" ? s.top.rows.length + s.low.rows.length + 4 : s.rel.rows.length + (s.groups ? s.groups.length : 0) + (s.cut ? 1 : 0); return r; }));
      stage.style.height = Math.round(Math.max(170, Math.min(S.wide ? 460 : Math.min(440, innerHeight * 0.52), most1 * rh + 74))) + "px";
    }
    function paint(j, same) {
      if (dead || j < 0) return;
      const from = S.at, s = R.steps[j];
      if (stop) { stop(); stop = null; }
      S.at = j;
      const old = V, keep = old && old.el.scrollTop, had = old && old.el.contains(document.activeElement);
      V = view(s, { R, all: S.all });
      V.step = s;
      stage.append(V.el);
      V.el.classList.toggle("is-over", V.el.scrollWidth > V.el.clientWidth + 2);
      if (V.links) V.links();
      if (keep && (same || (from >= 0 && rowsOf(R.steps[from]).length === rowsOf(s).length))) V.el.scrollTop = keep;
      light(true);
      if (had) (V.el.querySelector('.xq-b[tabindex="0"]') || V.el).focus({ preventScroll: true });
      if (old) {
        if (same || calm() || from < 0 || from === j) old.el.remove(); else { const L = j > from ? relate(R.steps[from], s) : flipped(relate(s, R.steps[from])); stop = morph(stage, old, V, L, 640); }
      }
      words();
    }
    function words() {
      const s = R.steps[S.at], no = noOf.get(s.cl), t = say(s);
      say1(`<span class="xq-h">${no ? `<i class="xq-no">${no}</i>` : ""}<b>${esc(nameOf(s))}</b></span> ${t}`, true);
      items.forEach((x) => { const on = x.dataset.cl === s.cl; x.classList.toggle("on", on); if (on) x.setAttribute("aria-current", "step"); else x.removeAttribute("aria-current"); });
      mapBox.querySelectorAll(".xq-in").forEach((x) => x.classList.toggle("on", x.dataset.cl === s.cl));
      chips.forEach((c) => { const on = S.at >= c.from && S.at <= c.to; c.el.classList.toggle("on", on); c.el.classList.toggle("was", S.at > c.to); if (on) { c.el.setAttribute("aria-current", "step"); const a = strip.getBoundingClientRect(), q = c.el.getBoundingClientRect(); if (q.left < a.left + 8 || q.right > a.right - 8) strip.scrollBy({ left: q.left - a.left - a.width / 3, behavior: calm() ? "auto" : "smooth" }); } else c.el.removeAttribute("aria-current"); });
      const max = no || 0;
      thread.querySelectorAll("path").forEach((p) => { const k = +p.dataset.n; p.classList.toggle("was", k < max); p.classList.toggle("on", k === max - 1); });
      feet(s);
    }

    // Сахна астындағы батырмалар: жасырын бағандар мен ішкі сұраулар
    function feet(s) {
      const all = h("button.wx-chip.xq-more", { type: "button", "aria-pressed": S.all, hidden: !(V.hid || S.all), onclick: () => { S.all = !S.all; paint(S.at, true); } }, S.all ? "Қажет бағандар ғана" : `Тағы ${V.hid} баған`);
      const inner = s.sc === undefined ? R.inner : (R.scopes[s.sc] || {}).inner || [], ids = new Set([s.inner, s.src && s.src.inner, ...((s.say.subs || []).map((x) => x.id))].filter((x) => x !== undefined)), list1 = [...ids].map((i) => inner[i]).filter((x) => x && !x.shown);
      const open = list1.map((x) => {
        const free = x.refs && !x.refs.length || !x.refs && ["cte", "rec", "from", "view", "part"].includes(x.kind), t = x.kind === "cte" || x.kind === "rec" || x.kind === "view" ? x.name : x.kind === "part" ? x.name || "бұл сұрау" : "ішкі сұрау";
        if (free) return h("button.wx-chip.xq-sub", { type: "button", onclick: () => o.enter(x, null, t) }, h("span", { "aria-hidden": "true" }, "⤵ "), x.kind === "part" ? `${t} қалай шықты` : `${t}: ішіне кіру`);
        if (!x.refs) return null;
        const v = refValues(s, x.id);
        return v ? h("button.wx-chip.xq-sub", { type: "button", onclick: () => o.enter(x, v.vals, `ішкі сұрау, ${v.t}`) }, h("span", { "aria-hidden": "true" }, "⤵ "), `Ішкі сұрау осы жол үшін (${v.t})`) : h("span.xq-hint", null, "Ішкі сұрау әр жол үшін қайта орындалады. Жолды бассаң, сол жолға арналғаны ашылады.");
      });
      const hint = !S.sel && !open.length && s.say.k !== "select" ? h("span.xq-hint", null, "Жолды бас: ол қайдан келді, қайда кетті.") : null;
      const cutRows = rowsOf(s).length < (s.rel ? s.rel.n : 0) ? h("span.xq-hint", null, `${sp(s.rel.n)} жолдың ${rowsOf(s).length}-ы көрсетілді, сандар толық.`) : null;
      foot.replaceChildren(...[all, ...open, cutRows || hint].filter(Boolean));
    }
    function refValues(s, id) {
      if (!S.sets) return null;
      const refs = s.sc === undefined ? R.refs : (R.scopes[s.sc] || {}).refs, r = (refs || []).find((x) => x.id === id), item = (s.sc === undefined ? R.inner : R.scopes[s.sc].inner)[id];
      const k = [...S.sets[S.at]][0];
      if (!r || k === undefined) return null;
      const vals = r.of[s.sc === undefined ? k : k.replace(/^n\d+:/, "")];
      return vals ? { vals, t: item.refs.map((q, i) => `${q.t} = ${lit1(vals[i])}`).filter((x, i, a) => a.indexOf(x) === i).join(", ") } : null;
    }

    // Белгіленген жол: барлық қадамда өз тегімен бірге көрінеді
    function light(scroll) {
      const set = S.sets && S.sets[S.at], s = R.steps[S.at];
      let first = null, tab = null;
      const near = new Set();
      if (set && set.size === 1) { const r = rowsOf(s).find((x) => set.has(x.k)); if (r && r.fr) r.fr.forEach((k) => near.add(k)); }
      V.el.classList.toggle("has-sel", !!(set && set.size));
      V.rows.forEach((r, k) => { const on = !!(set && set.has(k)), bt = r.tr.querySelector(".xq-b"); r.tr.classList.toggle("is-me", on); r.tr.classList.toggle("in-frame", near.has(k)); if (bt) { bt.setAttribute("aria-pressed", on); bt.tabIndex = -1; if (!tab) tab = bt; if (on && !first) { first = r.tr; tab = bt; } } });
      if (tab) tab.tabIndex = 0;
      V.el.querySelectorAll(".xq-links path").forEach((p) => p.classList.toggle("on", !!(set && (set.has(p.dataset.a) || set.has(p.dataset.b)))));
      if (first && scroll) { const a = V.el.getBoundingClientRect(), q = first.getBoundingClientRect(); if (q.top < a.top + 70 || q.bottom > a.bottom) V.el.scrollTop += q.top - a.top - a.height / 2; }
    }
    function choose(k) {
      const i = S.at;
      if (S.sel && S.sets[i].has(k) && S.sets[i].size === 1) { S.sel = S.sets = null; } else { S.sel = { i, k }; S.sets = lineage(R, i, k); }
      light(false);
      traceCard();
      feet(R.steps[S.at]);
    }
    function traceCard() {
      card.hidden = !S.sel;
      if (!S.sel) return;
      const s = R.steps[S.sel.i], r = rowsOf(s).find((x) => x.k === S.sel.k), cs = s.view === "pair" ? (s.left.rows.includes(r) ? s.left.cols : s.right.cols) : colsOf(s);
      const T = trail(R, S.sets, S.sel.i), lost = T.find((x) => x.cls === "no" && /қалды|тастады|тасталды/.test(x.t));
      const calcs = (r.parts || []).map((p) => { const c = calc(p); return c ? h("p.xq-calc", { html: `${sql(p.t)} = ${esc(c)} = <b>${cell(r.v[s.rel.cols.findIndex((x) => x.h === p.t)])}</b>` }) : null; });
      card.replaceChildren(h("div.xq-cardh", null, h("h4", null, "Жолдың ізі"), h("button.wx-ib", { type: "button", "aria-label": "Жолдың ізін жабу", title: "Жабу", html: icon("close"), onclick: () => { S.sel = S.sets = null; light(false); traceCard(); feet(R.steps[S.at]); } })),
        h("dl.xq-vals", null, ...cs.map((c, j) => [c, r.v[j]]).filter(([c]) => c.used !== false).slice(0, 14).map(([c, v]) => h("div", null, h("dt", null, short(c.h, 30)), h("dd", { html: typeof v === "number" ? esc(String(v)) : cell(v) })))),
        ...calcs, lost ? h("p.xq-lost", { html: `<b>Неге нәтижеде жоқ?</b> ${lost.t}` }) : null,
        h("ol.xq-trail", null, ...T.map((x) => { const st = R.steps[x.j], no = noOf.get(st.cl); return h("li" + (x.cls ? "." + x.cls : ""), null, h("button", { type: "button", onclick: () => go(x.j, "user"), html: `<span class="xq-h">${no ? `<i class="xq-no">${no}</i>` : ""}<b>${esc(nameOf(st))}</b></span> <span>${x.t}</span>` })); })));
    }
    const rowAt = (e) => e.target.closest && e.target.closest("tr[data-k]");
    stage.addEventListener("click", (e) => { const tr = rowAt(e); if (tr && !String(getSelection())) { time.stop(); choose(tr.dataset.k); } });
    stage.addEventListener("keydown", (e) => {   // жолдардың арасында жоғары-төмен
      const bt = e.target.closest(".xq-b"), d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!bt) return;
      if (e.key === " " || e.key === "Enter") { e.stopPropagation(); return; }
      if (!d) return;
      e.preventDefault();
      const all = [...V.el.querySelectorAll(".xq-b")], x = all[all.indexOf(bt) + d];
      if (x) { bt.tabIndex = -1; x.tabIndex = 0; x.focus({ preventScroll: false }); }
    });
    stage.addEventListener("pointerover", (e) => { if (e.pointerType === "touch" || !V || !V.links) return; const tr = rowAt(e), k = tr && tr.dataset.k; V.el.classList.toggle("has-hover", !!k); V.el.querySelectorAll(".xq-links path").forEach((p) => p.classList.toggle("hot", !!k && (p.dataset.a === k || p.dataset.b === k))); });

    /** Орындалу ретінің жібі: 1 -> 2 -> 3 … нөмірлерді қосады. */
    function wire() {
      const pts = new Map(), q = thread.parentNode.getBoundingClientRect();
      if (!q.width) return;
      items.forEach((x) => { const c = x.dataset.cl && noOf.get(x.dataset.cl), i = x.querySelector(".xq-no"); if (c && i) { const r = i.getBoundingClientRect(); pts.set(c, { x: r.left - q.left + r.width / 2, y: r.top - q.top + r.height / 2 }); } });
      mapBox.querySelectorAll(".xq-in .xq-no").forEach((i) => { const r = i.getBoundingClientRect(); pts.set(+i.textContent, { x: r.left - q.left + r.width / 2, y: r.top - q.top + r.height / 2, in: true }); });
      const keys = [...pts.keys()].sort((a, c) => a - c);
      let out = "";
      for (let i = 0; i < keys.length - 1; i++) {
        const a = pts.get(keys[i]), c = pts.get(keys[i + 1]);
        if (a.in || c.in) { out += `<path data-n="${keys[i]}" d="M${a.x} ${a.y}C${a.x} ${(a.y + c.y) / 2} ${c.x} ${(a.y + c.y) / 2} ${c.x} ${c.y}"/>`; continue; }
        const near = c.y > a.y && ![...pts.values()].some((p) => p.y > a.y + 2 && p.y < c.y - 2 && !p.in), bend = near ? 0 : Math.min(20, 9 + Math.abs(c.y - a.y) * 0.07);
        out += `<path data-n="${keys[i]}" d="M${a.x} ${a.y}C${a.x - bend * 1.33} ${a.y} ${a.x - bend * 1.33} ${c.y} ${c.x} ${c.y}"/>`;
      }
      thread.innerHTML = out;
      if (S.at >= 0) words();
    }
    const fit = (wide) => { S.wide = wide; el.classList.toggle("is-wide", wide); size(); wire(); if (V && V.links) V.links(); if (V) V.el.classList.toggle("is-over", V.el.scrollWidth > V.el.clientWidth + 2); };
    return {
      el, get at() { return S.at; }, fit, go,
      start() { fit(o.wide); const j = Math.min(o.step || 0, n - 1); if (j) time.go(j); paint(j); }, focus: () => stage.focus,
      destroy() { dead = true; if (stop) stop(); time.destroy(); say1.destroy(); },
    };
  }

  // ---------- «Индекс»: бір іздеу екі тәсілмен, файлдың нағыз беттерімен ----------
  const PLAN = [
    [/^SEARCH .* USING AUTOMATIC/, "SQLite осы сұрауға ғана уақытша индекс құрып алды. Тұрақты индекс болса, оны әр жолы қайта құрмас еді."],
    [/^SEARCH .* USING INTEGER PRIMARY KEY/, "Кестенің өзі id ретімен тұрған ағаш, сондықтан id бойынша іздеуге бөлек индекс керек емес."],
    [/^SEARCH .* USING COVERING INDEX/, "Индекстен бірден табады. Керек мәннің бәрі индексте бар, кестеге бармайды."],
    [/^SEARCH .* USING INDEX/, "Индекстен бірден табады, сосын кестенің сай келген жолдарын ғана оқиды."],
    [/^SCAN .* USING COVERING INDEX/, "Индексті басынан аяғына дейін оқиды: кестеден жұқа, бірақ бәрібір толық қарау."],
    [/^SCAN .* USING INDEX/, "Кестені индекстің ретімен толық қарайды."],
    [/^SCAN/, "Кестені басынан аяғына дейін қарайды."],
    [/^USE TEMP B-TREE FOR (.+)/, (m) => `${m[1]} үшін жолдарды уақытша ағашқа салып реттейді.`],
    [/^BLOOM FILTER/, "Сай келмейтін жолдарды алдын ала елейтін қосымша сүзгі."],
    [/CORRELATED/, "Ішкі сұрау әр жол үшін қайта орындалады."], [/SUBQUERY/, "Ішкі сұрау бір-ақ рет орындалады."],
    [/^(MATERIALIZE|CO-ROUTINE)/, "Ішкі сұраудың жолдарын дайындап алады."], [/^MULTI-INDEX OR/, "OR-дың әр бөлігін бөлек іздейді."], [/^(COMPOUND|LEFT-MOST|UNION|INTERSECT|EXCEPT|MERGE)/, "Бірнеше сұраудың нәтижесін қосады."],
  ];
  const planLine = (x) => { const r = PLAN.find((q) => q[0].test(x.t)); return h("li", null, h("code.xq-c", null, x.t), r ? h("span", null, typeof r[1] === "function" ? r[1](r[0].exec(x.t)) : r[1]) : null); };
  const BLOCK = {
    fn: (t) => `${sql(t)} шартында баған есептің ішінде тұр. Индекс бағанның өз мәнін сақтайды, есептелген мәнін емес, сондықтан пайдасы жоқ.`,
    like: (t) => (/like\s+'[^%_']/i.test(t) ? `${sql(t)} шартында LIKE латын әрпінің бас-кішісін ажыратпайды, ал индекс ажыратады. Сондықтан SQLite оны қолданбайды.` : `${sql(t)} шартында мәтіннің басы белгісіз. Индекс алфавит ретімен тұрады, ал біз ортасынан іздеп тұрмыз.`),
    not: (t) => `${sql(t)} шарты біреуінен басқаның бәрін сұрайды. Керек жол көп болғандықтан, SQLite кестені толық қарайды.`,
    or: (t) => `${sql(t)} ішінде OR бар: бір индекс оның екі жағына бірдей көмектесе алмайды.`,
  };
  function indexTab(o) {
    const el = h("div.xq-ix"), S = { cfg: null, grow: 100, D: null, turn: 0 };
    let time = null, say1 = null;
    const drop = () => { if (time) time.destroy(); if (say1) say1.destroy(); time = say1 = null; };
    async function load() {
      const my = ++S.turn;
      el.setAttribute("aria-busy", "true");
      let D;
      try { D = (await o.ask({ op: "index", o: { ...(S.cfg || {}), grow: S.grow } })).r; } catch (e) { if (my === S.turn) { drop(); el.replaceChildren(o.fail(e, load)); } return; }
      if (my !== S.turn) return;
      el.removeAttribute("aria-busy");
      drop();
      if (!D.ok) { el.replaceChildren(h("p.wx-none", null, D.why === "norowid" ? "Бұл кестенің жолдары бөлек нөмірленбейді (WITHOUT ROWID), сондықтан оның беттерін көрсете алмаймын." : D.why === "kind" ? "Индексті көрсету үшін SELECT, UPDATE не DELETE керек." : D.error ? "Сұрауда қате бар. Алдымен «Қадамдар» қойындысындағы қатені түзет." : "Іздейтін жол жоқ: кесте бос.")); return; }
      S.D = D;
      draw(D);
    }
    function draw(D) {
      const at = D.at, blocked = !!at.blocked, name = D.pk ? "id бойынша" : blocked ? "Индекс қойсақ та" : "Индекспен";
      const chips = D.list.slice(0, 6).map((x) => h("button.wx-chip", { type: "button", "aria-pressed": x.t === at.t && x.c === at.c && x.text === at.text, onclick: () => { S.cfg = pickOf(x); load(); } }, h("code.wx-hl", { html: X.highlight(short(x.text, 40), "sql") })));
      const sel = (lab, vals, cur, fn) => h("label.xq-sel", null, h("span", null, lab), h("select", { onchange: (e) => fn(+e.target.value) }, ...vals.map((v, i) => h("option", { value: i, selected: v === cur }, short(plain(v), 26)))));
      const tb = D.tables.find((x) => x.t === at.t), own = h("div.xq-own", null, sel("Кесте", D.tables.map((x) => x.t), at.t, (i) => { const t = D.tables[i]; S.cfg = { t: t.t, c: t.cols[1] || t.cols[0] }; load(); }), sel("Баған", tb.cols, at.c, (i) => { S.cfg = { t: at.t, c: tb.cols[i] }; load(); }), D.vals.length ? sel("Мән", D.vals, at.v, (i) => { S.cfg = { t: at.t, c: at.c, op: "=", v: D.vals[i] }; load(); }) : null);
      const sizes = [1, 10, 100].filter((g) => g < D.max).concat(D.max > 100 ? [Math.min(500, D.max)] : [D.max]).filter((g, i, a) => a.indexOf(g) === i);
      const grow = h("div.xq-grow", { role: "radiogroup", "aria-label": "Кесте көлемі" }, h("span", null, "Кесте көлемі"), ...sizes.map((g) => h("button.wx-chip", { type: "button", role: "radio", "aria-checked": g === D.grow, "aria-pressed": g === D.grow, onclick: () => { S.grow = g; load(); } }, `×${g}`)));
      const pages = new Map(D.tab.pages.map((x) => [x.no, x])), good = new Map(D.good), ord = [...D.tab.pages].sort((a, c) => a.no - c.no), small = ord.length > 220;
      const wall = () => { const m = new Map(), w = h("div.xq-wall" + (small ? ".sm" : ""), { role: "img", "aria-label": `${D.at.t} кестесінің ${ord.length} беті` }); ord.forEach((x) => { const i = h("i" + (x.leaf ? "" : ".in") + (good.has(x.no) ? ".hit" : ""), { "data-p": x.no }); m.set(x.no, i); w.append(i); }); return [w, m]; };
      const [w0, m0] = wall(), [w1, m1] = wall(), count = () => h("p.xq-cnt"), c0 = count(), c1 = count(), info = h("p.xq-hint", { "aria-live": "polite" }, "Әр шаршы - файлдың 512 байттық бір беті. Жиегі барлары - жолдарға апаратын аралық беттер.");
      const steps1 = blocked ? D.tab.order.map((p) => ({ tree: "t", p })) : (D.walk || []).filter((x) => !x.again || x.last), path = h("ol.xq-path"), n = Math.max(D.tab.order.length, steps1.length) + 1;
      const tellPage = (e) => { const p = e.target.dataset && pages.get(+e.target.dataset.p); if (p) info.textContent = p.leaf ? `${p.no}-бет: ${p.n} жол, нөмірлері ${p.cells[0][0]} - ${p.cells[p.cells.length - 1][0]}${good.has(p.no) ? `. Шартқа сай ${good.get(p.no)} жол осында` : ""}.` : `${p.no}-бет: аралық бет, ${p.kids.length} бетке жол сілтейді.`; };
      [w0, w1].forEach((w) => w.addEventListener("click", tellPage));
      const sayBox = h("div"), timeBox = h("div.xq-time"), foot0 = h("p.xq-end"), foot1 = h("p.xq-end");
      const intro = blocked ? BLOCK[at.blocked](at.text) : `${nm(at.t)} кестесінде ${b(D.n)} жол бар${D.grow > 1 ? ` (бастапқы дерек ${b(D.grow)} есе көбейтілді)` : ""}. ${sql(D.q.replace(/^.* WHERE /, ""))} шартына ${b(D.hits)} жол сай. Ойнатып көр: екі тәсіл қатар жүреді.`;
      el.replaceChildren(h("div.xq-ctl", null, chips.length ? h("div.xq-cands", { role: "group", "aria-label": "Сұраудағы шарттар" }, ...chips) : null, h("details.xq-det", { open: at.how === "own" || !chips.length }, h("summary", null, "Өзім таңдаймын"), own), grow), sayBox,
        h("div.xq-race", null,
          h("section.xq-lane", { "aria-label": "Индекссіз" }, h("h4", null, D.pk ? "Толық қарау" : "Индекссіз"), c0, w0, foot0),
          h("section.xq-lane.ix", { "aria-label": name }, h("h4", null, name), c1, w1, foot1)),
        timeBox, blocked ? null : h("section.xq-pathb", { "aria-label": "Іздеу жолы" }, h("h4", null, D.pk ? "Ағаштағы жол" : "Индекс ағашындағы жол"), path), info, plans(D));
      say1 = X.say(sayBox);
      say1(intro, true);
      const leafRows = (p) => { const x = pages.get(p); return x && x.leaf ? x.n : 0; }, sums = D.tab.order.reduce((a, p) => { a.push(a[a.length - 1] + leafRows(p)); return a; }, [0]);
      const seen1 = steps1.reduce((a, x) => { a.push(a[a.length - 1] + (blocked ? leafRows(x.p) : x.last || x.id !== undefined ? 1 : 0)); return a; }, [0]), read1 = steps1.reduce((a, x) => { const l = a[a.length - 1]; a.push(l + (x.again ? 0 : 1)); return a; }, [0]);
      const cards = blocked ? [] : pathCards(D, steps1);
      cards.forEach((x) => path.append(x.el));
      const cnt = (r, all, s) => `оқылған бет ${b(r)} / ${sp(all)}, қаралған жол ${b(s)}`;
      let was = 0;
      const show = (i) => {
        const paintTo = (m, seq, cls) => { for (let j = Math.min(was, i); j < Math.max(was, i) && j < seq.length; j++) { const x = m.get(seq[j]); if (x) x.classList.toggle(cls, j < i); } const h1 = m.get(seq[i - 1]); m.forEach((x) => x.classList.remove("now")); if (h1 && i <= seq.length) h1.classList.add("now"); };
        paintTo(m0, D.tab.order, "lit");
        steps1.forEach((x, j) => { if (x.tree === "t" && m1.has(x.p) && j < i) m1.get(x.p).classList.add("lit"); });
        if (i < was) { m1.forEach((x) => x.classList.remove("lit")); steps1.slice(0, i).forEach((x) => { if (x.tree === "t" && m1.has(x.p)) m1.get(x.p).classList.add("lit"); }); }
        const a = Math.min(i, D.tab.order.length), z = Math.min(i, steps1.length);
        c0.innerHTML = cnt(a, D.tab.pages.length, sums[a]);
        c1.innerHTML = cnt(read1[z], blocked ? D.tab.pages.length : D.tab.pages.length + (D.ix ? D.ix.pages.length : 0), seen1[z]);
        const end0 = a === D.tab.order.length, end1 = z === steps1.length && i > 0;
        foot0.innerHTML = end0 ? `✓ Бітті. ${sp(D.n)} жолдың бәрі қаралды.` : "";
        foot1.innerHTML = end1 ? (blocked ? "✓ Бітті. Индекс қолданылмады, жұмыс сол күйі қалды." : `✓ Табылды: ${sp(D.hits)} жол.`) : "";
        cards.forEach((x) => { const on = x.at < i; x.el.classList.toggle("on", on); x.el.classList.toggle("now", x.at === i - 1); });
        if (end0 && end1) { const f = blocked ? 1 : D.read0 / Math.max(1, D.read1); say1(blocked ? intro : `${D.pk ? "Ағаш бойынша" : "Индекспен"} ${b(D.read1)} бет оқылды, толық қарауда ${b(D.read0)} бет. ${f >= 1.5 ? `${b(String(f >= 10 ? Math.round(f) : f.toFixed(1)).replace(".", ","))} есе аз.` : "Айырма аз: шартқа кестенің көп жолы сай, сондықтан индекс те оның беттерін түгел дерлік ашады."}${D.times ? ` JOIN бұл іздеуді ${b(D.times)} рет қайталайды: ${b(D.times * D.read0)} бет пен ${b(D.times * D.read1)} бет.` : ""}`, true); } else if (was && !i) say1(intro, true);
        was = i;
      };
      time = X.timeline(timeBox, { n, at: 0, wait: () => Math.max(24, Math.min(520, 6500 / n)), on: show, label: (i) => `${i} бет оқылды`, keys: o.keys, marks: steps1.length < n - 1 ? [{ i: steps1.length, t: "Индекспен іздеу бітті", cls: "ok" }] : [] });
      show(0);
    }
    const pickOf = (x) => ({ t: x.t, c: x.c, al: x.al, op: x.op, v: x.v, w: x.w, how: x.how, other: x.other, text: x.text, blocked: x.blocked });
    function plans(D) {
      const same1 = (a, c) => a.map((x) => x.t).join() === c.map((x) => x.t).join(), box = (t, l) => h("div.xq-plan", null, h("h5", null, t), h("ul", null, ...l.map(planLine)));
      const out = h("section.xq-plans", { "aria-label": "SQLite жоспары" }, h("h4", null, "SQLite-тың өз жоспары (EXPLAIN QUERY PLAN)"), h("div.xq-two", null, box(D.pk ? "Осы іздеу" : "Индекссіз", D.plan0), D.pk ? null : box("Индекспен", D.plan1)));
      if (D.mine0 && D.mine0.length) { const s = same1(D.mine0, D.mine1); out.append(h("h4", null, "Сенің сұрауың толығымен"), h("div.xq-two", null, box(s ? "Индекс қойсақ та, қоймасақ та" : "Қазір", D.mine0), s ? null : box(`${D.at.t}(${D.at.c}) индексі болса`, D.mine1))); if (s && !D.pk) out.append(h("p.xq-hint", null, "Бұл индекс дәл осы сұрауға әсер етпейді.")); }
      if (D.at && !D.at.blocked && !D.pk) out.append(h("p.xq-make", { html: `Индексті құратын нұсқау: ${sql(`CREATE INDEX ${D.at.t}_${D.at.c} ON ${D.at.t} (${D.at.c})`)}` }));
      if (D.seen1 !== undefined && !D.at.blocked) out.append(h("p.xq-hint", null, `Тексеру: SQLite-тың өзі қараған жолды санадық, индекссіз ${sp(D.seen0)}, ${D.pk ? "id бойынша" : "индекспен"} ${sp(D.seen1)}.`));
      return out;
    }
    /** Іздеу жолының беттері: алғашқы сегізі, әрқайсысында іздеген орнының айналасы. */
    function pathCards(D, steps) {
      const ix = new Map((D.ix ? D.ix.pages : []).map((x) => [x.no, x])), tab = new Map(D.tab.pages.map((x) => [x.no, x])), out = [], hitIds = new Set((D.walk || []).filter((x) => x.id !== undefined).map((x) => x.id));
      steps.forEach((s, j) => {
        if (s.again && !s.last) return;
        if (out.length === 8) { out.push({ at: j, el: h("li.xq-pg.more", null, `Қалған ${sp(new Set(steps.slice(j).map((x) => x.id)).size)} жол үшін де кестенің беттері осылай ашылады.`) }); return; }
        if (out.length > 8) return;
        const isI = s.tree === "i", p = (isI ? ix : tab).get(s.p);
        if (!p) return;
        const depth = isI ? D.ix.depth : D.tab.depth, role = p.lvl === 0 && depth > 1 ? "түбір" : p.leaf ? "жапырақ" : "аралық бет";
        let i = isI ? s.i : p.cells.findIndex((c) => (s.id === undefined ? false : p.leaf ? c[0] === s.id : s.id <= c[0]));
        if (i < 0) i = p.cells.length;
        const a = Math.max(0, Math.min(i - 2, p.cells.length - 5)), z = Math.min(p.cells.length, a + 5), cells = [];
        if (a > 0) cells.push(h("span.dots", null, "…"));
        for (let k = a; k < z; k++) {
          if (!p.leaf && k === i) cells.push(h("span.gate", { title: "осы аралыққа түседі" }, "▼"));
          const c = p.cells[k], hit = p.leaf && (isI ? hitIds.has(c[1]) : c[0] === s.id);
          cells.push(h("span.cell" + (hit ? ".hit" : ""), null, isI ? [short(plain(c[0]), 14), p.leaf ? h("small", null, "→ " + c[1]) : null] : `№${c[0]}`));
        }
        if (!p.leaf && i >= z) cells.push(h("span.gate", { title: "осы аралыққа түседі" }, "▼"));
        if (z < p.cells.length) cells.push(h("span.dots", null, "…"));
        out.push({ at: j, el: h("li.xq-pg" + (isI ? ".i" : ".t"), null, h("span.xq-pgt", null, h("b", null, isI ? "Индекс" : "Кесте"), ` ${role}, ${p.no}-бет`), h("span.xq-cells", null, ...cells)) });
      });
      return out;
    }
    return { el, load, reset() { S.cfg = null; S.D = null; }, get ready() { return !!S.D; }, destroy: () => { S.turn++; drop(); } };
  }

  // ---------- «Кестелер»: құрылымы, байланысы, жолдары ----------
  function tableCard(t, o = {}) {
    const rows = t.rows.map((v, i) => h("tr", null, h("td.xq-mk", null, String(i + 1)), ...v.map((x) => h("td" + (typeof x === "number" ? ".num" : ""), { html: cell(x) }))));
    return h("details.xq-tab" + (o.fresh ? ".fresh" : ""), { open: o.open }, h("summary", null, h("b", null, t.name), ` ${sp(t.n)} жол`, o.fresh ? h("em", null, "жаңа кесте") : null),
      h("ul.xq-cols", null, ...t.cols.map((c) => h("li", null, c.pk ? h("i.xq-key", { title: "бастапқы кілт", "aria-label": "бастапқы кілт" }, "◆") : null, h("b", null, c.h), h("small", null, ` ${c.type || "түрі жоқ"}${c.need ? " NOT NULL" : ""}`), c.fk ? h("small.fk", null, ` → ${c.fk}`) : null))),
      h("div.xq-view.flat", { tabindex: 0, role: "region", "aria-label": `${t.name} жолдары` }, h("table.xq-t", null, h("thead", null, h("tr", null, h("td.xq-mk"), ...t.cols.map((c, j) => h("th" + (typeof (t.rows[0] || [])[j] === "number" ? ".num" : ""), { scope: "col" }, c.h)))), h("tbody", null, ...rows, t.n > t.rows.length ? h("tr.xq-gap", null, h("td", { colspan: t.cols.length + 1 }, h("div.xq-stick", null, `⋯ тағы ${sp(t.n - t.rows.length)} жол`))) : null))));
  }
  /** Бөлінбеген сұраудың нәтижесі: жай кесте. */
  function plainTable(res) {
    if (!res || !res.cols.length) return null;
    return h("div.xq-view.flat.big", { tabindex: 0, role: "region", "aria-label": "Нәтиже" }, h("table.xq-t", null, h("thead", null, h("tr", null, h("td.xq-mk"), ...res.cols.map((c) => h("th", { scope: "col" }, c)))),
      h("tbody", null, ...res.rows.slice(0, 200).map((v, i) => h("tr", null, h("td.xq-mk", null, String(i + 1)), ...v.map((x) => h("td" + (typeof x === "number" ? ".num" : ""), { html: cell(x) })))), res.n > 200 ? h("tr.xq-gap", null, h("td", { colspan: res.cols.length + 1 }, h("div.xq-stick", null, `⋯ тағы ${res.more ? "көп" : sp(res.n - 200)} жол`))) : null)));
  }

  // ---------- Модуль ----------
  const TABS = [["steps", "Қадамдар"], ["index", "Индекс"], ["tables", "Кестелер"]];
  const textOf = (p) => { const f = p.files.filter((x) => /\.sql$/i.test(x.n)); return (f.length ? f : p.files).map((x) => x.s || "").join("\n"); };
  function mount(box, p) {
    const E = engine(), root = h("div.xq"), S = { p, text: textOf(p), script: "", at: -1, list: [], turn: 0, stack: [], tab: "steps", R: null, seen: {} };
    const own = !p.db && !p.lab && PRESETS.find((x) => x.sql === S.text);
    if (own && own.tab) S.tab = own.tab;
    const id = X.uid("xq"), tabs = TABS.map(([k, t]) => h("button.wx-tab", { type: "button", role: "tab", id: `${id}-t-${k}`, "aria-controls": `${id}-${k}`, "aria-selected": "false", tabindex: -1, onclick: () => open(k) }, t));
    const bar = h("div.wx-tabs.xq-tabs", { role: "tablist", "aria-label": "Сұрау рентгені" }, ...tabs), choose = h("select.xq-stmt", { "aria-label": "Қай нұсқау", hidden: true, onchange: () => { S.at = +choose.value; S.stack = []; run(); } });
    const pane = Object.fromEntries(TABS.map(([k]) => [k, h("div.xq-pane", { role: "tabpanel", id: `${id}-${k}`, "aria-labelledby": `${id}-t-${k}`, hidden: true })]));
    root.append(h("div.xq-bar", null, bar, choose), ...Object.values(pane));
    box.append(root);
    let P = null, wide = (box.clientWidth || innerWidth) >= 860, busy = 0;
    const call = async (m) => E.ask({ script: S.script, text: S.text, at: S.at, ...m });
    const fail = (e, again) => {
      const slow = e && e.message === "slow", load = e && e.message === "load";
      return h("div.xq-fail", { role: "alert" }, h("p", null, slow ? "Сұрау алты секундта бітпеді, сондықтан тоқтатылды. WITH RECURSIVE болса, тоқтайтын шарты бар ма? JOIN болса, ON шарты жазылған ба?" : load ? "Дерекқор жүктелмеді. Интернетті тексеріп, қайта басып көр." : "Рентген бұл сұрауды өңдей алмады."), h("button.wx-btn", { type: "button", onclick: again }, "Қайталау"));
    };
    const ix = indexTab({ ask: call, fail, keys: root });
    pane.index.append(ix.el);
    bar.addEventListener("keydown", (e) => { const i = TABS.findIndex(([k]) => k === S.tab), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const k = TABS[(i + d + TABS.length) % TABS.length][0]; open(k); tabs[TABS.findIndex((x) => x[0] === k)].focus(); });

    function open(k) {
      S.tab = k;
      TABS.forEach(([x], i) => { const on = x === k; tabs[i].setAttribute("aria-selected", on); tabs[i].tabIndex = on ? 0 : -1; pane[x].hidden = !on; });
      if (k === "steps" && P) P.fit(wide);
      if (k === "index" && S.ready && !S.seen.index) { S.seen.index = true; ix.load(); }
      if (k === "tables" && S.ready && !S.seen.tables) { S.seen.tables = true; showTables(); }
    }
    async function showTables() {
      const my = S.turn;
      pane.tables.replaceChildren(h("p.wx-load", { role: "status" }, "Кестелер оқылып жатыр…"));
      try {
        const { r } = await call({ op: "tables" });
        if (my !== S.turn) return;
        const used = new Set((S.R && S.R.src || []).map((x) => x.name));
        pane.tables.replaceChildren(...(r.list || []).map((t, i) => tableCard(t, { open: used.size ? used.has(t.name) : i === 0 })), ...(r.other || []).map((x) => h("p.xq-hint", { html: `${{ view: "Көрініс", index: "Индекс", trigger: "Триггер" }[x.type]} ${nm(x.name)}: ${sql(short(x.sql, 160))}` })));
        if (!(r.list || []).length) pane.tables.replaceChildren(h("p.wx-none", null, "Бұл дерекқорда әзірге кесте жоқ."));
      } catch (e) { if (my === S.turn) pane.tables.replaceChildren(fail(e, showTables)); }
    }

    // Сұрауды орындау
    async function run(keep) {
      const my = ++S.turn, wait = setTimeout(() => { if (my === S.turn && !P) pane.steps.replaceChildren(h("p.wx-load", { role: "status" }, "Сұрау орындалып жатыр…")); }, 250);
      root.setAttribute("aria-busy", "true");
      S.seen = {};
      try {
        S.script = await scriptOf(S.p);
        const x = await call({ op: "run" });
        if (my !== S.turn) return;
        S.list = x.list;
        S.at = x.at;
        S.R = x.r;
        S.ready = true;
        choose.hidden = S.list.length < 2;
        choose.replaceChildren(...S.list.map((q, i) => h("option", { value: i, selected: i === S.at }, `${i + 1}. ${short(S.text.slice(q.s, q.e), 44)}`)));
        S.stack = [{ R: x.r, t: "Негізгі сұрау" }];
        await draw(keep);
        ix.reset();
        open(S.tab);
      } catch (e) { if (my === S.turn) { dropPlayer(); console.warn(e); pane.steps.replaceChildren(fail(e, () => run())); S.ready = false; open("steps"); } } finally { clearTimeout(wait); if (my === S.turn) root.removeAttribute("aria-busy"); }
    }
    const dropPlayer = () => { if (P) { P.destroy(); P = null; } };
    const crumbs = () => (S.stack.length < 2 ? null : h("nav.xq-crumbs", { "aria-label": "Қай сұрау" }, ...S.stack.map((x, i) => (i === S.stack.length - 1 ? h("b", { "aria-current": "true" }, x.t) : h("button.wx-chip", { type: "button", onclick: () => { S.stack.length = i + 1; draw(); } }, "‹ " + x.t)))));
    async function draw(keep) {
      const top = S.stack[S.stack.length - 1], R = top.R, my = S.turn;
      dropPlayer();
      if (R.error && !(R.steps || []).length) { const t = await explain(R.error); if (my === S.turn) pane.steps.replaceChildren(...[crumbs(), errorBox(R, t)].filter(Boolean)); return; }
      if (R.why === "none") { pane.steps.replaceChildren(h("p.wx-none", null, "Сұрау әлі жазылмаған. Кодқа SELECT жазсаң, осы жерде оның қадамдары шығады.")); return; }
      if (R.why === "kind") { pane.steps.replaceChildren(shapeBox(R)); return; }
      if (!R.ok) { pane.steps.replaceChildren(...[crumbs(), h("div.xq-only", null, h("p.wx-say", null, `Бұл сұрауды кезеңдерге бөлмедім, сондықтан тек нәтижесі көрініп тұр: ${R.result ? (R.result.more ? "20 000-нан көп" : sp(R.result.n)) : 0} жол. ${whyNot(R)}`), codeBox(R.sql), plainTable(R.result))].filter(Boolean)); return; }
      let step = top.step || 0;
      if (keep) { const i = R.steps.findIndex((s) => s.cl === keep.cl && s.ph === keep.ph && s.say.k === keep.k); if (i >= 0) step = i; }
      P = player({ R, wide, step, keys: root, enter });
      pane.steps.replaceChildren(...[crumbs(), P.el].filter(Boolean));
      if (S.tab === "steps") pane.steps.hidden = false;
      P.start();
    }
    async function enter(item, vals, t) {
      if (busy) return;
      busy = 1;
      const top = S.stack[S.stack.length - 1], my = S.turn;
      top.step = P ? P.at : 0;
      try { const { r } = await call({ op: "inner", item, vals }); if (my !== S.turn) return; S.stack.push({ R: r, t: t || "ішкі сұрау" }); await draw(); const c = pane.steps.querySelector(".xq-crumbs button"); if (c) c.focus({ preventScroll: true }); } catch (e) { if (my === S.turn) { dropPlayer(); pane.steps.replaceChildren(fail(e, () => draw())); } } finally { busy = 0; }
    }
    const codeBox = (s) => h("pre.xq-code", null, h("code.wx-hl", { html: X.highlight(s, "sql") }));
    function errorBox(R, t) {
      const q = R.stop === undefined ? S.list[S.at] : S.list[R.stop], m = /near "([^"]+)"|no such (?:column|table|function): ([^\s:]+)|column named (\S+)|column name: (\S+)/.exec(R.error), word = m && (m[1] || m[2] || m[3] || m[4]).split(".").pop();
      const i = word ? R.sql.toLowerCase().lastIndexOf(word.toLowerCase()) : -1, line = q ? S.text.slice(0, q.s + Math.max(0, i)).split("\n").length : 1;
      const file = (S.p.files.find((f) => /\.sql$/i.test(f.n)) || S.p.files[0] || {}).n || FILE;
      return h("div.xq-only", null, h("div.wx-say.bad", { role: "alert" }, h("p", { html: `${R.stop === undefined ? "Сұрау орындалмады." : `${R.stop + 1}-нұсқауда қате шықты, сондықтан таңдалған нұсқауға жетпеді.`} SQLite былай дейді: <code class="xq-c">${esc(R.error)}</code>` }), t ? h("p", { html: ticks(t) }) : null),
        h("pre.xq-code", null, h("code.wx-hl", { html: i < 0 ? X.highlight(R.sql, "sql") : X.highlight(R.sql.slice(0, i), "sql") + `<mark class="xq-bad">${esc(R.sql.slice(i, i + word.length))}</mark>` + X.highlight(R.sql.slice(i + word.length), "sql") })),
        S.p.open ? h("button.wx-btn", { type: "button", onclick: () => S.p.open(file, line) }, "Кодты түзету") : null);
    }
    function shapeBox(R) {   // CREATE, DROP, ALTER, PRAGMA …: жолдарды сұрамайды
      const t = /^(CREATE|DROP|ALTER)$/.test(R.word) ? `${sql(R.word)} нұсқауы кестенің құрылымын өзгертеді, жолдарды іздемейді. Сондықтан кезеңдері жоқ.` : `${sql(R.word || "")} - қызмет нұсқауы, оның кезеңдері жоқ.`;
      return h("div.xq-only", null, h("p.wx-say", { html: t + (R.gone && R.gone.length ? ` Өшірілген кесте: ${R.gone.map(nm).join(", ")}.` : "") + (S.list.some((x) => x.word === "SELECT") ? " Қадамдарын көру үшін жоғарыдан SELECT нұсқауын таңда." : "") }), codeBox(R.sql), plainTable(R.result), ...(R.tables || []).map((x) => tableCard(x, { open: R.fresh.includes(x.name), fresh: R.fresh.includes(x.name) })));
    }

    let last = 0;
    const ro = new ResizeObserver(() => { const w = root.clientWidth; if (!w || w === last) return; last = w; wide = w >= 860; root.classList.toggle("is-wide", wide); if (P && S.tab === "steps") P.fit(wide); });
    ro.observe(root);
    root.classList.toggle("is-wide", wide);
    open(S.tab);
    run();
    return {
      update(q) {
        const t = textOf(q), same1 = t === S.text && q.db === S.p.db;
        S.p = q;
        if (same1 && S.ready) return;
        const s = P && S.stack.length === 1 && S.R && S.R.steps ? S.R.steps[P.at] : null;
        if (t !== S.text) S.at = -1;
        S.text = t;
        run(s ? { cl: s.cl, ph: s.ph, k: s.say.k } : null);
      },
      destroy() { S.turn++; ro.disconnect(); dropPlayer(); ix.destroy(); E.stop("gone"); root.remove(); },
      get state() { return { ...S, step: P ? P.at : -1 }; },
    };
  }

  X.add("query", { title: "Сұрау", can: (p) => p.kind === "sql" || p.files.some((f) => /\.sql$/i.test(f.n)), mount, presets: PRESETS.map(({ id, t, about, sql: s }) => ({ id, t, about, sql: s })) });
})();
