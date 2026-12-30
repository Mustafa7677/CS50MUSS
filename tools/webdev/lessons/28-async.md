---
stage: js
title: Асинхронды код және fetch
lead: Сервердің жауабы бірден келмейді, ал бет оны қатып күтпеуі керек. Бұл сабақта кодтың күткен сәтін көзбен көріп, деректі өзі алатын бет құрасың. Ол жүктеліп жатқанын да, дерек жоғын да, қатені де адамға айтады.
time: 90
goals:
- Күту бар кодта консоль жолдары қай ретпен шығатынын айту
- Сервердің жауабын `await` арқылы күтіп, сәтсізін `response.ok` бойынша тану
- Бетте жүктелу, дайын, бос және қате күйлердің бәрін көрсету
- Бір-біріне тәуелсіз сұраныстарды қатар жіберу
terms:
- асинхронды код | asynchronous code | Ұзақ жұмысты бастап қойып, нәтижесін күтпей әрі қарай жүретін бағдарлама бөлігі.
- оқиғалар циклі | event loop | Кезектен бір функция алып, ол толық біткен соң ғана келесісін алатын браузер тетігі.
- уәде | promise | Нәтижесі кейін белгілі болатын объект: ол не орындалады, не бұзылады.
- сұраныс | HTTP request | Браузердің серверге жіберген өтініші: қай мекенжайдан не керек екені.
- жауап | HTTP response | Сервердің қайтарғаны: күй коды, қызметтік мәлімет және деректің өзі.
- күй коды | status code | Сұраныс қалай аяқталғанын айтатын үш таңбалы сан, мысалы 200 не 404.
- жүктелу күйі | loading state | Дерек әлі жолда болғанда беттің адамға көрсететіні.
recap:
- `setTimeout` функцияны кезекке қояды. 0 мс берсең де, ол ағымдағы код толық біткен соң ғана орындалады.
- `await` уәде орындалғанша өз функциясын ғана кідіртеді, бет жұмыс істей береді. Ол `async` функцияның ішінде жазылады.
- `await` ұмытылса, мәннің орнында уәденің өзі қалады. Белгісі - `undefined`, `[object Promise]` не `is not a function`.
- `fetch` екі рет күтіледі: алдымен жауаптың басы, сосын `response.json()` оқитын деректің өзі.
- 404 пен 500 - да жауап, `fetch` оларға қате лақтырмайды. Сондықтан `response.ok` тексеріледі.
- Беттің төрт күйі бар: жүктеліп жатыр, дайын, бос, қате. Күту белгісін `finally` ішінде жина.
- `Promise.all` тәуелсіз сұраныстарды қатар күтеді, нәтижелер берілген ретпен келеді.
---
## Аспан серверден келеді {#start}

Бет ашылғанда аспан қараңғы: жұлдыздардың орны серверде тұр. Олар келгенше бетте не жазылатынына қара.

:::live sky
@ height: 300
@ note: Мекенжайдағы `/api/sky` орнына `/api/error`, сосын `/api/empty` деп жазып көр. Екеуінде де бет не болғанын адамға айтады.
=== script.js
const sky = document.querySelector("#sky");
const message = document.querySelector("#message");

async function load() {
  message.textContent = "Жүктеліп жатыр…";

  try {
    const response = await fetch("/api/sky");
    if (!response.ok) throw new Error(`күй коды ${response.status}`);

    const stars = await response.json();
    for (const star of stars) {
      const dot = document.createElement("li");
      dot.textContent = star.name;
      dot.style.left = `${star.x}%`;
      dot.style.top = `${star.y}%`;
      sky.append(dot);
    }
    message.textContent = stars.length > 0 ? "Жетіқарақшы" : "Бұлт басып тұр";
  } catch (error) {
    message.textContent = `Аспан ашылмады: ${error.message}`;
  }
}

load();
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<p id="message"></p>
<ul id="sky"></ul>
=== style.css
body { margin: 0; font-family: system-ui, sans-serif; background: #0c1630; color: #f4efe2; }
#message { margin: 0; padding: 12px 16px; font-weight: 700; }
#sky { position: relative; max-width: 460px; margin: 0; padding: 0; aspect-ratio: 8 / 5; }
#sky li { position: absolute; font-size: 13px; list-style: none; animation: rise 1s; }
#sky li::before {
  content: "";
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  background: #ffe9a8;
  box-shadow: 0 0 10px 2px #ffd76a;
}
@keyframes rise { from { opacity: 0; } }
=== api.json
{
  "GET /api/sky": {
    "delay": 1200,
    "body": [
      { "name": "Темірқазық", "x": 72, "y": 6 },
      { "name": "Алькаид", "x": 4, "y": 28 },
      { "name": "Мицар", "x": 15, "y": 35 },
      { "name": "Алиот", "x": 20, "y": 46 },
      { "name": "Мегрец", "x": 26, "y": 59 },
      { "name": "Фекда", "x": 24, "y": 73 },
      { "name": "Мерак", "x": 36, "y": 86 },
      { "name": "Дубхе", "x": 42, "y": 72 }
    ]
  }
}
:::

Жұлдыздың аты да, орны да `script.js` ішінде жоқ, бәрі жауаппен келді. Ол жауапты осы курстың **оқу сервері** береді: шын сервердей кешігеді, кейде қате қайтарады, кейде бос тізім. Айтпақшы, Мерак пен Дубхені қосатын түзу Темірқазыққа апарады, түнде солтүстікті осылай табады.

Кодта жаңа сөздер бар: `async`, `await`, `fetch`, `response.ok`. Сабақ соңында мұндай бетті өзің жазасың. Ал бірінші сұрақ мынау: жауап келгенше код не істеп тұрады?

## Күту кодты тоқтатпайды {#wait}

Таңғы асты елестет: шәй қайнағанша ешкім шәйнекке қарап тұрмайды, нанын қыздырады, дастарқанын жаяды. Код та солай істейді. Жолақтарды `time.js` сызады, саған керегі - `script.js`.

:::live breakfast
@ view: both
@ height: 170
@ note: Консоль жолдарының реті код ретімен бірдей ме? Енді шәйдің уақытын 500 қыл: қай жолдар орын ауыстырды?
=== script.js
function cook(dish, ms) {
  console.log(`${dish} қойылды`);
  setTimeout(() => console.log(`${dish} дайын`), ms);
}

cook("Шәй", 3000);
cook("Жұмыртқа", 2000);
cook("Нан", 1000);

console.log("Дастарқан жайып жатырмын");
=== index.html
<link rel="stylesheet" href="style.css">
<script src="time.js" defer></script>
<script src="script.js" defer></script>
<ol id="time"></ol>
=== style.css
body { font-family: system-ui, sans-serif; }
#time { margin: 0; padding: 0; list-style: none; }
#time li { margin-block: 6px; font-size: 13px; }
#time span {
  display: block;
  min-width: 44px;
  box-sizing: border-box;
  padding: 3px 6px;
  border-radius: 5px;
  background: #8a5a13;
  color: #fff;
  white-space: nowrap;
}
#time .done { background: #1f6b3b; }
=== time.js
// Дайын файл: әр таймер мен сұранысты уақыт жолағы қылып сызады
{
  const box = document.querySelector("#time");
  const rows = [];
  let zero = 0;
  let moving = false;

  function draw() {
    const now = performance.now();
    const span = Math.max(3000, now - zero);
    for (const { bar, start, end = now } of rows) {
      bar.style.marginLeft = `${((start - zero) / span) * 90}%`;
      bar.style.width = `${((end - start) / span) * 90}%`;
      bar.textContent = `${((end - start) / 1000).toFixed(1).replace(".", ",")} с`;
    }
    moving = rows.some((row) => row.end === undefined);
    if (moving) requestAnimationFrame(draw);
  }

  function track(name) {
    const start = performance.now();
    if (rows.every((row) => start - row.end > 300)) {
      zero = start;
      rows.length = 0;
      box.replaceChildren();
    }

    const bar = document.createElement("span");
    const item = document.createElement("li");
    const row = { bar, start };
    item.append(name, bar);
    box.append(item);
    rows.push(row);
    if (!moving) draw();

    return () => {
      row.end = performance.now();
      bar.classList.add("done");
    };
  }

  const timer = window.setTimeout;
  window.setTimeout = (run, ms = 0) => {
    const stop = track(`setTimeout, ${ms} мс`);
    return timer(() => {
      stop();
      run();
    }, ms);
  };

  const request = window.fetch;
  window.fetch = async (url, options) => {
    const stop = track(url);
    try {
      return await request(url, options);
    } finally {
      stop();
    }
  };
}
:::

`setTimeout(функция, 3000)` ештеңе күтпейді. Ол браузерге «осыны 3000 миллисекундтан кейін шақыр» деп тапсырады да, код бірден келесі жолға өтеді. Сондықтан үш жолақ бір мезгілде өсті, ал соңғы жолдағы сөз «дайын» дегендердің бәрінен бұрын шықты. Нәтижесін күтпей жүре беретін мұндай кодты **асинхронды код** (asynchronous code) дейді.

Уақыты келген функция ортадан килікпейді, кезекке тұрады:

```text
1. Ағымдағы код        cook, cook, cook, console.log   ->  толық бітеді
2. Кезектің басы       Нан дайын                       ->  орындалады, бітеді
3. Кезектегі келесі    Жұмыртқа дайын                  ->  орындалады, бітеді
4. Кезек бос           браузер күтеді, бет басуға жауап береді
```

