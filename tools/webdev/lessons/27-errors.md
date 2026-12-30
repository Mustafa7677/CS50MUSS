---
stage: js
title: Қателер және жөндеу
lead: Қызыл жазу - ұрыс емес, мекенжай: не болды, қай файлда, қай жолда. Сабақ соңында қатенің себебін тәртіппен табасың, ал бүлінген дерек келсе де, бетің құламай, адамға түсінікті хабар айтады.
time: 75
goals:
- Қате хабарынан түрін, жолын және шақыру стегін оқып, себебін табу
- Бүлінген дерек келгенде қалған жұмысты тоқтатпай жалғастыру
- Өз функциясында дұрыс емес мәнді түсінікті хабармен тоқтату
- Хабары жоқ қатені кездейсоқ емес, тәртіппен іздеу
terms:
- шақыру стегі | call stack | Қате шыққан сәтте әлі бітпеген функциялардың тізімі: басында тоқтаған жер, соңында негізгі код.
- қате объектісі | error object | Не болғаны туралы мәлімет: `name` ішінде түрі, `message` ішінде хабары тұрады.
- қатені ұстау | catch | Код тоқтаудың орнына алдын ала жазылған басқа жолмен жүреді.
- қатені лақтыру | throw | Функция жұмысын тоқтатып, не болғанын шақырған жерге хабарлайды.
- логикалық қате | logic error | Код соңына дейін жүреді, хабар да шықпайды, бірақ нәтижесі дұрыс емес.
- тоқтау нүктесі | debugger breakpoint | Браузер кодты осы жолға жеткенде кідіртіп, айнымалылардың мәнін көрсетеді.
- жөндеу | debugging | Дұрыс емес нәтиженің себебін тауып, кодты түзету.
recap:
- Хабардың бірінші жолы қатенің түрі мен себебін, жанындағы `script.js:8` файлы мен жолын айтады.
- Код тоқтаған жол көбіне кінәлі емес. Бос мән қайдан келгенін шақыру стегімен жүріп табасың.
- `try` ішінде қате шықса, оның қалған жолдары тасталып, `catch` басталады. `finally` қате болса да, болмаса да орындалады.
- `throw new Error("хабар")` функцияны тоқтатады, қатені ең жақын `catch` ұстайды.
- `try` - саған бағынбайтын нәрсеге: адам терген мәтінге, сақталған дерекке, серверге. Өз кодыңның қатесін ұстамай, түзет.
- Бос `catch` қатені жасырады. Ішінде адамға хабар, әдепкі мән не `console.error(error)` болсын.
- Іздеу тәртібі: қайтала, тарылт, бір болжам айт, бір нәрсені өзгерт, қайта сына.
---
## Бүлінген хабар бетті құлатпайды {#survive}

Жайылымдағы жылқылардың мойнында GPS-қарғы бар, әрқайсысы ауылдан қанша алыстағанын хабарлап тұрады. Бүгін байланыс үзіліп, бір хабар жартысынан кесіліп келді.

:::live herd
@ view: both
@ height: 230
@ note: Екінші хабарды `'{"horse":"Торы","km":5.1}'` қылып толықтыр. Сосын біріншісінің соңындағы `}` белгісін өшіріп, қайта іске қос.
=== script.js
const messages = [
  '{"horse":"Ақбоз","km":3.2}',
  '{"horse":"Торы","km":',
  '{"horse":"Қаракер","km":1.4}',
];

const list = document.querySelector("#herd");

for (const message of messages) {
  const item = document.createElement("li");

  try {
    const { horse, km } = JSON.parse(message);
    item.textContent = `${horse}: ауылдан ${km} км`;
  } catch (error) {
    item.textContent = "Бір қарғының хабары бүлініп келді";
    console.log(error.message);
  }

  list.append(item);
}
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Жылқы қайда жүр?</h1>
<ul id="herd"></ul>
=== style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 22px; }
li { margin-block: 6px; }
:::

Екінші мәтін - бүтін JSON емес, сондықтан `JSON.parse` қате береді. Әдетте мұндай жерде код тоқтайды. Бұл жолы тоқтамады: қауіпті жол `try` блогында тұр. Қате шыққанда `catch` блогы іске қосылды да, цикл үшінші хабарға жетті. Мұны **қатені ұстау** (catch) дейді.

`try` болмаса не болар еді?

:::live cut
@ error: expected
@ note: Кесілген жолды тізімнің басына көшір. Енді неше жылқының хабары шықты?
=== script.js
const messages = [
  '{"horse":"Ақбоз","km":3.2}',
  '{"horse":"Торы","km":',
  '{"horse":"Қаракер","km":1.4}',
];

for (const message of messages) {
  const { horse, km } = JSON.parse(message);
  console.log(`${horse}: ауылдан ${km} км`);
}
:::

Қаракердің хабары бүтін еді, бірақ код оған жеткен жоқ: ұсталмаған қате одан кейінгінің бәрін тоқтатады. Жөндеудің бірінші қадамы - осы қызыл жазуды сабырмен оқу.

## Қызыл жазуды оқу {#read}

Шаңғы жарысы, қашықтығы 10 км. Дана мәреге жетпей, жарыстан шығып қалды, сондықтан уақыты жоқ. Баспалдақты `stack.js` сызады, саған керегі - `script.js`.

:::live stairs
@ view: both
@ height: 250
@ error: expected
@ note: Данаға `time: "50:00"` қос: баспалдақ жоғалады. Сосын 17-жолдағы `speed` сөзін `sped` деп бүлдір. Баспалдақта неше саты қалды, неге?
=== script.js
const skiers = [
  { name: "Ерлан", time: "40:00" },
  { name: "Дана" },
  { name: "Тимур", time: "30:00" },
];

function toMinutes(time) {
  const [min, sec] = time.split(":");
  return Number(min) + Number(sec) / 60;
}

function speed(skier) {
  return (10 * 60) / toMinutes(skier.time);
}

