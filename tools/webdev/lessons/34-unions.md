---
stage: ts
title: Union және тарылту
lead: Тапсырыс бірде төлем күтеді, бірде жолда, бірде жеткізілген: әр күйінде дерегі басқа. Осы сабақта ондай мәннің типін дәл сипаттайсың, ал ұмытылған күйді TypeScript-тің өзіне таптырасың.
time: 80
goals:
- Мәннің бірнеше нұсқасын бір типпен сипаттау
- Шарттан кейін тип қалай тарылатынын жол-жолымен айту
- Мән жоқ па, әлде нөл ме - екеуін шатастырмай тексеру
- Әр күйдің өзіне ғана тиесілі дерегі бар тип құру
- Ұмытылған күйді `never` арқылы табу
terms:
- union типі | union type | Мәннің бірнеше мүмкін түрін «не» деп оқылатын тік сызықпен тізген жазу, мысалы «мәтін не сан».
- литерал тип | literal type | Жалғыз ғана нақты мәнге рұқсат беретін жазу, мысалы `"done"` не `5`.
- типті тарылту | type narrowing | Шарт тексерілген соң мүмкін түрлердің азаюы: TypeScript мәннің дәл не екенін біледі.
- белгі өріс | discriminant | Әр нұсқада бар, бірақ мәні әрқайсысында бөлек қасиет. Объектінің қай түрі екенін сол айтады.
- белгісі бар union | discriminated union | Әр нұсқасының өз дерегі бар, ал қайсысы екенін ортақ бір қасиеті көрсететін объектілер типі.
- толық қамту | exhaustive check | Бірде-бір күй ұмытылмағанын тексеру: ұмытылса, қате код іске қосылмай тұрып шығады.
recap:
- `A | B` - «не A, не B». Тексермей тұрып екеуінде де бар әрекетті ғана істей аласың.
- Рұқсат етілген сөздерді `"new" | "sent"` деп тізсең, жаңсақ жазылған сөз бірден қате болып шығады.
- `typeof`, `===`, `in`, `Array.isArray` сияқты кәдімгі шарттан кейін TypeScript типті өзі тарылтады.
- Мән болмауы мүмкін болса, алдымен соны тексер. 0 не бос мәтін де дұрыс мән саналса, шартты `!== null` деп дәл жаз.
- Әр күйге өз объектісін, бәріне ортақ белгі өрісін бер. Сонда қисынсыз күйді жазу мүмкін болмайды.
- `default` ішіндегі `const rest: never = order;` жолы ұмытылған күйді атымен айтады.
- Код орындалғанда типтер жоқ. Серверден бейтаныс күй келсе, оны `default` тармағы ұстайды.
---
## Күйіне қарай сөйлейтін карточка {#card}

Тапсырыс бірде төлем күтеді, бірде жолда, бірде жеткізілген. Мына карточка үшеуін де көрсете алады. «Келесі күй» батырмасын бірнеше рет бас.

:::live card
@ kind: ts
@ view: page
@ note: Екінші тапсырыстан `minutes: 25` өрісін өшіріп, іске қос. TypeScript қай жерде не жетіспейтінін айтады.
=== order.ts
type Order =
  | { status: "new"; total: number }
  | { status: "sent"; courier: string; minutes: number }
  | { status: "done"; time: string };

export const orders: Order[] = [
  { status: "new", total: 4500 },
  { status: "sent", courier: "Тимур", minutes: 25 },
  { status: "done", time: "18:40" },
];

export function describe(order: Order): string {
  switch (order.status) {
    case "new":
      return `Төлем күтіп тұр: ${order.total} ₸`;
    case "sent":
      return `${order.courier} ${order.minutes} минутта жетеді`;
    case "done":
      return `Тапсырылған уақыты: ${order.time}`;
  }
}
=== show.js
// Дайын файл: кезекті тапсырысты карточкаға шығарады
import { orders, describe } from "./order.ts";

const text = document.querySelector("#text");
const steps = document.querySelectorAll("#steps li");
let now = 0;

function draw() {
  text.textContent = describe(orders[now]);
  steps.forEach((step, i) => step.classList.toggle("on", i <= now));
}

document.querySelector("button").addEventListener("click", () => {
  now = (now + 1) % orders.length;
  draw();
});

draw();
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="show.js"></script>
<article class="card">
  <h2>№318 тапсырыс</h2>
  <ol id="steps">
    <li>Төлем</li>
    <li>Жолда</li>
    <li>Жеткізілді</li>
  </ol>
  <p id="text" aria-live="polite"></p>
  <button type="button">Келесі күй</button>