JavaScript бір мезетте бір ғана жұмыс істейді: біреуін бітіреді, сосын кезектен келесісін алады. Бұл айналымды **оқиғалар циклі** (event loop) дейді. `click` тыңдаушысы да осы кезекке тұрады. Сондықтан ұзақ айналатын цикл кезекті бітеп тастайды: ол біткенше бірде-бір батырма жауап бермейді.

:::predict zero
@ q: Таймерге 0 миллисекунд берілді. Консольге не шығады?
=== script.js
console.log("Есік қағылды");

setTimeout(() => {
  console.log("Қонақ кірді");
}, 0);

console.log("Төр дайын");
=== options
* Есік қағылды\nҚонақ кірді\nТөр дайын
* Қонақ кірді\nЕсік қағылды\nТөр дайын
*! Есік қағылды\nТөр дайын\nҚонақ кірді
* Есік қағылды\nТөр дайын
=== why
0 «дәл қазір» дегенді емес, «кезек босай салысымен» дегенді білдіреді. Функция кезекке тұрды, ал ағымдағы код алдымен соңына дейін жүрді.
:::

`setTimeout` таймердің нөмірін қайтарады. Ойың өзгерсе, `clearTimeout(нөмірі)` оны уақыты келмей тұрып тоқтатады.

## Уәде және await {#promise}

Шамды жағу, күту, сөндіру, тағы күту. Мұны `setTimeout` арқылы жазсаң, функция ішіне функция кіре береді. `await` сол тізбекті жай жолдарға айналдырады.

:::live morse
@ height: 210
@ note: «Белгі беру» батырмасын бас: үш қысқа, үш ұзақ, үш қысқа. Сосын екі `await` сөзін де өшіріп, қайта бас. Шам неге жанбай қалды?
=== script.js
const lamp = document.querySelector("#lamp");
const button = document.querySelector("button");

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function send(code) {
  for (const sign of code) {
    lamp.classList.add("on");
    await pause(sign === "-" ? 750 : 250);
    lamp.classList.remove("on");
    await pause(250);
  }
}

button.addEventListener("click", () => send("...---..."));
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>SOS белгісі</h1>
<div id="lamp"></div>
<button type="button">Белгі беру</button>
=== style.css
body { font-family: system-ui, sans-serif; }
h1 { margin: 0 0 12px; font-size: 20px; }
#lamp { width: 90px; height: 90px; margin-bottom: 14px; border-radius: 50%; background: #3b3a36; }
#lamp.on { background: #ffd34d; box-shadow: 0 0 30px 8px #ffd34d; }
button { padding: 10px 20px; font: inherit; }
:::

`pause(250)` функциясы бірден қайтады, бірақ сан емес, **уәде** (promise) береді: нәтижесі кейін белгілі болатын объект. Уәденің үш күйі бар:

| Күйі | Мағынасы |
|---|---|
| `pending` | әлі күтіліп тұр |
| `fulfilled` | орындалды, нәтижесі дайын |
| `rejected` | бұзылды, ішінде қате объектісі бар |

`await` уәде орындалғанша күтеді де, нәтижесін береді. Уәде бұзылса, дәл сол жолда қате лақтырылады, оны өзіңе таныс `catch` ұстайды.

Кідіретіні - бет емес, `await` тұрған функция ғана. Ондай функцияның алдына `async` жазылады: `async function send(code)` не `async (code) => { … }`. `async` функция әрдайым уәде қайтарады, демек оны да `await` арқылы күтуге болады.

`new Promise(…)` уәдені қолдан жасайды, `resolve` шақырылған сәтте ол орындалды деп саналады. Бұл көбіне таймерге керек, `fetch` сияқты функциялар уәдені өзі береді.

:::predict oven
@ q: `bake` ішінде `await` бар, ал оны шақырған жерде жоқ. Консольге не шығады?
=== script.js
function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function bake() {
  console.log("Нан пешке кетті");
  await pause(50);
  console.log("Нан пісті");
}

bake();
console.log("Самауыр қойдым");
=== options
* Нан пешке кетті\nНан пісті\nСамауыр қойдым
*! Нан пешке кетті\nСамауыр қойдым\nНан пісті
* Самауыр қойдым\nНан пешке кетті\nНан пісті
* Нан пешке кетті\nСамауыр қойдым
=== why
`bake` бірінші `await` жолына дейін кәдімгі функциядай жүрді. Сол жерде ол кідірді, ал шақырған код әрі қарай кетті. Пеш біткен соң `bake` тоқтаған жерінен жалғасты.
:::

## Сұраныс және жауап {#fetch}

Сирек кездесетін аңдардың тізімі серверде тұр, әрқайсысының нөмірі бар. Консольге жауаптың күй коды мен ішіндегі дерегі шығады.

:::live animals
@ view: both
@ height: 190
@ note: 2 нөмірін, сосын 9 нөмірін сұра: бетте не жазылды? Енді `console.log(response.status, response.ok);` жолынан кейін `if (!response.ok) throw new Error("Ондай аң жоқ");` қосып, 9-ды қайтала.
=== script.js
const form = document.querySelector("form");
const number = document.querySelector("#number");
const card = document.querySelector("#card");

async function show(id) {
  const response = await fetch(`/api/animals/${id}`);
  console.log(response.status, response.ok);

  const animal = await response.json();
  console.log(animal);
  card.textContent = `${animal.name}: ${animal.place}`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  show(number.value);
});

show(1);
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<form>
  <label>Аңның нөмірі <input id="number" type="number" value="2" min="1"></label>
  <button type="submit">Сұрау</button>
</form>
<p id="card"></p>
=== style.css
body { font-family: system-ui, sans-serif; }
input { width: 70px; padding: 8px; font: inherit; }
button { padding: 8px 18px; font: inherit; }
#card { font-size: 20px; font-weight: 700; }
=== api.json
{
  "/api/animals": [
    { "id": 1, "name": "Қар барысы", "place": "Іле Алатауы" },
    { "id": 2, "name": "Құлан", "place": "Алтын-Емел" },
    { "id": 3, "name": "Қоқиқаз", "place": "Теңіз көлі" },
    { "id": 4, "name": "Тоғай бұғысы", "place": "Сырдария бойы" }
  ]
}
:::

`fetch` серверге **сұраныс** (HTTP request) жіберіп, уәде қайтарады. Бірінші `await` **жауап** (HTTP response) басталғанда бітеді: күй коды белгілі, бірақ деректің өзі әлі жолда. `response.json()` оны соңына дейін оқып, мәтінді объектіге айналдырады. Ол да уақыт алады, сондықтан екінші `await` керек.

**Күй коды** (status code) сұраныс қалай аяқталғанын айтады:

| Код | Мағынасы | `response.ok` |
|---|---|---|
| 200 | бәрі дұрыс, дерек ішінде | `true` |
| 201 | жаңа жазба сақталды | `true` |
| 404 | мұндай нәрсе серверде жоқ | `false` |
| 500 | сервердің өз кодында қате шықты | `false` |

:::predict gone
@ kind: js
@ q: Серверде 99 нөмірлі оқушы жоқ, код `try` ішінде тұр. Консольге не шығады?
=== script.js
async function load() {
  try {
    const response = await fetch("/api/students/99");
    console.log(response.status, response.ok);
  } catch (error) {
    console.log("Қате ұсталды");
  }
}

load();
=== options
* Қате ұсталды
* 404 false\nҚате ұсталды
* 200 true
*! 404 false
=== why
Сервер жауап берді, тек жауабы «жоқ» деген сөз. `fetch` үшін бұл - сәтті аяқталған сұраныс. Ол жауап мүлде келмегенде ғана қате лақтырады: интернет үзілсе не сервер табылмаса.
:::

Сондықтан әр сұраныстан кейін `if (!response.ok) throw new Error(…)` деген бір жол тұрады: ол сәтсіз жауапты да, үзілген байланысты да бір `catch` блогына жинайды.

Жиі кездесетін тағы бір қате - `await` сөзін ұмыту. Мына кодта ол екі жерде жоқ:

:::live forgot
@ view: both
@ height: 120
@ error: expected
@ note: Алдымен `fetch` алдына `await` қой: қызыл жазу кетеді, бірақ бетте `undefined` тұр. Сосын `response.json()` алдына да қой.
=== script.js
const card = document.querySelector("#card");

async function show() {
  const response = fetch("/api/weather");
  const weather = response.json();

  card.textContent = `${weather.city}: ${weather.temp}°`;
}

show();
=== index.html
<script src="script.js" defer></script>
<h1>Ауа райы</h1>
<p id="card"></p>
:::

:::warn
`await` ұмытылса, айнымалыда нәтиже емес, уәденің өзі тұрады. Белгісін жаттап ал: `response.json is not a function`, бетте `undefined` не `[object Promise]`, консольде `Promise {<pending>}`. Үшеуінің де емі біреу: күтілмеген жерді тауып, `await` қою.
:::

Мекенжайға адам терген мәтін қосылса, оны `encodeURIComponent` арқылы өткіз. Онсыз `шай & сүт` деген іздеуде `&` белгісі мекенжайды екіге бөліп жібереді:

```js
const response = await fetch(`/api/words?q=${encodeURIComponent(text)}`);
```

:::deep Деректі жіберу: POST
Екінші аргумент берілмесе, `fetch` деректі тек сұрайды, бұл әдісті `GET` дейді. Жаңа жазба жіберу үшін үш нәрсе қосылады: әдісі, дененің түрі және дененің өзі. Денесі мәтін болуы керек, сондықтан `JSON.stringify` жазылады.