for (const skier of skiers) {
  const kmh = speed(skier);
  console.log(`${skier.name}: ${kmh} км/сағ`);
}
=== index.html
<link rel="stylesheet" href="style.css">
<script src="stack.js" defer></script>
<script src="script.js" defer></script>
<h1>Қате қайдан келді?</h1>
<p id="message">Қате жоқ</p>
<ol id="stairs"></ol>
=== style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 20px; }
#message { font-weight: 700; }
#stairs { padding: 0; list-style: none; }
#stairs li {
  padding: 8px 12px;
  border-left: 6px solid #8a6d1f;
  font-size: 15px;
  background: #f3ecdc;
  color: #2b2320;
}
#stairs li:first-child { border-color: #8f1d1d; background: #f6dcd6; font-weight: 700; }
=== stack.js
// Дайын файл: қате шыққан сәтте бітпеген функцияларды баспалдақ қылып сызады
window.addEventListener("error", (event) => {
  const error = event.error;
  if (!error?.stack) return;

  const rows = error.stack.split("\n").filter((row) => row.includes("script.js:"));
  const names = rows.map((row) => row.match(/([\w$]+)(?: \(|@)/)?.[1] ?? "негізгі код");

  const steps = rows.map((row, i) => {
    const line = row.match(/script\.js:(\d+)/)[1];
    const what = i === 0 ? "осы жерде тоқтады" : `${names[i - 1]} шақырылған`;
    const step = document.createElement("li");
    step.textContent = `${line}-жол, ${names[i]}: ${what}`;
    step.style.marginLeft = `${(rows.length - 1 - i) * 24}px`;
    return step;
  });

  document.querySelector("#message").textContent = `${error.name}: ${error.message}`;
  document.querySelector("#stairs").replaceChildren(...steps);
});
:::

Қызыл жазуда үш нәрсе бар. Біріншісі - қатенің түрі мен себебі: `undefined` мәнінен `split` оқу мүмкін емес. Екіншісі - орны: `script.js` файлының 8-жолы. Үшіншісін браузердің өз консолінде көресің, баспалдақ соны сызып тұр:

```text
TypeError: Cannot read properties of undefined (reading 'split')
    at toMinutes (script.js:8:27)
    at speed (script.js:13:22)
    at script.js:17:15
```

Бұл - **шақыру стегі** (call stack), қате шыққан сәтте әлі бітпеген функциялар. Жоғарыдан төмен оқы. 8-жолда `split` дұрыс жазылған, бірақ `time` бос. Оны 13-жол берген: `skier.time`. Ал `skier` 17-жолдан келді, ол - Дана.

Код 8-жолда тоқтады, бірақ түзететін жер онда емес. Шешім бағдарламаның мағынасына байланысты: мәреге жетпеген адамға цикл ішінде «жарыстан шықты» деп жазған жөн.

| Хабар | Мағынасы | Алдымен нені қарайсың |
|---|---|---|
| `x is not defined` | мұндай атау жоқ | әріптерін, қай блокта жарияланғанын |
| `Cannot read properties of null` | нүктенің сол жағы бос | селекторды, деректі |
| `x is not a function` | жақша қойылған нәрсе функция емес | әдістің атын, мәннің типін |
| `Assignment to constant variable.` | `const` мәнін ауыстырмақ болдың | `let` керек пе, соны |
| `SyntaxError: Unexpected token` | жазылуы бұзылған | сол жолды және алдыңғысын |

Соңғысының мінезі басқа. Файлдың жазылуы бұзық болса, оның бірде-бір жолы, тіпті басындағы `console.log` те орындалмайды.

:::predict missing
@ q: Тимурдың бағасы қойылмаған. Консольге не шығады?
=== script.js
const student = { name: "Тимур" };

try {
  console.log(student.grade);
  console.log(student.grade.value);
} catch (error) {
  console.log(error.name);
}
=== options
* TypeError
* undefined\nundefined
* undefined\nReferenceError
*! undefined\nTypeError
=== why
Жоқ қасиетті оқу қате емес, ол `undefined` береді. Ал `undefined` мәнінің өз қасиетін оқу - `TypeError`. `ReferenceError` айнымалының өзі жарияланбағанда шығады.
:::

## try, catch, finally {#catch}

JSON-ды қолмен жазғанда бір тырнақша ұмытыла қояды. Мына бет мәтінді әр әріптен кейін тексеріп отырады.

:::live checker
@ height: 250
@ note: Соңғы тырнақшаны өшір, сосын орнына қой. Енді бәрін өшіріп, `null` деп жаз: қатенің түрі неге өзгерді?
=== script.js
const field = document.querySelector("#source");
const result = document.querySelector("#result");

function check() {
  try {
    const data = JSON.parse(field.value);
    result.textContent = `Дұрыс JSON. Қасиет саны: ${Object.keys(data).length}`;
  } catch (error) {
    result.textContent = `${error.name}: ${error.message}`;
  }
}

field.addEventListener("input", check);
check();
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>JSON тексергіш</h1>
<label for="source">JSON мәтіні</label>
<textarea id="source" rows="3" spellcheck="false">{ "horse": "Ақбоз", "km": 3.2 }</textarea>
<p id="result"></p>
=== style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 20px; }
textarea { display: block; width: 100%; box-sizing: border-box; font: 1rem monospace; }
:::

`try` ішіндегі бір жол қате берсе, одан кейінгілері орындалмайды, бірден `catch` басталады. Жақшадағы `error` - **қате объектісі** (error object): `error.name` түрін, `error.message` хабарын сақтайды. Қате болмаса, `catch` мүлде орындалмайды. Объектінің өзі керек болмаса, жақшасыз `catch {` деп жаза бер.

`null` - дұрыс JSON, `JSON.parse` оны қатесіз оқиды. Бірақ келесі жолдағы `Object.keys(null)` қате береді. Демек бір `catch` әртүрлі қатені ұстай алады, сондықтан `try` ішіне тек қауіпті жолдарды сал.

Қате болса да, болмаса да істелуі керек жұмыс `finally` блогына жазылады. Ол ең соңында, екі жағдайда да орындалады.

:::predict order
@ q: Функция екі рет шақырылды: бірде дұрыс, бірде бүлінген мәтінмен. Консольге не шығады?
=== script.js
function read(text) {
  try {
    console.log("Ашылды");
    JSON.parse(text);
    console.log("Оқылды");
  } catch {
    console.log("Бүлінген");
  } finally {
    console.log("Жабылды");
  }
}

read("{}");
read("{");
=== options
* Ашылды\nОқылды\nАшылды\nБүлінген\nЖабылды
* Ашылды\nОқылды\nЖабылды\nАшылды\nОқылды\nБүлінген\nЖабылды
*! Ашылды\nОқылды\nЖабылды\nАшылды\nБүлінген\nЖабылды
* Ашылды\nОқылды\nЖабылды\nАшылды\nБүлінген
=== why
Екінші жолы `JSON.parse` қате берді, сондықтан «Оқылды» деген жол тасталып, `catch` басталды. `finally` екі шақырудың екеуінде де соңында орындалды.
:::

:::deep бөтен қатені ұстап қалма
`catch` деректің қатесін күтіп тұр, ал `try` ішінде өз кодыңның қатесі де шығуы мүмкін. Онда бет «дерек бүлінген» деп алдайды. Түрін тексеріп, бөтенін қайта лақтыр:

```js
try {
  const brush = JSON.parse(text);
  shwo(brush); // әріптері ауысқан, бұл - ReferenceError
} catch (error) {
  if (error.name !== "SyntaxError") throw error;
  note.textContent = "Сақталған дерек бүлінген";
}
```

`throw error` қатені әрі қарай жібереді де, ол консольге шығады.
:::

## throw: өз хабарың {#throw}

Сынып бөлмесін бояу керек. Бір банка неше шаршы метр жабатыны белгісіз болса, банканың санын есептеуге болмайды. Функция мұны үндемей өткізбей, анық айтуы керек.

:::live paint
@ height: 300
@ note: «Есептеу» батырмасын бас, сосын екінші өріске 8 жаз. Кейін `cans` ішіндегі екі `if` блогын алып тастап, 0-мен қайта есепте.
=== script.js
const area = document.querySelector("#area");
const perCan = document.querySelector("#per-can");
const result = document.querySelector("#result");
const problem = document.querySelector("#problem");

function cans(wall, one) {
  if (!(wall > 0)) {
    throw new Error("Қабырғаның ауданын 0-ден үлкен санмен жаз");
  }
  if (!(one > 0)) {
    throw new Error("Бір банка неше м² жабатынын жаз");
  }
  return Math.ceil(wall / one);
}

document.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  result.textContent = "";
  problem.textContent = "";

  try {
    const count = cans(Number(area.value), Number(perCan.value));
    result.textContent = `${count} банка бояу керек`;
  } catch (error) {
    problem.textContent = error.message;
  }
});
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Неше банка бояу керек?</h1>
<form>
  <label>Қабырға ауданы, м² <input id="area" inputmode="decimal" value="42"></label>
  <label>Бір банка жабады, м² <input id="per-can" inputmode="decimal" value="0"></label>
  <button type="submit">Есептеу</button>
</form>
<p id="result"></p>
<p id="problem" role="alert"></p>
=== style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 20px; }
label { display: block; margin-block: 8px; }
input { width: 80px; padding: 8px; font: inherit; }
button { padding: 10px 20px; font: inherit; }
#problem { font-weight: 700; color: #8f1d1d; }
:::

`new Error("…")` қате объектісін жасайды, `throw` оны лақтырады: **қатені лақтыру** (throw) функцияны сол жолда тоқтатады, `return` жолына кезек жетпейді. Функцияны шақырған жерде `try` болса, `catch` іске қосылады. Болмаса, қате стекпен одан да жоғары көтеріліп, ең жақын `catch` блогын іздейді.

