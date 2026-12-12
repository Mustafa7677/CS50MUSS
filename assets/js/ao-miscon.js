/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
   AO17 Misconception Engine - жиі кездесетін қате түсініктерді тану (ережеге негізделген, AI емес).
   Оқушы қате жауап бергенде:
     1) жауаптың белгілі қате түсінікке сәйкес келетінін тексереді (мысалы, 1/2 + 1/3 = 2/5 - «алым+алым, бөлім+бөлім»);
     2) себебін қысқа түсіндіреді;
     3) осы қатені растайтын шағын сұрақ қояды;
     4) қайталауға қай сабақ керегін көрсетеді және расталған қатені «Қателер дәптеріне» жазады (ao-tutor.js).
   Математика: математика курсының есептері (math-course.js) - есеп мәтінін (LaTeX) талдап, қате ережені қолданып көреді
   де, оқушының жауабымен салыстырады. Есепті дұрыс оқығанымызға көз жеткізу үшін алдымен есеп мәтінінің мәні дұрыс
   жауаппен сәйкес келуі тексеріледі, сәйкес келмесе ешқандай диагноз берілмейді.
   Код: Exam Lab, Build a Bank, Python автотексерушісі - қате хабары мен күтілген/алынған шығыс бойынша.
   Node-та да жүктеледі (tests/academy/miscon.test.js): module.exports. */