```js
const response = await fetch("/api/todos", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "Кітапты қайтару", done: false }),
});

const saved = await response.json();
console.log(response.status, saved.id); // 201 4
```

Сервер жазбаға өзі `id` беріп, сақталған түрін қайтарады. Бар жазбаны өзгертуге `PATCH`, өшіруге `DELETE` әдісі бар.
:::

## Беттің төрт күйі {#states}

Боранда кей жол жабылады. Мына бет соның тізімін сұрайды, ал сервердің қалай жауап беретінін тізімнен өзің таңдайсың.

:::live roads
@ height: 260
@ note: Үш жағдайдың әрқайсысында «Тексеру» батырмасын бас. Сосын `finally` блогын түгел өшіріп, қайта сына: батырма неге енді басылмайды?
=== script.js
const choice = document.querySelector("#choice");
const button = document.querySelector("button");
const message = document.querySelector("#message");
const list = document.querySelector("#roads");

function show(roads) {
  for (const road of roads) {
    const item = document.createElement("li");
    item.textContent = `${road.name}: ${road.reason}`;
    list.append(item);
  }
}

async function load() {
  list.replaceChildren();
  message.textContent = "Жүктеліп жатыр…";
  button.disabled = true;

  try {
    const response = await fetch(choice.value);
    if (!response.ok) throw new Error(`күй коды ${response.status}`);

    const roads = await response.json();
    show(roads);
    message.textContent = roads.length === 0 ? "Жабық жол жоқ" : "";
  } catch (error) {
    message.textContent = `Мәлімет алынбады (${error.message}). Қайталап көр`;
  } finally {
    button.disabled = false;
  }
}

button.addEventListener("click", load);
load();
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Жабық жолдар</h1>
<label for="choice">Сервер</label>
<select id="choice">
  <option value="/api/roads">боранды күн</option>
  <option value="/api/empty">ашық күн</option>
  <option value="/api/error">сервер құлады</option>
</select>
<button type="button">Тексеру</button>
<p id="message" role="status"></p>
<ul id="roads"></ul>
=== style.css
body { font-family: system-ui, sans-serif; }
h1 { margin-top: 0; font-size: 22px; }
select, button { padding: 8px 12px; font: inherit; }
#message { min-height: 1.5em; font-weight: 700; }
=== api.json
{
  "GET /api/roads": {
    "delay": 900,
    "body": [
      { "name": "Астана - Қарағанды", "reason": "боран" },
      { "name": "Көкшетау - Петропавл", "reason": "көктайғақ" }
    ]
  }
}
:::

Деректі серверден алатын әр беттің төрт күйі бар:

| Күй | Адам не көреді |
|---|---|
| жүктеліп жатыр | «Жүктеліп жатыр…», батырма басылмайды |
| дайын | тізімнің өзі |
| бос | «Жабық жол жоқ» |
| қате | не болғаны және не істеу керегі |

Бірінші жолдағыны **жүктелу күйі** (loading state) дейді. Ол болмаса, адам бет бұзылған деп ойлап, батырманы қайта-қайта басады.

Бос пен қатені шатастыруға болмайды. Сервер құлап тұрғанда бет «Жабық жол жоқ» десе, жүргізуші боранға шығып кетеді. Бос тізім - жауап, ал қате - жауаптың жоғы.

Күту белгісін жинайтын жол `finally` ішінде тұр, сондықтан сәтті де, сәтсіз де аяқталғанда орындалады. `role="status"` бар элементтің мәтіні өзгерсе, экран оқу құралы оны кезегі келгенде оқиды.

:::do
Күтуді шын сайттан көр. Chrome браузерінде:

1. Өзің жиі кіретін сайтты ашып, `F12` бас та, «Network» бөліміне өт.
2. Бетті қайта жүкте. Әр жол - бір сұраныс: «Status» бағанында күй коды, «Waterfall» бағанында уақыт жолағы тұр.
3. «No throttling» деген тізімнен «Slow 4G» таңдап, бетті қайта жүкте. Енді сайттың жүктелу күйін асықпай көресің.
4. Соңында тізімді «No throttling» қалпына қайтар.
:::

## Бірнеше сұраныс қатар {#all}

Таңғы экранға үш мәлімет керек: ауа райы, бірінші сабақ, автобус. Екі батырманы кезекпен басып, жолақтарды салыстыр.

:::live morning
@ height: 330
@ note: `/api/bus` кешігуін `api.json` ішінде 500-ден 1500-ге өзгерт. Екі тәсілдің қайсысы көбірек баяулады? Сосын `together` ішіндегі бір мекенжайды `/api/error` қылып көр.
=== script.js
const result = document.querySelector("#result");

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}, күй коды ${response.status}`);
  return await response.json();
}

function show(sky, lesson, bus) {
  result.textContent = `${sky.temp}°, ${lesson.name}, автобус ${bus.time}`;
}

async function inTurn() {
  const sky = await get("/api/sky");
  const lesson = await get("/api/lesson");
  const bus = await get("/api/bus");
  show(sky, lesson, bus);
}

async function together() {
  const [sky, lesson, bus] = await Promise.all([
    get("/api/sky"),
    get("/api/lesson"),
    get("/api/bus"),
  ]);
  show(sky, lesson, bus);
}

document.querySelector("#turn").addEventListener("click", inTurn);
document.querySelector("#all").addEventListener("click", together);
=== index.html
<link rel="stylesheet" href="style.css">
<script src="time.js" defer></script>
<script src="script.js" defer></script>
<button type="button" id="turn">Бірінен соң бірі</button>
<button type="button" id="all">Қатар</button>
<ol id="time"></ol>
<p id="result"></p>
=== style.css
body { font-family: system-ui, sans-serif; }
button { margin-bottom: 10px; padding: 9px 14px; font: inherit; }
#time { margin: 0; padding: 0; list-style: none; }
#time li { margin-block: 6px; font-size: 13px; }
#time span {
  display: block;
  min-width: 44px;
  box-sizing: border-box;
  padding: 3px 6px;
  border-radius: 5px;
  background: #8a5a13;
  color: #fff;
  white-space: nowrap;
}
#time .done { background: #1f6b3b; }
#result { font-weight: 700; }
=== api.json
{
  "GET /api/sky": { "delay": 900, "body": { "temp": -12 } },
  "GET /api/lesson": { "delay": 700, "body": { "name": "химия" } },
  "GET /api/bus": { "delay": 500, "body": { "time": "7:42" } }
}
=== time.js
// Дайын файл: әр таймер мен сұранысты уақыт жолағы қылып сызады
{
  const box = document.querySelector("#time");
  const rows = [];
  let zero = 0;
  let moving = false;

  function draw() {
    const now = performance.now();
    const span = Math.max(3000, now - zero);
    for (const { bar, start, end = now } of rows) {
      bar.style.marginLeft = `${((start - zero) / span) * 90}%`;
      bar.style.width = `${((end - start) / span) * 90}%`;
      bar.textContent = `${((end - start) / 1000).toFixed(1).replace(".", ",")} с`;
    }
    moving = rows.some((row) => row.end === undefined);
    if (moving) requestAnimationFrame(draw);
  }

  function track(name) {
    const start = performance.now();
    if (rows.every((row) => start - row.end > 300)) {
      zero = start;
      rows.length = 0;
      box.replaceChildren();
    }

    const bar = document.createElement("span");
    const item = document.createElement("li");
    const row = { bar, start };
    item.append(name, bar);
    box.append(item);
    rows.push(row);
    if (!moving) draw();

    return () => {
      row.end = performance.now();
      bar.classList.add("done");
    };
  }

  const timer = window.setTimeout;
  window.setTimeout = (run, ms = 0) => {
    const stop = track(`setTimeout, ${ms} мс`);
    return timer(() => {
      stop();
      run();
    }, ms);
  };

  const request = window.fetch;
  window.fetch = async (url, options) => {
    const stop = track(url);
    try {
      return await request(url, options);
    } finally {
      stop();
    }
  };
}
:::

`Promise.all` уәделер массивін алып, бәрі орындалғанша күтеді. Нәтижелері массивке берілген ретпен келеді, қай жауап бұрын жеткені маңызды емес. Барлық уақыт қосындыға емес, ең баяу сұранысқа тең.

Уәденің біреуі бұзылса, `Promise.all` да бірден бұзылады, сондықтан оны `try` ішіне сал.

Ал екінші сұраныс біріншінің жауабына сүйенсе, қатар жіберу мүмкін емес. Мысалы, алдымен оқушының сыныбын біліп, сосын сол сыныптың кестесін сұрайсың. Онда екі `await` бірінен соң бірі тұрғаны дұрыс.

:::deep бірі құласа да, қалғаны керек болса
Ауа райы келмей қалса, автобусты да көрсетпей қою орынсыз. `Promise.allSettled` ешқашан бұзылмайды, ол әр уәденің қалай аяқталғанын айтады:

```js
const results = await Promise.allSettled([get("/api/sky"), get("/api/error")]);