Неге жай ғана `return "қате"` демейміз? Онда шақырған код бұл мәтінді санның орнына алып, есептей береді. Лақтырылған қатені байқамай өту мүмкін емес.

`!(one > 0)` деген шарт әдейі солай жазылған. `Number("сегіз")` нәтижесі - `NaN`, ал онымен кез келген салыстыру `false` болады. Шарт нөлді де, теріс санды да, сан еместі де бірден тоқтатады. Мәннің дәл `NaN` екенін білу керек болса, `Number.isNaN(one)` бар.

Беттегі хабардың элементінде `role="alert"` тұр: мәтіні өзгерсе, экран оқу құралы оны бірден дауыстап оқиды.

:::predict nearest
@ q: Қате `draw` ішінде лақтырылды, ал `try` одан екі қадам жоғары тұр. Консольге не шығады?
=== script.js
function draw(color) {
  if (color !== "көк") {
    throw new Error("Бояу таусылды");
  }
  console.log("Сызық сызылды");
}

function paint() {
  draw("қызыл");
  console.log("Сурет дайын");
}

try {
  paint();
} catch (error) {
  console.log(error.message);
}
console.log("Қылқаламды жу");
=== options
* Бояу таусылды
*! Бояу таусылды\nҚылқаламды жу
* Бояу таусылды\nСурет дайын\nҚылқаламды жу
* Сызық сызылды\nСурет дайын\nҚылқаламды жу
=== why
`throw` алдымен `draw` функциясын, сосын оны шақырған `paint` функциясын тоқтатты: екеуінде де `try` жоқ. Қатені ең жақын `catch` ұстады, код одан кейінгі жолдан жалғасты.
:::

Енді асхананың мәзірі шығуы керек бетті аш. Бет бос, консоль да үнсіз:

:::live silence
@ view: both
@ height: 160
@ note: `catch` ішіне `console.error(error);` деп жаз. Жасырынған қате атын бірден айтады, енді оны түзет.
=== script.js
const lunch = ["Қуырдақ", "Салат", "Шәй"];

try {
  document.querySelector("#lunch").textContent = lunch.jion(", ");
} catch (error) {
  // мұнда ештеңе жоқ
}
=== index.html
<script src="script.js" defer></script>
<h1>Бүгінгі түскі ас</h1>
<p id="lunch"></p>
:::

:::warn
Бос `catch`. Қате жоғалмайды, тек үні өшеді, енді оны қайдан іздеу керегі белгісіз. `catch` ішінде кемінде бір іс болсын: адамға хабар, әдепкі мән не `console.error(error)`.

Ал `jion` сияқты өз қатеңді ұстаудың керегі жоқ, оны түзетесің. `try` саған бағынбайтын нәрсеге арналған: адам терген мәтін, сақталған дерек, сервердің жауабы.
:::

## Хабары жоқ қатені іздеу {#hunt}

Ең қиын қатенің қызыл жазуы болмайды: код соңына дейін жүреді, ал нәтижесі бұрыс. Мұны **логикалық қате** (logic error) дейді. Үш оқушы саяхатқа ақша тапсырды, ал бет 250 миллиард теңге жиналды дейді.

:::live hunt
@ note: Цикл ішінде, `total` өзгерген жолдан кейін `console.log({ total });` деп жаз. Қай қадамнан бастап мән тырнақшаға түсті?
=== script.js
const payments = [
  { name: "Алуа", sum: 2500 },
  { name: "Дәурен", sum: "3000" },
  { name: "Жанель", sum: 2000 },
];

let total = 0;

for (const payment of payments) {
  total += payment.sum;
}

console.log(`Жиналды: ${total} ₸`);
:::

Кодты кездейсоқ өзгерте берсең, бір қатенің орнына екеу шығады. Тәртібі мынадай:

1. **Қайтала.** Қате қай дерекпен, қай әрекеттен кейін шығатынын дәл біл. Қайталай алмасаң, түзелгенін де тексере алмайсың.
2. **Тарылт.** Жолдың ортасындағы мәнді консольге шығар. Ол дұрыс болса, қате одан төмен, бұрыс болса - жоғары.
3. **Бір болжам айт.** «`sum` кейде мәтін болып келеді» дегенді тексеруге болады. «Бірдеңе дұрыс емес» дегенді болмайды.
4. **Бір нәрсені өзгерт.** Үш жерді бірден өзгертсең, қайсысы көмектескенін білмейсің.
5. **Қайта сына.** Бірінші қадамды қайтала, сосын шеткі мәндерді бер: бос тізім, нөл, бүлінген жазба.

`console.log({ total })` мәнді атымен бірге шығарады, ал мәтін тырнақшада тұрады. Сондықтан `2500` бен `"25003000"` айырмасы бірден көрінеді. Мұнда жөндеу бір сөзге сыяды: `Number(payment.sum)`. Объектілер массивін `console.table(payments)` кесте қылып шығарады.

:::do
**Тоқтау нүктесі** (debugger breakpoint) `console.log` жазбай-ақ кодты кідіртеді. Chrome браузерінде:

1. Өз бетіңді ашып, `F12` бас та, «Sources» бөліміне өт.
2. Сол жақтағы тізімнен `script.js` файлын аш, цикл ішіндегі жолдың нөмірін бас.
3. Бетті қайта жүкте. Код сол жолда кідіреді, айнымалының үстіне тінтуір апарсаң, мәні көрінеді.
4. `F10` бір жол алға жүргізеді, `F8` келесі нүктеге дейін жібереді.

Файлға `debugger;` деп жазсаң да, `F12` ашық кезде код сол жерде кідіреді. Жөндеп болған соң оны өшіріп таста.
:::

:::note
Көмек сұрағанда үш нәрсені жаз: не істедің, не күттің, не шықты. Қатенің мәтінін толық көшіріп қой, оны іздеу де, оқу да экран суретінен оңай. Осыны жазып отырып, себебін жиі өзің табасың.
:::

:::task chefs
@ level: 1
@ type: fix
@ title: Бір қатенің артында тағы бірі
=== text
Аспаздар сайысының нәтижесі бетке шықпай тұр. Кодта үш қате бар, бірақ консоль біреуін ғана айтады: код біріншісінде-ақ тоқтайды. Хабарын оқы, көрсеткен жолын түзет, қайта іске қос, сосын келесісіне көш.

Дұрыс бетте:

- `#teams` ішінде үш жол тұрады: «Дәмді: 27 ұпай», «Қазан: 31 ұпай», «Тостаған: 24 ұпай»;
- `#winner` мәтіні - «Жеңімпаз: Қазан».
=== start script.js
const teams = [
  { name: "Дәмді", points: 27 },
  { name: "Қазан", points: 31 },
  { name: "Тостаған", points: 24 },
];

const list = document.querySelector("#teams");

for (const team of teams) {
  const item = document.createElement("li");
  item.textContent = `${team.name}: ${teem.points} ұпай`;
  list.apend(item);
}

const best = teams.toSorted((a, b) => b.points - a.points)[0];
document.querySelector("#winer").textContent = `Жеңімпаз: ${best.name}`;
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Аспаздар сайысы</h1>
<ul id="teams"></ul>
<p id="winner"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
li { margin-block: 6px; }
#winner { font-size: 1.3rem; font-weight: 700; }
=== ref script.js
const teams = [
  { name: "Дәмді", points: 27 },
  { name: "Қазан", points: 31 },
  { name: "Тостаған", points: 24 },
];

const list = document.querySelector("#teams");

for (const team of teams) {
  const item = document.createElement("li");
  item.textContent = `${team.name}: ${team.points} ұпай`;
  list.append(item);
}

