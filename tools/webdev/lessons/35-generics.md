---
stage: ts
title: Generics
lead: Тізімнен біреуді таңдайтын функция оқушыға да, сыйлыққа да бірдей жарайды. Осы сабақта типті жоғалтпай, кез келген дерекпен жұмыс істейтін функция мен тип жазасың.
time: 80
goals:
- Бір функцияны типін жоғалтпай, әртүрлі тізімге жарату
- Типті TypeScript өзі тапса, қай жерде өзің жазатыныңды ажырату
- `extends` арқылы типке талап қою
- Өріс атын `keyof` арқылы тексерту
- Серверден келетін кез келген жауапқа бір ортақ тип құру
terms:
- дженерик | generics | Функция не типтің нақты түрді білмей жазылып, қолданған жерде дәлденуі.
- тип параметрі | type parameter | Бұрыштық жақшадағы ат: нақты түрдің орнын ұстап тұрады, мысалы `<Item>`.
- тип аргументі | type argument | Бұрыштық жақшаға берілген нақты түр, мысалы `Map<string, number>` ішіндегі екеуі.
- шектеу | constraint | Берілетін түрге қойылған талап: `extends` сөзінен кейін жазылған өрістері болуы керек.
- өріс аттарының типі | keyof operator | Объектінің барлық қасиетінің атын «не» арқылы тізген union: одан басқа атты жазуға болмайды.
recap:
- Дженерик функция кірген типті нәтижеге жеткізеді: `first<Item>(items: Item[]): Item | undefined`.
- `any` типті өшіреді: жаңсақ жазылған өріс үнсіз `undefined` болып шығады.
- Типті көбіне TypeScript аргументтен өзі табады. Бос қоймаға өзің жазасың: `new Map<string, number>()`.
- `Item extends { price: number }` «кез келген тип, бірақ бағасы болсын» дегенді білдіреді. Қалған өрістері сақталады.
- `keyof Item` - өріс аттарының union типі, `Item[Key]` - сол өрістің типі.
- `Answer<Data>` сияқты тип бір рет жазылып, кітапқа да, ауа райына да жарайды.
- Тип параметрі екі жерді байланыстырады. Тек нәтижеде тұрса, ол - тексеру емес, уәде.
---
## Бір функция, екі тізім {#one}

Сынып сағатында екі жеребе тасталады: тақтаға кім шығады және ол қандай сыйлық алады. Екеуін де бір `pick` функциясы таңдайды. Екі батырманы да бас.

:::live pick
@ kind: ts
@ view: page
@ note: `student.seat` орнына `student.price` деп жаз. Оқушыда баға жоқ екенін TypeScript бірден айтады, ал `pick` ішінде оқушы туралы бір сөз де жоқ.
=== main.ts
import { onPick } from "./page.js";

type Student = { name: string; seat: number };
type Prize = { title: string; price: number };

const students: Student[] = [
  { name: "Айша", seat: 4 },
  { name: "Санжар", seat: 11 },
  { name: "Мадина", seat: 7 },
  { name: "Тимур", seat: 2 },
];

const prizes: Prize[] = [
  { title: "Қалам", price: 300 },
  { title: "Шоколад", price: 650 },
  { title: "Блокнот", price: 900 },
];

function pick<Item>(items: Item[]): Item {
  return items[Math.floor(Math.random() * items.length)];
}

onPick("student", () => {
  const student = pick(students);
  return `${student.name}, ${student.seat}-орын`;
});

onPick("prize", () => {
  const prize = pick(prizes);
  return `${prize.title}, ${prize.price} ₸`;
});
=== page.js
// Дайын файл: батырма басылса, жеребені айналдырып, соңғысын қалдырады
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function onPick(id, make) {
  const card = document.querySelector(`#${id}`);
  const out = card.querySelector("p");
  let busy = false;

  card.querySelector("button").addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    out.ariaLive = "off";
    for (let i = 0; i < (calm ? 0 : 12); i++) {
      out.textContent = make();
      await new Promise((done) => setTimeout(done, 40 + i * 10));
    }
    out.ariaLive = "polite";
    out.textContent = make();
    busy = false;
  });
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<div class="draw">
  <section id="student">
    <h2>Тақтаға кім шығады?</h2>
    <p>?</p>
    <button type="button">Таңдау</button>
  </section>
  <section id="prize">
    <h2>Қандай сыйлық?</h2>
    <p>?</p>
    <button type="button">Таңдау</button>
  </section>