for (const result of results) {
  if (result.status === "fulfilled") {
    console.log(result.value);
  } else {
    console.log(result.reason.message);
  }
}
```

Басты беті бірнеше бөліктен тұратын сайттар осылай жасайды: бір бөлік бос қалады, қалғаны жұмыс істейді.
:::

:::task toast
@ level: 1
@ title: Өзі кететін хабар
=== text
Күнделік бетінде «Сақтау» батырмасы бар, бірақ адам жазбасы сақталды ма, білмейді. Батырма басылғанда хабар шығып, артынан өзі кетсін:

- батырма басылған сәтте `#toast` ішінде «Сақталды» деген сөз тұрады;
- `time` миллисекундтан кейін `#toast` қайта бос қалады;
- батырма кейін тағы басылса, хабар қайта шығады.
=== start script.js
const button = document.querySelector("button");
const toast = document.querySelector("#toast");
const time = 600;
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Күнделік</h1>
<label for="day">Бүгін не болды?</label>
<textarea id="day" rows="3"></textarea>
<button type="button">Сақтау</button>
<p id="toast" role="status"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 22px; }
textarea { display: block; width: 100%; box-sizing: border-box; margin-block: 6px; font: inherit; }
button { padding: 10px 20px; font: inherit; }
#toast { min-height: 1.5em; font-weight: 700; color: #1f6b3b; }
=== ref script.js
const button = document.querySelector("button");
const toast = document.querySelector("#toast");
const time = 600;

button.addEventListener("click", () => {
  toast.textContent = "Сақталды";
  setTimeout(() => {
    toast.textContent = "";
  }, time);
});
=== tests
- Басылған сәтте хабар шығады :: await click($("button")); return text($("#toast")) === "Сақталды"
- Хабар 600 мс тұрып, өзі кетеді :: const start = performance.now(); await click($("button"));
  if (text($("#toast")) === "") return "Батырма басылды, ал #toast бос";
  for (let i = 0; i < 80 && text($("#toast")) !== ""; i++) await wait(25);
  const passed = Math.round(performance.now() - start);
  if (text($("#toast")) !== "") return "Екі секунд өтті, бірақ хабар әлі тұр";
  return passed >= 580 || `Хабар ${passed} мс-тан кейін кетіп қалды, 600 мс тұруы керек`
- Келесі басуда хабар қайта шығады :: await click($("button")); for (let i = 0; i < 80 && text($("#toast")) !== ""; i++) await wait(25);
  await click($("button")); return text($("#toast")) === "Сақталды"
=== hints
- Екі іс бар: мәтінді бірден жазу және оны кейін өшіру. Екіншісін «кейін шақыр» деп браузерге тапсыр.
- `setTimeout` екі аргумент алады: функция және миллисекунд. Функцияны шақырып емес, өзін бер.
- Тыңдаушының ішінде: `toast.textContent = "Сақталды";`, сосын `setTimeout(() => { toast.textContent = ""; }, time);`.
=== after
Батырманы жарты секунд сайын екі рет бас: екінші хабар ерте кетіп қалады, өйткені бірінші таймер әлі жүріп тұрған. Таймердің нөмірін сақтап, жаңасын қоймас бұрын `clearTimeout` шақырсаң, бұл да түзеледі.
:::

:::task greenhouse
@ level: 1
@ type: fix
@ title: Жылыжай датчигі
@ view: both
=== text
Мектеп жылыжайындағы датчик температура мен ылғалды серверге жібереді, бет соны көрсетуі керек. Қазір бет бос, консольде қызыл жазу тұр.

Қатені тап та, түзет:

- `#now` ішінде «27°, ылғалы 64%» деп тұрады;
- сандар серверден алынады: датчик басқа мән берсе, `show()` қайта шақырылғанда бет соны көрсетеді.
=== start script.js
const now = document.querySelector("#now");

async function show() {
  const response = fetch("/api/greenhouse");
  const air = response.json();

  now.textContent = `${air.temp}°, ылғалы ${air.humidity}%`;
}

show();
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Мектеп жылыжайы</h1>
<p id="now"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; background: #eef5e9; color: #1f3320; }
h1 { font-size: 22px; }
#now { font-size: 24px; font-weight: 700; }
=== ro api.json
{
  "GET /api/greenhouse": { "body": { "temp": 27, "humidity": 64 } }
}
=== ref script.js
const now = document.querySelector("#now");

async function show() {
  const response = await fetch("/api/greenhouse");
  const air = await response.json();

  now.textContent = `${air.temp}°, ылғалы ${air.humidity}%`;
}

show();
=== tests
- Бетте датчиктің мәні тұр :: for (let i = 0; i < 40 && text($("#now")) !== "27°, ылғалы 64%"; i++) await wait(25);
  return text($("#now")) === "27°, ылғалы 64%"
- Датчик басқа мән берсе, бет те өзгереді :: for (let i = 0; i < 40 && text($("#now")) === ""; i++) await wait(25);
  server.set("GET /api/greenhouse", { body: { temp: 19, humidity: 80 } }); await show();
  for (let i = 0; i < 40 && text($("#now")) !== "19°, ылғалы 80%"; i++) await wait(25);
  return text($("#now")) === "19°, ылғалы 80%"
=== hints
- Консольдегі хабар `response.json is not a function` дейді. Демек `response` ішінде жауап емес, басқа нәрсе тұр. Ол не?
- `fetch` те, `response.json()` те бірден дерек емес, уәде қайтарады.
- Екі жолға да `await` керек: `await fetch(…)` және `await response.json()`.
=== after
Бірінші `await` қойылғанда қызыл жазу жоғалды, бірақ бет әлі бұрыс еді. Қатесіз код пен дұрыс код бір нәрсе емес, нәтижеге өзің де қара.
:::

:::task breathe
@ level: 2
@ title: Тыныс жаттығуы
@ height: 300
=== text
Емтихан алдында тынысты реттейтін бет. Шеңбер үлкейсе, дем аласың, кішірейсе, дем шығарасың. `steps` массиві мен `pause` дайын, саған `breathe(rounds, ms)` функциясын жазу керек:

- бір айналымда `#circle` ішінде кезекпен «Дем ал», «Ұста», «Дем шығар» тұрады, әрқайсысы `ms` миллисекунд;
- мәтінмен бірге элементтің класы да ауысады: `in`, `hold`, `out`. Өлшемін CSS өзі өзгертеді;
- айналым `rounds` рет қайталанады, соңында «Болды» деген сөз шығады;
- жаттығу жүріп жатқанда `#start` батырмасы басылмайды, біткенде қайта қосылады.
=== start script.js
const circle = document.querySelector("#circle");
const button = document.querySelector("#start");

const steps = [
  { name: "in", text: "Дем ал" },
  { name: "hold", text: "Ұста" },
  { name: "out", text: "Дем шығар" },
];

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function breathe(rounds, ms) {
  // осы жерге жаз
}

button.addEventListener("click", () => breathe(2, 3000));
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Тыныс жаттығуы</h1>
<p id="circle" role="status">Дайынсың ба?</p>
<button type="button" id="start">Бастау</button>
=== ro style.css
body { font-family: system-ui, sans-serif; text-align: center; }
h1 { font-size: 20px; }
#circle {
  display: grid;
  place-items: center;
  width: 150px;
  height: 150px;
  margin: 0 auto 16px;
  border-radius: 50%;
  background: #1d5a63;
  color: #fff;
  font-weight: 700;
  scale: 0.75;
  transition: scale 2.5s ease-in-out;
}
#circle.in, #circle.hold { scale: 1; }
button { padding: 10px 24px; font: inherit; }
=== ref script.js
const circle = document.querySelector("#circle");
const button = document.querySelector("#start");

const steps = [
  { name: "in", text: "Дем ал" },
  { name: "hold", text: "Ұста" },
  { name: "out", text: "Дем шығар" },
];

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function breathe(rounds, ms) {
  button.disabled = true;

  for (let i = 0; i < rounds; i++) {
    for (const step of steps) {
      circle.textContent = step.text;
      circle.className = step.name;
      await pause(ms);
    }
  }

  circle.textContent = "Болды";
  circle.className = "";
  button.disabled = false;
}

button.addEventListener("click", () => breathe(2, 3000));
=== tests
- Үш қадам ретімен өтіп, «Болды» шығады :: const seen = []; new window.MutationObserver(() => { const now = text($("#circle")); if (seen.at(-1) !== now) seen.push(now); }).observe($("#circle"), { childList: true, characterData: true, subtree: true });
  breathe(1, 40); for (let i = 0; i < 40 && text($("#circle")) !== "Болды"; i++) await wait(25);
  return eq(seen, ["Дем ал", "Ұста", "Дем шығар", "Болды"]) || (seen.length < 2 ? `Бетте бірден «${seen[0] ?? text($("#circle"))}» тұр. Әр қадамнан кейін await pause(ms) керек` : `Экрандағы реті: ${seen.join(", ")}`)
- Әр қадамда класы да ауысады :: const seen = []; new window.MutationObserver(() => { const now = $("#circle").className; if (now && seen.at(-1) !== now) seen.push(now); }).observe($("#circle"), { attributes: true });
  breathe(1, 40); for (let i = 0; i < 40 && text($("#circle")) !== "Болды"; i++) await wait(25);
  return eq(seen, ["in", "hold", "out"]) || `Кластардың реті: ${seen.join(", ") || "класс ауыспады"}`
- Екі айналымда алты қадам, әрқайсысы `ms` миллисекунд :: const asked = []; const later = window.setTimeout; window.setTimeout = (f, ms, ...a) => { asked.push(ms); return later(f, Math.min(ms, 20), ...a); };
  breathe(2, 4000); for (let i = 0; i < 40 && text($("#circle")) !== "Болды"; i++) await wait(25);
  const long = asked.filter((ms) => ms === 4000).length;
  return long === 6 || `breathe(2, 4000) шақырылды: 4000 мс үзіліс ${long} рет болды, 6 рет болуы керек`