const best = teams.toSorted((a, b) => b.points - a.points)[0];
document.querySelector("#winner").textContent = `Жеңімпаз: ${best.name}`;
=== tests
- Үш команданың ұпайы шықты :: eq($$("#teams li").map(text), ["Дәмді: 27 ұпай", "Қазан: 31 ұпай", "Тостаған: 24 ұпай"])
- Жеңімпаз жазылды :: text($("#winner")) === "Жеңімпаз: Қазан"
- Ұпай өзгерсе, жеңімпаз да өзгереді :: const code = src("script.js").replace(/points:\s*24/, "points: 40");
  const again = document.createElement("script");
  again.textContent = `{${code}\n}`;
  $("#teams").replaceChildren();
  document.head.append(again);
  return text($("#winner")) === "Жеңімпаз: Тостаған" || `«Тостаған» 40 ұпай алды, ал бетте «${text($("#winner"))}» тұр. Жеңімпазды қолмен жазбай, best арқылы шығар`
=== hints
- Консольдегі хабардың бірінші жолын оқы: онда атау да, жол нөмірі де бар. Сол атауды жоғарыдағы жарияланған атаумен әріптеп салыстыр.
- `is not defined` - айнымалының аты бұрыс, `is not a function` - әдістің аты бұрыс, `properties of null` - селекторға сай элемент бетте жоқ.
- 11-жолда `team.points`, 12-жолда `list.append(item)`, соңғы жолда `#winner` болуы керек.
=== after
Әр түзетуден кейін қызыл жазу жоғалған жоқ, басқаға ауысты. Бұл - жақсы белгі: код бұрынғыдан әрі қарай жүрді.
:::

:::task brush
@ level: 1
@ title: Қаламы бүлінген қолданба
@ height: 260
=== text
Сурет салатын қолданба соңғы қаламды браузерде JSON мәтіні қылып сақтайды. Мәтін бүлініп қалса, адам бос бетке қарап отырмауы керек.

`readBrush(text)` функциясын аяқта:

- дұрыс мәтіннен қаламды қайтарады: `readBrush('{"color":"red","size":9}')` нәтижесі - `{ color: "red", size: 9 }`;
- мәтін бүлінген болса, қате лақтырмай, `plain` қаламын қайтарады;
- `text` мәні `null` болса да (әлі ештеңе сақталмаған), `plain` қайтарады.

`show.js` функцияңды үш мәтінмен шақырып, сызық салады. Бәрі дұрыс болса, бетте үш сызық тұрады.
=== start script.js
const plain = { color: "black", size: 4 };

function readBrush(text) {
  return JSON.parse(text);
}
=== ro show.js
// Дайын файл: сақталған үш мәтінді readBrush арқылы оқып, сызық салады
const saved = ['{"color":"crimson","size":18}', '{"color":"teal","size":', null];

