/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Exam Lab: 8 алгоритмдік паттерн және алгоритмдік есептер генераторы. xl-gen.js-ке тәуелді.
   Әр есеп шаблонында: шартының бірнеше нұсқасы, тест генераторы, JS-тегі тәуелсіз «оракул» (күтілетін жауапты
   эталоннан бөлек, көбіне қарапайым тәсілмен есептейді), C++ және Java эталон шешімі, қате шешімдер (қате жауап
   беретін және тым баяу) бар. tools/examlab_verify.js эталонды g++/javac-пен компиляциялап, оракулмен салыстырады,
   әр қате шешім кемінде бір тесттен құлайтынын тексереді. Браузердегі тексеруші (judge) кодты интерпретаторда
   іске қосады: уақыт шегі - интерпретатор қадамдарының саны. Жад шегі мәлімделеді, бірақ браузерде өлшенбейді. */
(function (G) {
  "use strict";
  const XLG = typeof module !== "undefined" && module.exports ? require("./xl-gen.js") : G.XLG;
  const XLI = typeof module !== "undefined" && module.exports ? require("./xl-interp.js") : G.XLI;
  const { T, BY, esc, code, normOut } = XLG;

  // ================================================================ 8 паттерн: түсіндірме, белгілер, үлгі код
  const PATTERNS = [
    { id: "freq", kk: "Жиілікті санау", en: "Frequency counting",
      idea: "Әр мәнді бір рет қарап, кестеге «мұны неше рет көрдім» деп жазамыз. Кейін кез келген сұраққа кестеден бірден жауап береміз.",
      signals: ["Шартта «неше рет», «ең жиі», «қайталанады ма», «жұбы бар ма» деген сөздер бар.", "Элементтердің реті емес, саны маңызды.", "Мәндер шағын болса массив, үлкен не теріс болса map/HashMap."],
      cx: "O(n) уақыт (map-пен O(n log n)), O(k) жад, k - әртүрлі мәндер саны",
      mistakes: ["Тең жиілікте қай мәнді алу керегін шарттан оқымау.", "Жұп санағанда элементті өзімен жұптау (i = j).", "Есептегішті нөлдемей бастау."],
      tpl: { cpp: "map<int, int> cnt;\nfor (int x : a) cnt[x]++;\n// cnt[x] - x неше рет кездесті", java: "HashMap<Integer, Integer> cnt = new HashMap<>();\nfor (int x : a) cnt.put(x, cnt.getOrDefault(x, 0) + 1);" } },
    { id: "twoptr", kk: "Екі көрсеткіш", en: "Two pointers",
      idea: "Сұрыпталған тізімнің екі шетінен екі көрсеткішпен жүреміз. Әр қадамда бір көрсеткіш жылжиды, сондықтан бүкіл жол O(n).",
      signals: ["Массив сұрыпталған немесе сұрыптауға болады.", "Жұп, үштік не екі тізімді біріктіру керек.", "Қарапайым шешім екі кірістірілген цикл (O(n²))."],
      cx: "O(n) уақыт (сұрыптаумен O(n log n)), O(1) қосымша жад",
      mistakes: ["l <= r деп жазып, бір элементті өзімен жұптау.", "Біріктіргенде тізімнің қалған «құйрығын» ұмыту.", "Қай көрсеткішті жылжыту керегін дәлелдемей таңдау."],
      tpl: { cpp: "int l = 0, r = n - 1;\nwhile (l < r) {\n    if (a[l] + a[r] == k) break;\n    if (a[l] + a[r] < k) l++;\n    else r--;\n}", java: "int l = 0, r = n - 1;\nwhile (l < r) {\n    if (a[l] + a[r] == k) break;\n    if (a[l] + a[r] < k) l++;\n    else r--;\n}" } },
    { id: "window", kk: "Жылжымалы терезе", en: "Sliding window",
      idea: "Үзіндіні [l, r] терезе ретінде ұстаймыз: r оңға жылжып элемент қосады, шарт бұзылса l оңға жылжып элемент шығарады. Әр элемент терезеге бір рет кіріп, бір рет шығады.",
      signals: ["«Қатар тұрған», «үзінді», «ішкі жол», «k ұзындықтағы» деген сөздер.", "Ең ұзын не ең қысқа үзінді керек.", "Элементтер оң (қосынды тек өседі) немесе шарт монотонды."],
      cx: "O(n) уақыт, O(1) не O(алфавит) жад",
      mistakes: ["Ең жақсы мәнді 0-ден бастау (барлығы теріс болса қате).", "Терезені тарылтуда while орнына if жазу.", "l-ді артқа жылжытып жіберу."],
      tpl: { cpp: "int l = 0;\nfor (int r = 0; r < n; r++) {\n    // a[r]-ды терезеге қос\n    while (/* шарт бұзылды */ false) {\n        // a[l]-ды шығар\n        l++;\n    }\n    // [l, r] - жарамды терезе\n}", java: "int l = 0;\nfor (int r = 0; r < n; r++) {\n    // a[r]-ды терезеге қос\n    while (/* шарт бұзылды */ false) {\n        // a[l]-ды шығар\n        l++;\n    }\n    // [l, r] - жарамды терезе\n}" } },
    { id: "prefix", kk: "Префикс қосынды", en: "Prefix sums",
      idea: "pre[i] = алғашқы i элементтің қосындысы. Сонда кез келген [l, r] аралығының қосындысы pre[r] - pre[l - 1], яғни бір амал.",
      signals: ["Бір массивке көп «аралық қосындысы» сұрауы.", "«Қосындысы k болатын үзінділер саны» (префикс + map).", "Екі өлшемді кестеде тікбұрыш қосындысы."],
      cx: "Дайындық O(n), әр сұрау O(1)",
      mistakes: ["pre[r] - pre[l] деп жазып, a[l]-ды жоғалту.", "Қосынды int-ке сыймайды: long керек.", "pre[0] = 0 (бос префикс) ұмытылады."],
      tpl: { cpp: "vector<long long> pre(n + 1, 0);\nfor (int i = 1; i <= n; i++) pre[i] = pre[i - 1] + a[i];\n// [l, r] қосындысы: pre[r] - pre[l - 1]", java: "long[] pre = new long[n + 1];\nfor (int i = 1; i <= n; i++) pre[i] = pre[i - 1] + a[i];\n// [l, r] қосындысы: pre[r] - pre[l - 1]" } },
    { id: "bsearch", kk: "Екілік іздеу", en: "Binary search",
      idea: "Іздеу аймағын әр қадамда екіге бөлеміз. Тек сұрыпталған массивте ғана емес: жауап монотонды болса («C жарайды ⇒ C+1 де жарайды»), жауаптың өзін іздеуге болады.",
      signals: ["Массив сұрыпталған, көп сұрау бар.", "«Ең аз/ең көп мән, ол үшін ... орындалады» - жауап бойынша іздеу.", "Жауап аралығы өте үлкен (10⁹), бірақ тексеру оңай."],
      cx: "O(log n) бір іздеу; жауап бойынша O(n log M)",
      mistakes: ["Табылған кез келген орынды қайтару (бірінші кездесу керек болса).", "mid-ді дұрыс жаққа дөңгелектемей, шексіз цикл.", "Шекараны (lo, hi) дұрыс қоймау."],
      tpl: { cpp: "int lo = 0, hi = n;   // [lo, hi) аралығы\nwhile (lo < hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid;\n}\n// lo - x-тен кіші емес бірінші орын", java: "int lo = 0, hi = n;\nwhile (lo < hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid;\n}" } },
    { id: "stack", kk: "Стек", en: "Stack / monotonic stack",
      idea: "Соңғы ашылған нәрсе бірінші жабылады. Монотонды стек әлі жауабы табылмаған элементтерді сақтайды: жаңа элемент келгенде, ол жауап бола алатындардың бәрін стектен шығарады.",
      signals: ["Жақшалар, кірістірілген құрылымдар, «соңғы ашылған».", "«Оң жақтағы ең жақын үлкен/кіші элемент».", "Гистограмма, ауқым, «қанша күн күту керек»."],
      cx: "O(n): әр элемент стекке бір рет кіріп, бір рет шығады",
      mistakes: ["Соңында стектің бос екенін тексермеу.", "Цикл біткенде стекте қалғандарды өңдемеу.", "< мен <= айырмасы (тең элементтер)."],
      tpl: { cpp: "stack<int> st;\nfor (int i = 0; i < n; i++) {\n    while (!st.empty() && a[st.top()] < a[i]) {\n        // a[i] - st.top() үшін жауап\n        st.pop();\n    }\n    st.push(i);\n}", java: "ArrayDeque<Integer> st = new ArrayDeque<>();\nfor (int i = 0; i < n; i++) {\n    while (!st.isEmpty() && a[st.peek()] < a[i]) {\n        st.pop();\n    }\n    st.push(i);\n}" } },
    { id: "backtrack", kk: "Бэктрекинг", en: "Backtracking",
      idea: "Шешімді қадам-қадаммен құрамыз: таңда, тереңге түс, қайтып таңдауды болдырма. Шарт бұзылса, бұл тармақты ерте тоқтатамыз.",
      signals: ["«Барлық нұсқаларды шығар», «неше тәсіл бар», n шағын (≤ 15).", "Орын ауыстырулар, комбинациялар, ішжиындар, тақтадағы орналастыру.", "Әр қадамда бірнеше таңдау бар."],
      cx: "Экспоненциал (2ⁿ, n!), сондықтан n кішкентай болады",
      mistakes: ["Қайтқанда таңдауды болдырмау (pop/unmark ұмыту).", "Теріс сандар болса да, «қосынды асып кетті» деп тармақты кесу.", "Бос жиынды да санап қою."],
      tpl: { cpp: "void go(int i) {\n    if (i == n) { /* дайын нұсқа */ return; }\n    // таңда\n    go(i + 1);\n    // таңдауды болдырма\n}", java: "static void go(int i) {\n    if (i == n) { /* дайын нұсқа */ return; }\n    // таңда\n    go(i + 1);\n    // таңдауды болдырма\n}" } },
    { id: "dp", kk: "Динамикалық бағдарламалау", en: "Dynamic programming",
      idea: "Үлкен есепті ішкі есептерге бөліп, әр ішкі есептің жауабын кестеде бір рет есептейміз. Ең маңыздысы: dp[i] нені білдіретінін бір сөйлеммен айту.",
      signals: ["«Неше тәсіл», «ең аз/ең көп», «ең тиімді» және ішкі есептер қайталанады.", "Ашкөз (greedy) шешім кейбір мысалда қате береді.", "Рекурсия бір аргументпен қайта-қайта шақырылады."],
      cx: "Әдетте күй саны × бір күйдің өтуі",
      mistakes: ["Бастапқы мәнді (dp[0]) қате қою.", "Ашкөз шешімді дұрыс деп ойлау.", "Циклдардың ретін ауыстырып, басқа есепті шешіп қою."],
      tpl: { cpp: "vector<long long> dp(n + 1, 0);\ndp[0] = 1;   // бастапқы күй\nfor (int i = 1; i <= n; i++) {\n    // dp[i]-ді кішірек күйлерден есепте\n}", java: "long[] dp = new long[n + 1];\ndp[0] = 1;\nfor (int i = 1; i <= n; i++) {\n    // dp[i]-ді кішірек күйлерден есепте\n}" } },
  ];
  const PBY = Object.fromEntries(PATTERNS.map((p) => [p.id, p]));

  // ================================================================ Көрнекі түсіндіру: әр паттернге бір алгоритм, бес түрлі жағдай
  // кадр: { a: ұяшықтар, ptr: {атау: индекс}, win: [l, r], hl: [индекстер], aux: [[атау, мән]], note }
  const show = (v) => (v >= 1e9 ? "∞" : String(v));
  const DEMO = {
    freq: (xs) => {
      const fr = [], cnt = new Map();
      const tab = () => [...cnt.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => [String(k), v]);
      fr.push({ a: xs, aux: [], note: "Кесте бос. Массивті солдан оңға бір рет өтеміз." });
      xs.forEach((x, i) => { cnt.set(x, (cnt.get(x) || 0) + 1); fr.push({ a: xs, ptr: { i }, hl: [i], aux: tab(), note: `a[${i}] = ${x}: кестеде ${x} енді ${cnt.get(x)} рет.` }); });
      let best = null;
      for (const [k, v] of cnt) if (best === null || v > cnt.get(best) || (v === cnt.get(best) && k < best)) best = k;
      fr.push({ a: xs, hl: xs.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0), aux: tab(), note: `Ең жиі мән: ${best} (${cnt.get(best)} рет). Жиілігі тең болса, кіші мәнді таңдаймыз. Бар болғаны ${xs.length} қадам.` });
      return fr;
    },
    twoptr: ([xs, k]) => {
      const fr = []; let l = 0, r = xs.length - 1;
      fr.push({ a: xs, ptr: { L: l, R: r }, note: `Іздейміз: қосындысы ${k}. L сол шетте, R оң шетте.` });
      while (l < r) {
        const s = xs[l] + xs[r];
        if (s === k) { fr.push({ a: xs, ptr: { L: l, R: r }, hl: [l, r], note: `${xs[l]} + ${xs[r]} = ${k}. Табылды!` }); return fr; }
        if (s < k) { fr.push({ a: xs, ptr: { L: l, R: r }, note: `${xs[l]} + ${xs[r]} = ${s} < ${k}: қосынды аз, L-ді оңға жылжытамыз (одан кіші сан көмектеспейді).` }); l++; }
        else { fr.push({ a: xs, ptr: { L: l, R: r }, note: `${xs[l]} + ${xs[r]} = ${s} > ${k}: қосынды көп, R-ді солға жылжытамыз.` }); r--; }
      }
      fr.push({ a: xs, ptr: { L: l, R: r }, note: "L мен R кездесті: жұп жоқ. Элементті өзімен жұптауға болмайды, сондықтан шарт l < r." });
      return fr;
    },
    window: (s) => {
      const a = [...s], fr = [], last = {}; let l = 0, best = 0, bl = 0;
      fr.push({ a, win: null, note: "Терезе [l, r]: ішінде қайталанатын әріп болмауы керек." });
      for (let r = 0; r < a.length; r++) {
        const c = a[r]; let note = `r = ${r}: '${c}' терезеге кірді.`;
        if (last[c] !== undefined && last[c] >= l) { note = `'${c}' терезеде бұрын ${last[c]}-орында болған: l енді ${last[c] + 1}.`; l = last[c] + 1; }
        else if (last[c] !== undefined) note += ` '${c}' бұрын болған, бірақ ${last[c]} < l, яғни терезеден тыс: l өзгермейді.`;
        last[c] = r;
        if (r - l + 1 > best) { best = r - l + 1; bl = l; }
        fr.push({ a, win: [l, r], ptr: { l, r }, aux: [["ең ұзын", best]], note });
      }
      fr.push({ a, win: [bl, bl + best - 1], hl: Array.from({ length: best }, (_, i) => bl + i), aux: [["ең ұзын", best]], note: `Жауап: ${best}. Әр әріп терезеге бір рет кіріп, бір рет шықты.` });
      return fr;
    },
    prefix: ([xs, l, r]) => {
      const fr = [], pre = [0];
      fr.push({ a: xs, aux: [["pre", "0"]], note: "pre[0] = 0: бос префикс. pre[i] = алғашқы i элементтің қосындысы." });
      xs.forEach((x, i) => { pre.push(pre[i] + x); fr.push({ a: xs, hl: Array.from({ length: i + 1 }, (_, j) => j), aux: [["pre", pre.join(" ")]], note: `pre[${i + 1}] = pre[${i}] + a[${i + 1}] = ${pre[i]} + ${x} = ${pre[i + 1]}` }); });
      fr.push({ a: xs, win: [l - 1, r - 1], aux: [["pre", pre.join(" ")]], note: `[${l}, ${r}] қосындысы = pre[${r}] - pre[${l - 1}] = ${pre[r]} - ${pre[l - 1]} = ${pre[r] - pre[l - 1]}. Цикл жоқ, бір амал.` });
      return fr;
    },
    bsearch: ([xs, x]) => {
      const fr = []; let lo = 0, hi = xs.length;
      fr.push({ a: xs, ptr: { lo, hi: Math.min(hi, xs.length - 1) }, note: `Іздейміз: ${x}-тен кіші емес бірінші орын. Аралық [lo, hi) = [0, ${hi}).` });
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (xs[mid] < x) { fr.push({ a: xs, ptr: { lo, mid }, win: [lo, hi - 1], note: `a[${mid}] = ${xs[mid]} < ${x}: жауап mid-тен оңда, lo = ${mid + 1}.` }); lo = mid + 1; }
        else { fr.push({ a: xs, ptr: { lo, mid }, win: [lo, hi - 1], note: `a[${mid}] = ${xs[mid]} ≥ ${x}: mid жауап болуы мүмкін, hi = ${mid}.` }); hi = mid; }
      }
      const found = lo < xs.length && xs[lo] === x;
      fr.push({ a: xs, ptr: lo < xs.length ? { lo } : {}, hl: found ? [lo] : [], note: found ? `lo = ${lo}: ${x} алғаш осы орында. Тең элементтер болса да, ең сол жақтағысы табылады.` : `lo = ${lo}: ${x} массивте жоқ${lo === xs.length ? " (бәрінен үлкен)" : `, ол ${xs[lo]}-тің алдына кірер еді`}.` });
      return fr;
    },
    stack: (xs) => {
      const fr = [], st = [], ans = xs.map(() => -1);
      fr.push({ a: xs, aux: [["стек", "бос"], ["жауап", ans.join(" ")]], note: "Әр элемент үшін оң жақтағы ең жақын үлкенін іздейміз. Стекте - жауабы әлі табылмағандар." });
      xs.forEach((x, i) => {
        const out = [];
        while (st.length && xs[st[st.length - 1]] < x) { const j = st.pop(); ans[j] = x; out.push(j); }
        st.push(i);
        fr.push({ a: xs, ptr: { i }, hl: out, aux: [["стек", st.map((j) => xs[j]).join(" ")], ["жауап", ans.join(" ")]], note: out.length ? `${x} келді: ${out.map((j) => xs[j]).join(", ")} үшін жауап табылды, олар стектен шықты.` : `${x} стектегі ешкімнен үлкен емес: стекке кірді.` });
      });
      fr.push({ a: xs, aux: [["стек", st.map((j) => xs[j]).join(" ") || "бос"], ["жауап", ans.join(" ")]], note: "Стекте қалғандардың оң жағында үлкен элемент жоқ: жауабы -1. Әр элемент стекке бір-ақ рет кірді." });
      return fr;
    },
    backtrack: ([xs, S]) => {
      const fr = [], path = []; let found = 0;
      const go = (i, sum) => {
        if (fr.length > 60) return;
        if (i === xs.length) {
          if (sum === S && path.length) { found++; fr.push({ a: xs, hl: path.slice(), aux: [["таңдалғаны", path.map((j) => xs[j]).join(" + ")], ["табылды", found]], note: `Қосынды ${S}: ${found}-нұсқа табылды.` }); }
          return;
        }
        path.push(i);
        fr.push({ a: xs, ptr: { i }, hl: path.slice(), aux: [["қосынды", sum + xs[i]], ["табылды", found]], note: `${xs[i]}-ді аламыз.` });
        go(i + 1, sum + xs[i]);
        path.pop();
        fr.push({ a: xs, ptr: { i }, hl: path.slice(), aux: [["қосынды", sum], ["табылды", found]], note: `Қайттық: ${xs[i]}-ді алмай көреміз.` });
        go(i + 1, sum);
      };
      fr.push({ a: xs, aux: [["мақсат", S]], note: `Әр элементке екі таңдау: аламыз не алмаймыз. Барлығы 2^${xs.length} = ${2 ** xs.length} жол.` });
      go(0, 0);
      fr.push({ a: xs, aux: [["табылды", found]], note: found ? `Барлығы ${found} ішжиын.${xs.some((x) => x < 0) ? " Теріс сандар бар: «қосынды асып кетті» деп ерте тоқтау қате болар еді." : ""}` : "Бірде-бір ішжиын табылмады." });
      return fr;
    },
    dp: ([coins, A]) => {
      const INF = 1e9, dp = Array(A + 1).fill(INF), fr = []; dp[0] = 0;
      fr.push({ a: dp.map(show), aux: [["монеталар", coins.join(", ")]], note: "dp[x] - x соманы жинайтын ең аз монета саны. dp[0] = 0, қалғаны әзірге ∞." });
      for (let x = 1; x <= A; x++) {
        let from = -1;
        for (const c of coins) if (c <= x && dp[x - c] + 1 < dp[x]) { dp[x] = dp[x - c] + 1; from = c; }
        fr.push({ a: dp.map(show), ptr: { x }, hl: from > 0 ? [x - from] : [], aux: [["монеталар", coins.join(", ")]], note: from > 0 ? `dp[${x}] = dp[${x} - ${from}] + 1 = ${dp[x]}` : `${x} соманы жинау мүмкін емес: ∞` });
      }
      fr.push({ a: dp.map(show), ptr: { x: A }, hl: [A], aux: [["жауап", dp[A] >= INF ? -1 : dp[A]]], note: dp[A] >= INF ? "Жинау мүмкін емес: -1." : `Жауап: ${dp[A]} монета. Ашкөз тәсіл (ең үлкенінен бастау) әрдайым осыны бере бермейді.` });
      return fr;
    },
  };
  const DEMOS = {
    freq: [["Қарапайым санау", [3, 1, 3, 2, 3, 1]], ["Тең жиілік: кіші мән жеңеді", [5, 2, 5, 2, 9]], ["Барлығы бірдей", [4, 4, 4, 4]], ["Барлығы әртүрлі", [7, 1, 9, 3]], ["Үлкен мәндер: массив емес, map", [1000000, 5, 1000000, 5, 1000000]]],
    twoptr: [["Жұп ортада", [[1, 2, 4, 7, 11, 15], 15]], ["Жұп жоқ", [[1, 3, 5, 9], 7]], ["Қайталанатын мәндер", [[2, 2, 3, 3, 8], 6]], ["Теріс сандар", [[-6, -2, 0, 3, 5], -3]], ["Элементті өзімен жұптауға болмайды", [[1, 3, 8], 6]]],
    window: [["Қарапайым жағдай", "abcabcbb"], ["Бәрі бірдей", "bbbb"], ["Бәрі әртүрлі", "abcdef"], ["l артқа жылжымайды", "abba"], ["Ортасында қайталану", "pwwkew"]],
    prefix: [["Ортадағы аралық", [[2, 4, -1, 3, 5], 2, 4]], ["Бүкіл массив", [[3, 1, 4, 1, 5], 1, 5]], ["Бір элемент", [[6, 2, 8], 2, 2]], ["Теріс сандар", [[-3, 5, -2, 7], 1, 3]], ["pre[0] неге керек", [[9, 1, 1], 1, 2]]],
    bsearch: [["Бір рет кездеседі", [[1, 3, 5, 7, 9, 11], 7]], ["Қайталанады: біріншісі", [[2, 4, 4, 4, 4, 8], 4]], ["Жоқ, ортада", [[1, 3, 5, 7], 6]], ["Бәрінен кіші", [[10, 20, 30], 5]], ["Бәрінен үлкен", [[10, 20, 30], 99]]],
    stack: [["Аралас", [4, 2, 6, 1, 3, 7]], ["Өспелі", [1, 2, 3, 4]], ["Кемімелі", [9, 7, 5, 3]], ["Тең мәндер", [5, 5, 6, 5]], ["Бір шың", [2, 4, 9, 4, 2]]],
    backtrack: [["Қарапайым", [[2, 3, 5], 5]], ["Бірдей мәндер, әртүрлі орын", [[1, 1, 1], 2]], ["Ешқайсысы жарамайды", [[4, 6], 3]], ["Теріс сан бар", [[-1, 2, 3], 2]], ["Барлығын алу", [[1, 2, 3, 4], 10]]],
    dp: [["Ашкөз тәсіл қателесетін жағдай", [[1, 3, 4], 6]], ["Жинау мүмкін емес", [[2], 3]], ["Қарапайым", [[1, 5, 10], 12]], ["1 жоқ", [[3, 7], 13]], ["Сома нөл", [[5], 0]]],
  };
  function demos(pid) { return DEMOS[pid].map(([title, data]) => ({ title, frames: DEMO[pid](data) })); }

  // ================================================================ Есеп шаблонының құралдары
  const MARK = /^([ \t]*)\/\/ <шешім>\n([\s\S]*?)^[ \t]*\/\/ <\/шешім>\n/gm;
  const strip = (src) => src.replace(/^[ \t]*\/\/ <\/?шешім>\n/gm, "");
  const starter = (src) => src.replace(MARK, (m, ind) => `${ind}// TODO: шешіміңді осы жерге жаз\n`);
  function patch(src, from, to) {
    const L = src.split("\n"), F = from.split("\n"), Tt = to === "" ? [] : to.split("\n");
    for (let k = 0; k + F.length <= L.length; k++) {
      let ok = true;
      for (let j = 0; j < F.length && ok; j++) if (L[k + j].trim() !== F[j].trim()) ok = false;
      if (ok) { const ind = L[k].match(/^\s*/)[0]; L.splice(k, F.length, ...Tt.map((t) => (t ? ind + t : ""))); return L.join("\n"); }
    }
    if (F.length === 1 && src.includes(from)) return src.split(from).join(to);
    throw new Error("Түзету табылмады: " + from.slice(0, 60));
  }
  function body(src, repl) {   // соңғы <шешім> аймағын ауыстыру
    const ms = [...src.matchAll(MARK)];
    const m = ms[ms.length - 1];
    const ind = m[1];
    const nb = repl.split("\n").map((l) => (l ? ind + l : "")).join("\n");
    return src.slice(0, m.index) + `${ind}// <шешім>\n${nb}\n${ind}// </шешім>\n` + src.slice(m.index + m[0].length);
  }
  function wrongCode(ref, w, lang) {
    if (w.full) return w.full[lang];
    let s = ref;
    if (w.body) s = body(s, w.body[lang]);
    for (const [a, b] of (w.both || []).concat(w[lang] || [])) s = patch(s, a, b);
    return s;
  }
  const inp = (...lines) => lines.join("\n") + "\n";
  const outl = (...lines) => lines.join("\n") + "\n";
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const TIER = { easy: "Жеңіл", medium: "Орта", hard: "Қиын" };
  const PROBLEMS = [];

  // Тексеруші (judge): студент коды интерпретаторда әр тестте іске қосылады
  function judge(item, src, lang, opts) {
    opts = opts || {};
    const res = [];
    let verdict = "AC", maxSteps = 0;
    for (let i = 0; i < item.tests.length; i++) {
      const t = item.tests[i];
      const r = XLI.run(src, { lang: lang || item.lang, input: t.input, maxSteps: item.limit.steps, maxDepth: 3000 });
      let v;
      if (r.ok) v = normOut(r.out) === normOut(t.output) ? "AC" : "WA";
      else v = { limit: "TLE", syntax: "CE", unsupported: "UNSUP", runtime: "RE", throw: "RE", ub: "RE" }[r.error.kind] || "RE";
      if (r.ok) maxSteps = Math.max(maxSteps, r.steps);
      res.push({ i, tag: t.tag, v, steps: r.steps, got: r.ok ? r.out : "", msg: r.ok ? "" : r.error.msg, line: r.ok ? 0 : r.error.line });
      if (v !== "AC" && verdict === "AC") verdict = v;
      if ((v === "CE" || v === "UNSUP") || (v !== "AC" && opts.stopOnFail)) break;
    }
    const passed = res.filter((x) => x.v === "AC").length;
    return { verdict, passed, total: item.tests.length, results: res, maxSteps, score: passed / item.tests.length };
  }
  const VERDICT = { AC: "Қабылданды", WA: "Қате жауап", TLE: "Уақыт шегінен асты", RE: "Орындау қатесі", CE: "Компиляция қатесі", UNSUP: "Интерпретатор бұл мүмкіндікті қолдамайды" };

  function P(def) {
    PROBLEMS.push(def);
    T({ id: def.id, kind: "problem", level: def.level, skills: [def.pattern], title: def.title, pattern: def.pattern, tier: def.tier,
      gen: (r, lang) => {
        const p = def.params ? def.params(r) : {};
        const skin = r.pick(def.skins);
        const raw = def.tests(r, p);
        const tests = raw.map((t) => ({ input: t.in, output: def.solve(t.d), tag: t.tag }));
        const refM = def.ref[lang];
        const ref = strip(refM);
        const wrong = def.wrong.map((w) => ({ id: w.id, kind: w.kind, why: w.why, code: strip(wrongCode(refM, w, lang)) }));
        const pat = PBY[def.pattern];
        const checks = [];
        tests.forEach((t, i) => checks.push({ role: `ref:t${i}`, code: ref, input: t.input, expect: t.output, mode: "out", norm: true }));
        wrong.forEach((w) => { if (w.kind === "wa") tests.forEach((t, i) => checks.push({ role: `w:${w.id}:t${i}`, group: w.id, code: w.code, input: t.input, expect: t.output, mode: "wa" })); });
        const h = def.hints;
        return {
          kind: "problem", pattern: def.pattern, tier: def.tier,
          prompt: skin.title, statement: skin.story, inputFormat: def.io[0], outputFormat: def.io[1], constraints: def.limits,
          examples: tests.filter((t) => t.tag === "мысал"), tests,
          limit: { steps: def.steps, ms: 1000, mb: 256 },
          ref, starter: starter(refM), wrong, code: "",
          hints: [h[0], `Паттерн: ${pat.kk}. ${h[1]}`, `<pre>${esc(h[2])}</pre>`, `Толық шешім:<pre>${esc(ref)}</pre>`],
          explain: `<p>${esc(def.idea)}</p><p>Күрделілігі: ${esc(def.cx)}.</p><p>Жиі кездесетін қате шешімдер:</p><ul>${def.wrong.map((w) => `<li>${esc(w.why)}${w.kind === "tle" ? " (уақыт шегінен асады)" : ""}</li>`).join("")}</ul>`,
          checks, traceable: false,
        };
      } });
  }

  // ================================================================ 1. Жиілікті санау
  P({ id: "p-freq-mode", pattern: "freq", tier: "easy", level: 3, title: "Ең жиі кездесетін сан", steps: 400000,
    skins: [
      { title: "Ең жиі қойылған ұпай", story: "Олимпиаданың n қатысушысы 1-ден 1000-ға дейінгі бүтін ұпай алды. Қай ұпай ең жиі кездесті? Бірнеше ұпайдың жиілігі тең болса, ең кішісін шығар." },
      { title: "Ең көп сатылған тауар", story: "Дүкен кассасы күні бойы сатылған тауарлардың кодтарын (1-ден 1000-ға дейін) жазып отырды. Ең көп сатылған тауардың кодын тап. Тең болса, кодтың кішісін шығар." },
      { title: "Сайлау жеңімпазы", story: "Мектеп сайлауында әр бюллетеньде бір үміткердің нөмірі (1-ден 1000-ға дейін) жазылған. Ең көп дауыс алған үміткердің нөмірін шығар. Дауыс тең болса, нөмірі кішісі жеңеді." },
    ],
    io: ["Бірінші жолда n. Екінші жолда n бүтін сан a₁ … aₙ.", "Бір сан: ең жиі кездесетін мән (тең болса, ең кішісі)."],
    limits: "1 ≤ n ≤ 3000, 1 ≤ aᵢ ≤ 1000",
    tests: (r) => {
      const T2 = (a, tag) => ({ in: inp(a.length, a.join(" ")), d: a, tag });
      const tie = r.distinct(2, 2, 900).sort((x, y) => y - x);   // үлкені бірінші кездеседі
      return [T2([3, 1, 3, 2, 3, 1], "мысал"), T2([5, 2, 5, 2, 9], "мысал"), T2([r.int(1, 1000)], "шекті"), T2(Array(r.int(3, 8)).fill(r.int(1, 1000)), "шекті"),
        T2((() => { const o = r.distinct(3, 901, 1000); return [tie[0], o[0], tie[1], tie[0], o[1], tie[1], o[2]]; })(), "тұзақ"),
        T2([1000, 1000, 1, 1, 1000], "шекті"), T2(r.arr(60, 1, 12), "кездейсоқ"), T2(r.arr(800, 1, 1000), "кездейсоқ"), T2(r.arr(3000, 1, 1000), "үлкен")];
    },
    solve: (a) => { const c = new Map(); for (const x of a) c.set(x, (c.get(x) || 0) + 1); let b = null; for (const [k, v] of c) if (b === null || v > c.get(b) || (v === c.get(b) && k < b)) b = k; return outl(b); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    vector<int> cnt(1001, 0);
    for (int i = 0; i < n; i++) cnt[a[i]]++;
    int best = 1;
    for (int v = 2; v <= 1000; v++)
        if (cnt[v] > cnt[best]) best = v;
    cout << best << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        int[] cnt = new int[1001];
        for (int i = 0; i < n; i++) cnt[a[i]]++;
        int best = 1;
        for (int v = 2; v <= 1000; v++)
            if (cnt[v] > cnt[best]) best = v;
        System.out.println(best);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "first", kind: "wa", why: "Тең жиілікте массивте бірінші кездескен мәнді алу: шарт ең кіші мәнді сұрайды.",
        both: [["int best = 1;\nfor (int v = 2; v <= 1000; v++)\n    if (cnt[v] > cnt[best]) best = v;", "int best = a[0];\nfor (int i = 1; i < n; i++)\n    if (cnt[a[i]] > cnt[best]) best = a[i];"]] },
      { id: "ge", kind: "wa", why: "> орнына >= жазу: тең жиілікте үлкен мән жеңіп кетеді.", both: [["if (cnt[v] > cnt[best]) best = v;", "if (cnt[v] >= cnt[best]) best = v;"]] },
      { id: "brute", kind: "tle", why: "Әр элемент үшін бүкіл массивті қайта санау: O(n²).",
        body: {
          cpp: "int best = a[0], bestCnt = 0;\nfor (int i = 0; i < n; i++) {\n    int c = 0;\n    for (int j = 0; j < n; j++)\n        if (a[j] == a[i]) c++;\n    if (c > bestCnt || (c == bestCnt && a[i] < best)) {\n        bestCnt = c;\n        best = a[i];\n    }\n}\ncout << best << endl;",
          java: "int best = a[0], bestCnt = 0;\nfor (int i = 0; i < n; i++) {\n    int c = 0;\n    for (int j = 0; j < n; j++)\n        if (a[j] == a[i]) c++;\n    if (c > bestCnt || (c == bestCnt && a[i] < best)) {\n        bestCnt = c;\n        best = a[i];\n    }\n}\nSystem.out.println(best);" } },
    ],
    idea: "Мәндер 1000-нан аспайды, сондықтан cnt[v] массиві жеткілікті: бір рет санап, сосын мәндерді өсу ретімен қарап, жиілігі қатаң үлкенін ғана ауыстырамыз. Сонда тең жиілікте кіші мән өзінен-өзі сақталады.",
    cx: "O(n + 1000) уақыт, O(1000) жад",
    hints: ["Әр мәнді неше рет көргеніңді бір жерге жазып отыр. Кейін ең үлкен санды тап.", "Мәндер шағын (≤ 1000), сондықтан map-тың орнына жай массив жарайды.", "cnt[1..1000] = 0\nәр x үшін: cnt[x]++\nbest = 1\nv = 2..1000: егер cnt[v] > cnt[best] болса, best = v\nbest-ті шығар"] });

  P({ id: "p-freq-pairs", pattern: "freq", tier: "medium", level: 6, title: "Қосындысы k болатын жұптар", steps: 400000,
    skins: [
      { title: "Екі сыйлық", story: "Дүкенде n тауар бар, әрқайсысының бағасы белгілі. Бағаларының қосындысы дәл k болатын неше жұп тауар бар? Жұп - бұл i < j болатын екі әртүрлі тауар." },
      { title: "Лифтке екі жүк", story: "Қоймада n жүк бар. Лифт тек салмағы қосқанда дәл k болатын екі жүкті бірге көтереді. Осындай неше жұп (i < j) бар?" },
      { title: "Командаға екі оқушы", story: "Сыныптағы n оқушының рейтингі белгілі. Рейтингтерінің қосындысы дәл k болатын неше жұп (i < j) құрауға болады?" },
    ],
    io: ["Бірінші жолда n және k. Екінші жолда n бүтін сан.", "Бір сан: aᵢ + aⱼ = k, i < j болатын жұптар саны."],
    limits: "1 ≤ n ≤ 3000, |aᵢ| ≤ 10⁶, |k| ≤ 2·10⁶",
    tests: (r) => {
      const T2 = (a, k, tag) => ({ in: inp(`${a.length} ${k}`, a.join(" ")), d: [a, k], tag });
      const h = r.int(2, 40);
      const big = r.arr(3000, -50, 50);
      return [T2([1, 5, 3, 3, 2, 4], 6, "мысал"), T2([2, 2, 2], 4, "мысал"), T2([h], 2 * h, "шекті"), T2([h, h, 1, 2 * h - 1], 2 * h, "тұзақ"),
        T2([-3, 7, 0, 4, -7, 3], 0, "кездейсоқ"), T2(r.arr(40, 1, 9), r.int(4, 12), "кездейсоқ"), T2(r.arr(500, -1000000, 1000000), r.int(-5, 5), "кездейсоқ"),
        T2(Array(200).fill(h), 2 * h, "шекті"), T2(big, r.int(-20, 20), "үлкен")];
    },
    solve: ([a, k]) => { let c = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] === k) c++; return outl(c); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
#include <map>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    map<int, int> seen;
    long long pairs = 0;
    for (int i = 0; i < n; i++) {
        pairs += seen[k - a[i]];
        seen[a[i]]++;
    }
    cout << pairs << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        HashMap<Integer, Integer> seen = new HashMap<>();
        long pairs = 0;
        for (int i = 0; i < n; i++) {
            pairs += seen.getOrDefault(k - a[i], 0);
            seen.put(a[i], seen.getOrDefault(a[i], 0) + 1);
        }
        System.out.println(pairs);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "fillfirst", kind: "wa", why: "Алдымен бүкіл кестені толтырып, сосын санап, 2-ге бөлу: aᵢ = k/2 болғанда элемент өзімен жұпталады.",
        cpp: [["for (int i = 0; i < n; i++) {\n    pairs += seen[k - a[i]];\n    seen[a[i]]++;\n}", "for (int i = 0; i < n; i++) seen[a[i]]++;\nfor (int i = 0; i < n; i++) pairs += seen[k - a[i]];\npairs /= 2;"]],
        java: [["for (int i = 0; i < n; i++) {\n    pairs += seen.getOrDefault(k - a[i], 0);\n    seen.put(a[i], seen.getOrDefault(a[i], 0) + 1);\n}", "for (int i = 0; i < n; i++) seen.put(a[i], seen.getOrDefault(a[i], 0) + 1);\nfor (int i = 0; i < n; i++) pairs += seen.getOrDefault(k - a[i], 0);\npairs /= 2;"]] },
      { id: "brute", kind: "tle", why: "Барлық жұпты екі циклмен тексеру: O(n²).",
        body: { cpp: "long long pairs = 0;\nfor (int i = 0; i < n; i++)\n    for (int j = i + 1; j < n; j++)\n        if (a[i] + a[j] == k) pairs++;\ncout << pairs << endl;", java: "long pairs = 0;\nfor (int i = 0; i < n; i++)\n    for (int j = i + 1; j < n; j++)\n        if (a[i] + a[j] == k) pairs++;\nSystem.out.println(pairs);" } },
    ],
    idea: "Массивті солдан оңға өтеміз. aᵢ-ге жұп болатын сан k − aᵢ. Ол сол жақта неше рет кездескенін кесте бірден айтады. Сосын ғана aᵢ-ді кестеге қосамыз, сондықтан элемент өзімен жұпталмайды және әр жұп бір рет саналады.",
    cx: "O(n log n) (map) не орташа O(n) (HashMap)",
    hints: ["Әр сан үшін «оған жұп болатын сан» қандай екенін есепте.", "Сол жақта қандай сандар неше рет болғанын кестеде сақта.", "seen = бос кесте, pairs = 0\nәр x үшін (солдан оңға):\n    pairs += seen[k - x]\n    seen[x]++\npairs-ті шығар"] });

  P({ id: "p-freq-sort", pattern: "freq", tier: "hard", level: 7, title: "Жиілік бойынша сұрыптау", steps: 600000,
    skins: [
      { title: "Танымал хэштегтер", story: "Әлеуметтік желіде n жазба бар, әрқайсысында бір хэштег нөмірі. Әр түрлі хэштегті жиілігі бойынша кему ретімен шығар. Жиілігі тең болса, нөмірі кішісі бірінші." },
      { title: "Кітапхана есебі", story: "Кітапхана журналында n рет кітап берілгені жазылған (кітаптың коды). Әр кітапты неше рет берілгені бойынша кему ретімен шығар. Тең болса, коды кішісі алдымен." },
      { title: "Құстарды санау", story: "Табиғатты бақылаушы n рет құс көрді және әр құстың түр нөмірін жазды. Әр түрді неше рет көрінгені бойынша кему ретімен шығар, тең болса нөмірі кішісі бірінші." },
    ],
    io: ["Бірінші жолда n. Екінші жолда n бүтін сан.", "Әр түрлі мән үшін бір жол: «мән жиілік». Жиілігі кему ретімен, тең болса мәні өсу ретімен."],
    limits: "1 ≤ n ≤ 3000, 1 ≤ aᵢ ≤ 10⁹",
    tests: (r) => {
      const T2 = (a, tag) => ({ in: inp(a.length, a.join(" ")), d: a, tag });
      const x = r.int(50, 99), y = r.int(2, 49);
      return [T2([4, 6, 2, 6, 4, 6], "мысал"), T2([7, 3, 7, 3], "мысал"), T2([r.int(1, 1e9)], "шекті"), T2([x, y, x, y, x, y, 1000000000], "тұзақ"),
        T2(r.arr(30, 1, 6), "кездейсоқ"), T2(r.arr(500, 1, 40), "кездейсоқ"), T2(r.arr(400, 1, 1000000000), "кездейсоқ"), T2(r.arr(3000, 1, 1000000000), "үлкен")];
    },
    solve: (a) => { const c = new Map(); for (const x of a) c.set(x, (c.get(x) || 0) + 1); return [...c.entries()].sort((p, q) => q[1] - p[1] || p[0] - q[0]).map(([v, f]) => `${v} ${f}`).join("\n") + "\n"; },
    ref: {
      cpp: `#include <iostream>
#include <vector>
#include <map>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    map<int, int> cnt;
    for (int i = 0; i < n; i++) cnt[a[i]]++;
    vector<vector<int>> bucket(n + 1);
    for (auto& p : cnt) bucket[p.second].push_back(p.first);
    for (int f = n; f >= 1; f--)
        for (int j = 0; j < (int) bucket[f].size(); j++)
            cout << bucket[f][j] << " " << f << "\\n";
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        TreeMap<Integer, Integer> cnt = new TreeMap<>();
        for (int i = 0; i < n; i++) cnt.put(a[i], cnt.getOrDefault(a[i], 0) + 1);
        ArrayList<ArrayList<Integer>> bucket = new ArrayList<>();
        for (int f = 0; f <= n; f++) bucket.add(new ArrayList<>());
        for (int v : cnt.keySet()) bucket.get(cnt.get(v)).add(v);
        StringBuilder sb = new StringBuilder();
        for (int f = n; f >= 1; f--)
            for (int v : bucket.get(f))
                sb.append(v).append(" ").append(f).append("\\n");
        System.out.print(sb);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "firstseen", kind: "wa", why: "Тең жиіліктегі мәндерді массивте кездескен ретімен шығару: шарт мәннің өсу ретін сұрайды.",
        cpp: [["for (auto& p : cnt) bucket[p.second].push_back(p.first);", "map<int, bool> used;\nfor (int i = 0; i < n; i++)\n    if (!used[a[i]]) {\n        used[a[i]] = true;\n        bucket[cnt[a[i]]].push_back(a[i]);\n    }"]],
        java: [["for (int v : cnt.keySet()) bucket.get(cnt.get(v)).add(v);", "HashSet<Integer> used = new HashSet<>();\nfor (int i = 0; i < n; i++)\n    if (!used.contains(a[i])) {\n        used.add(a[i]);\n        bucket.get(cnt.get(a[i])).add(a[i]);\n    }"]] },
      { id: "asc", kind: "wa", why: "Жиілікті өсу ретімен шығару.", both: [["for (int f = n; f >= 1; f--)", "for (int f = 1; f <= n; f++)"]] },
      { id: "brute", kind: "tle", why: "Әр мәнді тізімнен сызықты іздеу және таңдау сұрыптауы: O(n²).",
        body: {
          cpp: "vector<int> val(n), c(n);\nint d = 0;\nfor (int i = 0; i < n; i++) {\n    int j = 0;\n    while (j < d && val[j] != a[i]) j++;\n    if (j == d) {\n        val[d] = a[i];\n        c[d] = 0;\n        d++;\n    }\n    c[j]++;\n}\nfor (int i = 0; i < d; i++) {\n    int b = i;\n    for (int j = i + 1; j < d; j++)\n        if (c[j] > c[b] || (c[j] == c[b] && val[j] < val[b])) b = j;\n    int t = val[i]; val[i] = val[b]; val[b] = t;\n    t = c[i]; c[i] = c[b]; c[b] = t;\n    cout << val[i] << \" \" << c[i] << \"\\n\";\n}",
          java: "int[] val = new int[n], c = new int[n];\nint d = 0;\nfor (int i = 0; i < n; i++) {\n    int j = 0;\n    while (j < d && val[j] != a[i]) j++;\n    if (j == d) {\n        val[d] = a[i];\n        c[d] = 0;\n        d++;\n    }\n    c[j]++;\n}\nStringBuilder sb = new StringBuilder();\nfor (int i = 0; i < d; i++) {\n    int b = i;\n    for (int j = i + 1; j < d; j++)\n        if (c[j] > c[b] || (c[j] == c[b] && val[j] < val[b])) b = j;\n    int t = val[i]; val[i] = val[b]; val[b] = t;\n    t = c[i]; c[i] = c[b]; c[b] = t;\n    sb.append(val[i]).append(\" \").append(c[i]).append(\"\\n\");\n}\nSystem.out.print(sb);" } },
    ],
    idea: "Алдымен сұрыпталған кестеде (map/TreeMap) әр мәннің жиілігін санаймыз. Жиілік 1-ден n-ге дейін ғана болады, сондықтан «себеттер» жасаймыз: bucket[f] - дәл f рет кездескен мәндер. Кестені өсу ретімен өткендіктен, әр себеттің ішінде мәндер өзінен-өзі өсу ретімен тұрады. Сосын себеттерді f = n-нен 1-ге дейін шығарамыз.",
    cx: "O(n log n) уақыт, O(n) жад",
    hints: ["Алдымен әр мәннің жиілігін санап ал. Сосын оларды қалай ретке келтіруге болатынын ойла.", "Жиілік n-нен аспайды: «жиілігі f болатын мәндер» деген себеттерге бөл.", "cnt = сұрыпталған кесте (map)\nәр x үшін: cnt[x]++\nbucket[1..n] = бос тізімдер\ncnt-ты өсу ретімен өт: bucket[cnt[v]]-ға v қос\nf = n..1: bucket[f]-тегі әр v үшін «v f» шығар"] });

  // ================================================================ 2. Екі көрсеткіш
  P({ id: "p-tp-pair", pattern: "twoptr", tier: "easy", level: 6, title: "Сұрыпталған массивтегі жұп", steps: 300000,
    skins: [
      { title: "Екі билет", story: "Концертке екі билет керек, ал бюджет дәл k теңге. Билеттердің бағасы өсу ретімен берілген. Бағаларының қосындысы дәл k болатын екі түрлі билет (i < j) тап." },
      { title: "Екі салмақ", story: "Өсу ретімен тізілген n гир бар. Қосқанда дәл k грамм болатын екі гирді (i < j) тап." },
      { title: "Екі эстафета кезеңі", story: "Жүгіру кезеңдерінің ұзақтығы өсу ретімен берілген. Ұзақтығының қосындысы дәл k минут болатын екі түрлі кезеңді (i < j) тап." },
    ],
    io: ["Бірінші жолда n және k. Екінші жолда кемімейтін ретпен n бүтін сан.", "Екі сан: i мен j (1-ден бастап нөмірлеу). Бірнеше жұп болса, i ең кіші, ал i бірдей болса j ең үлкен жұпты шығар. Жұп жоқ болса, -1."],
    limits: "1 ≤ n ≤ 3000, |aᵢ| ≤ 10⁶, |k| ≤ 2·10⁶",
    tests: (r) => {
      const T2 = (a, k, tag) => { a = a.slice().sort((x, y) => x - y); return { in: inp(`${a.length} ${k}`, a.join(" ")), d: [a, k], tag }; };
      const m = r.int(3, 30);
      const big = r.distinct(3000, 0, 2000000).map((x) => x - 1000000);
      return [T2([1, 2, 4, 7, 11, 15], 15, "мысал"), T2([1, 3, 5, 9], 7, "мысал"), T2([m], 2 * m, "шекті"), T2([1, m, 4 * m], 2 * m, "тұзақ"),
        T2([2, 2, 3, 3, 8], 6, "кездейсоқ"), T2(r.arr(50, -20, 20), r.int(-5, 5), "кездейсоқ"), T2(r.arr(700, 1, 1000), r.int(500, 1500), "кездейсоқ"), T2(big, 2000001, "үлкен")];
    },
    solve: ([a, k]) => { for (let i = 0; i < a.length; i++) for (let j = a.length - 1; j > i; j--) if (a[i] + a[j] === k) return outl(`${i + 1} ${j + 1}`); return outl(-1); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    int l = 0, r = n - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == k) break;
        if (s < k) l++;
        else r--;
    }
    if (l < r) cout << l + 1 << " " << r + 1 << endl;
    else cout << -1 << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        int l = 0, r = n - 1;
        while (l < r) {
            int s = a[l] + a[r];
            if (s == k) break;
            if (s < k) l++;
            else r--;
        }
        if (l < r) System.out.println((l + 1) + " " + (r + 1));
        else System.out.println(-1);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "self", kind: "wa", why: "while (l <= r) деп жазу: l = r болғанда бір элемент өзімен жұпталады.", both: [["while (l < r) {", "while (l <= r) {"], ["if (l < r)", "if (l <= r)"]] },
      { id: "brute", kind: "tle", why: "Екі кірістірілген цикл: O(n²).",
        body: { cpp: "for (int i = 0; i < n; i++)\n    for (int j = n - 1; j > i; j--)\n        if (a[i] + a[j] == k) {\n            cout << i + 1 << \" \" << j + 1 << endl;\n            return 0;\n        }\ncout << -1 << endl;", java: "for (int i = 0; i < n; i++)\n    for (int j = n - 1; j > i; j--)\n        if (a[i] + a[j] == k) {\n            System.out.println((i + 1) + \" \" + (j + 1));\n            return;\n        }\nSystem.out.println(-1);" } },
    ],
    idea: "L сол шеттен, R оң шеттен басталады. Қосынды аз болса L-ді оңға, көп болса R-ді солға жылжытамыз. L ешқашан жауаптың ең кіші i-інен өтіп кетпейді (дәлелі: R оның жұбынан солға кетсе, қосынды k-дан кіші болар еді), ал R сол i үшін ең үлкен j-де тоқтайды.",
    cx: "O(n) уақыт, O(1) қосымша жад",
    hints: ["Массив сұрыпталған: бұл ақпаратты пайдалан. Ең кіші мен ең үлкенінің қосындысынан баста.", "Қосынды аз болса, кіші жақты үлкейту керек; көп болса, үлкен жақты кішірейту керек.", "l = 0, r = n - 1\nl < r болғанда:\n    s = a[l] + a[r]\n    s == k болса тоқта\n    s < k болса l++, әйтпесе r--\nl < r болса l+1, r+1 шығар, әйтпесе -1"] });

  P({ id: "p-tp-union", pattern: "twoptr", tier: "medium", level: 6, title: "Екі тізімнің бірігуі", steps: 300000,
    skins: [
      { title: "Екі сыныптың тізімі", story: "Екі сыныптың оқушыларының ID нөмірлері өсу ретімен берілген (бір тізімде де қайталану болуы мүмкін). Екі тізімде кездесетін барлық әртүрлі ID-ді өсу ретімен шығар." },
      { title: "Екі станцияның жазбасы", story: "Екі метеостанция температура өлшеген уақыттарды (секундпен) өсу ретімен жазды, кейбір уақыт қайталанады. Кемінде бір станция өлшеген барлық әртүрлі уақытты өсу ретімен шығар." },
      { title: "Екі дүкеннің бағасы", story: "Екі дүкеннің баға тізімі өсу ретімен берілген. Екі дүкенде кездесетін барлық әртүрлі бағаны өсу ретімен бір жолға шығар." },
    ],
    io: ["Бірінші жолда n, екіншіде n сан (кемімейтін ретпен). Үшіншіде m, төртіншіде m сан (кемімейтін ретпен).", "Бір жол: екі тізімдегі барлық әртүрлі сан, өсу ретімен, бос орынмен."],
    limits: "1 ≤ n, m ≤ 3000, |сан| ≤ 10⁹",
    tests: (r) => {
      const T2 = (a, b, tag) => { a = a.slice().sort((x, y) => x - y); b = b.slice().sort((x, y) => x - y); return { in: inp(a.length, a.join(" "), b.length, b.join(" ")), d: [a, b], tag }; };
      return [T2([1, 3, 3, 5], [2, 3, 6], "мысал"), T2([4, 4, 4], [4], "мысал"), T2([7], [r.int(1, 10)], "шекті"), T2([1, 2], [5, 6, 7, 8], "тұзақ"), T2([-5, 1, 1, 9, 12], [1, 2, 2, 2], "тұзақ"),
        T2(r.arr(40, 1, 30), r.arr(25, 1, 30), "кездейсоқ"), T2(r.arr(600, -1000000000, 1000000000), r.arr(900, -1000000000, 1000000000), "кездейсоқ"), T2(r.arr(3000, 1, 5000), r.arr(3000, 1, 5000), "үлкен")];
    },
    solve: ([a, b]) => outl([...new Set([...a, ...b])].sort((x, y) => x - y).join(" ")),
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    cin >> m;
    vector<int> b(m);
    for (int i = 0; i < m; i++) cin >> b[i];
    // <шешім>
    vector<int> res(n + m);
    int cnt = 0, i = 0, j = 0;
    while (i < n || j < m) {
        int x;
        if (j == m || (i < n && a[i] <= b[j])) x = a[i++];
        else x = b[j++];
        if (cnt == 0 || res[cnt - 1] != x) res[cnt++] = x;
    }
    for (int t = 0; t < cnt; t++) {
        if (t > 0) cout << " ";
        cout << res[t];
    }
    cout << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        int m = sc.nextInt();
        int[] b = new int[m];
        for (int i = 0; i < m; i++) b[i] = sc.nextInt();
        // <шешім>
        int[] res = new int[n + m];
        int cnt = 0, i = 0, j = 0;
        while (i < n || j < m) {
            int x;
            if (j == m || (i < n && a[i] <= b[j])) x = a[i++];
            else x = b[j++];
            if (cnt == 0 || res[cnt - 1] != x) res[cnt++] = x;
        }
        StringBuilder sb = new StringBuilder();
        for (int t = 0; t < cnt; t++) {
            if (t > 0) sb.append(" ");
            sb.append(res[t]);
        }
        System.out.println(sb);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "tail", kind: "wa", why: "Цикл шартында || орнына && жазу: бір тізім біткенде, екіншісінің қалған «құйрығы» жоғалады.", both: [["while (i < n || j < m) {", "while (i < n && j < m) {"]] },
      { id: "dup", kind: "wa", why: "Тек екі тізімнің басы тең болғанда ғана қайталануды алып тастау: бір тізімнің ішіндегі қайталану қалып қояды.",
        both: [["while (i < n || j < m) {\n    int x;\n    if (j == m || (i < n && a[i] <= b[j])) x = a[i++];\n    else x = b[j++];\n    if (cnt == 0 || res[cnt - 1] != x) res[cnt++] = x;\n}", "while (i < n && j < m) {\n    if (a[i] < b[j]) res[cnt++] = a[i++];\n    else if (a[i] > b[j]) res[cnt++] = b[j++];\n    else {\n        res[cnt++] = a[i];\n        i++;\n        j++;\n    }\n}\nwhile (i < n) res[cnt++] = a[i++];\nwhile (j < m) res[cnt++] = b[j++];"]] },
      { id: "brute", kind: "tle", why: "Екі тізімді қосып, көпіршікті сұрыптау: O((n + m)²).",
        both: [["while (i < n || j < m) {\n    int x;\n    if (j == m || (i < n && a[i] <= b[j])) x = a[i++];\n    else x = b[j++];\n    if (cnt == 0 || res[cnt - 1] != x) res[cnt++] = x;\n}", "int tot = n + m;\nfor (int t = 0; t < tot; t++) res[t] = t < n ? a[t] : b[t - n];\nfor (int p = 0; p < tot; p++)\n    for (int q = 0; q + 1 < tot - p; q++)\n        if (res[q] > res[q + 1]) {\n            int tmp = res[q];\n            res[q] = res[q + 1];\n            res[q + 1] = tmp;\n        }\nfor (int t = 0; t < tot; t++)\n    if (cnt == 0 || res[cnt - 1] != res[t]) res[cnt++] = res[t];"]] },
    ],
    idea: "Екі тізімнің басында бір-бір көрсеткіш тұрады. Әр қадамда кішісін аламыз да, сол көрсеткішті жылжытамыз (бұл merge sort-тың біріктіру қадамы). Нәтиже өсу ретімен шығатындықтан, қайталанған мән міндетті түрде соңғы жазылған мәнмен тең: соны тексеру жеткілікті.",
    cx: "O(n + m) уақыт",
    hints: ["Екі тізім де сұрыпталған: әр тізімнің басынан бір-бірлеп алып отыр.", "Екі көрсеткіш: әр қадамда кіші мәнді алып, оның көрсеткішін ілгерілет.", "i = j = 0\ni < n НЕМЕСЕ j < m болғанда:\n    кішісін ал (бір тізім біткен болса, екіншісінен)\n    соңғы жазылғанға тең болмаса, нәтижеге жаз\nнәтижені шығар"] });

  P({ id: "p-tp-water", pattern: "twoptr", tier: "hard", level: 7, title: "Ең көп су", steps: 300000,
    skins: [
      { title: "Екі қабырға арасындағы су", story: "Түзу бойында n тік қабырға тұр, i-ші қабырғаның биіктігі hᵢ, көрші қабырғалардың арасы 1 метр. Екі қабырғаны таңдасақ, арасына min(hᵢ, hⱼ) · (j − i) су сыяды. Ең көп су сыятын жұптың көлемін тап." },
      { title: "Баннер", story: "Көшеде n бағана бар, i-ші бағананың биіктігі hᵢ, көршілердің арасы 1 метр. Екі бағанаға тартылған баннердің ауданы min(hᵢ, hⱼ) · (j − i). Ең үлкен ауданды тап." },
      { title: "Шатыр", story: "Шатырдың n тірегі бір қатарда тұр, биіктіктері h₁ … hₙ, аралары 1 метр. Екі тірекке керілген шатыр ауданы min(hᵢ, hⱼ) · (j − i). Ең үлкен мүмкін ауданды есепте." },
    ],
    io: ["Бірінші жолда n. Екінші жолда n бүтін сан h₁ … hₙ.", "Бір сан: min(hᵢ, hⱼ) · (j − i) өрнегінің ең үлкен мәні (i < j)."],
    limits: "2 ≤ n ≤ 3000, 0 ≤ hᵢ ≤ 10⁴",
    tests: (r) => {
      const T2 = (h, tag) => ({ in: inp(h.length, h.join(" ")), d: h, tag });
      return [T2([1, 8, 6, 2, 5, 4, 8, 3, 7], "мысал"), T2([1, 1], "мысал"), T2([0, 0, 0], "шекті"), T2([2, 9, 1, 1, 1, 1, 9, 2], "тұзақ"), T2([5, 1, 1, 1, 1, 1, 1, 9, 3], "тұзақ"),
        T2(r.arr(30, 0, 20), "кездейсоқ"), T2(r.arr(700, 0, 10000), "кездейсоқ"), T2(r.arr(3000, 0, 10000), "үлкен")];
    },
    solve: (h) => { let b = 0; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) b = Math.max(b, Math.min(h[i], h[j]) * (j - i)); return outl(b); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> h(n);
    for (int i = 0; i < n; i++) cin >> h[i];
    // <шешім>
    int l = 0, r = n - 1, best = 0;
    while (l < r) {
        int area = min(h[l], h[r]) * (r - l);
        if (area > best) best = area;
        if (h[l] < h[r]) l++;
        else r--;
    }
    cout << best << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] h = new int[n];
        for (int i = 0; i < n; i++) h[i] = sc.nextInt();
        // <шешім>
        int l = 0, r = n - 1, best = 0;
        while (l < r) {
            int area = Math.min(h[l], h[r]) * (r - l);
            if (area > best) best = area;
            if (h[l] < h[r]) l++;
            else r--;
        }
        System.out.println(best);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "taller", kind: "wa", why: "Биік қабырғаны жылжыту: аласасы орнында қалса, кейінгі аудандардың бәрі одан аспайды, ал жақсы жұп жоғалады.", both: [["if (h[l] < h[r]) l++;", "if (h[l] > h[r]) l++;"]] },
      { id: "brute", kind: "tle", why: "Барлық жұпты тексеру: O(n²).",
        body: { cpp: "int best = 0;\nfor (int i = 0; i < n; i++)\n    for (int j = i + 1; j < n; j++) {\n        int area = min(h[i], h[j]) * (j - i);\n        if (area > best) best = area;\n    }\ncout << best << endl;", java: "int best = 0;\nfor (int i = 0; i < n; i++)\n    for (int j = i + 1; j < n; j++) {\n        int area = Math.min(h[i], h[j]) * (j - i);\n        if (area > best) best = area;\n    }\nSystem.out.println(best);" } },
    ],
    idea: "Ең кең жұптан (0, n − 1) бастаймыз. Аудан аласа қабырғамен шектеледі: аласасын орнында қалдырып, екіншісін жақындатсақ, ені азаяды, ал биіктігі одан аспайды. Сондықтан аласа қабырғаны тастап, ішке жылжимыз. Әр қадамда бір қабырға біржола алынып тасталады.",
    cx: "O(n) уақыт",
    hints: ["Ең кең жұптан баста. Енді қай қабырғадан бас тартуға болатынын ойла.", "Екі көрсеткіш: аласа қабырға осы жұптан артық ештеңе бере алмайды.", "l = 0, r = n - 1, best = 0\nl < r болғанда:\n    best = max(best, min(h[l], h[r]) * (r - l))\n    h[l] < h[r] болса l++, әйтпесе r--\nbest-ті шығар"] });

  // ================================================================ 3. Жылжымалы терезе
  P({ id: "p-win-maxk", pattern: "window", tier: "easy", level: 6, title: "k ұзындықтағы ең үлкен қосынды", steps: 300000,
    skins: [
      { title: "k күндік жауын", story: "n күннің әрқайсысында жауын-шашын мөлшері берілген (теріс мән - датчиктің түзетуі). Қатарынан k күндегі ең үлкен жалпы мөлшерді тап." },
      { title: "Ең табысты апта", story: "Кәсіпкердің n күндік пайдасы берілген (шығын болса теріс). Қатарынан k күндік ең үлкен жалпы пайданы тап." },
      { title: "Ойыншының сериясы", story: "Ойыншының n раундтағы ұпай өзгерісі берілген. Қатар келген k раундтың ең үлкен қосындысын тап." },
    ],
    io: ["Бірінші жолда n және k. Екінші жолда n бүтін сан.", "Бір сан: қатар тұрған k элементтің ең үлкен қосындысы."],
    limits: "1 ≤ k ≤ n ≤ 3000, |aᵢ| ≤ 10⁴",
    tests: (r) => {
      const T2 = (a, k, tag) => ({ in: inp(`${a.length} ${k}`, a.join(" ")), d: [a, k], tag });
      return [T2([2, 1, 5, 1, 3, 2], 3, "мысал"), T2([4, -1, 7], 1, "мысал"), T2([r.int(-100, 100)], 1, "шекті"), T2(r.arr(8, -50, -1), 3, "тұзақ"), T2([9, 8, 1, 1, 1], 2, "тұзақ"),
        T2(r.arr(7, -9, 9), 7, "шекті"), T2(r.arr(200, -10000, 10000), r.int(5, 50), "кездейсоқ"), T2(r.arr(3000, -10000, 10000), 1500, "үлкен")];
    },
    solve: ([a, k]) => { let b = -Infinity; for (let i = 0; i + k <= a.length; i++) b = Math.max(b, sum(a.slice(i, i + k))); return outl(b); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    long long cur = 0;
    for (int i = 0; i < k; i++) cur += a[i];
    long long best = cur;
    for (int i = k; i < n; i++) {
        cur += a[i] - a[i - k];
        if (cur > best) best = cur;
    }
    cout << best << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        long cur = 0;
        for (int i = 0; i < k; i++) cur += a[i];
        long best = cur;
        for (int i = k; i < n; i++) {
            cur += a[i] - a[i - k];
            if (cur > best) best = cur;
        }
        System.out.println(best);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "zero", kind: "wa", why: "best = 0 деп бастау: барлық қосынды теріс болса, 0 шығады, ал бірінші терезе мүлде салыстырылмайды.", cpp: [["long long best = cur;", "long long best = 0;"]], java: [["long best = cur;", "long best = 0;"]] },
      { id: "brute", kind: "tle", why: "Әр терезенің қосындысын қайтадан санау: O(n·k).",
        body: { cpp: "long long best = -1000000000000LL;\nfor (int i = 0; i + k <= n; i++) {\n    long long cur = 0;\n    for (int j = i; j < i + k; j++) cur += a[j];\n    if (cur > best) best = cur;\n}\ncout << best << endl;", java: "long best = Long.MIN_VALUE;\nfor (int i = 0; i + k <= n; i++) {\n    long cur = 0;\n    for (int j = i; j < i + k; j++) cur += a[j];\n    if (cur > best) best = cur;\n}\nSystem.out.println(best);" } },
    ],
    idea: "Алғашқы k элементтің қосындысын бір рет санаймыз. Терезе бір қадам оңға жылжығанда, жаңа элемент кіреді, ең ескісі шығады: қосынды бір амалмен жаңарады. Ең жақсы мәнді бірінші терезенің өзінен бастау керек, 0-ден емес.",
    cx: "O(n) уақыт",
    hints: ["Көрші екі терезенің қосындысы бір-бірінен қалай өзгеше?", "Жылжымалы терезе: кірген элементті қос, шыққанын шегер.", "cur = a[0] + … + a[k-1]\nbest = cur\ni = k..n-1:\n    cur += a[i] - a[i-k]\n    best = max(best, cur)\nbest-ті шығар"] });

  P({ id: "p-win-uniq", pattern: "window", tier: "medium", level: 6, title: "Қайталанбайтын ең ұзын үзінді", steps: 300000,
    skins: [
      { title: "Құпиясөздің берік бөлігі", story: "Құпиясөз кіші латын әріптерінен тұрады. Барлық әріптері әртүрлі болатын ең ұзын үзіндінің (қатар тұрған әріптер) ұзындығын тап." },
      { title: "Ойнату тізімі", story: "Ойнату тізіміндегі әндер әріппен белгіленген (бір әріп - бір ән). Бірде-бір ән қайталанбайтын, қатар келген ең ұзын бөліктің ұзындығын тап." },
      { title: "Маршрут", story: "Автобус аялдамалары әріппен белгіленген, жол журналы - әріптер тізбегі. Бір аялдамаға екі рет соқпайтын ең ұзын үздіксіз бөліктің ұзындығын тап." },
    ],
    io: ["Бір жол: кіші латын әріптерінен тұратын s.", "Бір сан: әріптері әртүрлі ең ұзын үзіндінің ұзындығы."],
    limits: "1 ≤ |s| ≤ 3000",
    tests: (r) => {
      const T2 = (s, tag) => ({ in: inp(s), d: s, tag });
      const rs = (n, k) => Array.from({ length: n }, () => String.fromCharCode(97 + r.int(0, k - 1))).join("");
      return [T2("abcabcbb", "мысал"), T2("bbbb", "мысал"), T2(String.fromCharCode(97 + r.int(0, 25)), "шекті"), T2("abba", "тұзақ"), T2("abcade", "тұзақ"), T2("tmmzuxt", "тұзақ"),
        T2("abcdefghijklmnopqrstuvwxyz", "шекті"), T2(rs(60, 5), "кездейсоқ"), T2(rs(800, 26), "кездейсоқ"), T2(rs(3000, 20), "үлкен")];
    },
    solve: (s) => { let b = 0; for (let i = 0; i < s.length; i++) { const seen = new Set(); for (let j = i; j < s.length && !seen.has(s[j]); j++) { seen.add(s[j]); b = Math.max(b, j - i + 1); } } return outl(b); },
    ref: {
      cpp: `#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = s.length();
    // <шешім>
    vector<int> last(26, -1);
    int l = 0, best = 0;
    for (int r = 0; r < n; r++) {
        int c = s[r] - 'a';
        if (last[c] >= l) l = last[c] + 1;
        last[c] = r;
        if (r - l + 1 > best) best = r - l + 1;
    }
    cout << best << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        int n = s.length();
        // <шешім>
        int[] last = new int[26];
        Arrays.fill(last, -1);
        int l = 0, best = 0;
        for (int r = 0; r < n; r++) {
            int c = s.charAt(r) - 'a';
            if (last[c] >= l) l = last[c] + 1;
            last[c] = r;
            if (r - l + 1 > best) best = r - l + 1;
        }
        System.out.println(best);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "reset", kind: "wa", why: "Қайталану кездескенде терезені ағымдағы әріптен қайта бастау (l = r): алдыңғы қайталанбаған бөлік жоғалады.", both: [["if (last[c] >= l) l = last[c] + 1;", "if (last[c] >= l) l = r;"]] },
      { id: "back", kind: "wa", why: "last[c] терезенің ішінде ме, тексермеу: l артқа жылжып, терезеге қайталанған әріп кіреді (мысалы «abba»).", both: [["if (last[c] >= l) l = last[c] + 1;", "if (last[c] >= 0) l = last[c] + 1;"]] },
    ],
    idea: "Терезе [l, r] ішінде әріптер әртүрлі. r-ді оңға жылжытамыз; жаңа әріп терезеде бұрын болса (оның соңғы орны l-ден кіші емес), l-ді сол орыннан кейінге көшіреміз. l тек алға жүреді, сондықтан әр әріп терезеге бір рет кіріп, бір рет шығады.",
    cx: "O(n) уақыт, O(26) жад",
    hints: ["Қайталанбайтын үзіндіні оңға қарай ұзартып көр. Қайталану кездескенде не істеу керек?", "Жылжымалы терезе: әр әріптің соңғы көрінген орнын сақта.", "last[] = -1, l = 0, best = 0\nr = 0..n-1:\n    c = s[r]\n    last[c] >= l болса: l = last[c] + 1\n    last[c] = r\n    best = max(best, r - l + 1)"] });

  P({ id: "p-win-minlen", pattern: "window", tier: "hard", level: 7, title: "Қосындысы S-тен кем емес ең қысқа үзінді", steps: 300000,
    skins: [
      { title: "Жинақ мақсаты", story: "Оқушы n күн бойы күн сайын aᵢ теңге жинады. Қатарынан ең аз неше күнде кемінде S теңге жиналған? Мұндай күндер жоқ болса, 0 шығар." },
      { title: "Энергия жинау", story: "Күн панелі n сағатта әр сағат сайын aᵢ ватт өндірді. Кемінде S ватт өндірілген ең қысқа үздіксіз аралықтың ұзындығын тап. Мүмкін болмаса, 0." },
      { title: "Жүгіру жоспары", story: "Спортшы n күнде aᵢ шақырымнан жүгірді. Қатарынан ең аз неше күнде кемінде S шақырым жүгірген? Мүмкін болмаса, 0 шығар." },
    ],
    io: ["Бірінші жолда n және S. Екінші жолда n оң бүтін сан.", "Бір сан: қосындысы S-тен кем емес ең қысқа үзіндінің ұзындығы, болмаса 0."],
    limits: "1 ≤ n ≤ 3000, 1 ≤ aᵢ ≤ 10⁴, 1 ≤ S ≤ 10⁸",
    tests: (r) => {
      const T2 = (a, S, tag) => ({ in: inp(`${a.length} ${S}`, a.join(" ")), d: [a, S], tag });
      const big = r.arr(3000, 1, 10000);
      return [T2([2, 3, 1, 2, 4, 3], 7, "мысал"), T2([1, 1, 1], 5, "мысал"), T2([r.int(5, 9)], 5, "шекті"), T2([1, 1, 1, 1, 10], 10, "тұзақ"), T2(r.arr(10, 1, 5), 1000, "тұзақ"),
        T2(r.arr(50, 1, 20), r.int(30, 120), "кездейсоқ"), T2(r.arr(900, 1, 10000), r.int(50000, 400000), "кездейсоқ"), T2(big, sum(big) + 1, "үлкен")];
    },
    solve: ([a, S]) => { let b = 0; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; if (s >= S) { if (!b || j - i + 1 < b) b = j - i + 1; break; } } } return outl(b); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    long long S;
    cin >> n >> S;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    long long sum = 0;
    int l = 0, best = n + 1;
    for (int r = 0; r < n; r++) {
        sum += a[r];
        while (sum >= S) {
            if (r - l + 1 < best) best = r - l + 1;
            sum -= a[l];
            l++;
        }
    }
    if (best == n + 1) best = 0;
    cout << best << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long S = sc.nextLong();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        long sum = 0;
        int l = 0, best = n + 1;
        for (int r = 0; r < n; r++) {
            sum += a[r];
            while (sum >= S) {
                if (r - l + 1 < best) best = r - l + 1;
                sum -= a[l];
                l++;
            }
        }
        if (best == n + 1) best = 0;
        System.out.println(best);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "nozero", kind: "wa", why: "Жауап жоқ жағдайды ұмыту: 0 орнына n + 1 шығады.", both: [["if (best == n + 1) best = 0;", ""]] },
      { id: "if", kind: "wa", why: "Терезені while орнына if-пен тарылту: бір қадамда тек бір элемент шығады, ең қысқа терезе табылмай қалады.", both: [["while (sum >= S) {", "if (sum >= S) {"]] },
      { id: "brute", kind: "tle", why: "Әр бастаудан қосындыны қайта жинау: O(n²).",
        body: { cpp: "int best = 0;\nfor (int i = 0; i < n; i++) {\n    long long s = 0;\n    for (int j = i; j < n; j++) {\n        s += a[j];\n        if (s >= S) {\n            if (best == 0 || j - i + 1 < best) best = j - i + 1;\n            break;\n        }\n    }\n}\ncout << best << endl;", java: "int best = 0;\nfor (int i = 0; i < n; i++) {\n    long s = 0;\n    for (int j = i; j < n; j++) {\n        s += a[j];\n        if (s >= S) {\n            if (best == 0 || j - i + 1 < best) best = j - i + 1;\n            break;\n        }\n    }\n}\nSystem.out.println(best);" } },
    ],
    idea: "Барлық сан оң, сондықтан терезе ұзарса қосынды өседі, қысқарса азаяды. r-ді оңға жылжытып, қосынды S-ке жеткен сайын l-ді шарт бұзылғанша (while) оңға жылжытамыз да, ең қысқа ұзындықты жаңартамыз. Әр элемент терезеге бір рет кіріп, бір рет шығады.",
    cx: "O(n) уақыт",
    hints: ["Барлық сан оң: терезені ұзартсаң қосынды өседі, қысқартсаң азаяды.", "Жылжымалы терезе: қосынды жеткен сайын сол жақтан мүмкіндігінше көп қысқарт.", "l = 0, sum = 0, best = ∞\nr = 0..n-1:\n    sum += a[r]\n    sum >= S БОЛҒАНША:\n        best = min(best, r - l + 1)\n        sum -= a[l], l++\nbest = ∞ болса 0 шығар"] });

  // ================================================================ 4. Префикс қосынды
  P({ id: "p-pre-range", pattern: "prefix", tier: "easy", level: 6, title: "Аралық қосындысы", steps: 300000,
    skins: [
      { title: "Күндік табыс", story: "Дүкеннің n күндік табысы белгілі (шығын болса теріс). Есепші q рет сұрайды: l-ші күннен r-ші күнге дейінгі (екеуі де кіреді) жалпы табыс қанша?" },
      { title: "Жол бойындағы бекеттер", story: "Тас жолда n бөлік бар, i-ші бөліктің ұзындығы aᵢ метр. q сұрауға жауап бер: l-ші бөліктен r-ші бөлікке дейінгі (қоса алғанда) жалпы ұзындық қанша?" },
      { title: "Раундтардағы ұпай", story: "Ойыншы n раундта aᵢ ұпайдан алды (айыппұл болса теріс). q сұрау: l-ші раундтан r-ші раундқа дейін барлығы неше ұпай жинады?" },
    ],
    io: ["Бірінші жолда n және q. Екінші жолда n бүтін сан. Келесі q жолдың әрқайсысында l және r.", "q жол: әр сұраудың қосындысы."],
    limits: "1 ≤ n, q ≤ 3000, |aᵢ| ≤ 10⁶, 1 ≤ l ≤ r ≤ n",
    tests: (r) => {
      const T2 = (a, qs, tag) => ({ in: inp(`${a.length} ${qs.length}`, a.join(" "), ...qs.map(([l, rr]) => `${l} ${rr}`)), d: [a, qs], tag });
      const rq = (n, q) => Array.from({ length: q }, () => { const x = r.int(1, n), y = r.int(1, n); return [Math.min(x, y), Math.max(x, y)]; });
      const big = r.arr(3000, 700000, 1000000);
      return [T2([2, 4, -1, 3, 5], [[2, 4], [1, 5], [3, 3]], "мысал"), T2([7], [[1, 1]], "шекті"), T2([5, 6, 7], [[1, 1], [3, 3], [2, 3]], "тұзақ"),
        T2(r.arr(50, -100, 100), rq(50, 20), "кездейсоқ"), T2(r.arr(1000, -1000000, 1000000), rq(1000, 500), "кездейсоқ"),
        T2(big, [[1, 3000], ...rq(3000, 2999).map(([l]) => [1, Math.max(l, 2500)])], "үлкен")];
    },
    solve: ([a, qs]) => { const p = [0]; for (const x of a) p.push(p[p.length - 1] + x); return qs.map(([l, r]) => p[r] - p[l - 1]).join("\n") + "\n"; },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; i++) cin >> a[i];
    // <шешім>
    vector<long long> pre(n + 1, 0);
    for (int i = 1; i <= n; i++) pre[i] = pre[i - 1] + a[i];
    for (int t = 0; t < q; t++) {
        int l, r;
        cin >> l >> r;
        cout << pre[r] - pre[l - 1] << "\\n";
    }
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int q = sc.nextInt();
        int[] a = new int[n + 1];
        for (int i = 1; i <= n; i++) a[i] = sc.nextInt();
        // <шешім>
        long[] pre = new long[n + 1];
        for (int i = 1; i <= n; i++) pre[i] = pre[i - 1] + a[i];
        StringBuilder sb = new StringBuilder();
        for (int t = 0; t < q; t++) {
            int l = sc.nextInt();
            int r = sc.nextInt();
            sb.append(pre[r] - pre[l - 1]).append("\\n");
        }
        System.out.print(sb);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "off", kind: "wa", why: "pre[r] − pre[l] деп жазу: l-ші элементтің өзі қосындыдан шығып қалады.", both: [["pre[r] - pre[l - 1]", "pre[r] - pre[l]"]] },
      { id: "int", kind: "wa", why: "Префиксті int-те сақтау: 3000 · 10⁶ int-ке сыймайды (Java-да сан айналып кетеді, C++-та бұл анықталмаған әрекет).", cpp: [["vector<long long> pre(n + 1, 0);", "vector<int> pre(n + 1, 0);"]], java: [["long[] pre = new long[n + 1];", "int[] pre = new int[n + 1];"]] },
      { id: "brute", kind: "tle", why: "Әр сұрауда аралықты циклмен қосу: O(n·q).",
        body: { cpp: "for (int t = 0; t < q; t++) {\n    int l, r;\n    cin >> l >> r;\n    long long s = 0;\n    for (int i = l; i <= r; i++) s += a[i];\n    cout << s << \"\\n\";\n}", java: "StringBuilder sb = new StringBuilder();\nfor (int t = 0; t < q; t++) {\n    int l = sc.nextInt();\n    int r = sc.nextInt();\n    long s = 0;\n    for (int i = l; i <= r; i++) s += a[i];\n    sb.append(s).append(\"\\n\");\n}\nSystem.out.print(sb);" } },
    ],
    idea: "pre[i] - алғашқы i элементтің қосындысы, pre[0] = 0. Сонда [l, r] қосындысы = pre[r] − pre[l − 1]: алдымен r-ге дейінгінің бәрін аламыз, сосын l-ге дейінгіні (l-сіз) шегереміз. Дайындық бір рет O(n), әр сұрау O(1). Қосынды 3·10⁹-ға жетуі мүмкін, сондықтан long.",
    cx: "O(n + q) уақыт",
    hints: ["Әр сұрауда қайта қоспай, бір рет дайындық жасауға бола ма?", "Префикс қосынды: pre[i] = a₁ + … + aᵢ.", "pre[0] = 0\ni = 1..n: pre[i] = pre[i-1] + a[i]\nәр (l, r) үшін: pre[r] - pre[l-1] шығар\n(қосынды үлкен: long қолдан)"] });

  P({ id: "p-pre-countk", pattern: "prefix", tier: "medium", level: 7, title: "Қосындысы k болатын үзінділер", steps: 400000,
    skins: [
      { title: "Теңгерімді кезеңдер", story: "Компанияның n айлық пайдасы берілген (шығын теріс, нөл болуы мүмкін). Қатар келген айлардың неше кезеңінде жалпы пайда дәл k болды?" },
      { title: "Биіктік өзгерісі", story: "Таудағы жолдың n бөлігінде биіктік aᵢ метрге өзгереді (түсу теріс). Неше үздіксіз бөлікте жалпы өзгеріс дәл k метр?" },
      { title: "Ұпай тізбегі", story: "Ойында n раундтың ұпайы берілген (теріс болуы мүмкін). Қатар келген раундтардың неше тізбегінде ұпай қосындысы дәл k?" },
    ],
    io: ["Бірінші жолда n және k. Екінші жолда n бүтін сан.", "Бір сан: қосындысы дәл k болатын үзінділер (қатар тұрған бос емес бөліктер) саны."],
    limits: "1 ≤ n ≤ 3000, |aᵢ| ≤ 100, |k| ≤ 10⁵",
    tests: (r) => {
      const T2 = (a, k, tag) => ({ in: inp(`${a.length} ${k}`, a.join(" ")), d: [a, k], tag });
      const k0 = r.int(3, 9);
      return [T2([1, 2, 3, -2, 2], 3, "мысал"), T2([1, 1, 1], 2, "мысал"), T2([k0], k0, "шекті"), T2([k0, 0, 0, -1, 1], k0, "тұзақ"), T2([2, -2, 2, -2], 0, "тұзақ"),
        T2(r.arr(50, -5, 5), r.int(-4, 4), "кездейсоқ"), T2(r.arr(800, -100, 100), r.int(-50, 50), "кездейсоқ"), T2(r.arr(3000, -3, 3), r.int(-3, 3), "үлкен")];
    },
    solve: ([a, k]) => { let c = 0; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; if (s === k) c++; } } return outl(c); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
#include <map>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    map<int, int> cnt;
    cnt[0] = 1;
    int pre = 0;
    long long ans = 0;
    for (int i = 0; i < n; i++) {
        pre += a[i];
        ans += cnt[pre - k];
        cnt[pre]++;
    }
    cout << ans << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        HashMap<Integer, Integer> cnt = new HashMap<>();
        cnt.put(0, 1);
        int pre = 0;
        long ans = 0;
        for (int i = 0; i < n; i++) {
            pre += a[i];
            ans += cnt.getOrDefault(pre - k, 0);
            cnt.put(pre, cnt.getOrDefault(pre, 0) + 1);
        }
        System.out.println(ans);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "nozero", kind: "wa", why: "cnt[0] = 1 (бос префикс) ұмыту: массивтің басынан басталатын үзінділер саналмайды.", cpp: [["cnt[0] = 1;", ""]], java: [["cnt.put(0, 1);", ""]] },
      { id: "window", kind: "wa", why: "Жылжымалы терезені қолдану: ол тек оң сандарда жарайды, ал мұнда теріс сандар мен нөлдер бар.",
        body: { cpp: "long long ans = 0;\nint l = 0, s = 0;\nfor (int r = 0; r < n; r++) {\n    s += a[r];\n    while (s > k && l <= r) {\n        s -= a[l];\n        l++;\n    }\n    if (s == k) ans++;\n}\ncout << ans << endl;", java: "long ans = 0;\nint l = 0, s = 0;\nfor (int r = 0; r < n; r++) {\n    s += a[r];\n    while (s > k && l <= r) {\n        s -= a[l];\n        l++;\n    }\n    if (s == k) ans++;\n}\nSystem.out.println(ans);" } },
      { id: "brute", kind: "tle", why: "Барлық үзіндіні тексеру: O(n²).",
        body: { cpp: "long long ans = 0;\nfor (int i = 0; i < n; i++) {\n    int s = 0;\n    for (int j = i; j < n; j++) {\n        s += a[j];\n        if (s == k) ans++;\n    }\n}\ncout << ans << endl;", java: "long ans = 0;\nfor (int i = 0; i < n; i++) {\n    int s = 0;\n    for (int j = i; j < n; j++) {\n        s += a[j];\n        if (s == k) ans++;\n    }\n}\nSystem.out.println(ans);" } },
    ],
    idea: "Үзінді (i, j] қосындысы = pre[j] − pre[i]. Ол k болуы үшін pre[i] = pre[j] − k керек. Солдан оңға жүріп, бұрын неше префикс pre[j] − k мәнін бергенін кестеден аламыз. Бос префикс (0) басында бір рет бар деп есептеледі. Теріс сандар болғандықтан терезе жарамайды.",
    cx: "O(n log n) (map) не орташа O(n) (HashMap)",
    hints: ["Үзіндінің қосындысын екі префикстің айырмасы ретінде жаз.", "Префикс қосынды + жиілік кестесі: «pre − k бұрын неше рет болды?»", "cnt = {0: 1}, pre = 0, ans = 0\nәр x үшін:\n    pre += x\n    ans += cnt[pre - k]\n    cnt[pre]++\nans-ты шығар"] });

  P({ id: "p-pre-rect", pattern: "prefix", tier: "hard", level: 7, title: "Тікбұрыш қосындысы", steps: 600000,
    skins: [
      { title: "Егістік өнімі", story: "Егістік n × m учаскеге бөлінген, әр учаскенің өнімі белгілі. q сұрау: (r₁, c₁) мен (r₂, c₂) бұрыштары бар тікбұрыштағы жалпы өнім қанша?" },
      { title: "Сурет жарықтығы", story: "Сұр сурет n × m пиксельден тұрады, әр пиксельдің жарықтығы 0-ден 1000-ға дейін. q сұрау: берілген тікбұрышты аймақтағы жарықтықтардың қосындысын тап." },
      { title: "Қала картасы", story: "Қала n × m кварталға бөлінген, әр кварталдың тұрғын саны белгілі. q сұрауға жауап бер: (r₁, c₁)–(r₂, c₂) тікбұрышында неше адам тұрады?" },
    ],
    io: ["Бірінші жолда n, m, q. Келесі n жолда m-нен сан. Сосын q жолда r₁ c₁ r₂ c₂.", "q жол: әр тікбұрыштың қосындысы."],
    limits: "1 ≤ n, m ≤ 60, 1 ≤ q ≤ 3000, 0 ≤ мән ≤ 1000, 1 ≤ r₁ ≤ r₂ ≤ n, 1 ≤ c₁ ≤ c₂ ≤ m",
    tests: (r) => {
      const T2 = (g, qs, tag) => ({ in: inp(`${g.length} ${g[0].length} ${qs.length}`, ...g.map((row) => row.join(" ")), ...qs.map((x) => x.join(" "))), d: [g, qs], tag });
      const grid = (n, m) => Array.from({ length: n }, () => r.arr(m, 0, 1000));
      const rq = (n, m, q) => Array.from({ length: q }, () => { const a = r.int(1, n), b = r.int(1, n), c = r.int(1, m), d = r.int(1, m); return [Math.min(a, b), Math.min(c, d), Math.max(a, b), Math.max(c, d)]; });
      return [T2([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[1, 1, 2, 2], [2, 2, 3, 3], [1, 1, 3, 3]], "мысал"), T2([[r.int(0, 1000)]], [[1, 1, 1, 1]], "шекті"),
        T2([[1, 1, 1], [1, 1, 1], [1, 1, 1]], [[2, 2, 3, 3], [2, 1, 2, 3], [1, 2, 3, 2]], "тұзақ"), T2(grid(5, 7), rq(5, 7, 30), "кездейсоқ"), T2(grid(30, 20), rq(30, 20, 300), "кездейсоқ"),
        T2(grid(60, 60), Array.from({ length: 3000 }, () => [r.int(1, 10), r.int(1, 10), r.int(50, 60), r.int(50, 60)]), "үлкен")];
    },
    solve: ([g, qs]) => qs.map(([a, b, c, d]) => { let s = 0; for (let i = a - 1; i < c; i++) for (let j = b - 1; j < d; j++) s += g[i][j]; return s; }).join("\n") + "\n",
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m, q;
    cin >> n >> m >> q;
    vector<vector<int>> g(n + 1, vector<int>(m + 1, 0));
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) cin >> g[i][j];
    // <шешім>
    vector<vector<long long>> P(n + 1, vector<long long>(m + 1, 0));
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++)
            P[i][j] = g[i][j] + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];
    for (int t = 0; t < q; t++) {
        int r1, c1, r2, c2;
        cin >> r1 >> c1 >> r2 >> c2;
        cout << P[r2][c2] - P[r1 - 1][c2] - P[r2][c1 - 1] + P[r1 - 1][c1 - 1] << "\\n";
    }
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int m = sc.nextInt();
        int q = sc.nextInt();
        int[][] g = new int[n + 1][m + 1];
        for (int i = 1; i <= n; i++)
            for (int j = 1; j <= m; j++) g[i][j] = sc.nextInt();
        // <шешім>
        long[][] P = new long[n + 1][m + 1];
        for (int i = 1; i <= n; i++)
            for (int j = 1; j <= m; j++)
                P[i][j] = g[i][j] + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];
        StringBuilder sb = new StringBuilder();
        for (int t = 0; t < q; t++) {
            int r1 = sc.nextInt();
            int c1 = sc.nextInt();
            int r2 = sc.nextInt();
            int c2 = sc.nextInt();
            sb.append(P[r2][c2] - P[r1 - 1][c2] - P[r2][c1 - 1] + P[r1 - 1][c1 - 1]).append("\\n");
        }
        System.out.print(sb);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "noadd", kind: "wa", why: "Екі рет шегерілген бұрышты (P[r₁−1][c₁−1]) қайта қоспау.", both: [["P[r2][c2] - P[r1 - 1][c2] - P[r2][c1 - 1] + P[r1 - 1][c1 - 1]", "P[r2][c2] - P[r1 - 1][c2] - P[r2][c1 - 1]"]] },
      { id: "build", kind: "wa", why: "Префиксті құрғанда қиылысты шегермеу: P[i−1][j−1] екі рет саналады.", both: [["P[i][j] = g[i][j] + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];", "P[i][j] = g[i][j] + P[i - 1][j] + P[i][j - 1];"]] },
      { id: "brute", kind: "tle", why: "Әр сұрауда тікбұрышты екі циклмен қосу: O(q·n·m).",
        body: { cpp: "for (int t = 0; t < q; t++) {\n    int r1, c1, r2, c2;\n    cin >> r1 >> c1 >> r2 >> c2;\n    long long s = 0;\n    for (int i = r1; i <= r2; i++)\n        for (int j = c1; j <= c2; j++) s += g[i][j];\n    cout << s << \"\\n\";\n}", java: "StringBuilder sb = new StringBuilder();\nfor (int t = 0; t < q; t++) {\n    int r1 = sc.nextInt();\n    int c1 = sc.nextInt();\n    int r2 = sc.nextInt();\n    int c2 = sc.nextInt();\n    long s = 0;\n    for (int i = r1; i <= r2; i++)\n        for (int j = c1; j <= c2; j++) s += g[i][j];\n    sb.append(s).append(\"\\n\");\n}\nSystem.out.print(sb);" } },
    ],
    idea: "P[i][j] - (1, 1)-ден (i, j)-ге дейінгі тікбұрыштың қосындысы. Құрғанда жоғарғы мен сол жақты қосып, екі рет саналған бұрышты шегереміз. Сұрауда үлкен тікбұрыштан жоғарғы және сол жақ жолақтарды алып тастаймыз да, екі рет алынған бұрышты қайта қосамыз (қосу-шегеру принципі).",
    cx: "Дайындық O(n·m), әр сұрау O(1)",
    hints: ["Бір өлшемді префикс қосындыны екі өлшемге қалай кеңейтуге болады?", "2D префикс: P[i][j] = сол жақ жоғарғы бұрыштан (i, j)-ге дейінгі қосынды.", "P[i][j] = g[i][j] + P[i-1][j] + P[i][j-1] - P[i-1][j-1]\nжауап = P[r2][c2] - P[r1-1][c2] - P[r2][c1-1] + P[r1-1][c1-1]"] });

  // ================================================================ 5. Екілік іздеу
  P({ id: "p-bs-first", pattern: "bsearch", tier: "easy", level: 6, title: "Бірінші кездесу орны", steps: 1200000,
    skins: [
      { title: "Кезектегі нөмір", story: "Электрондық кезектегі n билеттің нөмірі өсу ретімен тізілген (бір нөмір бірнеше рет кездесуі мүмкін). q сұрау: x нөмірі тізімде алғаш рет нешінші орында тұр?" },
      { title: "Емтихан нәтижелері", story: "n студенттің ұпайы өсу ретімен сұрыпталған. q сұрауға жауап бер: дәл x ұпай алған студенттердің ең біріншісі тізімде нешінші орында?" },
      { title: "Уақыт белгілері", story: "Сервер журналындағы n жазбаның уақыты кемімейтін ретпен берілген. q сұрау: дәл x секундта жасалған жазбаның біріншісі нешінші?" },
    ],
    io: ["Бірінші жолда n және q. Екінші жолда кемімейтін ретпен n сан. Келесі q жолда бір-бір x.", "q жол: x алғаш кездесетін орын (1-ден бастап), жоқ болса -1."],
    limits: "1 ≤ n, q ≤ 3000, |aᵢ|, |x| ≤ 10⁹",
    tests: (r) => {
      const T2 = (a, qs, tag) => { a = a.slice().sort((x, y) => x - y); return { in: inp(`${a.length} ${qs.length}`, a.join(" "), ...qs), d: [a, qs], tag }; };
      const dup = Array(r.int(5, 20)).fill(7).concat([1, 2, 3, 9, 9, 12]);
      const big = r.arr(3000, 1, 999999000);
      return [T2([2, 4, 4, 4, 8], [4, 5, 8], "мысал"), T2([5], [5, 6, 4], "шекті"), T2(dup, [7, 9, 1, 12, 13, 0], "тұзақ"),
        T2(r.arr(40, 1, 10), r.arr(20, 0, 11), "кездейсоқ"), T2(r.arr(1000, -1000000000, 1000000000), r.arr(300, -1000000000, 1000000000), "кездейсоқ"),
        T2(big, Array.from({ length: 3000 }, (_, i) => 1000000000 - i), "үлкен")];
    },
    solve: ([a, qs]) => qs.map((x) => { const i = a.indexOf(x); return i < 0 ? -1 : i + 1; }).join("\n") + "\n",
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    for (int t = 0; t < q; t++) {
        int x;
        cin >> x;
        int lo = 0, hi = n;
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (a[mid] < x) lo = mid + 1;
            else hi = mid;
        }
        if (lo < n && a[lo] == x) cout << lo + 1 << "\\n";
        else cout << -1 << "\\n";
    }
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int q = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        StringBuilder sb = new StringBuilder();
        for (int t = 0; t < q; t++) {
            int x = sc.nextInt();
            int lo = 0, hi = n;
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                if (a[mid] < x) lo = mid + 1;
                else hi = mid;
            }
            if (lo < n && a[lo] == x) sb.append(lo + 1).append("\\n");
            else sb.append(-1).append("\\n");
        }
        System.out.print(sb);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "any", kind: "wa", why: "Классикалық екілік іздеу x-ті тапқан бойда тоқтайды: тең элементтер көп болса, бірінші емес, кез келгені шығады.",
        both: [["int lo = 0, hi = n;\nwhile (lo < hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid;\n}", "int lo = 0, hi = n - 1, pos = -1;\nwhile (lo <= hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] == x) {\n        pos = mid;\n        break;\n    }\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid - 1;\n}\nif (pos >= 0) lo = pos;\nelse lo = n;"]] },
      { id: "brute", kind: "tle", why: "Әр сұрауда массивті басынан сызықты қарау: O(n·q).",
        both: [["int lo = 0, hi = n;\nwhile (lo < hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid;\n}", "int lo = 0;\nwhile (lo < n && a[lo] < x) lo++;"]] },
    ],
    idea: "[lo, hi) аралығында «a[i] ≥ x болатын бірінші i»-ді іздейміз. a[mid] < x болса, жауап mid-тен оңда; әйтпесе mid-тің өзі жауап болуы мүмкін, сондықтан hi = mid (mid − 1 емес). Соңында lo - x-тен кіші емес бірінші орын; a[lo] = x болса, бұл - бірінші кездесу.",
    cx: "Әр сұрау O(log n)",
    hints: ["Массив сұрыпталған және сұрау көп: әр сұрауға сызықты іздеу тым баяу.", "Екілік іздеу, бірақ x-ті тапқанда тоқтама: сол жаққа қарай іздей бер.", "lo = 0, hi = n\nlo < hi болғанда:\n    mid = (lo + hi) / 2\n    a[mid] < x болса lo = mid + 1, әйтпесе hi = mid\nlo < n және a[lo] == x болса lo + 1, әйтпесе -1"] });

  P({ id: "p-bs-cut", pattern: "bsearch", tier: "medium", level: 7, title: "Ағаш кесу", steps: 1500000,
    skins: [
      { title: "Ағаш кесуші", story: "Орманшыға M метр ағаш керек. Ол араны H биіктікке қояды да, барлық ағашты сол биіктіктен кеседі: hᵢ > H болса, hᵢ − H метр алады. Кемінде M метр алу үшін H-ты ең көп неге тең етуге болады?" },
      { title: "Шөп шабу", story: "Шалғында n бау шөп бар, биіктіктері hᵢ. Машинаның пышағы H биіктікке қойылса, әр баудан hᵢ − H (оң болса) шабылады. Кемінде M шөп жинау үшін ең үлкен H-ты тап." },
      { title: "Мұз кесу", story: "Өзенде n мұз бағанасы бар, биіктіктері hᵢ. H деңгейінен жоғары бөліктің бәрі кесіліп алынады. Кемінде M өлшем мұз алу үшін H-тың ең үлкен мәні қандай?" },
    ],
    io: ["Бірінші жолда n және M. Екінші жолда n бүтін сан h₁ … hₙ.", "Бір сан: Σ max(0, hᵢ − H) ≥ M болатын ең үлкен бүтін H (0 ≤ H)."],
    limits: "1 ≤ n ≤ 3000, 1 ≤ hᵢ ≤ 10⁶, 1 ≤ M ≤ Σhᵢ",
    tests: (r) => {
      const f = (h, H) => h.reduce((s, x) => s + Math.max(0, x - H), 0);
      const T2 = (h, M, tag) => ({ in: inp(`${h.length} ${M}`, h.join(" ")), d: [h, M], tag });
      const ex = (h) => { const H = r.int(0, Math.max(...h) - 1); return f(h, H); };
      const h1 = r.arr(8, 10, 60), h2 = r.arr(900, 1, 1000000), h3 = r.arr(3000, 1, 1000000);
      return [T2([20, 15, 10, 17], 7, "мысал"), T2([4, 42, 40, 26, 46], 20, "мысал"), T2([r.int(1, 1000000)], 1, "шекті"), T2([5, 5, 5], 15, "шекті"), T2(h1, ex(h1), "тұзақ"),
        T2(r.arr(50, 1, 100), r.int(1, 200), "кездейсоқ"), T2(h2, ex(h2), "тұзақ"), T2(h3, sum(h3) - r.int(0, 1000), "үлкен")];
    },
    solve: ([h, M]) => { const f = (H) => h.reduce((s, x) => s + Math.max(0, x - H), 0); let lo = 0, hi = Math.max(...h); while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (f(mid) >= M) lo = mid; else hi = mid - 1; } return outl(lo); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    long long M;
    cin >> n >> M;
    vector<int> h(n);
    for (int i = 0; i < n; i++) cin >> h[i];
    // <шешім>
    int lo = 0, hi = 0;
    for (int i = 0; i < n; i++)
        if (h[i] > hi) hi = h[i];
    while (lo < hi) {
        int mid = (lo + hi + 1) / 2;
        long long got = 0;
        for (int i = 0; i < n; i++)
            if (h[i] > mid) got += h[i] - mid;
        if (got >= M) lo = mid;
        else hi = mid - 1;
    }
    cout << lo << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long M = sc.nextLong();
        int[] h = new int[n];
        for (int i = 0; i < n; i++) h[i] = sc.nextInt();
        // <шешім>
        int lo = 0, hi = 0;
        for (int i = 0; i < n; i++)
            if (h[i] > hi) hi = h[i];
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            long got = 0;
            for (int i = 0; i < n; i++)
                if (h[i] > mid) got += h[i] - mid;
            if (got >= M) lo = mid;
            else hi = mid - 1;
        }
        System.out.println(lo);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "strict", kind: "wa", why: "«Кемінде M» шартын > M деп жазу: дәл M шыққан биіктік жарамсыз саналып, жауап кішірейеді.", both: [["if (got >= M) lo = mid;", "if (got > M) lo = mid;"]] },
      { id: "loop", kind: "tle", why: "mid = (lo + hi) / 2 деп төмен дөңгелектеу: lo = mid болғанда аралық тарылмайды, цикл шексіз айналады.", both: [["int mid = (lo + hi + 1) / 2;", "int mid = (lo + hi) / 2;"]] },
      { id: "brute", kind: "tle", why: "H-ты ең үлкен биіктіктен бастап бір-бірлеп азайту: O(max h · n).",
        both: [["while (lo < hi) {\n    int mid = (lo + hi + 1) / 2;", "while (lo < hi) {\n    int mid = hi;"], ["else hi = mid - 1;", "else hi--;"]] },
    ],
    idea: "H өскен сайын алынатын ағаш азаяды: бұл монотонды. Сондықтан жауапты екілік іздеумен табамыз: «осы H жарай ма?» деген тексеру O(n). lo - әрқашан жарайтын биіктік, сондықтан mid-ті жоғары дөңгелектейміз ((lo + hi + 1) / 2), әйтпесе lo = mid болғанда цикл тоқтамайды.",
    cx: "O(n log max h)",
    hints: ["H үлкейген сайын алынатын ағаш қалай өзгереді?", "Жауап бойынша екілік іздеу: «осы H-та кемінде M шыға ма?» деп тексер.", "lo = 0, hi = max(h)\nlo < hi болғанда:\n    mid = (lo + hi + 1) / 2     ← жоғары дөңгелекте!\n    got = Σ max(0, h[i] - mid)\n    got >= M болса lo = mid, әйтпесе hi = mid - 1\nlo-ны шығар"] });

  P({ id: "p-bs-ship", pattern: "bsearch", tier: "hard", level: 7, title: "Жүкті k күнде тасу", steps: 1500000,
    skins: [
      { title: "Жүк кемесі", story: "Айлақта n жүк кезекпен тұр, салмақтары wᵢ. Кеме күн сайын кезектің басынан бірнеше жүкті (ретін бұзбай) тиейді, жалпы салмақ сыйымдылықтан аспауы керек. Барлық жүкті k күнде тасу үшін ең аз сыйымдылық қандай?" },
      { title: "Кітап сөрелері", story: "n кітап бір қатарда тұр, қалыңдықтары wᵢ. Оларды ретін бұзбай k сөреге бөлу керек. Сөренің ені бірдей. Ең аз мүмкін енді тап." },
      { title: "Есептерді күнге бөлу", story: "Студентке n есепті берілген ретпен k күнде шығару керек, i-ші есепке wᵢ минут кетеді. Бір күнгі жүктеме ең көп болатын күннің уақыты мүмкіндігінше аз болсын. Сол уақытты тап." },
    ],
    io: ["Бірінші жолда n және k. Екінші жолда n бүтін сан w₁ … wₙ.", "Бір сан: тізбекті k-дан аспайтын үздіксіз топқа бөлгенде, ең ауыр топтың ең аз мүмкін салмағы."],
    limits: "1 ≤ k ≤ n ≤ 2000, 1 ≤ wᵢ ≤ 10⁴",
    tests: (r) => {
      const T2 = (w, k, tag) => ({ in: inp(`${w.length} ${k}`, w.join(" ")), d: [w, k], tag });
      const w1 = r.arr(6, 1, 9).concat([r.int(500, 900)]);
      return [T2([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5, "мысал"), T2([3, 2, 2, 4, 1, 4], 3, "мысал"), T2([r.int(1, 10000)], 1, "шекті"), T2(w1, w1.length, "тұзақ"), T2([9, 1, 1, 1], 4, "тұзақ"),
        T2(r.arr(40, 1, 50), r.int(1, 10), "кездейсоқ"), T2(r.arr(700, 1, 10000), r.int(5, 100), "кездейсоқ"), T2(r.arr(2000, 1, 10000), r.int(1, 3), "үлкен")];
    },
    solve: ([w, k]) => { const ok = (C) => { let d = 1, c = 0; for (const x of w) { if (x > C) return false; if (c + x > C) { d++; c = 0; } c += x; } return d <= k; }; let lo = 1, hi = sum(w); while (lo < hi) { const m = Math.floor((lo + hi) / 2); if (ok(m)) hi = m; else lo = m + 1; } return outl(lo); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> w(n);
    for (int i = 0; i < n; i++) cin >> w[i];
    // <шешім>
    long long lo = 0, hi = 0;
    for (int i = 0; i < n; i++) {
        if (w[i] > lo) lo = w[i];
        hi += w[i];
    }
    while (lo < hi) {
        long long mid = (lo + hi) / 2;
        int days = 1;
        long long cur = 0;
        for (int i = 0; i < n; i++) {
            if (cur + w[i] > mid) {
                days++;
                cur = 0;
            }
            cur += w[i];
        }
        if (days <= k) hi = mid;
        else lo = mid + 1;
    }
    cout << lo << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] w = new int[n];
        for (int i = 0; i < n; i++) w[i] = sc.nextInt();
        // <шешім>
        long lo = 0, hi = 0;
        for (int i = 0; i < n; i++) {
            if (w[i] > lo) lo = w[i];
            hi += w[i];
        }
        while (lo < hi) {
            long mid = (lo + hi) / 2;
            int days = 1;
            long cur = 0;
            for (int i = 0; i < n; i++) {
                if (cur + w[i] > mid) {
                    days++;
                    cur = 0;
                }
                cur += w[i];
            }
            if (days <= k) hi = mid;
            else lo = mid + 1;
        }
        System.out.println(lo);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "lo", kind: "wa", why: "Төменгі шекараны ең ауыр жүктен бастамау: тексеру бір жүктің өзі сыймайтынын байқамайды, жауап тым кіші шығады.", both: [["if (w[i] > lo) lo = w[i];", ""]] },
      { id: "brute", kind: "tle", why: "Сыйымдылықты ең ауыр жүктен бастап бір-бірлеп арттыру: O(Σw · n).",
        cpp: [["long long mid = (lo + hi) / 2;", "long long mid = lo;"]], java: [["long mid = (lo + hi) / 2;", "long mid = lo;"]] },
    ],
    idea: "Сыйымдылық C жарайтын болса, C + 1 де жарайды: монотонды. Тексеру ашкөз: жүктерді ретімен тиеп, сыймай қалғанда жаңа күн бастаймыз. Төменгі шекара - ең ауыр жүк (одан аз болса, ол мүлде сыймайды), жоғарғысы - барлық салмақтың қосындысы (бір күнде).",
    cx: "O(n log Σw)",
    hints: ["Сыйымдылық берілсе, күн санын қалай тез есептейсің?", "Жауап бойынша екілік іздеу: C жарайды ⇒ C + 1 де жарайды.", "lo = max(w), hi = sum(w)\nlo < hi болғанда:\n    mid = (lo + hi) / 2\n    ашкөз тие: сыймаса жаңа күн\n    күн <= k болса hi = mid, әйтпесе lo = mid + 1\nlo-ны шығар"] });

  // ================================================================ 6. Стек
  P({ id: "p-st-brackets", pattern: "stack", tier: "easy", level: 6, title: "Жақшалар тепе-теңдігі", steps: 400000,
    skins: [
      { title: "Код редакторы", story: "Код редакторы жақшалардың дұрыс жабылғанын тексереді. Әр жол тек ( ) [ ] { } таңбаларынан тұрады. Әр жол үшін жақшалар дұрыс орналасса YES, әйтпесе NO шығар." },
      { title: "Формула тексеру", story: "Математика тапсырмасындағы формулалардан тек жақшалар қалдырылды. Әр формула үшін әр ашылған жақша өз түріндегі жақшамен, дұрыс ретпен жабылса YES, әйтпесе NO." },
      { title: "Құжат белгілері", story: "Мәтіндік құжатта бөлімдер ( ), [ ], { } белгілерімен ашылып-жабылады. Әр құжат үшін белгілер дұрыс кірістірілсе YES, әйтпесе NO шығар." },
    ],
    io: ["Бірінші жолда t. Келесі t жолдың әрқайсысында бос емес жол s.", "t жол: YES не NO."],
    limits: "1 ≤ t ≤ 50, 1 ≤ |s| ≤ 3000",
    tests: (r) => {
      const T2 = (ss, tag) => ({ in: inp(ss.length, ...ss), d: ss, tag });
      const good = (n) => { const st = [], out = []; const P2 = { "(": ")", "[": "]", "{": "}" }; while (out.length < n) { if (st.length && (r.chance(0.45) || out.length + st.length >= n)) out.push(P2[st.pop()]); else { const c = r.pick(["(", "[", "{"]); st.push(c); out.push(c); } } while (st.length) out.push(P2[st.pop()]); return out.join(""); };
      const flip = (s) => { const i = r.int(0, s.length - 1); const c = s[i]; const o = r.pick("()[]{}".split("").filter((x) => x !== c)); return s.slice(0, i) + o + s.slice(i + 1); };
      return [T2(["([]){}", "(]", "(("], "мысал"), T2(["([)]", "{[}]", "(()"], "тұзақ"), T2([")(", "]", "{}"], "шекті"),
        T2(Array.from({ length: 20 }, (_, i) => (i % 2 ? good(r.int(2, 30)) : flip(good(r.int(2, 30))))), "кездейсоқ"), T2([good(2000), flip(good(2000)), good(2000) + "("], "үлкен")];
    },
    solve: (ss) => ss.map((s) => { const st = [], M = { ")": "(", "]": "[", "}": "{" }; for (const c of s) { if ("([{".includes(c)) st.push(c); else if (!st.length || st.pop() !== M[c]) return "NO"; } return st.length ? "NO" : "YES"; }).join("\n") + "\n",
    ref: {
      cpp: `#include <iostream>
#include <string>
#include <stack>
using namespace std;

int main() {
    int t;
    cin >> t;
    // <шешім>
    for (int q = 0; q < t; q++) {
        string s;
        cin >> s;
        stack<char> st;
        bool ok = true;
        for (int i = 0; i < (int) s.length(); i++) {
            char c = s[i];
            if (c == '(' || c == '[' || c == '{') st.push(c);
            else {
                char need = c == ')' ? '(' : c == ']' ? '[' : '{';
                if (st.empty() || st.top() != need) {
                    ok = false;
                    break;
                }
                st.pop();
            }
        }
        if (!st.empty()) ok = false;
        cout << (ok ? "YES" : "NO") << "\\n";
    }
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int t = sc.nextInt();
        // <шешім>
        StringBuilder sb = new StringBuilder();
        for (int q = 0; q < t; q++) {
            String s = sc.next();
            ArrayDeque<Character> st = new ArrayDeque<>();
            boolean ok = true;
            for (int i = 0; i < s.length(); i++) {
                char c = s.charAt(i);
                if (c == '(' || c == '[' || c == '{') st.push(c);
                else {
                    char need = c == ')' ? '(' : c == ']' ? '[' : '{';
                    if (st.isEmpty() || st.peek() != need) {
                        ok = false;
                        break;
                    }
                    st.pop();
                }
            }
            if (!st.isEmpty()) ok = false;
            sb.append(ok ? "YES" : "NO").append("\\n");
        }
        System.out.print(sb);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "counter", kind: "wa", why: "Бір санауышпен тек ашылған-жабылған санын тексеру: жақшаның түрі мен реті ескерілмейді («([)]» өтіп кетеді).",
        cpp: [["stack<char> st;", "int depth = 0;"], ["if (c == '(' || c == '[' || c == '{') st.push(c);", "if (c == '(' || c == '[' || c == '{') depth++;"], ["if (st.empty() || st.top() != need) {", "if (depth == 0) {"], ["st.pop();", "depth--;"], ["if (!st.empty()) ok = false;", "if (depth != 0) ok = false;"]],
        java: [["ArrayDeque<Character> st = new ArrayDeque<>();", "int depth = 0;"], ["if (c == '(' || c == '[' || c == '{') st.push(c);", "if (c == '(' || c == '[' || c == '{') depth++;"], ["if (st.isEmpty() || st.peek() != need) {", "if (depth == 0) {"], ["st.pop();", "depth--;"], ["if (!st.isEmpty()) ok = false;", "if (depth != 0) ok = false;"]] },
      { id: "noend", kind: "wa", why: "Соңында стектің бос екенін тексермеу: «((» сияқты жабылмаған жақшалар YES береді.", cpp: [["if (!st.empty()) ok = false;", ""]], java: [["if (!st.isEmpty()) ok = false;", ""]] },
    ],
    idea: "Ашылған жақшаларды стекке саламыз. Жабылатын жақша келгенде, ол стектің төбесіндегі (соңғы ашылған) жақшамен бір түрлі болуы керек. Соңында стек бос болуы шарт: әйтпесе бір жақша жабылмай қалды.",
    cx: "O(|s|) уақыт",
    hints: ["Жабылатын жақша қай жақшаны жабуы керек? Ең соңғы ашылғанын.", "Стек: «соңғы кірген - бірінші шығады».", "әр c үшін:\n    ашылатын болса: стекке сал\n    жабылатын болса: стек бос не төбесі сәйкес емес → NO, әйтпесе pop\nсоңында стек бос емес → NO"] });

  P({ id: "p-st-nge", pattern: "stack", tier: "medium", level: 6, title: "Келесі үлкен элемент", steps: 400000,
    skins: [
      { title: "Жылы күнді күту", story: "n күннің температурасы берілген. Әр күн үшін одан кейін келетін, қатаң жылырақ ең жақын күннің температурасын шығар. Ондай күн болмаса -1." },
      { title: "Акция бағасы", story: "Акцияның n күндік бағасы берілген. Әр күн үшін кейінгі күндердегі осы бағадан қатаң жоғары ең жақын бағаны шығар, жоқ болса -1." },
      { title: "Қатардағы бой", story: "Оқушылар бір қатарда тұр, бойлары берілген. Әр оқушы үшін оның оң жағындағы өзінен қатаң биік ең жақын оқушының бойын шығар, жоқ болса -1." },
    ],
    io: ["Бірінші жолда n. Екінші жолда n бүтін сан.", "Бір жолда n сан: әр элемент үшін оң жақтағы ең жақын қатаң үлкен элемент, жоқ болса -1."],
    limits: "1 ≤ n ≤ 3000, |aᵢ| ≤ 10⁹",
    tests: (r) => {
      const T2 = (a, tag) => ({ in: inp(a.length, a.join(" ")), d: a, tag });
      return [T2([4, 2, 6, 1, 3, 7], "мысал"), T2([9, 7, 5], "мысал"), T2([r.int(-9, 9)], "шекті"), T2([5, 5, 6, 5], "тұзақ"), T2([3, 1, 2, 4], "тұзақ"),
        T2(r.arr(40, 1, 10), "кездейсоқ"), T2(r.arr(900, -1000000000, 1000000000), "кездейсоқ"), T2(Array.from({ length: 3000 }, (_, i) => 1000000 - i), "үлкен")];
    },
    solve: (a) => a.map((x, i) => { for (let j = i + 1; j < a.length; j++) if (a[j] > x) return a[j]; return -1; }).join(" ") + "\n",
    ref: {
      cpp: `#include <iostream>
#include <vector>
#include <stack>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    vector<int> ans(n, -1);
    stack<int> st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && a[st.top()] < a[i]) {
            ans[st.top()] = a[i];
            st.pop();
        }
        st.push(i);
    }
    for (int i = 0; i < n; i++) {
        if (i > 0) cout << " ";
        cout << ans[i];
    }
    cout << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        // <шешім>
        int[] ans = new int[n];
        Arrays.fill(ans, -1);
        ArrayDeque<Integer> st = new ArrayDeque<>();
        for (int i = 0; i < n; i++) {
            while (!st.isEmpty() && a[st.peek()] < a[i]) {
                ans[st.peek()] = a[i];
                st.pop();
            }
            st.push(i);
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) {
            if (i > 0) sb.append(" ");
            sb.append(ans[i]);
        }
        System.out.println(sb);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "ge", kind: "wa", why: "< орнына <= жазу: тең элемент «үлкен» деп саналады, ал шарт қатаң үлкенді сұрайды.", cpp: [["while (!st.empty() && a[st.top()] < a[i]) {", "while (!st.empty() && a[st.top()] <= a[i]) {"]], java: [["while (!st.isEmpty() && a[st.peek()] < a[i]) {", "while (!st.isEmpty() && a[st.peek()] <= a[i]) {"]] },
      { id: "neighbor", kind: "wa", why: "Тек көрші элементпен салыстыру: ең жақын үлкен элемент әрі қарай тұруы мүмкін.",
        cpp: [["while (!st.empty() && a[st.top()] < a[i]) {\n    ans[st.top()] = a[i];\n    st.pop();\n}\nst.push(i);", "if (i + 1 < n && a[i + 1] > a[i]) ans[i] = a[i + 1];"]],
        java: [["while (!st.isEmpty() && a[st.peek()] < a[i]) {\n    ans[st.peek()] = a[i];\n    st.pop();\n}\nst.push(i);", "if (i + 1 < n && a[i + 1] > a[i]) ans[i] = a[i + 1];"]] },
      { id: "brute", kind: "tle", why: "Әр элемент үшін оң жақты түгел қарау: O(n²) (кемімелі массивте).",
        cpp: [["while (!st.empty() && a[st.top()] < a[i]) {\n    ans[st.top()] = a[i];\n    st.pop();\n}\nst.push(i);", "for (int j = i + 1; j < n; j++)\n    if (a[j] > a[i]) {\n        ans[i] = a[j];\n        break;\n    }"]],
        java: [["while (!st.isEmpty() && a[st.peek()] < a[i]) {\n    ans[st.peek()] = a[i];\n    st.pop();\n}\nst.push(i);", "for (int j = i + 1; j < n; j++)\n    if (a[j] > a[i]) {\n        ans[i] = a[j];\n        break;\n    }"]] },
    ],
    idea: "Стекте жауабы әлі табылмаған элементтердің индекстері тұрады, олардың мәндері төменнен жоғары қарай кемімейді. Жаңа a[i] келгенде, одан қатаң кіші төбедегілердің бәріне жауап - a[i]; оларды шығарамыз да, i-ді саламыз. Әр индекс стекке бір рет кіріп, бір рет шығады.",
    cx: "O(n) уақыт",
    hints: ["Жауабы әлі белгісіз элементтерді бір жерде сақтап, жаңа элемент келгенде соларды тексер.", "Монотонды стек: төбедегі элемент жаңасынан кіші болса, жауабы табылды.", "ans[] = -1, стек бос\ni = 0..n-1:\n    стек бос емес және a[төбе] < a[i] БОЛҒАНША:\n        ans[төбе] = a[i], pop\n    i-ді стекке сал"] });

  P({ id: "p-st-hist", pattern: "stack", tier: "hard", level: 7, title: "Гистограммадағы ең үлкен тікбұрыш", steps: 400000,
    skins: [
      { title: "Билборд", story: "Көшеде n ғимарат қатар тұр, ені 1, биіктіктері hᵢ. Ғимараттардың қасбетіне тік бұрышты билборд ілу керек (ол ғимараттардан шықпауы тиіс). Ең үлкен ауданды тап." },
      { title: "Бағандық диаграмма", story: "Бағандық диаграммада n баған бар, ені 1, биіктіктері hᵢ. Диаграмманың ішіне сыятын ең үлкен тікбұрыштың ауданын тап." },
      { title: "Тас қабырға", story: "Тас қабырға n бағаннан тұрады, ені 1, биіктіктері hᵢ. Қабырғаның бетіне салынатын, одан шықпайтын ең үлкен тікбұрышты сурет ауданын тап." },
    ],
    io: ["Бірінші жолда n. Екінші жолда n бүтін сан h₁ … hₙ.", "Бір сан: ең үлкен тікбұрыштың ауданы."],
    limits: "1 ≤ n ≤ 3000, 0 ≤ hᵢ ≤ 10⁴",
    tests: (r) => {
      const T2 = (h, tag) => ({ in: inp(h.length, h.join(" ")), d: h, tag });
      return [T2([2, 1, 5, 6, 2, 3], "мысал"), T2([2, 4], "мысал"), T2([r.int(0, 10000)], "шекті"), T2([1, 2, 3, 4, 5], "тұзақ"), T2([3, 3, 3, 3], "тұзақ"), T2([0, 0, 7, 0], "шекті"),
        T2(r.arr(40, 0, 10), "кездейсоқ"), T2(r.arr(800, 0, 10000), "кездейсоқ"), T2(Array.from({ length: 3000 }, () => r.int(9000, 10000)), "үлкен")];
    },
    solve: (h) => { let b = 0; for (let i = 0; i < h.length; i++) { let m = Infinity; for (let j = i; j < h.length; j++) { m = Math.min(m, h[j]); b = Math.max(b, m * (j - i + 1)); } } return outl(b); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
#include <stack>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> h(n);
    for (int i = 0; i < n; i++) cin >> h[i];
    // <шешім>
    stack<int> st;
    long long best = 0;
    for (int i = 0; i <= n; i++) {
        int cur = i == n ? 0 : h[i];
        while (!st.empty() && h[st.top()] >= cur) {
            int height = h[st.top()];
            st.pop();
            int left = st.empty() ? -1 : st.top();
            long long area = (long long) height * (i - left - 1);
            if (area > best) best = area;
        }
        st.push(i);
    }
    cout << best << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] h = new int[n];
        for (int i = 0; i < n; i++) h[i] = sc.nextInt();
        // <шешім>
        ArrayDeque<Integer> st = new ArrayDeque<>();
        long best = 0;
        for (int i = 0; i <= n; i++) {
            int cur = i == n ? 0 : h[i];
            while (!st.isEmpty() && h[st.peek()] >= cur) {
                int height = h[st.pop()];
                int left = st.isEmpty() ? -1 : st.peek();
                long area = (long) height * (i - left - 1);
                if (area > best) best = area;
            }
            st.push(i);
        }
        System.out.println(best);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "noflush", kind: "wa", why: "Соңында стекте қалған бағандарды өңдемеу (i = n «нөл баған» жоқ): өспелі гистограммада жауап жоғалады.", both: [["for (int i = 0; i <= n; i++) {", "for (int i = 0; i < n; i++) {"]] },
      { id: "brute", kind: "tle", why: "Әр бастаудан оңға қарай ең аласа бағанды жаңартып жүру: O(n²).",
        body: { cpp: "long long best = 0;\nfor (int i = 0; i < n; i++) {\n    int low = h[i];\n    for (int j = i; j < n; j++) {\n        if (h[j] < low) low = h[j];\n        long long area = (long long) low * (j - i + 1);\n        if (area > best) best = area;\n    }\n}\ncout << best << endl;", java: "long best = 0;\nfor (int i = 0; i < n; i++) {\n    int low = h[i];\n    for (int j = i; j < n; j++) {\n        if (h[j] < low) low = h[j];\n        long area = (long) low * (j - i + 1);\n        if (area > best) best = area;\n    }\n}\nSystem.out.println(best);" } },
    ],
    idea: "Әр баған үшін «биіктігі осы бағанға тең, ең кең тікбұрышты» табамыз: ол сол жақтағы және оң жақтағы өзінен аласа ең жақын бағандардың арасында. Монотонды стек биіктіктері өспелі индекстерді сақтайды: аласа баған келгенде, төбедегі бағанның оң шекарасы табылды, ал сол шекарасы - стекте одан төмен тұрған индекс. Соңына биіктігі 0 «жалған баған» қосып, стекті толық босатамыз.",
    cx: "O(n) уақыт",
    hints: ["Әр бағанды тікбұрыштың ең аласа бағаны деп алсаң, тікбұрыш қаншалықты кең бола алады?", "Монотонды стек: әр баған үшін екі жақтағы ең жақын аласа бағанды табады.", "i = 0..n (h[n] = 0 деп ал):\n    стек бос емес және h[төбе] >= h[i] БОЛҒАНША:\n        height = h[pop]\n        left = жаңа төбе (не -1)\n        best = max(best, height * (i - left - 1))\n    i-ді стекке сал"] });

  // ================================================================ 7. Бэктрекинг
  P({ id: "p-bt-comb", pattern: "backtrack", tier: "easy", level: 7, title: "Комбинациялар", steps: 600000,
    skins: [
      { title: "Командаға таңдау", story: "Мұғалім нөмірленген n оқушының ішінен k оқушыдан тұратын команда құрады. Барлық мүмкін команданы шығар: әр команда нөмірлері өсу ретімен, командалардың өзі лексикографиялық ретпен." },
      { title: "Пицца толтырмасы", story: "Пиццерияда 1-ден n-ге дейін нөмірленген толтырмалар бар. Дәл k әртүрлі толтырманың барлық жиынын шығар: әр жиын өсу ретімен, жиындар лексикографиялық ретпен." },
      { title: "Сабақ кестесі", story: "1-ден n-ге дейін нөмірленген таңдау пәндерінен дәл k пән алу керек. Барлық нұсқаны шығар (әр нұсқа өсу ретімен, нұсқалар лексикографиялық ретпен)." },
    ],
    io: ["Бір жолда n және k.", "Әр жолда бір комбинация: k сан өсу ретімен, бос орынмен. Жолдар лексикографиялық ретпен."],
    limits: "1 ≤ k ≤ n ≤ 10",
    tests: (r) => {
      const T2 = (n, k, tag) => ({ in: inp(`${n} ${k}`), d: [n, k], tag });
      return [T2(4, 2, "мысал"), T2(3, 3, "мысал"), T2(1, 1, "шекті"), T2(r.int(5, 7), 1, "шекті"), T2(r.int(5, 6), r.int(2, 3), "кездейсоқ"), T2(r.int(7, 8), r.int(3, 5), "кездейсоқ"), T2(10, 5, "үлкен")];
    },
    solve: ([n, k]) => { const out = [], p = []; const go = (s) => { if (p.length === k) { out.push(p.join(" ")); return; } for (let v = s; v <= n; v++) { p.push(v); go(v + 1); p.pop(); } }; go(1); return out.join("\n") + "\n"; },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int n, k;
vector<int> path;

// <шешім>
void go(int start) {
    if ((int) path.size() == k) {
        for (int i = 0; i < k; i++) {
            if (i > 0) cout << " ";
            cout << path[i];
        }
        cout << "\\n";
        return;
    }
    for (int v = start; v <= n; v++) {
        path.push_back(v);
        go(v + 1);
        path.pop_back();
    }
}
// </шешім>

int main() {
    cin >> n >> k;
    // <шешім>
    go(1);
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    static int n, k, len;
    static int[] path;
    static StringBuilder out;

    // <шешім>
    static void go(int start) {
        if (len == k) {
            for (int i = 0; i < k; i++) {
                if (i > 0) out.append(" ");
                out.append(path[i]);
            }
            out.append("\\n");
            return;
        }
        for (int v = start; v <= n; v++) {
            path[len++] = v;
            go(v + 1);
            len--;
        }
    }
    // </шешім>

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        n = sc.nextInt();
        k = sc.nextInt();
        path = new int[k];
        len = 0;
        out = new StringBuilder();
        // <шешім>
        go(1);
        // </шешім>
        System.out.print(out);
    }
}
`,
    },
    wrong: [
      { id: "repeat", kind: "wa", why: "Келесі қадамды v + 1-ден емес, v-дан бастау: бір элемент бірнеше рет алынады (қайталанатын комбинациялар).", both: [["go(v + 1);", "go(v);"]] },
      { id: "order", kind: "wa", why: "Мәндерді кему ретімен қарау: комбинациялардың өзі дұрыс, бірақ реті мен ішкі реті қате.", both: [["for (int v = start; v <= n; v++) {", "for (int v = n; v >= start; v--) {"]] },
    ],
    idea: "Комбинацияны сол жақтан бастап құрамыз. Келесі элемент әрдайым алдыңғысынан үлкен (start = v + 1): сонда әр жиын бір-ақ рет, өсу ретімен шығады. Мәндерді өсу ретімен қарағандықтан, жолдар өзінен-өзі лексикографиялық ретпен шығады. Қайтқанда соңғы таңдауды алып тастаймыз (pop).",
    cx: "O(C(n, k) · k)",
    hints: ["Комбинацияны элемент-элементпен құр. Келесі элемент алдыңғысынан қандай болуы керек?", "Бэктрекинг: таңда - тереңге түс - таңдауды болдырма.", "go(start):\n    жол ұзындығы k болса: шығар, қайт\n    v = start..n:\n        жолға v қос\n        go(v + 1)\n        v-ны жолдан ал"] });

  P({ id: "p-bt-subsum", pattern: "backtrack", tier: "medium", level: 7, title: "Қосындысы S болатын ішжиындар", steps: 1500000,
    skins: [
      { title: "Қаржы есебі", story: "Компанияның n операциясы бар (кіріс оң, шығыс теріс). Қосындысы дәл S болатын операциялардың неше бос емес жиыны бар? Әр операция бөлек саналады, мәндері тең болса да." },
      { title: "Карточка ойыны", story: "Үстелде n карта жатыр, әр картада бүтін сан (теріс те болуы мүмкін). Қосындысы дәл S болатын неше бос емес карта жиынын таңдауға болады?" },
      { title: "Температура түзетулері", story: "n түзету коэффициенті берілген (оң не теріс). Бос емес жиынның қосындысы дәл S болса, ол жарамды. Неше жарамды жиын бар?" },
    ],
    io: ["Бірінші жолда n және S. Екінші жолда n бүтін сан.", "Бір сан: қосындысы S болатын бос емес ішжиындар саны (элементтер орны бойынша ажыратылады)."],
    limits: "1 ≤ n ≤ 14, |aᵢ| ≤ 100, |S| ≤ 1400",
    tests: (r) => {
      const T2 = (a, S, tag) => ({ in: inp(`${a.length} ${S}`, a.join(" ")), d: [a, S], tag });
      return [T2([2, 3, 5], 5, "мысал"), T2([1, 1, 1], 2, "мысал"), T2([r.int(1, 9)], 0, "шекті"), T2([-2, 5, 4, -1], 3, "тұзақ"), T2([3, -3, 1, -1], 0, "тұзақ"),
        T2(r.arr(8, -10, 10), r.int(-5, 5), "кездейсоқ"), T2(r.arr(12, -100, 100), r.int(-30, 30), "кездейсоқ"), T2(r.arr(14, -3, 3), r.int(-2, 2), "үлкен")];
    },
    solve: ([a, S]) => { let c = 0; for (let m = 1; m < 1 << a.length; m++) { let s = 0; for (let i = 0; i < a.length; i++) if (m >> i & 1) s += a[i]; if (s === S) c++; } return outl(c); },
    ref: {
      cpp: `#include <iostream>
using namespace std;

int n, S;
int a[20];
long long cnt = 0;

// <шешім>
void go(int i, int sum, int taken) {
    if (i == n) {
        if (sum == S && taken > 0) cnt++;
        return;
    }
    go(i + 1, sum + a[i], taken + 1);
    go(i + 1, sum, taken);
}
// </шешім>

int main() {
    cin >> n >> S;
    for (int i = 0; i < n; i++) cin >> a[i];
    // <шешім>
    go(0, 0, 0);
    cout << cnt << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    static int n, S;
    static int[] a;
    static long cnt;

    // <шешім>
    static void go(int i, int sum, int taken) {
        if (i == n) {
            if (sum == S && taken > 0) cnt++;
            return;
        }
        go(i + 1, sum + a[i], taken + 1);
        go(i + 1, sum, taken);
    }
    // </шешім>

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        n = sc.nextInt();
        S = sc.nextInt();
        a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        cnt = 0;
        // <шешім>
        go(0, 0, 0);
        System.out.println(cnt);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "prune", kind: "wa", why: "«Қосынды S-тен асты» деп тармақты кесу: теріс сандар болғанда қосынды кейін қайта азаюы мүмкін.", both: [["if (i == n) {", "if (sum > S) return;\nif (i == n) {"]] },
      { id: "empty", kind: "wa", why: "Бос жиынды да санау: S = 0 болғанда жауап бірге артық шығады.", both: [["if (sum == S && taken > 0) cnt++;", "if (sum == S) cnt++;"]] },
    ],
    idea: "Әр элементке екі таңдау бар: аламыз не алмаймыз. Рекурсия барлық 2ⁿ жолды өтеді, ал соңында қосынды S-ке тең және кемінде бір элемент алынған болса, санаймыз. n ≤ 14 болғандықтан бұл жеткілікті жылдам. Теріс сандар бар болғандықтан, ерте кесу (pruning) бұл жерде қате.",
    cx: "O(2ⁿ)",
    hints: ["Әр элемент үшін екі жол бар. Барлық жолды қалай жүйелі түрде өтуге болады?", "Бэктрекинг: go(i, sum) - i-ші элементті аламыз не алмаймыз.", "go(i, sum, taken):\n    i == n болса: sum == S және taken > 0 болса cnt++\n    go(i+1, sum + a[i], taken+1)\n    go(i+1, sum, taken)"] });

  P({ id: "p-bt-queens", pattern: "backtrack", tier: "hard", level: 7, title: "Тыйым салынған торлары бар ферзьдер", steps: 1500000,
    skins: [
      { title: "Күзет мұнаралары", story: "Бекініс n × n торға бөлінген. Әр жолға бір мұнара қойылады, екі мұнара бір бағанда не бір диагональда тұрмауы керек ('#' - құрылыс салуға болмайтын тор). Неше тәсілмен n мұнара қоюға болады?" },
      { title: "Шахмат жұмбағы", story: "n × n тақтаға n ферзь қою керек, ешқайсысы бір-бірін соқпайтындай. Тақтадағы кейбір торлар жабық ('#'), оларға ферзь қоюға болмайды. Неше орналасу бар?" },
      { title: "Камералар", story: "Зал n × n торға бөлінген. Әр жолға бір камера орнатылады, екі камера бір бағанда не бір диагональда болмауы керек. '#' белгісі бар торға орнатуға болмайды. Неше нұсқа бар?" },
    ],
    io: ["Бірінші жолда n. Келесі n жолда n таңбадан ('.' - бос, '#' - тыйым).", "Бір сан: орналасу саны."],
    limits: "1 ≤ n ≤ 8",
    tests: (r) => {
      const T2 = (g, tag) => ({ in: inp(g.length, ...g), d: g, tag });
      const board = (n, p) => Array.from({ length: n }, () => Array.from({ length: n }, () => (r.chance(p) ? "#" : ".")).join(""));
      return [T2(["....", "....", "....", "...."], "мысал"), T2(["#...", "....", "....", "...."], "мысал"), T2(["."], "шекті"), T2(["#"], "шекті"), T2(board(5, 0), "тұзақ"),
        T2(board(6, 0.15), "кездейсоқ"), T2(board(7, 0.1), "кездейсоқ"), T2(board(8, 0.05), "үлкен")];
    },
    solve: (g) => { const n = g.length; let c = 0; const go = (rw, cols, d1, d2) => { if (rw === n) { c++; return; } for (let cc = 0; cc < n; cc++) { if (g[rw][cc] === "#" || cols & 1 << cc || d1 & 1 << (rw + cc) || d2 & 1 << (rw - cc + n)) continue; go(rw + 1, cols | 1 << cc, d1 | 1 << (rw + cc), d2 | 1 << (rw - cc + n)); } }; go(0, 0, 0, 0); return outl(c); },
    ref: {
      cpp: `#include <iostream>
#include <string>
using namespace std;

int n;
string g[10];
bool col[10], d1[20], d2[20];
long long ways = 0;

// <шешім>
void place(int r) {
    if (r == n) {
        ways++;
        return;
    }
    for (int c = 0; c < n; c++) {
        if (g[r][c] == '#' || col[c] || d1[r + c] || d2[r - c + n - 1]) continue;
        col[c] = d1[r + c] = d2[r - c + n - 1] = true;
        place(r + 1);
        col[c] = d1[r + c] = d2[r - c + n - 1] = false;
    }
}
// </шешім>

int main() {
    cin >> n;
    for (int i = 0; i < n; i++) cin >> g[i];
    // <шешім>
    place(0);
    cout << ways << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    static int n;
    static String[] g;
    static boolean[] col, d1, d2;
    static long ways;

    // <шешім>
    static void place(int r) {
        if (r == n) {
            ways++;
            return;
        }
        for (int c = 0; c < n; c++) {
            if (g[r].charAt(c) == '#' || col[c] || d1[r + c] || d2[r - c + n - 1]) continue;
            col[c] = d1[r + c] = d2[r - c + n - 1] = true;
            place(r + 1);
            col[c] = d1[r + c] = d2[r - c + n - 1] = false;
        }
    }
    // </шешім>

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        n = sc.nextInt();
        g = new String[n];
        for (int i = 0; i < n; i++) g[i] = sc.next();
        col = new boolean[n];
        d1 = new boolean[2 * n];
        d2 = new boolean[2 * n];
        ways = 0;
        // <шешім>
        place(0);
        System.out.println(ways);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "diag", kind: "wa", why: "Тек бір диагональды тексеру: «/» бағытындағы шабуыл ескерілмейді.", both: [[" || d2[r - c + n - 1]) continue;", ") continue;"]] },
      { id: "block", kind: "wa", why: "Тыйым салынған торларды ('#') елемеу.", cpp: [["g[r][c] == '#' || ", ""]], java: [["g[r].charAt(c) == '#' || ", ""]] },
      { id: "brute", kind: "tle", why: "Әр жолға кез келген бағанды қойып (nⁿ нұсқа), тек соңында тексеру: ерте кесу жоқ.",
        cpp: [["for (int c = 0; c < n; c++) {\n    if (g[r][c] == '#' || col[c] || d1[r + c] || d2[r - c + n - 1]) continue;\n    col[c] = d1[r + c] = d2[r - c + n - 1] = true;\n    place(r + 1);\n    col[c] = d1[r + c] = d2[r - c + n - 1] = false;\n}", "for (int c = 0; c < n; c++) {\n    pos[r] = c;\n    place(r + 1);\n}"], ["if (r == n) {\n    ways++;\n    return;\n}", "if (r == n) {\n    for (int i = 0; i < n; i++) {\n        if (g[i][pos[i]] == '#') return;\n        for (int j = i + 1; j < n; j++)\n            if (pos[i] == pos[j] || pos[i] - pos[j] == i - j || pos[i] - pos[j] == j - i) return;\n    }\n    ways++;\n    return;\n}"], ["long long ways = 0;", "long long ways = 0;\nint pos[10];"]],
        java: [["for (int c = 0; c < n; c++) {\n    if (g[r].charAt(c) == '#' || col[c] || d1[r + c] || d2[r - c + n - 1]) continue;\n    col[c] = d1[r + c] = d2[r - c + n - 1] = true;\n    place(r + 1);\n    col[c] = d1[r + c] = d2[r - c + n - 1] = false;\n}", "for (int c = 0; c < n; c++) {\n    pos[r] = c;\n    place(r + 1);\n}"], ["if (r == n) {\n    ways++;\n    return;\n}", "if (r == n) {\n    for (int i = 0; i < n; i++) {\n        if (g[i].charAt(pos[i]) == '#') return;\n        for (int j = i + 1; j < n; j++)\n            if (pos[i] == pos[j] || pos[i] - pos[j] == i - j || pos[i] - pos[j] == j - i) return;\n    }\n    ways++;\n    return;\n}"], ["static long ways;", "static long ways;\nstatic int[] pos = new int[10];"]] },
    ],
    idea: "Жол сайын бір ферзь қоямыз. Баған мен екі диагональды үш логикалық массивпен белгілейміз: «\\» диагоналында r − c тұрақты, «/» диагоналында r + c тұрақты. Тор бос әрі баған мен диагональдар бос болса ғана қоямыз, қайтқанда белгілерді алып тастаймыз. Жарамсыз тармақ бірден кесіледі, сондықтан nⁿ нұсқаның аз бөлігі ғана қаралады.",
    cx: "Ең нашарында O(n!), іс жүзінде әлдеқайда аз",
    hints: ["Әр жолда дәл бір ферзь болады. Жол-жолмен қой.", "Бэктрекинг: баған мен екі диагональды бос па деп тез тексеру үшін белгі массивтерін ұста.", "place(r):\n    r == n болса: ways++\n    c = 0..n-1:\n        тор '#' не col[c], d1[r+c], d2[r-c+n-1] бос емес → өткіз\n        белгіле, place(r+1), белгіні алып таста"] });

  // ================================================================ 8. Динамикалық бағдарламалау
  P({ id: "p-dp-stairs", pattern: "dp", tier: "easy", level: 7, title: "Баспалдақ", steps: 600000,
    skins: [
      { title: "Баспалдақпен көтерілу", story: "Баспалдақтың n сатысы бар. Бір қадамда s₁, s₂, …, sₘ сатыға көтерілуге болады. Қадамдардың реті маңызды. Дәл n-ші сатыға неше тәсілмен шығуға болады? Жауапты 10⁹ + 7-ге бөлгендегі қалдықпен бер." },
      { title: "Жол төсеу", story: "Ұзындығы n жолды ұзындықтары s₁, …, sₘ болатын тақтайшалармен (кез келгенінен шексіз көп) төсеу керек. Тақтайшалардың реті маңызды. Неше тәсіл бар? Жауап 10⁹ + 7 модулі бойынша." },
      { title: "Ырғақ құрастыру", story: "Музыкант ұзақтығы n соққы болатын ырғақты ұзақтықтары s₁, …, sₘ болатын ноталардан (реті маңызды) құрайды. Неше түрлі ырғақ бар? Жауапты 10⁹ + 7-ге бөлгендегі қалдықпен бер." },
    ],
    io: ["Бірінші жолда n және m. Екінші жолда m әртүрлі бүтін сан s₁ … sₘ.", "Бір сан: тәсілдер саны mod 10⁹ + 7."],
    limits: "1 ≤ n ≤ 5000, 1 ≤ m ≤ 4, 1 ≤ sᵢ ≤ 10",
    tests: (r) => {
      const T2 = (n, s, tag) => ({ in: inp(`${n} ${s.length}`, s.join(" ")), d: [n, s], tag });
      return [T2(4, [1, 2], "мысал"), T2(5, [1, 3], "мысал"), T2(1, [1], "шекті"), T2(3, [2], "шекті"), T2(3, [1, 2], "тұзақ"), T2(r.int(8, 15), r.distinct(2, 1, 4), "кездейсоқ"),
        T2(r.int(100, 500), r.distinct(3, 1, 6), "кездейсоқ"), T2(5000, r.distinct(4, 1, 10), "үлкен")];
    },
    solve: ([n, s]) => { const M = 1000000007n, dp = Array(n + 1).fill(0n); dp[0] = 1n; for (let i = 1; i <= n; i++) for (const x of s) if (i >= x) dp[i] = (dp[i] + dp[i - x]) % M; return outl(String(dp[n])); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> s(m);
    for (int j = 0; j < m; j++) cin >> s[j];
    // <шешім>
    const long long MOD = 1000000007;
    vector<long long> dp(n + 1, 0);
    dp[0] = 1;
    for (int i = 1; i <= n; i++)
        for (int j = 0; j < m; j++)
            if (i >= s[j]) dp[i] = (dp[i] + dp[i - s[j]]) % MOD;
    cout << dp[n] << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int m = sc.nextInt();
        int[] s = new int[m];
        for (int j = 0; j < m; j++) s[j] = sc.nextInt();
        // <шешім>
        final long MOD = 1000000007L;
        long[] dp = new long[n + 1];
        dp[0] = 1;
        for (int i = 1; i <= n; i++)
            for (int j = 0; j < m; j++)
                if (i >= s[j]) dp[i] = (dp[i] + dp[i - s[j]]) % MOD;
        System.out.println(dp[n]);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "order", kind: "wa", why: "Циклдардың ретін ауыстыру (сыртқы цикл қадам бойынша): бұл ретсіз жиындарды санайды, ал мұнда реті маңызды (1+2 мен 2+1 әртүрлі).", both: [["for (int i = 1; i <= n; i++)\n    for (int j = 0; j < m; j++)", "for (int j = 0; j < m; j++)\n    for (int i = 1; i <= n; i++)"]] },
      { id: "base", kind: "wa", why: "dp[0] = 0 деп бастау: «ештеңе жасамау» бір тәсіл, онсыз барлық мән нөл болып қалады.", both: [["dp[0] = 1;", "dp[0] = 0;"]] },
      { id: "rec", kind: "tle", why: "Есте сақтаусыз рекурсия: бір ішкі есеп экспоненциал рет қайта есептеледі.",
        body: { cpp: "cout << ways(n, s) << endl;", java: "System.out.println(ways(n, s));" },
        cpp: [["int main() {", "long long ways(int x, vector<int>& s) {\n    if (x == 0) return 1;\n    long long r = 0;\n    for (int j = 0; j < (int) s.size(); j++)\n        if (x >= s[j]) r = (r + ways(x - s[j], s)) % 1000000007;\n    return r;\n}\n\nint main() {"]],
        java: [["public static void main(String[] args) {", "static long ways(int x, int[] s) {\n    if (x == 0) return 1;\n    long r = 0;\n    for (int j = 0; j < s.length; j++)\n        if (x >= s[j]) r = (r + ways(x - s[j], s)) % 1000000007L;\n    return r;\n}\n\npublic static void main(String[] args) {"]] },
    ],
    idea: "dp[i] - дәл i-ші сатыға шығу тәсілдерінің саны. Соңғы қадам sⱼ болса, оған дейін i − sⱼ сатыға шыққанбыз: dp[i] = Σ dp[i − sⱼ]. dp[0] = 1 (бос жол). Реті маңызды болғандықтан, сыртқы цикл - саты бойынша. Сан тез өседі, сондықтан әр қадамда модуль аламыз.",
    cx: "O(n·m)",
    hints: ["Соңғы қадамды ойла: n-ші сатыға қай сатылардан келуге болады?", "DP: dp[i] = i-ші сатыға шығу тәсілдері; кішірек сатылардан құрастыр.", "dp[0] = 1\ni = 1..n:\n    әр қадам s үшін: i >= s болса dp[i] = (dp[i] + dp[i - s]) % MOD\ndp[n]-ді шығар"] });

  P({ id: "p-dp-coins", pattern: "dp", tier: "medium", level: 7, title: "Ең аз монета", steps: 600000,
    skins: [
      { title: "Қайтарым", story: "Кассада номиналдары c₁, …, cₘ болатын монеталар шексіз көп. Дәл A теңге қайтару үшін ең аз неше монета керек? Мүмкін болмаса, -1 шығар." },
      { title: "Почта маркалары", story: "Хатқа дәл A теңгелік марка жапсыру керек. Номиналдары c₁, …, cₘ маркалар шексіз көп. Ең аз неше марка керек? Мүмкін болмаса -1." },
      { title: "Ойын валютасы", story: "Ойында құны c₁, …, cₘ болатын кристалдар бар (әрқайсысы шексіз). Дәл A ұпай жинау үшін ең аз неше кристалл керек? Мүмкін болмаса -1 шығар." },
    ],
    io: ["Бірінші жолда m және A. Екінші жолда m әртүрлі бүтін сан c₁ … cₘ.", "Бір сан: ең аз монета саны, мүмкін болмаса -1."],
    limits: "1 ≤ m ≤ 5, 0 ≤ A ≤ 5000, 1 ≤ cᵢ ≤ 1000",
    tests: (r) => {
      const T2 = (c, A, tag) => ({ in: inp(`${c.length} ${A}`, c.join(" ")), d: [c, A], tag });
      const k = r.int(3, 9);
      return [T2([1, 3, 4], 6, "мысал"), T2([2], 3, "мысал"), T2([r.int(1, 9)], 0, "шекті"), T2([1, k, k + 1], 2 * k, "тұзақ"), T2([4, 7], 15, "тұзақ"), T2([3, 5], 9, "тұзақ"),
        T2(r.distinct(3, 1, 20), r.int(10, 100), "кездейсоқ"), T2(r.distinct(4, 2, 60), r.int(500, 2000), "кездейсоқ"), T2(r.distinct(5, 3, 1000), 5000, "үлкен")];
    },
    solve: ([c, A]) => { const INF = 1e9, dp = Array(A + 1).fill(INF); dp[0] = 0; for (const x of c) for (let s = x; s <= A; s++) dp[s] = Math.min(dp[s], dp[s - x] + 1); return outl(dp[A] >= INF ? -1 : dp[A]); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int m, A;
    cin >> m >> A;
    vector<int> c(m);
    for (int j = 0; j < m; j++) cin >> c[j];
    // <шешім>
    const int INF = 1000000000;
    vector<int> dp(A + 1, INF);
    dp[0] = 0;
    for (int x = 1; x <= A; x++)
        for (int j = 0; j < m; j++)
            if (c[j] <= x && dp[x - c[j]] + 1 < dp[x]) dp[x] = dp[x - c[j]] + 1;
    cout << (dp[A] == INF ? -1 : dp[A]) << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int m = sc.nextInt();
        int A = sc.nextInt();
        int[] c = new int[m];
        for (int j = 0; j < m; j++) c[j] = sc.nextInt();
        // <шешім>
        final int INF = 1000000000;
        int[] dp = new int[A + 1];
        Arrays.fill(dp, INF);
        dp[0] = 0;
        for (int x = 1; x <= A; x++)
            for (int j = 0; j < m; j++)
                if (c[j] <= x && dp[x - c[j]] + 1 < dp[x]) dp[x] = dp[x - c[j]] + 1;
        System.out.println(dp[A] == INF ? -1 : dp[A]);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "greedy", kind: "wa", why: "Ашкөз тәсіл: ең үлкен монетадан бастап алу. {1, 3, 4} және 6 үшін 4 + 1 + 1 (3 монета) береді, ал 3 + 3 (2 монета) жақсырақ.",
        body: { cpp: "sort(c.begin(), c.end());\nint left = A, used = 0;\nfor (int j = m - 1; j >= 0; j--) {\n    used += left / c[j];\n    left %= c[j];\n}\ncout << (left == 0 ? used : -1) << endl;", java: "Arrays.sort(c);\nint left = A, used = 0;\nfor (int j = m - 1; j >= 0; j--) {\n    used += left / c[j];\n    left %= c[j];\n}\nSystem.out.println(left == 0 ? used : -1);" } },
      { id: "inf", kind: "wa", why: "Мүмкін емес жағдайды тексермеу: -1 орнына «шексіздік» (1000000000) шығады.", cpp: [["cout << (dp[A] == INF ? -1 : dp[A]) << endl;", "cout << dp[A] << endl;"]], java: [["System.out.println(dp[A] == INF ? -1 : dp[A]);", "System.out.println(dp[A]);"]] },
      { id: "rec", kind: "tle", why: "Есте сақтаусыз рекурсия: бір соманың жауабы мыңдаған рет қайта есептеледі.",
        body: { cpp: "int r = best(A, c);\ncout << (r >= 1000000000 ? -1 : r) << endl;", java: "int r = best(A, c);\nSystem.out.println(r >= 1000000000 ? -1 : r);" },
        cpp: [["int main() {", "int best(int x, vector<int>& c) {\n    if (x == 0) return 0;\n    int r = 1000000000;\n    for (int j = 0; j < (int) c.size(); j++)\n        if (c[j] <= x) {\n            int t = best(x - c[j], c) + 1;\n            if (t < r) r = t;\n        }\n    return r;\n}\n\nint main() {"]],
        java: [["public static void main(String[] args) {", "static int best(int x, int[] c) {\n    if (x == 0) return 0;\n    int r = 1000000000;\n    for (int j = 0; j < c.length; j++)\n        if (c[j] <= x) {\n            int t = best(x - c[j], c) + 1;\n            if (t < r) r = t;\n        }\n    return r;\n}\n\npublic static void main(String[] args) {"]] },
    ],
    idea: "dp[x] - дәл x соманы жинайтын ең аз монета саны. Соңғы монета cⱼ болса, қалғаны x − cⱼ: dp[x] = min(dp[x − cⱼ] + 1). dp[0] = 0, қалғаны басында «шексіздік». Ашкөз тәсіл (ең үлкенінен бастау) кейбір номиналдар жиынында қате береді, сондықтан барлық соңғы монетаны тексереміз.",
    cx: "O(A·m)",
    hints: ["Ең үлкен монетадан бастау әрдайым дұрыс па? {1, 3, 4} және 6 үшін тексеріп көр.", "DP: dp[x] = x соманың ең аз монета саны; соңғы монетаны таңда.", "dp[0] = 0, қалғаны ∞\nx = 1..A:\n    әр c үшін: c <= x болса dp[x] = min(dp[x], dp[x - c] + 1)\ndp[A] = ∞ болса -1, әйтпесе dp[A]"] });

  P({ id: "p-dp-knap", pattern: "dp", tier: "hard", level: 7, title: "Рюкзак", steps: 1500000,
    skins: [
      { title: "Жорыққа дайындық", story: "Туристің рюкзагы ең көп W кг көтереді. n заттың әрқайсысының салмағы wᵢ және пайдасы vᵢ. Әр затты бір рет қана алуға болады. Жалпы салмағы W-дан аспайтын ең үлкен пайданы тап." },
      { title: "Жобаларды таңдау", story: "Компанияның бюджеті W. n жобаның әрқайсысының құны wᵢ және табысы vᵢ. Әр жобаны бір рет қана таңдауға болады. Бюджеттен аспайтын ең үлкен жалпы табысты тап." },
      { title: "Емтиханға дайындық", story: "Студентте W сағат бар. n тақырыптың әрқайсысына wᵢ сағат керек және ол vᵢ ұпай береді. Әр тақырыпты бір рет оқуға болады. Ең көп неше ұпай жинауға болады?" },
    ],
    io: ["Бірінші жолда n және W. Келесі n жолда wᵢ және vᵢ.", "Бір сан: салмағы W-дан аспайтын ең үлкен жалпы құндылық."],
    limits: "1 ≤ n ≤ 40, 1 ≤ W ≤ 1000, 1 ≤ wᵢ ≤ 1000, 0 ≤ vᵢ ≤ 10⁶",
    tests: (r) => {
      const T2 = (it, W, tag) => ({ in: inp(`${it.length} ${W}`, ...it.map(([w, v]) => `${w} ${v}`)), d: [it, W], tag });
      const items = (n, wmax, vmax) => Array.from({ length: n }, () => [r.int(1, wmax), r.int(0, vmax)]);
      return [T2([[1, 1], [3, 4], [4, 5], [5, 7]], 7, "мысал"), T2([[5, 10]], 4, "мысал"), T2([[r.int(1, 9), r.int(1, 99)]], 10, "шекті"), T2([[2, 10], [5, 3]], 6, "тұзақ"), T2([[3, 9], [4, 5], [2, 1]], 9, "тұзақ"),
        T2(items(10, 20, 50), r.int(20, 60), "кездейсоқ"), T2(items(25, 100, 1000000), r.int(200, 700), "кездейсоқ"), T2(items(40, 60, 1000000), 1000, "үлкен")];
    },
    solve: ([it, W]) => { const dp = Array(W + 1).fill(0); for (const [w, v] of it) for (let c = W; c >= w; c--) dp[c] = Math.max(dp[c], dp[c - w] + v); return outl(dp[W]); },
    ref: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, W;
    cin >> n >> W;
    vector<int> w(n), v(n);
    for (int i = 0; i < n; i++) cin >> w[i] >> v[i];
    // <шешім>
    vector<long long> dp(W + 1, 0);
    for (int i = 0; i < n; i++)
        for (int c = W; c >= w[i]; c--)
            if (dp[c - w[i]] + v[i] > dp[c]) dp[c] = dp[c - w[i]] + v[i];
    cout << dp[W] << endl;
    // </шешім>
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int W = sc.nextInt();
        int[] w = new int[n], v = new int[n];
        for (int i = 0; i < n; i++) {
            w[i] = sc.nextInt();
            v[i] = sc.nextInt();
        }
        // <шешім>
        long[] dp = new long[W + 1];
        for (int i = 0; i < n; i++)
            for (int c = W; c >= w[i]; c--)
                if (dp[c - w[i]] + v[i] > dp[c]) dp[c] = dp[c - w[i]] + v[i];
        System.out.println(dp[W]);
        // </шешім>
    }
}
`,
    },
    wrong: [
      { id: "asc", kind: "wa", why: "Салмақ циклін өсу ретімен жүргізу: жаңартылған dp[c − w] қайта пайдаланылып, бір зат бірнеше рет алынады (шексіз рюкзак).", both: [["for (int c = W; c >= w[i]; c--)", "for (int c = w[i]; c <= W; c++)"]] },
      { id: "rec", kind: "tle", why: "Барлық 2ⁿ ішжиынды рекурсиямен тексеру (есте сақтаусыз).",
        body: { cpp: "cout << best(0, W, w, v) << endl;", java: "System.out.println(best(0, W, w, v));" },
        cpp: [["int main() {", "long long best(int i, int cap, vector<int>& w, vector<int>& v) {\n    if (i == (int) w.size()) return 0;\n    long long r = best(i + 1, cap, w, v);\n    if (w[i] <= cap) {\n        long long t = best(i + 1, cap - w[i], w, v) + v[i];\n        if (t > r) r = t;\n    }\n    return r;\n}\n\nint main() {"]],
        java: [["public static void main(String[] args) {", "static long best(int i, int cap, int[] w, int[] v) {\n    if (i == w.length) return 0;\n    long r = best(i + 1, cap, w, v);\n    if (w[i] <= cap) {\n        long t = best(i + 1, cap - w[i], w, v) + v[i];\n        if (t > r) r = t;\n    }\n    return r;\n}\n\npublic static void main(String[] args) {"]] },
    ],
    idea: "dp[c] - сыйымдылығы c болғанда, қаралған заттармен жинауға болатын ең үлкен құндылық. Әр затты кезекпен қосамыз. Бір өлшемді массивте c-ны үлкенінен кішісіне қарай жүргізу маңызды: сонда dp[c − w] әлі осы затсыз есептелген мән болып тұрады да, зат бір-ақ рет алынады.",
    cx: "O(n·W)",
    hints: ["Әр зат үшін: аламыз не алмаймыз. Бірақ 2ⁿ нұсқаны тексеру тым баяу.", "DP: dp[c] = c сыйымдылықтағы ең үлкен құндылық. Затты бір рет қана алу үшін циклдың бағытына назар аудар.", "dp[0..W] = 0\nәр зат (w, v) үшін:\n    c = W..w (КЕМУ ретімен):\n        dp[c] = max(dp[c], dp[c - w] + v)\ndp[W]-ді шығар"] });

  // ================================================================ «Паттернді таны» сұрағы
  T({ id: "x-pattern", kind: "pattern", level: 6, skills: ["freq", "twoptr", "window", "prefix", "bsearch", "stack", "backtrack", "dp"], title: "Паттернді таны",
    gen: (r, lang) => {
      const def = r.pick(PROBLEMS);
      const skin = r.pick(def.skins);
      const pat = PBY[def.pattern];
      const others = r.shuffle(PATTERNS.filter((p) => p.id !== def.pattern)).slice(0, 3);
      const options = r.shuffle([pat, ...others]);
      return {
        kind: "pattern", prompt: "Бұл есепті тиімді шешуге қай паттерн ең жарамды?", code: "", statement: `${skin.title}. ${skin.story}`, limitsText: def.limits,
        options: options.map((p) => p.kk), answer: options.indexOf(pat), skills: [def.pattern], pattern: def.pattern, source: def.id,
        explain: `<p><strong>${pat.kk}.</strong> ${pat.idea}</p><p>Белгілері: ${pat.signals.map(esc).join(" ")}</p>`,
        hints: ["Шектеулерге қара: n қаншалықты үлкен? Қандай күрделілік жарайды?", pat.signals[0], `Негізгі сұрақ: ${def.title.toLowerCase()}.`, `Жауап: ${pat.kk}.`],
        traceable: false,
      };
    } });

  XLG.PATTERNS = PATTERNS; XLG.PBY = PBY; XLG.demos = demos; XLG.judge = judge; XLG.VERDICT = VERDICT; XLG.PROBLEMS = PROBLEMS; XLG.TIER = TIER; XLG.patchCode = patch;
})(typeof window !== "undefined" ? window : globalThis);