- Жаттығу кезінде батырма басылмайды :: const later = window.setTimeout; window.setTimeout = (f, ms, ...a) => later(f, Math.min(ms, 40), ...a);
  await click($("#start")); if (!$("#start").disabled) return "Жаттығу басталды, бірақ батырма әлі басылады";
  for (let i = 0; i < 60 && $("#start").disabled; i++) await wait(25);
  return (!$("#start").disabled && text($("#circle")) === "Болды") || `Біткен соң батырма қосылып, «Болды» тұруы керек. Қазір шеңберде «${text($("#circle"))}»`
=== hints
- Екі цикл керек: сыртқысы айналымды санайды, ішкісі `steps` массивін аралайды. Күту ішкі циклде тұрады.
- Ішкі циклдің үш жолы бар: мәтінді жазу, `circle.className = step.name`, сосын `await pause(ms)`. Соңғы жолсыз цикл бәрін бір сәтте бітіреді.
- Батырманы функцияның басында `button.disabled = true` деп өшір, соңында `false` қыл. «Болды» мәтіні де соңында, екі циклден кейін жазылады.
=== after
`await` циклді де кідіртеді, сондықтан таймердің ішіне таймер салудың қажеті болмады. Жаттығу кезінде бет қатып қалған жоқ: шеңбер қозғалды, мәтінді белгілеуге де болады.
:::

:::task bike
@ level: 2
@ title: Велосипед бос па?
=== text
Қалада жалға берілетін велосипедтердің нөмірі бар. Адам нөмірін жазып, «Тексеру» батырмасын басса, жауабы `#answer` ішінде шығады. Мекенжайы - `/api/bikes/7`, соңындағы сан өрістен алынады. Серверден `{ id, place, free }` келеді.

- жауап келгенше: «Сұрап жатырмыз…»;
- бос болса: «7-велосипед бос, Бәйтерек»;
- бос болмаса: «12-велосипедті біреу мініп кетті»;
- күй коды 404 болса: «Мұндай велосипед жоқ»;
- басқа сәтсіз код келсе де, байланыс үзіліп, `fetch` қате лақтырса да: «Сервер жауап бермей тұр».
=== start script.js
const form = document.querySelector("form");
const number = document.querySelector("#number");
const answer = document.querySelector("#answer");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Қала велосипеді</h1>
<form>
  <label>Нөмірі <input id="number" inputmode="numeric" autocomplete="off" required></label>
  <button type="submit">Тексеру</button>
</form>
<p id="answer" role="status"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 22px; }
input { width: 80px; padding: 8px; font: inherit; }
button { padding: 9px 18px; font: inherit; }
#answer { font-weight: 700; }
=== ro api.json
{
  "/api/bikes": [
    { "id": 7, "place": "Бәйтерек", "free": true },
    { "id": 12, "place": "Орталық саябақ", "free": false },
    { "id": 31, "place": "Теміржол вокзалы", "free": true }
  ]
}
=== ref script.js
const form = document.querySelector("form");
const number = document.querySelector("#number");
const answer = document.querySelector("#answer");

async function ask(id) {
  const response = await fetch(`/api/bikes/${id}`);
  if (response.status === 404) return "Мұндай велосипед жоқ";
  if (!response.ok) throw new Error(`күй коды ${response.status}`);

  const bike = await response.json();
  if (bike.free) return `${bike.id}-велосипед бос, ${bike.place}`;
  return `${bike.id}-велосипедті біреу мініп кетті`;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  answer.textContent = "Сұрап жатырмыз…";

  try {
    answer.textContent = await ask(number.value);
  } catch {
    answer.textContent = "Сервер жауап бермей тұр";
  }
});
=== tests
- Бос велосипедтің орны шығады :: for (const [id, want] of [["7", "7-велосипед бос, Бәйтерек"], ["31", "31-велосипед бос, Теміржол вокзалы"]]) { await type($("#number"), id); await submit($("form")); for (let i = 0; i < 40 && text($("#answer")) !== want; i++) await wait(25); if (sent.length) return "Форма жіберіліп кетті: preventDefault керек"; if (text($("#answer")) !== want) return `${id} сұралды, бетте «${text($("#answer"))}», «${want}» болуы керек`; } return true;
- Бос емесі де айтылады :: await type($("#number"), "12"); await submit($("form")); for (let i = 0; i < 40 && !text($("#answer")).startsWith("12"); i++) await wait(25);
  return text($("#answer")) === "12-велосипедті біреу мініп кетті"
- Жауап келгенше күту мәтіні тұрады :: server.delay(200); await type($("#number"), "7"); await submit($("form"));
  return text($("#answer")) === "Сұрап жатырмыз…"
- Жоқ нөмірге 404 мәтіні шығады :: await type($("#number"), "99"); await submit($("form")); for (let i = 0; i < 40 && text($("#answer")) !== "Мұндай велосипед жоқ"; i++) await wait(25);
  return text($("#answer")) === "Мұндай велосипед жоқ"
- Сервер құласа, адам біледі :: server.fail("GET /api/bikes/7", 503); await type($("#number"), "7"); await submit($("form")); for (let i = 0; i < 40 && text($("#answer")) !== "Сервер жауап бермей тұр"; i++) await wait(25);
  return text($("#answer")) === "Сервер жауап бермей тұр" || `Күй коды 503, ал бетте «${text($("#answer"))}»`
- Байланыс үзілсе де, адам біледі :: window.fetch = async () => { throw new window.TypeError("Failed to fetch"); }; await type($("#number"), "7"); await submit($("form")); for (let i = 0; i < 40 && text($("#answer")) !== "Сервер жауап бермей тұр"; i++) await wait(25);
  return text($("#answer")) === "Сервер жауап бермей тұр" || `fetch қате лақтырды, ал бетте «${text($("#answer"))}» тұр. Оны catch ұстауы керек`
=== hints
- Форманың тыңдаушысы `async` болсын: `async (event) => { … }`. Бірінші жолдары - `preventDefault` пен күту мәтіні.
- Тексеру реті маңызды: алдымен `response.status === 404`, сосын `!response.ok`, содан кейін ғана `response.json()`. Екіншісінде `throw` жазсаң, үзілген байланыспен бірге бір `catch` блогына түседі.
- `try` ішінде бәрі: `await fetch(…)`, екі тексеру, `await response.json()`, `bike.free` бойынша екі мәтін. `catch` ішінде «Сервер жауап бермей тұр».
=== after
404 пен 503 екеуі де сәтсіз код, бірақ адамға айтатыны бөлек. Біріншісінде нөмірді тексеру керек, екіншісінде күте тұру керек.
:::

:::task songs
@ level: 2
@ type: fix
@ title: Мәңгі жүктелетін тізім
=== text
Тойға тапсырылған әндердің беті сервер жұмыс істеп тұрғанда дұрыс. «Сервер құласын» жалаушасын қойып, «Жаңарту» батырмасын бас: «Жүктеліп жатыр…» жазуы кетпейді, батырма да өшіп қалады.

`load()` функциясын түзет:

- сервер сәтсіз жауап берсе де, байланыс үзілсе де, `#loading` жасырылады, батырма қайта басылатын болады;
- сол кезде `#problem` ішінде «Тізім жаңармады. Қайталап көр» деген мәтін шығады;
- бұрын жүктелген әндер бетте қалады;
- келесі жолы сәтті жүктелсе, `#problem` босайды.
=== start script.js
const list = document.querySelector("#songs");
const loading = document.querySelector("#loading");
const problem = document.querySelector("#problem");
const button = document.querySelector("button");
const broken = document.querySelector("#broken");

async function load() {
  loading.hidden = false;
  button.disabled = true;

  const address = broken.checked ? "/api/error" : "/api/songs";
  const response = await fetch(address);
  const songs = await response.json();

  list.replaceChildren();
  for (const song of songs) {
    const item = document.createElement("li");
    item.textContent = `${song.title}: ${song.from}`;
    list.append(item);
  }

  loading.hidden = true;
  button.disabled = false;
}

button.addEventListener("click", load);
load();
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Тойға тапсырылған әндер</h1>
<label><input type="checkbox" id="broken"> Сервер құласын</label>
<button type="button">Жаңарту</button>
<p id="loading">Жүктеліп жатыр…</p>
<p id="problem" role="alert"></p>
<ul id="songs"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 20px; }
button { margin-left: 8px; padding: 8px 16px; font: inherit; }
#problem { font-weight: 700; color: #8f1d1d; }
=== ro api.json
{
  "/api/songs": [
    { "id": 1, "title": "Тойбастар", "from": "Әлия" },
    { "id": 2, "title": "Жар-жар", "from": "Дәурен" },
    { "id": 3, "title": "Қара жорға", "from": "Тимур" }
  ]
}
=== ref script.js
const list = document.querySelector("#songs");
const loading = document.querySelector("#loading");
const problem = document.querySelector("#problem");
const button = document.querySelector("button");
const broken = document.querySelector("#broken");

async function load() {
  loading.hidden = false;
  button.disabled = true;

  try {
    const address = broken.checked ? "/api/error" : "/api/songs";
    const response = await fetch(address);
    if (!response.ok) throw new Error(`күй коды ${response.status}`);
    const songs = await response.json();

    list.replaceChildren();
    for (const song of songs) {
      const item = document.createElement("li");
      item.textContent = `${song.title}: ${song.from}`;
      list.append(item);
    }
    problem.textContent = "";
  } catch {
    problem.textContent = "Тізім жаңармады. Қайталап көр";
  } finally {
    loading.hidden = true;
    button.disabled = false;
  }
}