for (const text of saved) {
  const brush = readBrush(text);
  const item = document.createElement("li");
  item.textContent = `${brush.color}, ${brush.size}`;

  const line = document.createElement("div");
  line.style.height = `${brush.size}px`;
  line.style.background = brush.color;

  item.append(line);
  document.querySelector("#strokes").append(item);
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<script src="show.js" defer></script>
<h1>Соңғы қаламдар</h1>
<ul id="strokes"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; background: #fff; color: #222; }
#strokes { padding: 0; list-style: none; }
#strokes li { margin-block: 14px; }
#strokes div { margin-top: 6px; border-radius: 99px; }
=== ref script.js
const plain = { color: "black", size: 4 };

function readBrush(text) {
  try {
    return JSON.parse(text) ?? plain;
  } catch {
    return plain;
  }
}
=== tests
- Дұрыс мәтіннен қалам шығады :: { const r = readBrush('{"color":"red","size":9}'); if (r === undefined) return "Функция ештеңе қайтармады. return керек"; return eq(r, { color: "red", size: 9 }) || `Қайтқаны: ${JSON.stringify(r)}`; }
- Бүлінген мәтін қате лақтырмайды :: { let r; try { r = readBrush('{"color":"red"'); } catch (e) { return `Функция қатені өткізіп жіберді: ${e.message}`; } if (r === undefined) return "catch ішінен ештеңе қайтпады: plain қайтар"; return eq(r, { color: "black", size: 4 }) || `Қайтқаны: ${JSON.stringify(r)}, plain болуы керек`; }
- Бос мәтінге де `plain` қайтады :: { let r; try { r = readBrush(""); } catch (e) { return `Функция қатені өткізіп жіберді: ${e.message}`; } return eq(r, { color: "black", size: 4 }) || `Қайтқаны: ${JSON.stringify(r)}`; }
- `null` келсе, `plain` қайтады :: { const r = readBrush(null); return eq(r, { color: "black", size: 4 }) || `readBrush(null) нәтижесі - ${JSON.stringify(r)}. JSON.parse(null) қате бермейді, null қайтарады`; }
- Бетте үш сызық тұр :: eq($$("#strokes li").map(text), ["crimson, 18", "black, 4", "black, 4"])
=== hints
- Қауіпті жол біреу ғана: `JSON.parse(text)`. Соны `try` ішіне сал, ал `catch` ішінен `plain` қайтар.
- `JSON.parse(null)` қате бермейді, `null` қайтарады. Демек `catch` бұл жағдайда іске қосылмайды, бөлек шара керек.
- `return JSON.parse(text) ?? plain;` екі жағдайды жабады, `catch { return plain; }` үшіншісін.
=== after
Функция сыртқа қате шығармайды, `show.js` оның ішінде не болғанын білмейді де. `plain` мәнін бір жерге жаздың, сондықтан әдепкі қалам өзгерсе, бір-ақ жолды түзетесің.
:::

:::task seat
@ level: 2
@ title: Вагон мен орын
=== text
Пойыз билетінде орын «7-21» түрінде жазылады: 7-вагон, 21-орын. `parseSeat(text)` функциясын жаз:

- `parseSeat("7-21")` нәтижесі - `{ wagon: 7, seat: 21 }`, екеуі де сан;
- мәтінде сызықша болмаса не бөліктері сан болмаса, `Орынды 7-21 түрінде жаз` деген қате лақтырылады;
- орын нөмірі 1 мен 36 аралығынан тыс болса, `Вагонда 36 орын бар` деген қате лақтырылады.

Қатені `new Error(…)` арқылы жаса, хабары дәл осындай болсын.
=== start script.js
function parseSeat(text) {
  // осы жерге жаз
}

console.log(parseSeat("7-21"));
=== ref script.js
function parseSeat(text) {
  const [wagon, seat] = text.split("-").map(Number);

  if (Number.isNaN(wagon) || Number.isNaN(seat) || seat === undefined) {
    throw new Error("Орынды 7-21 түрінде жаз");
  }
  if (seat < 1 || seat > 36) {
    throw new Error("Вагонда 36 орын бар");
  }
  return { wagon, seat };
}

console.log(parseSeat("7-21"));
=== tests
- Дұрыс мәтіннен екі сан шығады :: { const r = parseSeat("7-21"); if (r === undefined) return "Функция ештеңе қайтармады"; return eq(r, { wagon: 7, seat: 21 }) || `Қайтқаны: ${JSON.stringify(r)}. Екеуі де тырнақшасыз сан болуы керек`; }
- Шеткі орындар да жарайды :: { for (const [t, seat] of [["12-1", 1], ["3-36", 36]]) { let r; try { r = parseSeat(t); } catch (e) { return `parseSeat("${t}") қате лақтырды: ${e.message}. Бұл орын бар`; } if (!r || r.seat !== seat) return `parseSeat("${t}") нәтижесі - ${JSON.stringify(r)}`; } return true; }
- Сызықшасыз мәтін тоқтатылады :: { try { const r = parseSeat("21"); return `parseSeat("21") қате лақтырмай, ${JSON.stringify(r)} қайтарды`; } catch (e) { if (!(e instanceof Error)) return "throw артынан new Error(…) жаз: мәтіннің өзін лақтырсаң, жол нөмірі сақталмайды"; return e.message.trim() === "Орынды 7-21 түрінде жаз" || `Хабары «${e.message}»`; } }
- Сан болмаса, сол хабар шығады :: { for (const t of ["жеті-21", "7-терезе"]) try { const r = parseSeat(t); return `parseSeat("${t}") қате лақтырмай, ${JSON.stringify(r)} қайтарды`; } catch (e) { if (!(e instanceof Error)) return "throw артынан new Error(…) жаз"; if (e.message.trim() !== "Орынды 7-21 түрінде жаз") return `parseSeat("${t}") хабары: «${e.message}»`; } return true; }
- Жоқ орын басқа хабармен тоқтатылады :: { for (const t of ["7-37", "7-0", "5-120"]) try { const r = parseSeat(t); return `parseSeat("${t}") қате лақтырмай, ${JSON.stringify(r)} қайтарды`; } catch (e) { if (!(e instanceof Error)) return "throw артынан new Error(…) жаз"; if (e.message.trim() !== "Вагонда 36 орын бар") return `parseSeat("${t}") хабары: «${e.message}», «Вагонда 36 орын бар» болуы керек`; } return true; }
=== hints
- Үш бөлікке бөл: мәтінді `split("-")` арқылы бөлу, екі тексеру, соңында `return`. Тексерулер `return` жолынан бұрын тұрады.
- `Number("терезе")` нәтижесі - `NaN`, оны `Number.isNaN(...)` таниды. Сызықша болмаса, екінші бөлік мүлде жоқ, оның мәні - `undefined`.
- `const [wagon, seat] = text.split("-").map(Number);` деп баста. Екінші тексеру: `if (seat < 1 || seat > 36) throw new Error("Вагонда 36 орын бар");`.
=== after
Екі қатенің хабары екі түрлі, сондықтан адам нені түзету керегін бірден біледі. «Қате дерек» деген бір жалпы хабар мұндай көмек бермес еді.
:::

:::task lost
@ level: 2
@ type: fix
@ title: Бос бет, үнсіз консоль
@ view: both
=== text
Мектептің «Табылған заттар» бетінде бір-ақ зат тұр, ал тізімде үшеу болатын. Консоль да үнсіз: біреу «кейін қараймын» деп қатені жасырып кеткен.

Жасырылған қатені тап та, бетті түзет:

- бүлінген жазба қалғандарын тоқтатпайды: `#things` ішінде «Қолғап: спортзал» мен «Қолшатыр: кіреберіс» тұрады;
- әр бүлінген жазбаның қатесі `console.error(error)` арқылы консольге шығады;
- `#note` мәтіні «Оқылмаған жазба: 1» болады, сан бүлінген жазбаларға тең. Бәрі бүтін болса, `#note` бос қалады.

`records` массивін өзгертпе, ол серверден осылай келеді.
=== start script.js
const records = [
  '{"thing":"Қолғап","place":"спортзал"}',
  '{"thing":"Су құтысы","place":',
  '{"thing":"Қолшатыр","place":"кіреберіс"}',
];

const list = document.querySelector("#things");
const note = document.querySelector("#note");

try {
  for (const record of records) {
    const { thing, place } = JSON.parse(record);
    const item = document.createElement("li");
    item.textContent = `${thing}: ${place}`;
    list.append(item);
  }
} catch (error) {
  // кейін қараймын
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Табылған заттар</h1>
<ul id="things"></ul>
<p id="note"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
li { margin-block: 6px; }
#note { color: #8f1d1d; }
=== ref script.js
const records = [
  '{"thing":"Қолғап","place":"спортзал"}',
  '{"thing":"Су құтысы","place":',
  '{"thing":"Қолшатыр","place":"кіреберіс"}',
];

const list = document.querySelector("#things");
const note = document.querySelector("#note");
let broken = 0;

for (const record of records) {
  try {
    const { thing, place } = JSON.parse(record);
    const item = document.createElement("li");
    item.textContent = `${thing}: ${place}`;
    list.append(item);
  } catch (error) {
    broken += 1;
    console.error(error);
  }
}

if (broken > 0) {
  note.textContent = `Оқылмаған жазба: ${broken}`;
}
=== tests
- Бүтін екі жазба да шықты :: eq($$("#things li").map(text), ["Қолғап: спортзал", "Қолшатыр: кіреберіс"])
- Жасырылған қате консольге шықты :: logged.some((args) => args.some((x) => x instanceof Error || /JSON/.test(String(x)))) || "Консоль әлі үнсіз: catch ішіне console.error(error) жаз"
- `#note` бүлінген жазбаны санайды :: text($("#note")) === "Оқылмаған жазба: 1"
- Екі жазба бүлінсе де, қалғаны шығады :: const code = src("script.js").replace(/"place":"спортзал"\}/, '"place":');
  if (code === src("script.js")) return "records массиві өзгеріпті: ол сервердегідей қалуы керек";
  $("#things").replaceChildren(); $("#note").textContent = "";
  const again = document.createElement("script"); again.textContent = `{${code}\n}`; document.head.append(again);
  return (eq($$("#things li").map(text), ["Қолшатыр: кіреберіс"]) && text($("#note")) === "Оқылмаған жазба: 2") || `Бірінші жазба да бүлінді: бетте «${$$("#things li").map(text).join("; ")}», #note: «${text($("#note"))}»`
- Бәрі бүтін болса, `#note` бос :: const code = src("script.js").replace(/"place":(?=')/, '"place":"асхана"}');
  $("#things").replaceChildren(); $("#note").textContent = "";
  const again = document.createElement("script"); again.textContent = `{${code}\n}`; document.head.append(again);
  return ($$("#things li").length === 3 && text($("#note")) === "") || `Үш жазба да бүтін, ал бетте ${$$("#things li").length} зат, #note: «${text($("#note"))}»`
=== hints
- Алдымен `catch` ішіне `console.error(error);` жазып, іске қос. Не болғанын көрген соң ғана кодты өзгерт.
- Қазір `try` бүкіл циклді қамтып тұр, сондықтан бір қате бәрін тоқтатады. `try` мен `catch` цикл ішіне, әр жазбаға бөлек кіруі керек.
- Циклдің алдына `let broken = 0;` қой, `catch` ішінде бірге арттыр. Циклден кейін: `if (broken > 0) note.textContent = ...`.
=== after
`try` блогының орны бәрін шешті. Сыртында тұрса, бір бүлінген жазба бүкіл тізімді тоқтатады. Ішінде тұрса, тек өзін жоғалтады.
:::

:::task jump
@ level: 2
@ type: fix
@ title: Орташа секіріс - 35 километр
=== text
Биіктікке секіру нәтижелері формадан келді. Код қатесіз жүреді, бірақ шыққаны мынау:

```text
Жеңімпаз: Нұрлан
Орташа: 3499371 см
```

Нұрлан 98 см секірді, Әлия - 112 см. Логикалық қатені тәртіппен ізде: алдымен `sum` мәні цикл ішінде қалай өсетінін `console.log({ sum })` арқылы қара.

- Консольге «Жеңімпаз: Әлия» және «Орташа: 105 см» шықсын (орташа мән бүтінге дейін дөңгелектеледі);
- `jumps` массивіндегі деректі өзгертпе: форма оны осы түрде береді, ертең басқа сандар келеді.
=== start script.js
const jumps = [
  { name: "Айша", cm: "104" },
  { name: "Нұрлан", cm: "98" },
  { name: "Әлия", cm: "112" },
];

let winner = jumps[0];
let sum = 0;

for (const jump of jumps) {
  if (jump.cm > winner.cm) {
    winner = jump;
  }
  sum += jump.cm;
}

console.log(`Жеңімпаз: ${winner.name}`);
console.log(`Орташа: ${Math.round(sum / jumps.length)} см`);
=== ref script.js
const jumps = [
  { name: "Айша", cm: "104" },
  { name: "Нұрлан", cm: "98" },
  { name: "Әлия", cm: "112" },
];

let winner = jumps[0];
let sum = 0;

for (const jump of jumps) {
  if (Number(jump.cm) > Number(winner.cm)) {
    winner = jump;
  }
  sum += Number(jump.cm);
}

console.log(`Жеңімпаз: ${winner.name}`);
console.log(`Орташа: ${Math.round(sum / jumps.length)} см`);
=== tests
- Жеңімпаз дұрыс табылды :: logs.includes("Жеңімпаз: Әлия") || `Консольде: ${logs.find((x) => x.startsWith("Жеңімпаз")) ?? "«Жеңімпаз» деген жол жоқ"}. Мәтіндер сан болып емес, таңба бойынша салыстырылады`
- Орташа нәтиже дұрыс :: logs.includes("Орташа: 105 см") || `Консольде: ${logs.find((x) => x.startsWith("Орташа")) ?? "«Орташа» деген жол жоқ"}`
- Басқа нәтижелермен де есептейді :: const code = src("script.js").replace(/cm:\s*"98"/, 'cm: "121"');
  if (code === src("script.js")) return "jumps ішіндегі дерек өзгеріпті. Форма оны мәтін қылып береді, түзету есептейтін жерде болуы керек";
  logs.length = 0;
  const again = document.createElement("script"); again.textContent = `{${code}\n}`; document.head.append(again);
  return (logs.includes("Жеңімпаз: Нұрлан") && logs.includes("Орташа: 112 см")) || `Нұрлан 121 см секірсе, «Жеңімпаз: Нұрлан» мен «Орташа: 112 см» болуы керек. Шыққаны: ${logs.join("; ")}`
=== hints
- `console.log({ sum })` қойсаң, бірінші қадамнан-ақ мәнінің тырнақшада екені көрінеді. Екі қатенің себебі бір.
- Формадан келген мән - әрдайым мәтін. `"98" > "112"` салыстыруында бірінші таңбалар қаралады: `"9"` таңбасы `"1"` таңбасынан үлкен.
- Санға айналдыру екі жерде керек: `Number(jump.cm) > Number(winner.cm)` және `sum += Number(jump.cm)`. Не циклдің алдында бәрін бірден `map` арқылы айналдыр.
=== after
Екі бөлек белгінің себебі біреу болып шықты. Сондықтан бірінші белгіні жамай салмай, мәннің қай жерден бұзылғанын іздеген дұрыс.
:::

:::task gate
@ level: 2
@ title: Қақпа ашық қалмасын
=== text
Қой санағанда қақпа ашылады, санап болған соң жабылады. `countSheep` кейде қате лақтырады, ал ашық қалған қақпадан отар шығып кетеді.

`letIn(flock)` функциясын жаз. `gate.open()`, `gate.close()` және `countSheep(flock)` дайын, олар `gate.js` ішінде.

- функция қақпаны ашады, қойды санайды, қақпаны жабады да, санын қайтарады;
- `countSheep` қате лақтырса да, қақпа жабылады;
- ол қате жасырылмайды: `letIn` функциясын шақырған жерге сол күйінде жетеді.
=== start script.js
function letIn(flock) {
  // осы жерге жаз
}

console.log(letIn(["қой", "қой", "қошқар"]));
console.log({ open: gate.isOpen });
=== ro gate.js
// Дайын файл: қақпа және қой санайтын функция
const gate = {
  isOpen: false,
  open() {
    this.isOpen = true;
    console.log("Қақпа ашылды");
  },
  close() {
    this.isOpen = false;
    console.log("Қақпа жабылды");
  },
};

function countSheep(flock) {
  if (!Array.isArray(flock)) {
    throw new Error("Отар көрінбейді");
  }
  return flock.length;
}
=== ref script.js
function letIn(flock) {
  gate.open();
  try {
    return countSheep(flock);
  } finally {
    gate.close();
  }
}

console.log(letIn(["қой", "қой", "қошқар"]));
console.log({ open: gate.isOpen });
=== tests
- Қойдың саны қайтады :: { const r = letIn(["қой", "қозы", "қой", "ешкі"]); return r === 4 || `Төрт мал берілді, қайтқаны: ${r}`; }
- Санап болған соң қақпа жабық :: { letIn(["қой"]); return gate.isOpen === false || "Қой саналды, бірақ қақпа ашық қалды"; }
- Қақпа санаудан бұрын ашылады :: { logs.length = 0; try { letIn(["қой", "қой"]); } catch { return "letIn дұрыс отарға қате лақтырды"; } return logs[0] === "Қақпа ашылды" || "Қақпа ашылмады: gate.open() шақырылуы керек"; }
- Қате шықса да, қақпа жабылады :: { gate.isOpen = false; logs.length = 0; try { letIn(null); } catch { /* күтілген қате */ } if (!logs.includes("Қақпа ашылды")) return "Қақпа мүлде ашылмады"; return gate.isOpen === false || "countSheep қате лақтырды, қақпа ашық қалды"; }
- Қате жасырылмайды :: { try { const r = letIn(null); return `letIn(null) қатені жасырып, ${JSON.stringify(r)} қайтарды`; } catch (e) { return e.message === "Отар көрінбейді" || `Қатенің хабары өзгеріп кетті: «${e.message}»`; } }
=== hints
- Екі жағдайда да істелетін бір жұмыс бар: қақпаны жабу. Ондай жұмысқа арналған блок қайсы?
- `catch` міндетті емес: `try` мен `finally` екеуі ғана тұра алады. Онда қате ұсталмай, шақырған жерге кетеді, бірақ `finally` бәрібір орындалады.
- `try { return countSheep(flock); } finally { gate.close(); }` - `finally` тіпті `return` болса да орындалады.
=== after
`finally` `return` жолынан кейін де орындалды. Келесі сабақта осы блок «Жүктеліп жатыр…» жазуын жинайды: сервер жауап берсе де, қате болса да, ол жазу беттен кетуі керек.
:::

:::task orders
@ level: 3
@ title: Чаттан көшірілген тапсырыс
@ height: 520
=== text
Ауыл дүкеніне тапсырыс чаттан көшіріліп келеді. Әр жолда үш бөлік бар: тауары, саны, бағасы, арасы нүктелі үтірмен бөлінген. Кей жол бұрыс жазылған, бірақ соған бола қалғандары жоғалмауы керек.

- `parseLine(line)` функциясы `{ name, count, price }` объектісін қайтарады. Бөліктердің шетіндегі бос орын алынады, `count` пен `price` - сан;
- бөлік үшеу болмаса, ол `Үш бөлік керек` деген қате лақтырады. Саны не бағасы 0-ден үлкен сан болмаса, `Саны мен бағасы 0-ден үлкен болсын` деген қате лақтырады;
- «Оқу» батырмасы басылса, әр дұрыс жол `#good` ішінде бөлек `<li>` болады: «Су: 2400 ₸» (саны мен бағасының көбейтіндісі);
- бұрыс жолдар `#bad` ішіне `<li>` болып, нөмірімен шығады: «3-жол: Саны мен бағасы 0-ден үлкен болсын». Нөмірі - өрістегі нақты орны, 1-ден басталады;
- бос жол екі тізімге де түспейді, бірақ нөмірлеуді бұзбайды;
- `#total` мәтіні - «Барлығы: 3930 ₸», дұрыс жолдардың қосындысы. Батырма қайта басылса, ескі нәтиже тазарады.
=== start script.js
const source = document.querySelector("#source");
const good = document.querySelector("#good");
const bad = document.querySelector("#bad");
const total = document.querySelector("#total");

function parseLine(line) {
  // «Су; 12; 200» -> { name: "Су", count: 12, price: 200 }
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Дүкенге тапсырыс</h1>
<label for="source">Тауар; саны; бағасы</label>
<textarea id="source" rows="6">Су; 12; 200
Нан; 6; 180
Сабын; көп; 450

Тұз 2 120
Шырақ; 5; 90</textarea>
<button type="button" id="read">Оқу</button>
<h2>Қабылданды</h2>
<ul id="good"></ul>
<p id="total"></p>
<h2>Түзету керек</h2>
<ul id="bad"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 22px; }
h2 { font-size: 17px; }
textarea { display: block; width: 100%; box-sizing: border-box; margin-block: 6px; font: inherit; }
button { padding: 10px 20px; font: inherit; }
#bad { color: #8f1d1d; }
#total { font-weight: 700; }
=== ref script.js
const source = document.querySelector("#source");
const good = document.querySelector("#good");
const bad = document.querySelector("#bad");
const total = document.querySelector("#total");

function parseLine(line) {
  const parts = line.split(";").map((part) => part.trim());
  if (parts.length !== 3) {
    throw new Error("Үш бөлік керек");
  }

  const name = parts[0];
  const count = Number(parts[1]);
  const price = Number(parts[2]);
  if (!(count > 0 && price > 0)) {
    throw new Error("Саны мен бағасы 0-ден үлкен болсын");
  }
  return { name, count, price };
}

function addRow(list, text) {
  const item = document.createElement("li");
  item.textContent = text;
  list.append(item);
}

document.querySelector("#read").addEventListener("click", () => {
  good.replaceChildren();
  bad.replaceChildren();
  let sum = 0;

  for (const [i, line] of source.value.split("\n").entries()) {
    if (line.trim() === "") continue;

    try {
      const { name, count, price } = parseLine(line);
      sum += count * price;
      addRow(good, `${name}: ${count * price} ₸`);
    } catch (error) {
      addRow(bad, `${i + 1}-жол: ${error.message}`);
    }
  }

  total.textContent = `Барлығы: ${sum} ₸`;
});
=== tests
- `parseLine` дұрыс жолды бөледі :: { const r = parseLine("  Күріш ;3;  700 "); if (r === undefined) return "parseLine ештеңе қайтармады"; return eq(r, { name: "Күріш", count: 3, price: 700 }) || `Қайтқаны: ${JSON.stringify(r)}`; }
- `parseLine` бөлік саны үшеу болмаса тоқтатады :: { for (const t of ["Тұз 2 120", "Нан; 6", "Су; 1; 200; тез"]) try { return `parseLine("${t}") қате лақтырмай, ${JSON.stringify(parseLine(t))} қайтарды`; } catch (e) { if (!(e instanceof Error)) return "throw артынан new Error(…) жаз"; if (e.message.trim() !== "Үш бөлік керек") return `parseLine("${t}") хабары: «${e.message}»`; } return true; }
- `parseLine` жарамсыз санды тоқтатады :: { for (const t of ["Сабын; көп; 450", "Нан; 0; 180", "Су; 2; -5", "Су; 2; "]) try { return `parseLine("${t}") қате лақтырмай, ${JSON.stringify(parseLine(t))} қайтарды`; } catch (e) { if (!(e instanceof Error)) return "throw артынан new Error(…) жаз"; if (e.message.trim() !== "Саны мен бағасы 0-ден үлкен болсын") return `parseLine("${t}") хабары: «${e.message}»`; } return true; }
- Дұрыс жолдар мен қосындысы шығады :: await click($("#read"));
  return (eq($$("#good li").map(text), ["Су: 2400 ₸", "Нан: 1080 ₸", "Шырақ: 450 ₸"]) && text($("#total")) === "Барлығы: 3930 ₸") || `#good: «${$$("#good li").map(text).join("; ")}», #total: «${text($("#total"))}»`
- Бұрыс жолдар нақты нөмірімен шығады :: await click($("#read"));
  return eq($$("#bad li").map(text), ["3-жол: Саны мен бағасы 0-ден үлкен болсын", "5-жол: Үш бөлік керек"]) || `#bad: «${$$("#bad li").map(text).join("; ")}»`
- Екінші рет басылса, ескі нәтиже қалмайды :: await click($("#read")); await type($("#source"), "Сүт; 4; 520"); await click($("#read"));
  return (eq($$("#good li").map(text), ["Сүт: 2080 ₸"]) && $$("#bad li").length === 0 && text($("#total")) === "Барлығы: 2080 ₸") || `Өрісте бір жол қалды, ал бетте: ${$$("#good li, #bad li").map(text).join("; ")}, ${text($("#total"))}`
=== hints
- Екі бөлек жұмыс бар. Алдымен `parseLine` функциясын жазып, консольде үш-төрт мәтінмен сына. Беттің батырмасына содан кейін көш.
- Мәтінді жолға бөлу - `source.value.split("\n")`, нөмірі де керек болғандықтан, циклді `.entries()` не кәдімгі `for (let i = 0; …)` арқылы жаз. `try` цикл ішінде тұрсын.
- Цикл денесі: бос жол болса `continue`; `try` ішінде `parseLine(line)` шақырып, `#good` ішіне қос, қосындыны арттыр; `catch (error)` ішінде `#bad` ішіне нөмірі мен `error.message` мәтінін қос.
=== after
`parseLine` бет туралы ештеңе білмейді, қатені тек лақтырады. Оны қайда, қалай көрсететінін батырманың коды шешеді. Осылай бөлінген функцияны басқа бетте де, автоматты тексеруде де қолдануға болады.
:::

:::task rules
@ level: 3
@ title: Өз ережең бойынша тексергіш
@ height: 260
=== text
Өзің таңдаған бір жазуды тексеретін бет жаса: шахмат ұяшығы («e4»), мектептегі кабинет («204Б»), ойындағы лақап ат, саяжайдың нөмірі. Шын құпиясөз бен телефон нөмірін сұрама.

- `good` массивінде кемінде 3 дұрыс үлгі, `bad` массивінде кемінде 3 бұрыс үлгі болсын;
- `validate(text)` дұрыс үлгіні қатесіз өткізеді, бұрысына `Error` лақтырады;
- `bad` үлгілерінен кемінде екі түрлі хабар шығады, әр хабар не істеу керегін айтады (кемінде 15 таңба);
- форма жіберілгенде `#answer` мәтіні «Жарайды» болады не қатенің хабарын көрсетеді.

Өрістің белгісін өз тақырыбыңа сай өзгерт.
=== start script.js
const good = ["e4"];
const bad = ["e9"];

function validate(text) {
  // ереже бұзылса, throw new Error("не істеу керегі")
}
=== start index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Тексергіш</h1>
<form>
  <label for="value">Шахмат ұяшығы</label>
  <input id="value" autocomplete="off">
  <button type="submit">Тексеру</button>
</form>
<p id="answer" role="alert"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 22px; }
input { padding: 8px; font: inherit; }
button { padding: 9px 18px; font: inherit; }
#answer { font-weight: 700; }
=== ref script.js
const good = ["e4", "a1", "h8"];
const bad = ["e9", "k4", "e", "король"];

function validate(text) {
  if (text.length !== 2) {
    throw new Error("Екі таңба жаз: бір әріп, бір сан");
  }
  if (!"abcdefgh".includes(text[0])) {
    throw new Error("Бірінші таңба a мен h арасындағы әріп болсын");
  }
  if (!"12345678".includes(text[1])) {
    throw new Error("Екінші таңба 1 мен 8 арасындағы сан болсын");
  }
}

document.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const answer = document.querySelector("#answer");

  try {
    validate(document.querySelector("#value").value);
    answer.textContent = "Жарайды";
  } catch (error) {
    answer.textContent = error.message;
  }
});
=== tests
- Кемінде 3 дұрыс, 3 бұрыс үлгі бар :: (new Set(good).size >= 3 && new Set(bad).size >= 3) || `Әртүрлі дұрыс үлгі - ${new Set(good).size}, бұрыс үлгі - ${new Set(bad).size}. Екеуі де кемінде үшеу болуы керек`
- Дұрыс үлгілер қатесіз өтеді :: { for (const x of good) try { validate(x); } catch (e) { return `«${x}» дұрыс үлгілердің ішінде, бірақ validate оған қате лақтырды: ${e?.message ?? e}`; } return good.length >= 3 || "good ішінде кемінде 3 үлгі керек"; }
- Бұрыс үлгілердің бәрі тоқтатылады :: { for (const x of bad) { let hit = null; try { validate(x); } catch (e) { hit = e; } if (!hit) return `«${x}» бұрыс үлгілердің ішінде, бірақ validate оны өткізіп жіберді`; if (!(hit instanceof Error)) return "throw артынан new Error(…) жазылуы керек"; } return bad.length >= 3 || "bad ішінде кемінде 3 үлгі керек"; }
- Хабарлар әртүрлі әрі түсінікті :: { const all = []; for (const x of bad) try { validate(x); } catch (e) { all.push(String(e?.message ?? "").trim()); } const short = all.find((m) => m.length < 15); if (short !== undefined) return `«${short}» тым қысқа: не істеу керегін айт`; return new Set(all).size >= 2 || "Бұрыс үлгілердің бәріне бір хабар шығады. Қай ереже бұзылғанына қарай хабар да өзгерсін"; }
- Бетте дұрыс жазуға «Жарайды» шығады :: await type($("#value"), good[0]); await submit($("form"));
  if (sent.length > 0) return "Форма жіберіліп кетті, бет қайта ашылады: preventDefault керек";
  return text($("#answer")) === "Жарайды"
