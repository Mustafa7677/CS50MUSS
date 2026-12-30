---
stage: js
title: Модуль, класс және тұйықталу
lead: Сабақ ауыл бәйгесінен басталады: аттардың коды бөлек файлда тұр, жүрген жолын сырттан ешкім бұрмалай алмайды. Кодты файлдарға бөліп, бір үлгіден көп объект жасап, мәнді жасырып үйренесің. Соңында сол бәйгені өзің жазасың.
time: 95
goals:
- Кодты файлдарға бөліп, керегін `export` пен `import` арқылы жалғау
- Өз есебін есте ұстайтын функция жасау
- Класс жазып, одан бірнеше объект шығару
- Мәнді класс ішіне жасырып, оны геттер арқылы ғана көрсету
- `Map` пен `Set` қай жерде объект пен массивтен ыңғайлы екенін таңдау
terms:
- модуль | module | Ішіндегі аттары сыртқа көрінбейтін код файлы. Керегін ғана өзі ашып береді.
- экспорт | export | Файлдағы атты басқа файлдарға ашу.
- импорт | import | Басқа файл ашып қойған атты өз кодыңа алу.
- тұйықталу | closure | Функцияның өзі жасалған жердегі айнымалыларды есте ұстауы.
- фабрика функция | factory function | Әр шақырғанда жаңа объект не жаңа функция жасап беретін көмекші.
- дана | instance | Кластан `new` арқылы жасалған бір объект.
- жасырын өріс | private field | Аты `#` белгісінен басталатын, кластан тыс жерде көрінбейтін мән.
- геттер | getter | Қасиет сияқты жақшасыз оқылатын әдіс. Мәнді көрсетеді, бірақ өзгерттірмейді.
recap:
- Модульдегі аттар сыртқа көрінбейді. `export` қойылғанын басқа файл `import { ат } from "./file.js"` арқылы алады.
- Беттегі тегке `type="module"` керек. Модульді неше файл сұраса да, ол бір рет орындалады.
- Функция өзі жасалған жердегі айнымалыларды есте ұстайды. Фабрика әр шақырғанда жаңа айнымалы ашады, сондықтан есептер араласпайды.
- `class` - үлгі, `new` содан дана жасайды. Әдіс ішіндегі `this` - нүктенің сол жағындағы дана.
- Тыңдаушыға `hero.heal` емес, `() => hero.heal()` бер, әйтпесе `this` жоғалады.
- `#way` өрісін кластың өзі ғана көреді, ал `get way()` оны сыртқа тек оқуға шығарады.
- `Set` қайталанбайтын мәндерді сақтайды. `Map` кез келген мәнді кілт қыла алады, қосылған ретін бұзбайды.
---
## Бәйге үш файлда {#modules}

Ауыл тойында бәйге басталғалы тұр. «Старт» батырмасын бірнеше рет бас: жеңімпаз әр жолы басқа.

:::live race
@ height: 370
@ note: `names` массивіне төртінші атты қос. Сосын `horse.js` ішіндегі `stride` мәнін 1 қыл: аттар неге баяулап қалды?
=== script.js
import { makeHorse } from "./horse.js";
import { draw, onStart, say, wait } from "./track.js";

const names = ["Күрең", "Ақжал", "Торы"];

async function race() {
  const horses = names.map((name) => makeHorse(name));
  let winner = "";

  while (!winner) {
    for (const horse of horses) {
      const way = horse.gallop();
      draw(horse.name, way);
      if (way === 100 && !winner) {
        winner = horse.name;
      }
    }
    await wait(40);
  }
  say(`Мәреге бірінші жеткен: ${winner}`);
}

for (const name of names) draw(name, 0);
onStart(race);
=== horse.js
// Ең ұзын секіріс, жолдың пайызымен
const stride = 4;

export function makeHorse(name) {
  let way = 0;

  return {
    name,
    gallop() {
      way = Math.min(way + Math.random() * stride, 100);
      return way;
    },
  };
}
=== track.js
// Дайын файл: жолды салады, атты жылжытады, батырманы тыңдайды
const track = document.querySelector("#track");
const button = document.querySelector("button");
const result = document.querySelector("#result");
const colors = ["#7a2e1f", "#a8792b", "#33422b", "#3f5876", "#6b4a63"];
const runners = {};

function addLane(name) {
  const lane = document.createElement("p");
  const horse = document.createElement("span");
  lane.className = "lane";
  horse.className = "horse";
  horse.style.background = colors[Object.keys(runners).length % colors.length];
  lane.append(horse, name);
  track.append(lane);
  runners[name] = horse;
}

export function draw(name, way) {
  if (!runners[name]) addLane(name);
  runners[name].style.left = `${way}%`;
  runners[name].classList.toggle("up", Math.floor(way / 3) % 2 === 1);
}

export function say(text) {
  result.textContent = text;
}

export function onStart(race) {
  button.addEventListener("click", async () => {
    button.disabled = true;
    await race();
    button.disabled = false;
  });
}