button.addEventListener("click", load);
load();
=== tests
- Сервер жұмыс істесе, үш ән шығады :: for (let i = 0; i < 40 && $$("#songs li").length < 3; i++) await wait(25);
  return (eq($$("#songs li").map(text), ["Тойбастар: Әлия", "Жар-жар: Дәурен", "Қара жорға: Тимур"]) && $("#loading").hidden) || `Бетте: ${$$("#songs li").map(text).join("; ") || "ән жоқ"}`
- Сервер құласа, жүктелу белгісі кетіп, батырма қосылады :: for (let i = 0; i < 40 && $("button").disabled; i++) await wait(25);
  await check($("#broken"), true); await click($("button")); for (let i = 0; i < 40 && ($("button").disabled || !$("#loading").hidden); i++) await wait(25);
  if (!$("#loading").hidden) return "Сервер 500 деп жауап берді, ал «Жүктеліп жатыр…» әлі тұр";
  return $("button").disabled === false || "Батырма әлі өшірулі, адам қайталай алмайды"
- Қате туралы хабар шығады, ескі әндер қалады :: for (let i = 0; i < 40 && $("button").disabled; i++) await wait(25);
  await check($("#broken"), true); await click($("button")); for (let i = 0; i < 40 && text($("#problem")) === ""; i++) await wait(25);
  if (text($("#problem")) !== "Тізім жаңармады. Қайталап көр") return `#problem: «${text($("#problem"))}»`;
  return $$("#songs li").length === 3 || `Бұрынғы үш ән орнында қалуы керек, бетте ${$$("#songs li").length} ән тұр`
- Байланыс үзілсе де, сол хабар шығады :: for (let i = 0; i < 40 && $("button").disabled; i++) await wait(25);
  const real = window.fetch; window.fetch = async () => { throw new window.TypeError("Failed to fetch"); }; await click($("button")); for (let i = 0; i < 40 && ($("button").disabled || text($("#problem")) === ""); i++) await wait(25); window.fetch = real;
  return (text($("#problem")) === "Тізім жаңармады. Қайталап көр" && $("#loading").hidden && !$("button").disabled) || `fetch қате лақтырды. #problem: «${text($("#problem"))}», жүктелу белгісі ${$("#loading").hidden ? "жоқ" : "әлі тұр"}`
- Сәтті жүктелген соң хабар кетеді :: for (let i = 0; i < 40 && $("button").disabled; i++) await wait(25);
  await check($("#broken"), true); await click($("button")); for (let i = 0; i < 40 && text($("#problem")) === ""; i++) await wait(25);
  await check($("#broken"), false); await click($("button")); for (let i = 0; i < 40 && ($("button").disabled || text($("#problem")) !== ""); i++) await wait(25);
  return (text($("#problem")) === "" && $$("#songs li").length === 3) || `Сервер қайта қосылды, ал #problem ішінде «${text($("#problem"))}» тұр`
=== hints
- Қатені қайтала да, консольді оқы: `songs is not iterable`. Сервер тізімнің орнына қате туралы объект жіберді, ал код оны әнге айналдырмақ болды.
- `fetch` жолынан кейін `response.ok` тексеріліп, қате лақтырылсын. Функция денесін `try` ішіне сал, хабарды `catch` жазсын.
- Соңғы екі жол (`loading.hidden = true`, `button.disabled = false`) екі жағдайда да керек, сондықтан олар `finally` ішіне көшеді.
=== after
Ескі тізім неге жоғалмады? Өйткені `list.replaceChildren()` жаңа дерек дайын болған соң ғана орындалады. Бұл жолды функцияның басына қойсаң, әр сәтсіз жаңартуда бет бос қалар еді.
:::

:::task words
@ level: 2
@ title: Көне сөздер сөздігі
=== text
Серверде тұрмыстағы көне сөздер бар. Іздеу мекенжайы - `/api/words?q=ыдыс`: сервер сөзден де, түсіндірмеден де іздеп, `[{ id, word, meaning }]` массивін қайтарады.

- форма жіберілгенде өрістегі мәтін ізделеді, әр сөз `#words` ішінде `<li>` болады: «Торсық: қымыз құятын тері ыдыс»;
- ештеңе табылмаса, `#note` ізделген мәтінді қайталап айтады: `«ұшақ» табылмады`;
- сөз табылса, `#note` бос тұрады, алдыңғы іздеудің сөздері қалмайды;
- мәтінде `&` сияқты белгі болса да, сервер оны бүтін алады;
- адам терген мәтін бетке HTML болып емес, мәтін болып шығады.
=== start script.js
const form = document.querySelector("form");
const query = document.querySelector("#query");
const note = document.querySelector("#note");
const list = document.querySelector("#words");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Көне сөздер</h1>
<form>
  <label>Не іздейсің? <input id="query" type="search" autocomplete="off" required></label>
  <button type="submit">Іздеу</button>
</form>
<p id="note" role="status"></p>
<ul id="words"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 22px; }
input { padding: 8px; font: inherit; }
button { padding: 9px 18px; font: inherit; }
li { margin-block: 6px; }
=== ro api.json
{
  "/api/words": [
    { "id": 1, "word": "Торсық", "meaning": "қымыз құятын тері ыдыс" },
    { "id": 2, "word": "Саба", "meaning": "қымыз ашытатын үлкен тері ыдыс" },
    { "id": 3, "word": "Кебеже", "meaning": "азық сақтайтын ағаш сандық" },
    { "id": 4, "word": "Текемет", "meaning": "өрнек басылған киіз төсеніш" },
    { "id": 5, "word": "Сәукеле", "meaning": "қалыңдықтың биік бас киімі" }
  ]
}
=== ref script.js
const form = document.querySelector("form");
const query = document.querySelector("#query");
const note = document.querySelector("#note");
const list = document.querySelector("#words");

async function search(text) {
  const response = await fetch(`/api/words?q=${encodeURIComponent(text)}`);
  if (!response.ok) throw new Error(`күй коды ${response.status}`);
  const words = await response.json();

  list.replaceChildren();
  for (const { word, meaning } of words) {
    const item = document.createElement("li");
    item.textContent = `${word}: ${meaning}`;
    list.append(item);
  }
  note.textContent = words.length === 0 ? `«${text}» табылмады` : "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  note.textContent = "Іздеп жатырмыз…";

  try {
    await search(query.value);
  } catch {
    note.textContent = "Сөздік ашылмады, қайталап көр";
  }
});
=== tests
- «ыдыс» іздеуіне екі сөз шығады :: await type($("#query"), "ыдыс"); await submit($("form")); for (let i = 0; i < 40 && $$("#words li").length < 2; i++) await wait(25);
  if (sent.length) return "Форма жіберіліп кетті: preventDefault керек";
  return eq($$("#words li").map(text), ["Торсық: қымыз құятын тері ыдыс", "Саба: қымыз ашытатын үлкен тері ыдыс"])
- Табылмаса, бет соны айтады :: await type($("#query"), "ұшақ"); await submit($("form")); for (let i = 0; i < 40 && text($("#note")) !== '«ұшақ» табылмады'; i++) await wait(25);
  return text($("#note")) === '«ұшақ» табылмады'
- Келесі іздеу алдыңғысын ауыстырады :: await type($("#query"), "ұшақ"); await submit($("form")); for (let i = 0; i < 40 && !/табылмады/.test(text($("#note"))); i++) await wait(25);
  await type($("#query"), "ыдыс"); await submit($("form")); for (let i = 0; i < 40 && $$("#words li").length < 2; i++) await wait(25);
  await type($("#query"), "киіз"); await submit($("form")); for (let i = 0; i < 40 && $$("#words li").length !== 1; i++) await wait(25);
  return (eq($$("#words li").map(text), ["Текемет: өрнек басылған киіз төсеніш"]) && text($("#note")) === "") || `«ұшақ», «ыдыс», «киіз» кезекпен ізделді. Бетте: ${$$("#words li").map(text).join("; ") || "сөз жоқ"}, #note: «${text($("#note"))}»`
- `&` белгісі мәтінді бөліп жібермейді :: await type($("#query"), "киіз & жүн"); await submit($("form")); await tick();
  const last = requests.at(-1); if (!last) return "Серверге сұраныс кетпеді";
  const got = new URL("http://oqu" + last.url).searchParams.get("q");
  return got === "киіз & жүн" || `«киіз & жүн» терілді, ал серверге «${got}» жетті. encodeURIComponent керек`
- Терілген HTML тегке айналмайды :: await type($("#query"), "<b>ұшақ</b>"); await submit($("form")); for (let i = 0; i < 40 && !/табылмады/.test(text($("#note"))); i++) await wait(25);
  if ($("#note").children.length > 0) return "Терілген мәтін бетте тегке айналып кетті. innerHTML емес, textContent керек";
  return text($("#note")) === '«<b>ұшақ</b>» табылмады'
=== hints
- Жолы: форма, сұраныс, тексеру, тізім. Тізімді салатын код алдыңғы сабақтардағыдай: `replaceChildren()`, сосын цикл.
- Мекенжайды үлгі литералмен құр, мәтінді `encodeURIComponent(…)` арқылы өткіз. Бос жауап - ұзындығы 0 массив, қате емес.
- Соңғы қадамы - үштік оператор: `words.length === 0` болса, `note` ішіне «табылмады» мәтіні, әйтпесе бос мәтін жазылады. Осылай хабар сөз табылғанда өзі тазарады.
=== after
Іздеу батырмасыз, әр әріптен кейін жүрсе, бір қауіп туады: баяу келген ескі жауап жаңасын басып кетуі мүмкін. Оны React бөлімінде түзеп үйренесің.
:::

