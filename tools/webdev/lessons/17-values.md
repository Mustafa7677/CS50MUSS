---
stage: js
title: Айнымалылар мен дерек типтері
lead: Осы сабақтан бастап бет есептей алады. Баға мен санды бір рет атап қоясың, қалғанын код өзі шығарады. Соңында сан мен мәтінді шатастырмай, жеті шағын есепті шешіп, өз бағдарламаңды жазасың.
time: 75
goals:
- Мәнді `const` пен `let` арқылы атап сақтау
- Сан, мәтін және логикалық мәнді ажырату
- Есептің нәтижесін дайын сөйлемге қойып, консольге шығару
- Мәтін болып келген санды есепке дайындау
- Скриптті бетке қосып, қате хабарын оқу
terms:
- консоль | console | Код өз хабарын шығаратын терезе. Оны әзірлеуші көреді, бетке кірген адам әдетте көрмейді.
- айнымалы | variable | Мәнге берілген ат. Кодта сол ат тұрған жерде мәннің өзі алынады.
- меншіктеу | assignment | Теңдік белгісінің оң жағындағы мәнді сол жақтағы атқа беру.
- дерек типі | data type | Мәннің түрі: сан, мәтін, иә не жоқ. Онымен қандай амал жасауға болатынын анықтайды.
- логикалық мән | boolean | Екі жауаптың бірі: `true` (иә) не `false` (жоқ).
- үлгі литерал | template literal | Кері тырнақшаға алынған мәтін. Ішіндегі `${…}` орнына есептің нәтижесі қойылады.
- типті түрлендіру | type conversion | Мәннің түрін ауыстыру, мысалы `"15"` мәтінінен 15 санын жасау.
- қатаң теңдік | strict equality | `===` белгісімен жасалатын салыстыру: түрі де, мәні де бірдей болса ғана `true` береді.
recap:
- Код жоғарыдан төмен орындалады. Қате шыққан жолда тоқтайды, консольге қызыл хабар түседі.
- Өзгермейтін мәнге `const`, өзгеретініне `let` жазылады. `=` белгісі - теңдік емес, меншіктеу.
- Негізгі типтер - `string`, `number`, `boolean`. Мәні жоқ болса, `undefined` не `null`. Типті `typeof` көрсетеді.
- `%` бөлудің қалдығын береді, `Math.floor` төмен қарай, `Math.round` жақын бүтін санға дөңгелектейді.
- Кері тырнақша ішіндегі `${…}` орнына айнымалының мәні не есептің нәтижесі қойылады.
- Екі жақтың бірі мәтін болса, `+` қоспайды, жалғайды. Формадан келген мәнді алдымен `Number(…)` арқылы санға айналдыр.
- Салыстыруға `===` керек. Жауабы - `true` не `false`.
---
## Есепті код шығарады {#start}

Сынып театрға барады. Қанша оқушы баратыны соңғы күнге дейін өзгеріп тұрады, сондықтан жиналатын ақшаны қайта-қайта есептеу керек. Мына төрт жол сол жұмысты өзі істейді.

:::live tickets
@ note: `count` мәнін 27 қылып өзгерт те, «Іске қосу» батырмасын бас. Жиналатын ақша өзі қайта есептеледі.
=== script.js
const price = 1200;
const count = 24;

console.log("Оқушы саны:", count);
console.log(`Жинайтын ақша: ${price * count} теңге`);
:::

Бұл - JavaScript коды. HTML мазмұнды белгілейді, CSS оны безендіреді, ал JavaScript әрекет жасайды: есептейді, салыстырады, кейін бетті де өзгертеді. Әр жолы - бір **нұсқау** (statement). Браузер оларды жоғарыдан төмен, бірінен кейін бірін орындайды.