- Бұрыс жазуға қатенің хабары шығады, қате консольде қалмайды :: { let say = ""; try { validate(bad[0]); } catch (e) { say = String(e?.message).trim().replace(/\s+/g, " "); }
  await type($("#value"), bad[0]); await submit($("form"));
  if (text($("#answer")) !== say) return `#answer: «${text($("#answer"))}», «${say}» болуы керек`;
  await type($("#value"), good[1]); await submit($("form"));
  return text($("#answer")) === "Жарайды" || `Бұрыстан кейін дұрыс жазу терілді, ал #answer: «${text($("#answer"))}»`; }
=== hints
- Кодтан бұрын үлгілерден баста: `good` пен `bad` толтырылса, қандай ереже керегі өзі көрінеді. Әр ережеге бір `if` пен бір `throw` жаз.
- Ережелерді қарапайымнан баста: ұзындығы (`text.length`), сосын жеке таңбалар (`text[0]`). Рұқсат етілген таңбаларды `"abcdefgh".includes(text[0])` тексереді.
- Форманың тыңдаушысы: `event.preventDefault()`, сосын `try { validate(…); answer.textContent = "Жарайды"; } catch (error) { answer.textContent = error.message; }`.
=== after
`good` мен `bad` - функцияңның шағын автоматты тексеруі. Ережені өзгерткен сайын осы үлгілерді қайта жүргізсең, бұрын жұмыс істеген нәрсе бұзылып қалғанын бірден байқайсың.
:::