:::task lockers
@ level: 3
@ title: Шкаф кімдікі?
=== text
Мектептегі шкафтардың тізімі екі жерде тұр. `/api/lockers` шкафтың нөмірі мен иесінің `studentId` мәнін береді, ал есімдер `/api/students` ішінде. Екеуін біріктіретін `load()` функциясын жаз:

- екі сұраныс қатар кетеді, бірі екіншісінің жауабын күтпейді;
- әр шкаф `#lockers` ішінде бір `<li>` болады: «1-шкаф: Дана». `studentId` мәні `null` болса, «2-шкаф: бос»;
- ондай оқушы тізімде болмаса, «3-шкаф: иесі табылмады»;
- жауап келгенше `#message` ішінде «Жүктеліп жатыр…» тұрады, сәтті біткенде ол бос қалады;
- бір сұраныс қана сәтсіз болса да, `#message` ішінде «Тізім алынбады» деп жазылады, `#lockers` бос тұрады;
- `load()` қайта шақырылса, тізім екі еселенбейді.
=== start script.js
const list = document.querySelector("#lockers");
const message = document.querySelector("#message");

async function load() {
  // екі сұраныс, бір тізім
}

document.querySelector("button").addEventListener("click", load);
load();
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Мектеп шкафтары</h1>
<button type="button">Жаңарту</button>
<p id="message" role="status"></p>
<ul id="lockers"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 22px; }
button { padding: 9px 18px; font: inherit; }
#message { min-height: 1.5em; font-weight: 700; }
#lockers { padding: 0; list-style: none; }
#lockers li { padding: 8px 10px; border-bottom: 1px solid #c9bfa8; }
=== ro api.json
{
  "/api/lockers": [
    { "id": 1, "studentId": 3 },
    { "id": 2, "studentId": null },
    { "id": 3, "studentId": 40 },
    { "id": 4, "studentId": 1 }
  ]
}
=== ref script.js
const list = document.querySelector("#lockers");
const message = document.querySelector("#message");

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return await response.json();
}

function ownerOf(locker, students) {
  if (locker.studentId === null) return "бос";
  const owner = students.find((student) => student.id === locker.studentId);
  return owner?.name ?? "иесі табылмады";
}

async function load() {
  message.textContent = "Жүктеліп жатыр…";
  list.replaceChildren();

  try {
    const [lockers, students] = await Promise.all([
      get("/api/lockers"),
      get("/api/students"),
    ]);

    list.replaceChildren();
    for (const locker of lockers) {
      const item = document.createElement("li");
      item.textContent = `${locker.id}-шкаф: ${ownerOf(locker, students)}`;
      list.append(item);
    }
    message.textContent = "";
  } catch {
    message.textContent = "Тізім алынбады";
  }
}

document.querySelector("button").addEventListener("click", load);
load();
=== tests
- Төрт шкафтың иесі дұрыс шығады :: for (let i = 0; i < 60 && $$("#lockers li").length < 4; i++) await wait(25);
  return eq($$("#lockers li").map(text), ["1-шкаф: Дана", "2-шкаф: бос", "3-шкаф: иесі табылмады", "4-шкаф: Айша"])
- Екі сұраныс қатар кетеді :: for (let i = 0; i < 60 && $$("#lockers li").length < 4; i++) await wait(25);
  server.delay(250); requests.length = 0; load(); await tick();
  const urls = requests.map((r) => r.url);
  return (urls.includes("/api/lockers") && urls.includes("/api/students")) || `load() басталғанда тек ${urls.join(", ") || "бос орын"} сұралды, екіншісі біріншінің жауабын күтіп тұр. Promise.all керек`
- Басқа дерекпен де жұмыс істейді :: for (let i = 0; i < 60 && $$("#lockers li").length < 4; i++) await wait(25);
  server.set("GET /api/lockers", { body: [{ id: 8, studentId: 2 }, { id: 9, studentId: 5 }] }); load();
  for (let i = 0; i < 60 && text($("#lockers")) !== "8-шкаф: Ерлан9-шкаф: Мадина"; i++) await wait(25);
  return eq($$("#lockers li").map(text), ["8-шкаф: Ерлан", "9-шкаф: Мадина"])
- Жүктелу мәтіні шығып, соңында кетеді :: for (let i = 0; i < 60 && $$("#lockers li").length < 4; i++) await wait(25);
  server.delay(150); load(); await tick(); if (text($("#message")) !== "Жүктеліп жатыр…") return `Күту кезінде #message: «${text($("#message"))}»`;
  for (let i = 0; i < 60 && text($("#message")) !== ""; i++) await wait(25);
  return (text($("#message")) === "" && $$("#lockers li").length === 4) || `Біткен соң #message: «${text($("#message"))}», тізімде ${$$("#lockers li").length} жол`
- Бір сұраныс құласа, соны айтады :: for (let i = 0; i < 60 && $$("#lockers li").length < 4; i++) await wait(25);
  for (const key of ["GET /api/students", "GET /api/lockers"]) { server.fail(key); load(); for (let i = 0; i < 60 && text($("#message")) !== "Тізім алынбады"; i++) await wait(25); if (text($("#message")) !== "Тізім алынбады" || $$("#lockers li").length > 0) return `${key} 500 қайтарды. #message: «${text($("#message"))}», тізімде ${$$("#lockers li").length} жол қалды`; }
  return true;
- Екі рет жүктелсе, тізім екі еселенбейді :: for (let i = 0; i < 60 && $$("#lockers li").length < 4; i++) await wait(25);
  await click($("button")); await click($("button")); await wait(300);
  return $$("#lockers li").length === 4 || `Батырма екі рет басылды, тізімде ${$$("#lockers li").length} жол тұр`
=== hints
- Екі сұранысқа бірдей код екі рет жазылмас үшін `get(url)` көмекшісін жаса: күтеді, `response.ok` тексереді, деректі қайтарады.
- `const [lockers, students] = await Promise.all([get(…), get(…)]);` деп баста. Иесін `students.find(…)` табады, ол `undefined` қайтаруы мүмкін.
- Тізімді тазалайтын `replaceChildren()` екі жерде керек: күту басталғанда және жаңа жолдарды қосар алдында. Екінші орны бірінен кейін бірі келген екі жауаптан сақтайды.
=== after
Екі тізімді `id` арқылы қосу - дерекқордың күнделікті жұмысы. SQL бөлімінде дәл осыны бір сұраумен, `JOIN` арқылы жасайсың.
:::

:::task own
@ level: 3
@ title: Өз дерегің, өз бетің
@ height: 320
=== text
Өзің білетін тақырыпқа шағын бет құр: ойындар, фильмдер, велосипед бөлшектері, туған жеріңнің көлдері. Деректі `api.json` ішінде өзің жазасың, бет оны серверден сұрайды.

- `api.json` ішінде кемінде 4 жазба болсын, әрқайсысында `title` және өзің таңдаған тағы бір қасиет бар. Мекенжайды өзгертсең, `address` мәнін де өзгерт;
- `#list` ішінде әр жазбаға бір `<li>`, онда `title` мен екінші қасиеттің мәні көрінеді;
- `load()` кезінде `#message` ішінде күту мәтіні тұрады, `#load` батырмасы басылмайды;
- тізім бос келсе, `#message` соны айтады; сұраныс сәтсіз болса, басқа мәтінмен қатені айтады. Екі жағдайда да `#list` бос, батырма қосулы;
- сәтті жүктелсе, `#message` бос қалады.

Мәтіндердің сөзін өзің таңдайсың, бірақ үшеуі үш түрлі болсын.
=== start script.js
const address = "/api/games";
const list = document.querySelector("#list");
const message = document.querySelector("#message");
const button = document.querySelector("#load");

async function load() {
  // төрт күйдің бәрі керек
}

button.addEventListener("click", load);
load();
=== start api.json
{
  "/api/games": [
    { "id": 1, "title": "Тоғызқұмалақ", "need": "тақта мен 162 құмалақ" }
  ]
}
=== start index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Ұлттық ойындар</h1>
<button type="button" id="load">Жаңарту</button>
<p id="message" role="status"></p>
<ul id="list"></ul>
=== start style.css
body { font-family: system-ui, sans-serif; }
h1 { font-size: 22px; }
button { padding: 9px 18px; font: inherit; }
#message { min-height: 1.5em; font-weight: 700; }
li { margin-block: 8px; }
=== ref script.js
const address = "/api/games";
const list = document.querySelector("#list");
const message = document.querySelector("#message");
const button = document.querySelector("#load");

async function load() {
  list.replaceChildren();
  message.textContent = "Ойындар жүктеліп жатыр…";
  button.disabled = true;

  try {
    const response = await fetch(address);
    if (!response.ok) throw new Error(`күй коды ${response.status}`);
    const games = await response.json();

    for (const game of games) {
      const item = document.createElement("li");
      item.textContent = `${game.title}: ${game.need}`;
      list.append(item);
    }
    message.textContent = games.length === 0 ? "Әзірге бірде-бір ойын қосылмаған" : "";
  } catch (error) {
    message.textContent = `Ойындар келмеді (${error.message}). «Жаңарту» батырмасын бас`;
  } finally {
    button.disabled = false;
  }
}