- `const price = 1200;` 1200 санына `price` деген ат береді. Енді `price` деп жазсаң, оның орнына 1200 алынады.
- `price * count` екі санды көбейтеді. Көбейту белгісі - жұлдызша.
- `console.log(…)` жақшаның ішіндегісін **консольге** (console) шығарады. Үтір қойсаң, бір жолға бірнеше мән шығады.
- `"Оқушы саны:"` - тырнақшаға алынған мәтін. Ол есептелмейді, сол күйінде шығады.
- `;` нұсқаудың соңын білдіреді.
- Кері тырнақша мен `${…}` белгісін [төртінші бөлімде](#ops) талдаймыз.

Консоль - әзірлеушінің терезесі. Бетке кірген адам оны әдетте көрмейді, ал сен кодтың не істеп жатқанын содан оқисың.

HTML-де тегті ұмытсаң, браузер үндемей өткізіп жіберетін. JavaScript олай кешірмейді:

:::live typo
@ error: expected
@ note: `prise` сөзін `price` қылып түзет. «Есеп бітті» деген жол енді неге шықты?
=== script.js
const price = 1200;

console.log("Есеп басталды");
console.log(prise * 2);
console.log("Есеп бітті");
:::

`prise` деген ат еш жерде жасалмаған. Код сол жолға жеткенде тоқтады, сондықтан соңғы жол орындалмай қалды.

Қызыл хабарда қатенің түрі (`ReferenceError`), себебі және жолы жазылады. Ағылшынша мәтіні браузерге қарай сәл өзгеше болады, ал осы беттегі консоль оның астына қазақша түсіндірме қосады. Қате шықса, алдымен көрсетілген жолды қара.

## Мәнге ат беру: const және let {#vars}

Мәнге берілген атты **айнымалы** (variable) дейді. Оны `const` не `let` сөзінен бастап жасайсың. Мұны «айнымалыны жариялау» деп те айтады, қате туралы хабарда осы сөз кездеседі.

:::live score
@ note: «Қыран» тағы үш ұпай алды. Соңына екі жол қосып, консольге `Қыран 8` деген үшінші жолды шығар.
=== script.js
const team = "Қыран";
let score = 0;

score = score + 3;
console.log(team, score);

score = score + 2;
console.log(team, score);
:::

`const` арқылы берілген мәнді кейін ауыстыруға болмайды, `let` арқылы берілгенін ауыстыруға болады. Команданың аты ойын бойы бір қалыпта тұрады, ал ұпай өсіп отырады. Көп әзірлеуші былай істейді: алдымен `const` жазады, мәні өзгеретін болса ғана оны `let` қылады. Сонда кодты оқыған адам қайсысы өзгеретінін бірден көреді.

`=` белгісі математикадағы теңдікті білдірмейді. Ол - нұсқау: оң жағын есепте де, нәтижесін сол жақтағы атқа бер. Мұны **меншіктеу** (assignment) дейді. Сондықтан `score = score + 3` жазуында қайшылық жоқ: ескі мән алынады, оған 3 қосылады, нәтиже қайтадан `score` болады. `let` сөзі бір рет, айнымалы жасалған жолда ғана жазылады.

:::predict copy
@ q: `best` айнымалысына `score` мәні берілді, сосын `score` өзгерді. Консольге не шығады?
=== script.js
let score = 10;
const best = score;
score = 15;
console.log(best);
=== options
* 15
*! 10
* 25
* score
=== why
Меншіктеу кезінде `best` 10 санының өзін алды. `score` атымен байланыс қалмайды, сондықтан ол кейін қалай өзгерсе де, `best` сол күйінде тұрады.
:::

### Қандай ат беруге болады {#names}

- Атты латын әрпімен жазады: басқа елдегі әзірлеуші де оқи алады.
- Ішінде цифр болады, бірақ бірінші таңба цифр болмайды. Бос орын да, сызықша да тұрмайды.
- Ат бірнеше сөзден құралса, екінші сөзден бастап әрқайсысы бас әріптен басталады: `ticketPrice`, `playerCount`.
- `price` пен `Price` - екі бөлек ат.
- Ат мәннің не екенін айтсын: `x` емес, `price`.

:::warn
`const` айнымалысына жаңа мән берсең, код тоқтайды: `TypeError: Assignment to constant variable.` Мән шынымен өзгеруі керек болса, айнымалы жасалған жолдағы `const` сөзін `let` қыл.

Екінші тұзақ - пернетақта. Қазақша `с` мен латын `c` экранда бірдей көрінеді, бірақ компьютерге олар екі бөлек таңба. Ат дұрыс жазылған сияқты, ал консоль `is not defined` десе, сол сөзді латын пернетақтасымен қайта тер.
:::

## Мәннің типі {#types}

Кітапхана бір кітап туралы төрт мәлімет сақтайды: атауы, бетінің саны, салмағы және сөреде бар-жоғы. `typeof` әрқайсысының типін көрсетеді.

:::live types
@ note: `450` санын тырнақшаға ал: `"450"`. Консольдегі жазу өзгермейді, ал типі басқа болып шығады.
=== script.js
const title = "Дала ертегілері";
const pages = 450;
const weight = 0.7;
const inStock = true;

console.log(title, typeof title);
console.log(pages, typeof pages);
console.log(weight, typeof weight);
console.log(inStock, typeof inStock);
:::

Мәннің түрін **дерек типі** (data type) дейді. Онымен қандай амал жасауға болатыны соған байланысты.

| Тип | Мысалы | Қайда керек |
|---|---|---|
| `string` | `"Дала ертегілері"`, `"7А"` | атау, хабар, сынып |
| `number` | `450`, `0.7`, `-30` | баға, сан, температура |
| `boolean` | `true`, `false` | иә не жоқ: сөреде бар ма, ашық па |
| `undefined` | `undefined` | айнымалы бар, мәні әлі берілмеген |
| `null` | `null` | «мұнда мән жоқ» деп әдейі жазылған |

Бүтін сан мен бөлшек сан - бір тип. Бөлшек үтірмен емес, нүктемен жазылады: `0.7`. Цифрдан тұрса да, қосып-азайтпайтын мәнді, мысалы пошта индексін, мәтін қылып сақтайды: `"010000"`. Сан қылып сақтасаң, басындағы нөл жоғалады.

Соңғы екі тип былай кездеседі:

```js
let winner;
console.log(winner);
// undefined: жарыс әлі біткен жоқ

winner = null;
// жарыс бітті, жеңімпаз анықталмады
```

`//` белгісінен жолдың соңына дейінгі жазу - түсініктеме. HTML-дегі `<!-- -->` сияқты, браузер оны орындамайды.

:::deep неге null типі «object» болып шығады
`console.log(typeof null)` жазсаң, `object` шығады. Бұл - тілдің 1995 жылғы алғашқы нұсқасынан қалған қате. Оны түзетсе, ескі сайттардың бір бөлігі бұзылуы мүмкін, сондықтан ол сол күйінде қалды. Мәннің `null` екенін `typeof` емес, `===` арқылы тексереді.
:::

## Есеп пен дайын сөйлем {#ops}

Амалдардың көбі математикадағыдай. Жаңасы - қалдық пен дәреже:

| Жазылуы | Мағынасы | Нәтижесі |
|---|---|---|
| `17 + 5` | қосу | `22` |
| `17 - 5` | азайту | `12` |
| `17 * 5` | көбейту | `85` |
| `17 / 5` | бөлу | `3.4` |
| `17 % 5` | бөлудің қалдығы | `2` |
| `17 ** 2` | дәрежеге шығару | `289` |

Қалдық сағат пен минутты бөлгенде керек болады.

:::live film
@ note: `total` мәнін 90, сосын 59 қыл. Екінші жағдайда сағат неге нөл болды?
=== script.js
const total = 135;
const hours = Math.floor(total / 60);
const minutes = total % 60;

console.log(`Фильм ${hours} сағат ${minutes} минутқа созылады.`);
:::

135-ті 60-қа бөлсең, `2.25` шығады. `Math.floor(…)` жақшадағы санды төмен қарай дөңгелектейді, сонда 2 сағат қалады. `%` бөлгеннен артылғанын береді: екі сағатты алып тастаса, 15 минут қалады. Жақын бүтін санға дөңгелектеу керек болса, `Math.round(…)` бар.

Соңғы жолдағы мәтін кері тырнақшаға алынған. Мұндай мәтінді **үлгі литерал** (template literal) дейді: `${…}` ішіне **өрнек** (expression), яғни мән беретін кез келген жазу сыяды, орнына сол мән қойылады. Кәдімгі тырнақшаның ішінде бұл белгі жұмыс істемейді, сол күйінде шыға береді. Кері тырнақша латын пернетақтасында көбіне `Esc` пернесінің астында тұрады.

:::predict average
@ q: Үш сабақтың бағасынан орташа мән шығармақ болды. Консольге не шығады?
=== script.js
const a = 4;
const b = 5;
const c = 3;
console.log(a + b + c / 3);
=== options
* 4
* 3
*! 10
* 12
=== why
Математикадағыдай, бөлу қосудан бұрын орындалады: `c / 3` бірге тең, сосын 4 + 5 + 1 = 10. Орташа мән керек болса, қосындыны жақшаға ал: `(a + b + c) / 3`.
:::

:::deep неге `0.1 + 0.2` дәл `0.3` емес
`console.log(0.1 + 0.2)` жазсаң, `0.30000000000000004` шығады. Компьютер санды екілік жүйеде сақтайды, ал `0.1` ол жүйеде шексіз бөлшек болып кетеді де, жуықталады. Python тілінде де дәл осы сан шығады. Сондықтан ақшаны бүтін санмен есептейді, ал бөлшек шықса, `Math.round` арқылы дөңгелектейді.
:::

## Сан ба, мәтін бе {#convert}

Формаға адам сан терсе де, код оны мәтін қылып алады. Келесі екі нәтиже осыдан шығады.

:::predict typed
@ q: `typed` - формадан келген мән. Консольге не шығады?
=== script.js
const typed = "15";
const extra = 5;
console.log(typed + extra, typed - extra);
=== options
* 20 10
* 155 155
* 20 NaN
*! 155 10
=== why
Екі жақтың бірі мәтін болса, `+` қоспайды, жалғайды: `"15"` пен `5` қатар тұрып, `"155"` болды. Мәтінді азайтуға болмайды, сондықтан `-` екі жағын да санға айналдырып, 10 шығарды.
:::

Мұндай тосын нәтижеге сенбей, типті өзің ауыстырған дұрыс. Мәннің типін ауыстыруды **типті түрлендіру** (type conversion) дейді. `Number(…)` мәтіннен сан, `String(…)` саннан мәтін жасайды.

:::live convert
@ note: `apples` мәнін `"2 кг"`, сосын `"2,5"`, соңында `"2.5"` қылып көр. Қайсысы санға айналды?
=== script.js
const apples = "2";
const pears = "3";

console.log(apples + pears);
console.log(Number(apples) + Number(pears));
:::

Санға айналмайтын мәтіннен `NaN` (Not a Number) шығады. Бұл - «сан болмады» деген белгі. Онымен жасалған есептің бәрі де `NaN` болады, сондықтан консольден `NaN` көрсең, есепке мәтін кіріп кеткен жерді ізде. Бөлшекті үтірмен терген адам да осындай нәтиже алады.

Екі мәннің бірдей екенін `===` тексереді. Бұл - **қатаң теңдік** (strict equality): типі басқа болса, мәндер тең деп саналмайды. Салыстырудың жауабы - **логикалық мән** (boolean):

```js
console.log("7" === 7); // false
console.log(Number("7") === 7); // true
console.log(8 > 5); // true
console.log(5 >= 8); // false
```

`>=` «үлкен не тең», `<=` «кіші не тең» дегенді білдіреді. Екеуі де екі таңбамен теріледі, теңдік белгісі соңында тұрады.

:::warn
`=`, `==`, `===` - үш бөлек белгі. Бір `=` салыстырмайды, мән береді. `==` салыстырмас бұрын типтерді өзі ауыстырып жібереді, сөйтіп `"" == 0` да `true` болып шығады. Екі мәнді салыстырғанда үш теңдік белгісін қой.
:::

## Скрипт бетке қалай қосылады {#script}

Осыған дейін код бөлек орындалып келді. Нағыз бетте ол жеке файлда тұрады, ал HTML оны `<script>` тегімен шақырады.

:::live page
@ kind: web
@ view: both
@ height: 200
@ note: `script.js` ішінде `count` мәнін өзгерт: консоль де, бет те жаңарады. Сосын `index.html` ішінен `script.js` жолын өшір: абзац «Әлі есептелген жоқ» күйінде қалады.
=== script.js
const price = 1200;
const count = 24;
const total = price * count;

console.log(`Есеп дайын: ${total} теңге`);
=== index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Театрға барамыз</title>
  <script src="script.js" defer></script>
  <script src="show.js" defer></script>
</head>
<body>
  <h1>Театрға барамыз</h1>
  <p id="info">Әлі есептелген жоқ</p>
</body>
</html>
=== show.js
// Дайын файл: есептің нәтижесін бетке шығарады
document.querySelector("#info").textContent = `${count} оқушы, барлығы ${total} теңге`;
:::

`src` - файлдың аты. `defer` сөзі браузерге «алдымен бетті толық оқы, скриптті сосын іске қос» дейді. `show.js` - дайын берілген файл, ол нәтижені бетке жазады. Мұндай кодты [DOM сабағында](week-24.html) өзің жазуды үйренесің.

:::do
1. VS Code ішінде `menin-betim` бумасын аш, `index.html` жанынан `script.js` деген файл құр.
2. `index.html` ішіндегі `<head>` бөліміне `<script src="script.js" defer></script>` жолын қос.
3. `script.js` ішіне `console.log("Код қосылды");` деп жазып, екі файлды да сақта.
4. Бетті браузерде ашып, `F12` бас (macOS-та `Cmd + Option + I`), сосын Console қойындысына өт.
5. Кодты өзгерткен сайын сақтап, бетті `F5` арқылы жаңарт. Қате шықса, хабардың жанындағы `script.js:4` сияқты жазуды бас: браузер сол жолды ашады.
:::

:::note
Бөтен адам «консольге мынаны көшіріп қой» десе, көшірме. Консольдегі код сол сайтта сенің атыңнан әрекет жасай алады: хабар жібереді, жазбаңды өшіреді.
:::

Енді тапсырмалар. Әр файлдың басында берілген мәндер тұр. «Тексеру» сол мәндерді ауыстырып, кодыңды қайта іске қосады, сондықтан жауапты қолмен жазсаң, өтпейді. Берілген айнымалылардың атын өзгертпе.

:::task book
@ level: 1
@ title: Кітап карточкасы
=== text
Кітапхананың бағдарламасы консольге үш жол шығаруы керек:

```text
Кітап: Дала ертегілері
Оқылғаны: 120 бет
Қалғаны: 330 бет
```

Бірінші жол дайын. Қалған екеуін қос, соңғы санды код өзі есептесін. Тексеру `title`, `pages`, `read` мәндерін ауыстырып көреді.
=== start script.js
const title = "Дала ертегілері";
const pages = 450;
const read = 120;

console.log(`Кітап: ${title}`);
=== ref script.js
const title = "Дала ертегілері";
const pages = 450;
const read = 120;

console.log(`Кітап: ${title}`);
console.log(`Оқылғаны: ${read} бет`);
console.log(`Қалғаны: ${pages - read} бет`);
=== tests
- Берілген кітаптың үш жолы да дұрыс :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ title: "Дала ертегілері", pages: 450, read: 120 }, ["Кітап: Дала ертегілері", "Оқылғаны: 120 бет", "Қалғаны: 330 бет"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Кітап өзгерсе, есеп те өзгереді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ title: "Ақ қайың", pages: 96, read: 31 }, ["Кітап: Ақ қайың", "Оқылғаны: 31 бет", "Қалғаны: 65 бет"]], [{ title: "Ақ қайың", pages: 200, read: 200 }, ["Оқылғаны: 200 бет", "Қалғаны: 0 бет"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Бірінші жол қалай жазылғанына қара: кері тырнақша, мәтін, `${…}` ішінде айнымалы. Екінші жол да дәл сондай.
- `${…}` ішіне айнымалының аты ғана емес, есеп те сыяды. Қалған бет - барлығынан оқылғанын азайтқанда шығатын сан.
- Екінші жолда `${read}`, үшінші жолда `${pages - read}` тұрады. Екеуінің де соңында «бет» сөзін ұмытпа.
=== after
330 санын еш жерде жазған жоқсың, ол екі айнымалыдан шықты. Ертең 50 бет оқылса, бір ғана санды өзгертесің.
:::

:::task run
@ level: 1
@ type: fix
@ title: Есептегіш тоқтап қалды
=== text
Дәурен үш жаттығуда жүгірген жолын қосып отыр, бірақ код қате беріп тоқтады. Іске қос та, қызыл хабарды оқы: онда қатенің себебі мен жолы жазылған.

Түзетілген код `Барлығы: 14 км` деген жол шығарады. Тексеру `first`, `second`, `third` мәндерін ауыстырып көреді.
=== start script.js
const first = 5;
const second = 3;
const third = 6;

const distance = 0;
distance = distance + first;
distance = distance + second;
distance = distance + third;

console.log(`Барлығы: ${distance} км`);
=== ref script.js
const first = 5;
const second = 3;
const third = 6;

let distance = 0;
distance = distance + first;
distance = distance + second;
distance = distance + third;

console.log(`Барлығы: ${distance} км`);
=== tests
- Код соңына дейін жетеді, 14 км шығады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ first: 5, second: 3, third: 6 }, ["Барлығы: 14 км"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа қашықтықтарды да қосады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ first: 2, second: 4, third: 1 }, ["Барлығы: 7 км"]], [{ first: 10, second: 0, third: 3.5 }, ["Барлығы: 13.5 км"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Хабардың мағынасы: `const` арқылы жасалған айнымалыға жаңа мән беріліп жатыр. Қай айнымалының мәні бірнеше рет өзгереді?
- Мәні өзгеретін айнымалы `const` арқылы емес, басқа сөз арқылы жасалады.
- Бір сөзді ауыстыру жеткілікті: `let distance = 0;`. Қалған жолдар дұрыс.
=== after
Хабар 6-жолды көрсетті, ал түзететін жер 5-жолда тұр. Қате көрінген жол мен қате жасалған жол жиі бөлек болады.
:::

:::task bus
@ level: 2
@ title: Автобустағы есеп
=== text
Отбасы автобусқа мінді. Ересек билеті мен бала билетінің бағасы бөлек, жүргізушіге `paid` теңге берілді. Код екі жол шығарсын:

```text
Жол ақысы: 420 теңге
Қайтарым: 80 теңге
```

Екі санды да айнымалылардан есепте. Тексеру бес айнымалының бәрін ауыстырып көреді.
=== start script.js
const adults = 2;
const children = 3;
const adultPrice = 120;
const childPrice = 60;
const paid = 500;
=== ref script.js
const adults = 2;
const children = 3;
const adultPrice = 120;
const childPrice = 60;
const paid = 500;

const fare = adults * adultPrice + children * childPrice;

console.log(`Жол ақысы: ${fare} теңге`);
console.log(`Қайтарым: ${paid - fare} теңге`);
=== tests
- Екі ересек пен үш балаға дұрыс есептейді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ adults: 2, children: 3, adultPrice: 120, childPrice: 60, paid: 500 }, ["Жол ақысы: 420 теңге", "Қайтарым: 80 теңге"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа отбасыға да дұрыс есептейді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ adults: 1, children: 0, adultPrice: 120, childPrice: 60, paid: 200 }, ["Жол ақысы: 120 теңге", "Қайтарым: 80 теңге"]], [{ adults: 3, children: 5, adultPrice: 150, childPrice: 75, paid: 1000 }, ["Жол ақысы: 825 теңге", "Қайтарым: 175 теңге"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Алдымен қағазда есепте: екі ересек қанша төлейді, үш бала қанша төлейді? Сосын екеуін қос.
- Жол ақысы екі рет керек: шығару үшін де, қайтарымды табу үшін де. Оны бөлек айнымалыға салып қой.
- `const fare = adults * adultPrice + children * childPrice;` Қайтарым - `paid - fare`.
=== after
Көбейту қосудан бұрын орындалады, сондықтан жақша керек болмады. Жол ақысына `fare` деген ат бергендіктен, екінші жолда бүкіл есепті қайталамадың.
:::

:::task scales
@ level: 2
@ type: fix
@ title: Таразы 23 келі дейді
=== text
Сатушы алма мен алмұрттың салмағын формаға терді: 2 және 3. Код 5 келі емес, 23 келі деп шығарды. Қатені тауып түзет, сонда консольге `Барлығы: 5 кг` шығады.

Алғашқы екі жолды өзгертпе: форма мәнді әрдайым мәтін қылып береді. Тексеру басқа салмақтарды да қойып көреді, мысалы `"1.5"` пен `"2.25"`.
=== start script.js
const applesInput = "2";
const pearsInput = "3";

const total = applesInput + pearsInput;
console.log(`Барлығы: ${total} кг`);
=== ref script.js
const applesInput = "2";
const pearsInput = "3";

const total = Number(applesInput) + Number(pearsInput);
console.log(`Барлығы: ${total} кг`);
=== tests
- 2 кг мен 3 кг қосылып, 5 кг болады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ applesInput: "2", pearsInput: "3" }, ["Барлығы: 5 кг"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Формадан келген басқа салмақтарды да қосады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ applesInput: "1.5", pearsInput: "2.25" }, ["Барлығы: 3.75 кг"]], [{ applesInput: "10", pearsInput: "20" }, ["Барлығы: 30 кг"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- `typeof applesInput` нені көрсетеді? Консольге шығарып көр.
- Мәтінді санға айналдыратын функция бар. Қосудан бұрын екі мәнді де содан өткіз.
- `const total = Number(applesInput) + Number(pearsInput);` Қосынды бүтін болып шығуы міндетті емес, сондықтан дөңгелектеме.
=== after
`Number(applesInput + pearsInput)` деп жазсаң, мәтіндер алдымен жалғанып, 23 саны шығар еді. Типті амалдан бұрын түрлендіреді.
:::

:::task swap
@ level: 2
@ title: Орын ауыстыру
=== text
Аружан сол жақта, Санжар оң жақта отыр. Мұғалім екеуіне орын ауыстырып отыруды айтты. `left` пен `right` айнымалыларының мәнін ауыстыратын жолдарды қос, сонда консольге мынау шығады:

```text
Сол жақта: Санжар
Оң жақта: Аружан
```

`console.log` жолдарына тиіспе. Аттарды қолмен жазба: тексеру басқа екі оқушыны отырғызып көреді.
=== start script.js
let left = "Аружан";
let right = "Санжар";

// Екі айнымалының мәнін осы жерде ауыстыр

console.log(`Сол жақта: ${left}`);
console.log(`Оң жақта: ${right}`);
=== ref script.js
let left = "Аружан";
let right = "Санжар";

const saved = left;
left = right;
right = saved;

console.log(`Сол жақта: ${left}`);
console.log(`Оң жақта: ${right}`);
=== tests
- Санжар сол жақта, Аружан оң жақта :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ left: "Аружан", right: "Санжар" }, ["Сол жақта: Санжар", "Оң жақта: Аружан"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа екі оқушыны да ауыстырады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  run({ left: "Дана", right: "Ерлан" }, 'console.log("left = " + left + ", right = " + right)');
  return L.includes("left = Ерлан, right = Дана") || `Сол жақта Дана, оң жақта Ерлан отырған еді. Код біткенде: ${L[L.length - 1]}`;
=== hints
- `left = right;` деп жазып көр де, консольге қара. Аружанның аты қайда кетті?
- Меншіктеген сәтте ескі мән жоғалады. Оны алдымен үшінші айнымалыға сақтап қой.
- Үш жол жетеді: `const saved = left;`, сосын `left = right;`, соңында `right = saved;`.
=== after
Екі стақандағы сусынды ауыстыру үшін де үшінші стақан керек. Код жолма-жол орындалатындықтан, мәнді жоғалтпас бұрын сақтап қою керек.
:::

:::task lesson
@ level: 2
@ title: Сабақ нешеде бітеді
=== text
Сабақ `startHour` сағат `startMinute` минутта басталып, `lesson` минутқа созылады. Оның қашан бітетінін шығар:

```text
Бітуі: 10 сағат 35 минут
```

Сабақ сол күні бітеді, түн ортасынан асып кетпейді. Тексеру үш айнымалының да мәнін ауыстырады.
=== start script.js
const startHour = 9;
const startMinute = 50;
const lesson = 45;
=== ref script.js
const startHour = 9;
const startMinute = 50;
const lesson = 45;

const end = startHour * 60 + startMinute + lesson;

console.log(`Бітуі: ${Math.floor(end / 60)} сағат ${end % 60} минут`);
=== tests
- 9:50-де басталған 45 минуттық сабақ 10:35-те бітеді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ startHour: 9, startMinute: 50, lesson: 45 }, ["Бітуі: 10 сағат 35 минут"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа уақытта да дұрыс есептейді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ startHour: 8, startMinute: 0, lesson: 40 }, ["Бітуі: 8 сағат 40 минут"]], [{ startHour: 11, startMinute: 15, lesson: 45 }, ["Бітуі: 12 сағат 0 минут"]], [{ startHour: 13, startMinute: 59, lesson: 150 }, ["Бітуі: 16 сағат 29 минут"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Сағат пен минутты бірге қосу қиын. Алдымен бәрін минутқа айналдыр: тәулік басталғалы неше минут өтті?
- 9 сағат 50 минут - бұл `9 * 60 + 50` минут. Оған сабақтың ұзақтығын қос та, фильм туралы мысалдағыдай қайтадан сағат пен минутқа бөл.
- `const end = startHour * 60 + startMinute + lesson;` Сағаты - `Math.floor(end / 60)`, минуты - `end % 60`.
=== after
Бірлігі әртүрлі шамаларды алдымен бір бірлікке келтіріп, есептеп, соңында қайта бөлдің. Уақыт, қашықтық, салмақ есептерінің көбі осылай шығады.
:::

:::task receipt
@ level: 3
@ title: Дүкен түбіртегі
=== text
Дүкеннің бағдарламасы түбіртек басып шығарады. Баға формадан мәтін болып келген, жеңілдік пайызбен берілген. Код бес жол шығарсын:

```text
Ұн, 3 дана
Жеңілдіксіз: 14970 теңге
Жеңілдік: 1796 теңге
Төлейтінің: 13174 теңге
Тегін жеткізу: true
```

- Жеңілдік - жеңілдіксіз соманың `discount` пайызы, жақын бүтін санға дөңгелектелген.
- Төлейтінің - жеңілдіксіз сома мен дөңгелектелген жеңілдіктің айырмасы.
- Төленетін сома 10000 теңге не одан көп болса, соңғы жолда `true`, әйтпесе `false` тұрады. Бұл сөзді қолмен жазба, оны салыстыру берсін.

Тексеру төрт айнымалының бәрін ауыстырып көреді.
=== start script.js
const item = "Ұн";
const priceInput = "4990";
const count = 3;
const discount = 12;
=== ref script.js
const item = "Ұн";
const priceInput = "4990";
const count = 3;
const discount = 12;

const full = Number(priceInput) * count;
const saved = Math.round((full * discount) / 100);
const total = full - saved;

console.log(`${item}, ${count} дана`);
console.log(`Жеңілдіксіз: ${full} теңге`);
console.log(`Жеңілдік: ${saved} теңге`);
console.log(`Төлейтінің: ${total} теңге`);
console.log(`Тегін жеткізу: ${total >= 10000}`);
=== tests
- Ұнның түбіртегінде бес жол да дұрыс :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ item: "Ұн", priceInput: "4990", count: 3, discount: 12 }, ["Ұн, 3 дана", "Жеңілдіксіз: 14970 теңге", "Жеңілдік: 1796 теңге", "Төлейтінің: 13174 теңге", "Тегін жеткізу: true"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа тауарға да есептейді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ item: "Күріш", priceInput: "890", count: 5, discount: 10 }, ["Күріш, 5 дана", "Жеңілдіксіз: 4450 теңге", "Жеңілдік: 445 теңге", "Төлейтінің: 4005 теңге", "Тегін жеткізу: false"]], [{ item: "Ірімшік", priceInput: "355", count: 3, discount: 7 }, ["Жеңілдік: 75 теңге", "Төлейтінің: 990 теңге"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Тура 10000 теңгеде де жеткізу тегін :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ item: "Шай", priceInput: "1250", count: 8, discount: 0 }, ["Төлейтінің: 10000 теңге", "Тегін жеткізу: true"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Бірден шығаруға асықпа. Алдымен үш санды тауып, әрқайсысына ат бер: жеңілдіксіз сома, жеңілдік, төленетін сома.
- Баға - мәтін, сондықтан оны `Number` арқылы өткіз. Пайызды табу үшін соманы пайызға көбейтіп, 100-ге бөл де, `Math.round` ішіне ал.
- `const saved = Math.round((full * discount) / 100);` Соңғы жолда `${total >= 10000}` деп жазсаң, салыстырудың жауабы өзі шығады.
=== after
Көбейту `"4990"` мәтінін өзі-ақ санға айналдырар еді, бірақ қосуға келгенде сол мәтін жалғанып кетеді. Сондықтан формадан келген мәнді бірінші жолда-ақ түрлендіріп алған сенімді.
:::

:::task own
@ level: 3
@ title: Өз есебің
=== text
Өз өміріңнен санауға тұратын бір нәрсе тап: аптасына қанша уақыт жолда өтеді, айына қанша су ішесің, жинаған ақшаң неге жетеді. Сол есепті шығаратын бағдарлама жаз:

- кемінде бір мәтін айнымалы және кемінде екі сан айнымалы бар, аттары мағыналы (үш әріптен кем емес);
- консольге кемінде үш жол шығады;
- кемінде бір санды қолмен жазбай, код есептеп шығарады;
- екі сан айнымалының әрқайсысын өзгертсең, консольдегі нәтиже де өзгереді.

Өзіңнің мекенжайың мен телефон нөміріңді кодқа жазба.
=== start script.js
// 1. Берілген мәндерге ат бер

// 2. Есепте

// 3. Нәтижені сөйлем қылып шығар
=== ref script.js
const route = "Үйден мектепке дейін";
const minutesOneWay = 25;
const daysPerWeek = 5;

const week = minutesOneWay * 2 * daysPerWeek;
const hours = Math.floor(week / 60);

console.log(`${route}: ${minutesOneWay} минут`);
console.log(`Аптасына жолда ${week} минут өтеді`);
console.log(`Бұл - ${hours} сағат ${week % 60} минут`);
=== tests
- Мәтін және сан айнымалылары бар, аттары мағыналы :: const all = [...src("script.js").matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(["'`]|-?\d)?/g)], s = all.filter((m) => /["'`]/.test(m[2] || "")).length, n = all.filter((m) => /\d/.test(m[2] || "")).length, short = all.find((m) => m[1].length < 3);
  return (s >= 1 && n >= 2 && !short) || (short ? `«${short[1]}» деген ат мәннің не екенін айтпайды: ұзынырақ ат бер` : `Мәтін айнымалы: ${s} (кемінде 1 керек), сан айнымалы: ${n} (кемінде 2 керек)`);
- Консольде кемінде үш жол бар :: logs.length >= 3 || `Қазір консольде ${logs.length} жол бар, кемінде үшеу керек`
- Кемінде бір санды код есептеп шығарған :: const given = src("script.js").match(/\d+(?:\.\d+)?/g) || [], shown = logs.join(" ").match(/\d+(?:\.\d+)?/g) || [];
  return shown.some((x) => !given.includes(x)) || "Консольдегі сандардың бәрі кодта қолмен жазылған. Кемінде біреуін есеп шығарсын";
- Екі сан айнымалы нәтижеге әсер етеді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  const all = [...src("script.js").matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*-?\d+(?:\.\d+)?\s*(?:;|,|\n|$)/g)].map((m) => m[1]);
  const now = run({}).join("\n"), works = all.filter((k) => run({ [k]: 7919 }).join("\n") !== now);
  return works.length >= 2 || `Мәнін өзгерткенде нәтижесі де өзгеретін сан айнымалы: ${works.length}. Кемінде екеу керек`;
=== hints
- Алдымен қағазға бір сөйлем жаз: «…-ды …-ға көбейтсем, … шығады». Ондағы сандар - берілген айнымалылар, жауабы - код есептейтін мән.
- Берілгенін `const` арқылы жаз, есептің нәтижесіне бөлек ат бер. Сосын үш сөйлем құрап, әрқайсысына `${…}` қой.
- Мысалы: `const bottle = 0.5;`, `const perDay = 3;`, есебі - `bottle * perDay * 30`. Үш жолдың бірі: айына қанша литр су ішесің.
=== after
Өз кодыңды бір аптадан кейін оқып көр. Айнымалылардың аты түсінікті болса, не есептегенің бірден еске түседі.
:::

:::quiz
1. Ойыншының аты ойын бойы өзгермейді, ал ұпайы өсіп отырады. Айнымалыларды қалай жасаған дұрыс?
a) Екеуін де `const` арқылы
b) Атын `const`, ұпайын `let` арқылы !
c) Атын `let`, ұпайын `const` арқылы
d) Екеуін де `let` арқылы
> Ұпай `const` болса, бірінші ұпайда-ақ `Assignment to constant variable` шығады. Екеуін де `let` қылсаң, код жүреді, бірақ атты байқамай өзгертіп алсаң, ешкім ескертпейді.