:::quiz
1. Консольде мына жазу тұр. Бос мән `area` функциясына қай жолдан берілді?
```text
TypeError: Cannot read properties of undefined (reading 'width')
    at area (script.js:4:15)
    at price (script.js:9:18)
    at script.js:21:7
```
a) 4-жолдан, себебі код сол жерде тоқтады
b) 21-жолдан, себебі ол стектің ең соңында тұр
c) 9-жолдан, себебі `area` функциясын сол жол шақырған !
d) 15-жолдан, себебі ол бірінші жолда жазылған
> Стектегі әр жол өзінен жоғарысын шақырған. `area` ішіндегі 4-жол қатені тек байқаған, ал мәнді оған 9-жол берді. 15 - жолдың нөмірі емес, 4-жолдағы таңбаның орны.

2. Файлдың 1-жолы - `console.log("Басталды");`, 30-жолда бір жақша жабылмай қалған. Консольге не шығады?
a) Тек `SyntaxError`, «Басталды» шықпайды !
b) «Басталды», сосын 30-жолдағы `SyntaxError`
c) «Басталды», ал бұзылған жол үнсіз өткізіледі
d) Ештеңе шықпайды, бет те, консоль да бос
> Браузер файлды алдымен түгел оқиды, жазылуы бұзық болса, бірде-бір жолын орындамайды. «Басталды», сосын қате деген жауап орындалу кезінде шығатын қатеге, мысалы `TypeError` түріне тән.

