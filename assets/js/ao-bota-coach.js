/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
   Бота тәлімгер: оқушының кодындағы қатеге бағыттаушы сұрақтар (ережеге негізделген, AI емес, интернетсіз жұмыс істейді).
   Жауапты бірден бермейді. Үш баспалдақ:
     1) сұрақ - оқушы қатені өзі табуы үшін;
     2) «қара» - қате болған жол және сол сәттегі айнымалылардың мәні (Python: sys.last_traceback, кодтың ең ішкі кадры);
     3) «неге» - ереже және түзетудің үлгісі (дайын шешім емес).
   Тілдер: Python (Pyodide қатесі), SQL (sql.js қатесі).
   Қолдану: main.js қате болғанда осы файлды жүктеп, AO17BotaCoach.show({ lang, code, error, anchor, py, db, onLine }) шақырады.
   diagnose(...) - DOM-сыз таза функция; Node-та да жүктеледі (tests/academy/coach.test.js): module.exports. */
(function (root) {
  "use strict";
  var HAS_DOM = typeof document !== "undefined" && typeof window !== "undefined";

  // ------------------------------------------------------------------ көмекші
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  /** Ең жақын атау: үлкен-кіші әріп айырмасы, қысқартылған жазу (cnt -> count) не 1-2 әріп қатесі (ұзын атауда). */
  function subseq(a, b) { var i = 0; for (var j = 0; j < b.length && i < a.length; j++) if (a[i] === b[j]) i++; return i === a.length; }
  function closest(word, list) {
    var best = null, bd = 99, lw = word.toLowerCase();
    list.forEach(function (c) {
      if (!c || c === word) return;
      var lc = c.toLowerCase(), d;
      if (lc === lw) d = 0;
      else if (lw.length >= 2 && lc[0] === lw[0] && lc.length > lw.length && subseq(lw, lc)) d = 1;
      else d = lev(lw, lc) + 0.5;
      if (d < bd) { bd = d; best = c; }
    });
    var limit = word.length <= 3 ? 1.5 : 2.5;
    return bd <= limit ? best : null;
  }
  function uniq(a) { var s = {}, out = []; a.forEach(function (x) { if (!s[x]) { s[x] = 1; out.push(x); } }); return out; }
  function lines(code) { return String(code || "").replace(/\r/g, "").split("\n"); }
  function c(t) { return "`" + t + "`"; }

  var PY_BUILTINS = ["print", "input", "len", "range", "int", "str", "float", "list", "dict", "set", "tuple", "bool", "sum", "min", "max",
    "abs", "round", "sorted", "reversed", "enumerate", "zip", "type", "open", "map", "filter", "any", "all", "isinstance", "True", "False", "None"];
  var PY_METHODS = {
    list: ["append", "extend", "insert", "remove", "pop", "clear", "index", "count", "sort", "reverse", "copy"],
    str: ["upper", "lower", "strip", "lstrip", "rstrip", "split", "join", "replace", "find", "startswith", "endswith", "count", "isdigit", "isalpha", "title", "capitalize", "format"],
    dict: ["keys", "values", "items", "get", "pop", "update", "setdefault", "clear", "copy"],
    set: ["add", "remove", "discard", "pop", "union", "intersection", "difference", "clear"],
    int: [], float: ["is_integer"], NoneType: []
  };
  var PY_HINT_METHOD = { push: "append", add: "append", length: "len(...)", size: "len(...)", toUpperCase: "upper", toLowerCase: "lower", contains: "in", trim: "strip" };

  /** Кодта мән берілген атаулар (айнымалы, функция, параметр, цикл айнымалысы, import). */
  function pyDefined(code) {
    var names = [], m, src = String(code || "");
    var rx = [/^\s*([A-Za-z_]\w*)\s*(?:[+\-*\/%]?=)(?!=)/gm, /^\s*(?:def|class)\s+([A-Za-z_]\w*)/gm, /\bfor\s+([A-Za-z_]\w*)/g,
      /\bimport\s+([A-Za-z_]\w*)/g, /\bas\s+([A-Za-z_]\w*)/g, /^\s*([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s*=/gm];
    rx.forEach(function (r) { while ((m = r.exec(src))) { names.push(m[1]); if (m[2]) names.push(m[2]); } });
    var dm, dr = /^\s*def\s+\w+\s*\(([^)]*)\)/gm;
    while ((dm = dr.exec(src))) dm[1].split(",").forEach(function (p) { var n = p.split("=")[0].replace(/[*:\s].*$/, "").trim(); if (n) names.push(n); });
    return uniq(names);
  }
  /** Атауға алғаш мән берілген жол (1-ден), жоқ болса 0. */
  function pyFirstDef(code, name) {
    var L = lines(code), re = new RegExp("^\\s*(?:" + name + "\\s*(?:[+\\-*/%]?=)(?!=)|def\\s+" + name + "\\b|class\\s+" + name + "\\b|for\\s+" + name + "\\b|import\\s+" + name + "\\b)");
    for (var i = 0; i < L.length; i++) if (re.test(L[i])) return i + 1;
    return 0;
  }

  // ------------------------------------------------------------------ Python қатесін талдау
  function parsePyError(err) {
    var text = String(err || "").replace(/\r/g, ""), L = text.split("\n").filter(function (l) { return l.trim(); });
    var line = 0, m, rx = /File "<exec>", line (\d+)/g;
    while ((m = rx.exec(text))) line = +m[1];
    var last = L.length ? L[L.length - 1].trim() : "";
    var km = last.match(/^([A-Za-z_][\w.]*(?:Error|Exception|Exit|Interrupt|Warning)):?\s*(.*)$/);
    return { type: km ? km[1].replace(/^.*\./, "") : "", msg: km ? km[2] : last, line: line, raw: text };
  }

  function pyDiagnose(o) {
    var e = parsePyError(o.error), code = String(o.code || ""), L = lines(code);
    var line = (o.frame && o.frame.line) || e.line, src = line && L[line - 1] != null ? L[line - 1].trim() : "";
    var r = { lang: "python", kind: e.type || "Қате", line: line, src: src, vars: (o.frame && o.frame.vars) || [], steps: [] };
    var q = "", look = "", why = "", m, t = e.type, msg = e.msg;
    var where = line ? line + "-жол" : "Қате болған жол";

    if (t === "NameError" && (m = msg.match(/name '([^']+)' is not defined/))) {
      var n = m[1], defs = pyDefined(code), near = closest(n, defs) || closest(n, PY_BUILTINS), first = pyFirstDef(code, n);
      q = c(n) + " деген атау Python-ға таныс емес. Ол кодтың қай жерінде жасалды деп ойлайсың?";
      if (near) look = "Кодта ұқсас атау бар: " + c(near) + ". " + c(n) + " пен " + c(near) + " бір нәрсе ме? Әр әріпті салыстырып көр.";
      else if (first && line && first > line) look = c(n) + " " + line + "-жолда қолданылды, ал оған мән тек " + first + "-жолда беріледі. Python кодты жоғарыдан төмен қарай орындайды.";
      else if (/^[A-Za-zА-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]+$/.test(n) && new RegExp("print\\s*\\(\\s*" + n + "\\s*\\)").test(code)) look = "Мүмкін, сен мәтін шығарғың келген шығар? Мәтін тырнақшаға алынады: " + c('print("' + n + '")') + ".";
      else look = c(n) + " атауына әлі мән берілмеген. Оны қолданбас бұрын жоғарырақта мән бер: " + c(n + " = ...") + ".";
      why = "Python атауды тек оған мән берілгеннен кейін ғана біледі. Үлкен-кіші әріп те маңызды: " + c("Count") + " пен " + c("count") + " екі бөлек атау.";
    } else if (t === "TypeError" && /can only concatenate str|unsupported operand type\(s\) for [+\-*\/]|can't multiply sequence by non-int/.test(msg)) {
      q = "Бұл жолда сен мәтін мен санды бірге қолдандың. Нәтижесінде не алғың келді: екі санның қосындысын ба, әлде бір мәтінді ме?";
      look = where + ": " + c(src) + ". Төмендегі кестеде әр айнымалының түрін қара: " + c("str") + " - мәтін, " + c("int") + "/" + c("float") + " - сан.";
      if (/\binput\s*\(/.test(code)) look += " Есіңде болсын: " + c("input()") + " әрқашан мәтін қайтарады, тіпті «5» деп терсең де.";
      why = "Python мәтін мен санды өзі айналдырмайды. Сан керек болса " + c("int(...)") + " не " + c("float(...)") + ", мәтін керек болса " + c("str(...)") + " не f-жол: " + c('f"Жасың: {age}"') + ".";
    } else if (t === "TypeError" && (m = msg.match(/'(\w+)' object is not callable/))) {
      q = c(m[1]) + " түріндегі мәнді функция сияқты шақырдың. Жақша () нені білдіреді?";
      var shadow = PY_BUILTINS.filter(function (b) { return new RegExp("^\\s*" + b + "\\s*=", "m").test(code); });
      look = shadow.length ? "Сен " + c(shadow[0]) + " атауына мән бердің, енді ол функция емес. Айнымалыға басқа ат қой." : where + ": " + c(src) + ". Жақшаның алдындағы атау шынымен функция ма?";
      why = "Жақша () тек функцияны шақырады. Кірістірілген функциялардың атын (" + c("list") + ", " + c("str") + ", " + c("sum") + ") айнымалыға бермеген дұрыс.";
    } else if (t === "TypeError" && /'NoneType' object/.test(msg)) {
      q = "Бір мән " + c("None") + " болып шықты. Қай функция ештеңе қайтармады деп ойлайсың?";
      look = where + ": " + c(src) + ". Функцияда " + c("return") + " бар ма? " + c("list.sort()") + " сияқты әдістер тізімді орнында өзгертіп, " + c("None") + " қайтарады.";
      why = c("return") + " жоқ функция " + c("None") + " қайтарады. Сұрыпталған жаңа тізім керек болса " + c("sorted(x)") + " қолдан.";
    } else if (t === "TypeError" && /missing \d+ required positional argument|takes \d+ positional argument/.test(msg)) {
      q = "Функцияның анықтамасында неше параметр бар, ал сен оны шақырғанда неше мән бердің?";
      look = where + ": " + c(src) + ". " + c("def") + " жолындағы параметрлерді санап, шақырудағы мәндермен салыстыр.";
      why = "Шақырудағы мәндер саны параметрлер санымен бірдей болуы керек (әдепкі мәні бар параметрлерден басқа).";
    } else if (t === "ZeroDivisionError") {
      q = "Бөлгіш қай сәтте 0 болды? Бұл жағдайда бағдарлама не істеуі керек?";
      look = where + ": " + c(src) + ". Кестеде бөлгіштің сол сәттегі мәнін қара.";
      why = "Нөлге бөлуге болмайды. Бөлмес бұрын тексер: " + c("if n != 0:") + ".";
    } else if (t === "IndexError") {
      q = "Тізімде (не мәтінде) неше элемент бар және сен нешінші элементті сұрадың?";
      look = where + ": " + c(src) + ". Кестеден тізімнің ұзындығын және индекстің мәнін қара.";
      why = "Индекс 0-ден басталады: 5 элементті тізімнің соңғы индексі 4, яғни " + c("len(x) - 1") + ". Әр элементті аралау үшін " + c("for item in x:") + " ыңғайлы.";
    } else if (t === "KeyError") {
      var key = msg.replace(/^['"]|['"]$/g, "");
      q = "Сөздікте " + c(key) + " кілті бар ма? Оны қай жерде қостың?";
      look = where + ": " + c(src) + ". Кестеде сөздіктің ішіндегі кілттерді қара. Үлкен-кіші әріп пен бос орын да маңызды.";
      why = "Жоқ кілтті оқу қате береді. Тексеріп оқы: " + c("if k in d:") + ", не әдепкі мәнмен: " + c("d.get(k, 0)") + ".";
    } else if (t === "ValueError" && (m = msg.match(/invalid literal for int\(\) with base 10: (.*)$/))) {
      q = c("int()") + " " + m[1] + " мәтінін санға айналдыра алмады. Қандай мәтін бүтін санға айналады?";
      look = where + ": " + c(src) + ". Бүтін санға тек цифрлар айналады: " + c('"42"') + " болады, " + c('"3.5"') + ", " + c('"abc"') + " не бос мәтін болмайды.";
      why = "Бөлшек сан үшін " + c("float()") + " қолдан. Пайдаланушы кез келген нәрсе тере алады: " + c("try: ... except ValueError:") + " арқылы қайта сұрауға болады.";
    } else if (t === "AttributeError" && (m = msg.match(/'(\w+)' object has no attribute '(\w+)'/))) {
      var ty = m[1], at = m[2], list = PY_METHODS[ty] || [], hint = PY_HINT_METHOD[at] || closest(at, list);
      q = c(ty) + " түріндегі мәнде " + c(at) + " деген әрекет жоқ. Бұл мәннің түрі сен ойлағандай ма?";
      look = hint ? "Python-да мұны басқаша жазады: " + c(hint) + "." : where + ": " + c(src) + ". " + c("dir(x)") + " арқылы мәннің барлық әрекетін көруге болады.";
      if (ty === "NoneType") look = "Мән " + c("None") + " болып шықты. Алдыңғы функция бірдеңе қайтарды ма?";
      why = "Әр түрдің өз әрекеттері бар: тізімде " + c("append") + ", мәтінде " + c("upper") + ", сөздікте " + c("get") + ". Басқа тілдегі атау (" + c("push") + ", " + c("length") + ") Python-да жұмыс істемейді.";
    } else if (t === "IndentationError" || t === "TabError") {
      q = "Python блоктың қай жерде басталып, қай жерде біткенін қалай біледі?";
      look = where + ": " + c(src || " ") + ". Осы жолдың және оның алдындағы жолдың шегінісін (сол жақтағы бос орындарды) салыстыр.";
      why = c(":") + " белгісінен кейінгі жолдар 4 бос орынмен ішке жылжиды. Бір блоктағы барлық жолдың шегінісі бірдей болуы керек. Tab пен бос орынды араластырма.";
    } else if (t === "SyntaxError") {
      var head = /^(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(src) && !/:\s*(#.*)?$/.test(src);
      if (head) {
        q = "Бұл жол жаңа блок бастайды. Блоктың басы немен аяқталуы керек?";
        look = where + ": " + c(src) + ". Жолдың соңын қара.";
        why = c("if") + ", " + c("for") + ", " + c("while") + ", " + c("def") + " жолдары қос нүктемен " + c(":") + " бітеді.";
      } else if (/^(if|elif|while)\b[^=!<>]*[^=!<>]=[^=]/.test(src)) {
        q = c("=") + " мен " + c("==") + " белгілерінің айырмасы неде?";
        look = where + ": " + c(src) + ". Шартта сен мән беріп жатырсың ба, әлде салыстырып жатырсың ба?";
        why = c("=") + " мән береді, " + c("==") + " салыстырады. Шартта " + c("==") + " керек.";
      } else if (/Missing parentheses in call to 'print'/.test(msg) || /^print\s+["'\w]/.test(src)) {
        q = "Python 3-те " + c("print") + " - функция. Функцияны шақырғанда не жазылады?";
        look = where + ": " + c(src) + ".";
        why = "Дұрысы: " + c('print("Сәлем")') + ".";
      } else if (/was never closed|unterminated string|EOF while scanning|unexpected EOF|'\(' was never closed/.test(msg) || bal(code)) {
        q = "Ашылған жақша не тырнақша жабылды ма?";
        look = (bal(code) || "Жақшалар мен тырнақшаларды жұбымен санап шық.") + (src ? " " + where + ": " + c(src) + "." : "");
        why = "Әр " + c("(") + ", " + c("[") + ", " + c("{") + " және тырнақша өз жұбымен жабылуы керек. Python қатені кейде келесі жолдан көрсетеді, сондықтан алдыңғы жолды да қара.";
      } else {
        q = "Python бұл жолды оқи алмады. Жазылуында не ерекше?";
        look = where + ": " + c(src) + (e.msg ? ". Python айтады: " + c(e.msg) : "") + ". Қос нүкте, жақша, тырнақша, үтірді тексер.";
        why = "Синтаксис қатесі - бағдарлама іске қосылмай тұрып табылған жазу қатесі. Көбіне оның себебі көрсетілген жолда не одан бір жол жоғарыда болады.";
      }
    } else if (t === "RecursionError") {
      q = "Функция өзін шақырады. Ол қай сәтте тоқтауы керек?";
      look = "Функцияның басында тоқтау шарты (базалық жағдай) бар ма? Әр шақыру сол шартқа жақындай ма?";
      why = "Рекурсияға екі нәрсе керек: тоқтау шарты және мәселені әр қадамда кішірейту.";
    } else if (t === "ModuleNotFoundError" || t === "ImportError") {
      q = "Бұл модуль браузердегі Python-да бар ма?";
      look = "Сайттағы Python браузерде (Pyodide) жұмыс істейді. Стандартты модульдер бар, ал кейбір сыртқы кітапханалар жоқ.";
      why = "Модульдің атын тексер. Сыртқы кітапхана керек болса, кодты өз компьютеріңде іске қос.";
    } else if (t === "EOFError") {
      q = "Бағдарлама " + c("input()") + " арқылы мән күтті. Сен мән енгіздің бе?";
      look = "Енгізу терезесінде «Болдырмау» басылса, " + c("input()") + " мән ала алмайды.";
      why = "Қайта іске қосып, сұралған мәнді енгіз.";
    } else {
      q = "Қате хабарының соңғы жолын оқы: " + c(msg ? t + ": " + msg : (t || "қате")) + ". Ол не дейді?";
      look = line ? where + ": " + c(src) + ". Осы жолдағы әр айнымалының мәнін кестеден қара не " + c("print(...)") + " арқылы шығарып көр." : "Күдікті жолдардың алдына " + c("print(...)") + " қойып, мәндерді шығарып көр.";
      why = "Қатені табудың сенімді жолы: бағдарлама не істеп жатқанын қадам-қадаммен шығарып, күткеніңмен салыстыру.";
    }
    r.steps = [{ k: "q", text: q }, { k: "look", text: look }, { k: "why", text: why }];
    return r;
  }

  /** Жабылмаған жақша/тырнақшаны тауып, сипаттайды (табылмаса ""). Түсініктеме мен мәтін ішіндегі жақшалар саналмайды. */
  function bal(code) {
    var L = lines(code), stack = [], pair = { ")": "(", "]": "[", "}": "{" };
    for (var i = 0; i < L.length; i++) {
      var s = L[i], q = null;
      for (var j = 0; j < s.length; j++) {
        var ch = s[j];
        if (q) { if (ch === "\\") j++; else if (ch === q) q = null; continue; }
        if (ch === "#") break;
        if (ch === '"' || ch === "'") { q = ch; continue; }
        if ("([{".indexOf(ch) >= 0) stack.push({ ch: ch, line: i + 1 });
        else if (pair[ch]) { if (stack.length && stack[stack.length - 1].ch === pair[ch]) stack.pop(); else return (i + 1) + "-жолда " + c(ch) + " бар, бірақ оның ашылатын жұбы жоқ."; }
      }
      if (q && !/"""|'''/.test(s)) return (i + 1) + "-жолда тырнақша " + c(q) + " ашылды, бірақ жабылмады.";
    }
    if (stack.length) return stack[stack.length - 1].line + "-жолда ашылған " + c(stack[stack.length - 1].ch) + " жабылмады.";
    return "";
  }

  // ------------------------------------------------------------------ SQL қатесін талдау
  function sqlDiagnose(o) {
    var msg = String(o.error || "").replace(/^Error:\s*/, ""), code = String(o.code || ""), m;
    var tables = o.tables || {}, tnames = Object.keys(tables), allCols = [];
    tnames.forEach(function (t) { allCols = allCols.concat(tables[t] || []); });
    var r = { lang: "sql", kind: "SQL", line: 0, src: "", vars: [], steps: [] }, q, look, why;
    if ((m = msg.match(/no such table: (\S+)/))) {
      var near = closest(m[1].replace(/^main\./, ""), tnames);
      q = "Дерекқорда " + c(m[1]) + " деген кесте бар ма? Кестелердің тізімін қайдан көруге болады?";
      look = near ? "Ұқсас кесте бар: " + c(near) + "." : (tnames.length ? "Бұл дерекқордағы кестелер: " + tnames.map(c).join(", ") + "." : "Кесте атауын схемадан тексер.");
      why = "Кесте атауы дерекқордағыдай жазылуы керек. SQLite-та тізімді " + c("SELECT name FROM sqlite_master WHERE type = 'table';") + " көрсетеді.";
    } else if ((m = msg.match(/no such column: (\S+)/))) {
      var col = m[1].replace(/^\w+\./, ""), nc = closest(col, uniq(allCols));
      q = c(m[1]) + " бағаны сен сұрап отырған кестеде бар ма?";
      look = nc ? "Ұқсас баған бар: " + c(nc) + "." : "Бағанды схемадан тексер. Мәтін мәні болса, оны тырнақшаға ал: " + c("'" + col + "'") + ".";
      why = "Баған атауы тырнақшасыз жазылады, ал мәтін мәні бір тырнақшамен: " + c("WHERE title = 'Up'") + ".";
    } else if ((m = msg.match(/ambiguous column name: (\S+)/))) {
      q = c(m[1]) + " бағаны бірнеше кестеде бар. SQLite қайсысын алу керегін қалай біледі?";
      look = "Бағанның алдына кесте атауын жаз: " + c("кесте." + m[1]) + ".";
      why = c("JOIN") + " кезінде аттас бағандарды кесте атауымен ажыратады.";
    } else if ((m = msg.match(/near "([^"]*)": syntax error/))) {
      q = "SQLite " + c(m[1]) + " сөзінің жанында сұрауды түсінбеді. Оның алдында не жетіспейді?";
      look = "Тексер: бағандар арасында үтір бар ма; сөздердің реті " + c("SELECT … FROM … WHERE … GROUP BY … ORDER BY … LIMIT") + " бойынша ма; мәтін тырнақшада ма.";
      why = "SQL сөйлемінің бөліктері қатаң ретпен келеді. Қате көбіне көрсетілген сөздің дәл алдында болады.";
    } else if (/incomplete input/.test(msg)) {
      q = "Сұрау соңына дейін жазылды ма? Ашылған жақша не тырнақша жабылды ма?";
      look = bal(code) || "Сұраудың соңын тексер.";
      why = "Әр жақша мен тырнақша жабылуы керек.";
    } else {
      q = "SQLite не дейді: " + c(msg) + ". Сұраудың қай бөлігі туралы айтып тұр?";
      look = "Сұрауды бөлшекте: алдымен " + c("SELECT * FROM кесте LIMIT 5;") + " іске қосып, сосын бір-бірден шарт қос.";
      why = "Күрделі сұрауды кішкене бөліктермен тексеру қатені тез табуға көмектеседі.";
    }
    r.steps = [{ k: "q", text: q }, { k: "look", text: look }, { k: "why", text: why }];
    return r;
  }

  function diagnose(o) {
    o = o || {};
    return o.lang === "sql" ? sqlDiagnose(o) : pyDiagnose(o);
  }

  // ------------------------------------------------------------------ Python: қате болған сәттегі айнымалылар
  var PYHELP = [
    "def __ao_coach_frame(src):",
    "    import sys, json, re, types",
    "    tb = getattr(sys, 'last_traceback', None)",
    "    best = None",
    "    while tb is not None:",
    "        if tb.tb_frame.f_code.co_filename == '<exec>':",
    "            best = tb",
    "        tb = tb.tb_next",
    "    sys.last_traceback = None",
    "    sys.last_value = None",
    "    if best is None:",
    "        return 'null'",
    "    words = set(re.findall(r'[A-Za-z_][A-Za-z0-9_]*', src))",
    "    out = []",
    "    for k, v in list(best.tb_frame.f_locals.items()):",
    "        if k not in words or k.startswith('__') or callable(v) or isinstance(v, types.ModuleType):",
    "            continue",
    "        try:",
    "            r = repr(v)",
    "        except Exception:",
    "            r = '?'",
    "        if len(r) > 60:",
    "            r = r[:57] + '...'",
    "        item = {'n': k, 'v': r, 't': type(v).__name__}",
    "        if isinstance(v, (list, tuple, str, dict, set)):",
    "            item['len'] = len(v)",
    "        out.append(item)",
    "        if len(out) >= 10:",
    "            break",
    "    return json.dumps({'line': best.tb_lineno, 'fn': best.tb_frame.f_code.co_name, 'vars': out}, ensure_ascii=False)"
  ].join("\n");

  function pyFrame(py, code) {
    try {
      if (!py || !py.runPython) return null;
      py.runPython(PYHELP);
      var f = py.globals.get("__ao_coach_frame"), s = f(String(code || ""));
      if (f.destroy) f.destroy();
      return JSON.parse(s);
    } catch (e) { return null; }
  }
  function sqlTables(db) {
    var out = {};
    try {
      var r = db.exec("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name");
      ((r[0] && r[0].values) || []).forEach(function (row) {
        var t = row[0], cols = db.exec("PRAGMA table_info(\"" + String(t).replace(/"/g, '""') + "\")");
        out[t] = ((cols[0] && cols[0].values) || []).map(function (cr) { return cr[1]; });
      });
    } catch (e) { /* схема оқылмады */ }
    return out;
  }

  // ------------------------------------------------------------------ панель
  var ROOT = "";
  if (HAS_DOM) {
    var me = document.currentScript || [].slice.call(document.scripts).filter(function (s) { return /\/assets\/js\/ao-bota-coach\.js/.test(s.src); })[0];
    if (me && me.src) ROOT = me.src.replace(/assets\/js\/ao-bota-coach\.js.*$/, "");
  }
  var CSS = [
    ".bc{display:flex;gap:14px;align-items:flex-start;margin:10px 0 18px;padding:14px 16px;border:1px solid var(--border,#e4dfd0);border-left:4px solid var(--gold,#f2b705);",
    "border-radius:var(--radius,16px);background:var(--surface,#fff);color:var(--text,#14213d);box-shadow:var(--shadow,none);font-size:.95rem;line-height:1.55}",
    ".bc img{width:52px;height:52px;flex:none}",
    ".bc-body{flex:1;min-width:0}",
    ".bc-kind{margin:0 0 4px;font-size:.78rem;font-weight:700;letter-spacing:.02em;color:var(--gold-text,#8a6500);text-transform:uppercase}",
    ".bc-step{margin:6px 0}",
    ".bc-step b{display:block;font-size:.8rem;color:var(--muted,#56627a)}",
    ".bc code{font-family:var(--mono,monospace);font-size:.86em;background:var(--gold-soft,#fdf3d3);color:var(--text,#14213d);padding:1px 5px;border-radius:6px;word-break:break-word}",
    ".bc-vars{width:100%;border-collapse:collapse;margin:6px 0 2px;font-family:var(--mono,monospace);font-size:.82rem}",
    ".bc-vars th,.bc-vars td{text-align:left;padding:3px 8px;border-bottom:1px solid var(--border,#e4dfd0);vertical-align:top;word-break:break-word}",
    ".bc-vars th{font-family:var(--font,sans-serif);font-weight:600;color:var(--muted,#56627a)}",
    ".bc-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}",
    ".bc-act button{font:inherit;font-size:.88rem;padding:6px 12px;border-radius:999px;border:1px solid var(--border,#e4dfd0);background:var(--bg,#f7f5ef);color:var(--text,#14213d);cursor:pointer}",
    ".bc-act button.bc-more{background:var(--accent,#00718a);border-color:var(--accent,#00718a);color:var(--on-accent,#fff)}",
    ".bc-act button:focus-visible{outline:3px solid var(--gold,#f2b705);outline-offset:2px}",
    "@media (max-width:520px){.bc{flex-direction:column}.bc img{width:40px;height:40px}}"
  ].join("");
  function css() {
    if (document.getElementById("ao-coach-css")) return;
    var s = document.createElement("style"); s.id = "ao-coach-css"; s.textContent = CSS; document.head.appendChild(s);
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
  /** `код` белгілерін <code>-ға айналдырады (мәтін алдымен қауіпсіз етіледі). */
  function rich(t) { return esc(t).replace(/`([^`]+)`/g, "<code>$1</code>"); }
  var LABEL = { q: "Сұрақ", look: "Қара", why: "Неге және қалай түзетеміз" };

  function render(d, opts) {
    css();
    var box = document.createElement("aside"), shown = 1;
    box.className = "bc";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Бота тәлімгер");
    box.setAttribute("data-coach", d.kind);
    function draw() {
      var html = '<img src="' + esc(ROOT) + 'assets/img/' + (shown >= 3 ? "bota.svg" : "bota-think.svg") + '" alt="" width="52" height="52">' +
        '<div class="bc-body"><p class="bc-kind">Бота тәлімгер · ' + esc(d.kind) + "</p>";
      d.steps.slice(0, shown).forEach(function (s, i) {
        html += '<div class="bc-step" data-step="' + s.k + '">' + (i ? "<b>" + LABEL[s.k] + "</b>" : "") + "<span>" + rich(s.text) + "</span></div>";
        if (s.k === "look" && d.vars && d.vars.length) {
          html += '<table class="bc-vars"><caption class="sr-only">' + (d.line ? d.line + "-жолдағы" : "Қате сәтіндегі") + ' айнымалылар</caption><thead><tr><th scope="col">Айнымалы</th><th scope="col">Түрі</th><th scope="col">Мәні' + (d.line ? " (" + d.line + "-жол)" : "") + "</th></tr></thead><tbody>" +
            d.vars.map(function (v) { return "<tr><td>" + esc(v.n) + "</td><td>" + esc(v.t) + (v.len != null ? ", ұзындығы " + esc(v.len) : "") + "</td><td>" + esc(v.v) + "</td></tr>"; }).join("") + "</tbody></table>";
        }
      });
      html += '<div class="bc-act">' + (shown < d.steps.length ? '<button type="button" class="bc-more" data-more>Тағы көмек (' + shown + "/" + d.steps.length + ")</button>" : "") +
        '<button type="button" data-close>' + (shown < d.steps.length ? "Өзім шешемін" : "Түсіндім") + "</button></div></div>";
      box.innerHTML = html;
    }
    draw();
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-more")) {
        shown++;
        draw();
        // Редактордағы жолды белгілеу фокусты редакторға береді (белгі көрінуі үшін), әйтпесе фокус келесі түймеге
        if (shown === 2 && d.line && opts.onLine) { try { opts.onLine(d.line); return; } catch (err) { /* бет жолды белгілей алмады */ } }
        var nb = box.querySelector("[data-more]") || box.querySelector("[data-close]");
        if (nb) nb.focus();
      } else if (b.hasAttribute("data-close")) {
        box.remove();
      }
    });
    return box;
  }

  function show(opts) {
    opts = opts || {};
    if (!HAS_DOM || !opts.anchor || !opts.error) return null;
    var old = opts.anchor.nextElementSibling;
    if (old && old.classList && old.classList.contains("bc")) old.remove();
    var input = { lang: opts.lang || "python", code: opts.code, error: opts.error };
    if (input.lang === "python") input.frame = pyFrame(opts.py, opts.code);
    else if (opts.db) input.tables = sqlTables(opts.db);
    var d = diagnose(input), box = render(d, opts);
    opts.anchor.after(box);
    return d;
  }

  var API = { diagnose: diagnose, show: show, parsePyError: parsePyError, closest: closest, balance: bal, _pyhelp: PYHELP };
  if (HAS_DOM) root.AO17BotaCoach = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : this);