2. Үш нұсқаудан кейін `x` мәні қандай болады?
```js
let x = 5;
x = x + 2;
x = x * 10;
console.log(x);
```
a) `25`
b) `52`
c) `5`
d) `70` !
> Нұсқаулар ретімен орындалады: 5, сосын 7, сосын 70. 25 шығуы үшін қосу мен көбейту бір өрнекте тұруы керек еді: `5 + 2 * 10`.

3. 23 оқушы бес-бестен топқа бөлінді. Топқа кірмей қалғандардың санын қай жазу береді?
a) `23 % 5` !
b) `23 / 5`
c) `23 - 5`
d) `Math.floor(23 / 5)`
> Қалдық - 3 оқушы. `Math.floor(23 / 5)` толық топтардың санын береді, ол 4-ке тең, ал `23 / 5` нәтижесі - `4.6`.

4. Мына жол консольге нені шығарады?
```js
const price = 500;
console.log("Баға: ${price}");
```
a) `Баға: 500`
b) `Баға: price`
c) `Баға: ${price}` !
d) Ештеңе, код қате беріп тоқтайды
> `${…}` кері тырнақшаның ішінде ғана орындалады. Кәдімгі тырнақшада ол - жай таңбалар, сондықтан қате де шықпайды, сан да шықпайды.