</div>
=== style.css
body { font-family: system-ui, sans-serif; }
.draw { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
section { padding: 14px 16px; border-radius: 14px; background: #faf3e6; color: #2b2320; }
#prize { background: #f3e2e6; }
h2 { margin: 0; font-size: 1rem; }
p { margin: 10px 0 14px; font-size: 1.35rem; font-weight: 700; }
button { min-height: 44px; padding: 0 18px; font: inherit; }
:::

`Math.random()` 0 мен 1 арасынан кездейсоқ сан береді. Оны тізімнің ұзындығына көбейтіп, бүтін бөлігін алсақ, кездейсоқ индекс шығады.

Ең маңызды сөз - `<Item>`. Бұл - **тип параметрі** (type parameter), ол типтің орнын ұстап тұрады. Кәдімгі параметр мәнді қабылдаса, мынау типті қабылдайды. Жолды былай оқы: «`Item` массивін алып, бір `Item` қайтарады». Шақырған сайын `Item` орнына нақты тип қойылады:

| Шақыру | `Item` орнында | Нәтиженің типі |
|---|---|---|
| `pick(students)` | `Student` | `Student` |
| `pick(prizes)` | `Prize` | `Prize` |
| `pick(["қызыл", "көк"])` | `string` | `string` |

Мұндай функцияны **дженерик функция** (generic function) дейді. Тип параметрінің атын өзің таңдайсың. Басқалардың кодында көбіне бір әріп тұрады: `<T>`, мағынасы сол.

## Тип қай жерде жоғалады {#lost}

Кез келген тізім керек болса, `any[]` бар ғой. Жарыс жеңімпазын сол арқылы шығарып көрейік.

:::live lost
@ note: Функцияны `first<Item>(items: Item[]): Item` қылып түзет. TypeScript енді қай жолды көрсетті?
=== main.ts
type Runner = { name: string; time: number };

const runners: Runner[] = [
  { name: "Дәурен", time: 58.2 },
  { name: "Әлия", time: 59.9 },
];

function first(items: any[]): any {
  return items[0];
}

const winner = first(runners);
console.log(`${winner.name}: ${winner.tme} секунд`);
:::

Консольде «undefined секунд» тұр: соңғы жолда өрістің аты жаңсақ жазылған, ал TypeScript үндемеді. Функцияға `Runner` кірді, одан `any` шықты. Тип дәл сол жерде жоғалды.

Үш жазуды салыстыр:

| Функция | `winner` типі | `winner.tme` деп жазсаң |
|---|---|---|
| `(items: any[]): any` | `any` | хабар жоқ, `undefined` шығады |
| `(items: unknown[]): unknown` | `unknown` | қате, бірақ дұрыс `time` да қате |
| `<Item>(items: Item[]): Item` | `Runner` | қате: «`time` деп жазғың келді ме?» |

**Дженерик** (generics) болдырмайтын қате - осы. Кірген тип нәтижеге дейін жетеді, сондықтан жаңсақ жазылған өріс бірден көрінеді.

:::note
Бос тізімнің бірінші элементі - `undefined`. Адал тип мұны да айтады: `first<Item>(items: Item[]): Item | undefined`. Онда нәтижені [өткен сабақтағыдай](week-34.html) тексересің не `winner?.time` деп жазасың. Өзің білетін `find` әдісінің типі де дәл осылай құрылған.
:::

## Типті кім толтырады {#infer}

`pick(students)` шақыруында `Student` деген сөз жоқ. TypeScript оны массивке қарап өзі тапты. Кейде қарайтын ештеңе болмайды, мысалы, ұпай жиналатын `Map` басында бос:

:::live empty
@ note: Үшеуінің ұпайы - 16. Бірінші жолды `new Map<string, number>()` қылып түзет те, қате мәнді TypeScript-ке таптыр.
=== main.ts
const points = new Map();

points.set("Айша", 5);
points.set("Ерлан", "7");
points.set("Дана", 4);

let total = 0;
for (const value of points.values()) {
  total += value;
}
console.log(`Барлығы: ${total} ұпай`);
:::

5 пен 7 және 4 қосылудың орнына жалғанып, 574 болып шықты. Бос `Map` ішінде не тұратынын TypeScript біле алмады да, кілтін де, мәнін де `any` деп алды.

`<string, number>` деп жазсаң, «кілті - мәтін, мәні - сан» деп өзің айтасың. Бұрыштық жақшаға берілген нақты типті **тип аргументі** (type argument) дейді. Мұндай жазу саған бейтаныс емес:

| Жазу | Мағынасы |
|---|---|
| `Array<string>` | мәтіндер массиві, `string[]` - соның қысқасы |
| `Promise<Response>` | кейін `Response` беретін уәде: `fetch` осыны қайтарады |
| `Map<string, number>` | кілті мәтін, мәні сан қойма |

:::predict wrap
@ q: `wrap` берілген мәнді массивке салады. Консольге не шығады?
=== main.ts
function wrap<Item>(item: Item): Item[] {
  return [item];
}

console.log(wrap("сәлем").length);
console.log(wrap([1, 2, 3]).length);
=== options
* 5\n3
* 1\n3
*! 1\n1
* 5\n1
=== why
`Item` орнына берілген мәннің типі бүтіндей қойылады. Екінші шақыруда ол - `number[]`, нәтижесі - `number[][]`, яғни ішінде бір ғана массив тұрған массив.
:::

## Типке талап қою {#constraint}

Ең арзан билетті де, ең арзан дәптерді де бір функция тапсын. Ол бағаларды салыстырады, сондықтан оған кез келген тізім жарамайды: әр элементтің бағасы болуы керек.

:::live cheapest
@ note: Соңына `cheapest(["алма", "нан"]);` деп қос. Хабарда функция не талап ететіні қалай жазылған?
=== main.ts
type Ticket = { price: number; seat: string };
type Notebook = { price: number; pages: number };

const tickets: Ticket[] = [
  { price: 2500, seat: "3-қатар, 8-орын" },
  { price: 1800, seat: "12-қатар, 4-орын" },
];

const notebooks: Notebook[] = [
  { price: 420, pages: 96 },
  { price: 190, pages: 48 },
];

function cheapest<Item extends { price: number }>(items: Item[]): Item {
  let best = items[0];
  for (const item of items) {
    if (item.price < best.price) best = item;
  }
  return best;
}

console.log(cheapest(tickets).seat);
console.log(`${cheapest(notebooks).pages} бет`);
:::

`extends { price: number }` - **шектеу** (constraint). Мағынасы: `Item` қандай тип болса да жарайды, бірақ ішінде `price` деген сан өрісі болсын. Шектеу болмаса, функцияның ішіндегі `item.price` қате болар еді, өйткені `Item` орнына мәтін де келуі мүмкін.

Дженериксіз, жай ғана `(items: { price: number }[]): { price: number }` деп жазса ше? Шақыру өтеді, бірақ нәтиженің `price` өрісі ғана көрінеді, `seat` пен `pages` жоғалады. Шектеу талап қояды, ал типтің қалған бөлігін сақтайды.

## Өрістің атын да тексеру {#keyof}

Кестенің тақырыбын бассаң, жолдар сол баған бойынша реттеледі. Функцияға бағанның аты мәтін болып беріледі, ал мәтінді жаңсақ жазу оңай.

:::live table
@ kind: ts
@ view: page
@ note: Бағандардың атын басып көр. Сосын `sortBy(hikes, "hours")` ішінде `"hour"` деп жаз: хабардан `keyof Hike` деген сөзді тап.
=== main.ts
import { draw, onSort } from "./page.js";

type Hike = { name: string; hours: number; metres: number };

const hikes: Hike[] = [
  { name: "Қарағайлы асу", hours: 5, metres: 910 },
  { name: "Бұлақ соқпағы", hours: 2, metres: 340 },
  { name: "Ақ үңгір", hours: 3, metres: 560 },
];

function sortBy<Item>(items: Item[], key: keyof Item): Item[] {
  return items.toSorted((a, b) => {
    if (a[key] < b[key]) return -1;
    if (a[key] > b[key]) return 1;
    return 0;
  });
}

draw(sortBy(hikes, "hours"));
onSort((key: keyof Hike) => draw(sortBy(hikes, key)));
=== page.js
// Дайын файл: кестенің жолдарын салады, тақырып басылса, бағанның атын береді
const body = document.querySelector("tbody");

export function draw(rows) {
  body.replaceChildren(...rows.map((row) => {
    const line = document.createElement("tr");
    for (const value of Object.values(row)) line.insertCell().textContent = value;
    return line;
  }));
}

export function onSort(handler) {
  for (const button of document.querySelectorAll("th button")) {
    button.addEventListener("click", () => handler(button.dataset.key));
  }
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<table>
  <caption>Жорық жолдары</caption>
  <thead>
    <tr>
      <th scope="col"><button type="button" data-key="name">Аты</button></th>
      <th scope="col"><button type="button" data-key="hours">Сағат</button></th>
      <th scope="col"><button type="button" data-key="metres">Биіктік, м</button></th>
    </tr>
  </thead>
  <tbody></tbody>
</table>
=== style.css
body { font-family: system-ui, sans-serif; }
table { border-collapse: collapse; }
caption { margin-bottom: 8px; font-weight: 700; text-align: left; }
th { padding: 0; }
th button { min-height: 44px; padding: 0 12px; font: inherit; font-weight: 700; }
td { padding: 9px 12px; border-bottom: 1px solid #b9ad9a; }
:::

`keyof Hike` - **өріс аттарының типі** (keyof operator): `"name" | "hours" | "metres"`. Мұны өзің тізген жоқсың, TypeScript `Hike` типінен алды. Типке жаңа өріс қоссаң, тізім де өзі ұзарады.

Енді бір бағанның мәндерін ғана жинайық. Аттары - мәтін, сағаттары - сан, сондықтан нәтиженің типі таңдалған өріске байланысты болуы керек:

```ts
function column<Item, Key extends keyof Item>(items: Item[], key: Key): Item[Key][] {
  return items.map((item) => item[key]);
}

column(hikes, "name");    // string[]
column(hikes, "hours");   // number[]
```

`Key` - өріс аттарының біреуі. `Item[Key]` - сол өрістің типі, кодтағы `item[key]` сияқты жазылады. Соңындағы `[]` - солардың массиві.

:::predict column
@ q: `column` функциясы жоғарыдағыдай. Консольдің басына не шығады?
=== main.ts
type Hike = { name: string; hours: number };

const hikes: Hike[] = [{ name: "Ақ үңгір", hours: 3 }];

function column<Item, Key extends keyof Item>(items: Item[], key: Key): Item[Key][] {
  return items.map((item) => item[key]);
}

const names: string[] = column(hikes, "hours");
console.log(names);
=== options
* TS2322 Type 'Hike[]' is not assignable to type 'string[]'.
*! TS2322 Type 'number[]' is not assignable to type 'string[]'.
* TS2322 Type '(string | number)[]' is not assignable to type 'string[]'.
* TS2345 Argument of type '"hours"' is not assignable to parameter of type 'keyof Hike'.
=== why
`Key` - дәл `"hours"`, сондықтан `Item[Key]` - `number`, бүкіл нәтиже - `number[]`. Параметр жай ғана `key: keyof Item` болса, TypeScript қай өріс таңдалғанын есте сақтамас еді, үшінші нұсқадағыдай `(string | number)[]` шығар еді.
:::

## Жауаптың ортақ пішіні {#types}

[Өткен сабақтағы](week-34.html) `Answer` типі тек кітапқа арналған еді. Ауа райы мен тауарға тағы екі рет көшірудің керегі жоқ: өзгеретін бөлігін тип параметрі қыл.

:::live answer
@ kind: ts
@ view: page
@ note: Үш батырманы кезек бас. Сосын `load<Weather>` сөзінен `<Weather>` бөлігін өшіріп, іске қос. `answer.data` енді қандай тип?
=== main.ts
import { onAsk } from "./page.js";

type Answer<Data> =
  | { state: "error"; code: number }
  | { state: "ok"; data: Data };

type Book = { title: string; year: number };
type Weather = { city: string; temp: number };

async function load<Data>(url: string): Promise<Answer<Data>> {
  const response = await fetch(url);
  if (!response.ok) return { state: "error", code: response.status };
  return { state: "ok", data: await response.json() };
}

onAsk("books", async () => {
  const answer = await load<Book[]>("/api/books");
  if (answer.state === "error") return `Сервер қатесі: ${answer.code}`;
  return answer.data.map((book) => book.title).join(", ");
});

onAsk("weather", async () => {
  const answer = await load<Weather>("/api/weather");
  if (answer.state === "error") return `Сервер қатесі: ${answer.code}`;
  return `${answer.data.city}: ${answer.data.temp} градус`;
});

onAsk("archive", async () => {
  const answer = await load<Book[]>("/api/error");
  if (answer.state === "error") return `Сервер қатесі: ${answer.code}`;
  return `${answer.data.length} кітап`;
});
=== page.js
// Дайын файл: батырма басылса, ask() жауабын күтіп, бетке шығарады
const box = document.querySelector("#box");

export function onAsk(id, ask) {
  document.querySelector(`#${id}`).addEventListener("click", async () => {
    box.textContent = "Жүктеліп жатыр…";
    box.textContent = await ask();
  });
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<button type="button" id="books">Кітаптар</button>
<button type="button" id="weather">Ауа райы</button>
<button type="button" id="archive">Мұрағат</button>
<p id="box" role="status">Батырманы бас</p>
=== style.css
body { font-family: system-ui, sans-serif; }
button { min-height: 44px; margin: 0 4px 6px 0; padding: 0 16px; font: inherit; }
#box { padding: 12px 14px; border-left: 5px solid #1d4e6b; background: #e8f1f6; color: #20303a; }
:::

`Answer<Book[]>` - ішінде кітаптар массиві бар жауап, `Answer<Weather>` - ішінде ауа райы бар жауап. Қате күйі екеуінде бірдей, оны бір рет жаздық. `load` функциясы да сол `Data` типін алып, жауапқа жеткізеді.

`<Weather>` сөзін өшіргенде TypeScript серверден не келетінін білмей қалды, сондықтан `answer.data` типі `unknown` болды. Қарайтын аргумент жоқ жерде типті өзің айтасың.

:::warn
`load<Weather>(…)` деген жазуды тексеру деп ойлау. Тип параметрі әдетте екі жерді байланыстырады: параметр мен нәтижені. Мұнда ол тек нәтижеде тұр, оны салыстыратын ештеңе жоқ, TypeScript сенің сөзіңе сенеді. Сервер басқа дерек жіберсе, қате код іске қосылғанда ғана шығады. Келген деректі тексеруді [кейінгі сабақта](week-37.html) үйренесің.
:::

:::predict lie
@ q: Сервердің жаңа нұсқасында `seats` өрісі `places` деп аталған. Консольге не шығады?
=== main.ts
type Hall = { name: string; seats: number };

function read<Data>(text: string): Data {
  return JSON.parse(text);
}

const hall = read<Hall>(`{ "name": "Кіші зал", "places": 40 }`);
console.log(hall.seats);
=== options
* 40
* null
* TS2339 Property 'seats' does not exist on type 'Hall'.
*! undefined
=== why
`read<Hall>` мәтіннің ішіне қарамайды: ол «осы мәтіннен `Hall` шығады» деген уәде ғана. `Hall` типінде `seats` бар, сондықтан TypeScript үндемейді. Ал объектінің өзінде ондай өріс жоқ.
:::

:::deep Бағдарша функциядағы дженерик
Бағдарша функцияда тип параметрі жақшаның алдына жазылады:

```ts
const first = <Item>(items: Item[]): Item | undefined => items[0];
```

React кезеңінде `.tsx` файлдарын көресің. Онда `<Item>` тег болып оқылып кетпеуі үшін артына үтір қойылады: `<Item,>(items: Item[]) => items[0]`.
:::

:::task last
@ level: 1
@ title: Тізімнің соңғысы
=== text
`last` функциясы тізімнің соңғы элементін береді: чаттағы соңғы хабар, альбомдағы соңғы сурет. Есебі дұрыс, бірақ ол `any` қайтарады, сондықтан `last(messages).txt` деген жаңсақ жазуға да TypeScript үндемейді.

Функцияны дженерик қылып қайта жаз:

- нәтиженің типі тізім элементінің типімен бірдей болсын;
- бос тізімнен `undefined` шығады, тип мұны да айтсын;
- `any` қалмасын.
=== start main.ts
type Message = { from: string; text: string };

const messages: Message[] = [
  { from: "Айша", text: "Дайынсың ба?" },
  { from: "Дәурен", text: "Аялдамада тұрмын" },
];

function last(items: any[]): any {
  return items[items.length - 1];
}

console.log(last(messages)?.text);
console.log(last(["tau.jpg", "kol.jpg"]));
=== ref main.ts
type Message = { from: string; text: string };

const messages: Message[] = [
  { from: "Айша", text: "Дайынсың ба?" },
  { from: "Дәурен", text: "Аялдамада тұрмын" },
];

function last<Item>(items: Item[]): Item | undefined {
  return items[items.length - 1];
}

console.log(last(messages)?.text);
console.log(last(["tau.jpg", "kol.jpg"]));
=== types
// Мәтіндер тізімінен «мәтін не undefined» шығуы керек
const aoText = last(["tau.jpg"]);
type AoText = Expect<Equal<typeof aoText, string | undefined>>;
// Сандар тізімінен «сан не undefined» шығуы керек
const aoNumber = last([3, 5]);
type AoNumber = Expect<Equal<typeof aoNumber, number | undefined>>;
// Хабардың жоқ өрісін оқу қате болып шығуы керек
// @ts-expect-error
last(messages)?.txt;
=== tests
- Соңғы сурет :: last(["tau.jpg", "kol.jpg"]) === "kol.jpg"
- Соңғы хабар бүтіндей қайтады :: eq(last(messages), { from: "Дәурен", text: "Аялдамада тұрмын" })
- Бос тізімнен `undefined` :: last([]) === undefined
- Тізімнің өзі өзгермейді :: { const list = [1, 2, 3]; last(list); return eq(list, [1, 2, 3]); }
=== hints
- `first` функциясының дұрыс нұсқасын еске түсір: тип параметрі функцияның атынан кейін жазылады.
- Параметр `Item[]` болады. Нәтиже - `Item`, бірақ бос тізім де бар: екеуін `|` арқылы қос.
- Бірінші жолы: `function last<Item>(items: Item[]): Item | undefined {`. Ішіндегі `return` өзгермейді.
=== after
Функцияның ішінде бір таңба да өзгерген жоқ. Өзгергені - TypeScript енді `last(messages)` хабар екенін біледі. Дайын `items.at(-1)` әдісінің типі де осындай: `Item | undefined`.
:::

:::task swap
@ level: 1
@ title: Орын мен ат орын ауыстырады
=== text
Турнир кестесінде жұптар `[орын, ат]` ретімен сақталған: `[1, "Айша"]`. Іздеуге керісінше керек: `["Айша", 1]`.

`swap(pair)` функциясын жаз. Ол екі элементті [кортеж](week-32.html) алып, орындары ауысқан жаңа кортеж қайтарады:

- жұптың екі элементі екі түрлі тип бола алады, сондықтан екі тип параметрі керек;
- `[number, string]` берілсе, нәтиженің типі - `[string, number]`;
- берілген жұптың өзі өзгермейді.
=== start main.ts
function swap(pair) {
  // осы жерге жаз
}

const winner: [number, string] = [1, "Айша"];
console.log(swap(winner));
=== ref main.ts
function swap<First, Second>(pair: [First, Second]): [Second, First] {
  return [pair[1], pair[0]];
}

const winner: [number, string] = [1, "Айша"];
console.log(swap(winner));
=== types
// [number, string] жұбынан [string, number] шығуы керек
const aoWinner = swap(winner);
type AoWinner = Expect<Equal<typeof aoWinner, [string, number]>>;
// [string, boolean] жұбынан [boolean, string] шығуы керек
const aoOpen = swap(["Кіші зал", true]);
type AoOpen = Expect<Equal<typeof aoOpen, [boolean, string]>>;
// Үш элементті массив жұп емес: қате болып шығуы керек
// @ts-expect-error
swap([1, "Айша", 340]);
=== tests
- Орын мен ат ауысты :: eq(swap([1, "Айша"]), ["Айша", 1])
- Басқа жұпта да солай :: eq(swap(["Кіші зал", true]), [true, "Кіші зал"])
- Берілген жұп өзгермейді :: { const pair = [2, "Тимур"]; swap(pair); return eq(pair, [2, "Тимур"]); }
=== hints
- Екі тип параметрі үтірмен бөлінеді: `<First, Second>`.
- Параметрдің типі - `[First, Second]` кортежі. Нәтижеде олар қай ретпен тұрады?
- Басы: `function swap<First, Second>(pair: [First, Second]): [Second, First] {`, ішінде `pair[1]` мен `pair[0]` тұрған жаңа массив қайтар.
=== after
`return pair.reverse()` деп жазсаң, екі қате болар еді: берілген жұптың өзі өзгереді, ал типте қай элемент қай жерде тұрғаны жоғалады. Кортеж типі ретті есте сақтайды.
:::

:::task rows
@ level: 2
@ type: fix
@ title: Альбомда атау жоқ
=== text
Альбом суреттерді екі-екіден қатарға бөліп шығарады, бірақ атаулардың орны бос тұр. TypeScript үндемейді: `rows` функциясынан кейін элементтің типі жоғалып кеткен.

1. `rows` функциясын дженерик қылып қайта жаз, `any` қалмасын. Бөлу жолы дұрыс, оны өзгертпе.
2. Сонда TypeScript қателескен жерді өзі көрсетеді. Соны түзет.

Дұрысталған код мынаны шығарады:

```text
Таң | Көл
Асу | Көпір
Отбасы
```
=== start main.ts
type Photo = { title: string; file: string };

const photos: Photo[] = [
  { title: "Таң", file: "1.jpg" },
  { title: "Көл", file: "2.jpg" },
  { title: "Асу", file: "3.jpg" },
  { title: "Көпір", file: "4.jpg" },
  { title: "Отбасы", file: "5.jpg" },
];

// Тізімді әрқайсысында size элемент бар қатарларға бөледі
function rows(items: any[], size: number): any[][] {
  const result: any[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

for (const row of rows(photos, 2)) {
  console.log(row.map((photo) => photo.titel).join(" | "));
}
=== ref main.ts
type Photo = { title: string; file: string };

const photos: Photo[] = [
  { title: "Таң", file: "1.jpg" },
  { title: "Көл", file: "2.jpg" },
  { title: "Асу", file: "3.jpg" },
  { title: "Көпір", file: "4.jpg" },
  { title: "Отбасы", file: "5.jpg" },
];

// Тізімді әрқайсысында size элемент бар қатарларға бөледі
function rows<Item>(items: Item[], size: number): Item[][] {
  const result: Item[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

for (const row of rows(photos, 2)) {
  console.log(row.map((photo) => photo.title).join(" | "));
}
=== types
// Суреттер тізімінен суреттер қатарлары шығуы керек: Photo[][]
const aoPhotos = rows(photos, 2);
type AoPhotos = Expect<Equal<typeof aoPhotos, Photo[][]>>;
// Сандар тізімінен number[][] шығуы керек
const aoNumbers = rows([1, 2, 3], 2);
type AoNumbers = Expect<Equal<typeof aoNumbers, number[][]>>;
=== tests
- Үш қатарда да атаулар шығады :: eq(logs, ["Таң | Көл", "Асу | Көпір", "Отбасы"])
- Сандарды да бөледі :: eq(rows([1, 2, 3, 4, 5], 3), [[1, 2, 3], [4, 5]])
- Бос тізімнен бірде-бір қатар шықпайды :: eq(rows([], 2), [])
=== hints
- `any` үш жерде тұр: параметрде, нәтижеде және `result` айнымалысында. Үшеуі де бір типті білдіреді.
- Функцияның атынан кейін `<Item>` қос. `any[]` орнына `Item[]`, `any[][]` орнына `Item[][]` жаз.
- Енді TypeScript соңғы жолды көрсетеді: `titel` деген өріс жоқ, `title` бар.
=== after
Қате басынан бері сол жерде тұрған, тек `any` оны жауып тұрды. Функцияны түзеткен соң TypeScript оны бірінші көрсетті. Сондықтан ескі кодтан `any` сөзін алып тастаудың өзі көп қатені табады.
:::

:::task newest
@ level: 2
@ title: Ең жаңасы қайсы
=== text
Галереяға ең жаңа сурет, чатқа ең жаңа хабар керек. Екеуінде де `date` өрісі бар, күн `"2026-08-02"` түрінде жазылған. Мұндай мәтіндерді `>` белгісімен салыстырсаң, кейінгі күн үлкен болып шығады.

`newest(items)` функциясын аяқта:

- күні ең кеш элементті барлық өрісімен қайтарады, `newest(photos)?.file` жолында тип қатесі болмайды;
- екеуінің күні бірдей болса, тізімде бұрын тұрғанын қайтарады;
- бос тізімге `undefined` қайтарады, берілген тізімді өзгертпейді;
- `date` деген мәтін өрісі жоқ тізімді TypeScript қабылдамайды.
=== start main.ts
type Photo = { file: string; date: string };

const photos: Photo[] = [
  { file: "kol.jpg", date: "2026-05-14" },
  { file: "tau.jpg", date: "2026-08-02" },
  { file: "kopir.jpg", date: "2025-11-30" },
];

function newest(items: { date: string }[]): { date: string } | undefined {
  // осы жерге жаз
  return undefined;
}

console.log(newest(photos)?.file);
=== ref main.ts
type Photo = { file: string; date: string };

const photos: Photo[] = [
  { file: "kol.jpg", date: "2026-05-14" },
  { file: "tau.jpg", date: "2026-08-02" },
  { file: "kopir.jpg", date: "2025-11-30" },
];

function newest<Item extends { date: string }>(items: Item[]): Item | undefined {
  let best = items[0];
  for (const item of items) {
    if (item.date > best.date) best = item;
  }
  return best;
}

console.log(newest(photos)?.file);
=== types
// Нәтиже суреттің барлық өрісін сақтауы керек
const aoPhoto = newest(photos);
type AoPhoto = Expect<Equal<typeof aoPhoto, Photo | undefined>>;
// Басқа тізім де жарайды: date өрісі бар болса болды
const aoMessage = newest([{ text: "Сәлем", date: "2026-08-02" }])?.text;
type AoMessage = Expect<Equal<typeof aoMessage, string | undefined>>;
// date өрісі жоқ тізім қате болып шығуы керек
// @ts-expect-error
newest([{ file: "tau.jpg" }]);
// Күні сан болса да, қате шығуы керек
// @ts-expect-error
newest([{ file: "tau.jpg", date: 2026 }]);
=== tests
- Ең жаңа сурет табылды :: newest(photos)?.file === "tau.jpg"
- Ең жаңасы бірінші тұрса да табылады :: newest([{ id: 1, date: "2026-09-10" }, { id: 2, date: "2026-09-09" }])?.id === 1
- Ең жаңасы соңында тұрса да табылады :: newest([{ id: 1, date: "2025-12-31" }, { id: 2, date: "2026-01-01" }])?.id === 2
- Күні бірдей болса, бұрын тұрғаны қайтады :: newest([{ id: 1, date: "2026-03-01" }, { id: 2, date: "2026-03-01" }])?.id === 1
- Бос тізімге `undefined` :: newest([]) === undefined
- Берілген тізім өзгермейді :: { const list = [{ date: "2026-01-02" }, { date: "2026-01-05" }, { date: "2026-01-03" }]; const copy = structuredClone(list); newest(list); return eq(list, copy); }
=== hints
- Қазір нәтиженің типінде `date` ғана бар, сондықтан `file` көрінбейді. Элементтің типін сақтайтын тип параметрі керек, бірақ оған талап та қойылады.
- Талап `extends` сөзінен кейін жазылады: `<Item extends { date: string }>`. Есептеу жолы `cheapest` функциясына ұқсас.
- Басы: `function newest<Item extends { date: string }>(items: Item[]): Item | undefined {`. Циклде `item.date > best.date` болса, `best` мәнін ауыстыр.
=== after
Бос тізімде `items[0]` мәні - `undefined`, цикл бір рет те айналмайды, сондықтан жауап өзі дұрыс шығады. `>` орнына `>=` қойсаң, күні бірдей екеудің соңғысы қайтар еді.
:::

:::task choices
@ level: 2
@ title: Сүзгі өзі толады
@ kind: ts
@ view: page
@ height: 260
=== text
Концерттер бетінде «Қала» және «Жыл» деген екі сүзгі бар. Олардың нұсқаларын қолмен жазбаймыз, деректің өзінен аламыз.

`choices(items, key)` функциясын жаз. Ол берілген өрістің мәндерін жинайды:

- бір мән екі рет тұрмайды, мәндер тізімде алғаш кездескен ретімен тұрады;
- `choices(concerts, "city")` типі - `string[]`, ал `choices(concerts, "year")` типі - `number[]`;
- `"town"` сияқты жоқ өрісті TypeScript қабылдамайды;
- функция концерттен басқа тізімге де жарайды.
=== start main.ts
export type Concert = { title: string; city: string; year: number };

export const concerts: Concert[] = [
  { title: "Дала үні", city: "Тараз", year: 2026 },
  { title: "Қысқы кеш", city: "Орал", year: 2025 },
  { title: "Домбыра түні", city: "Тараз", year: 2025 },
  { title: "Жас дауыстар", city: "Семей", year: 2026 },
];

export function choices(items: Concert[], key: string): string[] {
  // осы жерге жаз
  return [];
}
=== ref main.ts
export type Concert = { title: string; city: string; year: number };

export const concerts: Concert[] = [
  { title: "Дала үні", city: "Тараз", year: 2026 },
  { title: "Қысқы кеш", city: "Орал", year: 2025 },
  { title: "Домбыра түні", city: "Тараз", year: 2025 },
  { title: "Жас дауыстар", city: "Семей", year: 2026 },
];

export function choices<Item, Key extends keyof Item>(items: Item[], key: Key): Item[Key][] {
  return [...new Set(items.map((item) => item[key]))];
}
=== ro show.js
// Дайын файл: екі сүзгіні толтырып, таңдалғанына сай концерттерді көрсетеді
import { concerts, choices } from "./main.ts";

const selects = [...document.querySelectorAll("select")];

function fits(concert) {
  return selects.every((s) => s.value === "" || String(concert[s.name]) === s.value);
}

function draw() {
  const rows = concerts.filter(fits).map((concert) => {
    const row = document.createElement("li");
    row.textContent = `${concert.title}: ${concert.city}, ${concert.year}`;
    return row;
  });
  document.querySelector("#list").replaceChildren(...rows);
}

for (const select of selects) {
  for (const value of choices(concerts, select.name)) select.add(new Option(value, value));
  select.addEventListener("change", draw);
}

draw();
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="show.js"></script>
<h2>Концерттер</h2>
<label>Қала <select name="city"><option value="">Бәрі</option></select></label>
<label>Жыл <select name="year"><option value="">Бәрі</option></select></label>
<ul id="list"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: inline-block; margin-right: 14px; }
select { min-height: 44px; font: inherit; }
li { margin: 6px 0; }
=== types
// Қалалар - string[]
const aoCity = choices(concerts, "city");
type AoCity = Expect<Equal<typeof aoCity, string[]>>;
// Жылдар - number[]
const aoYear = choices(concerts, "year");
type AoYear = Expect<Equal<typeof aoYear, number[]>>;
// Жоқ өрістің аты қате болып шығуы керек
// @ts-expect-error
choices(concerts, "town");
// Басқа тізімге де жарауы керек
const aoOpen = choices([{ hall: "Кіші зал", open: true }], "open");
type AoOpen = Expect<Equal<typeof aoOpen, boolean[]>>;
=== tests
- Қалалар қайталанбайды :: eq(choices(concerts, "city"), ["Тараз", "Орал", "Семей"])
- Жылдар кездескен ретімен тұр :: eq(choices(concerts, "year"), [2026, 2025])
- Басқа тізімге де жарайды :: eq(choices([{ size: "M" }, { size: "S" }, { size: "M" }], "size"), ["M", "S"])
- Берілген тізім өзгермейді :: { const list = [{ size: "M" }, { size: "M" }]; choices(list, "size"); return eq(list, [{ size: "M" }, { size: "M" }]); }
- «Қала» сүзгісі жұмыс істейді :: { await select($("select[name=city]"), "Тараз"); return $$("#list li").length === 2; }
=== hints
- Екі тип параметрі керек: бірі - элемент, екіншісі - өрістің аты. Сабақтағы `column` функциясын қара.
- `Key extends keyof Item` жоқ өрісті өткізбейді, нәтиженің типі - `Item[Key][]`. Қайталанған мәндерді `Set` алып тастайды.
- Басы: `export function choices<Item, Key extends keyof Item>(items: Item[], key: Key): Item[Key][] {`. Ішінде `items.map((item) => item[key])` нәтижесінен `new Set(…)` жасап, `[...]` ішіне жай.
=== after
Жаңа концерт қоссаң, сүзгі өзі толығады. `Key` параметрі болмаса, нәтиже `(string | number)[]` болып, әр мәнді қолданбас бұрын тексеруге тура келер еді.
:::

:::task groups
@ level: 2
@ title: Үйірме бойынша, сынып бойынша
=== text
Үйірмеге жазылғандардың тізімі бар. Бірде оны үйірме бойынша, бірде сынып бойынша топтау керек.

`groupBy(items, keyOf)` функциясын жаз. Екінші аргументі - функция: бір элементті алып, оның қай топқа жататынын айтады. Нәтижесі - `Map`: кілті - топтың аты, мәні - сол топтағы элементтердің массиві.

- `groupBy(pupils, (pupil) => pupil.club)` нәтижесінің типі - `Map<string, Pupil[]>`;
- `groupBy(pupils, (pupil) => pupil.grade)` нәтижесінің типі - `Map<number, Pupil[]>`;
- топтар да, олардың ішіндегі элементтер де тізімдегі ретімен тұрады.
=== start main.ts
type Pupil = { name: string; grade: number; club: string };

const pupils: Pupil[] = [
  { name: "Айша", grade: 7, club: "Шахмат" },
  { name: "Тимур", grade: 8, club: "Робототехника" },
  { name: "Мадина", grade: 7, club: "Робототехника" },
  { name: "Санжар", grade: 8, club: "Шахмат" },
  { name: "Алуа", grade: 7, club: "Шахмат" },
];

function groupBy(items: unknown[], keyOf: (item: unknown) => unknown): Map<unknown, unknown[]> {
  // осы жерге жаз
  return new Map();
}

for (const [club, list] of groupBy(pupils, (pupil) => pupil.club)) {
  console.log(`${club}: ${list.map((pupil) => pupil.name).join(", ")}`);
}
=== ref main.ts
type Pupil = { name: string; grade: number; club: string };

const pupils: Pupil[] = [
  { name: "Айша", grade: 7, club: "Шахмат" },
  { name: "Тимур", grade: 8, club: "Робототехника" },
  { name: "Мадина", grade: 7, club: "Робототехника" },
  { name: "Санжар", grade: 8, club: "Шахмат" },
  { name: "Алуа", grade: 7, club: "Шахмат" },
];

function groupBy<Item, Key>(items: Item[], keyOf: (item: Item) => Key): Map<Key, Item[]> {
  const groups = new Map<Key, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
}

for (const [club, list] of groupBy(pupils, (pupil) => pupil.club)) {
  console.log(`${club}: ${list.map((pupil) => pupil.name).join(", ")}`);
}
=== types
// Үйірме бойынша: Map<string, Pupil[]>
const aoClubs = groupBy(pupils, (pupil) => pupil.club);
type AoClubs = Expect<Equal<typeof aoClubs, Map<string, Pupil[]>>>;
// Сынып бойынша: Map<number, Pupil[]>
const aoGrades = groupBy(pupils, (pupil) => pupil.grade);
type AoGrades = Expect<Equal<typeof aoGrades, Map<number, Pupil[]>>>;
// Элементтің жоқ өрісі қате болып шығуы керек
// @ts-expect-error
groupBy(pupils, (pupil) => pupil.klub);
=== tests
- Үйірме бойынша екі топ :: eq(logs, ["Шахмат: Айша, Санжар, Алуа", "Робототехника: Тимур, Мадина"])
- Сынып бойынша кілттері - сан :: eq([...groupBy(pupils, (p) => p.grade)].map(([key, list]) => [key, list.map((p) => p.name)]), [[7, ["Айша", "Мадина", "Алуа"]], [8, ["Тимур", "Санжар"]]])
- Кілт есептеліп те шығады :: eq([...groupBy([4, 7, 10, 3], (n) => (n % 2 === 0 ? "жұп" : "тақ"))], [["жұп", [4, 10]], ["тақ", [7, 3]]])
- Бос тізімнен бос `Map` :: { const r = groupBy([], (x) => x); return (r instanceof Map && r.size === 0) || "Бос тізімге бос Map қайтуы керек"; }
=== hints
- Екі тип параметрі: `Item` - тізімнің элементі, `Key` - `keyOf` функциясы қайтаратын кілт. Екеуі де параметрлерден табылады.
- Нәтиженің типі - `Map<Key, Item[]>`. Циклде кілтті тап, ондай топ бар болса, соған қос, жоқ болса, жаңа массив бастап кет.
- Басы: `function groupBy<Item, Key>(items: Item[], keyOf: (item: Item) => Key): Map<Key, Item[]> {`. Бос қойма: `const groups = new Map<Key, Item[]>();`.
=== after
Шақырғанда бірде-бір тип жазбадың: `Item` бірінші аргументтен, `Key` екіншісінен табылды. JavaScript-те дәл осы жұмысты істейтін дайын `Map.groupBy(items, keyOf)` бар, енді оның типін де оқи аласың.
:::

:::task pages
@ level: 3
@ title: Ұзын тізімді беттерге бөлу
@ kind: ts
@ view: page
@ height: 330
=== text
Кітаптар тізімі ұзын, экранға бірден бәрі сыймайды. Сол код әндер тізіміне де керек. `Page<Item>` типі мен `getPage(items, page, size)` функциясын жаз: `page` - сұралған бет, 1-ден басталады, `size` - бір беттегі элемент саны.

`Page<Item>` үш өрістен тұрады:

| Өрісі | Не тұрады |
|---|---|
| `items` | осы беттегі элементтер |
| `page` | көрсетіліп тұрған беттің нөмірі |
| `pages` | барлығы неше бет, бос тізімде де 1 |

Сұралған бет 1-ден аз болса, бірінші бет, соңғысынан асып кетсе, соңғы бет көрсетіледі. Берілген тізім өзгермейді.
=== start main.ts
export type Page = { items: unknown[]; page: number; pages: number };

export function getPage(items: unknown[], page: number, size: number): Page {
  // осы жерге жаз
  return { items, page: 1, pages: 1 };
}
=== ref main.ts
export type Page<Item> = { items: Item[]; page: number; pages: number };

export function getPage<Item>(items: Item[], page: number, size: number): Page<Item> {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const from = (current - 1) * size;
  return { items: items.slice(from, from + size), page: current, pages };
}
=== ro show.js
// Дайын файл: екі тізімді де getPage() арқылы бөліп көрсетеді
import { getPage } from "./main.ts";

const books = Array.from({ length: 10 }, (_, i) => ({ title: `${i + 1}-кітап` }));
const songs = ["Таң әні", "Көктем", "Жайлау", "Қоңырау", "Толқын"];

function start(id, items, name) {
  const root = document.querySelector(`#${id}`);
  const [back, next] = root.querySelectorAll("button");
  let now = 1;

  function draw(page) {
    const view = getPage(items, page, 4);
    now = view.page;
    root.querySelector("ul").replaceChildren(...view.items.map((item) => {
      const row = document.createElement("li");
      row.textContent = name(item);
      return row;
    }));
    root.querySelector("span").textContent = `${view.page} / ${view.pages}`;
  }

  back.addEventListener("click", () => draw(now - 1));
  next.addEventListener("click", () => draw(now + 1));
  draw(1);
}

start("books", books, (book) => book.title);
start("songs", songs, (song) => song);
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="show.js"></script>
<section id="books">
  <h2>Кітаптар</h2>
  <ul></ul>
  <button type="button">Артқа</button>
  <span role="status"></span>
  <button type="button">Алға</button>
</section>
<section id="songs">
  <h2>Әндер</h2>
  <ul></ul>
  <button type="button">Артқа</button>
  <span role="status"></span>
  <button type="button">Алға</button>
</section>
=== ro style.css
body { display: flex; flex-wrap: wrap; gap: 28px; font-family: system-ui, sans-serif; }
h2 { margin: 0 0 8px; font-size: 1.1rem; }
ul { min-height: 6.4em; margin: 0 0 10px; padding-left: 1.2em; }
button { min-height: 44px; padding: 0 14px; font: inherit; }
=== types
// Page<string> ішінде мәтіндер массиві мен екі сан болуы керек
type AoShape = Expect<Equal<Page<string>, { items: string[]; page: number; pages: number }>>;
// Мәтіндер берілсе, Page<string> қайтуы керек
const aoWords = getPage(["таң", "көл"], 1, 1);
type AoWords = Expect<Equal<typeof aoWords, Page<string>>>;
// Объектілер берілсе, өрістері сақталуы керек
const aoTitle = getPage([{ title: "Асу" }], 1, 1).items[0].title;
type AoTitle = Expect<Equal<typeof aoTitle, string>>;
=== tests
- Бірінші бет :: eq(getPage([1, 2, 3, 4, 5], 1, 2), { items: [1, 2], page: 1, pages: 3 })
- Соңғы бет толмай қалуы мүмкін :: eq(getPage([1, 2, 3, 4, 5], 3, 2), { items: [5], page: 3, pages: 3 })
- Тізім дәл бөлінсе, артық бос бет болмайды :: eq(getPage([1, 2, 3, 4], 2, 2), { items: [3, 4], page: 2, pages: 2 })
- Соңғысынан асса, соңғы бет :: eq(getPage([1, 2, 3, 4, 5], 9, 2), { items: [5], page: 3, pages: 3 })
- 1-ден аз болса, бірінші бет :: eq(getPage([1, 2, 3], -4, 2), { items: [1, 2], page: 1, pages: 2 })
- Бос тізім де бір бет :: eq(getPage([], 1, 4), { items: [], page: 1, pages: 1 })
- Берілген тізім өзгермейді :: { const list = [1, 2, 3]; getPage(list, 2, 2); return eq(list, [1, 2, 3]); }
- Беттегі «Алға» батырмасы келесі төртеуін шығарады :: { await click($$("#books button")[1]); return eq($$("#books li").map((x) => text(x)), ["5-кітап", "6-кітап", "7-кітап", "8-кітап"]); }
=== hints
- Типтен баста: `Page` сөзінен кейін `<Item>` қосып, `unknown[]` орнына `Item[]` жаз. Функцияға да сол параметр керек, нәтижесі - `Page<Item>`.
- Беттер санын `Math.ceil(items.length / size)` береді, бос тізімде ол 0 болып кетпесін. Сұралған бетті `Math.max` және `Math.min` арқылы 1 мен `pages` арасына қыс.
- Кесетін жер: `(current - 1) * size` индексінен бастап `size` элемент, мұндағы `current` - қысылған бет. `slice(from, from + size)` бастапқы массивке тимейді.
=== after
Функция кітап пен әннің айырмасын білмейді, ал `getPage(songs, 1, 4).items[0]` типі - `string`. Сол тип дайын `show.js` ішінде де, кейін өзің жазатын React компонентінде де көмектеседі.
:::

:::task store
@ level: 3
@ title: Бір қойма, екі жер
@ kind: ts
@ view: page
@ height: 330
=== text
Дүкен бетінде таңдалған тауарлар екі жерде көрінеді: жоғарыда саны, төменде тізімі. Екеуі де бір қоймадан оқиды, қойма өзгерсе, екеуі де жаңаруы керек.

`createStore(start)` функциясын жаз. Ол үш әдісі бар объект қайтарады:

- `get()` - қазіргі күйді береді, басында ол `start` мәніне тең;
- `set(next)` - күйді ауыстырып, барлық тыңдаушыны жаңа күймен шақырады;
- `subscribe(listener)` - тыңдаушы функцияны тізімге қосып, оны тізімнен шығаратын функция қайтарады.

Күйдің типі `start` мәнінен табылсын: `createStore({ count: 0 })` қоймасына `{ count: "бес" }` салуға болмайды. Әр қойма бөлек, біріне салынған мән екіншісіне өтпейді.
=== start store.ts
export function createStore(start: unknown) {
  // осы жерге жаз
  return {
    get() { return start; },
    set(next: unknown) {},
    subscribe(listener: (state: unknown) => void) { return () => {}; },
  };
}
=== ref store.ts
export function createStore<State>(start: State) {
  let state = start;
  let listeners: ((state: State) => void)[] = [];

  return {
    get(): State {
      return state;
    },
    set(next: State): void {
      state = next;
      for (const listener of listeners) listener(state);
    },
    subscribe(listener: (state: State) => void): () => void {
      listeners.push(listener);
      return () => {
        listeners = listeners.filter((item) => item !== listener);
      };
    },
  };
}
=== ro show.js
// Дайын файл: таңдалғандарды қоймада сақтайды, қойма өзгерсе, екі жерді қайта салады
import { createStore } from "./store.ts";

const goods = ["Жылы қолғап", "Термос", "Компас"];
const chosen = createStore([]);

for (const name of goods) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  button.addEventListener("click", () => {
    const list = chosen.get();
    const next = list.includes(name) ? list.filter((x) => x !== name) : [...list, name];
    chosen.set(next);
  });
  chosen.subscribe((list) => button.setAttribute("aria-pressed", String(list.includes(name))));
  document.querySelector("#goods").append(button);
}

chosen.subscribe((list) => {
  document.querySelector("#count").textContent = `Таңдалғаны: ${list.length}`;
});

chosen.subscribe((list) => {
  document.querySelector("#list").textContent = list.join(", ") || "Әзірге бос";
});

chosen.set([]);
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="show.js"></script>
<header><h2>Жорыққа не аламыз?</h2><p id="count" role="status">Таңдалғаны: 0</p></header>
<div id="goods"></div>
<footer>Себетте: <strong id="list">Әзірге бос</strong></footer>
=== ro style.css
body { font-family: system-ui, sans-serif; }
header { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
h2 { margin: 0; font-size: 1.15rem; }
#goods { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
button { min-height: 44px; padding: 0 16px; border: 2px solid #6b5a4a; border-radius: 10px; }
button { background: #fff; color: #2b2320; font: inherit; }
button[aria-pressed="true"] { border-color: #2f6b3a; background: #e2f0e4; font-weight: 700; }
footer { padding-top: 12px; border-top: 1px solid #b9ad9a; }
=== types
// get() бастапқы мәннің типін қайтаруы керек
const aoStore = createStore({ count: 0 });
const aoState = aoStore.get();
type AoState = Expect<Equal<typeof aoState, { count: number }>>;
// set() басқа пішінді қабылдамауы керек
// @ts-expect-error
aoStore.set({ count: "бес" });
// Тыңдаушыға күй өз типімен келуі керек
aoStore.subscribe((state) => state.count.toFixed(1));
// Күйдің жоқ өрісі қате болып шығуы керек
// @ts-expect-error
aoStore.subscribe((state) => state.cuont);
// Бос массивтің типін өзіміз бере аламыз
const aoNames = createStore<string[]>([]);
aoNames.set(["Айша"]);
=== tests
- `get()` бастапқы күйді береді :: createStore(5).get() === 5
- `set()` күйді ауыстырады :: { const s = createStore("ашық"); s.set("түнгі"); return s.get() === "түнгі"; }
- Тыңдаушы жаңа күйді алады :: { const s = createStore(0), got = []; s.subscribe((x) => got.push(x)); s.set(3); s.set(8); return eq(got, [3, 8]); }
- Екі тыңдаушы да шақырылады :: { const s = createStore(0), got = []; s.subscribe((x) => got.push("а" + x)); s.subscribe((x) => got.push("ә" + x)); s.set(1); return eq(got, ["а1", "ә1"]); }
- Тыңдаушы шақырылғанда `get()` те жаңа күйді береді :: { const s = createStore(0); let seen; s.subscribe(() => { seen = s.get(); }); s.set(6); return seen === 6; }
- `subscribe()` қайтарған функция тек өз тыңдаушысын өшіреді :: { const s = createStore(0), got = []; const off = s.subscribe((x) => got.push("бірінші " + x)); s.subscribe((x) => got.push("екінші " + x)); s.set(1); off(); s.set(2); return eq(got, ["бірінші 1", "екінші 1", "екінші 2"]); }
- Екі қойма бір-біріне әсер етпейді :: { const a = createStore(1), b = createStore(1), got = []; b.subscribe((x) => got.push(x)); a.set(9); return eq([b.get(), got], [1, []]); }
- Беттің екі жері бірге жаңарады :: { await click($$("#goods button")[1]); await click($$("#goods button")[2]); return eq([text($("#count")), text($("#list"))], ["Таңдалғаны: 2", "Термос, Компас"]); }
=== hints
- Күй мен тыңдаушылар `createStore` ішіндегі айнымалыларда тұрады, үш әдіс соларды [тұйықталу](week-29.html) арқылы көреді. Тип параметрі біреу: күйдің типі.
- `function createStore<State>(start: State)` деп баста. Ішінде `let state = start;` және тыңдаушылар массиві: `let listeners: ((state: State) => void)[] = [];`.
- `set` алдымен `state = next` жасайды, сосын `for (const listener of listeners) listener(state);`. `subscribe` қайтаратын функция: `() => { listeners = listeners.filter((item) => item !== listener); }`.
=== after
Осы жиырма шақты жол - көп қосымшадағы күй қоймасының негізі. `State` бір рет табылды да, үш әдіске де жетті: `set` қате пішінді өткізбейді, тыңдаушының ішінде өріс аттары тексеріледі. React кезеңінде күйдің дәл осылай «жазылушыларға» таралатынын көресің.
:::

:::quiz
1. `function first(items: any[]): any` функциясына `Runner[]` бердің. Қайтқан мәннен `Runner` типінде жоқ `tme` өрісін оқысаң, не болады?
a) TypeScript ондай өріс жоқ екенін айтады
b) Код `TypeError` беріп тоқтайды
c) TypeScript үндемейді, `undefined` шығады !
d) TypeScript өрісті `time` деп өзі түзетеді
> `any` қайтқан мәнге кез келген өрісті оқуға болады, сондықтан хабар шықпайды. `TypeError` тек `undefined` не `null` мәнінің өрісін оқығанда шығады, ал мұнда объект бар, өріс қана жоқ.

2. `function pick<Item>(items: Item[]): Item` жолын қалай оқимыз?
a) Тек аты `Item` болатын типті қабылдайды
b) Қандай массив берсең де, сол массив элементінің типін қайтарады !
c) Кез келген мәнді қабылдап, `any` қайтарады
d) Массив қабылдап, сондай массив қайтарады
> `Item` - орын ұстап тұрған ат, оның орнына берілген массив элементінің типі қойылады. Соңғы `Item` жанында `[]` жоқ, демек массив емес, бір элемент қайтады.

3. `seats` айнымалысының типі қандай?
```ts
function wrap<Item>(item: Item): Item[] {
  return [item];
}

const seats = wrap([4, 7]);
```
a) `number`
b) `number[]`
c) `any[]`
d) `number[][]` !
> `Item` орнына берілген мәннің типі бүтіндей қойылады, ол - `number[]`. Нәтиже `Item[]` болғандықтан, тағы бір `[]` қосылады. `number[]` деп жауап берсе, сол қосымша қабат ұмыт қалады.