export function wait(ms) {
  return new Promise((done) => setTimeout(done, ms));
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="script.js"></script>
<h1>Ауыл бәйгесі</h1>
<div id="track"></div>
<button type="button">Старт</button>
<p id="result" role="status"></p>
=== style.css
body { font-family: system-ui, sans-serif; background: #f7f0df; color: #2b2320; }
h1 { margin: 0 0 4px; font-size: 22px; }
.lane {
  margin: 0;
  padding: 6px 78px 0 0;
  border-bottom: 2px dashed #b79f6d;
  background: repeating-linear-gradient(#2b2320 0 6px, #fffdf8 6px 12px) right / 8px 100% no-repeat;
  font-size: 14px;
}
.horse {
  display: block;
  position: relative;
  width: 78px;
  height: 48px;
  mask: url("horse.svg") center / contain no-repeat;
}
button {
  margin-top: 12px;
  padding: 12px 28px;
  border: 0;
  border-radius: 10px;
  background: #7a2e1f;
  color: #fff;
  font: inherit;
  font-weight: 700;
}
button:disabled { background: #6d6259; }
@media (prefers-reduced-motion: no-preference) {
  .horse { transition: left 0.1s linear, translate 0.1s; }
  .horse.up { translate: 0 -5px; }
}
=== horse.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 74">
  <path d="M22 34C30 25 48 29 64 27 76 25 84 15 91 8L94 2 98 9C105 14 111 20 115 26
    115 31 109 32 104 29L95 25C92 34 90 41 81 45 66 49 50 47 38 46 26 47 17 42 22 34Z"/>
  <path d="M80 41 97 48 111 57M74 44 88 58 99 67M34 42 19 52 7 62M42 45 32 59 18 69
    M23 35C15 28 11 32 5 28M61 26 65 13 78 21" fill="none" stroke="#000" stroke-width="5.5"
    stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="68" cy="5" r="4.5"/>
</svg>
:::

Беттің коды үш файлға бөлінген. `horse.js` бір аттың қалай шабатынын біледі, бетке тимейді. `track.js` керісінше: атты бетте жылжытады, батырманы тыңдайды, бәйгенің ережесін білмейді. `script.js` екеуін қосып, бәйгені өткізеді. Аттың шабысы ұнамаса, қай файлды ашатының бірден белгілі.

Мұндай файлды **модуль** (module) дейді. Оның ішіндегі аттар сыртқа көрінбейді. Керегін `export` сөзімен ашасың, бұл - **экспорт** (export). Басқа файл сол атты сұрап алады, бұл - **импорт** (import):

```js
import { makeHorse } from "./horse.js";
```

- Фигуралы жақшадағы ат экспортталған атпен әріптеп бірдей.
- `./` белгісі «осы бумада» дегенді білдіреді, файлдың кеңейтімі де жазылады.
- Бетте `<script type="module" src="script.js">` тұр. `defer` керек емес: модуль HTML оқылып болғанша өзі күтеді.

`stride` экспортталмаған. Сондықтан `script.js` оны өзгерту түгілі, оқи да алмайды: `stride is not defined` деген қате шығады.

### Модуль табылмаса {#path}

Жалғау бір белгіден үзіледі. Мұнда жолдың басындағы `./` ұмытылған.

:::live path
@ error: expected
@ note: Жолды `"./time.js"` қылып түзет. Сосын `time.js` ішіндегі `export` сөзін өшір: хабар енді неге шағымданады?
=== script.js
import { toMinutes } from "time.js";

console.log(toMinutes(1.5));
=== time.js
export const toMinutes = (hours) => hours * 60;
:::

Браузер алдымен барлық модульді тауып, бір-біріне жалғап алады, код содан кейін ғана басталады. Сондықтан мұндай қатеде бірде-бір жол орындалмайды.

| Хабар | Не жетіспейді |
|---|---|
| `Cannot use import statement outside a module` | тегте `type="module"` жоқ |
| `Failed to resolve module specifier "time.js"` | жолдың басында `./` жоқ |
| `… does not provide an export named 'toMinutes'` | сол файлда `export` жоқ не аты басқаша жазылған |

:::predict once
@ q: `cart.js` файлын екі модуль сұрап тұр. Консольге не шығады?
=== script.js
import { cart } from "./cart.js";
import { addBread } from "./shop.js";

console.log("Дүкен ашылды");
addBread();
console.log(cart.length);
=== shop.js
import { cart } from "./cart.js";

export function addBread() {
  cart.push("нан");
}
=== cart.js
console.log("Себет дайын");
export const cart = [];
=== options
* Дүкен ашылды\nСебет дайын\n1
* Себет дайын\nСебет дайын\nДүкен ашылды\n0
*! Себет дайын\nДүкен ашылды\n1
* Себет дайын\nДүкен ашылды\n0
=== why
Импортталған модульдер бұрын орындалады, сондықтан «Себет дайын» бірінші шықты. Модульді неше файл сұраса да, ол бір рет орындалады. Демек екі файл да бір `cart` массивін көріп тұр, салынған нан екеуіне де көрінеді.
:::

:::do
1. Бәйгенің алты файлын бір бумаға сақтап, `index.html` файлын екі рет бас. Тақырып пен батырма шығады, ал аттар жоқ. `F12` консолінде `CORS` деген сөзі бар қызыл жазу тұр: файлдан тура ашылған бетке браузер модульді жүктемейді.
2. VS Code ішінде Extensions бөлімінен Live Server кеңейтімін орнат. Ол компьютеріңде шағын сервер ашады.
3. Төменгі оң жақ бұрыштағы Go Live батырмасын бас. Бет `http://127.0.0.1:5500` мекенжайында ашылып, бәйге жүреді.
:::

## Функцияның жады {#closure}

Кешке мал қораға кіріп жатыр. Қой мен ешкіні бөлек санау керек, ал санау ережесі бір.

:::live flock
@ note: `let count = 0;` жолын `function makeCounter()` жолының үстіне көшір. Ешкі неге 4 болып кетті?
=== script.js
function makeCounter() {
  let count = 0;

  return () => {
    count++;
    return count;
  };
}

const sheep = makeCounter();
const goats = makeCounter();

sheep();
sheep();
console.log("Қой:", sheep());
console.log("Ешкі:", goats());
:::

`makeCounter()` шақырылғанда `count` жасалады, сосын функция басқа функцияны қайтарып, бітеді. Біткен функцияның айнымалылары әдетте жоғалады. Мұнда олай болмады: қайтарылған функция `count` айнымалысын қолданады, сондықтан JavaScript оны сақтап тұр.

Функция өзі жасалған жердегі айнымалыларды осылай есте ұстайды. Мұны **тұйықталу** (closure) дейді. Екінші `makeCounter()` жаңа `count` жасады, сол себепті қойдың есебі ешкіге араласпайды.

Бұл айнымалыға сырттан жол жоқ: `sheep.count` деп оқысаң, `undefined` шығады. Бәйгедегі `way` де дәл осылай қорғалған, оны тек `gallop()` өсіре алады.

`makeCounter` пен `makeHorse` сияқты, әр шақырғанда жаңа функция не жаңа объект жасап беретін көмекшіні **фабрика функция** (factory function) дейді.

:::predict twins
@ q: `b` - `a` функциясының екінші аты, ал `c` бөлек жасалды. Консольге не шығады?
=== script.js
function makeCounter(count) {
  return () => {
    count++;
    return count;
  };
}

const a = makeCounter(10);
const b = a;
const c = makeCounter(10);

a();
b();
console.log(a(), c());
=== options
* 11 11
* 12 11
*! 13 11
* 13 14
=== why
`b = a` жаңа функция жасамайды, екеуі бір есепті өсіреді: 11, 12, 13. `makeCounter(10)` екінші рет шақырылғанда ғана жаңа `count` ашылды, сондықтан `c` өз есебін 11-ден бастады. Параметр де - функцияның айнымалысы, ол да есте қалады.
:::

Фабрикаға баптауды да беруге болады. Экран өлшемін бүкіл әлем дүйммен, америкалықтар марафонды мильмен айтады. Екеуін де бір фабрика аударып береді:

:::live units
@ note: Фут үшін `feet` функциясын қос: 1 фут - 30,48 см. Бойы 7 фут баскетболшы неше сантиметр?
=== script.js
const makeConverter = (rate, unit) => (value) => `${Math.round(value * rate)} ${unit}`;

const inches = makeConverter(2.54, "см");
const miles = makeConverter(1.609, "км");

console.log("Теледидар:", inches(55));
console.log("Телефон:", inches(6.1));
console.log("Марафон:", miles(26.2));
:::

Қатар тұрған екі `=>` «функция қайтаратын функция» деп оқылады. `rate` пен `unit` бірінші шақыруда беріліп, есте қалды, ал `value` әр жолы жаңа келеді.

Тұйықталуды сен бұрыннан қолданып жүрсің. «Гол!» батырмасы бір минуттан кейін басылса да, [тыңдаушы](week-25.html) сырттағы `goals` айнымалысын ұмытпайтын: ол да өзі жасалған жерді есте ұстайды.

:::warn
Фабриканы әр басқан сайын қайта шақыру. `const next = makeCounter();` жолы тыңдаушының ішінде тұрса, әр басуда жаңа `count` нөлден басталып, бетте үнемі 1 тұрады. Фабриканы тыңдаушының сыртында бір рет шақыр, ішінде `next()` ғана қалсын.
:::

## Класс: бір үлгіден екі кейіпкер {#class}

Ертегі ойынындағы кейіпкерлердің аты, күші, жаны бөлек, ал соғысу ережесі ортақ. Мұндай жағдайға тілде арнайы жазу бар.

:::live duel
@ note: Класқа `heal()` әдісін қос, ол `this.health` мәнін 10-ға өсірсін. Сосын соңғы жолдың алдында дәуді емде: оның жаны неше болып қалды?
=== script.js
class Hero {
  constructor(name, power) {
    this.name = name;
    this.power = power;
    this.health = 100;
  }

  hit(other) {
    other.health -= this.power;
    console.log(`${this.name} соқты. ${other.name}: ${other.health}`);
  }
}

const tostik = new Hero("Ер Төстік", 35);
const giant = new Hero("Дәу", 20);

tostik.hit(giant);
giant.hit(tostik);
tostik.hit(giant);
:::

**Класс** (class) - объектінің үлгісі. CSS класымен аты ғана бірдей. `new Hero("Ер Төстік", 35)` жаңа объект ашып, `constructor` функциясын шақырады, ондағы `this` - сол жаңа объект. Дайын болған объектіні кластың **данасы** (instance) дейді. Екі дананың `health` мәні бөлек, `hit` әдісі ортақ.

Әдіс ішіндегі `this` - [бұрынғыдай](week-23.html#methods), нүктенің сол жағындағы объект. `giant.hit(tostik)` шақыруында `this` - дәу, `other` - Ер Төстік.

`new` сөзі саған таныс. `new FormData(form)` не `new Error("…")` деп жазғанда дайын кластың данасын жасағансың. Кластың аты бас әріптен басталатыны да содан белгілі.

:::warn
Әдісті жақшасыз беріп жіберу. `button.addEventListener("click", giant.heal)` деген жолда тыңдаушыға функцияның өзі ғана кетеді, нүктенің сол жағындағы `giant` қалып қояды. Басқан сәтте `this` - батырма, оның `health` мәні жоқ. Әдісті өз функцияңның ішінде шақыр: `() => giant.heal()`.
:::

## Торыны алдап жеткізуге бола ма? {#private}

Кәдімгі қасиетті кез келген жол өзгерте алады: `giant.health = 1000` деп жазсаң, дәу жеңілмейді. Бәйгеде олай болмауы керек.

:::live cheat
@ error: expected
@ note: Соңғы жолдағы `tory.way` орнына `tory.#way` деп жазып көр. Енді бірінші жол да шықпай қалды, неге?
=== script.js
import { Horse } from "./horse.js";

const tory = new Horse("Торы");
tory.gallop();
tory.gallop();
console.log(`${tory.name}: ${tory.way}%`);

tory.way = 100; // мәреге алдап жеткізбек
=== horse.js
export class Horse {
  #way = 0;

  constructor(name) {
    this.name = name;
  }

  gallop() {
    this.#way += 3;
  }

  get way() {
    return this.#way;
  }
}
:::

`#way` - **жасырын өріс** (private field). Ол кластың басында жазылады, аты `#` белгісінен басталады. Оны кластың өз әдістері ғана көреді. Сыртта `tory.#way` деп жазудың өзі - синтаксис қатесі, сондықтан код мүлде басталмайды.

`get way()` - **геттер** (getter). Әдіс сияқты жазылады, қасиет сияқты жақшасыз оқылады. Мәнді жазатын жұбы жоқ, сол себепті `tory.way = 100` қате береді. Қарапайым скриптте бұл жол үнсіз еленбей қалар еді, модуль қатаңырақ.

Жасырудың тағы бір пайдасы бар. Сырттағы код `way` пайызын ғана біледі. Ертең класс ішінде пайыз емес, метр сақтасаң да, геттер дұрыс пайыз қайтарып тұрса, басқа файлдарға тимейсің.

Фабрика да, класс та мәнді жасыра алады. Бір ғана функция керек болса, фабрика қысқа. Әдістері көп, данасы көп нәрсеге класс ыңғайлы.

## Мәре: Map пен Set {#mapset}

Мәредегі датчик алдымен 7-нөмірді, сосын 3-ті, соңында 12-ні көрді. Уақыттарын объектіге жазайық.

:::predict order
@ q: Объектінің кілттері қандай ретпен шығады?
=== script.js
const times = {};
times[7] = "1:42";
times[3] = "1:45";
times[12] = "1:51";

console.log(Object.keys(times));
=== options
* [7, 3, 12]
* ["7", "3", "12"]
* ["12", "3", "7"]
*! ["3", "7", "12"]
=== why
Кілт бүтін сан болса, объект оларды өсу ретімен береді, оның үстіне бәрін мәтінге айналдырады. Мәтін кілттер ғана қосылған ретімен қалады. Кім бірінші келгені жоғалып кетті.
:::

Келу ретін сақтау үшін `Map` керек. Датчиктің тағы екі қылығы бар: бір атты екі рет көруі мүмкін, тіркелмеген атты да жазып алады.

:::live finish
@ note: Датчик тізімінің соңына `[3, "1:55"]` қос: 3-нөмірдің уақыты өзгерді ме? Сосын екі `continue` жолын кезек-кезек өшіріп көр.
=== script.js
const riders = new Set([3, 7, 12]); // тіркелген нөмірлер
const finish = new Map(); // нөмірі мен уақыты

const sensor = [[7, "1:42"], [3, "1:45"], [7, "1:46"], [9, "1:47"], [12, "1:51"]];

for (const [number, time] of sensor) {
  if (!riders.has(number)) continue; // тіркелмеген ат
  if (finish.has(number)) continue; // датчик екінші рет көрді
  finish.set(number, time);
}

console.log(`Мәреге жеткені: ${finish.size}`);
for (const [number, time] of finish) {
  console.log(`№${number}: ${time}`);
}
:::

`Map` кілт пен мәннің жұптарын сақтайды. Кілт мәтінге айналмайды: сан сан күйінде қалады, тіпті объект не беттің элементі де кілт бола алады. Жұптар қосылған ретімен шығады.

| Код | Не істейді |
|---|---|
| `finish.set(7, "1:42")` | жұп қосады, кілт бар болса, мәнін ауыстырады |
| `finish.get(7)` | мәнін береді, кілт жоқ болса, `undefined` |
| `finish.has(7)` | кілт бар ма, соны айтады |
| `finish.delete(7)` | жұпты өшіреді |
| `finish.size` | неше жұп барын көрсетеді, жақшасыз |

`Set` - қайталанбайтын мәндердің жиыны, оған мән `add` арқылы қосылады, `has`, `delete`, `size` бірдей. Бір мәнді он рет қоссаң да, біреуі қалады. Сондықтан `[...new Set(names)]` тізімнен қайталанған аттарды бірден алып тастайды.

Массивтегі `includes` та «бар ма?» деген сұраққа жауап береді, бірақ тізімді басынан қарап шығады. `has` ұзын тізімде де бірден табады.

| Саған керегі | Құрал |
|---|---|
| реті бар тізім: сұрыптау, `map`, `filter` | массив |
| алдын ала белгілі қасиеттер: `name`, `price` | объект |
| код жүріп тұрғанда қосылып, өшіп тұратын жұптар | `Map` |
| «бұл бұрын болды ма?» деген сұрақ | `Set` |

:::note
JSON `Map` пен `Set` дегенді білмейді: `JSON.stringify(finish)` үндемей `{}` береді. Сақтар алдында массивке жай: `JSON.stringify([...finish])`. Оқығанда қайта жина: `new Map(JSON.parse(text))`.
:::

:::deep екі жиынды салыстыру
Екі үйірмеге де кім барады? 2024 жылдан бері барлық негізгі браузерде жиындарды салыстыратын дайын әдістер бар:

```js
const chess = new Set(["Айша", "Тимур", "Дана"]);
const robots = new Set(["Тимур", "Дана", "Санжар"]);

console.log([...chess.intersection(robots)]); // ["Тимур", "Дана"]
console.log([...chess.difference(robots)]); // ["Айша"]
console.log(chess.union(robots).size); // 4
```

`intersection` екеуінде де барын, `difference` тек біріншісінде барын, `union` бәрін қайталамай береді. Үшеуі де жаңа жиын қайтарады.
:::

:::task zone
@ level: 1
@ title: Матч бізде сағат нешеде?
=== text
Кестеде әр матчтың уақыты өз қаласының сағатымен жазылған. Оны біздің уақытқа айналдыратын `localHour` функциясы дайын, бірақ `time.js` ішінде жабық тұр.

1. `time.js` ішінде функцияны экспортта.
2. `script.js` ішінде оны импортта. Көшіріп жазба, функция бір жерде ғана тұрсын.

Консольге мынау шығуы керек:

```text
Сеул: 15:00
Дубай: 21:00
Ыстамбұл: 23:00
```
=== start script.js
import { matches } from "./matches.js";

for (const { city, hour } of matches) {
  console.log(`${city}: ${localHour(city, hour)}:00`);
}
=== start time.js
const home = 5; // Қазақстан UTC+5 уақытымен жүреді
const zones = { Сеул: 9, Дубай: 4, Ыстамбұл: 3 };

function localHour(city, hour) {
  return (hour - zones[city] + home + 24) % 24;
}
=== ro matches.js
// Дайын файл: матчтың қаласы мен сол қаланың уақыты
export const matches = [
  { city: "Сеул", hour: 19 },
  { city: "Дубай", hour: 20 },
  { city: "Ыстамбұл", hour: 21 },
];
=== ref script.js
import { matches } from "./matches.js";
import { localHour } from "./time.js";

for (const { city, hour } of matches) {
  console.log(`${city}: ${localHour(city, hour)}:00`);
}
=== ref time.js
const home = 5; // Қазақстан UTC+5 уақытымен жүреді
const zones = { Сеул: 9, Дубай: 4, Ыстамбұл: 3 };

export function localHour(city, hour) {
  return (hour - zones[city] + home + 24) % 24;
}
=== tests
- Консольде үш матчтың біздегі уақыты тұр :: eq(logs, ["Сеул: 15:00", "Дубай: 21:00", "Ыстамбұл: 23:00"]) || (logs.length ? `Консольде: ${logs.join(" / ")}` : "Консольге ештеңе шықпады. Қызыл жазу болса, алдымен соны оқы")
- `script.js` файлында `time.js` импортталған :: /\bimport\b[^;]*?["']\.\/time\.js["']/.test(src("script.js")) || "script.js ішінде ./time.js файлынан алатын import жолы жоқ"
- Функция бір ғана файлда жазылған :: !/function\s+localHour|localHour\s*=/.test(src("script.js")) || "localHour функциясы script.js ішіне көшіріліп қалған. Оны time.js ішінен ал"
=== hints
- Екі файлға бір-бір өзгеріс керек: біреуі атты ашады, екіншісі сол атты алады.
- `matches` қалай жеткенін қара. `matches.js` ішінде оның алдында қандай сөз тұр, `script.js` оны қай жолмен алып тұр?
- `time.js` ішінде `export function localHour(city, hour) {`, ал `script.js` басында `import { localHour } from "./time.js";`.
=== after
`home` пен `zones` экспортталған жоқ, `script.js` олардың барын білмейді. Жаңа қала қосылса, тек `time.js` өзгереді.
:::

:::task queue
@ level: 1
@ title: Кезек нөмірі
=== text
Қызмет көрсету орталығында екі кезек бар: құжатқа «А», төлемге «Б». Автомат батырма басылған сайын келесі нөмірді береді.

`makeQueue(letter)` фабрикасын жаз. Ол функция қайтарады. Сол функция әр шақырғанда келесі нөмірді мәтін қылып береді: `"А-1"`, сосын `"А-2"`, сосын `"А-3"`. Әр кезектің есебі бөлек жүреді.

Дайын болғанда соңғы жол `А-1 А-2 Б-1 А-3` шығарады.
=== start script.js
function makeQueue(letter) {
  // осы жерге жаз
}

const docs = makeQueue("А");
const payments = makeQueue("Б");

console.log(docs(), docs(), payments(), docs());
=== ref script.js
function makeQueue(letter) {
  let number = 0;

  return () => {
    number++;
    return `${letter}-${number}`;
  };
}

const docs = makeQueue("А");
const payments = makeQueue("Б");

console.log(docs(), docs(), payments(), docs());
=== tests
- `makeQueue` функция қайтарады, оның бірінші нөмірі - 1 :: { const next = makeQueue("В"); if (typeof next !== "function") return `makeQueue функция қайтаруы керек, қазір қайтарғаны: ${next}`; const r = next(); if (r === undefined) return "Қайтарылған функция нөмірді бермейді. Оны консольге шығарма, return арқылы қайтар"; return r === "В-1" || `Бірінші шақыруда «${r}» шықты, «В-1» болуы керек`; }
- Әр шақырғанда нөмір бірге өседі :: { const next = makeQueue("Г"); if (typeof next !== "function") return "makeQueue әзірге функция қайтармайды"; const r = [next(), next(), next(), next()].join(" "); return r === "Г-1 Г-2 Г-3 Г-4" || `Төрт шақыру «${r}» берді, «Г-1 Г-2 Г-3 Г-4» болуы керек`; }
- Екі кезектің есебі араласпайды :: { const x = makeQueue("Д"); const y = makeQueue("Е"); if (typeof x !== "function") return "makeQueue әзірге функция қайтармайды"; x(); x(); const r = `${y()} ${x()}`; return r === "Е-1 Д-3" || `Д кезегінен екі нөмір берілді. Сосын Е мен Д кезектері «${r}» берді, «Е-1 Д-3» болуы керек`; }
- Консольде `А-1 А-2 Б-1 А-3` тұр :: out.includes("А-1 А-2 Б-1 А-3") || `Консольде: ${out.trim() || "ештеңе жоқ"}`
=== hints
- Қой мен ешкі санаған мысалды еске түсір: фабрика ішінде айнымалы, содан кейін функция қайтарылады.
- Айнымалы қайтарылатын функцияның ішінде емес, `makeQueue` ішінде жасалады. Әйтпесе әр шақыруда нөлден басталады.
- Қайтарылатын функция: `return () => { number++; return ...; };`. Екінші `return` әріп пен санды сызықшамен қосады.
=== after
`letter` параметрін де ешкім көшіріп сақтаған жоқ, тұйықталу оны `number` айнымалысымен бірге ұстап тұр.
:::

:::task radio
@ level: 2
@ type: fix
@ title: Радио үнсіз қалды
@ height: 240
=== text
Дәурен мектеп радиосының кодын үш файлға бөліп еді, бағдарлама тізімі беттен жоғалып кетті. Үш қате бар, олар бірінен кейін бірі шығады: біреуін түзетсең, консольде келесісі туралы хабар тұрады.

Қателерді түзет, сонда бетте мынау болады:

- 08:30 Таңғы жаңалық
- 10:25 Оқушылар сұрайды
- 13:00 Күй күмбірі

Файлдарды қайта біріктірме, әрқайсысының ісі дұрыс бөлінген.
=== start script.js
import { shows } from "shows.js";
import { clock } from "./clock.js";

const list = document.querySelector("#shows");

for (const show of shows) {
  const item = document.createElement("li");
  item.textContent = `${clock(show.start)} ${show.title}`;
  list.append(item);
}
=== start shows.js
// Басталу уақыты түн ортасынан бергі минутпен жазылған
export const shows = [
  { title: "Таңғы жаңалық", start: 510 },
  { title: "Оқушылар сұрайды", start: 625 },
  { title: "Күй күмбірі", start: 780 },
];
=== start clock.js
function two(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

function clock(minutes) {
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}
=== start index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Мектеп радиосы</h1>
<ul id="shows"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
#shows { padding: 0; list-style: none; }
#shows li {
  margin-top: 6px;
  padding: 10px 14px;
  border-left: 5px solid #7c1d2e;
  background: #f6eedf;
  color: #2b2320;
}
=== ref script.js
import { shows } from "./shows.js";
import { clock } from "./clock.js";

const list = document.querySelector("#shows");

for (const show of shows) {
  const item = document.createElement("li");
  item.textContent = `${clock(show.start)} ${show.title}`;
  list.append(item);
}
=== ref clock.js
function two(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

export function clock(minutes) {
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}
=== ref index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="script.js"></script>
<h1>Мектеп радиосы</h1>
<ul id="shows"></ul>
=== tests
- Бет `script.js` файлын модуль қылып ашады :: $('script[src$="script.js"]')?.type === "module" || "index.html ішіндегі <script> тегіне type=\"module\" керек, онсыз import жұмыс істемейді"
- Тізімде үш бағдарлама бар :: $$("#shows li").length === 3 || `Тізімде ${$$("#shows li").length} жол тұр, 3 болуы керек. Консольдегі соңғы хабарды оқы: қай файлдың аты аталған?`
- Уақыты мен атауы дұрыс :: { const r = $$("#shows li").map(text); return eq(r, ["08:30 Таңғы жаңалық", "10:25 Оқушылар сұрайды", "13:00 Күй күмбірі"]) || `Тізімде: ${r.join("; ") || "ештеңе жоқ"}`; }
- Код әлі де үш файлда :: ["shows", "clock"].every((f) => RegExp(`import[^;]*["']\\./${f}\\.js["']`).test(src("script.js"))) || "script.js ішінде ./shows.js пен ./clock.js файлдарын импорттайтын екі жол қалсын"
=== hints
- Консольдегі хабарды оқы. Біріншісі `import` сөзі модульден тыс тұрғанын айтады: оны қай файлдағы қай тег шешеді?
- Екінші хабар `shows.js` жолына, үшіншісі `clock` атына қатысты. Жоғарыдағы үш жолдық кестемен салыстыр.
- Үш өзгеріс: `<script type="module" src="script.js"></script>`, `from "./shows.js"`, `export function clock(minutes)`.
=== after
Үш қатенің үшеуі де код басталмай тұрып шықты, сондықтан бетте бағдарламаның жартысы да көрінбеді. `two` экспортталмаған күйінде қалды: ол `clock.js` ішіндегі көмекші ғана.
:::

:::task card
@ level: 2
@ title: Автобус картасы
=== text
Автобус картасының `BusCard` класын жаз.

| Код | Не болады |
|---|---|
| `new BusCard(500)` | картада 500 теңге бар, сан берілмесе, 0 |
| `card.topUp(300)` | картаға 300 теңге қосылады |
| `card.pay(90)` | ақша жетсе, алынып, `true` қайтады. Жетпесе, картадағы ақша өзгермей, `false` қайтады |
| `card.balance` | картада қанша ақша барын көрсетеді |

Ақшаны `topUp` пен `pay` ғана өзгерте алсын. Сырттан `card.balance = 1000000` деп жазғаннан ештеңе шықпайды, ақша басқа ашық қасиетте де тұрмайды.
=== start script.js
class BusCard {
  constructor(money) {
    this.balance = money;
  }
}

const card = new BusCard(200);
console.log(card.balance);
=== ref script.js
class BusCard {
  #money;

  constructor(money = 0) {
    this.#money = money;
  }

  topUp(sum) {
    this.#money += sum;
  }

  pay(price) {
    if (price > this.#money) return false;
    this.#money -= price;
    return true;
  }

  get balance() {
    return this.#money;
  }
}

const card = new BusCard(200);
console.log(card.pay(90), card.pay(90), card.pay(90));
console.log(card.balance);
=== tests
- Карта берілген сомамен ашылады, сан берілмесе, 0 болады :: { const a = new BusCard(500).balance, b = new BusCard().balance; return (a === 500 && b === 0) || `new BusCard(500) картасында ${a}, new BusCard() картасында ${b} тұр. 500 және 0 болуы керек`; }
- `topUp` ақша қосады :: { const c = new BusCard(200); if (!c.topUp) return "topUp әдісі әлі жоқ"; c.topUp(300); c.topUp(50); return c.balance === 550 || `200 теңгелік картаға 300 және 50 қосылды, balance мәні ${c.balance}, 550 болуы керек`; }
- `pay` ақшаны алып, `true` қайтарады :: { const c = new BusCard(500); if (!c.pay) return "pay әдісі әлі жоқ"; const r = c.pay(90); return (r === true && c.balance === 410) || `500 теңгеден 90 төленді: pay ${r} қайтарды, balance ${c.balance}. true және 410 болуы керек`; }
- Дәл жететін ақша да өтеді :: { const c = new BusCard(90); if (!c.pay) return "pay әдісі әлі жоқ"; const r = c.pay(90); return (r === true && c.balance === 0) || `90 теңгелік картадан 90 төленді: pay ${r} қайтарды, balance ${c.balance}. true және 0 болуы керек`; }
- Ақша жетпесе, `false` қайтады, карта өзгермейді :: { const c = new BusCard(60); if (!c.pay) return "pay әдісі әлі жоқ"; const r = c.pay(90); return (r === false && c.balance === 60) || `60 теңгелік картадан 90 төлемек болды: pay ${r} қайтарды, balance ${c.balance}. false және 60 болуы керек`; }
- Сырттан меншіктеу ақша қоспайды :: { const c = new BusCard(500); try { c.balance = 1000000; } catch { /* қате шықса да дұрыс */ } return (c.balance === 500 && c.pay(600) === false) || `card.balance = 1000000 деген жолдан кейін balance ${c.balance} болды, 500 қалуы керек`; }
- Ақша ашық қасиетте тұрған жоқ :: { const c = new BusCard(437), k = Object.keys(c).find((x) => c[x] === 437); return !k || `Ақша card.${k} қасиетінде ашық тұр, оны кез келген код өзгерте алады. Аты # белгісінен басталатын жасырын өріске көшір`; }
- Екі картаның ақшасы бөлек :: { const a = new BusCard(100); const b = new BusCard(300); if (!a.topUp || !a.pay) return "topUp пен pay әдістері екеуі де керек"; a.topUp(50); b.pay(200); return (a.balance === 150 && b.balance === 100) || `Бірінші картада ${a.balance}, екіншісінде ${b.balance} қалды. 150 және 100 болуы керек`; }
=== hints
- Бәйгедегі `Horse` класына ұқсайды: мән жасырын өрісте, оны әдістер өзгертеді, геттер көрсетеді.
- Кластың басында `#money;` деп жарияла, `constructor` ішінде мәнін бер. `this.balance = …` жолы енді керек емес, оның орнына `get balance()` болады.
- `pay` ерте қайтарудан басталады: `if (price > this.#money) return false;`. Содан кейін ақшаны азайтып, `true` қайтар.
=== after
Ереже бір жерде тұр. Карта он беттен шақырылса да, оның ақшасы нөлден төмен түспейді: басқа жол жоқ.
:::

:::task gate
@ level: 2
@ title: Бір билетпен екі адам
=== text
Концертке Мадина билет алып, скриншотын досына жіберді. Есікке бір кодпен екі адам келді. Әр код бір рет қана өтуі керек.

`makeGate(sold)` функциясын жаз. `sold` - сатылған кодтардың массиві. Ол бақылаушыға арналған функция қайтарады, сол функция код алып, үш жауаптың бірін береді:

| Код | Жауап |
|---|---|
| сатылмаған | `"билет жоқ"` |
| сатылған, бірінші рет келді | `"өтті"` |
| сатылған, бірақ бұрын өтіп кеткен | `"қолданылған"` |

- Ертеңгі концертке `makeGate` қайта шақырылады, оның есебі басынан басталады.
- `sold` массиві өзгермейді: кассада ол әлі керек.
- Кім өткенін `Set` жиынында ұста.
=== start script.js
function makeGate(sold) {
  // осы жерге жаз
}

const scan = makeGate(["4017", "4018", "4025"]);

console.log(scan("4017"));
console.log(scan("4017"));
console.log(scan("9999"));
=== ref script.js
function makeGate(sold) {
  const tickets = new Set(sold);
  const inside = new Set();

  return (code) => {
    if (!tickets.has(code)) return "билет жоқ";
    if (inside.has(code)) return "қолданылған";
    inside.add(code);
    return "өтті";
  };
}

const scan = makeGate(["4017", "4018", "4025"]);

console.log(scan("4017"));
console.log(scan("4017"));
console.log(scan("9999"));
=== tests
- Сатылған код бірінші рет өтеді :: { const s = makeGate(["11", "12"]); if (typeof s !== "function") return `makeGate функция қайтаруы керек, қазір қайтарғаны: ${s}`; const r = [s("12"), s("11")]; return eq(r, ["өтті", "өтті"]) || `Екі сатылған кодқа «${r.join(", ")}» шықты, екеуі де «өтті» болуы керек`; }
- Сол код екінші, үшінші рет өтпейді :: { const s = makeGate(["11", "12"]); if (typeof s !== "function") return "makeGate әзірге функция қайтармайды"; s("11"); const r = [s("11"), s("11")]; return eq(r, ["қолданылған", "қолданылған"]) || `Өткен кодты қайта көрсеткенде «${r.join(", ")}» шықты`; }
- Сатылмаған код әр жолы «билет жоқ» алады :: { const s = makeGate(["11", "12"]); if (typeof s !== "function") return "makeGate әзірге функция қайтармайды"; const r = [s("99"), s("99")]; return eq(r, ["билет жоқ", "билет жоқ"]) || `Сатылмаған кодқа «${r.join(", ")}» шықты. Оны өткендердің қатарына қосып жіберме`; }
- Екінші концерттің есебі бөлек :: { const today = makeGate(["11"]); const next = makeGate(["11"]); if (typeof next !== "function") return "makeGate әзірге функция қайтармайды"; today("11"); const r = next("11"); return r === "өтті" || `Бүгін өткен код ертеңгі концертте «${r}» алды, «өтті» болуы керек`; }
- `sold` массиві өзгермейді :: { const sold = ["11", "12"]; const s = makeGate(sold); if (typeof s !== "function") return "makeGate әзірге функция қайтармайды"; s("11"); s("99"); return eq(sold, ["11", "12"]) || `Тексеруден кейін sold мынадай болып қалды: ${JSON.stringify(sold)}`; }
- Өткендер `Set` жиынында :: uses(/\bnew\s+Set\b/) || "Өткен кодтарға new Set() аш"
=== hints
- Қайтарылатын функция кімнің өткенін есте ұстауы керек. Ол жадты `makeGate` ішінде, `return` алдында аш.
- Айрықша жағдайдан баста: код сатылмаған болса, бірден қайтар. Сосын «бұрын өтті ме?» деген сұрақ қой.
- `const inside = new Set();`, функция ішінде `if (inside.has(code)) return "қолданылған";`, ең соңында `inside.add(code);` мен `return "өтті";`.
=== after
Мұнда тұйықталу мен жиын бірге жұмыс істеді: `inside` жиынын `scan` ғана көреді, сондықтан ешкім есікті айналып, оған код қоса алмайды.
:::

:::task words
@ level: 2
@ title: Қай сөз жиі кездеседі?
=== text
Абай өлеңінің алты жолында қай сөздер қайталанады? `text.js` дайын: `poem` - үзіндінің өзі, `wordsOf(text)` мәтінді кіші әріпті сөздердің массивіне бөледі.

1. `script.js` ішінде `poem` мен `wordsOf` дегенді импортта.
2. `countWords(words)` функциясын жаз. Ол `Map` қайтарады: кілті - сөз, мәні - оның саны.
3. `topWords(counts, n)` функциясын жаз. Ол сондай `Map` алып, ең жиі `n` сөзді мәтіндер массиві қылып қайтарады, мысалы `["бес: 2", "бол: 2"]`. Саны тең болса, мәтінде бұрын кездескені бұрын тұрады.

Соңғы жол өлеңдегі үш сөзді шығарсын: `topWords(countWords(wordsOf(poem)), 3)`.
=== start script.js
function countWords(words) {
  // осы жерге жаз
}

function topWords(counts, n) {
  // осы жерге жаз
}
=== ro text.js
// Дайын файл: Абайдың «Ғылым таппай мақтанба» өлеңінен үзінді және сөзге бөлетін функция
export const poem = `Ғылым таппай мақтанба,
Орын таппай баптанба,
Құмарланып шаттанба,
Ойнап босқа күлуге.
Бес нәрседен қашық бол,
Бес нәрсеге асық бол`;

export function wordsOf(text) {
  return text.toLowerCase().match(/\p{L}+/gu) ?? [];
}
=== ref script.js
import { poem, wordsOf } from "./text.js";

function countWords(words) {
  const counts = new Map();
  for (const word of words) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}

function topWords(counts, n) {
  return [...counts]
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([word, count]) => `${word}: ${count}`);
}

console.log(topWords(countWords(wordsOf(poem)), 3));
=== tests
- `countWords` `Map` қайтарады :: { const m = countWords(["қар", "жел", "қар"]); return m instanceof Map || `Қайтқаны Map емес: ${JSON.stringify(m)}`; }
- Әр сөздің саны дұрыс :: { const m = countWords(["қар", "жел", "қар", "қар"]); if (!(m instanceof Map)) return "countWords әзірге Map қайтармайды"; return (m.get("қар") === 3 && m.get("жел") === 1 && m.size === 2) || `«қар» ${m.get("қар")}, «жел» ${m.get("жел")} болып саналды, 3 және 1 болуы керек`; }
- `constructor` деген сөз де дұрыс саналады :: { const m = countWords(["constructor", "код", "constructor"]); if (!(m instanceof Map)) return "countWords әзірге Map қайтармайды"; return m.get("constructor") === 2 || `«constructor» екі рет берілді, саны: ${String(m.get("constructor")).slice(0, 60)}`; }
- `topWords` жиі сөзден бастайды :: { const r = topWords(new Map([["а", 2], ["ә", 10], ["б", 1], ["в", 5]]), 3); return eq(r, ["ә: 10", "в: 5", "а: 2"]) || `${JSON.stringify(r)} қайтты, ["ә: 10", "в: 5", "а: 2"] болуы керек`; }
- Саны тең болса, бұрынғысы бұрын :: { const r = topWords(new Map([["тау", 1], ["көл", 3], ["ай", 3], ["ақ", 3]]), 3); return eq(r, ["көл: 3", "ай: 3", "ақ: 3"]) || `${JSON.stringify(r)} қайтты. Үшеуі де 3, көл бірінші қосылған`; }
- Сөз `n`-нен аз болса, бары ғана қайтады :: { const r = topWords(new Map([["ай", 1]]), 5); return eq(r, ["ай: 1"]) || `Бір сөзден 5 сұралды, қайтқаны: ${JSON.stringify(r)}`; }
- Консольде өлеңнің үш сөзі тұр :: ["таппай: 2", "бес: 2", "бол: 2"].every((x) => out.includes(x)) || `Консольде: ${out.trim() || "ештеңе жоқ"}. «таппай», «бес», «бол» екі реттен кездеседі`
=== hints
- Санау [бұрынғыдай](week-23.html#entries): бұрынғы саны не 0, оған 1 қосылады. Тек тік жақшаның орнында `get` пен `set` тұрады.
- `Map` сұрыптала алмайды, алдымен массивке жай: `[...counts]`. Одан `["бес", 2]` сияқты жұптардың массиві шығады.
- `counts.set(word, (counts.get(word) ?? 0) + 1);`. Ал `topWords` ішінде тізбек: `toSorted((a, b) => b[1] - a[1])`, `slice(0, n)`, `map(…)`.
=== after
Бос `{}` объектісінің өзінде `constructor` деген мұраға қалған қасиет бар, сондықтан онымен санасаң, осы сөзде сан орнына функцияның мәтіні шығар еді. Кілттерді адамдар жазатын болса, `Map` сенімдірек.
:::

:::task remember
@ level: 3
@ title: Бір есепті екі рет шығармау
=== text
Баяу есептің жауабын екінші рет сұраса, оны қайта шығарудың қажеті жоқ: жауапты есте сақтап қоюға болады.

`remember(fn)` функциясын жаз. `fn` - бір аргумент алатын кез келген функция. `remember` одан жаңа функция жасайды:

- жаңа функция `fn` беретін жауаптың дәл өзін қайтарады;
- бұрын болған аргументпен шақырылса, `fn` қайта іске қосылмайды;
- `0`, `false`, тіпті `undefined` та - жауап, олар да есте қалады;
- `7` мен `"7"` - екі бөлек аргумент;
- `remember` екінші рет шақырылса, жаңа функцияның жады бөлек болады.

Дайын болғанда консольде «есептеп жатыр» екі-ақ рет шығады: 9 үшін бір, 4 үшін бір.
=== start script.js
function remember(fn) {
  // осы жерге жаз
  return fn;
}

function slowSquare(n) {
  console.log(`есептеп жатыр: ${n}`);
  return n * n;
}

const square = remember(slowSquare);
console.log(square(9), square(9), square(4), square(9));
=== ref script.js
function remember(fn) {
  const answers = new Map();

  return (arg) => {
    if (!answers.has(arg)) answers.set(arg, fn(arg));
    return answers.get(arg);
  };
}

function slowSquare(n) {
  console.log(`есептеп жатыр: ${n}`);
  return n * n;
}

const square = remember(slowSquare);
console.log(square(9), square(9), square(4), square(9));
=== tests
- Жауаптары дұрыс :: { const f = remember((n) => n + 1); if (typeof f !== "function") return `remember функция қайтаруы керек, қазір қайтарғаны: ${f}`; const r = [f(1), f(5), f(1)]; return eq(r, [2, 6, 2]) || `n + 1 функциясына 1, 5, 1 берілді, шыққаны: ${r.join(", ")}`; }
- Бір аргументке `fn` бір-ақ рет шақырылады :: { let calls = 0; const f = remember((n) => { calls++; return n * 2; }); f(3); f(3); f(3); return calls === 1 || `f(3) үш рет шақырылды, fn ${calls} рет іске қосылды`; }
- Арасында басқа аргумент болса да, ескісі ұмытылмайды :: { let calls = 0; const f = remember((n) => { calls++; return n * 2; }); f(3); f(4); f(3); f(4); return calls === 2 || `3, 4, 3, 4 берілді, fn ${calls} рет іске қосылды, 2 болуы керек`; }
- `0`, `false` және `undefined` деген жауаптар да есте қалады :: for (const v of [0, false, undefined]) { let calls = 0; const f = remember(() => { calls++; return v; }); f("а"); f("а"); if (f("а") !== v || calls !== 1) return `fn жауабы ${v} болғанда, ол ${calls} рет іске қосылды. Жауаптың мәніне емес, кілттің барына қара`; } return true;
- `7` мен `"7"` бөлек :: { const f = remember((x) => typeof x), r = [f(7), f("7")]; return eq(r, ["number", "string"]) || `Аргументтің типін айтатын функцияға 7 мен "7" берілді, шыққаны: ${r.join(", ")}`; }
- Екі функцияның жады бөлек :: { const plus = remember((n) => n + 1); const times = remember((n) => n * 100); plus(2); const r = times(2); return r === 200 || `Бірінші функцияға 2 берілген соң, екіншісі 2 үшін ${r} қайтарды, 200 болуы керек`; }
- Консольде «есептеп жатыр» екі рет тұр :: { const n = logs.filter((x) => x.startsWith("есептеп жатыр")).length; return (n === 2 && out.includes("81 81 16 81")) || `«есептеп жатыр» ${n} рет шықты. Консольдің соңы: ${logs.at(-1) ?? "бос"}`; }
=== hints
- Екі тақырып қосылады: `remember` ішінде жауаптардың жады ашылады, қайтарылған функция соны көреді.
- Жад - `Map`: кілті - аргумент, мәні - жауап. Алдымен «осы аргумент бұрын болды ма?» деп сұра.
- `if (answers.get(arg))` деген шарт 0 деген жауапты «жоқ» деп ойлайды. `answers.has(arg)` кілттің барын ғана қарайды.
=== after
Мұны **есте сақтау** (memoization) дейді. Серверден сұрайтын функцияны да осылай орауға болады: `Map` ішінде дайын Promise қалады, бір дерек екі рет жүктелмейді. Бірақ жауабы уақытқа байланысты функцияға ол жарамайды.
:::

:::task derby
@ level: 3
@ title: Өз бәйгең
@ height: 380
=== text
Енді бәйгені өзің жаз. `track.js`, бет пен стиль дайын, бос тұрған - `horse.js` пен `script.js`.

**`horse.js`** `Horse` класын экспорттайды. `new Horse("Құла")` данасы мынадай:

- `name` - аттың аты, `way` - жүрген жолы, пайызбен, 0-ден басталады;
- `gallop()` жолды 0 мен 4-тің арасындағы кездейсоқ санға өсіреді, бірақ ол 100-ден аспайды;
- `way` мәнін `gallop()` ғана өзгерте алады, сырттан меншіктеу өтпейді.

**`script.js`** бәйгені өткізеді:

- бет ашылғанда бәйге алаңында кемінде үш ат тұрады, аттарын өзің қой;
- «Старт» басылса, бәрі мәреге жеткенше шабады. Алғашқысы жеткенде тоқтап қалма;
- соңында `#results` тізімінде әр атқа бір `<li>` болады, келу ретімен: «Құла: 52 секіріс». Сан - аттың `gallop()` шақыруы;
- бәйге жүріп жатқанда батырма қайта басылса, екінші бәйге басталмайды;
- келесі «Старт» жаңа бәйге бастайды, ескі нәтиже өшеді.

`track.js` екі функция береді: `draw(name, way)` атты бетте жылжытады, `wait(40)` келесі қадамға дейін күттіреді.
=== start script.js
import { draw, wait } from "./track.js";

const names = [];
const button = document.querySelector("button");
const results = document.querySelector("#results");
=== start horse.js
// Horse класы осы жерде
=== ro track.js
// Дайын файл: жолды салады, атты жылжытады
const track = document.querySelector("#track");
const colors = ["#7a2e1f", "#a8792b", "#33422b", "#3f5876", "#6b4a63"];
const runners = {};

function addLane(name) {
  const lane = document.createElement("p");
  const horse = document.createElement("span");
  lane.className = "lane";
  horse.className = "horse";
  horse.style.background = colors[Object.keys(runners).length % colors.length];
  lane.append(horse, name);
  track.append(lane);
  runners[name] = horse;
}

export function draw(name, way) {
  if (!runners[name]) addLane(name);
  runners[name].style.left = `${way}%`;
  runners[name].classList.toggle("up", Math.floor(way / 3) % 2 === 1);
}

export function wait(ms) {
  return new Promise((done) => setTimeout(done, ms));
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="script.js"></script>
<h1>Менің бәйгем</h1>
<div id="track"></div>
<button type="button">Старт</button>
<ol id="results"></ol>
=== ro style.css
body { font-family: system-ui, sans-serif; background: #f7f0df; color: #2b2320; }
h1 { margin: 0 0 4px; font-size: 22px; }
.lane {
  margin: 0;
  padding: 6px 78px 0 0;
  border-bottom: 2px dashed #b79f6d;
  background: repeating-linear-gradient(#2b2320 0 6px, #fffdf8 6px 12px) right / 8px 100% no-repeat;
  font-size: 14px;
}
.horse {
  display: block;
  position: relative;
  width: 78px;
  height: 48px;
  mask: url("horse.svg") center / contain no-repeat;
}
button {
  margin-top: 12px;
  padding: 12px 28px;
  border: 0;
  border-radius: 10px;
  background: #7a2e1f;
  color: #fff;
  font: inherit;
  font-weight: 700;
}
button:disabled { background: #6d6259; }
@media (prefers-reduced-motion: no-preference) {
  .horse { transition: left 0.1s linear, translate 0.1s; }
  .horse.up { translate: 0 -5px; }
}
=== ro horse.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 74">
  <path d="M22 34C30 25 48 29 64 27 76 25 84 15 91 8L94 2 98 9C105 14 111 20 115 26
    115 31 109 32 104 29L95 25C92 34 90 41 81 45 66 49 50 47 38 46 26 47 17 42 22 34Z"/>
  <path d="M80 41 97 48 111 57M74 44 88 58 99 67M34 42 19 52 7 62M42 45 32 59 18 69
    M23 35C15 28 11 32 5 28M61 26 65 13 78 21" fill="none" stroke="#000" stroke-width="5.5"
    stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="68" cy="5" r="4.5"/>
</svg>
=== ref horse.js
export class Horse {
  #way = 0;

  constructor(name) {
    this.name = name;
  }

  gallop() {
    this.#way = Math.min(this.#way + Math.random() * 4, 100);
  }

  get way() {
    return this.#way;
  }
}
=== ref script.js
import { Horse } from "./horse.js";
import { draw, wait } from "./track.js";

const names = ["Құла", "Жирен", "Бурыл"];
const button = document.querySelector("button");
const results = document.querySelector("#results");

async function race() {
  const horses = names.map((name) => new Horse(name));
  const finish = new Map();
  let steps = 0;

  while (finish.size < horses.length) {
    steps++;
    for (const horse of horses) {
      if (finish.has(horse.name)) continue;
      horse.gallop();
      draw(horse.name, horse.way);
      if (horse.way === 100) finish.set(horse.name, steps);
    }
    await wait(40);
  }
  return finish;
}

function show(finish) {
  for (const [name, steps] of finish) {
    const item = document.createElement("li");
    item.textContent = `${name}: ${steps} секіріс`;
    results.append(item);
  }
}

button.addEventListener("click", async () => {
  button.disabled = true;
  results.replaceChildren();
  show(await race());
  button.disabled = false;
});

for (const name of names) draw(name, 0);
=== tests
- Жаңа ат 0-ден басталады, `gallop()` оны алға жылжытады :: { const h = new Horse("Сынақ"); if (h.name !== "Сынақ" || h.way !== 0) return `new Horse("Сынақ"): name мәні ${h.name}, way мәні ${h.way}. «Сынақ» және 0 болуы керек`; let last = 0; for (let i = 0; i < 20; i++) { h.gallop(); if (h.way < last || h.way > last + 4) return `Бір gallop() жолды ${last} мәнінен ${h.way} мәніне апарды. Өсімі 0 мен 4 аралығында болсын`; last = h.way; } return last > 0 || "20 gallop() шақыруынан кейін way әлі 0"; }
- Жолы 100-ден аспайды, екі ат бір-біріне кедергі емес :: { const a = new Horse("Бірінші"), b = new Horse("Екінші"); for (let i = 0; i < 400; i++) a.gallop(); return (a.way === 100 && b.way === 0) || `Бірінші ат 400 рет секірді: way мәні ${a.way}. Секірмеген екіншісінде ${b.way}. 100 және 0 болуы керек`; }
- Атты алдап жеткізу мүмкін емес :: { const h = new Horse("Сынақ"); try { h.way = 100; } catch { /* қате шықса да дұрыс */ } const k = Object.keys(h).find((x) => h[x] === 0); if (h.way !== 0) return "h.way = 100 деген жол атты бірден мәреге жеткізді"; return !k || `Жолы h.${k} қасиетінде ашық тұр, оны сырттан өзгертуге болады`; }
- Бет ашылғанда алаңда кемінде үш ат тұр :: $$("#track .lane").length >= 3 || `Алаңда ${$$("#track .lane").length} ат тұр. Бет ашылғанда әр атқа draw(name, 0) шақыр`
- Бәрі мәреге жетеді, тізім келу ретімен тұрады :: const later = setTimeout; window.setTimeout = (f, ms, ...a) => later(f, 0, ...a);
  let i = 0; const n = $$("#track .lane").length; const all = $$("#track .lane").map(text); if (n < 3) return "Алаңда кемінде үш ат болуы керек"; Math.random = () => 0.35 + 0.6 * ((i++ % n) / n);
  await click($("button"));
  for (let t = 0; t < 60 && $$("#results li").length < n; t++) await wait(50);
  await wait(60);
  const rows = $$("#results li").map(text), nums = rows.map((r) => Number(r.match(/: (\d+) секіріс$/)?.[1]));
  if (rows.length !== n) return `${n} ат жүгірді, тізімде ${rows.length} жол тұр`;
  if (nums.some((x) => !(x >= 25))) return `Тізімде «${rows[nums.findIndex((x) => !(x >= 25))]}» тұр. Мысалдағыдай жаз: «Құла: 52 секіріс». Бір секіріс 4-тен аспаса, 25-тен аз болмайды`;
  if (!all.every((name) => rows.some((r) => r.startsWith(name + ":")))) return `Тізімде барлық ат болуы керек: ${rows.join("; ")}`;
  return nums.every((x, k) => k === 0 || x >= nums[k - 1]) || `Аз секіріспен келген ат бұрын тұруы керек: ${rows.join("; ")}`
- Батырма екі рет басылса да, бір ғана бәйге жүреді :: const later = setTimeout; window.setTimeout = (f, ms, ...a) => later(f, 0, ...a); Math.random = () => 0.9;
  const n = $$("#track .lane").length; if (n < 3) return "Алаңда кемінде үш ат болуы керек"; await click($("button")); await click($("button"));
  for (let t = 0; t < 60 && $$("#results li").length < n; t++) await wait(50);
  await wait(300);
  return $$("#results li").length === n || `Екі рет басқанда тізімде ${$$("#results li").length} жол болды, ${n} болуы керек. Бәйге біткенше екінші басуды өткізбе`
- Келесі бәйге ескі нәтижені өшіріп, басынан басталады :: const later = setTimeout; window.setTimeout = (f, ms, ...a) => later(f, 0, ...a); Math.random = () => 0.9;
  const n = $$("#track .lane").length; if (n < 3) return "Алаңда кемінде үш ат болуы керек";
  await click($("button")); for (let t = 0; t < 40 && $$("#results li").length < n; t++) await wait(50);
  await wait(60); await click($("button")); await wait(700);
  for (let t = 0; t < 20 && $$("#results li").length !== n; t++) await wait(50);
  await wait(300);
  const rows = $$("#results li").map(text);
  if (rows.length !== n) return `Екі бәйгеден кейін тізімде ${rows.length} жол тұр, ${n} болуы керек. Жаңа бәйгенің алдында ескі нәтижені өшір`;
  const nums = rows.map((x) => Number(x.match(/(\d+) секіріс/)?.[1]));
  return nums.every((x) => x >= 25 && x < 60) || `Екінші бәйгенің нәтижесі: ${rows.join("; ")}. Әр бәйгеге жаңа аттар жаса, сонда жол да, есеп те 0-ден басталады`
=== hints
- Алдымен `horse.js`: [Торы туралы бөлімдегі](#private) класқа `Math.min` пен `Math.random` қосылса, дайын. Одан кейін сабақтың ең басындағы `script.js` кодын негізге ал.
- Ол кодта цикл бірінші жеңімпаздан соң тоқтайды. Мұнда мәреге жеткендерді `finish` деген `Map` ішіне сал: кілті - аты, мәні - секіріс саны. Цикл `finish.size` ат санына жеткенше жүреді.
- Цикл денесі: жеткен атты `if (finish.has(horse.name)) continue;` арқылы өткіз. Қалғаны `gallop()`, `draw(…)`, сосын `if (horse.way === 100) finish.set(horse.name, steps);`. Батырмаға `button.disabled = true` қойып, бәйге біткен соң қайтар.
=== after
`Map` екі істі бірден шешті: `size` бәйге бітті ме, соны айтады, ал аралағанда келу реті өзі шығады. Енді өзіңше дамыт: әр атқа өз шабысын бер, жеңіс санын `localStorage` ішінде сақта, қоян не тұлпар суретін сал.
:::

:::quiz
1. `math.js` ішінде мынадай екі жол бар. `script.js` файлы нені импорттай алады?
```js
const rate = 0.12;
export const tax = (sum) => sum * rate;
```
a) Екеуін де, өйткені екеуі де `const`
b) `tax` функциясын ғана !
c) `rate` санын ғана
d) Ештеңені, `export default` керек
> `export` тек `tax` алдында тұр. `rate` жасырын қалады, бірақ `tax` оны көре береді: ол сол файлдың ішінде жасалған.

2. Консольге не шығады?
```js
function makeBell() {
  let rings = 0;
  return () => {
    rings++;
    return rings;
  };
}
const door = makeBell();
door();
door();
const school = makeBell();
console.log(door(), school());
```
a) 1 1
b) 3 4
c) 3 1 !
d) 2 0
> `door` үшінші рет соғылды, `school` бірінші рет. Әр `makeBell()` жаңа `rings` ашады. Айнымалы ортақ болса, `3 4` шығар еді.

3. Батырма қанша басылса да, бетте 1 тұрады. Себебі қайсы?
```js
button.addEventListener("click", () => {
  const next = makeCounter();
  output.textContent = next();
});
```
a) `next` айнымалысы `let` арқылы жасалуы керек
b) `next()` нәтижесі `Number` арқылы айналдырылмаған
c) `=>` белгісімен жазылған функция ештеңе сақтамайды
d) Әр басқан сайын жаңа есеп нөлден ашылады !
> Фабрика тыңдаушының ішінде шақырылып тұр, әр басуға жаңа `count` беріледі. Оны тыңдаушының үстіне шығарса, есеп жалғасады. `let` ештеңені өзгертпейді.

4. `Timer` класында `start()` әдісі `this.running = true` деп жазады. Батырмаға оны қайсысы дұрыс қосады?
a) `button.addEventListener("click", () => timer.start())` !
b) `button.addEventListener("click", timer.start)`
c) `button.addEventListener("click", timer.start())`
d) `button.addEventListener("click", new Timer().start)`
> Екінші жолда `this` - батырманың өзі, `running` соған жазылады да, таймер өзгермейді. Үшінші жол `start()` әдісін басуды күтпей, бірден шақырып жібереді.

