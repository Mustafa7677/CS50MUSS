/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Exam Lab: есеп генераторларының ядросы (window.XLG). Әр генератор (шаблон) сид бойынша жаңа нұсқа жасайды: тек сандар емес,
   циклдің шекарасы, шарттың түрі, деректер құрылымы, басу реті, шеткі жағдайлар ауысады. Код C++ және Java нұсқасында жасалады.
   Трасса есептерінің жауабын интерпретатор (xl-interp.js) есептейді, ал tools/examlab_verify.js әр шаблонның нұсқаларын g++ және
   javac-пен компиляциялап, нәтижесі бірдей екенін тексереді. Бұл файлда: дағдылар, 7 деңгей, кездейсоқ сандар, код құрастырушы,
   «Код не басады?» (trace) және «Қатені тап» (bug) шаблондары. Тұзақтар мен теория - xl-traps.js, паттерндер мен есептер - xl-problems.js. */
(function (G) {
  "use strict";
  const XLI = typeof module !== "undefined" && module.exports ? require("./xl-interp.js") : G.XLI;

  // ================================================================ Дағдылар мен деңгейлер
  const GROUPS = [
    ["basics", "Syntax & Basics", "Синтаксис және негіздер"],
    ["loops", "Loops & Arrays", "Циклдар мен массивтер"],
    ["algo", "Algorithms", "Алгоритмдер"],
    ["oop", "Object-Oriented Programming", "Объектіге бағытталған бағдарламалау"],
    ["complex", "Complex Problem Solving", "Күрделі есеп шығару"],
  ];
  const SKILLS = {
    types: ["Типтер және бүтін бөлу", "basics"], ops: ["Операторлар, ++ және --", "basics"], cond: ["Шарттар: if, switch", "basics"],
    loop: ["Циклдар", "loops"], nested: ["Кірістірілген циклдар", "loops"], arr: ["Массивтер", "loops"], str: ["Жолдар", "loops"], func: ["Функциялар", "loops"],
    matrix: ["Матрица", "algo"], rec: ["Рекурсия", "algo"], ptr: ["Көрсеткіштер мен сілтемелер", "algo"], cx: ["Күрделілік (Big-O)", "algo"],
    oop: ["Класс және конструктор", "oop"], inherit: ["Мұрагерлік және полиморфизм", "oop"], stat: ["static мүшелер", "oop"], exc: ["Ерекшеліктер", "oop"], jstr: ["Жол нысандары, == және equals", "oop"], mem: ["Жад: стек және үйінді", "oop"],
    freq: ["Жиілікті санау", "algo"], twoptr: ["Екі көрсеткіш", "algo"], window: ["Жылжымалы терезе", "algo"], prefix: ["Префикс қосынды", "algo"],
    bsearch: ["Екілік іздеу", "algo"], stack: ["Стек", "algo"], backtrack: ["Бэктрекинг", "complex"], dp: ["Динамикалық бағдарламалау", "complex"], complex: ["Аралас күрделі есептер", "complex"],
  };
  const LEVELS = [
    { n: 1, en: "Beginner", kk: "Синтаксис, айнымалылар", skills: ["types", "ops"] },
    { n: 2, en: "Basic", kk: "if, else, циклдар", skills: ["cond", "loop", "nested"] },
    { n: 3, en: "Intermediate", kk: "Массивтер, жолдар, функциялар", skills: ["arr", "str", "func"] },
    { n: 4, en: "Advanced", kk: "Матрица, рекурсия, көрсеткіштер", skills: ["matrix", "rec", "ptr"] },
    { n: 5, en: "Exam", kk: "Бірнеше тақырып араласқан есептер", skills: ["oop", "stat", "jstr", "exc", "mem", "cx"] },
    { n: 6, en: "Expert", kk: "Күрделі алгоритмдер, жасырын жағдайлар", skills: ["inherit", "freq", "twoptr", "window", "prefix", "bsearch", "stack"] },
    { n: 7, en: "Boss", kk: "Бұрын кездеспеген күрделі есептер", skills: ["backtrack", "dp", "complex"] },
  ];
  const KINDS = { trace: "Код нәтижесі", bug: "Қатені тап", trap: "Емтихан тұзағы", theory: "Теория", pattern: "Паттернді таны", problem: "Алгоритмдік есеп" };

  // ================================================================ Кездейсоқ сандар (сид бойынша қайталанады)
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
    f.pick = (xs) => xs[Math.floor(f() * xs.length)];
    f.chance = (p) => f() < p;
    f.shuffle = (xs) => { const a2 = xs.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; };
    f.arr = (n, lo, hi) => Array.from({ length: n }, () => f.int(lo, hi));
    f.distinct = (n, lo, hi) => { const s = new Set(); while (s.size < n) s.add(f.int(lo, hi)); return [...s]; };
    return f;
  }

  // ================================================================ Код құрастырушы
  const IND = "    ";
  const indent = (code, k) => code.split("\n").map((l) => (l.trim() ? IND.repeat(k) + l : "")).join("\n");
  function B(lang) {
    const C = lang === "cpp";
    const b = {
      C, J: !C, lang,
      str: C ? "string" : "String", bool: C ? "bool" : "boolean",
      arr: (t, n, vals) => (C ? `${t} ${n}[] = {${vals.join(", ")}};` : `${t}[] ${n} = {${vals.join(", ")}};`),
      newArr: (t, n, size) => (C ? `${t} ${n}[${size}];` : `${t}[] ${n} = new ${t}[${size}];`),
      mat: (t, n, r, c) => (C ? `${t} ${n}[${r}][${c}];` : `${t}[][] ${n} = new ${t}[${r}][${c}];`),
      at: (s, i) => (C ? `${s}[${i}]` : `${s}.charAt(${i})`),
      slen: (s) => `${s}.length()`,
      print: (e) => (C ? `cout << ${e};` : `System.out.print(${e});`),
      println: (e) => (C ? (e === undefined ? "cout << endl;" : `cout << ${e} << endl;`) : `System.out.println(${e === undefined ? "" : e});`),
      printSp: (e) => (C ? `cout << ${e} << " ";` : `System.out.print(${/^[\w.\[\]()]+$/.test(e) ? e : "(" + e + ")"} + " ");`),
      printAll: (...es) => (C ? `cout << ${es.join(' << " " << ')} << endl;` : `System.out.println(${es.map((e, i) => (i === 0 && !/^"/.test(e) ? `"" + ${/^[\w.\[\]()]+$/.test(e) ? e : "(" + e + ")"}` : /^[\w.\[\]()]+$/.test(e) || /^"/.test(e) ? e : "(" + e + ")")).join(' + " " + ')});`),
      fn: (ret, name, params) => (C ? `${ret} ${name}(${params})` : `static ${ret === "bool" ? "boolean" : ret === "string" ? "String" : ret} ${name}(${params.replace(/\bbool\b/g, "boolean").replace(/\bstring\b/g, "String")})`),
      cast: (t, e) => `(${t}) ${e}`,
      // толық бағдарлама
      prog: (main, opts) => {
        opts = opts || {};
        const fns = opts.fns || [], classes = opts.classes || "";
        if (C) {
          const all = [classes, ...fns, main].join("\n");
          const inc = ["iostream"];
          if (/\bstring\b/.test(all)) inc.push("string");
          if (/\bvector</.test(all)) inc.push("vector");
          if (/\b(sort|swap|reverse|max|min)\(/.test(all)) inc.push("algorithm");
          if (/\bmap</.test(all)) inc.push("map");
          if (/\bstack</.test(all)) inc.push("stack");
          if (/\bqueue</.test(all)) inc.push("queue");
          if (/\bset</.test(all)) inc.push("set");
          if (/\bruntime_error\b|\bexception\b/.test(all)) inc.push("stdexcept");
          if (/setprecision/.test(all)) inc.push("iomanip");
          let s = inc.map((h) => `#include <${h}>`).join("\n") + "\nusing namespace std;\n\n";
          if (classes) s += classes.trim() + "\n\n";
          if (opts.globals) s += opts.globals.trim() + "\n\n";
          for (const f of fns) s += f.trim() + "\n\n";
          s += "int main() {\n" + indent(main.trim(), 1) + "\n" + IND + "return 0;\n}\n";
          return s;
        }
        const all = [classes, ...fns, main].join("\n");
        let s = /\b(Arrays|ArrayList|List<|Map<|HashMap|TreeMap|Scanner|Stack<|Deque|ArrayDeque|Queue|LinkedList|Set<|HashSet|TreeSet|Collections)\b/.test(all) ? "import java.util.*;\n\n" : "";
        if (classes) s += classes.trim() + "\n\n";
        s += "public class Main {\n";
        if (opts.globals) s += indent(opts.globals.trim(), 1) + "\n\n";
        for (const f of fns) s += indent(f.trim(), 1) + "\n\n";
        s += IND + "public static void main(String[] args) {\n" + indent(main.trim(), 2) + "\n" + IND + "}\n}\n";
        return s;
      },
    };
    return b;
  }

  // ================================================================ Тіркеу және көмекшілер
  const TPL = [];   // барлық шаблондар
  const BY = new Map();
  function T(def) {
    def.langs = def.langs || ["cpp", "java"];
    TPL.push(def); BY.set(def.id, def);
    return def;
  }
  const run = (code, lang, input) => XLI.run(code, { lang, input: input || "", maxSteps: 3e6 });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const code = (s) => `<code>${esc(s)}</code>`;
  const lineOf = (src, needle, from) => { const ls = src.split("\n"); for (let i = (from || 0); i < ls.length; i++) if (ls[i].includes(needle)) return i + 1; return 0; };
  const normOut = (s) => String(s).replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").replace(/\n+$/, "");
  const shownOut = (s) => (s === "" ? "(бос шығыс)" : s);
  const LN = { cpp: "C++", java: "Java" };

  // Жалпы «трасса» есебі: код жасалады, жауабын интерпретатор табады
  function traceItem(t, r, lang, mk) {
    const b = B(lang);
    const x = mk(r, b);
    const res = run(x.code, lang, x.input);
    if (!res.ok) throw new Error(`${t.id}: интерпретатор қатесі: ${res.error.msg}`);
    return {
      kind: "trace", prompt: x.prompt || "Код не басып шығарады? Компиляторсыз, қадам бойынша ойда орында.",
      code: x.code, answer: res.out, steps: res.steps,
      explain: typeof x.explain === "function" ? x.explain(res.out) : x.explain,
      hints: x.hints || [
        "Әр айнымалының мәнін кесте етіп жаз: бір жол - бір қадам.",
        x.focus || "Циклдің әр айналымында шарт қашан жалған болатынын тексер.",
        "Алғашқы екі-үш айналымды толық орында, сосын заңдылықты ізде.",
        "Visual Debugger-ді аш да, қадам бойынша салыстыр.",
      ],
      traceable: true,
    };
  }

  // ================================================================ L1: типтер мен операторлар
  T({ id: "t-intdiv", kind: "trace", level: 1, skills: ["types"], title: "Бүтін бөлу мен қалдық",
    gen: (r, lang) => traceItem(BY.get("t-intdiv"), r, lang, (r2, b) => {
      const a = r2.int(11, 47) * (r2.chance(0.3) ? -1 : 1), d = r2.int(2, 9);
      const form = r2.pick([0, 1, 2]);
      const dbl = form === 0 ? b.cast("double", "a") + " / b" : form === 1 ? "a / " + b.cast("double", "b") : "a / b * 1.0";
      const lines = [`int a = ${a}, b = ${d};`, `int q = a / b;`, `int m = a % b;`, `double x = ${dbl};`, b.printAll("q", "m", "x")];
      return {
        code: b.prog(lines.join("\n")),
        focus: "int / int әрқашан бүтін: бөлшек бөлігі нөлге қарай тасталады. Қалдықтың таңбасы бөлінгіштің таңбасымен бірдей.",
        explain: (out) => `<p>${code(`${a} / ${d}`)} - екі бүтін сан, сондықтан нәтиже де бүтін: бөлшек бөлігі нөлге қарай тасталады (${Math.trunc(a / d)}). ${code(`${a} % ${d}`)} = ${a % d}: C++ мен Java-да қалдықтың таңбасы бөлінгіштікімен бірдей. ${form === 2 ? `${code("a / b * 1.0")}: алдымен бүтін бөлу орындалады (${Math.trunc(a / d)}), сосын ғана 1.0-ге көбейтіледі, сондықтан бөлшек жоғалып кеткен.` : "Біреуі double-ға түрлендірілсе, бөлу нақты санмен жүреді."} ${lang === "java" ? "Java double-ды ең қысқа дәл түрде басады (мысалы 3.3333333333333335)." : "C++ cout double-ды әдепкіде 6 мәнді цифрмен басады."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-incr", kind: "trace", level: 1, skills: ["ops"], title: "++ және -- реті",
    gen: (r, lang) => traceItem(BY.get("t-incr"), r, lang, (r2, b) => {
      const x0 = r2.int(2, 9), k = r2.int(1, 5);
      const pool = [`y = x++ + ${k};`, `y = ++x * ${k};`, `y = x-- - ${k};`, `y = --x + ${k};`, `y += x++;`, `x += y--;`, `y = x++ * 2;`];
      const ops = r2.shuffle(pool).slice(0, 3);
      return {
        code: b.prog([`int x = ${x0};`, "int y = 0;", ...ops, b.printAll("x", "y")].join("\n")),
        focus: "x++ алдымен ескі мәнді береді, сосын арттырады; ++x алдымен арттырады, сосын жаңа мәнді береді.",
        explain: (out) => `<p>Постфикс ${code("x++")} өрнекке ескі мәнді береді, ал айнымалы кейін өзгереді. Префикс ${code("++x")} айнымалыны алдымен өзгертіп, жаңа мәнді береді. Қадамдар: ${ops.map(code).join(", ")}.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-char", kind: "trace", level: 1, skills: ["types", "ops"], title: "Таңба арифметикасы",
    gen: (r, lang) => traceItem(BY.get("t-char"), r, lang, (r2, b) => {
      const c0 = String.fromCharCode(97 + r2.int(0, 15)), k = r2.int(1, 6);
      const v = r2.pick([0, 1, 2]);
      const lines = [`char c = '${c0}';`, `c += ${k};`, `int d = c - 'a';`];
      if (v === 0) lines.push(b.printAll("c", "d"), b.println("c + 1"));
      else if (v === 1) lines.push(`char e = (char) (c + 1);`, b.printAll("c", "e", "d"));
      else lines.push(b.C ? "cout << c << d << endl;" : 'System.out.println(c + d);');
      return {
        code: b.prog(lines.join("\n")),
        focus: "char - бұл сан (таңба коды). char + int нәтижесі int болады, ал int-ті басқанда сан шығады.",
        explain: (out) => `<p>Таңба ішінде кодымен сақталады: '${c0}' + ${k} = '${String.fromCharCode(c0.charCodeAt(0) + k)}'. ${code("c - 'a'")} - алфавиттегі орны. ${v === 0 ? `${code("c + 1")} - char + int = int, сондықтан таңба емес, сан басылады.` : v === 2 ? (b.J ? `Java-да ${code("c + d")}: char + int = int, сондықтан екеуі сан ретінде қосылады - жол емес!` : `C++-та ${code("cout << c << d")} екі бөлек басу: алдымен таңба, сосын сан.`) : `${code("(char) (c + 1)")} қайтадан таңбаға түрлендіреді.`}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-prec", kind: "trace", level: 1, skills: ["ops", "types"], title: "Амалдардың басымдығы",
    gen: (r, lang) => traceItem(BY.get("t-prec"), r, lang, (r2, b) => {
      const v = r2.arr(6, 2, 9);
      const exprs = r2.shuffle([`a + b * c - d / e % f`, `a - b - c + d * e / f`, `(a + b) * c % d - e`, `a / b * b + a % b`, `a * b % c * d`, `a - (b - c) * d / e`]).slice(0, 2);
      return {
        code: b.prog([`int a = ${v[0]}, b = ${v[1]}, c = ${v[2]}, d = ${v[3]}, e = ${v[4]}, f = ${v[5]};`, `int r1 = ${exprs[0]};`, `int r2 = ${exprs[1]};`, b.printAll("r1", "r2")].join("\n")),
        focus: "* / % бір деңгейде және солдан оңға орындалады; + және - олардан кейін.",
        explain: (out) => `<p>Басымдық: алдымен ${code("* / %")} (солдан оңға), сосын ${code("+ -")}. Бүтін бөлу бөлшекті тастайтынын ұмытпа. Мысалы ${code("a / b * b + a % b")} әрқашан a-ға тең.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-swap", kind: "trace", level: 1, skills: ["ops"], title: "Меншіктеу тізбегі",
    gen: (r, lang) => traceItem(BY.get("t-swap"), r, lang, (r2, b) => {
      const a = r2.int(2, 20), c = r2.int(2, 20);
      const v = r2.pick([0, 1, 2]);
      const seq = v === 0 ? ["a = a + b;", "b = a - b;", "a = a - b;"] : v === 1 ? ["a = b;", "b = a;"] : ["int t = a;", "a = b * 2;", "b = t + a;"];
      return {
        code: b.prog([`int a = ${a}, b = ${c};`, ...seq, b.printAll("a", "b")].join("\n")),
        focus: "Әр меншіктеуден кейін айнымалының ескі мәні жоғалады.",
        explain: (out) => `<p>${v === 1 ? `${code("a = b; b = a;")} - мәндерді ауыстырмайды: бірінші жолдан кейін a-ның ескі мәні жоғалады, сондықтан екеуі де ${c} болады.` : v === 0 ? "Үшінші айнымалысыз ауыстыру: қосынды мен айырма арқылы." : "Уақытша айнымалы ескі мәнді сақтап қалады."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });

  // ================================================================ L2: шарттар мен циклдар
  T({ id: "t-if", kind: "trace", level: 2, skills: ["cond"], title: "if / else if тізбегі",
    gen: (r, lang) => traceItem(BY.get("t-if"), r, lang, (r2, b) => {
      const xs = r2.distinct(3, 35, 99);
      const order = r2.chance(0.5) ? [50, 70, 85] : [85, 70, 50];
      const nested = r2.chance(0.4);
      const lines = [b.arr("int", "scores", xs), b.C ? "for (int i = 0; i < 3; i++) {" : "for (int i = 0; i < scores.length; i++) {", "    int s = scores[i];"];
      if (nested) lines.push(`    if (s >= ${order[0]})`, `        if (s % 2 == 0) ${b.print('"A"')}`, `        else ${b.print('"B"')}`, `    else ${b.print('"C"')}`);
      else lines.push(`    if (s >= ${order[0]}) ${b.print('"A"')}`, `    else if (s >= ${order[1]}) ${b.print('"B"')}`, `    else if (s >= ${order[2]}) ${b.print('"C"')}`, `    else ${b.print('"D"')}`);
      lines.push("}");
      return {
        code: b.prog(lines.join("\n")),
        focus: nested ? "else ең жақын (жабылмаған) if-ке жатады, шегініске қарамайды." : "else if тізбегінде бірінші ақиқат шарт қана орындалады.",
        explain: (out) => `<p>${nested ? `«Ілулі else»: ${code("else")} шегініс бойынша емес, ең жақын if-ке тиесілі. Сондықтан ${code(`s >= ${order[0]}`)} жалған болса, ештеңе басылмайды.` : order[0] === 50 ? `Шарттардың реті қате: ${code("s >= 50")} бірінші тексеріледі, сондықтан 70 мен 85-тен жоғары баға да «A» алады - келесі тармақтарға кезек келмейді.` : "Шарттар үлкеннен кішіге қарай тексеріледі, бірінші ақиқат тармақ орындалады."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-loop", kind: "trace", level: 2, skills: ["loop"], title: "Цикл және жинақтау",
    gen: (r, lang) => traceItem(BY.get("t-loop"), r, lang, (r2, b) => {
      const s = r2.int(0, 5), e = r2.int(12, 30), k = r2.int(1, 4), m = r2.int(2, 5), rr = r2.int(0, m - 1);
      const cmp = r2.pick(["<", "<="]);
      const acc = r2.pick(["sum += i;", "cnt++;", "sum += i % 4;", "last = i;"]);
      const vars = acc.startsWith("cnt") ? "int cnt = 0;" : acc.startsWith("last") ? "int last = -1;" : "int sum = 0;";
      const out = acc.startsWith("cnt") ? "cnt" : acc.startsWith("last") ? "last" : "sum";
      return {
        code: b.prog([vars, `for (int i = ${s}; i ${cmp} ${e}; i += ${k}) {`, `    if (i % ${m} == ${rr}) {`, `        ${acc}`, "    }", "}", b.println(out)].join("\n")),
        focus: `i мәндерін жаз: ${s}, ${s + k}, ${s + 2 * k}, ... Шекара ${cmp} ${e} - соңғы мән кіре ме?`,
        explain: (out2) => { const vals = []; for (let i = s; cmp === "<" ? i < e : i <= e; i += k) if (i % m === rr) vals.push(i); return `<p>Шартқа сай келетін i мәндері: ${vals.join(", ") || "жоқ"}. ${code(acc)} әр қайсысында орындалады.</p><p>Нәтиже: ${code(out2.trim())}</p>`; },
      };
    }) });
  T({ id: "t-digits", kind: "trace", level: 2, skills: ["loop"], title: "Сан цифрлары: while",
    gen: (r, lang) => traceItem(BY.get("t-digits"), r, lang, (r2, b) => {
      const n = r2.int(1000, 98765);
      const v = r2.pick(["sum", "rev", "even", "max"]);
      const body = { sum: ["s += d;"], rev: ["s = s * 10 + d;"], even: ["if (d % 2 == 0) s++;"], max: ["if (d > s) s = d;"] }[v];
      return {
        code: b.prog([`int n = ${n};`, "int s = 0;", "while (n > 0) {", "    int d = n % 10;", ...body.map((x) => "    " + x), "    n /= 10;", "}", b.printAll("s", "n")].join("\n")),
        focus: "n % 10 - соңғы цифр, n / 10 - соңғы цифрды алып тастайды. Цикл n = 0 болғанда тоқтайды.",
        explain: (out) => `<p>Цифрлар оңнан солға қарай алынады: ${String(n).split("").reverse().join(", ")}. ${v === "rev" ? "s = s * 10 + d санды керісінше құрайды." : v === "sum" ? "s - цифрлар қосындысы." : v === "even" ? "s - жұп цифрлар саны." : "s - ең үлкен цифр."} Циклден кейін n = 0.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-nested", kind: "trace", level: 2, skills: ["nested", "loop"], title: "Кірістірілген циклдар",
    gen: (r, lang) => traceItem(BY.get("t-nested"), r, lang, (r2, b) => {
      const n = r2.int(3, 5);
      const inner = r2.pick([["1", "<=", "i"], ["0", "<", "i"], ["i", "<=", String(n)], ["1", "<=", String(n) + " - i"], ["i", "<", String(n)]]);
      const body = r2.pick(["x += j;", "x += i * j;", "x++;", "x += i - j;"]);
      return {
        code: b.prog(["int x = 0;", `for (int i = 1; i <= ${n}; i++) {`, `    for (int j = ${inner[0]}; j ${inner[1]} ${inner[2]}; j++) {`, `        ${body}`, "    }", "}", b.print("x")].join("\n")),
        focus: "Сыртқы циклдің әр i мәні үшін ішкі цикл толық айналады. i бойынша кесте құр: i, j-дің мәндері, x.",
        explain: (out) => {
          const rows = [];
          for (let i = 1; i <= n; i++) {
            const js = [];
            const lo = inner[0] === "i" ? i : +inner[0];
            const hi = inner[2] === "i" ? i : inner[2].includes("- i") ? n - i : +inner[2];
            for (let j = lo; inner[1] === "<" ? j < hi : j <= hi; j++) js.push(j);
            rows.push(`i = ${i}: j = ${js.join(", ") || "(ішкі цикл айналмайды)"}`);
          }
          return `<p>${rows.join("<br>")}</p><p>Әр (i, j) жұбы үшін ${code(body)} орындалады. Нәтиже: ${code(out.trim())}</p>`;
        },
      };
    }) });
  T({ id: "t-breakcont", kind: "trace", level: 2, skills: ["loop", "cond"], title: "break және continue",
    gen: (r, lang) => traceItem(BY.get("t-breakcont"), r, lang, (r2, b) => {
      const n = r2.int(12, 25), cm = r2.int(2, 4), bm = r2.int(5, 9);
      const order = r2.chance(0.5);
      const cont = `    if (i % ${cm} == 0) continue;`, brk = `    if (i % ${bm} == 0) break;`;
      return {
        code: b.prog([`for (int i = 1; i <= ${n}; i++) {`, order ? cont : brk, order ? brk : cont, "    " + b.printSp("i"), "}"].join("\n")),
        focus: "continue - келесі айналымға өтеді (төмендегі жолдар орындалмайды), break - циклден мүлде шығады.",
        explain: (out) => `<p>${order ? `continue бірінші тұр: ${cm}-ге бөлінетін сандарда break тексерілмейді де.` : `break бірінші тұр: ${bm}-ге бөлінетін бірінші санда цикл тоқтайды.`} Басылған сандар: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-dowhile", kind: "trace", level: 2, skills: ["loop"], title: "do-while кем дегенде бір рет",
    gen: (r, lang) => traceItem(BY.get("t-dowhile"), r, lang, (r2, b) => {
      const x0 = r2.int(5, 40), lim = r2.int(1, 30), k = r2.int(2, 7);
      const useDo = r2.chance(0.7);
      const lines = [`int x = ${x0};`, "int cnt = 0;"];
      if (useDo) lines.push("do {", `    x -= ${k};`, "    cnt++;", `} while (x > ${lim});`);
      else lines.push(`while (x > ${lim}) {`, `    x -= ${k};`, "    cnt++;", "}");
      lines.push(b.printAll("x", "cnt"));
      return {
        code: b.prog(lines.join("\n")),
        focus: useDo ? "do-while денесі шарт тексерілгенге дейін орындалады." : "while шартты алдымен тексереді.",
        explain: (out) => `<p>${useDo ? `do-while денесі шартқа қарамай бір рет орындалады${x0 <= lim ? ` - бастапқы x = ${x0} шартқа (x > ${lim}) сай келмесе де.` : "."}` : `while алдымен шартты тексереді${x0 <= lim ? `: x = ${x0}, ал шарт x > ${lim} бірден жалған, сондықтан дене бірде-бір рет орындалмайды.` : "."}`}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-shape", kind: "trace", level: 2, skills: ["nested"], title: "Пішін басу",
    gen: (r, lang) => traceItem(BY.get("t-shape"), r, lang, (r2, b) => {
      const n = r2.int(3, 5);
      const v = r2.pick([0, 1, 2, 3]);
      const inner = [["1", "<=", "i", "j"], ["i", "<=", String(n), "j"], ["1", "<=", String(n) + " - i + 1", "i"], ["1", "<=", "i", "(i + j) % 2"]][v];
      return {
        prompt: "Код қандай пішін басады? Барлық жолды жаз.",
        code: b.prog([`for (int i = 1; i <= ${n}; i++) {`, `    for (int j = ${inner[0]}; j ${inner[1]} ${inner[2]}; j++) {`, `        ${b.print(inner[3])}`, "    }", "    " + b.println(), "}"].join("\n")),
        focus: "Сыртқы цикл - жол нөмірі, ішкі цикл - бір жолдағы таңбалар.",
        explain: (out) => `<p>Әр жол - сыртқы циклдің бір айналымы. Жол i-де ішкі цикл ${code(`j = ${inner[0]}; j ${inner[1]} ${inner[2]}`)} бойынша айналады.</p><pre>${esc(out)}</pre>`,
      };
    }) });

  // ================================================================ L3: массивтер, жолдар, функциялар
  T({ id: "t-arr-scan", kind: "trace", level: 3, skills: ["arr"], title: "Массивті аралау",
    gen: (r, lang) => traceItem(BY.get("t-arr-scan"), r, lang, (r2, b) => {
      const n = r2.int(6, 8);
      const a = r2.arr(n, -9, 30);
      const v = r2.pick(["max", "idx", "second", "above"]);
      const len = b.C ? String(n) : "a.length";
      let body;
      if (v === "max") body = ["int best = a[0];", `for (int i = 1; i < ${len}; i++)`, "    if (a[i] > best) best = a[i];", b.println("best")];
      else if (v === "idx") body = ["int pos = 0;", `for (int i = 1; i < ${len}; i++)`, "    if (a[i] <= a[pos]) pos = i;", b.printAll("pos", "a[pos]")];
      else if (v === "second") body = ["int m1 = -100, m2 = -100;", `for (int i = 0; i < ${len}; i++) {`, "    if (a[i] > m1) { m2 = m1; m1 = a[i]; }", "    else if (a[i] > m2) m2 = a[i];", "}", b.printAll("m1", "m2")];
      else body = ["int s = 0;", `for (int i = 0; i < ${len}; i++) s += a[i];`, `int avg = s / ${len};`, "int cnt = 0;", `for (int i = 0; i < ${len}; i++)`, "    if (a[i] > avg) cnt++;", b.printAll("avg", "cnt")];
      return {
        code: b.prog([b.arr("int", "a", a), ...body].join("\n")),
        focus: v === "idx" ? "<= белгісіне назар аудар: тең мән кездессе, орын ауыса ма?" : "Әр қадамда салыстыратын мәнді жаңарт.",
        explain: (out) => `<p>Массив: [${a.join(", ")}]. ${v === "idx" ? `${code("<=")} болғандықтан тең ең кіші мәндердің соңғысының орны қалады.` : v === "second" ? "Жаңа максимум келгенде ескі максимум екінші орынға түседі." : v === "above" ? "Орта мән бүтін бөлумен есептеледі." : "best массивтің бірінші элементінен басталады - 0-ден емес, сондықтан теріс сандарда да дұрыс."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-arr-shift", kind: "trace", level: 3, skills: ["arr"], title: "Массивті орнында өзгерту",
    gen: (r, lang) => traceItem(BY.get("t-arr-shift"), r, lang, (r2, b) => {
      const n = r2.int(5, 7);
      const a = r2.arr(n, 1, 9);
      const v = r2.pick(["rev", "left", "right-bug", "pairs"]);
      const L = b.C ? String(n) : "a.length";
      let body;
      if (v === "rev") body = [`for (int i = 0; i < ${L} / 2; i++) {`, "    int t = a[i];", `    a[i] = a[${L} - 1 - i];`, `    a[${L} - 1 - i] = t;`, "}"];
      else if (v === "left") body = ["int first = a[0];", `for (int i = 0; i < ${L} - 1; i++) a[i] = a[i + 1];`, `a[${L} - 1] = first;`];
      else if (v === "right-bug") body = [`for (int i = 1; i < ${L}; i++) a[i] = a[i - 1];`];
      else body = [`for (int i = 0; i + 1 < ${L}; i += 2) {`, "    int t = a[i];", "    a[i] = a[i + 1];", "    a[i + 1] = t;", "}"];
      return {
        code: b.prog([b.arr("int", "a", a), ...body, `for (int i = 0; i < ${L}; i++) ${b.printSp("a[i]")}`].join("\n")),
        focus: v === "right-bug" ? "Оңға жылжытқанда солдан бастасаң, бір мән бүкіл массивке тарап кетеді." : "Әр меншіктеуден кейін массивтің күйін жаз.",
        explain: (out) => `<p>Бастапқы: [${a.join(", ")}]. ${v === "right-bug" ? `${code("a[i] = a[i - 1]")} солдан оңға жүргенде a[0] мәні бәріне көшеді: бұл - жиі кездесетін қате. Дұрыс жылжыту оңнан солға жүреді.` : v === "rev" ? "Цикл ортаға дейін жүреді: әр қадамда шеткі екі элемент алмасады." : v === "left" ? "Бірінші элемент уақытша сақталып, соңына қойылады." : "Көрші жұптар алмасады; тақ ұзындықта соңғы элемент орнында қалады."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-arr-acc", kind: "trace", level: 3, skills: ["arr", "loop"], title: "Алдыңғы элементке тәуелді жаңарту",
    gen: (r, lang) => traceItem(BY.get("t-arr-acc"), r, lang, (r2, b) => {
      const n = r2.int(5, 6);
      const a = r2.arr(n, 1, 6);
      const back = r2.chance(0.5);
      const f = r2.pick(["a[i] += a[i - 1];", "a[i] = a[i] * 2 - a[i - 1];", "a[i] = a[i - 1] + a[i] % 3;"]);
      const L = b.C ? String(n) : "a.length";
      const loop = back ? `for (int i = ${L} - 1; i >= 1; i--)` : `for (int i = 1; i < ${L}; i++)`;
      return {
        code: b.prog([b.arr("int", "a", a), `${loop} ${f}`, `for (int x : a) ${b.printSp("x")}`].join("\n")),
        focus: back ? "Оңнан солға жүргенде a[i - 1] әлі өзгермеген." : "Солдан оңға жүргенде a[i - 1] жаңа (өзгерген) мән.",
        explain: (out) => `<p>Бастапқы: [${a.join(", ")}]. Бағыт маңызды: ${back ? "оңнан солға жүргенде әр жаңарту ескі көршіні пайдаланады." : "солдан оңға жүргенде жаңарған мән келесі қадамға беріледі (префикс қосынды осылай жасалады)."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-str", kind: "trace", level: 3, skills: ["str"], title: "Жолмен жұмыс",
    gen: (r, lang) => traceItem(BY.get("t-str"), r, lang, (r2, b) => {
      const w = r2.pick(["programming", "algorithm", "exam", "university", "astana", "abracadabra", "pointer", "recursion", "midterm"]);
      const v = r2.pick(["vowels", "rev-skip", "upper", "pairs"]);
      const S = b.str;
      let body;
      if (v === "vowels") body = ["int v = 0;", `for (int i = 0; i < ${b.slen("s")}; i++) {`, `    char c = ${b.at("s", "i")};`, "    if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') v++;", "}", b.printAll("v", b.slen("s") + " - v")];
      else if (v === "rev-skip") body = [`${S} t = "";`, `for (int i = ${b.slen("s")} - 1; i >= 0; i -= 2) t += ${b.at("s", "i")};`, b.println("t")];
      else if (v === "upper") body = [`${S} t = "";`, `for (int i = 0; i < ${b.slen("s")}; i++) {`, `    char c = ${b.at("s", "i")};`, "    if (i % 2 == 0) c = (char) (c - 'a' + 'A');", "    t += c;", "}", b.println("t")];
      else body = ["int cnt = 0;", `for (int i = 0; i + 1 < ${b.slen("s")}; i++)`, `    if (${b.at("s", "i")} == ${b.at("s", "i + 1")} || ${b.at("s", "i")} == 'a') cnt++;`, b.println("cnt")];
      return {
        code: b.prog([`${S} s = "${w}";`, ...body].join("\n")),
        focus: "Жолдың индекстері 0-ден басталады, соңғысы length() - 1.",
        explain: (out) => `<p>s = "${w}", ұзындығы ${w.length}. ${v === "rev-skip" ? "Соңынан бастап бір таңба аттап жүреміз." : v === "upper" ? "Жұп индекстегі әріп бас әріпке ауысады: 'a' мен 'A' кодтарының айырмасы тұрақты." : v === "vowels" ? "Дауысты әріптер саналады." : "Екі көрші бірдей не бірінші 'a' болса, санауыш артады."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-func", kind: "trace", level: 3, skills: ["func"], title: "Функция және мәнмен беру",
    gen: (r, lang) => traceItem(BY.get("t-func"), r, lang, (r2, b) => {
      const a0 = r2.int(2, 9), k = r2.int(2, 5);
      const v = r2.pick([0, 1]);
      const fns = v === 0
        ? [`${b.fn("int", "f", "int x")} {\n    x = x * ${k};\n    return x + 1;\n}`]
        : [`${b.fn("int", "g", "int x")} {\n    return x * x;\n}`, `${b.fn("int", "f", "int x")} {\n    x++;\n    return g(x) - x;\n}`];
      return {
        code: b.prog([`int a = ${a0};`, "int r = f(a);", "r = r + f(r % 5);", b.printAll("a", "r")].join("\n"), { fns }),
        focus: "Параметр - аргументтің көшірмесі. Функция ішіндегі x өзгерсе, a өзгермейді.",
        explain: (out) => `<p>int параметр мәнмен беріледі: функция көшірмемен жұмыс істейді, сондықтан ${code("a")} = ${a0} күйінде қалады. ${code("f(r % 5)")}: алдымен аргумент есептеледі, сосын функция шақырылады.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-func-arr", kind: "trace", level: 3, skills: ["func", "arr"], title: "Массивті функцияға беру",
    gen: (r, lang) => traceItem(BY.get("t-func-arr"), r, lang, (r2, b) => {
      const a = r2.arr(4, 1, 9), k = r2.int(2, 4);
      const fns = b.C
        ? [`void bump(int arr[], int n, int x) {\n    for (int i = 0; i < n; i++) arr[i] += x;\n    x = 0;\n}`]
        : [`static void bump(int[] arr, int n, int x) {\n    for (int i = 0; i < n; i++) arr[i] += x;\n    x = 0;\n}`];
      return {
        code: b.prog([b.arr("int", "a", a), `int x = ${k};`, "bump(a, 4, x);", "bump(a, 2, x);", "for (int i = 0; i < 4; i++) " + b.printSp("a[i]"), b.println("x")].join("\n"), { fns }),
        focus: b.C ? "Массив функцияға көрсеткіш ретінде беріледі: элементтердің өзгерісі сыртта да көрінеді." : "Массив - сілтеме: функция сол массивтің өзін өзгертеді. int x - көшірме.",
        explain: (out) => `<p>${b.C ? "C++-та массив параметрі көрсеткішке айналады (array decay)" : "Java-да массив айнымалысы нысанға сілтеме сақтайды"}, сондықтан ${code("arr[i] += x")} негізгі массивті өзгертеді. Ал ${code("x = 0")} тек жергілікті көшірмені өзгертеді: сыртқы x = ${k}.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });

  // ================================================================ L4: матрица, рекурсия, көрсеткіштер
  T({ id: "t-matrix", kind: "trace", level: 4, skills: ["matrix", "nested"], title: "Матрицаның диагональдары",
    gen: (r, lang) => traceItem(BY.get("t-matrix"), r, lang, (r2, b) => {
      const n = r2.int(3, 4), p = r2.int(1, 3), q = r2.int(0, 4);
      const v = r2.pick(["diag", "border", "rowmax", "transpose"]);
      const fill = [b.mat("int", "m", n, n), `for (int i = 0; i < ${n}; i++)`, `    for (int j = 0; j < ${n}; j++)`, `        m[i][j] = (i * ${p} + j * ${q}) % 7;`];
      let body;
      if (v === "diag") body = ["int d1 = 0, d2 = 0;", `for (int i = 0; i < ${n}; i++) {`, "    d1 += m[i][i];", `    d2 += m[i][${n} - 1 - i];`, "}", b.printAll("d1", "d2")];
      else if (v === "border") body = ["int s = 0;", `for (int i = 0; i < ${n}; i++)`, `    for (int j = 0; j < ${n}; j++)`, `        if (i == 0 || j == 0 || i == ${n} - 1 || j == ${n} - 1) s += m[i][j];`, b.println("s")];
      else if (v === "rowmax") body = [`for (int i = 0; i < ${n}; i++) {`, "    int best = m[i][0];", `    for (int j = 1; j < ${n}; j++) if (m[i][j] > best) best = m[i][j];`, "    " + b.printSp("best"), "}"];
      else body = [`for (int i = 0; i < ${n}; i++)`, `    for (int j = 0; j < ${n}; j++) {`, "        int t = m[i][j];", "        m[i][j] = m[j][i];", "        m[j][i] = t;", "    }", `for (int j = 0; j < ${n}; j++) ${b.printSp("m[0][j]")}`];
      return {
        code: b.prog([...fill, ...body].join("\n")),
        focus: v === "transpose" ? "j барлық бағанды аралаған соң, әр жұп екі рет алмасады!" : "Алдымен матрицаны толық жазып ал.",
        explain: (out) => { const m = []; for (let i = 0; i < n; i++) { m.push([]); for (let j = 0; j < n; j++) m[i].push((i * p + j * q) % 7); } return `<p>Матрица:<br>${m.map((rw) => rw.join(" ")).join("<br>")}</p><p>${v === "transpose" ? "Транспонирлеу цикл j = i + 1-ден басталуы керек еді: мұнда әр жұп екі рет алмасып, матрица бастапқы күйіне қайтады." : v === "diag" ? "Бас диагональ m[i][i], қосалқы диагональ m[i][n-1-i]." : v === "border" ? "Шеткі жол не шеткі баған элементтері қосылады." : "Әр жолдың максимумы басылады."}</p><p>Нәтиже: ${code(out.trim())}</p>`; },
      };
    }) });
  T({ id: "t-rec-print", kind: "trace", level: 4, skills: ["rec"], title: "Рекурсия: басу реті",
    gen: (r, lang) => traceItem(BY.get("t-rec-print"), r, lang, (r2, b) => {
      const n = r2.int(3, 5);
      const step = r2.pick(["n - 1", "n - 2", "n / 2"]);
      const pre = r2.chance(0.7), post = r2.chance(0.7) || !pre;
      const body = ["if (n <= 0) return;"];
      if (pre) body.push(b.printSp("n"));
      body.push(`f(${step});`);
      if (post) body.push(b.printSp("n * 10"));
      return {
        code: b.prog(`f(${n});`, { fns: [`${b.fn("void", "f", "int n")} {\n${body.map((x) => "    " + x).join("\n")}\n}`] }),
        focus: "Рекурсивті шақырудан бұрынғы басу - төмен түскенде, кейінгісі - кері қайтқанда орындалады.",
        explain: (out) => `<p>Шақырулар: f(${n}) → ${(() => { const s = []; let k = n; while (k > 0) { k = step === "n - 1" ? k - 1 : step === "n - 2" ? k - 2 : Math.trunc(k / 2); s.push(`f(${k})`); } return s.join(" → "); })()}. ${pre ? "Шақыруға дейінгі басу кему ретімен шығады" : ""}${pre && post ? ", ал " : ""}${post ? "шақырудан кейінгі басу стек босаған кезде - кері ретпен" : ""}.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-rec-val", kind: "trace", level: 4, skills: ["rec"], title: "Рекурсия: қайтарылатын мән",
    gen: (r, lang) => traceItem(BY.get("t-rec-val"), r, lang, (r2, b) => {
      const v = r2.pick(["digits", "pow", "gcd", "weird"]);
      let fn, call;
      if (v === "digits") { const x = r2.int(100, 99999); fn = `${b.fn("int", "f", "int n")} {\n    if (n < 10) return n;\n    return n % 10 + f(n / 10);\n}`; call = `f(${x})`; }
      else if (v === "pow") { const a = r2.int(2, 3), k = r2.int(3, 9); fn = `${b.fn("int", "f", "int a, int k")} {\n    if (k == 0) return 1;\n    int h = f(a, k / 2);\n    if (k % 2 == 0) return h * h;\n    return h * h * a;\n}`; call = `f(${a}, ${k})`; }
      else if (v === "gcd") { const x = r2.int(20, 120), y = r2.int(8, 60); fn = `${b.fn("int", "f", "int a, int b")} {\n    if (b == 0) return a;\n    return f(b, a % b);\n}`; call = `f(${x}, ${y})`; }
      else { const x = r2.int(4, 7); fn = `${b.fn("int", "f", "int n")} {\n    if (n <= 1) return 1;\n    return f(n - 1) + 2 * f(n - 2);\n}`; call = `f(${x})`; }
      return {
        code: b.prog([`int r = ${call};`, b.println("r")].join("\n"), { fns: [fn] }),
        focus: "Ең кіші (базалық) жағдайдан бастап кесте құр: f(0), f(1), f(2) ...",
        explain: (out) => `<p>${v === "gcd" ? "Евклид алгоритмі: f(a, b) = f(b, a % b), b = 0 болғанда a - ЕҮОБ." : v === "pow" ? "Жылдам дәреже: k-ны екіге бөліп, нәтижені квадраттаймыз; тақ k-да тағы a-ға көбейтеміз." : v === "digits" ? "Әр деңгей соңғы цифрды қосып, қалғанын рекурсияға береді." : "Мәндерді төменнен жоғары есепте: f(0) = f(1) = 1, f(n) = f(n-1) + 2f(n-2)."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-rec-calls", kind: "trace", level: 4, skills: ["rec", "cx"], title: "Рекурсивті шақырулар саны",
    gen: (r, lang) => traceItem(BY.get("t-rec-calls"), r, lang, (r2, b) => {
      const n = r2.int(4, 7);
      const base = r2.pick(["n < 2", "n <= 2"]);
      const glob = b.C ? "int calls = 0;" : "static int calls = 0;";
      return {
        code: b.prog([`int r = fib(${n});`, b.printAll("r", "calls")].join("\n"), { globals: glob, fns: [`${b.fn("int", "fib", "int n")} {\n    calls++;\n    if (${base}) return ${base === "n < 2" ? "n" : "1"};\n    return fib(n - 1) + fib(n - 2);\n}`] }),
        focus: "Шақыру ағашын сал: әр түйін екіге тармақталады. Жапырақтарды да сана.",
        explain: (out) => `<p>Әр fib(k) шақыруы (базалық емес болса) екі шақыру жасайды, сондықтан шақырулар саны экспоненциал өседі: бір мән қайта-қайта есептеледі. Мұны мемоизация (DP) шешеді.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-ptr", kind: "trace", level: 4, skills: ["ptr"], langs: ["cpp"], title: "Көрсеткіш арифметикасы",
    gen: (r, lang) => traceItem(BY.get("t-ptr"), r, lang, (r2, b) => {
      const a = r2.distinct(5, 1, 60), k = r2.int(1, 2);
      const v = r2.pick([0, 1, 2]);
      const body = [b.arr("int", "a", a), "int* p = a;"];
      if (v === 0) body.push(`p += ${k};`, "*p = *p + 100;", "*(p + 1) = 0;", "cout << *p << \" \" << p[1] << \" \" << (p - a) << endl;");
      else if (v === 1) body.push(`int* q = a + 4;`, "while (p < q) {", "    int t = *p;", "    *p = *q;", "    *q = t;", "    p++;", "    q--;", "}", "for (int i = 0; i < 5; i++) cout << a[i] << \" \";");
      else body.push(`*p++ = ${k * 7};`, "*++p = -1;", "cout << *p << \" \" << (p - a) << \" \" << a[0] << \" \" << a[1];");
      return {
        code: b.prog(body.join("\n")),
        focus: "p + k - k элемент кейінгі адрес; *p - сол адрестегі мән; p - a - индекстер айырмасы.",
        explain: (out) => `<p>Массив: [${a.join(", ")}], p массивтің басын көрсетеді. ${v === 2 ? `${code("*p++ = x")}: алдымен *p-ға жазады, сосын p жылжиды. ${code("*++p")}: алдымен жылжиды, сосын ашады.` : v === 1 ? "Екі көрсеткіш екі шеттен ортаға жүріп, мәндерді алмастырады - массив кері айналады." : "Көрсеткіш арқылы жазу массивтің өзін өзгертеді."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-ref", kind: "trace", level: 4, skills: ["ptr", "func"], langs: ["cpp"], title: "Мән, сілтеме және көрсеткіш",
    gen: (r, lang) => traceItem(BY.get("t-ref"), r, lang, (r2, b) => {
      const x = r2.int(1, 9), y = r2.int(10, 30);
      const calls = r2.shuffle(["byVal(x);", "byRef(x);", "byPtr(&y);", "both(x, y);"]).slice(0, 3);
      const fns = ["void byVal(int a) { a *= 2; }", "void byRef(int& a) { a += 5; }", "void byPtr(int* p) { *p = *p - 3; }", "void both(int& a, int b) { a = a + b; b = 0; }"];
      return {
        code: b.prog([`int x = ${x}, y = ${y};`, ...calls, 'cout << x << " " << y << endl;'].join("\n"), { fns }),
        focus: "int a - көшірме, int& a - сол айнымалының өзі, int* p - адрес арқылы өзгерту.",
        explain: (out) => `<p>${code("byVal")} көшірмемен жұмыс істейді - x өзгермейді. ${code("byRef")} сілтеме арқылы x-тің өзін өзгертеді. ${code("byPtr(&y)")} y-тің адресін береді, *p арқылы y өзгереді. ${code("both")}-те бірінші параметр сілтеме, екіншісі көшірме.</p><p>Шақырулар: ${calls.map(code).join(", ")}. Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-jref", kind: "trace", level: 4, skills: ["ptr", "oop"], langs: ["java"], title: "Нысанға сілтемелер",
    gen: (r, lang) => traceItem(BY.get("t-jref"), r, lang, (r2, b) => {
      const v0 = r2.int(1, 9), k = r2.int(2, 6);
      const cls = "class Box {\n    int v;\n    Box(int v) { this.v = v; }\n}";
      const fns = [`static void change(Box b, int x) {\n    b.v += x;\n    x = 0;\n    b = new Box(${100 + k});\n    b.v++;\n}`];
      return {
        code: b.prog([`Box a = new Box(${v0});`, "Box c = a;", `c.v *= ${k};`, `int x = ${k};`, "change(a, x);", 'System.out.println(a.v + " " + c.v + " " + x + " " + (a == c));'].join("\n"), { fns, classes: cls }),
        focus: "Айнымалы нысанның өзін емес, оған сілтемені сақтайды. Сілтеме мәнмен беріледі.",
        explain: (out) => `<p>${code("Box c = a")} жаңа нысан жасамайды: a мен c бір нысанды көрсетеді. Әдіске сілтеменің көшірмесі беріледі: ${code("b.v += x")} ортақ нысанды өзгертеді, ал ${code(`b = new Box(...)`)} тек жергілікті b-ны басқа нысанға бұрады - сыртқы a өзгермейді.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });

  // ================================================================ L5: аралас және ООП негіздері
  T({ id: "t-oop-counter", kind: "trace", level: 5, skills: ["oop", "stat"], title: "Конструктор және static санауыш",
    gen: (r, lang) => traceItem(BY.get("t-oop-counter"), r, lang, (r2, b) => {
      const n = r2.int(2, 4), k = r2.int(2, 5);
      const cls = b.C
        ? `class Item {\npublic:\n    static int count;\n    int id;\n    int value;\n    Item(int v) {\n        count++;\n        id = count;\n        value = v * ${k};\n    }\n    int score() { return id * 10 + value; }\n};\n\nint Item::count = 0;`
        : `class Item {\n    static int count = 0;\n    int id;\n    int value;\n    Item(int v) {\n        count++;\n        id = count;\n        value = v * ${k};\n    }\n    int score() { return id * 10 + value; }\n}`;
      const vals = r2.arr(n, 1, 5);
      const main = vals.map((v, i) => `Item a${i}(${v});`.replace(`Item a${i}(${v});`, b.C ? `Item a${i}(${v});` : `Item a${i} = new Item(${v});`));
      main.push(b.printAll(`a0.score()`, `a${n - 1}.score()`, b.C ? "Item::count" : "Item.count"));
      return {
        code: b.prog(main.join("\n"), { classes: cls }),
        focus: "static өріс барлық нысанға ортақ, әр нысанның өз id мен value өрістері бар.",
        explain: (out) => `<p>${code("count")} - класқа ортақ бір айнымалы: әр конструктор оны арттырады, сондықтан id 1, 2, ... болып беріледі. ${code("score()")} нысанның өз өрістерін пайдаланады.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-compress", kind: "trace", level: 5, skills: ["str", "loop", "complex"], title: "Жолды сығу (RLE)",
    gen: (r, lang) => traceItem(BY.get("t-compress"), r, lang, (r2, b) => {
      const s = Array.from({ length: r2.int(3, 5) }, () => r2.pick(["a", "b", "c", "x"]).repeat(r2.int(1, 4))).join("");
      const S = b.str;
      return {
        code: b.prog([`${S} s = "${s}";`, `${S} out = "";`, "int i = 0;", `while (i < ${b.slen("s")}) {`, "    int j = i;", `    while (j < ${b.slen("s")} && ${b.at("s", "j")} == ${b.at("s", "i")}) j++;`, `    out += ${b.at("s", "i")};`, b.C ? "    out += to_string(j - i);" : "    out += (j - i);", "    i = j;", "}", b.println("out")].join("\n")),
        focus: "Ішкі while бірдей таңбалар тобының соңын табады; j - i - топтың ұзындығы.",
        explain: (out) => `<p>Әр топ: таңба және оның қайталану саны. Сыртқы цикл i = j арқылы бүкіл топтан бір секіреді, сондықтан алгоритм O(n).</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-prime-mix", kind: "trace", level: 5, skills: ["func", "arr", "complex"], title: "Функция мен массив бірге",
    gen: (r, lang) => traceItem(BY.get("t-prime-mix"), r, lang, (r2, b) => {
      const a = r2.arr(7, 0, 30);
      const fn = `${b.fn("bool", "isPrime", "int n")} {\n    if (n < 2) return false;\n    for (int d = 2; d * d <= n; d++)\n        if (n % d == 0) return false;\n    return true;\n}`;
      return {
        code: b.prog([b.arr("int", "a", a), "int cnt = 0, sum = 0;", "for (int i = 0; i < 7; i++) {", "    if (isPrime(a[i])) {", "        cnt++;", "        sum += i;", "    }", "}", b.printAll("cnt", "sum")].join("\n"), { fns: [fn] }),
        focus: "0 мен 1 жай сан емес; d * d <= n шарты түбірге дейін тексереді.",
        explain: (out) => `<p>Массив: [${a.join(", ")}]. Жай сандар: ${a.filter((x) => x > 1 && [...Array(x).keys()].slice(2).every((d) => x % d)).join(", ") || "жоқ"}. sum - жай сандардың мәні емес, индекстерінің қосындысы.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-exc", kind: "trace", level: 5, skills: ["exc"], title: "try, catch, finally реті",
    gen: (r, lang) => traceItem(BY.get("t-exc"), r, lang, (r2, b) => {
      const k = r2.int(0, 3), lim = r2.int(1, 3);
      if (b.J) {
        const fns = [`static int risky(int x) {\n    try {\n        System.out.print("t" + x + " ");\n        if (x == ${lim}) throw new IllegalStateException("bad");\n        return 10 / (x - ${k});\n    } catch (ArithmeticException e) {\n        System.out.print("div ");\n        return -1;\n    } finally {\n        System.out.print("f ");\n    }\n}`];
        return {
          code: b.prog(["for (int i = 0; i < 4; i++) {", "    try {", '        System.out.println(risky(i));', "    } catch (IllegalStateException e) {", '        System.out.println("caught " + e.getMessage());', "    }", "}"].join("\n"), { fns }),
          focus: "finally әрқашан орындалады: return-нен кейін де, ерекшелік шыққанда да.",
          explain: (out) => `<p>Нөлге бөлу ArithmeticException тудырады - ол әдістің ішінде ұсталады. IllegalStateException-ді ішкі catch ұстамайды: алдымен finally орындалады, сосын ерекшелік main-дегі catch-ке жетеді.</p><pre>${esc(out)}</pre>`,
        };
      }
      const fns = [`int risky(int x) {\n    if (x == ${lim}) throw runtime_error("bad");\n    if (x == ${k}) throw x;\n    return x * 10;\n}`];
      return {
        code: b.prog(["for (int i = 0; i < 4; i++) {", "    try {", '        cout << "t" << i << " ";', "        cout << risky(i) << endl;", "    } catch (int e) {", '        cout << "int " << e << endl;', "    } catch (const exception& e) {", '        cout << "exc " << e.what() << endl;', "    }", "}"].join("\n"), { fns }),
        focus: "throw кейін функцияның қалған бөлігі орындалмайды; бірінші сәйкес catch таңдалады.",
        explain: (out) => `<p>throw орындалғанда басқару бірден сәйкес catch-ке өтеді: ${code("cout << risky(i)")} нәтижесі басылмайды. int лақтырылса - ${code("catch (int e)")}, runtime_error - ${code("catch (const exception& e)")}.</p><pre>${esc(out)}</pre>`,
      };
    }) });

  // ================================================================ L6: полиморфизм, конструкторлар, алгоритмдер
  T({ id: "t-virtual", kind: "trace", level: 6, skills: ["inherit"], title: "Виртуал әдістер және полиморфизм",
    gen: (r, lang) => traceItem(BY.get("t-virtual"), r, lang, (r2, b) => {
      const virt = r2.chance(0.6);
      const names = r2.shuffle([["Animal", "Dog"], ["Shape", "Circle"], ["Account", "Savings"], ["Vehicle", "Car"]])[0];
      const [A, Bn] = names;
      const via = r2.pick(["ptr", "ref", "val"]);
      if (b.C) {
        const cls = `class ${A} {\npublic:\n    ${virt ? "virtual " : ""}string name() { return "${A}"; }\n    string info() { return "[" + name() + "]"; }\n    virtual ~${A}() {}\n};\n\nclass ${Bn} : public ${A} {\npublic:\n    string name()${virt ? " override" : ""} { return "${Bn}"; }\n};`;
        const decl = via === "ptr" ? [`${A}* p = new ${Bn}();`, `cout << p->name() << " " << p->info() << endl;`, "delete p;"] : via === "ref" ? [`${Bn} d;`, `${A}& p = d;`, `cout << p.name() << " " << p.info() << endl;`] : [`${Bn} d;`, `${A} p = d;`, `cout << p.name() << " " << p.info() << " " << d.name() << endl;`];
        return {
          code: b.prog(decl.join("\n"), { classes: cls }),
          focus: "Қай әдіс шақырылатынын анықта: virtual бар ма және нысанға көрсеткіш/сілтеме арқылы қатынаймыз ба?",
          explain: (out) => `<p>${via === "val" ? `${code(`${A} p = d;`)} нысанды көшіреді де, тек ${A} бөлігін қалдырады (object slicing): p енді нақты ${A}, сондықтан әрқашан ${A} нұсқасы шақырылады.` : virt ? `name() виртуал, ал қатынас ${via === "ptr" ? "көрсеткіш" : "сілтеме"} арқылы, сондықтан нысанның нақты типі (${Bn}) шешеді. info() ішіндегі name() шақыруы да виртуал.` : `name() виртуал емес: шақыру айнымалының статикалық типі (${A}) бойынша компиляция кезінде байланады.`}</p><p>Нәтиже: ${code(out.trim())}</p>`,
        };
      }
      const stat = r2.chance(0.4);
      const cls = `class ${A} {\n    ${stat ? "static " : ""}String name() { return "${A}"; }\n    String info() { return "[" + name() + "]"; }\n}\n\nclass ${Bn} extends ${A} {\n    ${stat ? "static " : "@Override\n    "}String name() { return "${Bn}"; }\n}`;
      return {
        code: b.prog([`${A} p = new ${Bn}();`, `${Bn} d = new ${Bn}();`, 'System.out.println(p.name() + " " + p.info() + " " + d.name());'].join("\n"), { classes: cls }),
        focus: "Java-да барлық instance әдістер виртуал. Ал static әдістер қайта анықталмайды - жасырылады.",
        explain: (out) => `<p>${stat ? `static әдіс нысанға емес, класқа тиесілі: ${code("p.name()")} айнымалы типі (${A}) бойынша таңдалады. Бұл - «жасыру» (hiding), қайта анықтау емес.` : `Нысан ${Bn}, ал айнымалы типі ${A}. Қайта анықталған name() нысанның нақты типі бойынша шақырылады - ${A} ішіндегі info() арқылы да.`}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-ctor-order", kind: "trace", level: 6, skills: ["inherit", "oop", "mem"], title: "Конструкторлар мен деструкторлар реті",
    gen: (r, lang) => traceItem(BY.get("t-ctor-order"), r, lang, (r2, b) => {
      const x = r2.int(1, 9);
      if (b.C) {
        const member = r2.chance(0.6), heap = r2.chance(0.5), vd = r2.chance(0.5);
        const cls = `class Part {\npublic:\n    Part() { cout << "P+ "; }\n    ~Part() { cout << "P- "; }\n};\n\nclass Base {\npublic:\n    Base() { cout << "B+ "; }\n    ${vd ? "virtual " : ""}~Base() { cout << "B- "; }\n};\n\nclass Derived : public Base {\n${member ? "    Part part;\n" : ""}public:\n    Derived() { cout << "D+ "; }\n    ~Derived() { cout << "D- "; }\n};`;
        const main = heap ? ["Base* p = new Derived();", 'cout << "| ";', "delete p;", "cout << endl;"] : ["{", "    Derived d;", '    cout << "| ";', "}", "cout << endl;"];
        return {
          code: b.prog(main.join("\n"), { classes: cls }),
          focus: "Құрылу: база → мүшелер → туынды денесі. Жойылу - дәл кері ретпен.",
          explain: (out) => `<p>Конструкторлар: алдымен база (B+), сосын мүше нысандар${member ? " (P+)" : ""}, соңында туындының денесі (D+). Деструкторлар кері ретпен. ${heap ? (vd ? "Base-тің деструкторы virtual, сондықтан delete p толық Derived деструкторын шақырады." : `Base-тің деструкторы virtual емес: ${code("delete p")} тек ~Base()-ті шақырады - Derived бөлігі жойылмайды (бұл - undefined behavior, нақты компиляторлар әдетте осылай басады).`) : "Нысан блоктан шыққанда автоматты түрде жойылады."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
        };
      }
      const cls = `class Base {\n    int v = ${x};\n    Base() {\n        System.out.print("B" + v + " ");\n        show();\n    }\n    void show() { System.out.print("Bs "); }\n}\n\nclass Derived extends Base {\n    int w = ${x + 10};\n    Derived() {\n        super();\n        System.out.print("D" + w + " ");\n        show();\n    }\n    @Override\n    void show() { System.out.print("Ds" + w + " "); }\n}`;
      return {
        code: b.prog(["new Derived();", "System.out.println();"].join("\n"), { classes: cls }),
        focus: "Base конструкторы жұмыс істегенде Derived өрістері әлі инициализацияланбаған (0), ал show() бәрібір Derived нұсқасы.",
        explain: (out) => `<p>Java-да нысан алдымен нөлдермен толтырылады, сосын Base конструкторы шақырылады. Base ішіндегі ${code("show()")} - виртуал, сондықтан Derived нұсқасы орындалады, бірақ w әлі 0! Base аяқталған соң ғана Derived өрістері (w = ${x + 10}) инициализацияланады.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-bsearch", kind: "trace", level: 6, skills: ["bsearch"], title: "Екілік іздеудің қадамдары",
    gen: (r, lang) => traceItem(BY.get("t-bsearch"), r, lang, (r2, b) => {
      const n = r2.int(8, 11);
      const a = r2.distinct(n, 1, 60).sort((x, y) => x - y);
      const target = r2.chance(0.6) ? r2.pick(a) : r2.int(1, 60);
      const L = b.C ? String(n) : "a.length";
      return {
        code: b.prog([b.arr("int", "a", a), `int lo = 0, hi = ${L} - 1, pos = -1;`, "while (lo <= hi) {", "    int mid = (lo + hi) / 2;", "    " + b.printSp("mid"), `    if (a[mid] == ${target}) { pos = mid; break; }`, `    if (a[mid] < ${target}) lo = mid + 1;`, "    else hi = mid - 1;", "}", b.println("pos")].join("\n")),
        focus: "Әр қадамда mid = (lo + hi) / 2, сосын іздеу аймағы екі есе қысқарады.",
        explain: (out) => `<p>Массив сұрыпталған: [${a.join(", ")}], іздейтін мән ${target}. Әр қадамда ортаңғы элемент салыстырылады, аймақтың жартысы тасталады: ең көбі ⌈log₂(n + 1)⌉ қадам. ${a.includes(target) ? "" : "Мән табылмаса, цикл lo > hi болғанда тоқтайды және pos = -1."}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-bubble", kind: "trace", level: 6, skills: ["arr", "nested", "cx"], title: "Сұрыптау: k өтуден кейін",
    gen: (r, lang) => traceItem(BY.get("t-bubble"), r, lang, (r2, b) => {
      const n = r2.int(5, 7), k = r2.int(1, 2);
      const a = r2.distinct(n, 1, 50);
      const alg = r2.pick(["bubble", "select", "insert"]);
      const L = b.C ? String(n) : "a.length";
      let body;
      if (alg === "bubble") body = [`for (int p = 0; p < ${k}; p++)`, `    for (int i = 0; i + 1 < ${L} - p; i++)`, "        if (a[i] > a[i + 1]) {", "            int t = a[i];", "            a[i] = a[i + 1];", "            a[i + 1] = t;", "        }"];
      else if (alg === "select") body = [`for (int p = 0; p < ${k}; p++) {`, "    int m = p;", `    for (int i = p + 1; i < ${L}; i++)`, "        if (a[i] < a[m]) m = i;", "    int t = a[p];", "    a[p] = a[m];", "    a[m] = t;", "}"];
      else body = [`for (int p = 1; p <= ${k}; p++) {`, "    int key = a[p], j = p - 1;", "    while (j >= 0 && a[j] > key) {", "        a[j + 1] = a[j];", "        j--;", "    }", "    a[j + 1] = key;", "}"];
      const name = { bubble: "Көпіршікті сұрыптау (bubble sort)", select: "Таңдау арқылы сұрыптау (selection sort)", insert: "Кірістіру арқылы сұрыптау (insertion sort)" }[alg];
      return {
        prompt: `Бұл ${name.split(" (")[0].toLowerCase()} алгоритмінің ${k} өтуі. Массив қандай күйге келеді?`,
        code: b.prog([b.arr("int", "a", a), ...body, `for (int x : a) ${b.printSp("x")}`].join("\n")),
        focus: alg === "bubble" ? "Әр өтуден кейін ең үлкен элемент соңына «қалқып» шығады." : alg === "select" ? "Әр өту ең кішісін тауып, p орнына қояды." : "Әр өту келесі элементті сол жақтағы сұрыпталған бөлікке кірістіреді.",
        explain: (out) => `<p>${name}. Бастапқы: [${a.join(", ")}]. ${k} өтуден кейін массив әлі толық сұрыпталмауы мүмкін: емтиханда дәл осы аралық күй сұралады.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-stack-sim", kind: "trace", level: 6, skills: ["stack"], title: "Стек операциялары",
    gen: (r, lang) => traceItem(BY.get("t-stack-sim"), r, lang, (r2, b) => {
      const ops = [];
      let size = 0;
      for (let i = 0; i < 9; i++) { if (size > 0 && r2.chance(0.4)) { ops.push("pop"); size--; } else { ops.push(r2.int(1, 9)); size++; } }
      const body = b.C ? ["stack<int> st;"] : ["Deque<Integer> st = new ArrayDeque<>();"];
      for (const o of ops) body.push(o === "pop" ? (b.C ? 'cout << st.top() << " "; st.pop();' : 'System.out.print(st.pop() + " ");') : `st.push(${o});`);
      body.push(b.C ? 'cout << "| " << st.size() << " " << (st.empty() ? -1 : st.top()) << endl;' : 'System.out.println("| " + st.size() + " " + (st.isEmpty() ? -1 : st.peek()));');
      return {
        code: b.prog(body.join("\n")),
        focus: "Стек: соңғы кірген бірінші шығады (LIFO).",
        explain: (out) => `<p>push стектің төбесіне қосады, pop төбедегі элементті алады. ${b.J ? "Java-да ArrayDeque.push() басына қосады, pop() басынан алады - нәтиже стектегідей." : ""}</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });

  // ================================================================ L7: Boss трассалары
  T({ id: "t-dp-table", kind: "trace", level: 7, skills: ["dp", "arr"], title: "DP кестесін толтыру",
    gen: (r, lang) => traceItem(BY.get("t-dp-table"), r, lang, (r2, b) => {
      const n = r2.int(6, 9);
      const blocked = r2.distinct(2, 2, n - 1);
      const steps = r2.pick([[1, 2], [1, 3], [1, 2, 3], [2, 3]]);
      const body = [b.newArr("int", "dp", n + 1), "dp[0] = 1;", `for (int i = 1; i <= ${n}; i++) {`, b.C ? "    dp[i] = 0;" : null, `    if (${blocked.map((x) => `i == ${x}`).join(" || ")}) continue;`];
      for (const s of steps) body.push(`    if (i >= ${s}) dp[i] += dp[i - ${s}];`);
      body.push("}", `for (int i = 0; i <= ${n}; i++) ${b.printSp("dp[i]")}`);
      return {
        prompt: `Баспалдақта ${n} саты, ${steps.join(" не ")} саты аттап көтерілуге болады, ал ${blocked.join(" және ")}-сатылар сынық. Кесте қандай болады?`,
        code: b.prog(body.filter(Boolean).join("\n")),
        focus: `dp[i] - i-сатыға жету тәсілдерінің саны: dp[i] = ${steps.map((s) => `dp[i - ${s}]`).join(" + ")}.`,
        explain: (out) => `<p>Кесте солдан оңға толтырылады: әр мән бұрын есептелген мәндерден шығады. Сынық сатыларда dp = 0 қалады (continue), сондықтан олар арқылы өтетін жолдар саналмайды.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-backtrack", kind: "trace", level: 7, skills: ["backtrack", "rec"], title: "Бэктрекинг: ішкі жиындар",
    gen: (r, lang) => traceItem(BY.get("t-backtrack"), r, lang, (r2, b) => {
      const a = r2.distinct(4, 1, 9).sort((x, y) => x - y), target = r2.int(6, 15);
      const prune = r2.chance(0.5);
      const glob = b.C ? `int a[] = {${a.join(", ")}};\nint found = 0, calls = 0;` : `static int[] a = {${a.join(", ")}};\nstatic int found = 0, calls = 0;`;
      const fn = `${b.fn("void", "go", "int i, int sum")} {\n    calls++;\n    if (sum == ${target}) { found++; return; }\n    if (i == 4${prune ? ` || sum > ${target}` : ""}) return;\n    go(i + 1, sum + a[i]);\n    go(i + 1, sum);\n}`;
      return {
        prompt: `Қосындысы ${target} болатын ішкі жиындар саналады. found және calls мәндері қандай?`,
        code: b.prog(["go(0, 0);", b.printAll("found", "calls")].join("\n"), { globals: glob, fns: [fn] }),
        focus: "Әр элемент үшін екі тармақ: аламыз не алмаймыз. Шешімге жеткен тармақ әрі қарай жалғаспайды.",
        explain: (out) => `<p>Шешім ағашы: әр деңгейде a[i]-ді алу не алмау. ${prune ? `${code(`sum > ${target}`)} шарты артық тармақтарды ерте кеседі (pruning) - calls азаяды.` : "Кесу жоқ: барлық тармақ соңына дейін барады."} Назар аудар: қосынды ${target}-ке жеткенде return бар, сондықтан бір жиынның кеңейтулері саналмайды.</p><p>Нәтиже: ${code(out.trim())}</p>`,
      };
    }) });
  T({ id: "t-boss-mix", kind: "trace", level: 7, skills: ["complex", "rec", "arr"], title: "Boss: рекурсия және массив",
    gen: (r, lang) => traceItem(BY.get("t-boss-mix"), r, lang, (r2, b) => {
      const n = r2.int(5, 7);
      const a = r2.arr(n, 1, 9);
      const v = r2.pick(["split", "mirror"]);
      const glob = b.C ? `int a[] = {${a.join(", ")}};` : `static int[] a = {${a.join(", ")}};`;
      const fn = v === "split"
        ? `${b.fn("int", "f", "int lo, int hi")} {\n    if (lo == hi) return a[lo];\n    int mid = (lo + hi) / 2;\n    int L = f(lo, mid), R = f(mid + 1, hi);\n    ${b.print('"(" + ' + (b.C ? "to_string(L)" : "L") + ' + "," + ' + (b.C ? "to_string(R)" : "R") + ' + ")"').replace(/^/, "")}\n    return L > R ? L - R : R - L + 1;\n}`
        : `${b.fn("int", "f", "int i, int j")} {\n    if (i >= j) return 0;\n    int x = (a[i] == a[j] ? 0 : 1) + f(i + 1, j - 1);\n    ${b.print("x")}\n    return x;\n}`;
      const fixedFn = b.C && v === "split" ? fn.replace('cout << "(" + to_string(L) + "," + to_string(R) + ")";', 'cout << "(" << L << "," << R << ")";') : fn;
      return {
        code: b.prog([`int r = f(0, ${n - 1});`, b.println(), b.println("r")].join("\n"), { globals: glob, fns: [fixedFn] }),
        focus: v === "split" ? "Бөл де билей: алдымен екі жарты толық есептеледі, басу кері қайтқанда болады." : "Шеттен ортаға: әр деңгей бір жұпты тексереді.",
        explain: (out) => `<p>Массив: [${a.join(", ")}]. ${v === "split" ? "Рекурсия массивті екіге бөледі; басу ішкі шақырулар аяқталған соң орындалады, сондықтан ең терең бөліктер бірінші басылады." : "Ең терең шақыру бірінші аяқталады, сондықтан басылған сандар ортадан шетке қарай шығады."}</p><pre>${esc(out)}</pre>`,
      };
    }) });

  // ================================================================ «Қатені тап» (bug) шаблондары
  // Әр шаблон: дұрыс код (fixed) және бір жолы бұзылған код (buggy). Студент қате жолды табады.
  function bugItem(t, r, lang, mk) {
    const b = B(lang);
    const x = mk(r, b);
    const good = run(x.fixed, lang, x.input);
    if (!good.ok) throw new Error(`${t.id}: дұрыс кодтың қатесі: ${good.error.msg}`);
    const bad = run(x.buggy, lang, x.input);
    const badDesc = bad.ok ? `басады: ${code(shownOut(bad.out.trim()))}` : bad.error.kind === "ub" ? "анықталмаған әрекетке (undefined behavior) әкеледі" : bad.error.kind === "throw" ? `ерекшелікпен құлайды (${esc(bad.error.exc || "")})` : bad.error.kind === "limit" ? "шексіз циклге түседі" : "қатемен тоқтайды";
    if (bad.ok && normOut(bad.out) === normOut(good.out)) throw new Error(`${t.id}: қате код дұрыс нәтиже берді`);
    const bl = x.buggy.split("\n"), gl = x.fixed.split("\n");
    let line = 0;
    for (let i = 0; i < bl.length; i++) if (bl[i] !== gl[i]) { line = i + 1; break; }
    return {
      kind: "bug",
      prompt: `${x.task} Күтілетін нәтиже: ${code(shownOut(good.out.trim()))}. Бірақ бұл код ${badDesc}. Қате қай жолда?`,
      code: x.buggy, fixed: x.fixed, answer: line, goodOut: good.out, badKind: bad.ok ? "output" : bad.error.kind,
      explain: `<p>${x.why}</p><p>Дұрыс жол: ${code(gl[line - 1].trim())}</p>`,
      hints: [x.hint || "Күтілетін нәтиже мен нақты нәтиженің айырмасы неден шығуы мүмкін?", "Шекараларды (бірінші және соңғы итерация) тексер.", "Әр жолды «бұл не істейді?» деп өзіңе түсіндір.", `Қате ${line}-жолда.`],
      traceable: true,
    };
  }
  T({ id: "b-offbyone", kind: "bug", level: 3, skills: ["arr", "loop"], title: "Шекарадан бір артық",
    gen: (r, lang) => bugItem(BY.get("b-offbyone"), r, lang, (r2, b) => {
      const n = r2.int(4, 6), a = r2.arr(n, 1, 20);
      const L = b.C ? String(n) : "a.length";
      const mk = (cmp) => b.prog([b.arr("int", "a", a), "int sum = 0;", `for (int i = 0; i ${cmp} ${L}; i++) {`, "    sum += a[i];", "}", b.println("sum")].join("\n"));
      return { task: "Код массив элементтерінің қосындысын басуы керек.", fixed: mk("<"), buggy: mk("<="), why: `Индекстер 0-ден ${n - 1}-ге дейін. ${code(`i <= ${L}`)} шартында соңғы айналымда a[${n}] оқылады - массивтен тыс. ${b.C ? "C++ мұны тексермейді: бұл анықталмаған әрекет, жадтағы кез келген мән қосылып кетеді." : "Java ArrayIndexOutOfBoundsException лақтырады."}` };
    }) });
  T({ id: "b-max-init", kind: "bug", level: 3, skills: ["arr"], title: "Максимумның бастапқы мәні",
    gen: (r, lang) => bugItem(BY.get("b-max-init"), r, lang, (r2, b) => {
      const n = r2.int(4, 6), a = r2.arr(n, -40, -2);
      const L = b.C ? String(n) : "a.length";
      const mk = (init) => b.prog([b.arr("int", "a", a), `int best = ${init};`, `for (int i = 0; i < ${L}; i++) {`, "    if (a[i] > best) best = a[i];", "}", b.println("best")].join("\n"));
      return { task: "Код массивтің ең үлкен элементін басуы керек.", fixed: mk("a[0]"), buggy: mk("0"), why: "Барлық элемент теріс болса, ешқайсысы 0-ден үлкен емес: best = 0 күйінде қалады. Бастапқы мән массивтің өз элементі болуы керек (не ең кіші мүмкін сан)." };
    }) });
  T({ id: "b-avg", kind: "bug", level: 1, skills: ["types"], title: "Орташа мән және бүтін бөлу",
    gen: (r, lang) => bugItem(BY.get("b-avg"), r, lang, (r2, b) => {
      let a; do { a = r2.arr(4, 60, 100); } while (a.reduce((x, y) => x + y) % 4 === 0);
      const mk = (div) => b.prog([b.arr("int", "a", a), "int sum = 0;", "for (int i = 0; i < 4; i++) sum += a[i];", `double avg = ${div};`, b.println("avg")].join("\n"));
      return { task: "Код төрт бағаның нақты орташа мәнін (бөлшегімен) басуы керек.", fixed: mk("sum / 4.0"), buggy: mk("sum / 4"), why: `${code("sum / 4")} - екі бүтін санның бөлінуі, нәтиже бүтін. Бөлшек бөлігі double-ға меншіктелмей тұрып жоғалады. Біреуі нақты сан болуы керек: ${code("sum / 4.0")}.` };
    }) });
  T({ id: "b-switch", kind: "bug", level: 2, skills: ["cond"], title: "switch-те break жоқ",
    gen: (r, lang) => bugItem(BY.get("b-switch"), r, lang, (r2, b) => {
      const d = r2.int(1, 3);
      const names = ["Mon", "Tue", "Wed", "Thu"];
      const mk = (brk) => b.prog([`int d = ${d};`, "switch (d) {", ...names.map((nm, i) => `    case ${i + 1}: ${b.print(`"${nm}"`)}${i === d - 1 && !brk ? "" : " break;"}`), `    default: ${b.print('"?"')}`, "}", b.println()].join("\n"));
      return { task: `Код ${d}-күннің атауын ғана басуы керек.`, fixed: mk(true), buggy: mk(false), why: "break болмаса, орындалу келесі case-ке «құлап өтеді» (fall-through): келесі тармақтың коды да орындалады." };
    }) });
  T({ id: "b-strcmp", kind: "bug", level: 5, skills: ["jstr"], langs: ["java"], title: "Жолдарды == арқылы салыстыру",
    gen: (r, lang) => bugItem(BY.get("b-strcmp"), r, lang, (r2, b) => {
      const pw = r2.pick(["astana", "qwerty", "midterm", "secret"]);
      const half = Math.floor(pw.length / 2);
      const mk = (cmp) => b.prog([`String saved = "${pw}";`, `String typed = "${pw.slice(0, half)}";`, `typed = typed + "${pw.slice(half)}";`, `if (${cmp}) System.out.println("OK");`, 'else System.out.println("DENIED");'].join("\n"));
      return { task: "Код енгізілген құпиясөз сақталғанмен бірдей болса, OK басуы керек.", fixed: mk("typed.equals(saved)"), buggy: mk("typed == saved"), why: `${code("==")} нысандардың адресін салыстырады. typed жолы бағдарлама жұмыс істеп тұрғанда жаңа нысан болып құралады, ал saved - пулдағы литерал. Мазмұнын салыстыру үшін ${code("equals")} керек.` };
    }) });
  T({ id: "b-rec-base", kind: "bug", level: 4, skills: ["rec"], title: "Рекурсияның базалық жағдайы",
    gen: (r, lang) => bugItem(BY.get("b-rec-base"), r, lang, (r2, b) => {
      const n = r2.int(4, 7);
      const mk = (base) => b.prog([`${b.println(`fact(${n})`)}`].join("\n"), { fns: [`${b.fn("long", "fact", "int n")} {\n    if (n == 0) return ${base};\n    return n * fact(n - 1);\n}`.replace("long fact", b.C ? "long long fact" : "long fact")] });
      return { task: `Код ${n}! мәнін басуы керек.`, fixed: mk("1"), buggy: mk("0"), why: "Базалық жағдай 0 қайтарса, барлық көбейтінді 0 болады: 0! = 1. Рекурсияда базалық мән бүкіл нәтижеге «жұғады»." };
    }) });
  T({ id: "b-swap-val", kind: "bug", level: 3, skills: ["func", "ptr"], langs: ["cpp"], title: "Мәнмен беру: swap жұмыс істемейді",
    gen: (r, lang) => bugItem(BY.get("b-swap-val"), r, lang, (r2, b) => {
      const x = r2.int(1, 9), y = r2.int(10, 19);
      const mk = (amp) => b.prog([`int x = ${x}, y = ${y};`, "mySwap(x, y);", 'cout << x << " " << y << endl;'].join("\n"), { fns: [`void mySwap(int${amp} a, int${amp} b) {\n    int t = a;\n    a = b;\n    b = t;\n}`] });
      return { task: "Код x пен y мәндерін алмастыруы керек.", fixed: mk("&"), buggy: mk(""), why: `Параметрлер мәнмен берілсе, функция көшірмелерді алмастырады - сыртқы x пен y өзгермейді. Сілтеме керек: ${code("int& a, int& b")}.` };
    }) });
  T({ id: "b-acc-inside", kind: "bug", level: 2, skills: ["loop"], title: "Жинағыш цикл ішінде жарияланған",
    gen: (r, lang) => bugItem(BY.get("b-acc-inside"), r, lang, (r2, b) => {
      const n = r2.int(4, 7);
      const mk = (inside) => b.prog([inside ? "int total = 0;" : "int total = 0;", `for (int i = 1; i <= ${n}; i++) {`, inside ? "    int sum = 0;" : "    total += 0;", "    sum += i * i;", "    total = sum;", "}", b.println("total")].join("\n").replace("int total = 0;\nfor", inside ? "int total = 0;\nfor" : "int total = 0;\nint sum = 0;\nfor"));
      const fixed = b.prog(["int total = 0;", "int sum = 0;", `for (int i = 1; i <= ${n}; i++) {`, "    total += 0;", "    sum += i * i;", "    total = sum;", "}", b.println("total")].join("\n"));
      const buggy = b.prog(["int total = 0;", "int sum = 0;", `for (int i = 1; i <= ${n}; i++) {`, "    sum = 0;", "    sum += i * i;", "    total = sum;", "}", b.println("total")].join("\n"));
      return { task: `Код 1² + 2² + ... + ${n}² қосындысын басуы керек.`, fixed, buggy, why: "Жинағыш әр айналымда қайта нөлденеді, сондықтан соңында тек соңғы қосылғыш қалады. Нөлдеу циклден бұрын бір рет болуы керек." };
    }) });
  T({ id: "b-assign-cond", kind: "bug", level: 2, skills: ["cond", "ops"], title: "Шартта = мен ==",
    gen: (r, lang) => bugItem(BY.get("b-assign-cond"), r, lang, (r2, b) => {
      const k = r2.int(2, 6), n = r2.int(8, 15);
      if (b.C) {
        const mk = (op) => b.prog(["int cnt = 0;", `for (int i = 1; i <= ${n}; i++) {`, "    int r = i % " + k + ";", `    if (r ${op} 0) cnt++;`, "}", b.println("cnt")].join("\n"));
        return { task: `Код 1..${n} аралығында ${k}-ге бөлінетін сандарды санауы керек.`, fixed: mk("=="), buggy: mk("="), why: `${code("r = 0")} - салыстыру емес, меншіктеу: r-ге 0 жазылады, өрнектің мәні 0, яғни жалған. Сондықтан шарт ешқашан орындалмайды. C++ мұны қате деп санамайды (тек ескерту береді).` };
      }
      const mk = (op) => b.prog(["boolean found = false;", "int cnt = 0;", `for (int i = 1; i <= ${n}; i++) {`, `    found = (i % ${k} == 0);`, `    if (found ${op} true) cnt++;`, "}", b.println("cnt")].join("\n"));
      return { task: `Код 1..${n} аралығында ${k}-ге бөлінетін сандарды санауы керек.`, fixed: mk("=="), buggy: mk("="), why: `${code("found = true")} - меншіктеу: found-қа true жазылады және өрнектің мәні true. Java-да boolean айнымалыға бұл компиляциядан өтеді, сондықтан әр айналымда cnt артады.` };
    }) });
  T({ id: "b-overflow", kind: "bug", level: 5, skills: ["types"], title: "Бүтін санның толып кетуі",
    gen: (r, lang) => bugItem(BY.get("b-overflow"), r, lang, (r2, b) => {
      const n = r2.int(13, 16);
      const L = b.C ? "long long" : "long";
      const mk = (t) => b.prog([`${t} f = 1;`, `for (int i = 1; i <= ${n}; i++) f *= i;`, b.println("f")].join("\n"));
      return { task: `Код ${n}! мәнін басуы керек.`, fixed: mk(L), buggy: mk("int"), why: `int-тің шегі 2 147 483 647 (≈ 2.1·10⁹), ал ${n}! одан әлдеқайда үлкен. ${b.J ? "Java-да int толып кетсе, мән «айналып» теріс не қате санға айналады." : "C++-та таңбалы int-тің толып кетуі - анықталмаған әрекет; іс жүзінде мән бұрмаланады."} ${code(L)} керек.` };
    }) });
  T({ id: "b-semicolon", kind: "bug", level: 2, skills: ["loop"], title: "Циклден кейінгі нүктелі үтір",
    gen: (r, lang) => bugItem(BY.get("b-semicolon"), r, lang, (r2, b) => {
      const n = r2.int(4, 8);
      const mk = (semi) => b.prog(["int sum = 0;", "int i;", `for (i = 1; i <= ${n}; i++)${semi ? ";" : ""}`, "{", "    sum += i;", "}", b.printAll("sum", "i")].join("\n"));
      return { task: `Код 1-ден ${n}-ге дейінгі сандардың қосындысын басуы керек.`, fixed: mk(false), buggy: mk(true), why: `${code("for (...);")} - денесі бос цикл. Ол i-ді ${n + 1}-ге дейін айналдырады, ал фигуралы жақшадағы блок циклден кейін бір рет қана орындалады.` };
    }) });
  T({ id: "b-loop-update", kind: "bug", level: 2, skills: ["loop"], title: "Цикл айнымалысы дұрыс жаңармайды",
    gen: (r, lang) => bugItem(BY.get("b-loop-update"), r, lang, (r2, b) => {
      const n = r2.int(20, 60), k = r2.int(2, 3);
      const mk = (upd) => b.prog([`int n = ${n};`, "int steps = 0;", "while (n > 1) {", `    ${upd}`, "    steps++;", "}", b.println("steps")].join("\n"));
      return { task: `Код n-ді ${k}-ге неше рет бөлгенде 1-ге (не одан кіші санға) жететінін санауы керек.`, fixed: mk(`n /= ${k};`), buggy: mk(`n %= ${k};`), why: `${code(`n %= ${k}`)} қалдықты алады: n бір қадамда 0, 1${k > 2 ? " не 2" : ""} болып, цикл тым ерте тоқтайды. Бөлу керек: ${code(`n /= ${k}`)}.` };
    }) });

  // ================================================================ API
  function make(tid, seed, lang) {
    const t = BY.get(tid);
    if (!t) throw new Error("Белгісіз шаблон: " + tid);
    if (!t.langs.includes(lang)) lang = t.langs[0];
    const r = rng(seed * 7919 + tid.length * 104729 + [...tid].reduce((a, c) => a + c.charCodeAt(0), 0));
    const it = t.gen(r, lang);
    return Object.assign({ id: `${tid}:${seed}:${lang}`, tid, seed, lang, level: t.level, skills: t.skills, title: t.title, pattern: t.pattern || null }, it);
  }
  function list(f) { return TPL.filter((t) => !f || f(t)); }
  function check(item, ans) {   // студент жауабын тексеру
    if (item.kind === "trace") return normOut(ans) === normOut(item.answer);
    if (item.kind === "bug") return Number(ans) === item.answer;
    return Number(ans) === item.answer;
  }

  const XLG = { GROUPS, SKILLS, LEVELS, KINDS, rng, B, T, BY, TPL, make, list, check, normOut, esc, code, run, traceItem, bugItem, shownOut, lineOf, LN, indent };
  if (typeof module !== "undefined" && module.exports) module.exports = XLG;
  else G.XLG = XLG;
})(typeof window !== "undefined" ? window : globalThis);