4. Қай жолда TypeScript типті өзі таба алмайды, оны сен жазуың керек?
a) `const visits = new Map();` !
b) `const colors = ["қызыл", "көк"];`
c) `const winner = first(runners);`
d) `const cheap = cheapest(tickets);`
> Бос `Map` ішінде қарайтын мән жоқ, сондықтан типі `Map<any, any>` болып қалады. Дұрысы: `new Map<string, number>()`. Қалған үшеуінде тип мәннен не аргументтен көрініп тұр.

5. `function longest<Item extends { length: number }>(items: Item[]): Item` қай шақыруды қабылдамайды?
a) `longest(["тау", "көпір"])`
b) `longest([[1, 2], [3]])`
c) `longest([3, 12, 7])` !
d) `longest([{ length: 5, name: "арқан" }])`
> Санда `length` өрісі жоқ. Шектеу типтің атына емес, өрісіне қарайды: мәтінде де, массивте де, соңғы объектіде де `length` деген сан бар.

6. `type Book = { title: string; pages: number };` берілген. `keyof Book` деген не?
a) `"title" | "pages"` !
b) `string | number`
c) `["title", "pages"]`
d) `{ title: string }`
> `keyof` өрістердің аттарын береді, мәндерінің типін емес. `string | number` болса, ол `Book[keyof Book]` деп жазылар еді. Массив те емес: бұл - тип, мән емес.