(function (root) {
  "use strict";
  var HAS_DOM = typeof document !== "undefined" && typeof window !== "undefined";

  // ================================================================ Каталог
  // check: { q, code?, o: [...], a: дұрыс нұсқа, mis: қате түсінікке сәйкес нұсқа }
  // lesson: { t, h } - h сайт түбірінен; код үшін тіл бойынша { python, cpp, java, c }
  var CATALOG = {
    "frac-add-across": {
      area: "math", title: "Бөлшектерді «алым + алым, бөлім + бөлім» деп қосу",
      why: "Бөлшектерді қосқанда алымдарды бөлек, бөлімдерді бөлек қостыңыз. Бірақ бөлім бүтінді неше бөлікке бөлгенімізді көрсетеді, оны қоспаймыз. Алдымен ортақ бөлімге келтіріп, тек алымдарды қосамыз: 1/2 + 1/3 = 3/6 + 2/6 = 5/6.",
      check: { q: "1/2 + 1/2 неге тең?", o: ["2/4", "1", "1/4"], a: 1, mis: 0 },
      lesson: { t: "Жай бөлшектер: жиі қателер", h: "math/lectures/week-158.html#mistakes" }
    },
    "frac-no-scale": {
      area: "math", title: "Ортақ бөлім табылды, бірақ алымдар көбейтілмеді",
      why: "Ортақ бөлімді таптыңыз, бірақ алымдарды өзгертпей қалдырдыңыз. Бөлімді неше есе үлкейтсек, алымды да сонша есе үлкейтеміз: 1/2 = 3/6, 1/3 = 2/6, сондықтан 1/2 + 1/3 = 5/6.",
      check: { q: "1/3 бөлшегін бөлімі 6 болатындай жазыңыз.", o: ["1/6", "2/6", "3/6"], a: 1, mis: 0 },
      lesson: { t: "Жай бөлшектер: жиі қателер", h: "math/lectures/week-158.html#mistakes" }
    },
    "frac-div": {
      area: "math", title: "Бөлшекке бөлуде кері бөлшекті шатастыру",
      why: "Бөлшекке бөлу дегеніміз - екінші бөлшекті төңкеріп, көбейту: a/b : c/d = a/b · d/c. Бірінші бөлшекті төңкеруге де, ештеңені төңкермей тура көбейтуге де болмайды.",
      check: { q: "2 : 1/4 неге тең? (2-де неше ширек бар?)", o: ["1/2", "8", "2/4"], a: 1, mis: 0 },
      lesson: { t: "Жай бөлшектер: жиі қателер", h: "math/lectures/week-158.html#mistakes" }
    },
    "frac-whole-mul": {
      area: "math", title: "Бүтін санды алымға да, бөлімге де көбейту",
      why: "Бөлшекті бүтін санға көбейткенде тек алым көбейеді: 3 · 2/5 = 6/5. Алым мен бөлімді бірдей санға көбейтсеңіз, бөлшектің мәні өзгермейді, яғни ешқандай көбейту болмай қалады.",
      check: { q: "3 · 2/5 неге тең?", o: ["6/15", "6/5", "5/5"], a: 1, mis: 0 },
      lesson: { t: "Жай бөлшектер: жиі қателер", h: "math/lectures/week-158.html#mistakes" }
    },
    "mixed-number": {
      area: "math", title: "Аралас санды бұрыс бөлшекке қате айналдыру",
      why: "Аралас сан - бүтін бөлік пен бөлшектің қосындысы: 2 3/4 = 2 + 3/4 = 8/4 + 3/4 = 11/4. Бүтін бөлікті бөлімге көбейтіп, алымды қосамыз: (2·4 + 3)/4.",
      check: { q: "3 1/2 санын бұрыс бөлшек түрінде жазыңыз.", o: ["7/2", "5/2", "4/2"], a: 0, mis: 1 },
      lesson: { t: "Жай бөлшектер: жиі қателер", h: "math/lectures/week-158.html#mistakes" }
    },
    "sqrt-abs": {
      area: "math", title: "√(a²) = a деп есептеу",
      why: "Арифметикалық түбір ешқашан теріс болмайды, сондықтан √(a²) = |a|. Егер a теріс болса, √(a²) = −a. Мысалы, √((−3)²) = √9 = 3, ал −3 емес.",
      check: { q: "√((−4)²) неге тең?", o: ["−4", "4", "16"], a: 1, mis: 0 },
      lesson: { t: "Дәреже және түбір", h: "math/lectures/week-161.html#theory" }
    },
    "sqrt-sum": {
      area: "math", title: "Қосындының түбірін әр қосылғыштан бөлек алу",
      why: "Түбір қосындыға бөлінбейді: √(a + b) ≠ √a + √b. Алдымен түбір астындағы қосындыны есептеңіз: √(9 + 16) = √25 = 5, ал 3 + 4 = 7 емес.",
      check: { q: "√(36 + 64) неге тең?", o: ["14", "10", "100"], a: 1, mis: 0 },
      lesson: { t: "Дәреже және түбір: жиі қателер", h: "math/lectures/week-161.html#mistakes" }
    },
    "square-of-sum": {
      area: "math", title: "(a + b)² = a² + b² деп ашу",
      why: "Қосындының квадратында ортаңғы мүше 2ab жоғалмайды: (a + b)² = a² + 2ab + b², (a − b)² = a² − 2ab + b². Тексеріп көріңіз: a = 3, b = 1 болса, (3 + 1)² = 16, ал 9 + 1 = 10.",
      check: { q: "(x + 1)² неге тең?", o: ["x² + 1", "x² + 2x + 1", "x² + x + 1"], a: 1, mis: 0 },
      lesson: { t: "Алгебралық өрнектер: жиі қателер", h: "math/lectures/week-1.html#mistakes" }
    },
    "neg-power": {
      area: "math", title: "−3² мен (−3)²-ты шатастыру",
      why: "Дәреже минустан бұрын орындалады: −3² = −(3²) = −9. Ал (−3)² = (−3)·(−3) = 9. Минус дәрежеге тек жақшаның ішінде тұрса ғана кіреді.",
      check: { q: "−2² неге тең?", o: ["4", "−4"], a: 1, mis: 0 },
      lesson: { t: "Теріс сандар: жиі қателер", h: "math/lectures/week-160.html#mistakes" }
    },
    "pow-mul": {
      area: "math", title: "Дәрежені көбейту деп есептеу",
      why: "aⁿ дегеніміз - a санын n рет өзіне көбейту, a · n емес: 2³ = 2·2·2 = 8, ал 6 емес.",
      check: { q: "5² неге тең?", o: ["10", "25", "7"], a: 1, mis: 0 },
      lesson: { t: "Дәреже және түбір: жиі қателер", h: "math/lectures/week-161.html#mistakes" }
    },
    "pow-prod": {
      area: "math", title: "Дәрежелерді көбейткенде көрсеткіштерді көбейту",
      why: "Негіздері бірдей дәрежелерді көбейткенде көрсеткіштер қосылады: aᵐ · aⁿ = aᵐ⁺ⁿ. Мысалы, 2³ · 2⁴ = 2⁷, ал 2¹² емес. Көрсеткіштер тек (aᵐ)ⁿ = aᵐⁿ жағдайында көбейеді.",
      check: { q: "2² · 2³ неге тең?", o: ["2⁵ = 32", "2⁶ = 64"], a: 0, mis: 1 },
      lesson: { t: "Дәреже және түбір: жиі қателер", h: "math/lectures/week-161.html#mistakes" }
    },
    "zero-pow": {
      area: "math", title: "a⁰ = 0 деп есептеу",
      why: "Нөлден өзге кез келген санның нөлінші дәрежесі 1-ге тең: a⁰ = 1. Себебі aⁿ : aⁿ = aⁿ⁻ⁿ = a⁰, ал нөл емес сан өзіне бөлінсе, 1 шығады.",
      check: { q: "7⁰ неге тең?", o: ["0", "1", "7"], a: 1, mis: 0 },
      lesson: { t: "Дәреже және түбір: жиі қателер", h: "math/lectures/week-161.html#mistakes" }
    },
    "minus-minus": {
      area: "math", title: "Теріс санды азайтқанда (не қосқанда) таңбаны жоғалту",
      why: "Теріс санды азайту - оған қарама-қарсы санды қосумен бірдей: a − (−b) = a + b. Ал теріс санды қосу - азайту: a + (−b) = a − b. Мысалы, 5 − (−2) = 5 + 2 = 7.",
      check: { q: "−3 − (−5) неге тең?", o: ["−8", "2", "−2"], a: 1, mis: 0 },
      lesson: { t: "Теріс сандар: жиі қателер", h: "math/lectures/week-160.html#mistakes" }
    },
    "order-ops": {
      area: "math", title: "Амалдар ретін сақтамау",
      why: "Жақша болмаса, алдымен көбейту мен бөлу, содан кейін ғана қосу мен азайту орындалады. Солдан оңға қарай қатарынан есептеуге болмайды: 2 + 3·4 = 2 + 12 = 14, ал 20 емес.",
      check: { q: "10 − 6 : 2 неге тең?", o: ["2", "7", "8"], a: 1, mis: 0 },
      lesson: { t: "Амалдар реті: жиі қателер", h: "math/lectures/week-160.html#mistakes" }
    },
    "sign-lost": {
      area: "math", title: "Таңбаны шатастыру",
      why: "Жауабыңыздың шамасы дұрыс, бірақ таңбасы қарама-қарсы. Теріс сандармен амалдардың таңба ережесін тексеріңіз: (−)·(−) = (+), (−)·(+) = (−), ал теріс санды азайту оны қосумен бірдей.",
      check: { q: "(−3)·(−4) неге тең?", o: ["−12", "12", "−7"], a: 1, mis: 0 },
      lesson: { t: "Теріс сандар: жиі қателер", h: "math/lectures/week-160.html#mistakes" }
    },

    "code-infinite-loop": {
      area: "code", title: "Шексіз цикл: тоқтау шарты ешқашан орындалмайды",
      why: "Бағдарлама уақыт не қадам шегіне жетті. Көбіне циклдің шарты ешқашан жалған болмайды: айнымалы өзгермейді, қате бағытта өзгереді не тоқтайтын мәнді аттап өтеді. Шартқа әсер ететін айнымалыны әр айналымда тексеріңіз; != орнына < не > жазу қауіпсізірек. Егер цикл тоқтайтын болса, алгоритм тым баяу шығар: кірістірілген циклдерді азайтуға бола ма, қараңыз.",
      check: {
        q: "Бұл цикл тоқтай ма?",
        code: { python: "n = 5\nwhile n != 0:\n    n -= 2", cpp: "int n = 5;\nwhile (n != 0) n -= 2;", java: "int n = 5;\nwhile (n != 0) n -= 2;", c: "int n = 5;\nwhile (n != 0) n -= 2;" },
        o: ["Иә, n нөлге жеткенде тоқтайды", "Жоқ: n = 5, 3, 1, −1, ... нөлді аттап өтеді"], a: 1, mis: 0
      },
      lesson: {
        python: { t: "Python: while циклі", h: "python/lectures/week-2.html#while" },
        cpp: { t: "C++: while циклі", h: "cpp/lectures/week-1.html#while" },
        java: { t: "Java: while циклі", h: "java/lectures/week-1.html#while" },
        c: { t: "C: мәңгілік цикл", h: "lectures/week-1.html#forever" }
      }
    },
    "code-index-bounds": {
      area: "code", title: "Массивтің (тізімнің) шегінен шығу",
      why: "Индекс 0-ден басталады, сондықтан n элементтің соңғы индексі n − 1. Циклде i <= n емес, i < n жазылады; a[n] деген элемент жоқ. Бос массивтің бірінші элементі де жоқ екенін ұмытпаңыз.",
      check: { q: "[10, 20, 30] массивінің соңғы элементінің индексі қандай?", o: ["3", "2"], a: 1, mis: 0 },
      lesson: {
        python: { t: "Python: тізімдер", h: "python/lectures/week-2.html#lists" },
        cpp: { t: "C++: [] және at(), шекараны тексеру", h: "cpp/lectures/week-2.html#at" },
        java: { t: "Java: массив шегінен шығу", h: "java/lectures/week-2.html#oob" },
        c: { t: "C: массивтер", h: "lectures/week-2.html#arrays" }
      }
    },
    "code-recursion-base": {
      area: "code", title: "Рекурсияда базалық жағдай жоқ не оған жетпейді",
      why: "Функция өзін-өзі тоқтаусыз шақырып, стек толып кетті. Әр рекурсивті функцияда тоқтайтын базалық жағдай болуы керек, ал әр шақыру соған жақындауы тиіс (мысалы, n − 1 арқылы n <= 1-ге қарай).",
      check: {
        q: "Бұл функцияға не жетпейді?",
        code: { python: "def f(n):\n    return n * f(n - 1)", cpp: "int f(int n) {\n    return n * f(n - 1);\n}", java: "static int f(int n) {\n    return n * f(n - 1);\n}", c: "int f(int n)\n{\n    return n * f(n - 1);\n}" },
        o: ["Базалық жағдай: n <= 1 болса, 1 қайтару", "Ештеңе жетпейді, бәрі дұрыс"], a: 0, mis: 1
      },
      lesson: {
        python: { t: "Рекурсия", h: "lectures/week-3.html#recursion" },
        cpp: { t: "C++: базалық жағдай ұмытылса", h: "cpp/lectures/week-1.html#stack-overflow" },
        java: { t: "Java: рекурсия", h: "java/lectures/week-1.html#recursion" },
        c: { t: "Рекурсия", h: "lectures/week-3.html#recursion" }
      }
    },
    "code-int-division": {
      area: "code", title: "Бүтін бөлу бөлшек бөлікті тастайды",
      why: "Екі бүтін санды бөлгенде нәтиже де бүтін болады, бөлшек бөлік жай тасталады: 7 / 2 = 3. Бөлшек нәтиже керек болса, бір санды нақты санға айналдырыңыз: 7.0 / 2 не (double) a / b.",
      whyLang: { python: "Python-да // бөлшек бөлікті тастайды: 7 // 2 = 3. Бөлшек нәтиже керек болса, / қолданыңыз: 7 / 2 = 3.5." },
      check: {
        q: "Не шығады?",
        code: { python: "print(7 // 2)", cpp: "int a = 7, b = 2;\ncout << a / b;", java: "int a = 7, b = 2;\nSystem.out.println(a / b);", c: "int a = 7, b = 2;\nprintf(\"%i\\n\", a / b);" },
        o: ["3.5", "3"], a: 1, mis: 0
      },
      lesson: {
        python: { t: "Python: бүтін сандар", h: "python/lectures/week-0.html#int" },
        cpp: { t: "C++: бүтін бөлу", h: "cpp/lectures/week-0.html#intdiv" },
        java: { t: "Java: операторлар", h: "java/lectures/week-0.html#operators" },
        c: { t: "C: бөлу және кесу", h: "lectures/week-1.html#truncation" }
      }
    },
    "code-float-division": {
      area: "code", title: "Python-да / әрқашан float береді",
      why: "Python-да / бөлуі әрқашан float береді: 6 / 2 = 3.0. Бүтін жауап керек болса, // не int(...) қолданыңыз.",
      check: { q: "Не шығады?", code: { python: "print(6 / 2)" }, o: ["3", "3.0"], a: 1, mis: 0 },
      lesson: { python: { t: "Python: float негіздері", h: "python/lectures/week-0.html#float" } }
    },
    "code-off-by-one": {
      area: "code", title: "Бір қадамға қателесу (off-by-one)",
      why: "Жауабыңыз күтілгеннен бір санға не бір жолға ғана өзгеше. Көбіне циклдің шекарасы: < мен <= шатасады не range(1, n) соңғы n-ді қамтымайды. Циклдің бірінші және соңғы айналымын қолмен тексеріңіз.",
      check: {
        q: "Неше сан шығады?",
        code: { python: "for i in range(1, 5):\n    print(i)", cpp: "for (int i = 1; i < 5; i++)\n    cout << i << \"\\n\";", java: "for (int i = 1; i < 5; i++)\n    System.out.println(i);", c: "for (int i = 1; i < 5; i++)\n    printf(\"%i\\n\", i);" },
        o: ["5", "4"], a: 1, mis: 0
      },
      lesson: {
        python: { t: "Python: range функциясы", h: "python/lectures/week-2.html#range" },
        cpp: { t: "C++: шекарадағы қате, < және <=", h: "cpp/lectures/week-1.html#off-by-one" },
        java: { t: "Java: for циклі", h: "java/lectures/week-1.html#for" },
        c: { t: "C: массив және цикл", h: "lectures/week-2.html#arrays-loop" }
      }
    },
    "code-zero-div": {
      area: "code", title: "Нөлге бөлу",
      why: "Бөлгіш нөлге тең болып қалды. Бөлер алдында тексеріңіз: мысалы, бос тізімнің орташасын есептемес бұрын элементтер саны 0 емес екеніне көз жеткізіңіз.",
      check: {
        q: "Не болады?",
        code: { python: "nums = []\nprint(sum(nums) / len(nums))", cpp: "int n = 0;\ncout << 10 / n;", java: "int n = 0;\nSystem.out.println(10 / n);", c: "int n = 0;\nprintf(\"%i\\n\", 10 / n);" },
        o: ["0 шығады", "Бағдарлама қатемен тоқтайды"], a: 1, mis: 0
      },
      lesson: {
        python: { t: "Python: орындалу кезіндегі қателер", h: "python/lectures/week-3.html#runtime-errors" },
        cpp: { t: "C++: орындалу қатесі", h: "cpp/lectures/week-0.html#runtime-errors" },
        java: { t: "Java: орындалу кезіндегі қателер", h: "java/lectures/week-0.html#runtime-errors" },
        c: { t: "C: жөндеу (debugging)", h: "lectures/week-2.html#debugging" }
      }
    }
  };

  // ================================================================ LaTeX -> есептеуге болатын өрнек
  function norm(t) {
    var s = String(t == null ? "" : t)
      .replace(/\$/g, "")
      .replace(/\\left|\\right/g, "")
      .replace(/\\[dt]frac/g, "\\frac")
      .replace(/\\cdot|\\times/g, "*")
      .replace(/\\div/g, ":")
      .replace(/\{,\}/g, ".")
      .replace(/[−–]/g, "-")
      .replace(/·/g, "*")
      .replace(/\\[,;!]|\\quad|~/g, "")
      .replace(/\s+/g, "");
    // \frac12 -> \frac{1}{2}, \sqrt9 -> \sqrt{9}, x^2 -> x^{2}
    s = s.replace(/\\frac(\d)(\d)/g, "\\frac{$1}{$2}")
      .replace(/\\frac(\d)\{/g, "\\frac{$1}{")
      .replace(/\\frac\{([^{}]*)\}(\d)/g, "\\frac{$1}{$2}")
      .replace(/\\sqrt(\d)/g, "\\sqrt{$1}")
      .replace(/\^([0-9a-z])/g, "^{$1}");
    return s;
  }
  // {...} не бір таңба
  function arg(s, i) {
    if (s[i] === "{") {
      var d = 0;
      for (var j = i; j < s.length; j++) {
        if (s[j] === "{") d++;
        else if (s[j] === "}" && --d === 0) return { t: s.slice(i + 1, j), end: j + 1 };
      }
      return null;
    }
    if (i < s.length && /[0-9a-z]/i.test(s[i])) return { t: s[i], end: i + 1 };
    return null;
  }
  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  var simple = function (x) { return /^-?[0-9a-z.]+$/i.test(x); };
  /* pretty = false: math-course.js қозғалтқышына арналған өрнек; true: оқушыға көрсетілетін мәтін. Түсінбесек - null. */
  function toExpr(s, pretty) {
    var out = "", i = 0, a, b, A, B, m;
    while (i < s.length) {
      var c = s[i];
      if (s.indexOf("\\frac", i) === i) {
        a = arg(s, i + 5); if (!a) return null;
        b = arg(s, a.end); if (!b) return null;
        A = toExpr(a.t, pretty); B = toExpr(b.t, pretty);
        if (A == null || B == null) return null;
        var fr = pretty ? (simple(A) ? A : "(" + A + ")") + "/" + (simple(B) ? B : "(" + B + ")") : "((" + A + ")/(" + B + "))";
        // аралас сан: 2\frac34 = 2 + 3/4 (алым мен бөлім бүтін сан болғанда ғана)
        m = /(^|[+\-*/(−·:])(\d+)$/.exec(out);
        if (m && /^\d+$/.test(a.t) && /^\d+$/.test(b.t)) {
          out = out.slice(0, out.length - m[2].length) + (pretty ? m[2] + " " + fr : "(" + m[2] + "+" + fr + ")");
        } else out += fr;
        i = b.end; continue;
      }
      if (s.indexOf("\\sqrt", i) === i) {
        if (s[i + 5] === "[") return null;
        a = arg(s, i + 5); if (!a) return null;
        A = toExpr(a.t, pretty); if (A == null) return null;
        out += pretty ? "√" + (simple(A) && A[0] !== "-" ? A : "(" + A + ")") : "sqrt(" + A + ")";
        i = a.end; continue;
      }
      if (s.indexOf("\\pi", i) === i) { out += pretty ? "π" : "pi"; i += 3; continue; }
      if (c === "\\") return null;
      if (c === "^") {
        a = arg(s, i + 1); if (!a) return null;
        if (pretty && /^\d+$/.test(a.t)) out += a.t.split("").map(function (d) { return SUP[d]; }).join("");
        else { A = toExpr(a.t, pretty); if (A == null) return null; out += "^(" + A + ")"; }
        i = a.end; continue;
      }
      if (c === "{") { a = arg(s, i); if (!a) return null; A = toExpr(a.t, pretty); if (A == null) return null; out += "(" + A + ")"; i = a.end; continue; }
      if (c === ":") { out += pretty ? " : " : "/"; i++; continue; }
      if (pretty && c === "*") { out += "·"; i++; continue; }
      if (pretty && c === "-") { out += "−"; i++; continue; }
      if (/[0-9a-z.+\-*/()|]/i.test(c)) { out += c; i++; continue; }
      return null;
    }
    return out;
  }
  function pretty(latex) {
    var p = toExpr(latex, true);
    if (p == null) return String(latex);
    // сыртқы артық жақша: (−4) -> −4
    if (p[0] === "(" && p[p.length - 1] === ")") {
      var d = 0, whole = true;
      for (var i = 0; i < p.length; i++) { if (p[i] === "(") d++; else if (p[i] === ")" && --d === 0 && i < p.length - 1) { whole = false; break; } }
      if (whole) p = p.slice(1, -1);
    }
    // екі орынды + − = айналасына бос орын (унарлы минусқа емес)
    return p.replace(/([0-9a-zπ)|⁰¹²³⁴⁵⁶⁷⁸⁹])\s*([+−=])\s*/gi, "$1 $2 ");
  }

  // ================================================================ Қате ережелер (LaTeX-ті «қате» түрде қайта жазу)
  var FR = "\\\\frac\\{(\\d+)\\}\\{(\\d+)\\}";
  var GRP = "((?:[^{}()+\\-]|\\{[^{}]*\\})+)"; // жақшасыз, +/− жоқ бөлік
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  var fr = function (n, d) { return "\\frac{" + n + "}{" + d + "}"; };
  var wrap = function (x) { return /^(\d+|[a-z])$/.test(x) ? x : "(" + x + ")"; };
  var RULES = [
    { id: "frac-add-across", re: new RegExp(FR + "([+-])" + FR, "g"),
      reps: [function (m, a, b, op, c, d) { return fr(a + op + c, b + op + d); }] },
    { id: "frac-no-scale", re: new RegExp(FR + "([+-])" + FR, "g"),
      reps: [
        function (m, a, b, op, c, d) { return b === d ? m : fr(a + op + c, String(lcm(+b, +d))); },
        function (m, a, b, op, c, d) { return b === d ? m : fr(a + op + c, b + "*" + d); }
      ] },
    { id: "frac-div", re: new RegExp(FR + "[:/]" + FR, "g"),
      reps: [
        function (m, a, b, c, d) { return fr(a + "*" + c, b + "*" + d); },
        function (m, a, b, c, d) { return fr(b, a) + "*" + fr(c, d); }
      ] },
    { id: "frac-div", re: new RegExp("(^|[^\\d}.])(\\d+)[:/]" + FR, "g"),
      reps: [function (m, p, n, c, d) { return p + n + "*" + fr(c, d); }] },
    { id: "frac-div", re: new RegExp(FR + "[:/](\\d+)(?![\\d.])", "g"),
      reps: [function (m, a, b, n) { return fr(a, b) + "*" + n; }] },
    { id: "frac-whole-mul", re: new RegExp("(^|[^\\d}.])(\\d+)\\*" + FR, "g"),
      reps: [function (m, p, n, a, b) { return p + fr(n + "*" + a, n + "*" + b); }] },
    { id: "frac-whole-mul", re: new RegExp(FR + "\\*(\\d+)(?![\\d.])", "g"),
      reps: [function (m, a, b, n) { return fr(a + "*" + n, b + "*" + n); }] },
    { id: "mixed-number", re: new RegExp("(^|[^\\d}.*/:])(\\d+)" + FR, "g"),
      reps: [
        function (m, p, w, a, b) { return p + fr(w + "*" + a + "+" + b, b); },
        function (m, p, w, a, b) { return p + fr(w + "+" + a, b); },
        function (m, p, w, a, b) { return p + fr(w + "*" + a, b); }
      ] },
    { id: "sqrt-abs", re: /\\sqrt\{\(([^{}()]+)\)\^\{2\}\}/g, reps: [function (m, x) { return wrap(x); }] },
    { id: "sqrt-abs", re: /\\sqrt\{([a-z])\^\{2\}\}/g, reps: [function (m, x) { return x; }] },
    { id: "sqrt-sum", re: new RegExp("\\\\sqrt\\{" + GRP + "([+-])" + GRP + "\\}", "g"),
      reps: [function (m, A, op, B) { return "\\sqrt{" + A + "}" + op + "\\sqrt{" + B + "}"; }] },
    { id: "square-of-sum", re: new RegExp("\\(" + GRP + "([+-])" + GRP + "\\)\\^\\{2\\}", "g"),
      reps: [
        function (m, A, op, B) { return wrap(A) + "^{2}+" + wrap(B) + "^{2}"; },
        function (m, A, op, B) { return wrap(A) + "^{2}-" + wrap(B) + "^{2}"; }
      ] },
    { id: "neg-power", re: /(^|[(+\-*/:=])-(\d+)\^\{(\d+)\}/g, reps: [function (m, p, k, n) { return p + "(-" + k + ")^{" + n + "}"; }] },
    { id: "neg-power", re: /\(-(\d+)\)\^\{(\d+)\}/g, reps: [function (m, k, n) { return "(-" + k + "^{" + n + "})"; }] },
    { id: "pow-prod", re: /(\d+|[a-z])\^\{(\d+)\}\*\1\^\{(\d+)\}/g, reps: [function (m, b, p, q) { return b + "^{" + p + "*" + q + "}"; }] },
    { id: "zero-pow", re: /(\d+|[a-z])\^\{0\}/g, reps: [function () { return "(0)"; }] },
    { id: "pow-mul", re: /(^|[^\d.}^])(\d+)\^\{(\d+)\}/g, reps: [function (m, p, k, n) { return p + "(" + k + "*" + n + ")"; }] },
    { id: "minus-minus", re: /([-+])\(-(\d+(?:\.\d+)?)\)/g, reps: [function (m, op, n) { return op + "(" + n + ")"; }] }
  ];
  function variants(seg, rule) {
    var out = [];
    rule.reps.forEach(function (rep) {
      rule.re.lastIndex = 0;
      var c = seg.replace(rule.re, rep);
      if (c !== seg && out.indexOf(c) < 0) out.push(c);
    });
    return out;
  }
  // Амалдар ретін елемей, солдан оңға есептеу (тек жақшасыз сандық өрнек үшін)
  function leftToRight(e) {
    if (!/^-?\d+(\.\d+)?([+\-*/]\d+(\.\d+)?)+$/.test(e) || !/[+\-]/.test(e.slice(1)) || !/[*/]/.test(e)) return NaN;
    var t = e.match(/^-?\d+(\.\d+)?|[+\-*/]|\d+(\.\d+)?/g), v = +t[0];
    for (var i = 1; i + 1 < t.length; i += 2) {
      var x = +t[i + 1];
      v = t[i] === "+" ? v + x : t[i] === "-" ? v - x : t[i] === "*" ? v * x : v / x;
    }
    return v;
  }

  // ================================================================ Математикалық диагноз
  function close(a, b) { return typeof a === "number" && typeof b === "number" && isFinite(a) && isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)); }
  function numMode(M, scope) {
    return {
      num: true,
      val: function (latex) { var e = toExpr(latex); if (e == null) return null; try { var v = M.evalNumber(e, scope); return isFinite(v) ? v : null; } catch (x) { return null; } },
      same: close
    };
  }
  function symMode(M, vars, dom) {
    return {
      num: false,
      val: function (latex) { return toExpr(latex); },
      same: function (u, r) { if (u == null || r == null) return false; try { return M.equivalent(u, r, { vars: vars, dom: dom }); } catch (x) { return false; } }
    };
  }
  function mk(id, extra) { var e = CATALOG[id]; return e ? Object.assign({ id: id, entry: e, sure: true }, extra || {}) : null; }
  function core(segs, user, cor, mx) {
    for (var s = 0; s < segs.length; s++) {
      var seg = segs[s], sv = mx.val(seg);
      if (sv == null || !mx.same(sv, cor)) continue; // есеп мәтінін дұрыс оқымадық - диагноз жоқ
      for (var r = 0; r < RULES.length; r++) {
        var vs = variants(seg, RULES[r]);
        for (var k = 0; k < vs.length; k++) {
          var cv = mx.val(vs[k]);
          if (cv == null || mx.same(cv, cor)) continue;
          if (mx.same(user, cv)) return mk(RULES[r].id, { from: pretty(seg), to: pretty(vs[k]) });
        }
      }
      if (mx.num) {
        var lr = leftToRight(toExpr(seg) || "");
        if (isFinite(lr) && !close(lr, cor) && close(user, lr)) return mk("order-ops", { from: pretty(seg) });
      }
    }
    return null;
  }
  function segments(q) {
    var s = String(q || ""), segs = [], re = /\$([^$]+)\$/g, m;
    while ((m = re.exec(s))) segs.push(m[1]);
    if (!segs.length) segs.push(s);
    return segs.map(function (x) { return norm(x).replace(/=\??$/, ""); }).filter(Boolean);
  }
  function lettersOf(s) { var v = {}; (s.replace(/\\[a-z]+/g, "").match(/[a-z]/g) || []).forEach(function (c) { v[c] = 1; }); return Object.keys(v); }
  function userNum(M, v) { try { var x = M.evalNumber(String(v).replace(/(\d),(\d)/g, "$1.$2").replace(/[−–]/g, "-")); return isFinite(x) ? x : null; } catch (e) { return null; } }

  /* o: { M (math-course API), type: num|expr|tf|choice, q, user (енгізілген мәтін; tf: "1"/"0"; choice: нұсқа мәтіні),
         correct (num/expr: item.a; choice: дұрыс нұсқа мәтіні; tf: item.a), vars, dom, scope, mis: [{a, m}] } */
  function diagnoseMath(o) {
    var M = o.M || (HAS_DOM && window.CS50KZ_MATH);
    if (!M || !M.evalNumber) return null;
    try {
      var segs = segments(o.q), u, cor, i;
      // 1) есептің өзінде көрсетілген қате жауаптар
      if (Array.isArray(o.mis) && o.type === "num") {
        u = userNum(M, o.user);
        for (i = 0; i < o.mis.length; i++) {
          var mv = userNum(M, o.mis[i].a);
          if (u != null && close(u, mv) && CATALOG[o.mis[i].m]) return mk(o.mis[i].m);
        }
      }
      if (o.type === "num") {
        u = userNum(M, o.user);
        cor = typeof o.correct === "number" ? o.correct : userNum(M, o.correct);
        if (u == null || cor == null || close(u, cor)) return null;
        var d = core(segs, u, cor, numMode(M, o.scope));
        if (d) return d;
        // тек таңбасы қате (есепте минус бар болса)
        if (cor !== 0 && close(u, -cor) && /-/.test(segs.join(""))) return mk("sign-lost", { sure: false });
        return null;
      }
      if (o.type === "expr") {
        var vars = o.vars || ["x"];
        return core(segs, String(o.user || ""), String(o.correct), symMode(M, vars, o.dom));
      }
      if (o.type === "tf") {
        // «LHS = RHS» тұжырымы жалған, ал оқушы «ақиқат» деді: қай қате ереже LHS-ті RHS-ке айналдырады?
        if (o.user !== "1" || o.correct) return null;
        for (i = 0; i < segs.length; i++) {
          var parts = segs[i].split("=");
          if (parts.length !== 2 || !parts[0] || !parts[1]) continue;
          var L = parts[0], R = parts[1], vs = lettersOf(L + R);
          var mx = vs.length ? symMode(M, vs, o.dom) : numMode(M, o.scope);
          var lv = mx.val(L), rv = mx.val(R);
          if (lv == null || rv == null || mx.same(lv, rv)) continue;
          var t = core([L], rv, lv, mx) || core([R], lv, rv, mx);
          if (t) return t;
        }
        return null;
      }
      if (o.type === "choice") {
        var un = norm(o.user), cn = norm(o.correct), lv2 = lettersOf(un + cn);
        var mx2 = lv2.length ? symMode(M, lv2, o.dom) : numMode(M, o.scope);
        var uv = mx2.val(un), cv = mx2.val(cn);
        if (uv == null || cv == null || mx2.same(uv, cv)) return null;
        return core(segs, uv, cv, mx2);
      }
    } catch (e) { return null; }
    return null;
  }

  // ================================================================ Код бойынша диагноз
  var NUM = /^-?\d+(\.\d+)?$/;
  function langOf(l) { l = String(l || "").toLowerCase(); return l === "c++" ? "cpp" : l === "py" ? "python" : l; }
  /* o: { verdict: AC|WA|TLE|RE|..., msg: қате хабары, expected, got, lang: python|cpp|java|c } */
  function diagnoseCode(o) {
    var v = String(o.verdict || "").toUpperCase(), msg = String(o.msg || ""), lang = langOf(o.lang);
    var x = { lang: lang };
    if (/Стек толып|stack overflow|StackOverflowError|RecursionError|maximum recursion/i.test(msg)) return mk("code-recursion-base", x);
    if (/шекарасынан шығу|out_of_range|IndexOutOfBounds|IndexError|index out of range/i.test(msg)) return mk("code-index-bounds", x);
    if (/нөлге бөлу|ZeroDivisionError|division by zero|\/ by zero|ArithmeticException/i.test(msg)) return mk("code-zero-div", x);
    if (v === "TLE" || /шексіз цикл|Операция шегі|TimeoutError|тым ұзақ орындалды/i.test(msg)) return mk("code-infinite-loop", Object.assign({ sure: false }, x));
    if (v !== "WA" || o.expected == null || o.got == null) return null;
    var E = String(o.expected).trim().split(/\s+/), G = String(o.got).trim().split(/\s+/);
    if (E.length === G.length && E.join(" ") !== G.join(" ")) {
      var intDiv = false, fltDiv = false, other = false, byOne = false;
      for (var i = 0; i < E.length; i++) {
        var e = E[i], g = G[i];
        if (e === g) continue;
        if (NUM.test(e) && NUM.test(g)) {
          var ev = +e, gv = +g;
          if (lang === "python" && /^-?\d+$/.test(e) && /\./.test(g) && Math.floor(gv) === ev) { fltDiv = true; continue; }
          if (ev === gv) continue;
          if (!Number.isInteger(ev) && Number.isInteger(gv) && /^-?\d+$/.test(g) && (gv === Math.trunc(ev) || gv === Math.floor(ev))) { intDiv = true; continue; }
          if (Math.abs(ev - gv) === 1) { byOne = true; continue; }
        }
        other = true;
      }
      if (!other && intDiv && !fltDiv && !byOne) return mk("code-int-division", x);
      if (!other && fltDiv && !intDiv && !byOne) return mk("code-float-division", x);
      if (!other && byOne && !intDiv && !fltDiv) return mk("code-off-by-one", Object.assign({ sure: false }, x));
      return null;
    }
    // бір жол артық не кем, қалғаны бірдей
    var el = String(o.expected).trim().split("\n"), gl = String(o.got).trim().split("\n");
    if (Math.abs(el.length - gl.length) === 1) {
      var lo = el.length < gl.length ? el : gl, hi = el.length < gl.length ? gl : el;
      var same = function (a, b) { return a.trim() === b.trim(); };
      var pre = lo.every(function (l, k) { return same(l, hi[k]); }), suf = lo.every(function (l, k) { return same(l, hi[k + 1]); });
      if (pre || suf) return mk("code-off-by-one", Object.assign({ sure: false }, x));
    }
    return null;
  }

  // ================================================================ Карточка (браузер)
  var ROOT = "";
  if (HAS_DOM) {
    var me = document.currentScript || [].slice.call(document.scripts).filter(function (s) { return /\/assets\/js\/ao-miscon\.js/.test(s.src); })[0];
    if (me && me.src) ROOT = me.src.replace(/assets\/js\/ao-miscon\.js.*$/, "");
  }
  function lessonOf(entry, lang) {
    var L = entry.lesson || {};
    if (L.h) return L;
    return L[lang] || L.cpp || L.python || null;
  }
  function codeOf(entry, lang) { var c = entry.check && entry.check.code; if (!c) return ""; return typeof c === "string" ? c : c[lang] || c.cpp || c.python || ""; }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  var CSS = ".mc-card{margin:10px 0;padding:12px 14px;border:1px solid var(--border,#d0d7de);border-left:4px solid var(--warn,#bf8700);border-radius:10px;background:var(--surface,#fff);color:var(--text,#1f2328);font-weight:400;font-size:14.5px;line-height:1.5;text-align:left}" +
    ".mc-card p{margin:6px 0}.mc-h{font-weight:700}.mc-k{color:var(--muted,#59636e);font-size:13px;text-transform:uppercase;letter-spacing:.03em;margin:0}" +
    ".mc-detail{color:var(--muted,#59636e)}.mc-q{margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--surface-2,#f6f8fa)}" +
    ".mc-q pre{margin:6px 0;padding:8px;overflow-x:auto;border-radius:6px;background:var(--surface,#fff);border:1px solid var(--border,#d0d7de);font-size:13.5px}" +
    ".mc-opts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.mc-opts button{font:inherit;cursor:pointer;padding:5px 10px;border-radius:8px;border:1px solid var(--border,#d0d7de);background:var(--surface,#fff);color:var(--text,#1f2328)}" +
    ".mc-opts button:disabled{cursor:default;opacity:.85}.mc-opts button.ok{border-color:var(--ok,#1a7f37);color:var(--ok,#1a7f37);font-weight:700}.mc-opts button.bad{border-color:var(--bad,#cf222e);color:var(--bad,#cf222e)}" +
    ".mc-res{font-weight:600}.mc-res.ok{color:var(--ok,#1a7f37)}.mc-res.bad{color:var(--bad,#cf222e)}.mc-l a{color:var(--link,#0969da);font-weight:600}";
  function injectCSS() {
    if (document.getElementById("ao-miscon-css")) return;
    document.head.appendChild(el("style", { id: "ao-miscon-css", text: CSS }));
  }
  function loadTutor(cb) {
    if (window.AO17Tutor) return cb(window.AO17Tutor);
    if (!ROOT) return cb(null);
    var s = document.createElement("script");
    s.src = ROOT + "assets/js/ao-tutor.js";
    s.onload = function () { cb(window.AO17Tutor || null); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  /* Карточканы anchor-дан кейін (opts.append болса - ішіне) қояды. opts: { item, lang, onNote } */
  function mount(anchor, diag, opts) {
    if (!HAS_DOM || !anchor || !diag || !diag.entry) return null;
    opts = opts || {};
    clear(anchor);
    injectCSS();
    var e = diag.entry, lang = langOf(diag.lang || opts.lang), ls = lessonOf(e, lang), ck = e.check;
    var url = ls ? ROOT + ls.h : "";
    var res = el("p", { class: "mc-res", "aria-live": "polite" });
    var code = codeOf(e, lang);
    var buttons = ck.o.map(function (t, k) {
      var b = el("button", { type: "button", text: t });
      b.addEventListener("click", function () {
        buttons.forEach(function (x, j) { x.disabled = true; if (j === ck.a) x.classList.add("ok"); else if (j === k) x.classList.add("bad"); });
        if (k === ck.a) {
          res.className = "mc-res ok";
          res.textContent = "Дұрыс. Ереже түсінікті сияқты, ендеше бұл жолы кездейсоқ қателескен шығарсыз. Жауабыңызды қайта тексеріп көріңіз.";
          return;
        }
        res.className = "mc-res bad";
        res.textContent = (k === ck.mis ? "Иә, дәл осы қате түсінік. " : "Қате. ") + "Дұрыс жауабы: " + ck.o[ck.a] + ". Ережені сабақтан қайталап алыңыз.";
        loadTutor(function (T) {
          if (!T || !T.note) return;
          var saved = T.note("miscon." + diag.id, { item: String(opts.item || "").slice(0, 120), error: diag.id, note: e.why, title: e.title, url: url });
          if (saved) res.textContent += " Бұл қате «Қателер дәптеріне» жазылды.";
          if (opts.onNote) opts.onNote(saved);
        });
      });
      return b;
    });
    var card = el("div", { class: "mc-card", role: "region", "aria-label": "Қатенің ықтимал себебі", "data-miscon": diag.id }, [
      el("p", { class: "mc-k", text: diag.sure === false ? "Мүмкін себебі" : "Қатенің ықтимал себебі" }),
      el("p", { class: "mc-h", text: e.title }),
      el("p", { class: "mc-why", text: (e.whyLang && e.whyLang[lang]) || e.why }),
      diag.from && diag.to ? el("p", { class: "mc-detail", text: "Сіз былай есептеген сияқтысыз: " + diag.from + " → " + diag.to + "." }) : null,
      el("div", { class: "mc-q" }, [
        el("p", { text: "Тексеріп көрейік: " + ck.q }),
        code ? el("pre", {}, [el("code", { text: code })]) : null,
        el("div", { class: "mc-opts", role: "group", "aria-label": "Жауап нұсқалары" }, buttons),
        res
      ]),
      ls ? el("p", { class: "mc-l" }, ["Қайталау: ", el("a", { href: url, text: ls.t })]) : null
    ]);
    if (opts.append) anchor.appendChild(card); else anchor.parentNode.insertBefore(card, anchor.nextSibling);
    anchor.__mcCard = card;
    return card;
  }
  function clear(anchor) { if (anchor && anchor.__mcCard) { anchor.__mcCard.remove(); anchor.__mcCard = null; } }

  var API = { CATALOG: CATALOG, diagnoseMath: diagnoseMath, diagnoseCode: diagnoseCode, mount: mount, clear: clear, lessonOf: lessonOf,
    _norm: norm, _toExpr: toExpr, _pretty: pretty, _rules: RULES, _leftToRight: leftToRight };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (HAS_DOM) root.AO17Miscon = API;
})(typeof window !== "undefined" ? window : this);