5. Модульдегі `BusCard` класында `get balance()` бар, жазатын жұбы жоқ. Қай жол `card` үшін қатесіз жұмыс істейді?
a) `card.balance = 500;`
b) `card.balance();`
c) `console.log(card.balance);` !
d) `card.balance += 90;`
> Геттер қасиет сияқты оқылады, жақша қойсаң, санды функция қылып шақырмақ боласың. Қалған екеуі меншіктейді: `+=` те алдымен оқып, сосын жазады.

6. Екі ойыншы жасалды, біріншісінің ұпайы өсті. Консольге не шығады?
```js
class Player {
  constructor() {
    this.score = 0;
  }
  win() {
    this.score += 3;
  }
}
const aisha = new Player();
const erlan = new Player();
aisha.win();
console.log(aisha.score, erlan.score);
```
a) 3 3
b) 3 0 !
c) 0 0
d) 3 undefined
> `score` өрісі әр данада бөлек ашылады, `win()` нүктенің сол жағындағы дананы ғана өзгертеді. Данаға ортағы - әдіс, мән емес.

7. Чатта әр хабарды кім оқығанын белгілеу керек. Бір адам хабарды бірнеше рет ашады, саны бір рет қосылуы тиіс. Қайсысы ең қысқа шешім?
a) Массивке аттарды қосып, соңында сұрыптау
b) Объектіге `read1`, `read2` деген қасиеттер қосу
c) Аттарды `Set` ішіне қосып, `size` мәнін алу !
d) Әр ашқан сайын бір айнымалыны өсіру
> `Set` бар атты екінші рет қоспайды, сондықтан `size` - адам саны. Айнымалы ашылған санын санайды: бір адам бес рет ашса, бес болады.

8. `Map` ішіндегі нәтижелерді `localStorage` ішіне сақтау керек. Қай жол деректі жоғалтпайды?
a) `localStorage.setItem("best", results)`
b) `localStorage.setItem("best", JSON.stringify(results))`
c) `localStorage.setItem("best", String(results))`
d) `localStorage.setItem("best", JSON.stringify([...results]))` !
> `JSON.stringify(results)` `{}` береді: JSON `Map` ішін көрмейді, қате де шығармайды. Массивке жайылған жұптар мәтінге толық түседі.
:::
