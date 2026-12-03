/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Exam Lab: емтихан тұзақтары (MCQ), күрделілік (Big-O) сұрақтары және теория банкі. xl-gen.js-ке тәуелді.
   Тұзақтың дұрыс жауабын интерпретатор табады; қате нұсқалар (дистракторлар) «қате түсінік» бағдарламаларынан шығады:
   мысалы virtual алынып тасталған, == орнына equals тұрған, ++i орнына i++ тұрған нұсқа іске қосылып, оның нәтижесі
   қате жауап ретінде беріледі. Осылайша әр дистрактор - студенттің нақты қателесу жолы. «Компиляция қатесі» жауабы
   tools/examlab_verify.js-те нақты g++ не javac-пен тексеріледі. */
(function (G) {
  "use strict";
  const XLG = typeof module !== "undefined" && module.exports ? require("./xl-gen.js") : G.XLG;
  const { T, B, BY, run, esc, code, shownOut } = XLG;
  const CE = "Компиляция қатесі";
  const UBT = "Анықталмаған әрекет (UB)";
  const CRASH = "Бағдарлама ерекшелікпен құлайды";
  const clean = (s) => shownOut(String(s).replace(/\s+$/, ""));

  // ================================================================ MCQ құрастырушы
  function mcq(id, r, lang, mk) {
    const b = B(lang);
    const x = mk(r, b);
    const checks = [];
    let correct, outcome;
    if (x.ce) { correct = CE; outcome = "ce"; checks.push({ role: "main", code: x.code, mode: "ce", expect: "" }); }
    else if (x.forceUb) { correct = UBT; outcome = "ub"; }
    else {
      const res = run(x.code, lang, x.input);
      if (res.ok) { correct = clean(res.out); outcome = "out"; checks.push({ role: "main", code: x.code, input: x.input || "", expect: res.out, mode: "out" }); }
      else if (res.error.kind === "throw") { correct = lang === "java" ? `${res.error.exc || "Ерекшелік"} лақтырылады` : CRASH; outcome = "throw"; checks.push({ role: "main", code: x.code, input: x.input || "", expect: res.out, mode: "throw" }); }
      else if (res.error.kind === "ub") { correct = UBT; outcome = "ub"; }
      else if (res.error.kind === "syntax" && lang === "java" && /компиляция/.test(res.error.msg)) { correct = CE; outcome = "ce"; checks.push({ role: "main", code: x.code, mode: "ce", expect: "" }); }
      else throw new Error(`${id}: ${res.error.kind}: ${res.error.msg}`);
    }
    const opts = [correct];
    const add = (o) => { if (o !== undefined && o !== null && o !== "" && !opts.includes(o) && opts.length < 4) { opts.push(o); return true; } return false; };
    for (const alt of x.alts || []) {
      if (opts.length >= 4) break;
      const ar = run(alt, lang, x.input);
      if (ar.ok && add(clean(ar.out))) checks.push({ role: "alt", code: alt, input: x.input || "", expect: ar.out, mode: "out" });
    }
    for (const w of x.extra || []) add(w);
    for (const g of lang === "java" ? [CE, "Ештеңе басылмайды", CRASH] : [CE, UBT, "Ештеңе басылмайды"]) add(g);
    const fixed = x.fixedOptions;   // мысалы: A / B / AB / Компиляция қатесі
    const options = fixed ? fixed.slice() : r.shuffle(opts);
    if (fixed && !fixed.includes(correct)) throw new Error(`${id}: дұрыс жауап тұрақты нұсқаларда жоқ: ${correct}`);
    const answer = options.indexOf(correct);
    return {
      kind: x.kind || "trap", prompt: x.prompt || "Код не басады?", code: x.code, options, answer, outcome, checks,
      explain: typeof x.explain === "function" ? x.explain(correct) : x.explain,
      hints: x.hints || ["Әр жолды компилятордың көзімен оқы: бұл жол компиляциядан өте ме?", x.hint || "Тұзақ қай жерде болуы мүмкін екенін тап.", "Әр нұсқа қандай қате түсініктен шығатынын ойла.", "Дұрыс жауап мен түсіндірмені аш."],
      traceable: outcome === "out" || outcome === "throw",
    };
  }
  const TT = (def) => T(Object.assign({ kind: "trap" }, def, { gen: (r, lang) => mcq(def.id, r, lang, def.mk) }));

  // ================================================================ Екі тілге ортақ тұзақтар
  TT({ id: "x-print", level: 5, skills: ["inherit"], title: "A obj = new B(); obj.print()",
    mk: (r, b) => {
      const v = r.pick(["plain", "super", "static", "private", "final", "nonvirt"].filter((k) => (b.J ? k !== "nonvirt" : k !== "static" && k !== "final")));
      const fixedOptions = ["A", "B", "AB", CE];
      if (b.J) {
        const aMod = v === "static" ? "static " : v === "private" ? "private " : v === "final" ? "final " : "";
        const bMod = v === "static" ? "static " : "";
        const cls = `class A {\n    ${aMod}void print() { System.out.print("A"); }\n}\n\nclass B extends A {\n    ${v === "static" || v === "final" || v === "private" ? "" : "@Override\n    "}${bMod}void print() {\n${v === "super" ? "        super.print();\n" : ""}        System.out.print("B");\n    }\n}`;
        const ce = v === "private" || v === "final";
        return {
          code: b.prog(["A obj = new B();", "obj.print();"].join("\n"), { classes: cls }), ce, fixedOptions,
          explain: {
            plain: "<p>Java-да instance әдістер әрқашан виртуал: айнымалының типі A болса да, нысан B, сондықтан B.print() шақырылады.</p>",
            super: `<p>B.print() шақырылады (нысан B). Ол алдымен ${code("super.print()")} арқылы A нұсқасын орындайды, сосын «B» басады.</p>`,
            static: "<p>static әдіс нысанға емес, класқа тиесілі: қайта анықталмайды, тек жасырылады. Шақыру айнымалының типі (A) бойынша компиляция кезінде таңдалады.</p>",
            private: "<p>A.print() - private: оны A класынан тыс (Main ішінде) A типті айнымалы арқылы шақыруға болмайды. B-дағы print() оны қайта анықтамайды, бұл - жаңа әдіс. Компилятор айнымалының типіне (A) қарайды, сондықтан қате береді.</p>",
            final: "<p>final әдісті қайта анықтауға болмайды: B класы компиляциядан өтпейді.</p>",
          }[v],
          hint: "Әдістің модификаторына қара: static, private, final әдістер қайта анықталмайды.",
        };
      }
      const cls = `class A {\n${v === "private" ? "    " : "public:\n    "}${v === "nonvirt" ? "" : "virtual "}void print() { cout << "A"; }\n${v === "private" ? "public:\n" : ""}    virtual ~A() {}\n};\n\nclass B : public A {\npublic:\n    void print()${v === "nonvirt" || v === "private" ? "" : " override"} {\n${v === "super" ? "        A::print();\n" : ""}        cout << "B";\n    }\n};`;
      return {
        code: b.prog(["A* obj = new B();", "obj->print();", "delete obj;"].join("\n"), { classes: cls }), ce: v === "private", fixedOptions,
        explain: {
          plain: "<p>print() виртуал, ал шақыру көрсеткіш арқылы: нысанның нақты типі (B) шешеді.</p>",
          super: `<p>Виртуал шақыру B::print()-ке барады, ол алдымен ${code("A::print()")} шақырады.</p>`,
          nonvirt: "<p>print() виртуал емес: шақыру көрсеткіштің статикалық типі (A*) бойынша компиляция кезінде байланады.</p>",
          private: "<p>A::print() - private. obj типі A*, сондықтан компилятор A-ның қатынау құқығын тексереді: main-нен private әдіске қатынауға болмайды. Виртуал болса да, қатынау статикалық тип бойынша тексеріледі.</p>",
        }[v],
        hint: "virtual бар ма? Қатынау (public/private) қай тип бойынша тексеріледі?",
      };
    } });
  TT({ id: "x-incr", level: 1, skills: ["ops", "loop"], title: "i++ мен ++i цикл шартында",
    mk: (r, b) => {
      const s0 = r.int(0, 2), lim = r.int(3, 6), form = r.pick(["post", "pre"]);
      const mk = (f) => b.prog([`int i = ${s0};`, `while (${f === "post" ? "i++" : f === "pre" ? "++i" : "i"} < ${lim}) {`, `    ${b.print("i")}`, f === "body" ? "    i++;" : null, "}", b.println(b.C ? '" " << i' : '" " + i')].filter(Boolean).join("\n"));
      return {
        code: mk(form), alts: [mk(form === "post" ? "pre" : "post"), mk("body")],
        explain: (out) => `<p>${form === "post" ? `${code("i++ < " + lim)}: салыстыруға ЕСКІ мән қатысады, бірақ i шарт тексерілгеннен кейін бірден артады. Сондықтан дене жаңа мәнді басады, ал цикл аяқталғанда i шекарадан бір артық болады.` : `${code("++i < " + lim)}: i алдымен артады, салыстыруға жаңа мән қатысады.`}</p><p>Жауап: ${code(out)}</p>`,
        hint: "Шарт әр тексерілген сайын i өзгереді - соңғы, жалған болған тексеріс те!",
      };
    } });
  TT({ id: "x-intdiv", level: 1, skills: ["types"], title: "Бүтін бөлу және түрлендіру",
    mk: (r, b) => {
      let a, d; do { a = r.int(5, 29); d = r.int(2, 6); } while (a % d === 0);
      const form = r.pick(["dbl", "dbl", "intres"]);
      if (form === "dbl") {
        const mk = (e) => b.prog([`int a = ${a}, b = ${d};`, `double r = ${e};`, b.println("r")].join("\n"));
        return { code: mk("a / b"), alts: [mk("(double) a / b"), mk("(a + b - 1) / b"), mk("(double) (a / b) + 0.5")],
          explain: (out) => `<p>${code("a / b")} - екі int: нәтиже бүтін (${Math.trunc(a / d)}), бөлшек тасталады. Тек сосын ғана double-ға айналады. ${b.J ? "Java double-ды әрқашан бөлшегімен басады (мысалы 3.0)." : "C++ бүтін мәнді double-ды нүктесіз басады (мысалы 3)."}</p><p>Жауап: ${code(out)}</p>`,
          hint: "Бөлу қай типте орындалады: меншіктеуге дейін бе, кейін бе?" };
      }
      const mk = (decl) => b.prog([`int a = ${a};`, `${decl} r = a / 2.0;`, b.println("r")].join("\n"));
      return {
        code: mk("int"), ce: b.J, alts: [mk("double"), b.prog([`int a = ${a};`, "int r = (int) (a / 2.0);", b.println("r + 1")].join("\n"))],
        explain: b.J ? `<p>${code("a / 2.0")} - double. Java double-ды int-ке өзі (жасырын) түрлендірмейді, өйткені дәлдік жоғалады: «incompatible types: possible lossy conversion from double to int». Анық түрлендіру керек: ${code("(int) (a / 2.0)")}.</p>` : `<p>C++ double-ды int-ке өзі түрлендіреді: бөлшек бөлігі тасталады (${Math.trunc(a / 2)}). Компилятор тек ескерту береді. Java-да бұл жол компиляциядан өтпейді.</p>`,
        hint: b.J ? "Java қай кезде түрлендіруді өзі жасайды, қай кезде (тип) жазуды талап етеді?" : "double мәнді int айнымалыға жазғанда не болады?",
      };
    } });
  TT({ id: "x-bounds", level: 3, skills: ["arr"], title: "Массив шекарасы",
    mk: (r, b) => {
      const n = r.int(4, 6), a = r.arr(n, 1, 9), s = a.reduce((x, y) => x + y, 0);
      const back = r.chance(0.4);
      const mk = (cmp) => b.prog([b.arr("int", "a", a), "int s = 0;", back ? `for (int i = ${cmp === "<=" ? n : n - 1}; i >= 0; i--) s += a[i];` : `for (int i = 0; i ${cmp} ${n}; i++) s += a[i];`, b.println("s")].join("\n"));
      return {
        code: mk("<="), alts: [mk("<")], extra: [String(s + a[0]), b.J ? CE : "0"],
        explain: b.J ? `<p>Индекстер 0..${n - 1}. a[${n}] оқылғанда Java шекараны тексеріп, ArrayIndexOutOfBoundsException лақтырады. Компилятор мұны байқамайды: индекс тек орындалу кезінде белгілі.</p>` : `<p>Индекстер 0..${n - 1}, ал a[${n}] - массивтен тыс жад. C++ шекараны тексермейді: бұл - анықталмаған әрекет. Бағдарлама кез келген сан басуы, құлауы не «дұрыс» жұмыс істегендей көрінуі мүмкін. Емтиханда жауап: UB.</p>`,
        hint: "Соңғы айналымда i неге тең және ондай индекс бар ма?",
      };
    } });
  TT({ id: "x-rec-order", level: 4, skills: ["rec"], title: "Рекурсия: басу реті",
    mk: (r, b) => {
      const n = r.int(2, 3);
      const forms = { pre: ["P", "R"], post: ["R", "P"], both: ["P", "R", "P"], tree: ["R", "P", "R"] };
      const f = r.pick(Object.keys(forms));
      const mk = (k) => b.prog(`f(${n});`, { fns: [`${b.fn("void", "f", "int n")} {\n    if (n == 0) return;\n${forms[k].map((x) => "    " + (x === "P" ? b.print(b.C ? 'n << " "' : 'n + " "') : "f(n - 1);")).join("\n")}\n}`] });
      return { code: mk(f), alts: Object.keys(forms).filter((k) => k !== f).map(mk),
        explain: (out) => `<p>Шақыру ағашын сал. Рекурсивті шақырудан бұрынғы басу төмен түскенде (n кемиді), кейінгі басу кері қайтқанда (n өседі) орындалады.${f === "tree" ? " Мұнда әр деңгей екі шақыру жасайды: бұл - екілік ағашты «ортадан» (in-order) аралау." : ""}</p><p>Жауап: ${code(out)}</p>`,
        hint: "Шақырулар стегін сал: әр шақыру қашан басталып, қашан аяқталады?" };
    } });
  TT({ id: "x-shadow", level: 2, skills: ["cond", "func"], title: "Блок ішіндегі айнымалы",
    mk: (r, b) => {
      const a = r.int(1, 9), c = r.int(10, 30);
      const mk = (inner) => b.prog([`int x = ${a};`, "{", `    ${inner ? "int " : ""}x = ${c};`, "    x++;", "    " + b.print(b.C ? 'x << " "' : 'x + " "'), "}", b.println("x")].join("\n"));
      return {
        code: mk(true), ce: b.J, alts: [mk(false)], extra: [`${c + 1} ${c + 1}`, `${c + 1} ${a + 1}`],
        explain: b.J ? `<p>Java бір әдіс ішінде сыртқы жергілікті айнымалыны ішкі блокта қайта жариялауға рұқсат бермейді: «variable x is already defined». C++-та бұл заңды (сыртқы x көлеңкеде қалады).</p>` : `<p>Ішкі блоктағы ${code("int x")} - жаңа, бөлек айнымалы: ол сыртқы x-ті жасырады (shadowing). Блок аяқталғанда ішкі x жойылады, сыртқы x = ${a} өзгермеген.</p>`,
        hint: "Ішкі блоктағы x - сол айнымалы ма, әлде жаңасы ма?",
      };
    } });
  TT({ id: "x-assign-if", level: 2, skills: ["cond", "ops"], title: "Шарттағы = белгісі",
    mk: (r, b) => {
      const k = r.int(1, 9), z = r.pick([0, 0, 1]);
      const mk = (op) => b.prog([`int x = ${k};`, `if (x ${op} ${z}) ${b.print('"yes "')}`, `else ${b.print('"no "')}`, b.println("x")].join("\n"));
      return {
        code: mk("="), ce: b.J, alts: [mk("==")], extra: [`yes ${k}`, `no ${z}`, `yes ${z}`],
        explain: b.J ? `<p>Java-да шарт тек boolean болуы керек. ${code(`x = ${z}`)} - меншіктеу, оның мәні int, сондықтан «incompatible types: int cannot be converted to boolean».</p>` : `<p>${code(`x = ${z}`)} - салыстыру емес, меншіктеу: x-ке ${z} жазылады және өрнектің мәні ${z}. ${z === 0 ? "0 - жалған, сондықтан else орындалады" : "Нөлден өзгеше сан - ақиқат, сондықтан if тармағы орындалады"}. x енді ${z}.</p>`,
        hint: "= мен == айырмашылығы. Өрнектің мәні неге тең?",
      };
    } });
  TT({ id: "x-switch", level: 2, skills: ["cond"], title: "switch және break",
    mk: (r, b) => {
      const v = r.int(1, 4), miss = r.distinct(2, 1, 4);
      const mk = (missing) => b.prog([`int v = ${v};`, "switch (v) {", ...[1, 2, 3, 4].map((c) => `    case ${c}: ${b.print(`"${String.fromCharCode(64 + c)}"`)}${missing.includes(c) ? "" : " break;"}`), `    default: ${b.print('"D"')}`, "}", b.println()].join("\n"));
      return { code: mk(miss), alts: [mk([]), mk([1, 2, 3, 4])],
        explain: (out) => `<p>case ${miss.join(" және ")} тармақтарында break жоқ: орындалу келесі case-ке «құлап өтеді» (fall-through) және break не switch соңына дейін жалғасады. Келесі case-тің шарты қайта тексерілмейді.</p><p>Жауап: ${code(out)}</p>`,
        hint: "v-ге сәйкес case-тен бастап, бірінші break-ке дейін не орындалады?" };
    } });
  TT({ id: "x-char", level: 1, skills: ["types", "ops"], title: "char және сан",
    mk: (r, b) => {
      const c1 = String.fromCharCode(97 + r.int(0, 10)), c2 = String.fromCharCode(97 + r.int(0, 10)), k = r.int(1, 5);
      if (b.J) {
        const exprs = r.shuffle([`'${c1}' + '${c2}'`, `"" + '${c1}' + '${c2}'`, `'${c1}' + '${c2}' + ""`, `'${c1}' + ${k}`, `(char) ('${c1}' + ${k})`, `"${c1}" + ${k} + ${k}`, `${k} + ${k} + "${c1}"`]).slice(0, 2);
        const mk = (es) => b.prog(es.map((e) => `System.out.println(${e});`).join("\n"));
        return { code: mk(exprs), alts: [mk(exprs.map((e) => `"" + ${e.startsWith("(char)") ? e : "(" + e + ")"}`).map((e) => e)), mk(exprs.map((e) => `"" + ${e}`))],
          explain: (out) => `<p>Java-да ${code("char + char")} не ${code("char + int")} - сан (int): таңбалардың кодтары қосылады. Жол тек String операнд пайда болған жерден басталады, ал + солдан оңға орындалады: ${code('"" + \'a\' + \'b\'')} = "ab", бірақ ${code('\'a\' + \'b\' + ""')} = "195".</p><pre>${esc(out)}</pre>`,
          hint: "+ солдан оңға орындалады. Қай сәтте бірінші String пайда болады?" };
      }
      const exprs = r.shuffle([`'${c1}' + ${k}`, `(char) ('${c1}' + ${k})`, `'${c2}' - 'a'`, `(int) '${c1}'`]).slice(0, 2);
      const toggle = (e) => (e.startsWith("(char) (") ? e.slice(8, -1) : e.startsWith("(int) ") ? e.slice(6) : e.includes("- 'a'") ? `(char) ('${c2}' + 1)` : `(char) (${e})`);
      const mk = (es) => b.prog(es.map((e) => `cout << ${e} << endl;`).join("\n"));
      return { code: mk(exprs), alts: [mk(exprs.map(toggle))],
        extra: [`${c1}${k}`],
        explain: (out) => `<p>${code(`'${c1}' + ${k}`)} - char пен int қосындысы int болады, сондықтан cout сан басады. Таңба керек болса, char-ға түрлендіру қажет. ${code("'x' - 'a'")} - алфавиттегі орын.</p><pre>${esc(out)}</pre>`,
        hint: "Өрнектің типі қандай: char ма, int пе?" };
    } });

  // ================================================================ C++ тұзақтары
  TT({ id: "c-ptr", level: 4, skills: ["ptr"], langs: ["cpp"], title: "*p++, (*p)++, *++p",
    mk: (r, b) => {
      const a = r.distinct(5, 10, 60), s = r.int(0, 2);
      const forms = ["*p++", "(*p)++", "*++p", "++*p", "*p + 2", "*(p + 2)"];
      const pair = r.chance(0.5);
      if (pair) {
        const e1 = r.pick(["*p + 2", "*(p + 2)"]);
        const mk = (e) => b.prog([b.arr("int", "a", a), `int* p = a + ${s};`, `int x = ${e};`, 'cout << x << " " << *p << endl;'].join("\n"));
        return { code: mk(e1), alts: [mk(e1 === "*p + 2" ? "*(p + 2)" : "*p + 2"), mk("p[1]")],
          explain: (out) => `<p>${code("*p + 2")} - p көрсететін мәнге 2 қосу; ${code("*(p + 2)")} - p-дан екі элемент кейінгі мән. * операторы + -тан бұрын орындалады.</p><p>Жауап: ${code(out)}</p>` };
      }
      const e = r.pick(forms.slice(0, 4));
      const mk = (ex) => b.prog([b.arr("int", "a", a), `int* p = a + ${s};`, `int x = ${ex};`, `cout << x << " " << *p << " " << a[${s}] << endl;`].join("\n"));
      return { code: mk(e), alts: forms.slice(0, 4).filter((f) => f !== e).map(mk),
        explain: (out) => `<p>Постфикс ++ * -тан күшті, бірақ ескі мәнді береді: ${code("*p++")} - p көрсеткен мәнді алады, сосын p жылжиды. ${code("(*p)++")} - мәнді арттырады (көрсеткіш орнында). ${code("*++p")} - алдымен p жылжиды. ${code("++*p")} - мәнді алдымен арттырады.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Операторлардың байланысу ретін жақшамен жазып көр." };
    } });
  TT({ id: "c-ref", level: 4, skills: ["ptr"], langs: ["cpp"], title: "Сілтеме қайта байланбайды",
    mk: (r, b) => {
      const x = r.int(1, 9), y = r.int(10, 30), k = r.int(2, 5);
      const ref = b.prog([`int x = ${x}, y = ${y};`, "int& r = x;", "r = y;", `y += ${k};`, "r += 1;", 'cout << x << " " << y << " " << r << endl;'].join("\n"));
      const copy = b.prog([`int x = ${x}, y = ${y};`, "int r = x;", "r = y;", `y += ${k};`, "r += 1;", 'cout << x << " " << y << " " << r << endl;'].join("\n"));
      const rebind = b.prog([`int x = ${x}, y = ${y};`, "int* r = &x;", "r = &y;", `y += ${k};`, "*r += 1;", 'cout << x << " " << y << " " << *r << endl;'].join("\n"));
      return { code: ref, alts: [rebind, copy],
        explain: (out) => `<p>Сілтеме жарияланғанда бір рет байланады және кейін басқа айнымалыға «ауыспайды». ${code("r = y;")} - r-ді y-ке бұру емес, x-ке y-тің мәнін (${y}) жазу. Сосын y өзгерсе, r өзгермейді; ${code("r += 1")} x-ті арттырады.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Сілтеме - айнымалының екінші аты. r = y не істейді?" };
    } });
  TT({ id: "c-copy", level: 5, skills: ["oop", "mem"], langs: ["cpp"], title: "Көшіру конструкторы мен меншіктеу",
    mk: (r, b) => {
      const cls = `class T {\npublic:\n    int v;\n    T(int x) : v(x) { cout << "C" << v << " "; }\n    T(const T& o) : v(o.v) { cout << "K" << v << " "; }\n    T& operator=(const T& o) {\n        v = o.v;\n        cout << "A" << v << " ";\n        return *this;\n    }\n};`;
      const fns = ["void byVal(T t) {}", "void byRef(const T& t) {}"];
      const pool = ["T c = a;", "b = a;", "byVal(a);", "byRef(b);", "T d(b);", "T e = T(7);"];
      const st = r.shuffle(pool).slice(0, 3);
      const mk = (ss) => b.prog(["T a(1);", "T b(2);", ...ss, "cout << endl;"].join("\n"), { classes: cls, fns });
      const naive = st.map((s) => (s === "T c = a;" ? "T c(0); c = a;" : s === "byRef(b);" ? "byVal(b);" : s === "b = a;" ? "b = T(a);" : s));
      const naive2 = st.map((s) => (s === "byVal(a);" ? "byRef(a);" : s === "T d(b);" ? "T d(0); d = b;" : s));
      return { code: mk(st), alts: [mk(naive), mk(naive2), mk(st.filter((s) => !s.startsWith("by")))],
        explain: (out) => `<p>${code("T c = a;")} - бұл меншіктеу емес, инициализация: көшіру конструкторы (K) шақырылады. ${code("b = a;")} - бар нысанға меншіктеу: operator= (A). Мәнмен беру ${code("byVal(a)")} көшірме жасайды (K), ал ${code("const T&")} көшірмейді. ${code("T e = T(7);")} - C++17-де уақытша нысан көшірілмейді (тек C7).</p><p>Жауап: ${code(out)}</p>`,
        hint: "Нысан жаңадан туа ма (конструктор), әлде бұрыннан бар ма (operator=)?" };
    } });
  TT({ id: "c-ub", level: 5, skills: ["mem", "types"], langs: ["cpp"], title: "Анықталмаған әрекет (UB)",
    mk: (r, b) => {
      const k = r.int(2, 9);
      const f = r.pick(["uninit", "dangling", "double", "noreturn", "overflow", "fine"]);
      const P = (main, o) => b.prog(main.join("\n"), o);
      const forms = {
        uninit: { code: P(["int sum;", `for (int i = 1; i <= ${k}; i++) sum += i;`, "cout << sum << endl;"]), alt: P(["int sum = 0;", `for (int i = 1; i <= ${k}; i++) sum += i;`, "cout << sum << endl;"]), why: `${code("sum")} инициализацияланбаған: жергілікті int айнымалының бастапқы мәні - жадта қалған кез келген «қоқыс». Оны оқу - UB. Нәтиже ${k * (k + 1) / 2} болып көрінуі мүмкін, бірақ кепілдік жоқ.` },
        dangling: { code: P(["int* p = make();", "cout << *p << endl;"], { fns: [`int* make() {\n    int z = ${k * 10};\n    return &z;\n}`] }), alt: P(["int* p = make();", "cout << *p << endl;", "delete p;"], { fns: [`int* make() {\n    int* z = new int(${k * 10});\n    return z;\n}`] }), why: "Функция жергілікті айнымалының адресін қайтарады. Функция аяқталғанда z жойылады (оның стектегі орны босайды), p «ілулі» (dangling) көрсеткішке айналады. Оны ашу - UB." },
        double: { code: P([`int* p = new int(${k});`, "int* q = p;", "delete p;", "delete q;", 'cout << "ok" << endl;']), alt: P([`int* p = new int(${k});`, "int* q = p;", "delete p;", "q = nullptr;", 'cout << "ok" << endl;']), why: "p мен q бір жадты көрсетеді. Бір жадты екі рет delete ету - UB (көбіне бағдарлама құлайды)." },
        noreturn: { code: P([`cout << sign(-${k}) << endl;`], { fns: [`int sign(int x) {\n    if (x > 0) return 1;\n    if (x == 0) return 0;\n}`] }), alt: P([`cout << sign(-${k}) << endl;`], { fns: [`int sign(int x) {\n    if (x > 0) return 1;\n    if (x == 0) return 0;\n    return -1;\n}`] }), why: "Теріс санда функция return-ге жетпей аяқталады. int қайтаратын функцияның мәнсіз аяқталуы - UB (Java-да мұндай код компиляциядан өтпейді)." },
        overflow: { code: P(["int x = 2147483647;", "x = x + 1;", "cout << x << endl;"]), alt: P(["long long x = 2147483647;", "x = x + 1;", "cout << x << endl;"]), why: "Таңбалы int-тің толып кетуі C++-та UB. Іс жүзінде көп жүйе -2147483648 басады, бірақ компилятор «толып кетпейді» деп есептеп, кодты оңтайландыруға құқылы. (Java-да бұл анықталған: мән айналады.)", forceUb: true },
        fine: { code: P([`int* p = new int(${k});`, "int* q = p;", "*q += 1;", "delete p;", "p = nullptr;", 'cout << (p == nullptr) << endl;']), alt: P([`int* p = new int(${k});`, "cout << *p + 1 << endl;", "delete p;"]), why: "Бұл кодта UB жоқ: q арқылы өзгеріс жойылмай тұрып жасалды, delete бір рет, кейін p нөлденді. Салыстыру 1 (true) басады." },
      };
      const x = forms[f];
      return { code: x.code, alts: [x.alt], forceUb: x.forceUb, extra: f === "overflow" ? ["-2147483648", "2147483648", CE] : f === "fine" ? [UBT, "0", CRASH] : [UBT, CE, "0"],
        prompt: "Бағдарламаның нәтижесі қандай?", explain: `<p>${x.why}</p>`, hint: "Әр көрсеткіш пен айнымалының «өмірін» қадағала: қашан туады, қашан жойылады?" };
    } });
  TT({ id: "c-virtual", level: 6, skills: ["inherit"], langs: ["cpp"], title: "Виртуал шақыру, кесу және конструктор",
    mk: (r, b) => {
      const virt = r.chance(0.65);
      const mkCls = (vt) => `class A {\npublic:\n    A() { show(); }\n    ${vt ? "virtual " : ""}void show() { cout << "A"; }\n    void call() { show(); }\n    virtual ~A() {}\n};\n\nclass B : public A {\npublic:\n    B() { show(); }\n    void show()${vt ? " override" : ""} { cout << "B"; }\n};`;
      const pool = ["B b;", 'A* p = new B();\np->show();\ndelete p;', "B b;\nA a = b;\na.show();", "B b;\nA& r = b;\nr.show();", "B b;\nb.call();"];
      const st = r.shuffle(pool).slice(0, 2);
      const mk = (vt) => b.prog(st.map((s) => "{\n" + s.split("\n").map((l) => "    " + l).join("\n") + '\n    cout << " ";\n}').join("\n") + "\ncout << endl;", { classes: mkCls(vt) });
      return { code: mk(virt), alts: [mk(!virt)], extra: [],
        explain: (out) => `<p>Төрт ереже: (1) конструктор ішінде виртуал шақыру әрқашан сол класс нұсқасына барады: A() жұмыс істегенде нысан әлі B емес. (2) Виртуал әдіс көрсеткіш/сілтеме арқылы шақырылса, нақты тип шешеді. (3) ${code("A a = b;")} - кесу (slicing): a енді таза A. (4) virtual жоқ болса, бәрі статикалық тип бойынша. Мұнда show() ${virt ? "виртуал" : "виртуал емес"}.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Әр жолда нысанның нақты типі қандай және шақыру сілтеме арқылы ма?" };
    } });
  TT({ id: "c-static-local", level: 3, skills: ["func", "mem"], langs: ["cpp"], title: "Функция ішіндегі static",
    mk: (r, b) => {
      const k = r.int(0, 5), st = r.int(2, 4);
      const mk = (stat) => b.prog(['cout << counter() << " ";', 'cout << counter() << " ";', 'cout << counter() << endl;'].join("\n"), { fns: [`int counter() {\n    ${stat ? "static " : ""}int c = ${k};\n    c += ${st};\n    return c;\n}`] });
      return { code: mk(true), alts: [mk(false)], extra: [`${k} ${k + st} ${k + 2 * st}`],
        explain: (out) => `<p>Функция ішіндегі ${code("static int c")} бір рет қана инициализацияланады және шақырулар арасында мәнін сақтайды (ол стекте емес, статикалық жадта тұрады).</p><p>Жауап: ${code(out)}</p>`,
        hint: "static айнымалы қашан туады және қашан жойылады?" };
    } });

  // ================================================================ Java тұзақтары
  TT({ id: "j-streq", level: 5, skills: ["jstr"], langs: ["java"], title: "Жолдарды салыстыру: == және equals",
    mk: (r, b) => {
      const w = r.pick(["exam", "java", "code", "astana", "midterm"]), cut = r.int(1, w.length - 1);
      const defs = [`String a = "${w}";`, `String b = "${w}";`, `String c = new String("${w}");`, `String head = "${w.slice(0, cut)}";`, `String d = head + "${w.slice(cut)}";`, `final String H = "${w.slice(0, cut)}";`, `String e = H + "${w.slice(cut)}";`];
      const cmps = r.shuffle(["a == b", "a == c", "a == d", "a == e", "a.equals(c)", "a == d.intern()", "c == c.intern()"]).slice(0, 3);
      const mk = (cs) => b.prog([...defs, `System.out.println(${cs.map((c) => (c.includes("==") ? `(${c})` : c)).join(' + " " + ')});`].join("\n"));
      return { code: mk(cmps), alts: [mk(cmps.map((c) => c.replace(/(\w+(?:\.intern\(\))?) == (\w+(?:\.intern\(\))?)/, "$1.equals($2)"))), mk(cmps.map((c) => (c.includes("==") ? "false" : c)))],
        explain: (out) => `<p>${code("==")} - адрестерді салыстырады. Литералдар (${code(`"${w}"`)}) пулда бір нысан. ${code("new String(...)")} әрқашан жаңа нысан. Бағдарлама жұмыс істеп тұрғанда құралған жол (${code("head + ...")}) - жаңа нысан, бірақ ${code("final")} тұрақты мен литералдың қосындысы компиляция кезінде есептеліп, пулға түседі. ${code("intern()")} пулдағы нұсқаны қайтарады. Мазмұнды салыстыру үшін әрқашан ${code("equals")}.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Әр жол нысаны қашан және қайда жасалады: пулда ма, үйіндіде ме?" };
    } });
  TT({ id: "j-intcache", level: 5, skills: ["jstr", "types"], langs: ["java"], title: "Integer кэші: 127 және 128",
    mk: (r, b) => {
      const v = r.pick([100, 127, -128, 5, 42]), w = r.pick([128, 1000, -129, 200, 500]);
      const mk = (t) => b.prog([`${t} a = ${v}, b = ${v};`, `${t} c = ${w}, d = ${w};`, `System.out.println((a == b) + " " + (c == d)${t === "Integer" ? ' + " " + c.equals(d)' : ""});`].join("\n"));
      return { code: mk("Integer"), alts: [mk("int")], extra: ["true true true", "false false true", "true false false"],
        explain: (out) => `<p>Integer - нысан. Автоорау ${code("Integer.valueOf")} арқылы жүреді: -128..127 аралығындағы мәндер үшін дайын (кэштегі) нысан қайтарылады, сондықтан ${code(`a == b`)} бір нысанды салыстырады. ${w} кэштен тыс: әр рет жаңа нысан, ${code("c == d")} - false. Мәнді салыстыру үшін ${code("equals")} не int.</p><p>Жауап: ${code(out)}</p>`,
        hint: "== нысандар үшін нені салыстырады? Integer нысандары қайдан алынады?" };
    } });
  TT({ id: "j-immut", level: 5, skills: ["jstr"], langs: ["java"], title: "String өзгермейді",
    mk: (r, b) => {
      const w = r.pick(["kazakh", "loop", "array", "object", "class"]);
      const ch = w[r.int(0, w.length - 1)], rep2 = ch.toUpperCase();
      const lines = (asg) => [`String s = "${w}";`, `${asg ? "s = " : ""}s.toUpperCase();`, `${asg ? "s = " : ""}s.concat("!");`, `String t = s.replace('${ch}', '${rep2}');`, 's += "?";', 'System.out.println(s + " " + t);'];
      const sb = [`StringBuilder s = new StringBuilder("${w}");`, 's.append("!");', 's.reverse();', 'System.out.println(s);'];
      const useSb = r.chance(0.25);
      if (useSb) return { code: b.prog(sb.join("\n")), alts: [b.prog([`String s = "${w}";`, 's.concat("!");', 'System.out.println(new StringBuilder(s).reverse());'].join("\n")), b.prog([`String s = "${w}";`, 's = s + "!";', 'System.out.println(s);'].join("\n"))],
        explain: (out) => `<p>StringBuilder - өзгермелі (mutable): append пен reverse нысанның өзін өзгертеді. String-тің әдістері, керісінше, жаңа жол қайтарады.</p><p>Жауап: ${code(out)}</p>` };
      return { code: b.prog(lines(false).join("\n")), alts: [b.prog(lines(true).join("\n"))], extra: [`${w.toUpperCase()}! ${w}`],
        explain: (out) => `<p>String өзгермейді (immutable): ${code("toUpperCase()")} пен ${code("concat()")} жаңа жол қайтарады, ал нәтиже еш жерге жазылмаса, ол жоғалады. Тек ${code('s += "?"')} s-ке жаңа жол меншіктейді. ${code("replace")} нәтижесі t-ге жазылды.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Әдістің нәтижесі айнымалыға жазыла ма?" };
    } });
  TT({ id: "j-static", level: 5, skills: ["stat", "oop"], langs: ["java"], title: "static және instance өрістер",
    mk: (r, b) => {
      const n = r.int(2, 4), add = r.int(5, 20);
      const ceForm = r.chance(0.3);
      const cls = (ts, ms) => `class Counter {\n    ${ts ? "static " : ""}int total = 0;\n    ${ms ? "static " : ""}int mine = 0;\n    Counter() {\n        total++;\n        mine++;\n    }\n    int report() { return total * 100 + mine; }\n}`;
      const body = (extra) => [...Array.from({ length: n }, (_, i) => `Counter c${i} = new Counter();`), `c0.total += ${add};`, ...(extra || []), `System.out.println(c0.mine + " " + c${n - 1}.total + " " + c${n - 1}.report());`];
      if (ceForm) {
        return { code: b.prog(body(["int x = report();"]).join("\n"), { classes: cls(true, false) }), ce: true, alts: [b.prog(body().join("\n"), { classes: cls(true, false) }), b.prog(body().join("\n"), { classes: cls(false, false) })],
          explain: `<p>${code("report()")} - instance әдіс: оны шақыру үшін нысан керек (${code("c0.report()")}). main - static, ол ешбір нысанға тиесілі емес, сондықтан «non-static method report() cannot be referenced from a static context».</p>` };
      }
      return { code: b.prog(body().join("\n"), { classes: cls(true, false) }), alts: [b.prog(body().join("\n"), { classes: cls(false, false) }), b.prog(body().join("\n"), { classes: cls(true, true) })],
        explain: (out) => `<p>${code("static int total")} - класқа ортақ ЖАЛҒЫЗ айнымалы: ${n} конструктор оны ${n} рет арттырды, ал ${code(`c0.total += ${add}`)} сол ортақ айнымалыны өзгертеді (кез келген нысан арқылы қатынауға болады). ${code("mine")} - әр нысанның өзінікі, әрқайсысында 1.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Неше total айнымалысы бар және неше mine?" };
    } });
  TT({ id: "j-overload", level: 5, skills: ["func", "inherit"], langs: ["java"], title: "Overload: қай әдіс таңдалады?",
    mk: (r, b) => {
      if (r.chance(0.4)) {
        const cls = "class Animal { }\n\nclass Dog extends Animal { }";
        const fns = ['static void greet(Animal a) { System.out.print("animal "); }', 'static void greet(Dog d) { System.out.print("dog "); }'];
        const calls = r.shuffle(["greet(x);", "greet((Dog) x);", "greet(new Dog());", "greet(new Animal());", "greet(y);"]).slice(0, 3);
        const mk = (cs) => b.prog(["Animal x = new Dog();", "Dog y = new Dog();", ...cs, "System.out.println();"].join("\n"), { fns, classes: cls });
        return { code: mk(calls), alts: [mk(calls.map((c) => (c === "greet(x);" ? "greet((Dog) x);" : c))), mk(calls.map((c) => (c === "greet(new Animal());" || c === "greet(x);" ? "greet(new Dog());" : c)))],
          explain: (out) => `<p>Overload (бір атаулы бірнеше әдіс) компиляция кезінде аргументтің СТАТИКАЛЫҚ типі бойынша таңдалады. ${code("x")} айнымалысының типі Animal, сондықтан ${code("greet(x)")} нысан Dog болса да greet(Animal)-ды шақырады. Нысанның нақты типі тек override (қайта анықтау) кезінде шешеді.</p><p>Жауап: ${code(out)}</p>`,
          hint: "Overload пен override-тың айырмасы: қайсысы компиляция кезінде, қайсысы орындалу кезінде шешіледі?" };
      }
      const all = { int: 'static void f(int x) { System.out.print("int "); }', long: 'static void f(long x) { System.out.print("long "); }', double: 'static void f(double x) { System.out.print("double "); }', Integer: 'static void f(Integer x) { System.out.print("Integer "); }', Object: 'static void f(Object x) { System.out.print("Object "); }' };
      const drop = r.pick(["int", "long", "Integer", "none", "none"]);
      const keys = Object.keys(all).filter((k) => k !== drop);
      const calls = r.shuffle(["f(c);", "f(s);", "f(7);", "f(7L);", "f(2.5f);", "f(big);"]).slice(0, 3);
      const mk = (ks) => b.prog(["char c = 'k';", "short s = 3;", "Integer big = 1000;", ...calls, "System.out.println();"].join("\n"), { fns: ks.map((k) => all[k]) });
      return { code: mk(keys), alts: [mk(Object.keys(all)), mk(keys.filter((k) => k !== "int")), mk(keys.filter((k) => k !== "Object"))],
        explain: (out) => `<p>Java үш кезеңмен іздейді: (1) дәл сәйкестік не кеңейту (char → int → long → double), орауышсыз; (2) тек ол табылмаса - автоорау (int → Integer) не ашу; (3) айнымалы аргументтер. Кеңейту автоораудан басым. Integer аргумент f(Integer)-ге дәл сәйкес. Бұл бағдарламада ${drop === "none" ? "барлық нұсқа бар" : `f(${drop}) жоқ`}.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Әр шақыру үшін: дәл тип бар ма? Кеңейтуге бола ма? Тек сосын орау." };
    } });
  TT({ id: "j-override", level: 6, skills: ["inherit"], langs: ["java"], title: "Өрістер, static және виртуал әдістер",
    mk: (r, b) => {
      const ax = r.int(1, 9), bx = r.int(10, 30);
      const cls = `class A {\n    int x = ${ax};\n    void show() { System.out.print("A" + x + " "); }\n    static void id() { System.out.print("sA "); }\n    void call() { show(); }\n}\n\nclass B extends A {\n    int x = ${bx};\n    @Override\n    void show() { System.out.print("B" + x + " "); }\n    static void id() { System.out.print("sB "); }\n}`;
      const pool = ["obj.show();", 'System.out.print(obj.x + " ");', "obj.id();", "obj.call();", 'System.out.print(((B) obj).x + " ");'];
      const st = r.shuffle(pool).slice(0, 3);
      const mk = (decl) => b.prog([decl, ...st, "System.out.println();"].join("\n"), { classes: cls });
      return { code: mk("A obj = new B();"), alts: [mk("B obj = new B();"), mk("A obj = new A();")],
        explain: (out) => `<p>Тек instance әдістер виртуал: ${code("obj.show()")} нысанның типі (B) бойынша. Өрістер қайта анықталмайды, тек жасырылады: ${code("obj.x")} айнымалының типі (A) бойынша ${ax}. static әдіс те айнымалы типі бойынша (sA). ${code("call()")} A-да жазылған, бірақ ішіндегі show() виртуал - B нұсқасы.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Әр жол үшін сұра: бұл әдіс пе, өріс пе, static пе?" };
    } });
  TT({ id: "j-cast", level: 6, skills: ["inherit", "exc"], langs: ["java"], title: "Түрлендіру: ClassCastException не компиляция қатесі",
    mk: (r, b) => {
      const cls = 'class A {\n    void hi() { System.out.print("A.hi "); }\n}\n\nclass B extends A {\n    void hi() { System.out.print("B.hi "); }\n    void onlyB() { System.out.print("onlyB "); }\n}';
      const f = r.pick(["ok", "cce", "ce-call", "ce-assign"]);
      const lines = { ok: ["A obj = new B();", "B bb = (B) obj;", "bb.onlyB();", "obj.hi();"], cce: ["A obj = new A();", "B bb = (B) obj;", "bb.onlyB();"], "ce-call": ["A obj = new B();", "obj.onlyB();"], "ce-assign": ["A obj = new B();", "B bb = obj;", "bb.onlyB();"] }[f];
      const ok = ["A obj = new B();", "B bb = (B) obj;", "bb.onlyB();", "obj.hi();"];
      return { code: b.prog([...lines, "System.out.println();"].join("\n"), { classes: cls }), ce: f.startsWith("ce"), alts: [b.prog([...ok, "System.out.println();"].join("\n"), { classes: cls }), b.prog(["B obj = new B();", "obj.onlyB();", "System.out.println();"].join("\n"), { classes: cls })], extra: ["ClassCastException лақтырылады", "A.hi"],
        explain: { ok: "<p>Нысан шынымен B, сондықтан (B) түрлендіру сәтті. Түрлендіруден кейін B-ның әдістері қолжетімді.</p>", cce: "<p>Нысан A, ал оны B-ға түрлендіру мүмкін емес: компилятор рұқсат береді (A айнымалысы B-ны көрсетуі мүмкін), бірақ орындалу кезінде ClassCastException.</p>", "ce-call": "<p>Компилятор айнымалының типіне (A) қарайды: A-да onlyB() жоқ. Нысан B болса да, түрлендірусіз шақыруға болмайды.</p>", "ce-assign": "<p>A мәнін B айнымалысына анық түрлендірусіз жазуға болмайды (кішірейтетін түрлендіру): incompatible types.</p>" }[f],
        hint: "Компилятор нені біледі (айнымалының типі) және орындалу кезінде не белгілі (нысанның типі)?" };
    } });
  TT({ id: "j-ctor-order", level: 6, skills: ["oop", "inherit"], langs: ["java"], title: "static блок, init блок, конструктор реті",
    mk: (r, b) => {
      const twice = r.chance(0.5), hasInit = r.chance(0.7);
      const cls = `class A {\n    static { System.out.print("1"); }\n${hasInit ? '    { System.out.print("2"); }\n' : ""}    A() { System.out.print("3"); }\n}\n\nclass B extends A {\n    static { System.out.print("4"); }\n${hasInit ? '    { System.out.print("5"); }\n' : ""}    B() { System.out.print("6"); }\n}`;
      const main = ["new B();", twice ? 'System.out.print(" ");\nnew B();' : null, "System.out.println();"].filter(Boolean).join("\n");
      const seq = (parts) => parts.filter((x) => hasInit || (x !== "2" && x !== "5")).join("");
      const one = (st) => seq([...(st ? ["1", "4"] : []), "2", "3", "5", "6"]);
      const wrong1 = seq(["1", "2", "3", "4", "5", "6"]) + (twice ? " " + seq(["1", "2", "3", "4", "5", "6"]) : "");
      const wrong2 = seq(["4", "5", "6", "1", "2", "3"]) + (twice ? " " + seq(["5", "6", "2", "3"]) : "");
      const wrong3 = one(true) + (twice ? " " + one(true) : "");
      const wrong4 = seq(["1", "4", "5", "2", "3", "6"]) + (twice ? " " + seq(["5", "2", "3", "6"]) : "");
      return { code: b.prog(main, { classes: cls }), extra: twice ? [wrong3, wrong1, wrong2, wrong4] : [wrong1, wrong2, wrong4],
        explain: (out) => `<p>Рет: (1) класс алғаш қолданылғанда static блоктар бір рет орындалады - алдымен база (1), сосын туынды (4). (2) Әр new кезінде: база бөлігі толық құрылады - init блок (2), конструктор (3); сосын туынды - init блок (5), конструктор (6). ${twice ? "Екінші нысанда static блоктар қайталанбайды." : ""}</p><p>Жауап: ${code(out)}</p>`,
        hint: "static нәрсе нысанға емес, класқа жатады: ол неше рет орындалады?" };
    } });
  TT({ id: "j-exc", level: 5, skills: ["exc"], langs: ["java"], title: "Ерекшеліктер: finally, catch реті",
    mk: (r, b) => {
      const f = r.pick(["finret", "finval", "flow", "order", "checked"]);
      const a = r.int(1, 9), c = r.int(10, 30);
      if (f === "finret") return { code: b.prog("System.out.println(f());", { fns: [`static int f() {\n    try {\n        return ${a};\n    } finally {\n        return ${c};\n    }\n}`] }), alts: [b.prog("System.out.println(f());", { fns: [`static int f() {\n    try {\n        return ${a};\n    } finally {\n        System.out.print("");\n    }\n}`] })], extra: [`${a}\n${c}`],
        explain: `<p>finally әрқашан орындалады - return-нен кейін де. finally ішіндегі return try-дағы return-ді «басып кетеді»: әдіс ${c} қайтарады. (Мұндай код жаман тәжірибе: компилятор ескертеді.)</p>` };
      if (f === "finval") return { code: b.prog("System.out.println(f());", { fns: [`static int f() {\n    int x = ${a};\n    try {\n        return x;\n    } finally {\n        x += ${c};\n    }\n}`] }), extra: [String(a + c), CE],
        explain: `<p>${code("return x")} орындалғанда қайтарылатын МӘН (${a}) сақталып қойылады. Сосын finally x-ті өзгертеді, бірақ ол сақталған мәнге әсер етпейді (int - мәндік тип).</p>` };
      if (f === "flow") {
        const mk = (div) => b.prog(['System.out.print("1 ");', "try {", '    System.out.print("2 ");', `    int z = ${a} / ${div};`, '    System.out.print("3 ");', "} catch (ArithmeticException e) {", '    System.out.print("4 ");', "} finally {", '    System.out.print("5 ");', "}", 'System.out.println("6");'].join("\n"));
        return { code: mk(0), alts: [mk(1), b.prog(['System.out.print("1 ");', 'System.out.print("2 ");', 'System.out.print("4 ");', 'System.out.print("3 ");', 'System.out.println("5 6");'].join("\n"))],
          explain: "<p>Нөлге бөлуде ерекшелік шығады: try блогының қалған бөлігі (3) орындалмайды, басқару catch-ке өтеді (4), сосын finally (5). Ерекшелік ұсталғандықтан, бағдарлама әрі қарай жалғасады (6).</p>" };
      }
      if (f === "order") return { code: b.prog(["try {", `    int z = ${a} / 0;`, "} catch (Exception e) {", '    System.out.println("E");', "} catch (ArithmeticException e) {", '    System.out.println("A");', "}"].join("\n")), ce: true, alts: [b.prog(["try {", `    int z = ${a} / 0;`, "} catch (ArithmeticException e) {", '    System.out.println("A");', "} catch (Exception e) {", '    System.out.println("E");', "}"].join("\n"))], extra: ["E", "E\nA"],
        explain: "<p>catch блоктары жоғарыдан төмен тексеріледі. Exception - ArithmeticException-нің атасы, ол бәрін бірінші ұстап алады, сондықтан екінші catch-ке ешқашан жол жоқ: «exception ArithmeticException has already been caught». Нақтырақ түрі жоғарыда тұруы керек.</p>" };
      return { code: b.prog(["check(-1);", 'System.out.println("done");'].join("\n"), { fns: ['static void check(int x) {\n    if (x < 0) throw new Exception("negative");\n}'] }), ce: true, alts: [b.prog(["try {", "    check(-1);", "} catch (Exception e) {", "    System.out.println(e.getMessage());", "}"].join("\n"), { fns: ['static void check(int x) throws Exception {\n    if (x < 0) throw new Exception("negative");\n}'] })], extra: ["done", "Exception лақтырылады"],
        explain: `<p>Exception - тексерілетін (checked) ерекшелік: оны лақтыратын әдіс не өзі ұстауы керек, не ${code("throws Exception")} деп жариялауы керек. Әйтпесе «unreported exception». RuntimeException мен оның ұрпақтары (ArithmeticException т.б.) бұл талаптан босатылған.</p>` };
    } });
  TT({ id: "j-objref", level: 4, skills: ["ptr", "oop"], langs: ["java"], title: "Нысан сілтемелері мен әдістер",
    mk: (r, b) => {
      const a = r.int(1, 9), c = r.int(10, 19);
      const cls = "class P {\n    int v;\n    P(int v) { this.v = v; }\n}";
      const fns = ["static void change(P p) { p.v = 100; }", "static void reassign(P p) { p = new P(200); }", "static void swap(P x, P y) {\n    P t = x;\n    x = y;\n    y = t;\n}"];
      const pool = ["change(a);", "reassign(b);", "swap(a, b);", "P c = a;\nc.v++;", "int[] arr = {a.v, b.v};\nint[] alias = arr;\nalias[0] = -1;\nSystem.out.print(arr[0] + \" \");"];
      const st = r.shuffle(pool).slice(0, 2);
      const mk = (ss) => b.prog([`P a = new P(${a});`, `P b = new P(${c});`, ...ss, 'System.out.println(a.v + " " + b.v);'].join("\n"), { classes: cls, fns });
      const naiveCopy = st.map((s) => (s === "change(a);" ? "" : s === "P c = a;\nc.v++;" ? "P c = new P(a.v);\nc.v++;" : s)).filter(Boolean);
      const naiveRef = st.map((s) => (s === "reassign(b);" ? "b = new P(200);" : s === "swap(a, b);" ? "P t = a;\na = b;\nb = t;" : s));
      return { code: mk(st), alts: [mk(naiveRef), mk(naiveCopy)],
        explain: (out) => `<p>Java-да бәрі мәнмен беріледі, бірақ нысан айнымалысының мәні - сілтеме. Сондықтан әдіс ортақ нысанның өрістерін өзгерте алады (${code("p.v = 100")}), бірақ сыртқы айнымалыны басқа нысанға бұра алмайды (${code("p = new P(...)")} пен swap тек көшірмелерді өзгертеді). ${code("P c = a")} жаңа нысан жасамайды.</p><p>Жауап: ${code(out)}</p>`,
        hint: "Әр айнымалыны нысанға сызылған көрсеткі ретінде сал." };
    } });
  TT({ id: "j-xpp", level: 2, skills: ["ops"], langs: ["java"], title: "x = x++",
    mk: (r, b) => {
      const k = r.int(2, 9), f = r.pick(["self", "mix", "arr"]);
      if (f === "self") return { code: b.prog([`int x = ${k};`, "x = x++;", "x = x++;", "System.out.println(x);"].join("\n")), alts: [b.prog([`int x = ${k};`, "x++;", "x++;", "System.out.println(x);"].join("\n"))], extra: [String(k + 1)],
        explain: `<p>${code("x = x++")}: алдымен x++ ескі мәнді (${k}) береді және x-ті ${k + 1}-ге арттырады, СОСЫН меншіктеу x-ке ескі мәнді (${k}) қайта жазады. Өсім жоғалады.</p>` };
      if (f === "mix") return { code: b.prog([`int x = ${k};`, "int y = x++ + ++x;", 'System.out.println(x + " " + y);'].join("\n")), alts: [b.prog([`int x = ${k};`, "int y = x + x;", "x += 2;", 'System.out.println(x + " " + y);'].join("\n")), b.prog([`int x = ${k};`, "int y = (x + 1) + (x + 1);", "x += 2;", 'System.out.println(x + " " + y);'].join("\n"))],
        explain: `<p>Java-да операндтар солдан оңға есептеледі: ${code("x++")} = ${k} (x енді ${k + 1}), ${code("++x")} = ${k + 2}. y = ${2 * k + 2}. (C++-та бір өрнекте бір айнымалыны екі рет өзгерту - UB, Java-да анықталған.)</p>` };
      return { code: b.prog(["int[] a = {0, 0, 0, 0};", "int i = 1;", "a[i] = i = 3;", "a[i] = i++;", 'System.out.println(Arrays.toString(a) + " " + i);'].join("\n")), alts: [b.prog(["int[] a = {0, 0, 0, 0};", "int i = 1;", "i = 3;", "a[i] = i;", "a[i] = i;", "i++;", 'System.out.println(Arrays.toString(a) + " " + i);'].join("\n"))],
        explain: "<p>Меншіктеуде алдымен сол жақтағы массив индексі есептеледі (a[1]), сосын оң жақ. Сондықтан a[1] = 3 (i = 3 болса да, индекс бұрын анықталған). Келесі жолда a[3] = 3, сосын i = 4.</p>" };
    } });
  TT({ id: "j-concat", level: 1, skills: ["types", "ops"], langs: ["java"], title: "+ жол мен санда",
    mk: (r, b) => {
      const a = r.int(1, 9), c = r.int(1, 9), w = r.pick(["x", "ab", "Q"]);
      const pool = [`${a} + ${c} + "${w}"`, `"${w}" + ${a} + ${c}`, `"${w}" + (${a} + ${c})`, `${a} + "${w}" + ${c}`, `${a} * ${c} + "${w}" + ${a} * ${c}`];
      const es = r.shuffle(pool).slice(0, 2);
      const mk = (xs) => b.prog(xs.map((e) => `System.out.println(${e});`).join("\n"));
      return { code: mk(es), alts: [mk(es.map((e) => `"" + ${e}`)), mk(es.map((e) => e.replace(/(\d) \+ (\d)/, "($1 + $2)")))],
        explain: (out) => `<p>+ солдан оңға орындалады. String пайда болғанға дейін + сандарды қосады, ал String-тен кейін әр + жалғау (конкатенация) болады. * пен жақша бәрінен бұрын.</p><pre>${esc(out)}</pre>`,
        hint: "Өрнекті солдан оңға бір-бір амалдан есепте: әр қадамда нәтиже қандай типте?" };
    } });
  TT({ id: "j-short", level: 2, skills: ["cond", "exc"], langs: ["java"], title: "&& және & (қысқа тұйықталу)",
    mk: (r, b) => {
      const k = r.int(2, 9), useAnd = r.chance(0.5);
      const mk = (op1, op2) => b.prog(["int x = 0, cnt = 0;", `if (x != 0 ${op1} ${k * 10} / x > 1) cnt++;`, `if (x == 0 ${op2} ++cnt > 0) cnt += 10;`, "System.out.println(cnt);"].join("\n"));
      const prog = useAnd ? mk("&", "||") : mk("&&", r.pick(["||", "|"]));
      return { code: prog, alts: [mk("&&", "||"), mk("&&", "|")], extra: ["ArithmeticException лақтырылады", "1", "0"],
        explain: `<p>${code("&&")} мен ${code("||")} қысқа тұйықталады: сол жақ нәтижені шешсе, оң жақ есептелмейді (бөлу де, ++cnt те). ${code("&")} пен ${code("|")} екі жағын да әрқашан есептейді: ${code("&")} кезінде нөлге бөлу орындалып, ArithmeticException шығады.</p>` };
    } });

  // ================================================================ Big-O (теория, генерацияланады)
  // Әр нұсқаның жауабы құрылымынан белгілі; verify оны интерпретатормен әр n-де операция санап тексереді.
  const CX = ["O(1)", "O(log n)", "O(√n)", "O(n)", "O(n log n)", "O(n²)", "O(n³)", "O(2ⁿ)"];
  const CXF = { "O(1)": () => 1, "O(log n)": (n) => Math.log2(n), "O(√n)": (n) => Math.sqrt(n), "O(n)": (n) => n, "O(n log n)": (n) => n * Math.log2(n), "O(n²)": (n) => n * n, "O(n³)": (n) => n * n * n, "O(2ⁿ)": (n) => 2 ** n };
  const CX_SHAPES = [
    { c: "O(n²)", body: (m) => [`for (int i = 0; i < n; i++)`, `    for (int j = 0; j < n; j++)`, `        ${m}`] },
    { c: "O(n²)", body: (m) => [`for (int i = 0; i < n; i++)`, `    for (int j = 0; j < i; j++)`, `        ${m}`], trap: "j < i болса да, жалпы саны n(n-1)/2: тұрақты көбейткіш O-ны өзгертпейді." },
    { c: "O(log n)", body: (m) => [`for (int i = 1; i < n; i *= 2)`, `    ${m}`] },
    { c: "O(log n)", body: (m) => [`int k = n;`, `while (k > 1) {`, `    k /= 3;`, `    ${m}`, `}`] },
    { c: "O(n log n)", body: (m) => [`for (int i = 0; i < n; i++)`, `    for (int j = 1; j < n; j *= 2)`, `        ${m}`] },
    { c: "O(n)", body: (m) => [`for (int i = 0; i < n; i++)`, `    ${m}`, `for (int j = 0; j < n; j++)`, `    ${m}`], trap: "Бірінен соң бірі тұрған циклдар қосылады (n + n), көбейтілмейді." },
    { c: "O(n)", body: (m) => [`for (int i = 0; i < n; i++)`, `    for (int j = 0; j < 50; j++)`, `        ${m}`], trap: "Ішкі цикл n-ге тәуелсіз: 50 - тұрақты." },
    { c: "O(n)", body: (m) => [`for (int i = n; i > 0; i /= 2)`, `    for (int j = 0; j < i; j++)`, `        ${m}`], trap: "n + n/2 + n/4 + ... < 2n: геометриялық қатар. Көп адам O(n log n) деп қателеседі." },
    { c: "O(√n)", body: (m) => [`for (int i = 1; i * i <= n; i++)`, `    ${m}`] },
    { c: "O(n³)", body: (m) => [`for (int i = 0; i < n; i++)`, `    for (int j = 0; j < n; j++)`, `        for (int k = 0; k < n; k++)`, `            ${m}`] },
    { c: "O(1)", body: (m) => [`for (int i = 0; i < 1000; i++)`, `    ${m}`], trap: "Цикл 1000 рет айналады, ол n-ге тәуелді емес." },
    { c: "O(n²)", body: (m) => [`for (int i = 0; i < n; i++)`, `    for (int j = i; j < n; j += 2)`, `        ${m}`] },
    { c: "O(n log n)", body: (m) => [`for (int i = 1; i <= n; i++)`, `    for (int j = i; j <= n; j += i)`, `        ${m}`], trap: "Ішкі цикл n/i рет: n(1 + 1/2 + 1/3 + ...) ≈ n ln n (гармоникалық қатар)." },
  ];
  const CX_REC = [
    { c: "O(2ⁿ)", fn: (b, m) => `${b.fn("int", "f", "int n")} {\n    ${m}\n    if (n <= 1) return 1;\n    return f(n - 1) + f(n - 1);\n}` },
    { c: "O(n)", fn: (b, m) => `${b.fn("int", "f", "int n")} {\n    ${m}\n    if (n <= 1) return 1;\n    return f(n - 1) + 1;\n}` },
    { c: "O(log n)", fn: (b, m) => `${b.fn("int", "f", "int n")} {\n    ${m}\n    if (n <= 1) return 1;\n    return f(n / 2) + 1;\n}` },
    { c: "O(n)", fn: (b, m) => `${b.fn("int", "f", "int n")} {\n    ${m}\n    if (n <= 1) return 1;\n    return f(n / 2) + f(n / 2);\n}`, trap: "Екі шақыру, бірақ әрқайсысы n/2: шақыру ағашында ~2n түйін, ал 2ⁿ емес." },
    { c: "O(n log n)", fn: (b, m) => `${b.fn("int", "f", "int n")} {\n    if (n <= 1) return 1;\n    for (int i = 0; i < n; i++) ${m}\n    return f(n / 2) + f(n / 2);\n}`, trap: "Әр деңгейде барлығы n жұмыс, деңгей саны log n (біріктіріп сұрыптау сияқты)." },
  ];
  const CX_N = { "O(2ⁿ)": [8, 12], "O(n³)": [8, 32], "O(n²)": [32, 256] };
  T({ id: "x-bigo", kind: "theory", level: 3, skills: ["cx"], title: "Күрделілікті бағала (Big-O)",
    gen: (r, lang) => {
      const b = B(lang);
      const glob = b.C ? "long long cnt = 0;" : "static long cnt = 0;";
      let snippet, full, c, trap;
      const rec = r.chance(0.3);
      if (rec) {
        const s = r.pick(CX_REC); c = s.c; trap = s.trap;
        snippet = s.fn(b, "work();").replace(/\n {4}work\(\);/, "\n    work();");
        full = (n) => b.prog([`f(${n});`, b.println("cnt")].join("\n"), { globals: glob, fns: [s.fn(b, "cnt++;")] });
      } else {
        const s = r.pick(CX_SHAPES); c = s.c; trap = s.trap;
        snippet = [b.fn("void", "solve", "int n") + " {", ...s.body("work();").map((l) => "    " + l), "}"].join("\n");
        full = (n) => b.prog([`int n = ${n};`, ...s.body("cnt++;"), b.println("cnt")].join("\n"), { globals: glob });
      }
      const near = { "O(n)": ["O(n log n)", "O(n²)"], "O(n²)": ["O(n log n)", "O(n³)"], "O(log n)": ["O(n)", "O(√n)"], "O(n log n)": ["O(n²)", "O(n)"], "O(1)": ["O(n)", "O(log n)"], "O(√n)": ["O(n)", "O(log n)"], "O(n³)": ["O(n²)", "O(2ⁿ)"], "O(2ⁿ)": ["O(n²)", "O(n)"] }[c];
      const opts = [c, ...near, ...r.shuffle(CX.filter((x) => x !== c && !near.includes(x)))].slice(0, 4);
      const options = r.shuffle(opts);
      const ns = rec ? (c === "O(2ⁿ)" ? [8, 12] : [32, 512]) : CX_N[c] || [256, 4096];   // рекурсия тереңдігі стектен аспасын
      return {
        kind: "theory", prompt: "work() функциясы O(1) уақыт алады. Код n бойынша қандай уақыт күрделілігіне ие?", code: snippet, options, answer: options.indexOf(c),
        explain: `<p>${trap || "Ең ішкі әрекет неше рет орындалатынын сана: кірістірілген циклдардың айналым саны көбейтіледі, қатар тұрғандары қосылады."} Жауап: ${c}.</p>`,
        hints: ["Ең ішкі жол неше рет орындалады?", "Әр циклдің айналым санын n арқылы жаз.", "Кірістірілген циклдар көбейтіледі, қатар тұрғандары қосылады.", `Жауап: ${c}.`],
        cx: { claim: c, ns, programs: ns.map(full) },
        traceable: false,
      };
    } });
  XLG.CXF = CXF;

  // ================================================================ Теория банкі (қолмен жазылған, түпнұсқа)
  // [тіл, деңгей, дағды, сұрақ, [дұрыс, қате, қате, қате], түсіндірме]
  const TH = [
    ["both", 1, "types", "Төмендегі типтердің қайсысы бүтін санның ең үлкен ауқымын сақтайды?", ["C++: long long, Java: long", "int", "short", "char"], "64 биттік бүтін тип: C++-та long long (стандарт бойынша кемінде 64 бит), Java-да long."],
    ["both", 1, "types", "7 / 2 * 2 өрнегінің мәні (екі тілде де) қандай?", ["6", "7", "7.0", "8"], "7 / 2 = 3 (бүтін бөлу), 3 * 2 = 6."],
    ["both", 1, "ops", "a % b өрнегінде a = -7, b = 3 болса, нәтиже қандай?", ["-1", "2", "1", "-2"], "C++11 және Java-да бүтін бөлу нөлге қарай кесіледі, сондықтан қалдықтың таңбасы бөлінгіштікімен бірдей: -7 = 3·(-2) + (-1)."],
    ["both", 2, "loop", "for (int i = 0; i < n; i++) циклі неше рет айналады?", ["n", "n - 1", "n + 1", "n / 2"], "i = 0, 1, ..., n-1: барлығы n мән."],
    ["both", 2, "loop", "while мен do-while циклдарының негізгі айырмасы қандай?", ["do-while денесі кем дегенде бір рет орындалады", "while тезірек жұмыс істейді", "do-while-да break жұмыс істемейді", "Айырмасы жоқ"], "do-while шартты денеден кейін тексереді."],
    ["both", 2, "cond", "switch ішінде case тармағының соңында break болмаса не болады?", ["Келесі case-тің коды да орындалады", "Компиляция қатесі", "switch қайта басталады", "Бағдарлама тоқтайды"], "Бұл fall-through деп аталады."],
    ["both", 3, "arr", "n элементті массивтің соңғы элементінің индексі қандай?", ["n - 1", "n", "1", "n + 1"], "Индекстеу 0-ден басталады."],
    ["both", 3, "func", "Рекурсивті функцияда базалық жағдай не үшін керек?", ["Рекурсияны тоқтату үшін", "Жылдамдату үшін", "Жадты үнемдеу үшін", "Компилятор талап етеді"], "Базалық жағдай болмаса, шақырулар шексіз жалғасып, стек толып кетеді."],
    ["both", 3, "bsearch", "Сұрыпталған массивте екілік іздеудің ең нашар жағдайдағы уақыты қандай?", ["O(log n)", "O(n)", "O(1)", "O(n log n)"], "Әр қадамда іздеу аймағы екі есе кішірейеді."],
    ["both", 4, "rec", "Рекурсия тым терең болса (мысалы 10⁶ деңгей), не болуы ықтимал?", ["Стек толып кетеді (stack overflow)", "Үйінді толады", "Компиляция қатесі", "Ештеңе болмайды"], "Әр шақыру стекте фрейм алады; стектің өлшемі шектеулі."],
    ["both", 4, "cx", "Көпіршікті сұрыптаудың (bubble sort) ең нашар жағдайдағы уақыты қандай?", ["O(n²)", "O(n log n)", "O(n)", "O(log n)"], "Екі кірістірілген цикл, әрқайсысы n-ге дейін."],
    ["both", 4, "cx", "Біріктіру арқылы сұрыптаудың (merge sort) уақыты қандай?", ["O(n log n)", "O(n²)", "O(n)", "O(log n)"], "log n деңгей, әр деңгейде O(n) біріктіру."],
    ["both", 5, "oop", "Инкапсуляция дегеніміз не?", ["Деректерді жасырып, оларға тек әдістер арқылы қатынау", "Бір класстың екіншісінен мұра алуы", "Бір атаулы бірнеше әдіс", "Нысанды көшіру"], "Өрістер private, ал оларға қатынау public әдістер арқылы."],
    ["both", 5, "oop", "Конструктордың қайтару типі қандай?", ["Жоқ (қайтару типі жазылмайды)", "void", "Класстың өзі", "int"], "Конструктордың қайтару типі жоқ; void жазылса, ол қарапайым әдіске айналады."],
    ["both", 5, "inherit", "Overloading пен overriding-тің айырмасы қандай?", ["Overloading - бір класта параметрлері әртүрлі әдістер, overriding - ұрпақта база әдісін қайта жазу", "Екеуі бірдей", "Overloading тек конструкторларға", "Overriding компиляция кезінде шешіледі"], "Overload компиляция кезінде (статикалық тип бойынша), override орындалу кезінде (нысан типі бойынша) шешіледі."],
    ["both", 6, "inherit", "Абстракт класстың нысанын new арқылы жасауға бола ма?", ["Жоқ", "Иә, әрқашан", "Тек конструкторы болса", "Тек static әдістері болса"], "Абстракт класс тек база ретінде қолданылады; ұрпақтың нысаны жасалады."],
    ["both", 6, "stack", "Стек қандай принциппен жұмыс істейді?", ["LIFO: соңғы кірген бірінші шығады", "FIFO: бірінші кірген бірінші шығады", "Кездейсоқ", "Сұрыпталған ретпен"], "Стек - LIFO, кезек (queue) - FIFO."],
    ["both", 6, "freq", "n элементтің әрқайсысы неше рет кездесетінін хэш-кестемен санаудың орташа уақыты қандай?", ["O(n)", "O(n²)", "O(n log n)", "O(1)"], "Әр элементке хэш-кестеде орташа O(1) операция."],
    ["both", 7, "dp", "Динамикалық бағдарламалау қандай есептерге қолайлы?", ["Ішкі есептері қайталанатын және оңтайлы құрылымы бар есептер", "Тек сұрыптау", "Тек жолдармен жұмыс", "Кез келген рекурсия"], "Бір ішкі есеп бірнеше рет шешілмес үшін нәтиже кестеде сақталады."],
    ["both", 7, "backtrack", "Бэктрекингтегі «кесу» (pruning) не береді?", ["Жауапқа апармайтын тармақтарды ерте тастап, уақытты үнемдейді", "Жадты тазартады", "Нәтижені сұрыптайды", "Рекурсияны циклге айналдырады"], "Шартқа сай келмейтін тармақ әрі қарай зерттелмейді."],
    ["cpp", 1, "types", "C++-та int x; деп жарияланған жергілікті айнымалының бастапқы мәні қандай?", ["Анықталмаған (оқу - UB)", "0", "-1", "Компиляция қатесі"], "Жергілікті қарапайым айнымалылар автоматты түрде инициализацияланбайды. Глобал айнымалылар 0-мен инициализацияланады."],
    ["cpp", 2, "ops", "C++-та if (x = 5) жазылса не болады?", ["x-ке 5 жазылады және шарт әрқашан ақиқат", "Компиляция қатесі", "x 5-пен салыстырылады", "Шарт әрқашан жалған"], "Меншіктеу өрнегінің мәні 5, ал нөлден өзгеше сан - ақиқат."],
    ["cpp", 3, "arr", "C++-та int a[5]; a[5] = 1; жолы не тудырады?", ["Анықталмаған әрекет", "Компиляция қатесі", "out_of_range ерекшелігі", "a[0] өзгереді"], "C++ массив шекарасын тексермейді."],
    ["cpp", 3, "func", "void f(int& x) функциясында x параметрі қалай беріледі?", ["Сілтеме арқылы: функция сыртқы айнымалыны өзгертеді", "Мәнмен: көшірме", "Көрсеткішпен", "Тек оқуға"], "& - сілтеме, ол сыртқы айнымалының екінші аты."],
    ["cpp", 4, "ptr", "int* p = nullptr; cout << *p; не тудырады?", ["Анықталмаған әрекет (көбіне құлау)", "0 басылады", "Компиляция қатесі", "nullptr басылады"], "Нөлдік көрсеткішті ашу - UB."],
    ["cpp", 4, "ptr", "int a[] = {10, 20, 30}; int* p = a; *(p + 1) мәні қандай?", ["20", "11", "10", "Адрес"], "p + 1 - келесі элементтің адресі, * оны ашады."],
    ["cpp", 4, "mem", "new арқылы бөлінген жад қашан босайды?", ["delete шақырылғанда ғана", "Функция аяқталғанда", "Бағдарлама бірден тазалайды", "Көрсеткіш жойылғанда"], "Үйіндідегі жад автоматты босамайды; delete ұмытылса - жад ағыны (memory leak)."],
    ["cpp", 4, "mem", "new int[10] арқылы алынған жадты қалай босату керек?", ["delete[] p;", "delete p;", "free(p);", "Босатудың қажеті жоқ"], "Массив үшін delete[] формасы керек; delete p - UB."],
    ["cpp", 5, "oop", "C++ класында мүшелердің әдепкі қатынау деңгейі қандай?", ["private", "public", "protected", "package"], "class-та әдепкіде private, struct-та public."],
    ["cpp", 5, "mem", "Деструктор қашан шақырылады?", ["Нысан өмірі аяқталғанда: блоктан шыққанда не delete кезінде", "Тек бағдарлама соңында", "Әр әдістен кейін", "Ешқашан автоматты емес"], "Стектегі нысан блоктан шыққанда, үйіндідегі - delete кезінде."],
    ["cpp", 5, "oop", "Көшіру конструкторы қай кезде шақырылмайды?", ["Бар нысанға b = a; меншіктегенде", "T b = a; кезінде", "Нысанды функцияға мәнмен бергенде", "T b(a); кезінде"], "b = a - бар нысанға меншіктеу: operator= шақырылады."],
    ["cpp", 5, "oop", "Класта «Үштік ережесі» (rule of three) нені айтады?", ["Деструктор, көшіру конструкторы, көшіру operator= - біреуі керек болса, үшеуі де керек", "Класта үштен көп өріс болмауы керек", "Үш конструктор міндетті", "Үш деңгейлі мұрагерлік"], "Әдетте класс өз ресурсын (мысалы new-мен бөлінген жадты) басқарғанда үшеуі де керек."],
    ["cpp", 6, "inherit", "Неліктен полиморфты база класстың деструкторы virtual болуы керек?", ["Base* арқылы delete кезінде туындының деструкторы да шақырылуы үшін", "Жылдамдық үшін", "Компилятор талап етеді", "Нысанды көшіру үшін"], "virtual болмаса, delete тек ~Base() шақырады: бұл UB және ресурс ағыны."],
    ["cpp", 6, "inherit", "Таза виртуал функция (virtual void f() = 0;) нені білдіреді?", ["Класс абстракт: f ұрпақта міндетті түрде жазылуы керек", "f ешқашан шақырылмайды", "f нөл қайтарады", "f static"], "Кемінде бір таза виртуал функциясы бар класстың нысанын жасауға болмайды."],
    ["cpp", 6, "inherit", "Object slicing дегеніміз не?", ["Туынды нысанды база типті мәнге көшіргенде туындыға тән бөлік жоғалады", "Массивті бөлу", "Жолды кесу", "Нысанды жою"], "Base b = derived; - b тек Base бөлігін алады, виртуал шақыру да Base нұсқасына барады."],
    ["cpp", 6, "mem", "Стек пен үйіндінің (heap) айырмасы қандай?", ["Стекте жергілікті айнымалылар автоматты басқарылады, үйіндіде жад new/delete арқылы қолмен", "Үйінді жылдамырақ", "Стек шексіз", "Айырмасы жоқ"], "Стектегі айнымалылар блоктан шыққанда жойылады; үйіндідегі жад delete-ке дейін тұрады."],
    ["java", 1, "types", "Java-да int[] a = new int[5]; кейін a[2] мәні қандай?", ["0", "Анықталмаған", "null", "Компиляция қатесі"], "Java массив элементтерін әдепкі мәнмен толтырады: сандар 0, boolean false, нысандар null."],
    ["java", 1, "types", "Java-да int x = 3.7; жолы не тудырады?", ["Компиляция қатесі", "x = 3", "x = 4", "x = 3.7"], "double-дан int-ке жасырын түрлендіру жоқ (дәлдік жоғалады): (int) жазу керек."],
    ["java", 2, "ops", "Java-да boolean b = 5 > 3 && 2 > 4; мәні қандай?", ["false", "true", "Компиляция қатесі", "1"], "true && false = false."],
    ["java", 3, "str", "Java-да s.length() пен arr.length айырмасы неде?", ["Жолда әдіс (жақшамен), массивте өріс (жақшасыз)", "Айырмасы жоқ", "Екеуі де әдіс", "Екеуі де өріс"], "String.length() - әдіс, массивтің length - өріс."],
    ["java", 4, "ptr", "Java-да нысан әдіске қалай беріледі?", ["Сілтеменің мәні (көшірмесі) беріледі", "Нысанның толық көшірмесі", "C++-тағы сілтеме сияқты", "Көрсеткішпен"], "Әдіс нысанның өрістерін өзгерте алады, бірақ сыртқы айнымалыны басқа нысанға бұра алмайды."],
    ["java", 5, "jstr", "Java-да екі жолдың мазмұнын қалай салыстыру керек?", ["s1.equals(s2)", "s1 == s2", "s1 = s2", "s1.compare(s2) == true"], "== адрестерді салыстырады."],
    ["java", 5, "jstr", "String-ті цикл ішінде көп рет жалғау үшін қай класс тиімді?", ["StringBuilder", "String", "Character", "Object"], "String өзгермейді: әр + жаңа нысан жасайды. StringBuilder бір буферді өзгертеді."],
    ["java", 5, "stat", "static әдіс ішінен this-ті қолдануға бола ма?", ["Жоқ, static әдіс нысанға тиесілі емес", "Иә", "Тек конструкторда", "Тек final класта"], "static контекстте ағымдағы нысан жоқ."],
    ["java", 5, "oop", "Java-да деструктордың орнына жадты кім босатады?", ["Қоқыс жинағыш (garbage collector)", "Бағдарламашы delete арқылы", "Компилятор", "Ешкім"], "Сілтемесі қалмаған нысандарды JVM автоматты жинайды."],
    ["java", 5, "exc", "Checked және unchecked ерекшеліктердің айырмасы қандай?", ["Checked ерекшелікті ұстау не throws деп жариялау міндетті (компилятор тексереді)", "Unchecked ерекшеліктерді ұстауға болмайды", "Checked тек RuntimeException", "Айырмасы жоқ"], "RuntimeException мен Error ұрпақтары - unchecked; қалған Exception-дар - checked."],
    ["java", 5, "exc", "finally блогы қашан орындалады?", ["Әрқашан: ерекшелік болса да, return болса да", "Тек ерекшелік болғанда", "Тек ерекшелік болмағанда", "Тек catch болмаса"], "Тек System.exit не JVM-нің құлауы оны тоқтатады."],
    ["java", 6, "inherit", "Java-да бір класс неше класстан тікелей мұра ала алады?", ["Біреуінен (extends), бірақ бірнеше интерфейсті іске асыра алады", "Шексіз", "Екеуінен", "Ешқайсысынан"], "Класстардың көптік мұрагерлігі жоқ, интерфейстер - бар."],
    ["java", 6, "inherit", "Интерфейс пен абстракт класстың бір айырмасы қандай?", ["Абстракт класта күй (өрістер) мен конструктор бола алады, интерфейсте - жоқ", "Интерфейстің нысанын жасауға болады", "Абстракт класс бірнеше класстан мұра алады", "Интерфейсте әдіс болмайды"], "Интерфейсте тек тұрақтылар (public static final) және әдістер болады."],
    ["java", 6, "inherit", "Конструктор ішіндегі super(...) қай жерде тұруы керек?", ["Бірінші жолда", "Соңғы жолда", "Кез келген жерде", "Тек static блокта"], "База бөлігі туындыдан бұрын құрылуы керек."],
    ["java", 6, "inherit", "final класс туралы қайсысы дұрыс?", ["Одан мұра алуға болмайды", "Оның нысанын жасауға болмайды", "Оның өрістері өзгермейді", "Оның әдістері static"], "Мысалы String - final класс."],
    ["java", 6, "jstr", "HashMap<String, Integer> ішінде get() орташа қанша уақыт алады?", ["O(1)", "O(n)", "O(log n)", "O(n log n)"], "Хэш-кесте: орташа тұрақты уақыт (TreeMap - O(log n))."],
  ];
  T({ id: "x-theory", kind: "theory", level: 1, skills: ["types"], title: "Теория сұрақтары",
    bank: TH,
    gen: (r, lang) => {
      const pool = TH.filter((q) => q[0] === "both" || q[0] === lang);
      const q = pool[r.int(0, pool.length - 1)];
      const options = r.shuffle(q[4]);
      return { kind: "theory", prompt: q[3], code: "", options, answer: options.indexOf(q[4][0]), level: q[1], skills: [q[2]], explain: `<p>${q[5]}</p>`, hints: ["Анықтаманы есіңе түсір.", "Қате нұсқаларды бір-бірлеп алып таста.", "Кішкене мысал ойлап, тексеріп көр.", "Дұрыс жауап мен түсіндірмені аш."], traceable: false, bankIndex: TH.indexOf(q) };
    } });
  XLG.THEORY = TH;
  XLG.CE = CE; XLG.UBT = UBT;
})(typeof window !== "undefined" ? window : globalThis);