7. `read<Book>(text)` деген шақыру неге тексеру бола алмайды?
```ts
function read<Data>(text: string): Data {
  return JSON.parse(text);
}
```
a) `JSON.parse` кез келген мәтінге `null` қайтарады
b) `Data` тек нәтижеде тұр, оны ешкім мәнмен салыстырмайды !
c) Функцияда `extends` жоқ, сондықтан код іске қосылмайды
d) `text` параметрінің типі дженерик емес
> Тип параметрі параметр мен нәтижені байланыстырғанда ғана пайдалы. Мұнда ол - сенің уәдең. `extends` қоссаң да, `JSON.parse` не қайтарғанын TypeScript көрмейді.

8. `function count<Item>(items: Item[]): number` функциясы тізімнің ұзындығын қайтарады. `<Item>` керек пе?
a) Иә, онсыз функция тек сандар массивін қабылдайды
b) Иә, онсыз нәтиженің типі `any` болып қалады
c) Жоқ, ұзындықты TypeScript алдын ала біледі
d) Жоқ, ол бір-ақ рет кездеседі, `unknown[]` жетеді !
> Нәтиже элементтің типіне байланысты емес, демек байланыстыратын екінші жер жоқ. `items: unknown[]` те кез келген массивті қабылдайды, ал жолы қысқарақ.
:::