</article>
=== style.css
body { font-family: system-ui, sans-serif; }
.card { max-width: 340px; padding: 16px 18px; border-radius: 14px; }
.card { background: #faf3e6; color: #2b2320; }
.card h2 { margin: 0 0 12px; font-size: 1.1rem; }
#steps { display: flex; gap: 6px; margin: 0; padding: 0; list-style: none; }
#steps li { flex: 1; padding-top: 6px; border-top: 5px solid #d8cdb8; font-size: 0.9rem; }
#steps .on { border-color: #2f6b3a; font-weight: 700; }
#text { min-height: 1.4em; font-size: 1.05rem; }
button { min-height: 44px; padding: 0 18px; font: inherit; }
:::

`Order` типі үш бөліктен тұрады, олардың арасында `|` белгісі бар. Оны «не» деп оқы: тапсырыс - не бірінші, не екінші, не үшінші түрдегі объект. Мұндай типті **union типі** (union type) дейді.

Әр күйдің дерегі бөлек. Жолдағы тапсырыста жеткізуші мен минут бар, ал жеткізілгенінде олардың керегі жоқ, орнына уақыт тұр.

Енді `describe` ішіне қара. `case "sent"` жолынан кейін `order.courier` деп жазуға болады, ал `case "done"` жолынан кейін болмайды. TypeScript әр жолда тапсырыстың қай түрі тұрғанын біліп отыр. Қалай білетінін түсіну үшін бір ғана сөзден бастайық.

## Тек осы сөздер {#literal}

Тапсырыстың күйі - үш сөздің бірі. Оны `string` деп сипаттасақ, мынадай қате үнсіз өтіп кетеді:

:::live typo
@ note: Екінші жолда сары шам жануы керек еді. `status: string` орнына `status: Status` деп жаз: қате енді қай жолда көрінеді?
=== main.ts
type Status = "new" | "sent" | "done";

function light(status: string): string {
  if (status === "done") return "жасыл шам";
  if (status === "sent") return "сары шам";
  return "қызыл шам";
}

console.log(light("done"));
console.log(light("Sent"));
:::

`string` кез келген мәтінді қабылдайды, оған `"Sent"` те, `"бірдеңе"` де жарайды. `Status` үш-ақ сөзді біледі: бас әріппен жазылған `"Sent"` олардың ішінде жоқ, TypeScript соны бірден айтады.

Типтің орнында тұрған `"sent"` - **литерал тип** (literal type): оған жалғыз мән, дәл осы мәтін ғана сай. Санды да, кең типті де араластыра аласың:

```ts
type Grade = 2 | 3 | 4 | 5;
type ShirtSize = "S" | "M" | "L" | number;
```

`ShirtSize` - не үш әріптің бірі, не 46 сияқты сан. Редактор бұл тізімді де пайдаланады: `light("")` деп жазып, меңзерді тырнақшаның ішіне қойсаң, рұқсат етілген сөздерді өзі ұсынады.

Енді керісінше жағдай: сөз дұрыс, ал TypeScript бәрібір разы емес.

:::predict widen
@ q: `"sent"` сөзі қатесіз жазылған. Консольдің басына не шығады?
=== main.ts
type Status = "new" | "sent" | "done";

function light(status: Status): string {
  return status === "done" ? "жасыл шам" : "сары шам";
}

const parcel = { status: "sent", city: "Орал" };
console.log(light(parcel.status));
=== options
* сары шам
* TS2322 Type '"sent"' is not assignable to type 'Status'.
*! TS2345 Argument of type 'string' is not assignable to parameter of type 'Status'.
* TS2339 Property 'status' does not exist on type 'string'.
=== why
`const` объектінің өзін бекітеді, ал `status` өрісін кейін өзгертуге болады. Сондықтан TypeScript оның типін `"sent"` емес, кең `string` деп алды. Ал `string` ішінде `light` білмейтін сөздер де бар.
:::

:::warn
Объектіні типсіз жариялап, өрісін литерал тип күткен жерге беру. Типін бірден жаз, сонда `"sent"` сөзі сол жердің өзінде тексеріледі:

```ts
type Parcel = { status: Status; city: string };
const parcel: Parcel = { status: "sent", city: "Орал" };
```
:::

## Тарылту {#narrow}

Дүкеннің ескі бағдарламасы тапсырысты санмен нөмірлеген: 125. Жаңасы мәтін қолданады, оны адам қолмен де тереді, сондықтан `" a-0126 "` сияқты артық бос орын мен кіші әріп кездеседі. Екеуін бір түрге келтіру керек.

:::live code
@ note: Соңғы `return` жолын `if` блогының алдына көшіріп, іске қос. Хабарда `id` мәнінің типі қалай жазылған?
=== main.ts
type OrderId = string | number;

function orderCode(id: OrderId): string {
  if (typeof id === "number") {
    return `A-${String(id).padStart(4, "0")}`;
  }
  return id.trim().toUpperCase();
}

console.log(orderCode(125));
console.log(orderCode(" a-0126 "));
:::

`padStart(4, "0")` мәтіннің алдына нөл қосып, ұзындығын төртке жеткізеді. `trim` тек мәтінде бар, ал `id` сан болуы да мүмкін. Сондықтан оны шақырмай тұрып тексеру керек.

`typeof id === "number"` - [бұрыннан таныс](week-17.html) JavaScript шарты. TypeScript оны оқып, одан кейінгі әр жолдағы типті қайта есептейді:

```ts
function orderCode(id: OrderId): string {
  // id: string | number
  if (typeof id === "number") {
    // id: number
    return …;
  }
  // id: string
  return …;
}
```

Бірінші `return` сандардың бәрін алып кетті, төменгі жолға мәтін ғана жетеді. Мүмкін түрлердің осылай азаюын **типті тарылту** (type narrowing) дейді.

Қандай union болса, соған сай тексеру бар:

| Union | Тексеру |
|---|---|
| `number | string` | `typeof id === "number"` |
| `"new" | "sent" | "done"` | `status === "done"` |
| `string | string[]` | `Array.isArray(names)` |
| `{ phone: string } | { email: string }` | `"phone" in contact` |

Соңғы екеуі жаңа. `Array.isArray(names)` «бұл массив пе?» деп сұрайды, `typeof` массивті кәдімгі объектіден ажырата алмайды. `in` белгісі «объектіде осындай атпен өріс бар ма?» деп сұрайды.

:::predict key
@ q: Мұғалім байланысқа поштасын қалдырды. Консольге не шығады?
=== main.ts
type Contact = { phone: string } | { email: string };

const teacher: Contact = { email: "dana@example.com" };

console.log("phone" in teacher ? "қоңырау шал" : "хат жаз");
console.log("dana@example.com" in teacher);
=== options
* қоңырау шал\nfalse
* хат жаз\ntrue
*! хат жаз\nfalse
* қоңырау шал\ntrue
=== why
`in` өрістің атын іздейді, мәнін емес. Объектіде `email` деген ат бар, `phone` жоқ. Екінші жолда поштаның өзін сұрадық, ал ол - ат емес, `email` өрісінің мәні.
:::

## Жоқ па, әлде нөл ме {#null}

Мектеп чемпионаты. 7Ә командасы ұтылып, 0 ұпай алды. 7Б әлі ойнаған жоқ, оның ұпайы - `null`. TypeScript бұл кодтан қате таппады:

:::live score
@ note: 7Ә ойнаған, ал кестеде керісінше жазылып тұр. `if (points)` орнына `if (points !== null)` деп жаз.
=== main.ts
type Team = { name: string; points: number | null };

const teams: Team[] = [
  { name: "7А", points: 3 },
  { name: "7Ә", points: 0 },
  { name: "7Б", points: null },
];

function show(points: number | null): string {
  if (points) return `${points} ұпай`;
  return "әлі ойнаған жоқ";
}

for (const team of teams) {
  console.log(`${team.name}: ${show(team.points)}`);
}
:::

0 - жалғанға тең мән, сондықтан `if (points)` оны `null`-мен бірге сүзіп тастайды. Бұл қатені TypeScript тоқтатпайды, бірақ тип оны көрсетіп тұр. Екі шарттан кейін қалған типті салыстыр:

```ts
if (points) return `${points} ұпай`;
// points: number | null      сан да өтіп кетуі мүмкін
```

```ts
if (points !== null) return `${points} ұпай`;
// points: null               тек ойнамаған команда қалды
```

Меңзерді аттың үстіне апарсаң, редактор сол жердегі типті көрсетеді. Күткенің `null`, ал шыққаны `number | null` болса, шартың ойыңнан кеңірек не тарырақ жазылған.

Мән жоқ болып шығатын жерлер саған бұрыннан таныс, олардың нәтижесі де union:

| Шақыру | Ештеңе таппаса |
|---|---|
| `teams.find(…)`, `order?.city` | `undefined` |
| `document.querySelector(…)`, `localStorage.getItem(…)` | `null` |

:::note
Массивтен `null` мәндерін сүзіп тастағанда да тип тарылады: `[14, null, 26].filter((cm) => cm !== null)` нәтижесінің типі - `number[]`.
:::

## Сегіз экранның үшеуі ғана рас {#state}

Серверден кітап сұраған бетте үш жағдай болады: жауап күтіліп тұр, қате шықты, кітаптар келді. Бірінші ойға келетіні - бәрін бір объектіге салу. Мына код сондай типке сай жауаптардың барлық түрін құрастырып, әрқайсысын кішкентай экран қылып салады.

:::live screens
@ kind: ts
@ view: page
@ note: Шын бетте болмайтын экрандарды бас, олар сызылады. Нешеуі қалды?
=== main.ts
import { draw } from "./page.js";

type Answer = { loading: boolean; error?: string; books?: string[] };

const screens: Answer[] = [];

for (const loading of [true, false]) {
  for (const error of ["Сервер қатесі", undefined]) {
    for (const books of [["Дала ертегілері", "Шахмат дәптері"], undefined]) {
      screens.push({ loading, error, books });
    }
  }
}

draw(screens);
=== page.js
// Дайын файл: әр жауаптан шағын экран жасайды, басылғанын сызып қояды
const box = document.querySelector("#screens");
const left = document.querySelector("#left");

const parts = ({ loading, error, books }) => [
  ...(loading ? ["Жүктеліп жатыр…"] : []),
  ...(error ? [error] : []),
  ...(books ? [books.join(", ")] : []),
];

function count(all) {
  const alive = all.filter((x) => x.screen.getAttribute("aria-pressed") === "false");
  const clear = alive.every((x) => x.parts.length < 2);

  if (alive.length === all.length) {
    left.textContent = `Тип рұқсат ететін экран: ${all.length}`;
  } else if (clear && alive.length === 3) {
    left.textContent = "Үшеуі қалды: беттің шын күйлері осы";
  } else if (clear && alive.length === 4) {
    left.textContent = "Төртеуі қалды. Бос экран нені білдіреді? Тип оны айтпайды";
  } else {
    left.textContent = `Қалған экран: ${alive.length}`;
  }
}

export function draw(screens) {
  const all = screens.map((answer) => {
    const screen = document.createElement("button");
    screen.type = "button";
    screen.setAttribute("aria-pressed", "false");
    const texts = parts(answer);
    for (const text of texts.length ? texts : ["(бос экран)"]) {
      const line = document.createElement("span");
      line.textContent = text;
      screen.append(line);
    }
    box.append(screen);
    return { screen, parts: texts };
  });

  for (const { screen } of all) {
    screen.addEventListener("click", () => {
      const off = screen.getAttribute("aria-pressed") === "true";
      screen.setAttribute("aria-pressed", String(!off));
      count(all);
    });
  }
  count(all);
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<p id="left" role="status"></p>
<div id="screens"></div>
=== style.css
body { font-family: system-ui, sans-serif; }
#left { margin: 0 0 10px; font-weight: 700; }
#screens { display: grid; grid-template-columns: repeat(auto-fit, minmax(125px, 1fr)); gap: 10px; }
#screens button {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 118px;
  padding: 10px;
  border: 2px solid #6b5a4a;
  border-top-width: 9px;
  border-radius: 10px;
  background: #faf3e6;
  color: #2b2320;
  font: inherit;
  font-size: 0.85rem;
  text-align: left;
}
#screens button[aria-pressed="true"] {
  background: linear-gradient(to top right, #eee 49%, #8a1f3d 49% 51%, #eee 51%);
  color: #6a6a6a;
  text-decoration: line-through;
}
:::

Әрі күтіп тұр, әрі қате алған, әрі кітап көрсетіп тұр - тип мұндай экранға да рұқсат берді, TypeScript үндемеді. `loading` екі түрлі болады, `error` бар не жоқ, `books` бар не жоқ: 2 · 2 · 2 = 8 тіркес. Тағы бір міндетті емес өріс қоссаң, экран 16 болады.

Union типінде керек үш күйді ғана тізесің, қалғанын жазу мүмкін болмайды:

:::live server
@ kind: ts
@ view: page
@ note: Үш батырманы кезек бас. Сосын кодтағы `view({ state: "loading" })` ішіне `code: 500` қосып, іске қос.
=== main.ts
import { show, onPick } from "./page.js";

type Answer =
  | { state: "loading" }
  | { state: "error"; code: number }
  | { state: "ok"; books: { title: string }[] };

function view(answer: Answer): string {
  if (answer.state === "loading") return "Жүктеліп жатыр…";
  if (answer.state === "error") return `Сервер қатесі: ${answer.code}`;
  if (answer.books.length === 0) return "Сөре бос";
  return answer.books.map((book) => book.title).join(", ");
}

async function load(url: string) {
  show(view({ state: "loading" }));
  const response = await fetch(url);
  if (response.ok) {
    show(view({ state: "ok", books: await response.json() }));
  } else {
    show(view({ state: "error", code: response.status }));
  }
}

onPick(load);
=== page.js
// Дайын файл: мәтінді бетке шығарады, батырма басылса, оның мекенжайын береді
const box = document.querySelector("#box");

export function show(text) {
  box.textContent = text;
}

export function onPick(load) {
  for (const button of document.querySelectorAll("button")) {
    button.addEventListener("click", () => load(button.dataset.url));
  }
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Мектеп сөресі</h2>
<button type="button" data-url="/api/books">Барлығы</button>
<button type="button" data-url="/api/empty">Жаңалары</button>
<button type="button" data-url="/api/error">Мұрағат</button>
<p id="box" role="status">Бөлімді таңда</p>
=== style.css
body { font-family: system-ui, sans-serif; }
h2 { margin: 0 0 12px; }
button { min-height: 44px; margin: 0 4px 6px 0; padding: 0 16px; font: inherit; }
#box { padding: 12px 14px; border-left: 5px solid #8a1f3d; background: #faf3e6; color: #2b2320; }
:::

Әр нұсқада `state` өрісі бар, бірақ мәні әрқайсысында бөлек. Бұл - **белгі өріс** (discriminant): объектінің қай түрі екенін сол айтады. Оны тексерген бойда қалған өрістердің де типі белгілі болады.

Осылай құрылған типтің аты - **белгісі бар union** (discriminated union). Бірінші мысалдағы `Order` та сондай, онда белгі өріс - `status`.

## Ұмытылған күй {#never}

Дүкенде тапсырыстан бас тартуға болатын болды. Типке жаңа нұсқа қосылды, ал `describe` функциясы ұмыт қалды.

:::live forgot
@ error: expected
@ note: Қате хабарынан қай күй ұмытылғанын тап та, оған `case` қос. Мәтінін өзің ойластыр, `order.reason` бар.
=== main.ts
type Order =
  | { status: "new"; total: number }
  | { status: "sent"; minutes: number }
  | { status: "cancelled"; reason: string };

function describe(order: Order): string {
  switch (order.status) {
    case "new":
      return `Төлем күтіп тұр: ${order.total} ₸`;
    case "sent":
      return `${order.minutes} минутта жетеді`;
    default: {
      const rest: never = order;
      return "Белгісіз күй";
    }
  }
}

console.log(describe({ status: "cancelled", reason: "мекенжай қате" }));
:::

Әр `case` өз нұсқасын алып кетеді. Бәрі қаралса, `default` тармағына жететін ештеңе қалмайды. TypeScript мұндай орынға `never` типін береді, ол - бірде-бір мәні жоқ тип.

Мұнда бір күй қаралмай қалып, `default` тармағына жетті. `never` оны қабылдамайды, сондықтан қате шықты, ал хабарында ұмытылған күйдің өзі жазылған. Мұндай тексеруді **толық қамту** (exhaustive check) дейді.

Бірінші мысалда `default` жоқ, бірақ онда да бір `case` өшірсең, қате шығады: мәтін қайтаруы керек функция ештеңе қайтармай қалады. Тек ол хабар қай күй ұмытылғанын айтпайды, ал ештеңе қайтармайтын функцияда мүлде шықпайды. `never` екі жағдайда да дәл жауап береді.

Үлкен бағдарламада тапсырыстың күйін он функция қарауы мүмкін. Типке бір жол қоссаң, TypeScript түзетілетін он жердің тізімін береді.

:::predict unknown
@ q: Сервер типте жоқ күй жіберді. Консольге не шығады?
=== main.ts
type Order = { status: "new" } | { status: "done" };

function label(order: Order): string {
  switch (order.status) {
    case "new":
      return "Қабылданды";
    case "done":
      return "Жеткізілді";
    default: {
      const rest: never = order;
      return "Белгісіз күй";
    }
  }
}

const order: Order = JSON.parse(`{ "status": "lost" }`);
console.log(label(order));
=== options
* Қабылданды
*! Белгісіз күй
* undefined
* TypeError: lost is not defined
=== why
Код іске қосылғанда типтер жоқ, сондықтан JSON ішіндегі бейтаныс күйді ешкім тоқтатпайды. `switch` сай `case` таппай, `default` тармағына түседі. Сол себепті ол жерде де түсінікті жауап қайтар. Сервер дерегін тексеруді [кейінгі сабақта](week-37.html) үйренесің.
:::

:::deep `enum` неге керек болмады
Ескі TypeScript кодынан `enum Status { New, Sent, Done }` деген жазуды кездестіруің мүмкін. Ол да мүмкін мәндерді тізеді, бірақ басқа типтер сияқты өшіп кетпейді: JavaScript-ке қосымша код болып түседі.

Сондықтан типтерді жай ғана алып тастайтын құралдар оны қабылдамайды. Мысалы, Node.js `.ts` файлын өзі іске қосады, бірақ ішінде `enum` болса, қосымша баптаусыз `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` қатесін береді. Литерал типтердің тізімі сол жұмысты артық кодсыз атқарады.
:::

:::task board
@ level: 1
@ title: Вокзалдағы табло
=== text
Вокзал таблосы пойыздың үш күйін ғана біледі. `TrainStatus` типін дәл осы үш мәтіннен құрып, `board(status)` функциясын аяқта:

| `status` | Таблодағы жазу |
|---|---|
| `"on-time"` | `Уақытында` |
| `"late"` | `Кешігеді` |
| `"cancelled"` | `Рейс болмайды` |
=== start main.ts
type TrainStatus = string;

function board(status: TrainStatus): string {
  // осы жерге жаз
  return "";
}

console.log(board("on-time"));
console.log(board("late"));
=== ref main.ts
type TrainStatus = "on-time" | "late" | "cancelled";

function board(status: TrainStatus): string {
  if (status === "on-time") return "Уақытында";
  if (status === "late") return "Кешігеді";
  return "Рейс болмайды";
}

console.log(board("on-time"));
console.log(board("late"));
=== types
// TrainStatus үш мәтіннен тұруы керек: "on-time", "late", "cancelled"
type AoCheck1 = Expect<Equal<TrainStatus, "on-time" | "late" | "cancelled">>;
// Жаңсақ жазылған күй қате болып шығуы керек
// @ts-expect-error
board("lat");
=== tests
- Уақытында келетін пойыз :: board("on-time") === "Уақытында"
- Кешігетін пойыз :: board("late") === "Кешігеді"
- Тоқтатылған рейс :: board("cancelled") === "Рейс болмайды"
=== hints
- Бірінші мысалдағы `Status` типін еске түсір: онда да үш сөз `|` белгісімен бөлінген.
- `string` сөзінің орнына тырнақшаға алынған үш мәтінді жаз. Функцияда `if` пен `return` не `switch` жеткілікті.
- Типі: `type TrainStatus = "on-time" | "late" | "cancelled";`. Функцияның бірінші жолы: `if (status === "on-time") return "Уақытында";`.
=== after
Функцияның соңғы жолында `"cancelled"` тексерілмеген. Алғашқы екі `return` екі күйді алып кетті, соңғы жолға тек біреуі жетеді. Меңзерді сол жердегі `status` сөзіне апарсаң, редактор оның типін көрсетеді.
:::

:::task room
@ level: 1
@ title: Сабақ қай кабинетте
=== text
Сабақ кестесінде орын кейде сан (`204`), кейде атау (`"спорт залы"`) болып жазылған. `where(room)` функциясын жаз:

- сан болса, қабатымен бірге айтады: `where(204)` нәтижесі - `2-қабат, 204-кабинет`. Қабат - нөмірдегі жүздіктер саны;
- мәтін болса, сол мәтіннің өзін қайтарады. `"204"` те мәтін, оған тиіспе.

Параметр мен нәтиженің типін өзің жаз. Функция сан мен мәтіннен басқа ештеңе қабылдамасын.
=== start main.ts
function where(room) {
  // осы жерге жаз
}

console.log(where(204));
console.log(where("спорт залы"));
=== ref main.ts
function where(room: number | string): string {
  if (typeof room === "number") {
    return `${Math.floor(room / 100)}-қабат, ${room}-кабинет`;
  }
  return room;
}

console.log(where(204));
console.log(where("спорт залы"));
=== types
// Сан мен мәтін - екеуі де жарайды
where(118);
where("кітапхана");
// true мәні қате болып шығуы керек
// @ts-expect-error
where(true);
// null мәні қате болып шығуы керек
// @ts-expect-error
where(null);
// Нәтижесі - мәтін
type AoCheck1 = Expect<Equal<ReturnType<typeof where>, string>>;
=== tests
- 204 - екінші қабатта :: where(204) === "2-қабат, 204-кабинет"
- 118 - бірінші қабатта :: where(118) === "1-қабат, 118-кабинет"
- 1002 - оныншы қабатта :: where(1002) === "10-қабат, 1002-кабинет"
- Атауы бар орын өзгермейді :: where("спорт залы") === "спорт залы"
- Мәтін болып жазылған нөмір де өзгермейді :: where("204") === "204"
=== hints
- Екі түрлі мәнге екі түрлі жауап керек. Мәннің түрін қай тексеру ажыратады?
- Параметрдің типі - `number | string`. Функцияның ішінде `typeof room === "number"` шартынан баста.
- Қабатты `Math.floor(room / 100)` береді. `if` ішінде дайын мәтінді, одан кейін `room` мәнінің өзін қайтар.
=== after
Бөлуді `if` блогының сыртына шығарсаң, TypeScript тоқтатады: `room` мәтін болуы мүмкін. JavaScript болса, `"спорт залы" / 100` өрнегінен `NaN` шығарып, «NaN-қабат» деп жаза салар еді.
:::

:::task river
@ level: 2
@ type: fix
@ title: Нөл сантиметр қайда кетті
=== text
Көктемде датчик өзен деңгейін бақылайды. 0 - су қалыпты деңгейде, бұл да дұрыс өлшем. `null` - датчик ол сағатта жауап бермеген.

Қазіргі код екеуін шатастырады, оған қоса бір жерін TypeScript қызылмен сызып тұр. Екі функцияны да түзет:

- `levelText(0)` нәтижесі - `0 см`, ал `датчик жауап бермеді` тек `null` болғанда шығады;
- `average(levels)` тек `null` мәндерін есептен шығарады: `average([0, 14, null, 0, 26])` нәтижесі - 10;
- бірде-бір өлшем болмаса, `average` `null` қайтарады.
=== start main.ts
function levelText(cm: number | null): string {
  if (!cm) return "датчик жауап бермеді";
  return `${cm} см`;
}

function average(levels: (number | null)[]): number | null {
  const known = levels.filter((cm) => cm);
  if (known.length === 0) return null;
  const sum = known.reduce((total, cm) => total + cm, 0);
  return sum / known.length;
}

console.log(levelText(0));
console.log(average([0, 14, null, 0, 26]));
=== ref main.ts
function levelText(cm: number | null): string {
  if (cm === null) return "датчик жауап бермеді";
  return `${cm} см`;
}

function average(levels: (number | null)[]): number | null {
  const known = levels.filter((cm) => cm !== null);
  if (known.length === 0) return null;
  const sum = known.reduce((total, cm) => total + cm, 0);
  return sum / known.length;
}

console.log(levelText(0));
console.log(average([0, 14, null, 0, 26]));
=== tests
- 0 - дұрыс өлшем :: levelText(0) === "0 см"
- Нөл емес өлшем бұрынғыша шығады :: eq([levelText(14), levelText(-6)], ["14 см", "-6 см"])
- `null` - датчиктің үнсіздігі :: levelText(null) === "датчик жауап бермеді"
- Орташа мәнге нөлдер де кіреді :: average([0, 14, null, 0, 26]) === 10
- Су бірнеше сағат қалыпты тұрса, орташасы 0 :: average([0, 0]) === 0
- Өлшем болмаса, `null` :: eq([average([null, null]), average([])], [null, null])
=== hints
- Екі функцияда да бір мағынадағы шарт тұр: «жалған мән бе?» Ал саған «`null` ма?» деген сұрақ керек.
- `!cm` пен `(cm) => cm` нөлді де алып тастайды. Екеуін де `null` мәнімен дәл салыстыр.
- Бірінші функцияда `cm === null`, екіншісінде `levels.filter((cm) => cm !== null)`. Соңғысынан кейін тип қатесі де өзі жоғалады.
=== after
TypeScript қосындыдағы бір ғана жерді көрсетті. Сол жерді `cm ?? 0` деп жамап қойсаң, қызыл сызық кетер еді, бірақ жауап бәрібір қате қалар еді. Шартты дәл жазғанда екі мәселе бірден шешілді: `cm !== null` сүзгісінен кейін тип те тарылады.
:::

:::task contact
@ level: 2
@ title: Қоңырау ма, хат па
@ kind: ts
@ view: page
@ height: 220
=== text
Үйірме жетекшілерінің бірі телефонын, бірі поштасын қалдырды. Үйірменің аты - сілтеме: басқанда не қоңырау, не хат жазу терезесі ашылуы керек. Қазір үшеуі де дұрыс жұмыс істемейді.

- `Contact` типін union қылып қайта жаз: объектіде не `phone`, не `email` міндетті түрде болсын, екеуі де мәтін. Бос объект `{}` өтпесін.
- `contactLink(contact)` сілтеменің мекенжайын қайтарсын. Телефонға - `tel:+77000000001`, нөмірдегі бос орындары алынған. Поштаға - `mailto:robot@example.com`.
=== start main.ts
type Contact = { phone?: string; email?: string };

export function contactLink(contact: Contact): string {
  return `tel:${contact.phone}`;
}
=== ref main.ts
type Contact = { phone: string } | { email: string };

export function contactLink(contact: Contact): string {
  if ("phone" in contact) {
    return `tel:${contact.phone.replaceAll(" ", "")}`;
  }
  return `mailto:${contact.email}`;
}
=== ro show.js
// Дайын файл: үйірмелерді сілтемесімен бірге тізімге шығарады
import { contactLink } from "./main.ts";

const clubs = [
  { name: "Робототехника", contact: { email: "robot@example.com" } },
  { name: "Домбыра", contact: { phone: "+7 700 000 00 01" } },
  { name: "Шахмат", contact: { phone: "+7 700 000 00 02" } },
];

for (const club of clubs) {
  const row = document.createElement("li");
  const link = document.createElement("a");
  link.href = contactLink(club.contact);
  link.textContent = club.name;
  row.append(link);
  document.querySelector("#clubs").append(row);
}
=== ro index.html
<script type="module" src="show.js"></script>
<h2>Үйірме жетекшісіне хабарлас</h2>
<ul id="clubs"></ul>
=== types
// Телефон не пошта берілсе, қате болмайды
contactLink({ phone: "+7 700 000 00 01" });
contactLink({ email: "robot@example.com" });
// Бос объект қате болып шығуы керек
// @ts-expect-error
contactLink({});
// Телефон - мәтін, сан емес
// @ts-expect-error
contactLink({ phone: 87000000001 });
=== tests
- Пошта `mailto:` болып шығады :: contactLink({ email: "robot@example.com" }) === "mailto:robot@example.com"
- Телефон `tel:` болып шығады, бос орынсыз :: contactLink({ phone: "+7 700 000 00 01" }) === "tel:+77000000001"
- Беттегі үш сілтеме де дұрыс :: eq($$("#clubs a").map((a) => a.getAttribute("href")), ["mailto:robot@example.com", "tel:+77000000001", "tel:+77000000002"])
=== hints
- Екі объект типін `|` белгісімен қос. Әрқайсысында бір ғана міндетті өріс болады.
- Объектіде `phone` өрісі бар-жоғын `in` сұрайды: `"phone" in contact`. Бос орындарды `replaceAll(" ", "")` алып тастайды.
- Типі: `type Contact = { phone: string } | { email: string };`. Функцияда алдымен `if ("phone" in contact)` ішінде `tel:` мекенжайын, одан кейін `mailto:` мекенжайын қайтар.
=== after
`phone?` пен `email?` деп жазғанда «екеуі де жоқ» деген жағдайға рұқсат берілген еді, сөйтіп бетте `tel:undefined` сілтемесі шықты. Union-да ондай объектіні жазудың өзі мүмкін емес.
:::

:::task match
@ level: 2
@ title: Кубок матчтары
=== text
Ауыл кубогының әр матчы үш күйдің бірінде тұрады:

| `state` | Басқа өрістері | Бетке шығатын жол |
|---|---|---|
| `"planned"` | `date: string` | `Ойын күні: 14 мамыр` |
| `"played"` | `home: number`, `away: number` | `Есеп 2:1` |
| `"cancelled"` | `reason: string` | `Болмады: қатты жаңбыр` |

`Match` типін және `matchLine(match)` функциясын жаз. Әр күйде тек өз өрістері болсын, бәрі міндетті: ойналған матчта екі есеп те бар, жоспардағы матчта себеп жоқ.
=== start main.ts
type Match = { state: string };

function matchLine(match: Match): string {
  // осы жерге жаз
  return "";
}

console.log(matchLine({ state: "planned" }));
=== ref main.ts
type Match =
  | { state: "planned"; date: string }
  | { state: "played"; home: number; away: number }
  | { state: "cancelled"; reason: string };

function matchLine(match: Match): string {
  switch (match.state) {
    case "planned":
      return `Ойын күні: ${match.date}`;
    case "played":
      return `Есеп ${match.home}:${match.away}`;
    case "cancelled":
      return `Болмады: ${match.reason}`;
  }
}

console.log(matchLine({ state: "planned", date: "14 мамыр" }));
console.log(matchLine({ state: "played", home: 2, away: 1 }));
=== types
// Кестедегі үш күй де жарайды
matchLine({ state: "planned", date: "14 мамыр" });
matchLine({ state: "played", home: 2, away: 1 });
matchLine({ state: "cancelled", reason: "қатты жаңбыр" });
// Ойналған матчта away өрісі түсіп қалса, қате болуы керек
// @ts-expect-error
matchLine({ state: "played", home: 2 });
// Жоспардағы матчқа reason қосылса, қате болуы керек
// @ts-expect-error
matchLine({ state: "planned", date: "14 мамыр", reason: "қатты жаңбыр" });
// Тізімде жоқ күй қате болуы керек
// @ts-expect-error
matchLine({ state: "late", date: "14 мамыр" });
=== tests
- Жоспардағы матчтың күні шығады :: matchLine({ state: "planned", date: "14 мамыр" }) === "Ойын күні: 14 мамыр"
- Ойналған матчтың есебі шығады :: matchLine({ state: "played", home: 2, away: 1 }) === "Есеп 2:1"
- Есеп 0:0 болса да шығады :: matchLine({ state: "played", home: 0, away: 0 }) === "Есеп 0:0"
- Болмаған матчтың себебі шығады :: matchLine({ state: "cancelled", reason: "қатты жаңбыр" }) === "Болмады: қатты жаңбыр"
=== hints
- Кестенің әр жолы - бір объект типі. Үшеуінде де `state` бар, мәні әрқайсысында басқа.
- Бірінші нұсқасы: `{ state: "planned"; date: string }`. Қалған екеуін де осылай жазып, `|` белгісімен қос. Функцияда `switch (match.state)` ыңғайлы.
- `case "played":` ішінде `match.home` пен `match.away` қолжетімді: `Есеп ${match.home}:${match.away}` деген мәтінді қайтар.
=== after
Есепті «бар ма?» деп `if (match.home)` арқылы тексерсең, 0:0 аяқталған ойын жоғалар еді. Белгі өріс қай күй екенін дәл айтады, сондықтан ондай болжамның керегі жоқ.
:::

:::task repair
@ level: 2
@ title: Кітап жөндеуде
@ kind: ts
@ view: page
@ height: 260
=== text
Кітапхана тізімінде екі кітаптың орнында «Белгісіз» деп тұр: олар түптеушіде, ал бағдарлама ондай күйді білмейді. Жаңа күй қос:

- `BookState` типіне үшінші нұсқа: `state` мәні `"repair"`, `ready` өрісі - кітап дайын болатын күн (мәтін);
- `place` ондай кітапқа `Жөндеуде, 3 маусымда дайын болады` түріндегі мәтін қайтарады, `3 маусымда` деген бөлігі `ready` өрісінен алынады;
- `stripe` кітаптың сол жағындағы жолақтың түсін береді, жөндеудегі кітапқа ол `#7c1d2e` болсын.

Алдымен тек типті өзгертіп, іске қос. Қай жерлерді түзету керегін TypeScript өзі айтады. Бұрынғы екі күйдің жауабы өзгермейді.
=== start book.ts
type BookState =
  | { state: "free"; shelf: number }
  | { state: "taken"; until: string };

export function place(book: BookState): string {
  switch (book.state) {
    case "free":
      return `${book.shelf}-сөреде тұр`;
    case "taken":
      return `Оқырманда, ${book.until} қайтады`;
    default: {
      const rest: never = book;
      return "Белгісіз";
    }
  }
}

export function stripe(book: BookState): string {
  switch (book.state) {
    case "free":
      return "#2f6b3a";
    case "taken":
      return "#7a4e00";
    default: {
      const rest: never = book;
      return "#555555";
    }
  }
}
=== ref book.ts
type BookState =
  | { state: "free"; shelf: number }
  | { state: "taken"; until: string }
  | { state: "repair"; ready: string };

export function place(book: BookState): string {
  switch (book.state) {
    case "free":
      return `${book.shelf}-сөреде тұр`;
    case "taken":
      return `Оқырманда, ${book.until} қайтады`;
    case "repair":
      return `Жөндеуде, ${book.ready} дайын болады`;
    default: {
      const rest: never = book;
      return "Белгісіз";
    }
  }
}

export function stripe(book: BookState): string {
  switch (book.state) {
    case "free":
      return "#2f6b3a";
    case "taken":
      return "#7a4e00";
    case "repair":
      return "#7c1d2e";
    default: {
      const rest: never = book;
      return "#555555";
    }
  }
}
=== ro show.js
// Дайын файл: кітаптарды күйімен бірге бетке шығарады
import { place, stripe } from "./book.ts";

const books = [
  { title: "Құстар анықтамасы", state: "free", shelf: 4 },
  { title: "Ертегілер жинағы", state: "repair", ready: "3 маусымда" },
  { title: "Шахмат дәптері", state: "taken", until: "28 мамырда" },
  { title: "Дала өсімдіктері", state: "repair", ready: "10 маусымда" },
];

for (const book of books) {
  const row = document.createElement("li");
  row.textContent = `${book.title}. ${place(book)}`;
  row.style.borderLeftColor = stripe(book);
  document.querySelector("#books").append(row);
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="show.js"></script>
<h2>Кітаптар қайда</h2>
<ul id="books"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
#books { padding: 0; list-style: none; }
#books li { margin: 6px 0; padding: 8px 12px; border-left: 6px solid; }
#books li { background: #faf3e6; color: #2b2320; }
=== types
// Жаңа күй ready өрісімен бірге жарайды
place({ state: "repair", ready: "3 маусымда" });
stripe({ state: "repair", ready: "3 маусымда" });
// ready өрісінсіз қате болуы керек
// @ts-expect-error
place({ state: "repair" });
// Бұрынғы күйлер де орнында қалуы керек
place({ state: "free", shelf: 4 });
place({ state: "taken", until: "28 мамырда" });
=== tests
- Жөндеудегі кітаптың күні шығады :: place({ state: "repair", ready: "3 маусымда" }) === "Жөндеуде, 3 маусымда дайын болады"
- Жөндеудегі кітаптың жолағы басқа түсті :: stripe({ state: "repair", ready: "3 маусымда" }).toLowerCase() === "#7c1d2e"
- Бұрынғы екі күй өзгермеген :: eq([place({ state: "free", shelf: 4 }), place({ state: "taken", until: "28 мамырда" })], ["4-сөреде тұр", "Оқырманда, 28 мамырда қайтады"])
- Бұрынғы түстер өзгермеген :: eq([stripe({ state: "free", shelf: 4 }), stripe({ state: "taken", until: "28 мамырда" })], ["#2f6b3a", "#7a4e00"])
- Бетте «Белгісіз» деген жазу қалмаған :: ($$("#books li").length === 4 && !text($("#books")).includes("Белгісіз")) || "Тізімде әлі «Белгісіз» деп тұрған кітап бар"
=== hints
- Типтен баста. Үшінші нұсқаны қосқан бойда `never` тұрған екі жол қызарады: олар - түзетілетін жерлер.
- Әр `switch` ішіне `default` тармағының алдынан `case "repair":` қос. Күні `book.ready` өрісінде.
- `place` ішіндегі жаңа жол `Жөндеуде, ${book.ready} дайын болады` мәтінін қайтарады, `stripe` ішіндегісі - `"#7c1d2e"`.
=== after
Екі функцияны іздеп таппадың, TypeScript өзі көрсетті. `never` тексеруі болмаса, тип өзгерген соң да код үнсіз қала берер еді, ал бетте «Белгісіз» деп тұрғанын оқырман бірінші көрер еді.
:::

:::task weather
@ level: 3
@ type: fix
@ title: Ескі температура кетпей тұр
@ kind: ts
@ view: page
@ height: 220
=== text
«Ауа райы» батырмасын, сосын «Бұзылған датчик» батырмасын бас. Сервер қате қайтарды, ал бетте бұрынғы температура тұр: адам ескі санды жаңа деп ойлап қалады.

Кінәлі - `Answer` типі. Ол қате мен ауа райын бір объектіде қатар ұстауға рұқсат береді. Типті де, кодты да қайта жаз:

- `Answer` - үш нұсқаның бірі: `{ state: "loading" }`, `{ state: "error", code }`, `{ state: "ok", weather }`. Мұндағы `code` - сан, `weather` типі - `Weather`;
- `view(answer)` үшеуіне мынадай мәтін қайтарады: `Жүктеліп жатыр…`, `Сервер қатесі: 500`, `Астана: -12 градус`;
- `load(url)` сұрау басталғанда бірден «Жүктеліп жатыр…» деп көрсетеді, жауап келген соң қатені не ауа райын шығарады. Ескі дерек қалмайды.
=== start main.ts
import { show, onPick } from "./page.js";

type Weather = { city: string; temp: number };

type Answer = {
  loading: boolean;
  code?: number;
  weather?: Weather;
};

const answer: Answer = { loading: false };

function view(answer: Answer): string {
  if (answer.weather) return `${answer.weather.city}: ${answer.weather.temp} градус`;
  if (answer.code) return `Сервер қатесі: ${answer.code}`;
  return "Жүктеліп жатыр…";
}

async function load(url: string) {
  answer.loading = true;
  show(view(answer));
  const response = await fetch(url);
  answer.loading = false;
  if (response.ok) {
    answer.weather = await response.json();
  } else {
    answer.code = response.status;
  }
  show(view(answer));
}

onPick(load);
=== ref main.ts
import { show, onPick } from "./page.js";

type Weather = { city: string; temp: number };

type Answer =
  | { state: "loading" }
  | { state: "error"; code: number }
  | { state: "ok"; weather: Weather };

function view(answer: Answer): string {
  switch (answer.state) {
    case "loading":
      return "Жүктеліп жатыр…";
    case "error":
      return `Сервер қатесі: ${answer.code}`;
    case "ok":
      return `${answer.weather.city}: ${answer.weather.temp} градус`;
  }
}

async function load(url: string) {
  show(view({ state: "loading" }));
  const response = await fetch(url);
  if (response.ok) {
    show(view({ state: "ok", weather: await response.json() }));
  } else {
    show(view({ state: "error", code: response.status }));
  }
}

onPick(load);
=== ro page.js
// Дайын файл: мәтінді бетке шығарады, батырма басылса, оның мекенжайын береді
const box = document.querySelector("#box");

export function show(text) {
  box.textContent = text;
}

export function onPick(load) {
  for (const button of document.querySelectorAll("button")) {
    button.addEventListener("click", () => load(button.dataset.url));
  }
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Аялдамадағы экран</h2>
<button type="button" data-url="/api/weather">Ауа райы</button>
<button type="button" data-url="/api/error">Бұзылған датчик</button>
<p id="box" role="status">Батырманы бас</p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
button { min-height: 44px; padding: 0 16px; font: inherit; }
#box { padding: 12px 14px; border-left: 5px solid #1d4e6b; background: #e8f1f6; color: #20303a; }
=== types
// Үш нұсқа да жарайды
view({ state: "loading" });
view({ state: "error", code: 500 });
view({ state: "ok", weather: { city: "Астана", temp: -12 } });
// Күту күйінде қате коды болмауы керек
// @ts-expect-error
view({ state: "loading", code: 500 });
// Ауа райы жоқ "ok" күйі қате болуы керек
// @ts-expect-error
view({ state: "ok" });
// Қате күйінде ауа райы болмауы керек
// @ts-expect-error
view({ state: "error", code: 500, weather: { city: "Астана", temp: -12 } });
=== tests
- `view` үш күйге үш мәтін береді :: eq([view({ state: "loading" }), view({ state: "error", code: 503 }), view({ state: "ok", weather: { city: "Тараз", temp: 7 } })], ["Жүктеліп жатыр…", "Сервер қатесі: 503", "Тараз: 7 градус"])
- 0 градус та көрінеді :: view({ state: "ok", weather: { city: "Орал", temp: 0 } }) === "Орал: 0 градус"
- «Ауа райы» батырмасы температураны шығарады :: await click($("[data-url='/api/weather']")); await wait(200); return text($("#box")) === "Астана: -12 градус"
- Қатеден кейін ескі температура қалмайды :: await load("/api/weather"); await load("/api/error"); return text($("#box")) === "Сервер қатесі: 500"
- Жаңа сұрау басталғанда бірден «Жүктеліп жатыр…» шығады :: await load("/api/weather"); const done = load("/api/error"); const now = text($("#box")); await done; return now === "Жүктеліп жатыр…"
- Қатеден кейін қайта басса, ауа райы шығады :: await load("/api/error"); await load("/api/weather"); return text($("#box")) === "Астана: -12 градус"
=== hints
- Бәріне ортақ `answer` объектісі керек емес: әр сәтте `view` функциясына сол сәттің объектісін бер.
- Алдымен типті үш нұсқалы union қылып жаз. TypeScript қызартқан жерлердің бәрі - жаңа типке көшірілетін жерлер. `view` ішінде `answer.state` бойынша `switch` жаса.
- `load` ішінде үш шақыру болады: басында `show(view({ state: "loading" }))`, жауап сәтті болса, `show(view({ state: "ok", weather: await response.json() }))`, әйтпесе `show(view({ state: "error", code: response.status }))`.
=== after
Ескі өрісті өшіріп отыруға да болар еді, бірақ оны әр жерде есте ұстау керек. Union-да ескі дерек сақталатын орын жоқ: «қате» күйінде `weather` деген өрістің өзі болмайды.
:::

:::task timer
@ level: 3
@ title: Сынақ таймері
@ kind: ts
@ view: page
@ height: 250
=== text
Сынаққа 60 секунд беріледі. Беттегі батырмалар мен секунд сайынғы соққыны дайын `show.js` файлы `step(timer, action)` функциясына жібереді, ал таймердің не істейтінін сен жазасың.

`Timer` типінің төрт күйі бар: `ready`, `running`, `paused`, `done`. Белгі өрісінің аты - `state`. `running` мен `paused` күйлерінде қалған секунд `left` өрісінде сақталады, қалған екеуінде ол жоқ. `Action` - төрт сөздің бірі: `"start"`, `"pause"`, `"tick"`, `"reset"`.

| Әрекет | Қай күйде | Жаңа күй |
|---|---|---|
| `start` | `ready` | `running`, `left` - 60 |
| `start` | `paused` | `running`, `left` өзгермейді |
| `pause` | `running` | `paused`, `left` өзгермейді |
| `tick` | `running` | `left` 1-ге азаяды; 0 болса, `done` |
| `reset` | кез келген | `ready` |

Кестеде жоқ жағдайда таймер өзгермейді. Берілген объектіні өзгертпе, жаңасын қайтар.
=== start timer.ts
type Timer = { state: "ready" };
type Action = string;

export function step(timer: Timer, action: Action): Timer {
  // осы жерге жаз
  return timer;
}
=== ref timer.ts
const TOTAL = 60;

type Timer =
  | { state: "ready" }
  | { state: "running"; left: number }
  | { state: "paused"; left: number }
  | { state: "done" };

type Action = "start" | "pause" | "tick" | "reset";

export function step(timer: Timer, action: Action): Timer {
  if (action === "reset") return { state: "ready" };

  switch (timer.state) {
    case "ready":
      return action === "start" ? { state: "running", left: TOTAL } : timer;
    case "running":
      if (action === "pause") return { state: "paused", left: timer.left };
      if (action !== "tick") return timer;
      return timer.left > 1 ? { state: "running", left: timer.left - 1 } : { state: "done" };
    case "paused":
      return action === "start" ? { state: "running", left: timer.left } : timer;
    case "done":
      return timer;
  }
}
=== ro show.js
// Дайын файл: таймерді бетке шығарады, батырма мен әр секундты step() функциясына жібереді
import { step } from "./timer.ts";

const words = { ready: "Дайын", running: "Жүріп жатыр", paused: "Кідірді", done: "Уақыт бітті" };
let timer = { state: "ready" };

function send(action) {
  timer = step(timer, action);
  const left = timer.state === "ready" ? 60 : (timer.left ?? 0);
  document.querySelector("#left").textContent = left;
  document.querySelector("#state").textContent = words[timer.state];
}

for (const button of document.querySelectorAll("button")) {
  button.addEventListener("click", () => send(button.dataset.action));
}

setInterval(() => send("tick"), 1000);
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="show.js"></script>
<h2>Сынақ</h2>
<p id="left">60</p>
<p id="state" role="status">Дайын</p>
<button type="button" data-action="start">Баста</button>
<button type="button" data-action="pause">Кідірт</button>
<button type="button" data-action="reset">Қайта</button>
=== ro style.css
body { font-family: system-ui, sans-serif; }
#left { margin: 0; font-size: 3rem; font-weight: 700; color: #7c1d2e; }
#state { margin: 0 0 12px; }
button { min-height: 44px; padding: 0 16px; font: inherit; }
=== types
// Төрт күй де, төрт әрекет те жарайды
step({ state: "ready" }, "start");
step({ state: "running", left: 40 }, "pause");
step({ state: "paused", left: 40 }, "tick");
step({ state: "done" }, "reset");
// left өрісі жоқ running қате болуы керек
// @ts-expect-error
step({ state: "running" }, "tick");
// done күйінде left болмауы керек
// @ts-expect-error
step({ state: "done", left: 5 }, "tick");
// Тізімде жоқ әрекет қате болуы керек
// @ts-expect-error
step({ state: "ready" }, "stop");
=== tests
- `start` дайын таймерді 60 секундтан бастайды :: eq(step({ state: "ready" }, "start"), { state: "running", left: 60 })
- Әр `tick` бір секунд алады :: eq(step({ state: "running", left: 60 }, "tick"), { state: "running", left: 59 })
- Соңғы секундтан кейін `done` :: eq(step({ state: "running", left: 1 }, "tick"), { state: "done" })
- `pause` қалған уақытты сақтайды :: eq(step({ state: "running", left: 42 }, "pause"), { state: "paused", left: 42 })
- Кідірген таймерде `tick` ештеңе өзгертпейді :: eq(step({ state: "paused", left: 42 }, "tick"), { state: "paused", left: 42 })
- Кідірістен кейін `start` сол жерден жалғастырады :: eq(step({ state: "paused", left: 42 }, "start"), { state: "running", left: 42 })
- Жүріп тұрған таймерді `start` басына қайтармайды :: eq(step({ state: "running", left: 30 }, "start"), { state: "running", left: 30 })
- Бітпеген не бітіп қалған таймерді `reset` басына қайтарады :: eq([step({ state: "running", left: 7 }, "reset"), step({ state: "paused", left: 7 }, "reset"), step({ state: "done" }, "reset")], [{ state: "ready" }, { state: "ready" }, { state: "ready" }])
- Кестеде жоқ жағдайда күй сақталады :: eq([step({ state: "ready" }, "tick"), step({ state: "ready" }, "pause"), step({ state: "done" }, "tick"), step({ state: "done" }, "start")], [{ state: "ready" }, { state: "ready" }, { state: "done" }, { state: "done" }])
- Берілген объект өзгермейді :: { const t = { state: "running", left: 10 }; step(t, "tick"); return eq(t, { state: "running", left: 10 }) || "step() берілген объектінің өзін өзгертіп жіберді. Жаңа объект қайтар"; }
- Беттегі «Баста» батырмасы таймерді жүргізеді :: await click($("[data-action='start']")); return text($("#state")) === "Жүріп жатыр"
=== hints
- Алдымен екі типті жаз. `Timer` - төрт объектінің union типі, `left` өрісі екеуінде ғана бар.
- `reset` барлық күйде бірдей, оны бірінші жолда бітір. Қалғанын `switch (timer.state)` арқылы күй бойынша бөл, әр `case` ішінде қай әрекеттер маңызды екенін кестеден қара.
- `running` күйі: `pause` болса, `{ state: "paused", left: timer.left }`; `tick` болса, `timer.left > 1` шартына қарай `left: timer.left - 1` не `{ state: "done" }`; басқа әрекетте `timer` өзі қайтады.
=== after
Функция бетке де, сағатқа да тимейді: күй мен әрекетті алып, жаңа күй қайтарады. Сондықтан минут күтпей-ақ соңғы секундты тексеруге болады. Осындай функцияны React кезеңінде қайта кездестіресің.
:::

:::quiz
1. Мына функцияда TypeScript неге қате көрсетеді?
```ts
function size(value: string | string[]): number {
  return value.trim().length;
}
```
a) Мәтінде `length` қасиеті жоқ
b) Параметрге екі тип жазуға болмайды
c) `value` массив болуы мүмкін, ал массивте `trim` жоқ !
d) Функция мән қайтармайды
> `trim` мәтінде ғана бар. `length` екеуінде де бар, сондықтан жалғыз `value.length` қатесіз өтер еді. Екі түрі бар параметр - әдеттегі нәрсе, тек алдымен қайсысы екенін тексеру керек.