3. `try` ішінде үш жол бар, қате екіншісінде шықты. Не болады?
a) Үшінші жол орындалады, сосын `catch` басталады
b) Екінші жол қайта орындалады, сосын `catch` басталады
c) `catch` орындалып болған соң үшінші жолға қайтады
d) Үшінші жол орындалмайды, бірден `catch` басталады !
> `catch` біткен соң да код `try` ішіне қайтпайды, `catch` блогынан кейінгі жолдан жалғасады. Міндетті түрде орындалатын жұмысқа `finally` бар.

4. Қай жағдайда `try` мен `catch` орынды?
a) Функцияның атын қате жаза берсең, соны жасыру үшін
b) Браузерде сақталған JSON мәтінін оқығанда !
c) Циклдің неше рет айналатыны белгісіз болғанда
d) Айнымалы сан ба, мәтін бе, соны білу үшін
> Сақталған мәтін саған бағынбайды: оны басқа нұсқа не адам бұзуы мүмкін. Қате жазылған атауды ұстау себебін жасырады, оны түзету керек.

5. `catch (error) {}` деп жазылған бетте не қауіпті?
a) Қате болса да, ешкім білмейді, себебін табу қиындайды !
b) Бос блок `SyntaxError` береді, файл орындалмайды
c) Қате екі есе көбейіп, консольді толтырып тастайды
d) `try` ішіндегі жолдар екі рет орындалып кетеді
> Код дұрыс жазылған, сондықтан ешқандай ескерту шықпайды. Қате ұсталды да, із қалдырмай жоғалды. Кемінде `console.error(error)` керек.

6. `price(kg)` функциясына теріс салмақ берілді. Неге `return "Қате"` орнына `throw new Error("Салмақ теріс")` дұрысырақ?
a) `throw` функцияны `return` сөзінен жылдамырақ бітіреді
b) `return` функциядан мәтін қайтара алмайды, тек сан қайтарады
c) `throw` теріс санды автоматты түрде оңға айналдырады
d) «Қате» мәтінін шақырған код баға деп есептей беруі мүмкін !
> `return` мәтінді де еркін қайтарады, мәселе содан кейін басталады: `"Қате" * 2` сияқты есептеу `NaN` береді, себебі алыста қалады. Лақтырылған қате шақырған жерді бірден тоқтатады.

7. Функцияда `try { return 5; } finally { console.log("Соңы"); }` тұр. Функция шақырылса, не болады?
a) 5 қайтады, «Соңы» шықпайды, себебі `return` бәрін бітірді
b) «Соңы» шығады, ал функция `undefined` қайтарады
c) «Соңы» шығады, сосын функция 5 қайтарады !
d) `catch` жоқ болғандықтан, `SyntaxError` шығады
> `finally` блогы `return` кездессе де орындалады, қайтарылатын мән содан кейін барып шығады. `catch` міндетті емес, `try` мен `finally` екеуі ғана тұра алады.

8. Себеттегі қосынды кейде дұрыс, кейде бұрыс шығады, консоль таза. Ең бірінші не істейсің?
a) Есептейтін функцияны басынан қайта жазып шығасың
b) Қай тауармен, қай қадамнан кейін бұзылатынын анықтайсың !
c) Барлық функцияны `try` блогына орап, `catch` бос қалдырасың
d) Бетті басқа браузерде ашып, қате кетуін күтесің
> Қайталай алмаған қатені түзете де, тексере де алмайсың. Қайта жазу жұмысты көбейтеді, ал себебі, мысалы мәтін болып келген сан, жаңа кодта да қалуы мүмкін.
:::