button.addEventListener("click", load);
load();
=== ref api.json
{
  "/api/games": [
    { "id": 1, "title": "Тоғызқұмалақ", "need": "тақта мен 162 құмалақ" },
    { "id": 2, "title": "Бес тас", "need": "алақанға сиятын бес тас" },
    { "id": 3, "title": "Асық ату", "need": "асықтар мен бір сақа" },
    { "id": 4, "title": "Арқан тарту", "need": "ұзын арқан мен екі топ" }
  ]
}
=== tests
- Серверде кемінде 4 жазба бар :: const all = await (await fetch(address)).json(); if (!Array.isArray(all)) return "address мекенжайынан массив келуі керек. api.json ішіндегі мекенжай мен address бірдей ме?";
  if (all.length < 4) return `Серверде ${all.length} жазба бар, кемінде 4 керек`; const bad = all.find((x) => !x.title || Object.keys(x).filter((k) => k !== "id" && k !== "title").length === 0);
  return !bad || `Мына жазбада title не екінші қасиет жоқ: ${JSON.stringify(bad)}`
- Әр жазба екі мәнімен бетте тұр :: const all = await (await fetch(address)).json(); for (let i = 0; i < 60 && $$("#list li").length < all.length; i++) await wait(25);
  if (all.length < 4 || $$("#list li").length !== all.length) return `Серверде ${all.length} жазба, бетте ${$$("#list li").length} жол бар. Кемінде 4 жазба болып, саны бірдей шығуы керек`;
  const bad = all.find((x, i) => { const row = text($$("#list li")[i]); return !row.includes(x.title) || !Object.keys(x).some((k) => k !== "id" && k !== "title" && row.includes(String(x[k]).trim())); });
  return !bad || `«${bad.title}» жазбасының екі мәні де бір жолда көрінуі керек`
- Күту кезінде мәтін тұрады, батырма басылмайды :: for (let i = 0; i < 60 && ($("#load").disabled || !$$("#list li").length); i++) await wait(25);
  server.delay(200); await click($("#load")); if (text($("#message")) === "") return "Жауап әлі келген жоқ, ал #message бос: адам не болып жатқанын білмейді";
  if (!$("#load").disabled) return "Күту кезінде #load батырмасы басылмауы керек";
  for (let i = 0; i < 60 && $("#load").disabled; i++) await wait(25);
  return (text($("#message")) === "" && !$("#load").disabled) || `Жүктеліп болды, ал #message ішінде «${text($("#message"))}» тұр`
- Бос тізім мен қате екі бөлек мәтінмен айтылады :: for (let i = 0; i < 60 && ($("#load").disabled || !$$("#list li").length); i++) await wait(25);
  const say = async () => { load(); await tick(); const wait1 = text($("#message")); for (let i = 0; i < 60 && ($("#load").disabled || text($("#message")) === wait1); i++) await wait(25); return [wait1, text($("#message")), $$("#list li").length, $("#load").disabled]; };
  server.set("GET " + address, { body: [] }); const empty = await say(); server.fail("GET " + address); const broken = await say();
  if (empty[1] === "" || empty[1] === empty[0]) return `Бос тізім келді, ал #message: «${empty[1]}»`; if (broken[1] === "" || broken[1] === broken[0]) return `Сервер 500 қайтарды, ал #message: «${broken[1]}»`;
  if (empty[1] === broken[1]) return `Бос тізімге де, қатеге де бір мәтін шығады: «${empty[1]}»`; if (empty[2] + broken[2] > 0) return "Дерек жоқ, ал #list ішінде ескі жолдар қалған";
  return (!empty[3] && !broken[3]) || "Сұраныс аяқталды, ал батырма әлі өшірулі"
- Сервер оңалған соң тізім қайта шығады :: const all = await (await fetch(address)).json(); server.fail("GET " + address); await load(); for (let i = 0; i < 20 && $$("#list li").length > 0; i++) await wait(25);
  server.set("GET " + address, { body: all }); await wait(100); await click($("#load")); for (let i = 0; i < 60 && ($("#load").disabled || $$("#list li").length !== all.length); i++) await wait(25);
  return (all.length >= 4 && $$("#list li").length === all.length && text($("#message")) === "") || `Тізімде ${$$("#list li").length} жол, #message: «${text($("#message"))}»`
=== hints
- Алдымен `api.json` толтыр, сосын тек дайын күйді жаз: сұраныс, `response.ok`, цикл. Тізім шыққан соң қалған үш күйді бір-бірлеп қос.
- `load()` басында: тізімді тазала, күту мәтінін жаз, батырманы өшір. Батырманы қайта қосатын орын - `finally`.
- Бос күй `catch` ішінде емес: сервер дұрыс жауап берді, тек массивтің ұзындығы 0. Оны циклден кейін `length === 0` арқылы тексер.
=== after
Осы қаңқа енді қалады: мекенжай мен бір жолдың мәтінін ауыстырсаң, кез келген тізімнің беті шығады. Күйлерді жеке-жеке көру үшін `address` мәнін `/api/empty`, `/api/error`, `/api/slow` қылып көр.
:::

:::quiz
1. Консольге жолдар қандай ретпен шығады?
```js
setTimeout(() => console.log("шәй"), 100);
setTimeout(() => console.log("нан"), 0);
console.log("дастарқан");
```
a) шәй, нан, дастарқан
b) нан, дастарқан, шәй
c) дастарқан, шәй, нан
d) дастарқан, нан, шәй !
> Алдымен ағымдағы код толық бітеді, сондықтан «дастарқан» бірінші. Сосын кезекке 0 мс таймері, одан кейін 100 мс таймері келеді. «нан» бірінші шығады деген жауап 0-ді «дәл қазір» деп түсінеді.

2. Функция `await fetch(…)` жолында жауап күтіп тұр. Осы сәтте адам басқа батырманы басты. Не болады?
a) Ештеңе: `await` бүкіл бетті тоқтатып қояды
b) Батырманың тыңдаушысы бірден орындалады !
c) Тыңдаушы сервердің жауабы келгенше күтеді
d) Күтіп тұрған сұраныс тоқтап, басынан басталады
> `await` тек өзі тұрған функцияны кідіртеді, кезек бос тұр. Бетті шынымен қатыратын нәрсе - ұзақ айналатын цикл, ол кезекті ешкімге бермейді.

3. Бетте «Қала: [object Promise]» деп тұр. `getCity()` - `async` функция. Қатенің себебі қайсы?
a) `getCity()` ішінде `return` сөзі ұмытылған
b) Сервер JSON орнына HTML беттің мәтінін жіберген
c) `getCity()` шақырылған жерде `await` қойылмаған !
d) Элемент `querySelector` арқылы табылмай қалған
> `async` функция мәнді емес, уәдені қайтарады, үлгі литерал сол уәдені мәтінге айналдырды. `return` ұмытылса, `await` қойылғанда да `undefined` шығар еді.

4. `await fetch("/api/cars/500")` шақырылды, сервер 404 деп жауап берді. Не болады?
a) `response.ok` мәні `false` болады, қате лақтырылмайды !
b) Уәде бұзылады да, бірден `catch` блогы басталады
c) `response` мәні `null` болады, код әрі қарай жүреді
d) Браузер сұранысты жауап 200 болғанша қайталай береді
> 404 - сервердің жауабы, сондықтан `fetch` оны сәтті жеткізді деп санайды. `catch` өзі іске қосылмайды: ол үшін `response.ok` тексеріп, `throw` жазасың.

5. `await fetch(…)` бітті. Неге `response.json()` алдына тағы `await` керек?
a) `json()` серверге екінші рет сұраныс жібереді
b) Деректің өзі әлі толық жетпеген болуы мүмкін !
c) `await` болмаса, JSON ішіндегі қазақ әріптері бұзылады
d) Екі `await` жұп болып жазылмаса, `SyntaxError` шығады
> Бірінші күту жауаптың басы, яғни күй коды келгенде аяқталады. `json()` денесін соңына дейін оқиды, сондықтан ол да уәде қайтарады. Жаңа сұраныс жіберілмейді.

6. Сұраныс сәтсіз аяқталса, «Жүктеліп жатыр…» жазуы беттен кетпейді. Оны жасыратын жолдың дұрыс орны қайсы?
a) `try` блогының ең соңғы жолы
b) `await fetch(…)` тұрған жолдың алды
c) `load()` функциясынан кейінгі жол
d) `try` мен `catch` артындағы `finally` блогы !
> `try` соңындағы жолға қате шыққанда кезек жетпейді, қазіргі қатенің себебі де сол. `load()` артындағы жол жауапты күтпей, бірден орындалады.

7. Бір-біріне тәуелсіз үш сұраныс 400, 900 және 600 мс алады. `Promise.all` арқылы жіберілсе, бәрі шамамен қашан дайын?
a) 900 мс-та, ең баяуы біткенде !
b) 1900 мс-та, үшеуі кезекпен біткенде
c) 400 мс-та, ең жылдамы біткенде
d) 633 мс-та, орташа уақыт өткенде
> Үшеуі бір мезгілде жолда болады, сондықтан ең баяуы ғана күтіледі. 1900 мс - үш `await` бірінен соң бірі тұрғандағы қосынды.

8. Сервер құлап тұр, ал дәріхананың беті «Бұл дәрі ешбір дәріханада жоқ» деп жазады. Бағдарламашы нені шатастырған?
a) Жүктелу күйі мен дайын күйді
b) Күй коды мен дәрінің нөмірін
c) Қате күйі мен бос күйді !
d) `GET` әдісі мен `POST` әдісін
> Бос күй - «сервер қарады, ондай дәрі таппады» деген сөз. Мұнда сервер мүлде қараған жоқ, сондықтан бет «тексере алмадық, қайталап көр» деуі керек еді.
:::