2. Бағдаршам түсін ең дәл сипаттайтын тип қайсы?
a) `string`
b) `"red" | "yellow" | "green"` !
c) `string | null`
d) `{ red: boolean; yellow: boolean; green: boolean }`
> Литерал типтер тек үш сөзге рұқсат береді. `string` болса, `"gren"` де өтіп кетер еді. Үш `boolean` үш шам бірдей жанып тұрған күйді де жазуға мүмкіндік береді.

3. Белгіленген жолда `room` айнымалысының типі қандай?
```ts
function where(room: number | string | null): string {
  if (room === null) return "орын жоқ";
  if (typeof room === "string") return room;
  return String(room); // осы жер
}
```
a) `number` !
b) `number | string`
c) `number | null`
d) `number | string | null`
> Бірінші `return` `null` мәнін, екіншісі мәтінді алып кетті. Функцияда бір ғана нұсқа қалды - сан.

4. Себеттегі тауар саны `count: number | null` типті, `null` - себет әлі ашылмаған. Қай шарт дұрыс?
a) `if (count)`
b) `if (count > 0)`
c) `if (!count)`
d) `if (count !== null)` !
> Ашық, бірақ бос себетте `count` мәні - 0. `if (count)` оны «ашылмаған» деп түсінеді. `count > 0` те бос себетті жоғалтады, оған қоса `null` болуы мүмкін мәнді санмен салыстырғаны үшін қате шығады.

