/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Тип рентгені»: код - TypeScript көргендей. Бес көрініс, бәрі оқушының өз кодынан есептеледі (ao-wx-type-core.js, ағын ішінде):
//   Атау типі (жазылмаған типтер кодта сұр болып шығады), Тарылу (тип арнасы), Жалпы тип (T қайдан келді), Неге сыймайды? (қай өрісте), Іске қосылғанда (не қалады).
// Бірінші бөлік таза мәтін: типтен қазақша сөйлем құрайды, node тестінде де осы қолданылады. Мәтіндегі `код` белгісін md() <code>-қа айналдырады.
(function () {
  "use strict";
  // ================================================================ 1. Сөйлемдер
  const q = (s) => "`" + s + "`";
  const or = (a, w = "не") => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + ` ${w} ` + a[a.length - 1]);
  /** React типтерінің ұзын аты: React.ChangeEvent<X, X> -> ChangeEvent<X>. */
  const tidy = (s) => String(s).replace(/\bReact\./g, "").replace(/\bJSX\.Element\b/g, "JSX.Element").replace(/ChangeEvent<([^<>]+), \1>/g, "ChangeEvent<$1>").replace(/(\w+Event)<([^<>]+), \1>/g, "$1<$2>").replace(/; \}/g, " }").replace(/\{ \}/g, "{}");
  /** Типтің қысқа жазылуы: код ішінде және белгілерде. */
  function short(R, i, max = 30) {
    const t = R.types[i];
    if (!t) return "";
    const s = tidy(t.s);
    if (s.length <= max) return s;
    if (t.k === "obj" && t.props && !t.n) { const n = `{ ${t.props.map((p) => p.n + (p.o ? "?" : "")).join(", ")} }`; return n.length <= max ? n : "{ … }"; }
    if (t.k === "arr") { const e = short(R, t.of[0], max - 2); return (/[ |&]/.test(e) && !/^\{.*\}$/.test(e) ? `(${e})` : e) + "[]"; }
    if (t.k === "tup") return `[${t.of.map((x) => short(R, x, 10)).join(", ")}]`.slice(0, max);
    if (t.k === "union") { const l = t.of.map((x) => short(R, x, 16)), a = l.join(" | "); return a.length <= max ? a : `${l[0]} | … (${l.length + (t.more || 0)})`; }
    if (t.k === "fn" && t.sig) { const g = t.sig[0]; return `(${g.ps.map((p) => p.n).join(", ")}) => ${short(R, g.r, 14)}`.slice(0, max + 8); }
    const m = /^([\w$.]+)</.exec(s);
    return m ? m[1] + "<…>" : s.slice(0, max - 1) + "…";
  }
  const KZ = {
    Promise: (a) => `уәде (${q("Promise")}): нәтижесі кейін келеді, ол - ${a[0]}. Оны ${q("await")} күтіп алады`,
    Map: (a) => `${q("Map")}: әр кілтке бір мән сәйкес қойма. Кілті - ${a[0]}, мәні - ${a[1]}`,
    Set: (a) => `${q("Set")}: қайталанбайтын мәндер жиыны. Әр мәні - ${a[0]}`,
    Date: () => `күн мен уақыт (${q("Date")})`,
    RegExp: () => `мәтін іздейтін үлгі (${q("RegExp")})`,
    Error: () => `қате объектісі (${q("Error")}): мәтіні ${q("message")} өрісінде`,
    Response: () => `сервердің жауабы (${q("Response")})`,
    Element: () => `JSX, яғни экранға шығатын бөлік`,
    RefObject: (a) => `ref: ${q("current")} өрісінде мән сақталады, ол - ${a[0]}. Мәні өзгерсе де, компонент қайта салынбайды`,
    NodeListOf: (a) => `беттен табылған элементтер тізімі, әрқайсысы - ${a[0]}`,
  };
  /** Қысқа атау: басқа сөйлемнің ішінде тұрады. */
  function brief(R, i, d = 0) {
    const t = R.types[i];
    if (!t) return q("…");
    if (t.al && !["any", "unknown"].includes(t.k)) return q(tidy(t.s).length < 34 ? tidy(t.s) : t.al);
    switch (t.k) {
      case "str": return "мәтін"; case "num": return "сан"; case "bool": return q("true") + " не " + q("false"); case "void": return "ештеңе";
      case "arr": { const e = R.types[t.of[0]]; return e && e.k === "str" && !e.al ? "мәтіндер массиві" : e && e.k === "num" && !e.al ? "сандар массиві" : `массив ${q(short(R, i, 34))}`; }
      case "tup": return `кортеж ${q(short(R, i, 34))}`;
      case "fn": return t.n ? q(short(R, i, 44)) : d ? "функция" : `функция ${q(short(R, i, 34))}`;
      case "obj": return t.n ? `${q(tidy(t.s).length < 46 ? tidy(t.s) : t.n)}` : t.props && t.props.length ? `объект ${q(short(R, i, 40))}` : q(tidy(t.s));
      case "union": if (t.of.every((x) => ["void", "undef"].includes((R.types[x] || {}).k))) return "ештеңе";
        return t.of.length <= 4 ? or(t.of.map((x) => brief(R, x, 1))) : q(short(R, i, 40));
      default: return q(short(R, i, 40));
    }
  }
  const cap = (s) => s.replace(/^[а-яәіңғүұқөһё]/, (c) => c.toUpperCase());
  const fields = (t, max = 6) => { const l = (t.props || []).map((p) => q(p.n)); return l.length > max ? l.slice(0, max).join(", ") + ` және тағы ${l.length - max + (t.more || 0)}` : or(l, "және"); };
  /** Типтің толық түсіндірмесі: «X - …» деген сөйлемнің жалғасы. */
  function what(R, i) {
    const t = R.types[i];
    if (!t) return "типі анықталмады";
    const more = t.al && !["any", "unknown", "never"].includes(t.k) && !/^(Partial|Required|Readonly|Pick|Omit|Record|Extract|Exclude|NonNullable|ReturnType|Parameters|Awaited)$/.test(t.al) && !t.all ? `${q(tidy(t.s))} типі: ` : "";
    switch (t.k) {
      case "str": return `мәтін (${q("string")})`;
      case "num": return `сан (${q("number")})`;
      case "bool": return `логикалық мән: ${q("true")} не ${q("false")}`;
      case "big": return `өте үлкен бүтін сан (${q("bigint")})`;
      case "sym": return `қайталанбайтын белгі (${q("symbol")})`;
      case "null": return `${q("null")}, яғни мән жоқ`;
      case "undef": return `${q("undefined")}, яғни мән әлі берілмеген`;
      case "void": return `${q("void")}: функция мән қайтармайды`;
      case "any": return t.bad ? "типі анықталмады: алдымен қатені түзет" : `${q("any")}. Абай бол: TypeScript бұл мәнді мүлде тексермейді, қате жазсаң да ескертпейді`;
      case "unknown": return `${q("unknown")}: ішінде не барын TypeScript білмейді. Қолданбай тұрып тексеру керек, мысалы ${q("typeof")} арқылы`;
      case "never": return `${q("never")}: бұл жерге ешқандай мән жете алмайды`;
      case "lit": return t.en ? `тек бір ғана мән: ${q(t.s)}` : typeof t.v === "boolean" ? `дәл ${q(t.s)}, басқа мән болмайды` : typeof t.v === "number" || t.big ? `дәл ${q(t.s)} саны, басқа сан болмайды` : `дәл ${q(t.s)} деген мәтін, басқасы болмайды`;
      case "enum": return `${q(t.n)} тізіміндегі бір мән: ${(t.of || []).slice(0, 5).map((x) => q(R.types[x].s.replace(t.n + ".", ""))).join(", ")}`;
      case "arr": return `${more}${t.ro ? "тек оқылатын " : ""}массив. Әр элементі - ${brief(R, t.of[0])}`;
      case "tup": { const n = t.of.length, w = t.of.slice(0, 4).map((x, k) => `${k + 1}-элементі - ${brief(R, x)}`).join(", "); return t.ef && t.ef.some((x) => x & 12) ? `${more}кортеж: орындары белгіленген массив` : `${more}кортеж: ${t.ef && t.ef.some((x) => x & 2) ? "орындары белгіленген" : `дәл ${n} элементтен тұратын`} массив${n ? `. ${w}` : ""}`; }
      case "fn": return more + fnSay(R, t);
      case "cls": return `${q(t.n || "класс")} класының өзі. Дана ${q(`new ${t.n || "…"}()`)} деп жасалады`;
      case "inter": return `${more}бірнеше типтің өрістері бірге: ${or(t.of.map((x) => brief(R, x)), "және")}`;
      case "param": return `${q(t.n)} - тип параметрі. Орнына нақты тип функция шақырылғанда келеді${t.c ? `, бірақ ол ${q(tidy(t.c))} шектеуіне сай болуы керек` : ""}`;
      case "this": return "осы класс данасының өзі";
      case "keyof": return `${brief(R, t.of[0])} типінің өріс атауларының бірі`;
      case "idx": return `${brief(R, t.of[0])} типінің ${brief(R, t.of[1])} өрісіндегі тип`;
      case "cond": return `шартты тип: нақтысы ${q("extends")} шартының нәтижесіне байланысты`;
      case "tmpl": return `белгілі үлгімен жазылған мәтін: ${q(t.s)}`;
      case "nonprim": return `объект, массив не функция. Сан, мәтін, ${q("null")} болмайды`;
      case "ns": return "модуль: ішіндегі аттар нүкте арқылы алынады";
      case "union": return more + unionSay(R, t);
      case "obj": return more + objSay(R, t);
      default: return q(tidy(t.s));
    }
  }
  function unionSay(R, t) {
    const T = t.of.map((i) => R.types[i]), none = t.of.filter((i) => ["null", "undef"].includes(R.types[i].k)), some = t.of.filter((i) => !none.includes(i));
    const lits = some.length > 1 && some.every((i) => R.types[i].k === "lit");
    const tail = none.length ? `, бірақ ${or(none.map((i) => (R.types[i].k === "null" ? `${q("null")} (мән жоқ)` : `${q("undefined")} (мән берілмеген)`)))} болуы да мүмкін` : "";
    if (lits) return `мына мәндердің бірі ғана: ${or(some.slice(0, 8).map((i) => q(R.types[i].s)))}${some.length > 8 ? " және басқалар" : ""}${tail}`;
    if (some.length === 1) return brief(R, some[0]) + tail;
    if (!some.length) return or(T.map((x) => q(x.s)));
    return `${some.length + (t.more || 0)} түрдің бірі: ${or(some.slice(0, 6).map((i) => brief(R, i)))}${tail}`;
  }
  function fnSay(R, t) {
    const g = t.sig && t.sig[0];
    if (!g) return "функция";
    const into = g.ps.length ? `Алатыны: ${g.ps.slice(0, 5).map((p) => `${p.n === "{…}" ? "объект" : q((p.r ? "..." : "") + p.n)} - ${p.n === "{…}" ? brief(R, p.t).replace(/^объект /, "") : brief(R, p.t, 1)}${p.o ? " (міндетті емес)" : ""}`).join(", ")}` : "Ештеңе алмайды";
    const r = R.types[g.r] || {}, back = g.pr ? `${g.pr.as ? "Тексеруден өтпесе, қате шығарады; өтсе" : "Тип қорғаушысы: `true` қайтарса"}, ${q(g.pr.n)} - ${g.pr.t < 0 ? "бар мән" : brief(R, g.pr.t)}` : r.k === "void" ? "Мән қайтармайды" : r.k === "never" ? "Ешқашан қайтпайды: әрдайым қате шығарады" : `Қайтаратыны: ${brief(R, g.r, 1)}`;
    return `функция. ${into}. ${back}${t.sig.length > 1 ? `. Тағы ${t.sig.length - 1 + (t.more || 0)} шақыру түрі бар` : ""}`;
  }
  function objSay(R, t) {
    const a = (t.args || []).map((x) => brief(R, x)), key = t.n && KZ[t.n];
    if (t.lib && key && (a.length || key.length === 0)) return key(a);
    if (t.lib) { if (/^HTML\w*Element$/.test(t.n || "")) return `беттегі элемент (${q(t.n)})`; if (/Event$/.test(t.n || "")) return `оқиға объектісі ${q(short(R, R.types.indexOf(t), 60))}: не болғаны, қай элементте болғаны ішінде`; return `дайын тип ${q(tidy(t.s).length < 60 ? tidy(t.s) : t.n || "…")}`; }
    if (t.cl) return `${q(t.n)} класының данасы${t.props && t.props.length ? `. Ішінде: ${fields(t)}` : ""}`;
    if (t.idx && !(t.props || []).length) return `сөздік сияқты объект: кілті - ${brief(R, t.idx[0].k)}, мәні - ${brief(R, t.idx[0].v)}`;
    if (!(t.props || []).length) return t.n ? `${q(t.n)} типіндегі объект` : `${q("{}")}: ${q("null")} мен ${q("undefined")} емес кез келген мән`;
    return `${t.n ? `${q(tidy(t.s).length < 34 ? tidy(t.s) : t.n)} типіндегі ` : ""}объект. Өрістері: ${fields(t)}`;
  }

  const KIND = { param: "параметр", const: "тұрақты (const)", let: "айнымалы (let)", var: "айнымалы", catch: "ұсталған қате", fn: "функция", class: "класс", interface: "интерфейс", alias: "типтің аты (type)", tparam: "тип параметрі", enum: "enum", member: "enum мәні", prop: "өріс", method: "әдіс", ns: "модуль", tag: "HTML тегі", label: "кортеж белгісі", anyprop: "өріс", noprop: "жоқ өріс", idxprop: "өріс", none: "белгісіз атау" };
  const kindOf = (s, role) => (role === 9 ? "this" : (role === 3 && s.ik) || s.k === "prop" ? KIND[role === 3 && s.ik ? s.ik : s.k] : KIND[s.k] || "атау");
  const isType = (s, role) => ["interface", "alias", "tparam", "enum"].includes(s.k) || (role === 3 && (s.ik || s.k === "class"));
  /** Атау туралы бір-екі сөйлем. row - names кестесінің жолы. */
  function nameSay(R, row) {
    const s = R.syms[row[2]], role = row[4], n = q(role === 9 ? "this" : s.n), ti = row[3];
    if (s.k === "tag") return `${q(`<${s.n}>`)} - HTML тегі. Атрибуттарын TypeScript React сипаттамасына қарап тексереді.`;
    if (s.k === "label") return `${n} - кортеж элементінің аты. Бағдарламаға әсер етпейді, тек оқуға ыңғайлы.`;
    if (s.k === "anyprop") return `Алдындағы мәннің типі ${q("any")}, сондықтан TypeScript ${n} өрісінің бар-жоғын тексермейді. Қате болса, ол тек іске қосқанда шығады.`;
    if (s.k === "noprop") return `${n} деген өріс ${brief(R, s.on)} ішінде жоқ.`;
    if (s.k === "none") return `${n} деген атау еш жерде жарияланбаған.`;
    if (s.k === "idxprop") return `${n} өрісі типте аталмаған, бірақ сөздік сияқты объектіде кез келген кілт болуы мүмкін. Мәні - ${what(R, ti)}.`;
    if (isType(s, role)) {
      const t = R.types[s.k === "tparam" ? ti : s.dt ?? ti] || {};
      if (s.k === "tparam") return cap(what(R, ti)) + ".";
      if (s.k === "enum") return `${n} - аталған мәндер тізімі (enum): ${(t.of || []).slice(0, 6).map((x) => q(R.types[x].s.replace(s.n + ".", ""))).join(", ")}.`;
      if (s.k === "class" || s.lib) return `${n} - ${s.lib ? "дайын тип: " : ""}${s.lib && ti >= 0 && R.types[ti].k === "obj" ? what(R, ti).replace(/^дайын тип /, "") : `${n} класының данасы`}.`;
      if (s.k === "interface") { const o = (t.props || []).filter((p) => p.o).map((p) => q(p.n)), m = (t.props || []).filter((p) => !p.o).map((p) => q(p.n)); return `${n} - объектінің сипаттамасы (interface). ${m.length ? `Міндетті өрістері: ${or(m.slice(0, 7), "және")}.` : ""}${o.length ? ` Болмауы да мүмкін: ${or(o.slice(0, 5), "және")}.` : ""}`; }
      return `${n} - типке берілген ат. Мағынасы: ${what({ types: R.types.map((x, k) => (k === (s.dt ?? ti) ? { ...x, al: undefined } : x)), syms: R.syms }, s.dt ?? ti)}.`;
    }
    const w = `${n} - ${what(R, ti)}.`;
    return role === 2 ? `Мұнда ${n} мәні өзгереді. Оған сыятын тип: ${what(R, ti)}.` : w;
  }
  /** Типі қайдан белгілі. code - атау жарияланған файлдың мәтіні. */
  function howSay(R, s, code) {
    const src = s.h && s.ha !== undefined && code ? code.slice(s.ha, s.hb).replace(/\s+/g, " ") : "", c = src ? q(src.length > 44 ? src.slice(0, 43) + "…" : src) : "";
    const t = R.types[s.t] || {};
    switch (s.h) {
      case "ann": return s.k === "prop" ? `Типі ${s.of ? q(s.of) + " ішінде" : "сипаттамада"} жазылған: ${c}.` : `Типін өзің жазғансың: ${c}.`;
      case "ret": return `Қайтаратын типін өзің жазғансың: ${c}.`;
      case "reti": return `Қайтаратын типі жазылмаған. TypeScript оны ${q("return")} мәндерінен өзі шығарды.`;
      case "initc": return `${q("const")} өзгермейді, сондықтан TypeScript типке дәл мәннің өзін алды: ${c}.`;
      case "init": return s.k === "let" && /^(?:["'`].*["'`]|[\d.]+|true|false)$/.test(src) ? `${q("let")} кейін өзгеруі мүмкін. Сондықтан TypeScript дәл ${c} емес, кеңірек ${q(short(R, s.t))} типін алды.` : `Типін TypeScript оң жақтағы мәннен өзі шығарды: ${c}.`;
      case "def": return `Типін TypeScript әдепкі мәннен өзі шығарды: ${c}.`;
      case "ctx": return `Бұл функция ${c} ішіне берілген, сондықтан TypeScript параметр типін содан біледі.`;
      case "ctxj": return `Бұл функция ${c} атрибутына берілген, сондықтан параметрдің типі белгілі.`;
      case "ctxt": return "Функцияның типі бөлек жазылған, параметрдің типі содан белгілі.";
      case "of": return `Цикл ${c} элементтерін бір-бірлеп береді, тип содан шықты.`;
      case "forin": return `${q("for…in")} кілттерді әрдайым мәтін қылып береді.`;
      case "des": case "desi": return `Объектіден не массивтен бөлшектеп алынған: ${c}.`;
      case "catch": return `${q("throw")} арқылы кез келген мән лақтыруға болады, сондықтан ұсталған қатенің типі белгісіз.`;
      case "auto": return "Жариялағанда тип те, мән де жоқ. Тип әр меншіктеген сайын өзгеріп отырады.";
      case "none": return t.k === "any" ? "Типі жазылмаған, шығаратын мән де жоқ. Параметрге тип жаз." : "";
      default: return "";
    }
  }

  // ---------- «Тарылу»: оқиғалардың сөйлемдері ----------
  const bits = (m) => { const out = []; for (let i = 0; m >> i; i++) if (m >> i & 1) out.push(i); return out; };
  const laneName = (R, b, i) => { const l = b.lanes[i]; return l.tag || short(R, l.t, 28); };
  /** Арналардың атаулары: `string` не `number`. */
  const laneList = (R, b, m, w = "не") => { const l = bits(m).map((i) => q(laneName(R, b, i))); return l.length > 5 ? l.slice(0, 5).join(", ") + ` және тағы ${l.length - 5}` : or(l, w); };
  /** Шарттың өзі нені сұрайды. */
  function whySay(at, v) {
    const a = at.filter((x) => x.k !== "other")[0];
    if (!a) return "";
    const p = a.p ? q(`${v}.${a.p}`) : q(v);
    switch (a.k) {
      case "typeof": return `${q("typeof")} мәннің түрін сұрайды.`;
      case "eq": return a.soft && /^(null|undefined)$/.test(a.v) ? `${q("==")} мұнда ${q("null")} мен ${q("undefined")} екеуін де бірдей ұстайды.` : "";
      case "tag": return `${q(a.p)} - белгі өріс: мәні объектінің қай түрі екенін айтады.`;
      case "in": return `${q("in")} объектіде ${a.v} өрісі бар-жоғын сұрайды.`;
      case "inst": return `${q("instanceof")} объект ${q(a.v)} класынан жасалған ба, соны тексереді.`;
      case "guard": return `${q(a.fn)} - тип қорғаушысы: ${q("true")} қайтарса, мән ${q(a.v)} деп есептеледі.`;
      case "truth": return a.p ? `${p} - белгі өріс: ақиқат не жалған болуы объектінің түрін айтады.` : `Мұнда ${p} бар ма, сол тексеріледі: ${q("null")}, ${q("undefined")}, ${q("0")} және бос мәтін «жоқ» саналады.`;
      case "nn": return `${q("??")} оң жағына тек ${q("null")} не ${q("undefined")} болғанда өтеді.`;
      default: return "";
    }
  }
  /** Бір оқиғаның сөйлемі. */
  function evSay(R, b, e) {
    const v = q(b.v), now = laneList(R, b, e.m), was = laneList(R, b, e.was || 0), by = laneList(R, b, e.by || 0);
    const n = bits(e.m).length, t = R.types[e.t] || {};
    switch (e.k) {
      case "start": return n > 1 ? `Басында ${v} - ${n} түрдің бірі: ${now}.` : t.k === "unknown" ? `Басында ${v} - ${q("unknown")}: не екені белгісіз.` : t.k === "any" ? `Басында ${v} - ${q("any")}: тексерілмейтін мән.` : `Басында ${v} - ${now}.`;
      case "in": {
        const why = whySay(e.at || [], b.v), rest = e.by ? ` Қалғаны (${by}) бұл жерге түспейді.` : "";
        if (e.c === "switch") return e.x ? `${q(e.sw)} мәні ${q(e.x)} болса, код осы тармаққа түседі: мұнда ${v} - ${now}.${rest}` : `Басқа тармақтарға сай келмегені осында: ${v} - ${now}.`;
        if (e.c === "loop") return `${why ? why + " " : ""}Цикл ішінде ${v} - ${now}.${rest}`;
        return `${why ? why + " " : ""}Шарт ${e.neg ? "орындалмаса" : "орындалса"}, код осы тармаққа түседі: мұнда ${v} - ${now}.${rest}`;
      }
      case "never": return e.end ? `Барлық түр қарастырылып болды, сондықтан төменге ешқандай мән өтпейді: ${v} - ${q("never")}.` : `Осыған дейін барлық түр қарастырылды: мұнда ешқандай мән жетпейді, ${v} - ${q("never")}. Жаңа түр қосып, тармағын ұмытсаң, TypeScript осы жерде ескертеді.`;
      case "exit": {
        const w = now ? `${now} ` : "";
        if (e.how === "return") return e.in ? `${q("return")}: ${w}осы жерден функциядан шығады, төменге жетпейді.` : `${q("return")}: функция аяқталды. Мұнда жеткені - ${now || "ешқайсысы"}.`;
        if (e.how === "throw") return `${q("throw")}: ${w}осы жерде қатемен тоқтайды, төменге жетпейді.`;
        if (e.how === "break") return `${q("break")}: ${w}осы жерден блоктан шығады.`;
        if (e.how === "continue") return `${q("continue")}: ${w}келгенде цикл келесі айналымға өтеді, төменгі жолдарға жетпейді.`;
        return `${q(e.fn + "()")} ешқашан қайтпайды (${q("never")}), сондықтан ${w}осы жерде қалады.`;
      }
      case "join": {
        if (e.c === "loop") return e.m === e.was ? `Цикл бітті. ${v} - ${now}.` : `Цикл шарты орындалмағанда ғана осында келеміз: ${v} - ${now}.`;
        const gone = e.gone ? laneList(R, b, e.gone, "және") : "";
        return gone ? `Тармақтан кейін ${v} - ${now}. ${gone} бұл жерге жетпейді.` : e.m === e.was ? `Тармақтан кейін ${v} - қайтадан ${now}.` : `Тармақтар қосылды: енді ${v} - ${now}.`;
      }
      case "set": return `Жаңа мән берілді: ${q(b.v.split(".").pop() + " = " + String(e.x).replace(/\s+/g, " ").slice(0, 40))}. Енді ${v} - ${now}.`;
      case "check": return e.fn ? `${q(e.fn + "()")} тексеруінен өтті, өтпесе, қате шығар еді. Енді ${v} - ${now}.` : `Осы жерден бастап ${v} - ${now}.`;
      case "reset": return `Бұл функция кейінірек шақырылуы мүмкін, оған дейін ${v} өзгеріп кетеді. Сондықтан ішінде тип қайтадан кең: ${now}.`;
      case "inline": {
        const why = whySay(e.at || [], b.v);
        if (e.c === "and") return `${why ? why + " " : ""}${q("&&")} оң жағы сол жағы орындалғанда ғана есептеледі: мұнда ${v} - ${now}.`;
        if (e.c === "or") return `${q("||")} оң жағы сол жағы орындалмағанда ғана есептеледі: мұнда ${v} - ${now}.`;
        if (e.c === "nn") return `${q("??")} оң жағына тек ${q("null")} не ${q("undefined")} жетеді: мұнда ${v} - ${now}.`;
        return `${why ? why + " " : ""}${q("?")} белгісінен кейін шарт ${e.neg ? "орындалмаған" : "орындалған"} жағы: ${v} - ${now}.`;
      }
      default: return "";
    }
  }
  /** Бүкіл жолақтың бір сөйлемдік қорытындысы. */
  function bandSay(R, b) {
    const e = b.ev[0] || {}, n = bits(b.full).length, m = bits(e.m || 0).length, v = q(b.v), t = R.types[b.t] || {};
    const from = m > 1 ? `${m} түрдің бірі: ${laneList(R, b, e.m)}` : t.k === "unknown" ? `${q("unknown")}, яғни не екені белгісіз` : t.k === "any" ? `${q("any")}, яғни тексерілмейді` : laneList(R, b, e.m || b.full);
    const out = b.ev.some((x) => x.k === "exit"), cut = b.ev.some((x) => x.k === "in" || x.k === "check"), set = b.ev.some((x) => x.k === "set");
    const how = n < 2 ? "" : cut && out ? " Жолақтар оның жолын көрсетеді: шарт тұсында бөлінеді, `return` тұсында шығады." : cut ? " Жолақтар оның жолын көрсетеді: шарт тұсында бөлінеді, тармақтан кейін қосылады." : set ? " Жаңа мән берген сайын типі ауысады." : "";
    return `${v} басында - ${from}.${how} «Ойнату» батырмасы жолма-жол алып жүреді.`;
  }
  /** Бір түрдің жолы: ol қай жолдарда бар, қайда шығады. */
  function traceSay(R, b, i) {
    const bit = 1 << i, n = q(laneName(R, b, i)), v = q(b.v);
    const out = b.ev.filter((e) => e.k === "exit" && e.m & bit), stop = out.find((e) => !e.in) || out[out.length - 1];
    const where = out.filter((e, k) => out.findIndex((x) => x.l === e.l) === k).map((e) => `${e.l}-жолда ${e.how === "call" ? q(e.fn + "()") : q(e.how)}`);
    if (!out.length) return `${v} мәні ${n} болса, функцияның соңына дейін жетеді.`;
    return `${v} мәні ${n} болса, ${out.length > 1 ? `мына жерлерден шығуы мүмкін: ${or(where)}` : `${where[0]} арқылы шығады`}.${stop && b.ev.some((e) => e.l > stop.l) && out.length === 1 && stop.in ? " Одан төменгі жолдарда ол кездеспейді, қайта тексерудің қажеті жоқ." : ""}`;
  }

  // ---------- «Жалпы тип» ----------
  const PATH = (p) => (p === "el" ? "әр элементі" : p === "ret" ? "қайтаратын мәні" : p === "is" ? "тип қорғаушысы тексеретін түрі" : p === "pars" ? "қалған параметрлері" : /^#/.test(p) ? `${p.slice(1)}-элементі` : /^par/.test(p) ? `${p.slice(3)}-параметрі` : p === "map" ? "өріс мәндері" : p === "Promise<T" ? "уәденің нәтижесі" : /^\./.test(p) ? `${q(p.slice(1))} өрісі` : /</.test(p) ? `${q(p.replace(/^(\w+)<(.+)$/, "$1<…$2…>"))} ішіндегі тип` : p);
  /** T не болды және неге. */
  function tpSay(R, c, x, code) {
    const T = q(x.n), v = q(short(R, x.t, 44)), t = R.types[x.t] || {};
    const arg = (f) => { const a = c.args[f.j], s = code.slice(a.a, a.b).replace(/\s+/g, " "); return q(s.length > 30 ? s.slice(0, 29) + "…" : s); };
    if (x.by === "own") return `${T} орнына ${v} деп өзің жазғансың: ${q("<…>")} ішінде.`;
    if (x.by === "arg") {
      const ok = x.from.filter((f) => !f.bad), f = ok[0], pt = f.path.map(PATH);
      if (f.j < 0) return `${T} - нүктенің алдындағы мәннің өз типі: ${v}.`;
      if (t.k === "never") return `${arg(f)} ішінде элемент жоқ, сондықтан TypeScript ${T} не екенін біле алмады: ${q("never")}. Мұндайда типті өзің жаз: ${q(`${c.n}<string>(…)`)}.`;
      const many = ok.length > 1 && t.k === "union" ? ` ${ok.length} аргумент ${ok.length} бөлек тип берді, сондықтан ${T} - олардың бірігуі.` : "";
      return `${T} орнына ${v} келді: ${arg(f)} аргументінің ${pt.length ? pt.join(", оның ") : "типі"} - ${brief(R, f.t)}.${many}`;
    }
    if (x.by === "ctx") return `${T} аргументтен білінбейді. TypeScript нәтиже қайда салынатынына қарады: ${q(tidy(x.ctx))}. Сондықтан ${T} - ${v}.`;
    if (x.by === "def") return `Аргументтен білінбеді, сондықтан әдепкі тип алынды: ${T} - ${v}.`;
    if (x.by === "con") return `Аргументтен білінбеді, сондықтан шектеудің өзі алынды: ${T} - ${v}.`;
    return `${T} неге тең екені еш жерден білінбейді, сондықтан ол - ${v}. Типті өзің жазуға болады: ${q(`${c.n}<string>(…)`)}.`;
  }
  function callSay(R, c, code) {
    const own = c.k === "jsx" ? `${q(`<${c.n}>`)} компоненті` : c.k === "new" ? `${q(`new ${c.n}()`)}` : `${q(c.n + "()")}`;
    const res = c.k === "jsx" ? "" : ` Нәтижесі - ${brief(R, c.r1)}.`;
    return `${own}: ${c.tp.map((x) => tpSay(R, c, x, code)).join(" ")}${res}`;
  }

  // ---------- «Неге сыймайды?» ----------
  /** Ағаштың сыймаған ұштары: [{ path, n }]. */
  function leaves(f) {
    const out = [];
    (function go(n, path) {
      const bad = (n.kids || []).filter((k) => !k.ok);
      if (!bad.length) { if (!n.ok) out.push({ path, n }); return; }
      bad.forEach((k) => go(k, path + (k.p === "=>" ? "()" : /^\(/.test(k.p) ? k.p : k.p)));
    })(f, f.root ? f.root.p : "");
    return out;
  }
  /** Берілген мән: мәтін (`"150"`), сан (`5`), объект … */
  const given = (R, n) => {
    const t = R.types[n.g] || {}, kind = t.k === "lit" && !t.en ? (typeof t.v === "string" && !t.big ? "мәтін" : typeof t.v === "boolean" ? "логикалық мән" : "сан") : "";
    return kind ? `${kind} (${q(n.v !== undefined ? n.v : t.s)})` : n.v !== undefined && t.s !== n.v ? `${brief(R, n.g)} (${q(n.v)})` : brief(R, n.g);
  };
  function reason(R, n) {
    const w = n.w >= 0 ? brief(R, n.w) : "", g = n.g >= 0 ? given(R, n) : "", T = R.types[n.w] || {}, G = R.types[n.g] || {};
    switch (n.y) {
      case "miss": return `Бұл өріс жоқ, ал ол міндетті. Типі - ${w} болуы керек.${n.sug ? ` Мүмкін, ${q(n.sug)} деп қате жазылған шығар.` : ""}`;
      case "extra": return `Мұндай өріс типте жоқ.${n.sug ? ` Мүмкін, ${q(n.sug)} дегің келген шығар.` : " Артық өрісті алып таста не типке қос."}`;
      case "list": return `${q(n.v ?? G.s ?? "")} рұқсат етілген мәндердің ішінде жоқ. Керегі: ${w.startsWith("`") && T.of ? or(T.of.slice(0, 6).map((x) => q(R.types[x].s))) : w}.${n.sug ? ` Мүмкін, ${q(`"${n.sug}"`)} шығар.` : ""}`;
      case "wide": return `Мәні дұрыс, бірақ объект бөлек айнымалыға жазылғанда TypeScript бұл өрісті кең ${q(tidy(G.s || "string"))} типі деп алды. Айнымалыға тип жаз не соңына ${q("as const")} қос.`;
      case "null": return `Мұнда мән болуы керек (${w}), ал берілгені - ${q(G.s)}, яғни мән жоқ.`;
      case "maybe": return `Мәні ${or((n.bad || []).map((x) => q(R.types[x].s)))} болып қалуы мүмкін, ал керегі - ${w}. Алдымен тексер не ${q("??")} арқылы әдепкі мән бер.`;
      case "part": return `Кейде ${or((n.bad || []).map((x) => brief(R, x)))} келуі мүмкін, ол сыймайды. Керегі - ${w}.`;
      case "len": return `Элемент саны сәйкес емес: ${n.c[0]} керек, мұнда ${n.c[1]}.`;
      case "param": return `Функция бұл параметрде ${brief(R, n.g)} күтеді, ал шақырғанда оған ${brief(R, n.w)} беріледі.`;
      case "argc": return `Бұл функцияға ${n.c[0]} аргумент керек, ал оны шақыратын жақ тек ${n.c[1]} береді.`;
      case "nofn": return `Мұнда функция керек, ал берілгені - ${g}.${/\)$/.test(n.v || "") ? " Функцияны шақырма, атын ғана бер." : ""}`;
      case "noarr": return `Мұнда массив керек, ал берілгені - ${g}.`;
      case "isarr": return `Мұнда бір объект керек, ал берілгені - массив.`;
      case "ro": return `Бұл массив тек оқуға арналған (${q("readonly")}), ал мұнда өзгертуге болатын массив керек. Көшірмесін бер: ${q("[...a]")}.`;
      case "tup": return `Мұнда орындары белгілі кортеж керек, ал бұл - ұзындығы белгісіз массив.`;
      case "never": return G.k === "lit" || G.k === "obj" || G.k === "union" ? `Бұл жерге ештеңе жетпеуі керек еді, бірақ ${brief(R, n.g)} жетіп тұр: ол әлі қарастырылмаған. Оған бөлек тармақ қос.` : `Мұнда ешқандай мән сыймайды (${q("never")}).`;
      case "none": return `Мұнда ${T.of && T.of.length < 6 ? or(T.of.map((x) => brief(R, x, 1))) : w} керек, ал ${g} бұлардың ешқайсысы емес.`;
      case "prim": return `Мұнда объект керек (${w}), ал берілгені - ${g}.`;
      case "unknown": return `Берілген мәннің типі белгісіз (${q("unknown")}). Алдымен оны тексер, сосын бер.`;
      case "tparam": return `${q(T.n || "T")} шақырған сәтте кез келген тип болуы мүмкін, сондықтан ${g} оған сай келеді деп айтуға болмайды.`;
      case "exact": return `Мұнда дәл ${q(T.s)} керек, ал берілгені - ${g}.`;
      default: return `Керегі - ${w}, ал берілгені - ${g}.`;
    }
  }
  const PLACE = { var: (r) => `${q(r.p)} айнымалысына`, set: (r) => `${q(r.p)} орнына`, arg: (r) => `${q(r.fn + "()")} функциясының ${q(r.p)} параметріне`, ret: (r) => (r.p ? `${q(r.p + "()")} функциясының нәтижесіне` : "функцияның нәтижесіне"), attr: (r) => `${q(`<${r.fn}>`)} тегінің ${q(r.p)} props-ына`, props: (r) => `${q(`<${r.p}>`)} компонентінің props-ына`, class: (r) => `${q(r.p)} класы сипаттамаға`, targ: () => "тип параметрінің шектеуіне", sat: () => `${q("satisfies")} шартына` };
  function errSay(R, e, code) {
    if (e.fit) {
      const l = leaves(e.fit), where = (PLACE[e.fit.root.k] || (() => "бұл орынға"))(e.fit.root);
      if (e.fit.y === "never") return reason(R, e.fit);
      if (!l.length) return `Берілген мән ${where} сыймайды.`;
      const p = l[0].path, deep = p !== e.fit.root.p && p;
      const r = reason(R, l[0].n);
      return `Мән ${where} сыймайды${l.length > 1 ? `, ${l.length} жері сәйкес емес` : ""}. ${deep ? `${q(p)}: ${r[0].toLowerCase()}${r.slice(1)}` : r}`;
    }
    if (e.mem) {
      const no = e.mem.filter((m) => !m[1]).map((m) => brief(R, m[0])), yes = e.mem.filter((m) => m[1]).map((m) => brief(R, m[0]));
      if (yes.length) return `${q(e.of)} бірнеше түрдің бірі. ${q(e.prop)} өрісі ${or(yes)} ішінде бар, ал ${or(no)} ішінде жоқ. Алдымен типті тарылт: ${q("if")} арқылы қай түрі екенін тексер.`;
      return `${q(e.of)} ішінде ${q(e.prop)} деген өріс жоқ.${e.sug ? ` Мүмкін, ${q(e.sug)} дегің келген шығар.` : ` Онда бары: ${fields(R.types[e.on] || {}, 5) || "басқа өрістер"}.`}`;
    }
    if (e.nul !== undefined) { const t = R.types[e.nul] || {}, z = (t.of || []).map((i) => R.types[i]).filter((x) => ["null", "undef"].includes(x.k)).map((x) => q(x.s)); return `${q(e.x)} мәні ${or(z) || q(t.s)} болып қалуы мүмкін, сонда бұл жол қате береді. Алдымен тексер (${q(`if (${e.x})`)}) не ${q("?.")} қолдан.`; }
    if (e.un !== undefined) return `${q(e.x)} типі - ${q("unknown")}: ішінде не барын TypeScript білмейді. Алдымен ${q("typeof")} не тип қорғаушысымен тексер.`;
    if (e.code === 2304 || e.code === 2552) { const m = /'([^']+)'/.exec(e.msg), w = /mean '([^']+)'/.exec(e.msg); if (m) return `${q(m[1])} деген атау еш жерде жарияланбаған.${w ? ` Мүмкін, ${q(w[1])} дегің келген шығар.` : " Жазылуын тексер не алдымен жарияла."}`; }
    if (e.cmp) return `Бұл екеуі ешқашан тең болмайды: бір жағы - ${brief(R, e.cmp[0])}, екінші жағы - ${brief(R, e.cmp[1])}. Шарт әрдайым бірдей нәтиже береді.`;
    return "";
  }

  // ---------- «Іске қосылғанда» ----------
  const GONE = { decl: "тип жарияланымы", ann: "тип жазбасы", as: "типті бекіту (`as`)", tp: "тип параметрі", mod: "сөз (`private`, `readonly`)", imp: "тип импорты", sig: "денесіз функция", bang: "леп белгісі (`!`)" };
  function goneSay(R, code) {
    const n = {}, L = R.erase.filter((x) => GONE[x[2]]);
    L.forEach((x) => { n[x[2]] = (n[x[2]] || 0) + 1; });
    if (!L.length) return "Бұл файлда типке қатысты ештеңе жазылмаған: ол JavaScript-тің өзі, сол күйі орындалады.";
    let chars = 0, end = 0;
    for (const [a, b] of L) { const s = code.slice(Math.max(a, end), Math.max(b, end)).replace(/\s+/g, ""); chars += s.length; end = Math.max(end, b); }
    const part = Math.round((chars / Math.max(1, code.replace(/\s+/g, "").length)) * 100);
    return `Браузер типтерді түсінбейді, сондықтан код іске қосылар алдында олар өшіріледі: ${or(Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${c} ${GONE[k]}`), "және")}. Бұл - кодтың ${part || 1} пайызы.`;
  }

  const PURE = { q, or, tidy, short, brief, what, nameSay, howSay, kindOf, bits, laneName, laneList, evSay, bandSay, traceSay, tpSay, callSay, leaves, reason, errSay, goneSay };
  if (typeof module !== "undefined" && module.exports) { module.exports = PURE; return; }
})();