5. Формадан `age` мәні `"14"` болып келді. Келесі жылғы жасты қай жазу дұрыс шығарады?
a) `age + 1`
b) `Number(age) + 1` !
c) `Number(age + 1)`
d) `"age" + 1`
> `age + 1` мәтінді жалғап, `"141"` береді. `Number(age + 1)` сол жалғанған мәтінді кейін ғана санға айналдырады, сондықтан 141 шығады. Алдымен түрлендіріп, сосын қосу керек.

6. `let winner;` деп жазылды, мәні берілмеді. `console.log(winner)` не шығарады?
a) `null`
b) `0`
c) Бос жол
d) `undefined` !
> Мәні берілмеген айнымалы `undefined` болады. `null` өздігінен пайда болмайды, оны «мән жоқ» деп әзірлеуші өзі жазады.

7. Кодта `total` айнымалысы бар, ал консольде `ReferenceError: totl is not defined` деп тұр. Не болған?
a) `total` айнымалысының мәні бос
b) `total` ішінде сан емес, мәтін тұр
c) Бір жерде аттың әрпі түсіп қалған !
d) `const` орнына `let` жазылған
> Хабар `totl` деген аттың жоқ екенін айтады. Мәні бос айнымалы мұндай қате бермейді, консольге жай `undefined` шығар еді.

8. Адам формаға салмақты үтірмен терді. `Number("2,5")` не береді?
a) `NaN` !
b) `2.5`
c) `25`
d) `2`
> JavaScript бөлшекті тек нүктемен оқиды, сондықтан бұл мәтін санға айналмайды. Үтір өзі түсіп қалмайды, нүктеге де айналмайды.
:::