5. Екі типтің екіншісі неге сенімдірек?
```ts
type A = { loading: boolean; error?: string; photos?: string[] };
type B =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ok"; photos: string[] };
```
a) `B` типі іске қосылғанда жылдамырақ жұмыс істейді
b) `B` ішінде `boolean` жоқ, ал оны жазуға болмайды
c) `B` типінде «әрі жүктеліп тұр, әрі қате бар» деген күйді жазу мүмкін емес !
d) `B` серверден келген деректі өзі тексереді
> Типтер орындалу жылдамдығына да, серверден келген мәнге де әсер етпейді, олар іске қосылмай тұрып өшеді. `B` қисынсыз тіркестерді кодтың өзінде жаздырмайды.

6. `Order` типіне `"returned"` күйі қосылды. `default` ішінде `const rest: never = order;` тұр. Не болады?
a) Жаңа күй өзі өңделеді
b) TypeScript сол жолда қате беріп, ұмытылған күйді көрсетеді !
c) Қате тек тапсырыс шынымен қайтарылғанда шығады
d) Ештеңе болмайды, `default` бәрін қабылдайды
> `default` тармағына енді `"returned"` жетеді, ал `never` типіне ешқандай мән сыймайды. Бұл қате код іске қосылмай тұрып көрінеді, өңдейтін `case` тармағын бәрібір өзің жазасың.

7. Мына код неге өтпейді?
```ts
type Size = "S" | "M" | "L";
function buy(size: Size) {}

const item = { size: "M" };
buy(item.size);
```
a) `item.size` типі - `string`, ол `Size` типінен кең !
b) `"M"` мәні `Size` ішінде жоқ
c) `const` объектісінің өрісін оқуға болмайды
d) `buy` функциясы ештеңе қайтармайды
> `const` айнымалының өзін бекітеді, ал объектінің өрісі өзгере алады, сондықтан TypeScript оған `string` типін береді. `const item: { size: Size } = …` деп жазса, қате жоғалады.

8. `contact` типі - `{ phone: string } | { email: string }`. Қайсысы қатесіз жұмыс істейді?
a) `if (contact.phone) call(contact.phone);`
b) `if (typeof contact === "phone") call(contact.phone);`
c) `call(contact.phone ?? contact.email);`
d) `if ("phone" in contact) call(contact.phone);` !
> Екінші нұсқада `phone` деген өріс мүлде жоқ, сондықтан оны тексермей оқу - қате. `in` өрістің бар-жоғын сұрап, типті тарылтады. `typeof` объектіге әрдайым `"object"` деп жауап береді.
:::
