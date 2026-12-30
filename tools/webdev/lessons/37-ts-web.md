---
stage: ts
title: TypeScript бетте: DOM және сервер дерегі
lead: Типтері түзу код та бетте құлауы мүмкін: элемент табылмай қалады, сервер сан орнына мәтін жібереді. Осы сабақта сырттан келген мәнді кіре берісте тексеріп үйренесің, сосын алғашқы TypeScript жобаңды өз компьютеріңде ашасың.
time: 90
goals:
- Табылмауы мүмкін элементпен бетті құлатпай жұмыс істеу
- Оқиғаның типін жазып, белгішесі бар батырманы да дұрыс табу
- Сервердің жауабын `unknown` деп алып, өз функциясымен тексеру
- Тип пен оның тексеруін бір модульге жинау
- TypeScript жобасын өз компьютеріңде ашу және типтерін тексеру
terms:
- сенім шекарасы | trust boundary | Сырттан келген дерек бағдарламаға кіретін жер. Мән дәл осы жерде тексеріледі.
- тип қорғаушысы | type guard | Мәнді код орындалып тұрғанда тексеріп, пішіні сай болса ғана `true` қайтаратын функция.
- тип предикаты | type predicate | `value is Trip` түріндегі қайтару жазбасы: жауап `true` болса, аргументтің кім екенін айтады.
- null жоқ деген уәде | non-null assertion | Өрнектің соңындағы леп белгісі. Қате хабарын өшіреді, бірақ мәнді тексермейді.
- пакет | package | npm арқылы жүктеліп, жобаға қосылатын дайын код.
- құрастырушы | build tool | Жобаның файлдарын браузер ашатын күйге келтіретін бағдарлама, мысалы Vite.
recap:
- `querySelector` элементті таппаса, `null` қайтарады. Міндетті элемент жоқ болса, түсінікті қате лақтыр, міндетті емесін `if` не `?.` арқылы өткізіп жібер.
- `instanceof HTMLInputElement` элементтің барын да, түрін де код орындалып тұрғанда тексереді. `!`, `as` және `querySelector<…>` ештеңені тексермейді.
- `event.target` батырма емес, оның ішіндегі белгіше болуы мүмкін: алдымен `instanceof Element`, сосын `closest("button")`.
- `response.json()` типі - `any`. Жауапты `const data: unknown` деп ал да, тип қорғаушысынан өткіз.
- Қорғаушының ішін TypeScript тексермейді. Типке өріс қоссаң, қорғаушыға да шарт қос.
- Vite типтерді тексермей өшіреді. Қатені редактор мен `npx tsc` көрсетеді.
---
## TypeScript көрмейтін екі жер {#doors}

Автобекеттің кассасы рейстерді серверден алады. Бұл жолы сервер - өзің: оның жауабы `api.json` қойындысында тұр.

:::live kassa
@ kind: ts
@ view: page
@ note: `api.json` қойындысын ашып, Кентаудың бағасын тырнақшаға ал: `"1200"`. «Іске қосу» батырмасын бас. Бет құламайды: бүлінген жолды тізімге кіргізбей, санын айтады.
=== main.ts
import { isTrip } from "./trip.ts";

const list = document.querySelector("#trips");
const note = document.querySelector("#note");
if (!list || !note) throw new Error("Бет толық емес");

const response = await fetch("/api/trips");
const data: unknown = await response.json();
const rows = Array.isArray(data) ? data : [];
const trips = rows.filter(isTrip);

for (const trip of trips) {
  const item = document.createElement("li");
  item.textContent = `${trip.city}: ${trip.price} теңге`;
  list.append(item);
}
const lost = rows.length - trips.length;
note.textContent = `Бүлінген жол: ${lost}`;
=== trip.ts
export type Trip = { city: string; price: number };

export function isTrip(value: unknown): value is Trip {
  if (typeof value !== "object") return false;
  if (value === null) return false;
  return "city" in value && "price" in value
    && typeof value.city === "string"
    && typeof value.price === "number";
}
=== api.json
{
  "GET /api/trips": [
    { "city": "Түркістан", "price": 1800 },
    { "city": "Кентау", "price": 1200 },
    { "city": "Арыс", "price": 900 }
  ]
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Автобекет кассасы</h2>
<ul id="trips"></ul>
<p id="note"></p>
=== style.css
body {
  margin: 0;
  padding: 16px 20px;
  background: #14213d;
  color: #fff;
  font-family: system-ui, sans-serif;
}
h2 { margin: 0 0 10px; font-size: 1.3rem; }
ul { margin: 0; padding: 0; list-style: none; }
li { padding: 8px 0; border-top: 1px solid #45557d; font-size: 1.1rem; }
#note { margin: 10px 0 0; color: #ffd166; }
:::

Кодта тип қатесі жоқ, сонда да ол бүлінген жолды күтіп тұр. Себебі бетке екі нәрсе сырттан келеді: элементтер `index.html` файлынан, дерек серверден. TypeScript екеуін де оқымайды. Ол кодты іске қосылмай тұрып тексереді, ал бұл мәндер код орындалғанда ғана белгілі болады.

Сырттан келген дерек бағдарламаға кіретін жерді **сенім шекарасы** (trust boundary) дейді. Мәнді сол жерде бір рет тексересің, содан кейінгі код оның типіне сене береді. Бұл мысалда шекараны `isTrip` күзетіп тұр. Сабақ соңында мұндай функцияны өзің жазасың, ал әзірге жеңілінен бастайық.

## Элемент табылмауы мүмкін {#null}

Мына кодта екі-ақ жол бар. Бет дұрыс шықты, ал TypeScript қарсы.

:::live total
@ kind: ts
@ view: both
@ error: expected
@ note: Алдымен хабарды оқы. Сосын `index.html` ішіндегі `id="total"` жазуын `id="sum"` деп өзгертіп, іске қос. Енді код шынымен құлайды.
=== main.ts
const total = document.querySelector("#total");

total.textContent = "3600 теңге";
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<div class="ticket">
  <h2>Түркістан, екі билет</h2>
  <p>Төлейтінің: <strong id="total">0 теңге</strong></p>
</div>
=== style.css
body { margin: 0; padding: 14px; font-family: system-ui, sans-serif; }
.ticket {
  max-width: 330px;
  padding: 14px 18px 14px 30px;
  border: 2px dashed #14213d;
  border-radius: 10px;
  background: #fdf6e3;
  box-shadow: inset 12px 0 0 #f2b705;
  color: #14213d;
}
.ticket h2 { margin: 0 0 8px; font-size: 1.2rem; }
.ticket p { margin: 8px 0 0; }
.ticket strong { font-size: 1.3rem; }
:::

`'total' is possibly 'null'` деген хабар «`total` ішінде `null` болуы мүмкін» дейді. `querySelector` элементті таппаса, `null` қайтаратынын [DOM сабағынан](week-24.html) білесің, сондықтан нәтиженің типі - `Element | null`. `#total` дәл осы бетте бар-жоғын TypeScript білмейді, өйткені `index.html` файлын оқымайды.

Не істейтінің элементтің рөліне байланысты:

```ts
// Бұл элементсіз беттің мәні жоқ: түсінікті хабармен тоқтаймыз
if (!total) throw new Error("index.html ішінде #total жоқ");

// Хабарландыру кей бетте ғана бар: табылмаса, өтіп кетеміз
document.querySelector("#banner")?.remove();
```

Бірінші жолдан кейін `total` типі [тарылып](week-34.html), `Element` болып қалады.

Өріспен жұмыс істесең, екінші сұрақ шығады. `Element` типінде `value` жоқ, өйткені абзацтың да, суреттің де мәні болмайды. Екі сұраққа бірден `instanceof` жауап береді: элемент бар ма және ол өріс пе.

:::live seats
@ kind: ts
@ view: both
@ note: Билет санын өзгертіп көр. Сосын `!(seats instanceof HTMLInputElement)` орнына `!seats` деп жазып, іске қос: енді TypeScript `value` туралы не дейді?
=== main.ts
const seats = document.querySelector("#seats");
const total = document.querySelector("#total");
const price = 1800;

if (!(seats instanceof HTMLInputElement) || !total) {
  throw new Error("index.html ішінде #seats өрісі не #total жоқ");
}

seats.addEventListener("input", () => {
  total.textContent = `${Number(seats.value) * price} теңге`;
});
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<div class="ticket">
  <h2>Түркістанға билет</h2>
  <label for="seats">Саны</label>
  <input id="seats" type="number" min="1" max="8" value="1">
  <p>Төлейтінің: <strong id="total">1800 теңге</strong></p>
</div>
=== style.css
body { margin: 0; padding: 14px; font-family: system-ui, sans-serif; }
.ticket {
  max-width: 330px;
  padding: 14px 18px 14px 30px;
  border: 2px dashed #14213d;
  border-radius: 10px;
  background: #fdf6e3;
  box-shadow: inset 12px 0 0 #f2b705;
  color: #14213d;
}
.ticket h2 { margin: 0 0 8px; font-size: 1.2rem; }
.ticket p { margin: 8px 0 0; }
.ticket strong { font-size: 1.3rem; }
input { width: 70px; padding: 6px 8px; font: inherit; }
:::

Әр тегтің өз класы бар: өріс - `HTMLInputElement`, тізім - `HTMLSelectElement`, форма - `HTMLFormElement`, батырма - `HTMLButtonElement`. `p`, `strong`, `ul` сияқты элементтерге ортақ `HTMLElement` жетеді.

Мұндай шартты әр элементке жазбас үшін оны бір рет функция қылып алады:

```ts
export function find<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (element instanceof type) return element;
  throw new Error(`${selector}: ${type.name} табылмады`);
}

const seats = find("#seats", HTMLInputElement);
```

`new () => T` - кластың өзінің типі. Қай класты берсең, `T` сол болады, сондықтан `seats` типін TypeScript өзі табады. `find` келесі мысалдарда `dom.ts` файлында дайын тұрады.

Басқа біреудің кодынан мынадай жазуды да көресің: тип `querySelector` сөзінен кейін, бұрыштық жақшада тұр.

:::predict promise
@ q: Типтерде қате жоқ. Бетте өріс емес, абзац тұр. Консольге не шығады?
@ kind: ts
=== main.ts
const seats = document.querySelector<HTMLInputElement>("#seats");

if (seats) {
  console.log(seats.value);
}
=== index.html
<script type="module" src="main.ts"></script>
<p id="seats">4</p>
=== options
* 4
* null
*! undefined
* бос мәтін
=== why
`<HTMLInputElement>` - TypeScript-ке берген уәдең, оны ешкім тексермейді. Элемент табылды, бірақ абзацта `value` деген қасиет жоқ, сондықтан `undefined`. `instanceof HTMLInputElement` жазылса, шарт `false` болып, код бұл жолға жетпес еді.
:::

:::warn
Хабардан құтылу үшін `total!.textContent` деп леп белгісін қою. Бұл - **null жоқ деген уәде** (non-null assertion): хабар өшеді, ал `null` орнында қалады. `as HTMLInputElement` те сондай уәде. Элементтің аты өзгерсе, бет бәрібір құлайды, енді ескертусіз.
:::

## Оқиғаның типі {#events}

Орынға тапсырыс беретін форма. Тыңдаушы бөлек функция болып жазылған, сондықтан `event` параметрінің типін өзіміз көрсеттік.

:::live order
@ kind: ts
@ view: both
@ note: Қаланы жазып, «Сақтау» батырмасын бас. Сосын `event: SubmitEvent` ішінен `: SubmitEvent` бөлігін өшіріп, іске қос. TypeScript нені сұрады?
=== main.ts
import { find } from "./dom.ts";

const form = find("#order", HTMLFormElement);
const answer = find("#answer", HTMLElement);

function sendOrder(event: SubmitEvent): void {
  event.preventDefault();
  const data = new FormData(form);
  const city = data.get("city");
  if (typeof city !== "string") return;

  answer.textContent = city.trim() === ""
    ? "Алдымен қаланы жаз"
    : `${city.trim()}: орын сақталды`;
}

form.addEventListener("submit", sendOrder);
=== dom.ts
export function find<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (element instanceof type) return element;
  throw new Error(`${selector}: ${type.name} табылмады`);
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<form id="order" class="ticket">
  <h2>Орын сақтау</h2>
  <label for="city">Қайда барасың?</label>
  <input id="city" name="city" autocomplete="off">
  <button type="submit">Сақтау</button>
  <p id="answer" role="status">Қала әлі таңдалмаған</p>
</form>
=== style.css
body { margin: 0; padding: 14px; font-family: system-ui, sans-serif; }
.ticket {
  max-width: 330px;
  padding: 14px 18px 14px 30px;
  border: 2px dashed #14213d;
  border-radius: 10px;
  background: #fdf6e3;
  box-shadow: inset 12px 0 0 #f2b705;
  color: #14213d;
}
.ticket h2 { margin: 0 0 8px; font-size: 1.2rem; }
.ticket p { margin: 8px 0 0; }
label { display: block; margin-bottom: 4px; }
input, button { min-height: 40px; padding: 0 10px; font: inherit; }
input { box-sizing: border-box; width: 100%; margin-bottom: 8px; }
:::

Функцияны тыңдаушының ішіне жазсаң, типтің керегі жоқ: `form.addEventListener("submit", (event) => …)` ішінде TypeScript оны оқиғаның атынан өзі анықтайды. Ал бөлек функцияның қай оқиғаға керек екені белгісіз, оны сен айтасың.

| Оқиға | Типі | Өзіне тән мәліметі |
|---|---|---|
| `submit` | `SubmitEvent` | `event.submitter` - басылған батырма |
| `keydown` | `KeyboardEvent` | `event.key` - перненің аты |
| `click` | `PointerEvent` | `event.clientX` - басылған жер |
| `input` | `InputEvent` | `event.data` - терілген әріп |
| `change` | `Event` | ортақ мәліметтер ғана |

Тип есіңде болмаса, функцияны алдымен ішке жазып, меңзерді `event` сөзінің үстіне апар: типі шығады.

`FormData` да сақ: `get("city")` типі - `File | string | null`. Өрістің аты қате болса, `null` келеді, файл өрісінен `File` келеді. Сондықтан алдымен `typeof city !== "string"` деп тексердік.

`event.target` та сен ойлаған элемент бола бермейді. Болжап көр.

:::predict icon
@ q: Батырманың ішіндегі `span` басылды. Консольге не шығады?
@ kind: ts
=== main.ts
const button = document.querySelector("button");

button?.addEventListener("click", (event) => {
  console.log(event.target instanceof HTMLButtonElement);
});

document.querySelector("span")?.click();
=== index.html
<script type="module" src="main.ts"></script>
<button type="button"><span>+</span> Себетке салу</button>
=== options
* true
*! false
* null
* undefined
=== why
Оқиға `span` элементінен батырмаға көтерілді, тыңдаушы сондықтан іске қосылды. Бірақ `event.target` басылған элементтің дәл өзін көрсете береді, ал ол - `span`. Батырманың өзін басса, `true` шығар еді.
:::

TypeScript мұны біледі, сол себепті `event.target` типі кең: `EventTarget | null`. Сенімді жолы екі қадамнан тұрады:

```ts
list.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button");
  if (!button) return;

  const city = button.dataset.city ?? "қала көрсетілмеген";
});
```

Неге `HTMLElement` емес, `Element`? SVG белгіше `HTMLElement` емес, ал `Element` екеуіне де ортақ. `button.dataset.city` типі - `string | undefined`: `data-city` атрибутын жазу ұмытылуы мүмкін.

## Сервер уәдесінде тұрмаса {#json}

Мына кодта тип қатесі жоқ, тіпті `trip` атының типі де жазылған. Сақтандыру 200 теңге, рейс 1200 теңге. Шыққан бағаға қара.

:::live lie
@ kind: ts
@ note: Дұрыс жауап - 1400 теңге. Қате `main.ts` ішінде емес, `api.json` ішінде: соны тауып түзет.
=== main.ts
type Trip = { city: string; price: number };

const response = await fetch("/api/trip");
const trip: Trip = await response.json();

const insurance = 200;
const total = trip.price + insurance;
console.log(`${trip.city}: ${total} теңге`);
=== api.json
{
  "GET /api/trip": { "city": "Кентау", "price": "1200" }
}
:::

`response.json()` нәтижесінің типі - `any`. Ол кез келген типке сыяды, сондықтан `: Trip` деген жазу жауапты тексерген жоқ, оған сене салды. Нағыз серверде де солай: бағдарламасы жаңарады, өрістің аты өзгереді, ал сенің кодың бұл туралы білмейді.

`any` орнына `unknown` деп алсақ, TypeScript тексермей тұрып бірде-бір өрісін оқытпайды. Тексеруді бөлек функция атқарады. Мына бетте ол қақпада тұр: кім өтті, кім қалды, көріп отырасың.

:::live gate
@ kind: ts
@ view: page
@ note: Сервер - тағы сенсің. `api.json` тізіміне өз жолыңды қос. Қорғаушыдан өтетін, бірақ мағынасы жоқ жол таба аласың ба? Мысалы, бағасы минус бес теңге.
=== main.ts
type Trip = { city: string; price: number };

function isTrip(value: unknown): value is Trip {
  if (typeof value !== "object") return false;
  if (value === null) return false;
  return "city" in value && "price" in value
    && typeof value.city === "string"
    && typeof value.price === "number";
}

const good = document.querySelector("#good");
const bad = document.querySelector("#bad");
const response = await fetch("/api/trips");
const data: unknown = await response.json();

const rows = Array.isArray(data) ? data : [];

for (const row of rows) {
  const item = document.createElement("li");
  item.textContent = JSON.stringify(row);
  const box = isTrip(row) ? good : bad;
  box?.append(item);
}
=== api.json
{
  "GET /api/trips": [
    { "city": "Түркістан", "price": 1800 },
    { "city": "Кентау", "price": "1200" },
    { "city": "Арыс" },
    { "city": "Ленгер", "price": 700 },
    null,
    "Сарыағаш"
  ]
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<section class="in">
  <h2>Өтті</h2>
  <ul id="good"></ul>
</section>
<section class="out">
  <h2>Тоқтатылды</h2>
  <ul id="bad"></ul>
</section>
=== style.css
body {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin: 0;
  padding: 14px;
  font-family: system-ui, sans-serif;
}
section {
  flex: 1 1 240px;
  padding: 10px 14px;
  border-top: 6px solid;
  border-radius: 6px;
  color: #1f2933;
}
.in { border-color: #2f7d4f; background: #e9f6ee; }
.out { border-color: #b3412f; background: #fbece8; }
h2 { margin: 0 0 6px; font-size: 1.1rem; }
ul { margin: 0; padding: 0; list-style: none; }
li { padding: 5px 0; font: 0.9rem ui-monospace, monospace; overflow-wrap: anywhere; }
:::

`isTrip` - **тип қорғаушысы** (type guard). Ол әр сұрақты өз ретімен қояды:

| Шарт | Нені тоқтатады |
|---|---|
| `typeof value !== "object"` | сан, мәтін, `undefined` |
| `value === null` | `null`: `typeof null` та `"object"` береді |
| `"city" in value` | өрісі жоқ объект |
| `typeof value.city === "string"` | өрісі бар, бірақ типі басқа объект |

Қайтару орнындағы `value is Trip` - **тип предикаты** (type predicate). Функция `true` қайтарса, TypeScript сол жерден бастап мәнді `Trip` деп есептейді. `boolean` деп жазсаң, жауап сол, бірақ тип тарылмайды.

Қорғаушы пішінді қарайды, мағынаны емес. Теріс баға да - сан. Мағынасы маңызды болса, шартты өзің қосасың: `value.price > 0`.

:::predict half
@ q: Қорғаушы асығыс жазылған. TypeScript қате таппады. Консольге не шығады?
=== main.ts
type Book = { title: string; pages: number };

function isBook(value: unknown): value is Book {
  return typeof value === "object" && value !== null && "title" in value;
}

const data: unknown = JSON.parse(`{ "title": "Дала құстары" }`);
if (isBook(data)) {
  console.log(data.pages * 2);
}
=== options
*! NaN
* 0
* null
* TypeError: data.pages is not a function
=== why
`value is Book` деген жазуға TypeScript сенеді, ал функцияның ішінде `pages` тексерілмегенін айтпайды. Объект өтіп кетті, `pages` өрісі - `undefined`, оны екіге көбейтсе, `NaN` шығады. Қорғаушының әр шартына өзің жауап бересің.
:::

Тізім келсе, екі жолдың бірін таңдайсың:

```ts
// Бір жолы бүлінсе, бәрінен бас тартамыз: төлемдер тізімінде қате болмауы керек
if (!Array.isArray(data) || !data.every(isTrip)) throw new Error("Тізім бүлінген");

// Дұрыс жолдарын ғана аламыз: касса бір қатеге бола жабылмайды
const trips = Array.isArray(data) ? data.filter(isTrip) : [];
```

Екеуінен кейін де нәтиженің типі - `Trip[]`.

:::deep Қорғаушыны әр типке қолмен жаза ма
Өрісі көп үлкен жобада оны Zod, Valibot сияқты кітапхана жасайды. Дерек бір рет сипатталады, одан тип те, тексеру де шығады. Ішінде дәл осы сұрақтар тұр: объект пе, өрісі бар ма, типі сай ма. Қолмен бір-екі қорғаушы жазған адам ондай кітапхананың хабарын оңай түсінеді.
:::

## Тип пен қорғаушысы бір файлда {#modules}

Бірінші мысалда `isTrip` бөлек файлда тұрғанын байқаған шығарсың. Енді сұраудың өзін де сонда көшірдік: `main.ts` сервер туралы ештеңе білмейді, тексерілген тізімді дайын алады.

:::live modules
@ kind: ts
@ view: both
@ note: `trip.ts` ішінде `Trip` типіне `seats: number;` өрісін қос, ал `main.ts` мәтінінің соңына `, ${trip.seats} орын` деп жаз. TypeScript үндеді ме? Ленгердің жолында не шықты? Қорғаушыны түзет.
=== main.ts
import { getTrips, type Trip } from "./trip.ts";

const list = document.querySelector("#trips");

function makeItem(trip: Trip): HTMLLIElement {
  const item = document.createElement("li");
  item.textContent = `${trip.city}: ${trip.price} теңге`;
  return item;
}

try {
  const trips = await getTrips();
  const items = trips.map(makeItem);
  list?.replaceChildren(...items);
} catch (error) {
  const reason = error instanceof Error
    ? error.message
    : "себебі белгісіз";
  list?.replaceChildren(`Ашылмады: ${reason}`);
}
=== trip.ts
export type Trip = { city: string; price: number };

export function isTrip(value: unknown): value is Trip {
  if (typeof value !== "object") return false;
  if (value === null) return false;
  return "city" in value && "price" in value
    && typeof value.city === "string"
    && typeof value.price === "number";
}

export async function getTrips(): Promise<Trip[]> {
  const response = await fetch("/api/trips");
  if (!response.ok) {
    throw new Error(`сервер коды ${response.status}`);
  }
  const data: unknown = await response.json();
  return Array.isArray(data) ? data.filter(isTrip) : [];
}
=== api.json
{
  "GET /api/trips": [
    { "city": "Түркістан", "price": 1800, "seats": 12 },
    { "city": "Ленгер", "price": 700 }
  ]
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Бүгінгі рейстер</h2>
<ul id="trips"></ul>
=== style.css
body {
  margin: 0;
  padding: 16px 20px;
  background: #14213d;
  color: #fff;
  font-family: system-ui, sans-serif;
}
h2 { margin: 0 0 10px; font-size: 1.3rem; }
ul { margin: 0; padding: 0; list-style: none; }
li { padding: 8px 0; border-top: 1px solid #45557d; font-size: 1.1rem; }
:::

Типке жаңа өріс қосылды, қорғаушы ескі күйінде қалды, ал TypeScript ескертпеді. Сол себепті бетте `undefined орын` шықты. Екеуі бір файлда, қатар тұрса, бірін өзгерткенде екіншісі де көз алдыңда болады.

Импорттағы екі нәрсеге назар аудар:

- `Trip` алдындағы `type` сөзі «бұл ат тек типтерге керек» дейді, сондықтан ол JavaScript-ке жетпей өшеді. Сөзді ұмытсаң, осы бетте код жүре береді, ал Vite пен Node `Trip` атын нағыз мән деп іздеп, қате береді.
- Файлдың аты кеңейтімімен жазылған: `"./trip.ts"`. Осылай жазсаң, код бұл бетте де, өз компьютеріңде де ашылады.

`catch` ұстаған `error` мәнінің де типі - `unknown`, өйткені JavaScript-те `throw` кез келген мәнді лақтыра алады. `instanceof Error` - оған арналған қорғаушы.

## Өз компьютеріңде {#own}

[Live Server](week-29.html) мұнда жетпейді: браузер `.ts` файлын түсінбейді. Осыған дейін типтерді осы беттің өзі тексеріп, өзі өшіріп келді. Өз компьютеріңде бұл жұмысты екі **пакет** (package) атқарады: `typescript` пен `vite`.

:::do
1. [nodejs.org](https://nodejs.org) сайтынан Node.js бағдарламасының LTS нұсқасын орнат. VS Code терминалында `node -v` деп тексер: `v24` не одан жаңа нұсқа шығуы керек.
2. Жоба жаса: `npm create vite@latest bilet -- --template vanilla-ts --no-interactive`. Сұрақ шықса, framework - Vanilla, variant - TypeScript деп жауап бер.
3. Бумасына кіріп, пакеттерін жүкте: `cd bilet`, сосын `npm install`.
4. `npm run dev` деп жаз. Терминал `http://localhost:5173/` сияқты мекенжай береді, соны браузерде аш.
5. `src/main.ts` ішін тазалап, осы сабақтағы бір мысалды сал, `index.html` ішіне керек элементтерін қос. Файлды сақтасаң, бет өзі жаңарады.
:::

`npm` - пакеттерді жүктейтін құрал, ол Node.js-пен бірге орнайды. Vite - **құрастырушы** (build tool): типтерді өшіріп, файлдарды браузер ашатын күйге келтіреді. Жобаның негізгі файлдары:

| Файл | Не үшін керек |
|---|---|
| `index.html` | бет, ішінде `src/main.ts` файлын қосатын `script` тегі бар |
| `src/main.ts` | сенің кодың осыдан басталады |
| `package.json` | пакеттердің тізімі мен `npm run` командалары |
| `tsconfig.json` | TypeScript баптауы: қай бума, қандай ережемен тексеріледі |

Типтерді кім тексеретінін шатастырмау керек:

| Кім | Не істейді |
|---|---|
| редактор | қатені жазып отырғанда көрсетеді, бірақ ашық тұрған файлда ғана |
| `npm run dev` | типтерді өшіріп, бетті ашады, оларды тексермейді |
| `npx tsc` | бүкіл жобаның типтерін тексереді |
| `npm run build` | алдымен `tsc`, қате болмаса, дайын сайтты `dist` бумасына салады |

:::warn
Бет ашылып тұр, демек типтер дұрыс деп ойлау. Vite `const price: number = "1200"` жолын да үндемей ашады. Сайтты біреуге көрсетпес бұрын `npx tsc` жаз: ештеңе шықпаса, тип қатесі жоқ.
:::

`/api/…` мекенжайлары осы курстың оқу серверінде ғана бар. Өз жобаңда `public` бумасына `trips.json` файлын салып, `fetch("/trips.json")` деп оқы. Ескі жобаны ашсаң, `tsconfig.json` ішінен `"strict": true` жолын ізде: TypeScript 5 және одан ескі нұсқаларда ол жазылмаса, `null` туралы хабарлар мүлде шықпайды.

:::deep `.ts` файлын Node өзі іске қоса ма
Иә, 24-нұсқада `node trip.ts` деп жаза бересің. Ол да типтерді тексермейді, оқып отырып өшіріп тастайды. Сондықтан екі нәрсе керек: импортта файлдың толық аты мен тип алдындағы `type` сөзі. Node ішінде бет жоқ, `document` деген ат та болмайды, демек мұнда есептейтін модульдерді ғана іске қосасың.
:::

Енді тапсырмалар. `dom.ts` ішіндегі `find` дайын тұрған жерде оны қолдана бер.

:::task radio
@ kind: ts
@ level: 1
@ type: fix
@ title: Жүргізушінің аты шықпай қалды
@ view: both
=== text
Мектеп радиосының беті ән мен жүргізушіні көрсетеді. `show` функциясы барлық бетке ортақ, ал `#guest` элементі қонақ келген күні ғана қосылады. Бүгін қонақ жоқ, сондықтан бағдарлама ортасында құлап, жүргізушінің аты шықпай тұр.

`show` функциясын түзет:

- элемент табылса, мәтінін жазып, `true` қайтарады;
- элемент жоқ болса, бетті құлатпай, `false` қайтарады.

Төмендегі үш шақыруды өзгертпе.
=== start main.ts
function show(selector: string, text: string): boolean {
  const element = document.querySelector(selector);
  element.textContent = text;
  return true;
}

show("#song", "Қазір: Алтай толқыны");
show("#guest", "Қонақ: Жанель");
show("#host", "Жүргізуші: Дәурен");
=== ref main.ts
function show(selector: string, text: string): boolean {
  const element = document.querySelector(selector);
  if (!element) return false;
  element.textContent = text;
  return true;
}

show("#song", "Қазір: Алтай толқыны");
show("#guest", "Қонақ: Жанель");
show("#host", "Жүргізуші: Дәурен");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Мектеп радиосы</h2>
<p id="song">Эфир басталмады</p>
<p id="host">Жүргізуші белгісіз</p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
#song { margin: 0; font-size: 1.4rem; font-weight: 700; color: #7a4b00; }
=== tests
- Ән мен жүргізушінің аты бетке шығады :: {
  const now = `${text($("#song"))}, ${text($("#host"))}`;
  return now === "Қазір: Алтай толқыны, Жүргізуші: Дәурен" || `Бетте қазір: «${now}»`;
  }
- Элемент табылса, мәтіні жаңарып, `true` қайтады :: {
  const r = show("#song", "Қазір: Жаңбыр");
  if (text($("#song")) !== "Қазір: Жаңбыр") return `#song ішінде «${text($("#song"))}» қалып қойды`;
  return r === true || `show("#song", …) нәтижесі - ${r}`;
  }
- Элемент жоқ болса, қатесіз `false` қайтады :: {
  const r = show("#phone", "Студия: 21-05");
  return r === false || `show("#phone", …) нәтижесі - ${r}`;
  }
=== hints
- Хабарды оқы: `element` ішінде `null` болуы мүмкін. Мәтінді жазбай тұрып сол жағдайды бөлек шеш.
- Элемент жоқ болса, функция бірден аяқталсын. Мұндай ерте қайтуды `if` пен `return` жасайды.
- Мәтін жазатын жолдың алдына `if (!element) return false;` деп қос.
=== after
Тексеруден кейін `element.textContent = text` жолы өзгерген жоқ, ал хабар жоғалды: ол жерге енді `null` жетпейді. `return false` болса, функцияны шақырған код элементтің табылмағанын біледі.
:::

:::task photos
@ kind: ts
@ level: 1
@ title: Он фото қанша тұрады?
@ view: both
=== text
Фотосалонда бір фото 45 теңге. `#photos` өрісіне сан терілген сайын `#total` ішінде жалпы баға шықсын: 10 фотоға `450 теңге`, өріс бос болса, `0 теңге`.

Екі элементті де алдымен тексер: `#photos` өріс болмаса не `#total` табылмаса, `throw` арқылы түсінікті хабар бер. `!`, `as` және `querySelector<…>` қолданбай жаз.
=== start main.ts
const price = 45;

// 1. #photos пен #total элементтерін тап
// 2. Екеуін тексер, біреуі жоқ болса, қате лақтыр
// 3. input оқиғасында бағаны жаңарт
=== ref main.ts
const price = 45;

const photos = document.querySelector("#photos");
const total = document.querySelector("#total");

if (!(photos instanceof HTMLInputElement) || !total) {
  throw new Error("Бетте #photos өрісі не #total элементі жоқ");
}

photos.addEventListener("input", () => {
  total.textContent = `${Number(photos.value) * price} теңге`;
});
=== ro index.html
<script type="module" src="main.ts"></script>
<h2>Фото шығару</h2>
<label for="photos">Фото саны</label>
<input id="photos" type="number" min="0" max="500">
<p>Бағасы: <strong id="total">0 теңге</strong></p>
=== tests
- 10 фото терілсе, `450 теңге` шығады :: {
  await type($("#photos"), "10");
  return text($("#total")) === "450 теңге" || `10 фотодан кейін бетте «${text($("#total"))}» тұр`;
  }
- Сан өзгерсе, баға да өзгереді :: {
  await type($("#photos"), "8");
  await type($("#photos"), "3");
  return text($("#total")) === "135 теңге" || `3 фотодан кейін бетте «${text($("#total"))}» тұр`;
  }
- Өріс босаса, `0 теңге` қалады :: {
  await type($("#photos"), "12");
  await type($("#photos"), "");
  return text($("#total")) === "0 теңге" || `Өріс бос кезде бетте «${text($("#total"))}» тұр`;
  }
- Элементтің түрі тексеріледі, жай уәде берілмейді :: {
  const code = src("main.ts");
  const found = [/\bas\s+HTML\w*/, /querySelector\s*<[^>]*>/, /\)\s*!|\b(?:photos|total)!/].map((re) => code.match(re)).find(Boolean);
  return !found || `Кодта \`${found[0].trim()}\` тұр: бұл тексеру емес, уәде`;
  }
=== hints
- `seats` мысалына ұқсас: екі элементті тауып, бір шартта тексересің.
- Өріске `instanceof HTMLInputElement` керек, сонда `photos.value` жұмыс істейді. `#total` үшін `null` емесін білу жетеді.
- Өрістің мәні - мәтін, оны `Number(photos.value)` арқылы санға айналдыр. Бос өрістен 0 шығады.
=== after
`photos` өрісіне `const` қолданғанымыз тегін емес: мұндай айнымалы өзгермейді, сондықтан TypeScript тексерудің нәтижесін тыңдаушының ішінде де есте сақтайды.
:::

:::task piano
@ kind: ts
@ level: 2
@ title: Пернетақтадағы күйсандық
@ view: page
=== text
Төрт пернесі бар шағын күйсандық. Нотаны экрандағы батырмамен де, пернетақтаның `a`, `s`, `d`, `f` пернелерімен де ойнауға болады. Ойналған ноталар `#tune` ішіне бос орын арқылы тізіледі: `до ре ми`.

Үш функция жазып, екі оқиғаға тыңдаушы қос:

- `play(key)` - перненің әрпін алып, `notes` ішінен нотасын табады, оны `#tune` соңына қосады. Ондай перне жоқ болса, ештеңе істемейді;
- `onKey(event)` - `document` тыңдайтын `keydown` оқиғасына;
- `onClick(event)` - `#keys` ішіндегі `click` оқиғасына: басылған батырманың `data-key` мәнін `play` функциясына береді.

Үшеуінің параметріне де типін жаз.
=== start main.ts
import { find } from "./dom.ts";

const keys = find("#keys", HTMLElement);
const tune = find("#tune", HTMLElement);

const notes = new Map<string, string>([
  ["a", "до"],
  ["s", "ре"],
  ["d", "ми"],
  ["f", "фа"],
]);

// play, onKey, onClick функцияларын осында жаз


// Тыңдаушыларды осында қос
=== ref main.ts
import { find } from "./dom.ts";

const keys = find("#keys", HTMLElement);
const tune = find("#tune", HTMLElement);

const notes = new Map<string, string>([
  ["a", "до"],
  ["s", "ре"],
  ["d", "ми"],
  ["f", "фа"],
]);

function play(key: string): void {
  const note = notes.get(key);
  if (note === undefined) return;
  tune.textContent = `${tune.textContent} ${note}`.trim();
}

function onKey(event: KeyboardEvent): void {
  play(event.key);
}

function onClick(event: PointerEvent): void {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button");
  play(button?.dataset.key ?? "");
}

document.addEventListener("keydown", onKey);
keys.addEventListener("click", onClick);
=== ro dom.ts
export function find<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (element instanceof type) return element;
  throw new Error(`${selector}: ${type.name} табылмады`);
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Күйсандық</h2>
<div id="keys">
  <button type="button" data-key="a">до <kbd>a</kbd></button>
  <button type="button" data-key="s">ре <kbd>s</kbd></button>
  <button type="button" data-key="d">ми <kbd>d</kbd></button>
  <button type="button" data-key="f">фа <kbd>f</kbd></button>
</div>
<p>Ойналғаны: <output id="tune"></output></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
h2 { margin: 0 0 10px; }
#keys {
  display: flex;
  gap: 4px;
  padding: 10px;
  border-radius: 10px;
  background: #2b2320;
  width: fit-content;
}
#keys button {
  display: grid;
  align-content: end;
  justify-items: center;
  width: 58px;
  height: 104px;
  padding: 0 0 10px;
  border: 0;
  border-radius: 0 0 8px 8px;
  background: #fffdf8;
  color: #2b2320;
  font: inherit;
}
#keys button:active { background: #f1d9a7; }
#tune { font-weight: 700; }
=== types
// `play` перненің әрпін қабылдайды, сан берілсе, қате шығуы керек
// @ts-expect-error
play(1);
play("a");
// `onKey` пернетақта оқиғасын қабылдауы керек
document.addEventListener("keydown", onKey);
// `onClick` басу оқиғасын қабылдауы керек
document.addEventListener("click", onClick);
=== tests
- Пернелер нотаны ретімен қосады :: {
  for (const key of ["a", "s", "d"]) await press(key);
  return text($("#tune")) === "до ре ми" || `a, s, d басылғанда бетте «${text($("#tune"))}» тұр`;
  }
- Экрандағы батырма да ойнайды :: {
  await click($("[data-key='f']"));
  await click($("[data-key='a']"));
  return text($("#tune")) === "фа до" || `фа мен до басылғанда бетте «${text($("#tune"))}» тұр`;
  }
- Батырмадағы әріптің үстін басса да, нота шығады :: {
  await click($("[data-key='s'] kbd"));
  return text($("#tune")) === "ре" || `ре батырмасының әрпі басылғанда бетте «${text($("#tune"))}» тұр`;
  }
- Басқа перне мен батырмалардың арасы ештеңе қоспайды :: {
  await press("z");
  await press("Shift");
  await click($("#keys"));
  return text($("#tune")) === "" || `Ештеңе шықпауы керек еді, бетте «${text($("#tune"))}» тұр`;
  }
=== hints
- `play` функциясынан баста: `notes.get(key)` нәтижесінің типі - `string | undefined`, демек алдымен жоғын тексересің.
- `onKey` параметрінің типі - `KeyboardEvent`, `onClick` параметрінің типі - `PointerEvent`. Перненің аты `event.key` ішінде.
- Батырманы табу: `event.target instanceof Element` тексеруінен кейін `event.target.closest("button")`, оның әрпі `button.dataset.key` ішінде тұр.
=== after
Екі оқиға екі түрлі мәлімет береді, бірақ екеуі де бір `play` функциясына келіп тоғысады. Оқиғаны оқитын код пен жұмыс істейтін код бөлек тұрса, ертең сенсорлы экранды қосу да оңай болады.
:::

:::task like
@ kind: ts
@ level: 2
@ type: fix
@ title: Жүрекшені басса, ештеңе болмайды
@ view: page
=== text
Мектептегі сурет көрмесінде әр суретке дауыс беруге болады. Оқушылар шағымданды: жүрекшенің не санның дәл үстін басса, дауыс қосылмайды, тек батырманың шетін басса ғана қосылады.

TypeScript қате көрсетпейді. Себебін тауып, `main.ts` файлын түзет: батырманың қай жері басылса да, сол суреттің дауысы бірге өсіп, `#last` ішінде суреттің аты шығуы керек. Суреттің атын басқанда ештеңе өзгермейді.
=== start main.ts
import { find } from "./dom.ts";

const works = find("#works", HTMLElement);
const last = find("#last", HTMLElement);

works.addEventListener("click", (event) => {
  if (!(event.target instanceof HTMLButtonElement)) return;
  const button = event.target;

  const count = button.querySelector("b");
  if (!count) return;
  count.textContent = String(Number(count.textContent) + 1);
  last.textContent = `Соңғы дауыс: ${button.dataset.work ?? "аты жоқ сурет"}`;
});
=== ref main.ts
import { find } from "./dom.ts";

const works = find("#works", HTMLElement);
const last = find("#last", HTMLElement);

works.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button");
  if (!button) return;

  const count = button.querySelector("b");
  if (!count) return;
  count.textContent = String(Number(count.textContent) + 1);
  last.textContent = `Соңғы дауыс: ${button.dataset.work ?? "аты жоқ сурет"}`;
});
=== ro dom.ts
export function find<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (element instanceof type) return element;
  throw new Error(`${selector}: ${type.name} табылмады`);
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Сурет көрмесі</h2>
<ul id="works">
  <li>
    <span>Алуа, «Тау бұлағы»</span>
    <button type="button" data-work="Тау бұлағы" aria-label="«Тау бұлағы» суретіне дауыс беру">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M12 21 3.5 12.4A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 8.5 6.4z"/>
      </svg>
      <b>0</b>
    </button>
  </li>
  <li>
    <span>Нұрлан, «Ескі көпір»</span>
    <button type="button" data-work="Ескі көпір" aria-label="«Ескі көпір» суретіне дауыс беру">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M12 21 3.5 12.4A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 8.5 6.4z"/>
      </svg>
      <b>0</b>
    </button>
  </li>
</ul>
<p id="last" role="status"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
ul { padding: 0; list-style: none; }
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  max-width: 380px;
  padding: 4px 0;
}
li button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  font: inherit;
}
svg { fill: #b3264a; }
=== tests
- Жүрекшенің дәл өзін басса да, дауыс қосылады :: {
  await click($("#works svg"));
  await click($("#works path"));
  const n = text($("#works b"));
  return n === "2" || `Жүрекше екі рет басылды, ал санауыш - ${n}`;
  }
- Санның үстін басса да, дауыс қосылады :: {
  await click($("#works b"));
  const n = text($("#works b"));
  return n === "1" || `Сан бір рет басылды, ал санауыш - ${n}`;
  }
- Батырманың шеті бұрынғыдай жұмыс істейді :: {
  await click($("#works button"));
  const n = text($("#works b"));
  return n === "1" || `Батырма бір рет басылды, ал санауыш - ${n}`;
  }
- Дауыс басылған суреттің өзіне беріледі :: {
  const [first, second] = $$("#works b");
  await click($$("#works svg")[1]);
  if (text(first) !== "0" || text(second) !== "1") return `Екінші сурет басылды, ал сандар: ${text(first)} және ${text(second)}`;
  return text($("#last")).includes("Ескі көпір") || `#last ішінде «${text($("#last"))}» тұр`;
  }
- Суреттің аты басылса, ештеңе өзгермейді :: {
  await click($("#works span"));
  await click($("#works li"));
  const all = $$("#works b").map((x) => text(x)).join(", ");
  return (all === "0, 0" && text($("#last")) === "") || `Сандар: ${all}, #last ішінде: «${text($("#last"))}»`;
  }
=== hints
- Бірінші жолға `console.log(event.target);` деп қосып, жүрекше мен батырманың шетін кезек басып көр. Екеуінде не шықты?
- Басылған элемент `svg`, `path` не `b` болуы мүмкін. Бәрі - `Element`, бірақ `HTMLButtonElement` емес.
- Шартта `Element` деп тексер, сосын `const button = event.target.closest("button");` арқылы батырмаға көтеріл. Батырма табылмаса, `return`.
=== after
Мұндай қатені типтер таппайды: `HTMLButtonElement` деген шарт дұрыс жазылған, тек ойланбаған жағдайды өткізіп жіберді. Сондықтан батырманы өзің жасасаң, белгішесінің үстін де басып тексер.
:::

:::task pets
@ kind: ts
@ level: 2
@ title: Баспананың тізімі
@ view: page
=== text
Жануарлар баспанасының сервері мынадай жазбалар жібереді:

```json
{ "name": "Мойнақ", "age": 3, "vaccinated": true, "note": "Балаға үйір" }
```

`note` кейбір жазбада болмайды. Тізімді қолмен толтырады, сондықтан қателері көп: бірінде жасы мәтін болып жазылған, бірінде екпе туралы өріс жоқ.

`pet.ts` ішіндегі `isPet` қорғаушысын жаз:

- `name` - мәтін, `age` - сан, `vaccinated` - логикалық мән;
- `note` болмаса да жарайды, ал болса, мәтін болуы керек;
- `null`, сан, мәтін, `undefined` берілсе, қате шықпай, `false` қайтады.
=== start pet.ts
export type Pet = {
  name: string;
  age: number;
  vaccinated: boolean;
  note?: string;
};

export function isPet(value: unknown): value is Pet {
  return true;
}
=== ref pet.ts
export type Pet = {
  name: string;
  age: number;
  vaccinated: boolean;
  note?: string;
};

export function isPet(value: unknown): value is Pet {
  if (typeof value !== "object" || value === null) return false;
  if (!("name" in value) || typeof value.name !== "string") return false;
  if (!("age" in value) || typeof value.age !== "number") return false;
  if (!("vaccinated" in value) || typeof value.vaccinated !== "boolean") return false;
  return !("note" in value) || typeof value.note === "string";
}
=== ro main.ts
// Дайын файл: тізімді серверден алып, isPet өткізген жазбаларды ғана көрсетеді
import { isPet, type Pet } from "./pet.ts";

function makeCard(pet: Pet): HTMLLIElement {
  const card = document.createElement("li");
  const name = document.createElement("strong");
  name.textContent = pet.name;
  const vaccine = pet.vaccinated ? "екпесі бар" : "екпесі жоқ";
  card.append(name, ` - ${pet.age.toFixed(0)} жаста, ${vaccine}. ${pet.note ?? ""}`);
  return card;
}

const response = await fetch("/api/pets");
const data: unknown = await response.json();
const pets = Array.isArray(data) ? data.filter(isPet) : [];
document.querySelector("#pets")?.replaceChildren(...pets.map(makeCard));
=== ro api.json
{
  "GET /api/pets": [
    { "name": "Мойнақ", "age": 3, "vaccinated": true, "note": "Балаға үйір" },
    { "name": "Мысықай", "age": "екі", "vaccinated": true },
    { "name": "Ақтөс", "age": 5, "vaccinated": false },
    { "name": "Тарғыл", "age": 1 },
    null
  ]
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Үй іздеп жүргендер</h2>
<ul id="pets"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
ul { display: grid; gap: 8px; max-width: 420px; padding: 0; list-style: none; }
li { padding: 10px 14px; border-left: 5px solid #2f7d4f; background: #eef6f0; color: #1f2933; }
=== types
// `isPet` бұрынғыдай тип қорғаушысы болуы керек: `value is Pet`
const _guard: (value: unknown) => value is Pet = isPet;
=== tests
- Толық жазба да, `note` өрісі жоқ жазба да өтеді :: {
  const good = [{ name: "Мойнақ", age: 3, vaccinated: true, note: "Балаға үйір" }, { name: "Ақтөс", age: 5, vaccinated: false }, { name: "Күшік", age: 0, vaccinated: false, note: "" }];
  const bad = good.find((x) => isPet(x) !== true);
  return !bad || `Мына дұрыс жазба өтпей қалды: ${JSON.stringify(bad)}`;
  }
- Өрісі жоқ жазба өтпейді :: {
  const list = [{ age: 3, vaccinated: true }, { name: "Тарғыл", vaccinated: true }, { name: "Тарғыл", age: 1 }, {}];
  const bad = list.find((x) => isPet(x) !== false);
  return !bad || `Мына жазба өтіп кетті: ${JSON.stringify(bad)}`;
  }
- Өрістің типі басқа болса, өтпейді :: {
  const list = [{ name: 7, age: 3, vaccinated: true }, { name: "Тарғыл", age: "1", vaccinated: true }, { name: "Тарғыл", age: 1, vaccinated: "иә" }, { name: "Тарғыл", age: 1, vaccinated: true, note: 5 }];
  const bad = list.find((x) => isPet(x) !== false);
  return !bad || `Мына жазба өтіп кетті: ${JSON.stringify(bad)}`;
  }
- Объект емес мәнге `false` қайтады :: {
  const list = [null, undefined, 42, "Мойнақ", true];
  const bad = list.find((x) => isPet(x) !== false);
  return bad === undefined && isPet(undefined) === false && isPet(null) === false || `isPet(${JSON.stringify(bad)}) false қайтаруы керек еді`;
  }
- Бетте дұрыс екі жазба ғана тұр :: {
  const names = $$("#pets strong").map((x) => text(x)).join(", ");
  return names === "Мойнақ, Ақтөс" || `Бетте: «${names || "ешкім"}»`;
  }
=== hints
- Алдымен объект емес мәндерді шығарып таста: `typeof value !== "object" || value === null`. Содан кейін ғана өрістерге көш.
- Әр міндетті өріске екі сұрақ қойылады: бар ма (`"age" in value`) және типі сай ма (`typeof value.age === "number"`).
- `note` үшін: өріс мүлде жоқ не ол - мәтін. Код түрінде `!("note" in value) || typeof value.note === "string"`.
=== after
Міндетті емес өрістің шарты басқаша оқылады: «жоқ не дұрыс». Екпе туралы дерек қате болып кетсе, адам алданып қалады, сондықтан мұндай жолды көрсетпеген дұрыс.
:::

:::task ticket
@ kind: ts
@ level: 2
@ type: fix
@ title: Қорғаушыны алдап өт
@ view: page
=== text
Концерттің есігінде `isTicket` қорғаушысы тұр. Ол билетте `code` мен `row` өрістері бар-жоғын ғана қарайды. Өз кодыңды мықтаудың ең жақсы жолы - оны өзің алдап көру.

1. `api.json` тізімінің соңына жалған билет қос: екі өрісі де бар, бірақ кемінде біреуінің типі қате. Іске қосып, бетте не болғанын көр.
2. `ticket.ts` ішіндегі қорғаушыны түзет. Енді жалған билеттің орнында `Билет жарамсыз` деген жазу тұрады.

Алғашқы екі билет дұрыс, олар бұрынғыдай өтуі керек.
=== start api.json
{
  "GET /api/tickets": [
    { "code": "a-17", "row": 2 },
    { "code": "c-04", "row": 9 }
  ]
}
=== ref api.json
{
  "GET /api/tickets": [
    { "code": "a-17", "row": 2 },
    { "code": "c-04", "row": 9 },
    { "code": 17, "row": "алдыңғы" }
  ]
}
=== start ticket.ts
export type Ticket = { code: string; row: number };

export function isTicket(value: unknown): value is Ticket {
  return typeof value === "object" && value !== null
    && "code" in value
    && "row" in value;
}
=== ref ticket.ts
export type Ticket = { code: string; row: number };

export function isTicket(value: unknown): value is Ticket {
  return typeof value === "object" && value !== null
    && "code" in value && typeof value.code === "string"
    && "row" in value && typeof value.row === "number";
}
=== ro main.ts
// Дайын файл: билеттерді серверден алып, кімнің қай қатарға отыратынын жазады
import { isTicket } from "./ticket.ts";

const list = document.querySelector("#tickets");
const response = await fetch("/api/tickets");
const data: unknown = await response.json();

for (const ticket of Array.isArray(data) ? data : []) {
  const item = document.createElement("li");
  item.textContent = isTicket(ticket)
    ? `${ticket.code.toUpperCase()} билеті: ${ticket.row.toFixed(0)}-қатар`
    : "Билет жарамсыз";
  list?.append(item);
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Концерт басталуға 10 минут</h2>
<ol id="tickets"></ol>
=== ro style.css
body { font-family: system-ui, sans-serif; }
li { padding: 4px 0; font-size: 1.05rem; }
=== types
// `isTicket` бұрынғыдай тип қорғаушысы болуы керек: `value is Ticket`
const _guard: (value: unknown) => value is Ticket = isTicket;
=== tests
- `api.json` ішінде қорғаушыны алдайтын жалған билет бар :: {
  const list = JSON.parse(src("api.json"))["GET /api/tickets"];
  if (!Array.isArray(list)) return "`GET /api/tickets` ішінде тізім болуы керек";
  const fake = list.filter((x) => x && typeof x === "object" && "code" in x && "row" in x && (typeof x.code !== "string" || typeof x.row !== "number"));
  return fake.length > 0 || "Екі өрісі де бар, бірақ типі қате билет әлі жоқ";
  }
- Алғашқы екі билет бұрынғыдай өтеді :: {
  const now = $$("#tickets li").slice(0, 2).map((x) => text(x)).join(" / ");
  return now === "A-17 билеті: 2-қатар / C-04 билеті: 9-қатар" || `Алғашқы екі жол қазір: «${now}»`;
  }
- Жалған билеттің орнында `Билет жарамсыз` тұр :: {
  const list = JSON.parse(src("api.json"))["GET /api/tickets"];
  const bad = list.filter((x) => !x || typeof x.code !== "string" || typeof x.row !== "number").length;
  const lines = $$("#tickets li").map((x) => text(x));
  if (lines.length < list.length) return `Тізімде ${list.length} билет бар, ал бетте ${lines.length} жол шықты`;
  const shown = lines.filter((x) => x === "Билет жарамсыз").length;
  return (bad > 0 && shown === bad) || `Жалған билет: ${bad}, ал «Билет жарамсыз» жолы: ${shown}`;
  }
- Қорғаушы бөтен жалған билеттерді де ұстайды :: {
  const list = [{ code: 17, row: 2 }, { code: "a-17", row: "2" }, { code: null, row: 3 }, { code: "b-01", row: null }, { code: "b-01" }, null];
  const bad = list.find((x) => isTicket(x) !== false);
  return bad === undefined || `Мына билет өтіп кетті: ${JSON.stringify(bad)}`;
  }
=== hints
- JSON тізімінің соңғы жолынан кейін үтір қойып, жаңа объект жаз. Мысалы, `code` орнына тырнақшасыз сан бер.
- Бетте не болғанына қара: қорғаушы өткізген билетте `toUpperCase` не `toFixed` табылмаса, бағдарлама сол жерде тоқтайды, артындағы билеттер де шықпайды.
- Қорғаушыда әр өріске екінші сұрақ қос: `"code" in value && typeof value.code === "string"`. `row` үшін `"number"`.
=== after
Сен қазір өз кодыңа сынақ дерегін ойлап таптың. Тәжірибелі әзірлеуші де функцияны осылай тексереді: алдымен оны қалай бұзуға болатынын іздейді, сосын сол жерді бекітеді.
:::

:::task loader
@ kind: ts
@ level: 3
@ title: Бір функция, екі тізім
@ view: page
=== text
Мектептің бетінде екі тізім бар: үйірмелер мен асхана мәзірі. Екеуі екі мекенжайдан келеді, пішіндері де бөлек, ал жүктеу реті бірдей. Сол ретті бір ғана `getList(url, guard)` функциясына жина.

- `url` мекенжайына сұрау жібереді.
- `response.ok` жалған болса, `Error` лақтырады. Хабарында мекенжай мен күй коды тұрады: `/api/menu: 500`.
- Жауап тізім болмаса, `Error` лақтырады: `/api/menu: тізім келген жоқ`.
- Тізімнің `guard` қорғаушысынан өткен жолдарын ғана қайтарады.
- Нәтиженің типі берілген қорғаушыдан белгілі болады: `isClub` берілсе, `Club[]`, ал `isDish` берілсе, `Dish[]`.

`main.ts` пен `guards.ts` дайын, оларды оқып шық.
=== start load.ts
export async function getList(url: string, guard: unknown): Promise<unknown[]> {
  const response = await fetch(url);
  return response.json();
}
=== ref load.ts
export async function getList<T>(
  url: string,
  guard: (value: unknown) => value is T,
): Promise<T[]> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);

  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error(`${url}: тізім келген жоқ`);

  return data.filter(guard);
}
=== ro guards.ts
// Дайын файл: екі пішін және олардың қорғаушылары
export type Club = { title: string; day: string };
export type Dish = { dish: string; price: number };

export function isClub(value: unknown): value is Club {
  return typeof value === "object" && value !== null
    && "title" in value && typeof value.title === "string"
    && "day" in value && typeof value.day === "string";
}

export function isDish(value: unknown): value is Dish {
  return typeof value === "object" && value !== null
    && "dish" in value && typeof value.dish === "string"
    && "price" in value && typeof value.price === "number";
}
=== ro main.ts
// Дайын файл: екі тізімді де getList арқылы алып, бетке шығарады
import { getList } from "./load.ts";
import { isClub, isDish } from "./guards.ts";

function show(selector: string, lines: string[]): void {
  const items = lines.map((line) => {
    const item = document.createElement("li");
    item.textContent = line;
    return item;
  });
  document.querySelector(selector)?.replaceChildren(...items);
}

const reason = (error: unknown) => (error instanceof Error ? error.message : "белгісіз қате");

async function showClubs(): Promise<void> {
  try {
    const clubs = await getList("/api/clubs", isClub);
    show("#clubs", clubs.map((club) => `${club.title}, ${club.day}`));
  } catch (error) {
    show("#clubs", [`Тізім ашылмады. ${reason(error)}`]);
  }
}

async function showMenu(): Promise<void> {
  try {
    const dishes = await getList("/api/menu", isDish);
    show("#menu", dishes.map((item) => `${item.dish}: ${item.price} теңге`));
  } catch (error) {
    show("#menu", [`Тізім ашылмады. ${reason(error)}`]);
  }
}

await Promise.all([showClubs(), showMenu()]);
=== ro api.json
{
  "GET /api/clubs": [
    { "title": "Робот техникасы", "day": "сейсенбі" },
    { "title": "Домбыра", "day": "бейсенбі" },
    { "title": "Шахмат" }
  ],
  "GET /api/menu": [
    { "dish": "Сорпа", "price": 450 },
    { "dish": "Палау", "price": "650" },
    { "dish": "Компот", "price": 120 }
  ]
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<section>
  <h2>Үйірмелер</h2>
  <ul id="clubs"></ul>
</section>
<section>
  <h2>Асхана</h2>
  <ul id="menu"></ul>
</section>
=== ro style.css
body { display: flex; flex-wrap: wrap; gap: 16px; font-family: system-ui, sans-serif; }
section {
  flex: 1 1 200px;
  padding: 10px 16px;
  border-radius: 10px;
  background: #eef3fb;
  color: #1f2933;
}
h2 { margin: 0; font-size: 1.1rem; }
ul { padding-left: 18px; }
=== types
import { getList } from "./load.ts";
import { isClub, isDish, type Club, type Dish } from "./guards.ts";

const clubs = getList("/api/clubs", isClub);
const dishes = getList("/api/menu", isDish);
// `isClub` берілсе, нәтиже `Club[]` болуы керек
type AoCheck1 = Expect<Equal<typeof clubs, Promise<Club[]>>>;
// `isDish` берілсе, нәтиже `Dish[]` болуы керек
type AoCheck2 = Expect<Equal<typeof dishes, Promise<Dish[]>>>;
// Қорғаушы емес функция берілсе, қате шығуы керек
// @ts-expect-error
getList("/api/clubs", () => true);
// Қорғаушы берілмесе, қате шығуы керек
// @ts-expect-error
getList("/api/clubs");
=== tests
- Бетте екі тізімнің дұрыс жолдары ғана тұр :: {
  await wait(120);
  const now = $$("#clubs li, #menu li").map((x) => text(x)).join(" / ");
  return now === "Робот техникасы, сейсенбі / Домбыра, бейсенбі / Сорпа: 450 теңге / Компот: 120 теңге" || `Бетте қазір: «${now}»`;
  }
- Кез келген мекенжай мен қорғаушыға жарайды :: {
  server.set("GET /api/numbers", { body: [4, "бес", 6, null] });
  const r = await getList("/api/numbers", (x) => typeof x === "number");
  return eq(r, [4, 6]) || `[4, "бес", 6, null] тізімінен сандар сұралды, келгені: ${JSON.stringify(r)}`;
  }
- Сервер 500 десе, хабарда мекенжай мен код тұрады :: {
  server.fail("GET /api/menu", 500);
  const r = await getList("/api/menu", (x) => true).then((x) => `қате лақтырылмады, нәтиже: ${JSON.stringify(x)}`, (e) => e.message);
  return r === "/api/menu: 500" || `Күткен хабар: «/api/menu: 500», шыққаны: «${r}»`;
  }
- Тізім орнына объект келсе, қате лақтырылады :: {
  server.set("GET /api/menu", { body: { error: "демалыс" } });
  const r = await getList("/api/menu", (x) => true).then((x) => `қате лақтырылмады, нәтиже: ${JSON.stringify(x)}`, (e) => e.message);
  return r === "/api/menu: тізім келген жоқ" || `Күткен хабар: «/api/menu: тізім келген жоқ», шыққаны: «${r}»`;
  }
=== hints
- Алдымен типсіз тірлікті жаса: күй кодын тексер, жауапты `unknown` деп ал, тізім екенін тексер, сосын `filter` қолдан.
- Нәтиженің типі қорғаушыға байланысты, демек функцияға тип параметрі керек: `getList<T>(…): Promise<T[]>`.
- Екінші параметрдің типі - қорғаушының өзінің пішіні: `guard: (value: unknown) => value is T`. Сонда `data.filter(guard)` нәтижесі `T[]` болады.
=== after
`getList` не үйірмені, не тағамды білмейді, сонда да нәтиженің типі дәл шығады: оны `T` қорғаушыдан алып келеді. Осындай бір функция үлкен жобада ондаған мекенжайға қызмет етеді.
:::

:::task own
@ kind: ts
@ level: 3
@ title: Сервері де, беті де өзіңдікі
@ view: page
=== text
Тақырыпты өзің таңда: ойындар, әндер, кітаптар, саябақтар. Деректі де, оны көрсететін бетті де өзің жасайсың.

- `api.json` ішінде `GET /api/items` тізімі бар: кемінде 4 дұрыс жол және кемінде 1 әдейі бүлінген жол.
- `Item` типінде кемінде үш өріс бар, олардың ішінде мәтін де, сан да кездеседі.
- `isItem` қорғаушысы `Item` типінің әр өрісін тексереді.
- `load` функциясы тізімді алып келеді. Күтіп тұрғанда `#status` ішінде `Жүктеліп жатыр…`, біткенде `Өтпеген жол: 1` сияқты сан тұрады.
- `#list` ішінде дұрыс жолдар ғана, әрқайсысы бөлек `li`. Мәтінді `textContent` арқылы жаз.
- Сервер қате қайтарса, тізім босап, `#status` ішінде қате туралы сөйлем шығады.
- `load` бет ашылғанда да, «Жаңарту» батырмасы басылғанда да жұмыс істейді.

Нағыз адамдардың аты-жөні мен телефонын жазба.
=== start main.ts
import { find } from "./dom.ts";

const list = find("#list", HTMLElement);
const status = find("#status", HTMLElement);
const refresh = find("#refresh", HTMLButtonElement);

type Item = {
  title: string;
};

function isItem(value: unknown): value is Item {
  return false;
}

async function load(): Promise<void> {
  // осында жаз
}

refresh.addEventListener("click", load);
await load();
=== ref main.ts
import { find } from "./dom.ts";

const list = find("#list", HTMLElement);
const status = find("#status", HTMLElement);
const refresh = find("#refresh", HTMLButtonElement);

type Item = {
  title: string;
  players: number;
  minutes: number;
};

function isItem(value: unknown): value is Item {
  return typeof value === "object" && value !== null
    && "title" in value && typeof value.title === "string"
    && "players" in value && typeof value.players === "number"
    && "minutes" in value && typeof value.minutes === "number";
}

function makeRow(item: Item): HTMLLIElement {
  const row = document.createElement("li");
  row.textContent = `${item.title}: ${item.players} ойыншы, ${item.minutes} минут`;
  return row;
}

async function load(): Promise<void> {
  status.textContent = "Жүктеліп жатыр…";
  try {
    const response = await fetch("/api/items");
    if (!response.ok) throw new Error(`Сервер ${response.status} деп жауап берді`);
    const data: unknown = await response.json();
    if (!Array.isArray(data)) throw new Error("Сервер тізім жіберген жоқ");

    const items = data.filter(isItem);
    list.replaceChildren(...items.map(makeRow));
    status.textContent = `Өтпеген жол: ${data.length - items.length}`;
  } catch (error) {
    list.replaceChildren();
    status.textContent = error instanceof Error ? error.message : "Белгісіз қате шықты";
  }
}

refresh.addEventListener("click", load);
await load();
=== start api.json
{
  "GET /api/items": []
}
=== ref api.json
{
  "GET /api/items": [
    { "title": "Тоғызқұмалақ", "players": 2, "minutes": 40 },
    { "title": "Асық ату", "players": 4, "minutes": 20 },
    { "title": "Шахмат", "players": 2, "minutes": 30 },
    { "title": "Арқан тарту", "players": 16, "minutes": 5 },
    { "title": "Доп қуу", "players": "көп", "minutes": 60 }
  ]
}
=== ro dom.ts
export function find<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (element instanceof type) return element;
  throw new Error(`${selector}: ${type.name} табылмады`);
}
=== start index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<h2>Менің тізімім</h2>
<button type="button" id="refresh">Жаңарту</button>
<p id="status" role="status"></p>
<ul id="list"></ul>
=== start style.css
body { font-family: system-ui, sans-serif; }
button { min-height: 44px; padding: 0 18px; font: inherit; }
=== tests
- `api.json` ішінде кемінде 4 дұрыс, 1 бүлінген жол бар :: {
  const rows = JSON.parse(src("api.json"))["GET /api/items"];
  if (!Array.isArray(rows)) return "`GET /api/items` ішінде тізім болуы керек";
  const good = rows.filter((x) => isItem(x)).length;
  return (good >= 4 && rows.length > good) || `Қорғаушыдан өткені - ${good}, өтпегені - ${rows.length - good}`;
  }
- Жолда кемінде үш өріс, мәтін де, сан да бар :: {
  const row = JSON.parse(src("api.json"))["GET /api/items"].find((x) => isItem(x));
  if (!row) return "Қорғаушыдан өткен бірде-бір жол жоқ";
  const kinds = Object.values(row).map((x) => typeof x);
  return (kinds.length >= 3 && kinds.includes("string") && kinds.includes("number")) || `Бірінші жолдың өрістері: ${kinds.join(", ")}`;
  }
- Қорғаушы әр өрістің типін тексереді :: {
  const row = JSON.parse(src("api.json"))["GET /api/items"].find((x) => isItem(x));
  if (!row) return "Қорғаушыдан өткен бірде-бір жол жоқ";
  const wrong = Object.keys(row).find((k) => isItem({ ...row, [k]: typeof row[k] === "number" ? "7" : 7 }) !== false);
  if (wrong) return `\`${wrong}\` өрісіне басқа типтегі мән берілсе де, қорғаушы өткізіп жіберді`;
  return isItem(null) === false && isItem("мәтін") === false || "Қорғаушы объект емес мәнді өткізіп жіберді";
  }
- Бетте дұрыс жолдар мен өтпегендерінің саны тұр :: {
  await load();
  const rows = JSON.parse(src("api.json"))["GET /api/items"];
  const good = rows.filter((x) => isItem(x)).length;
  if ($$("#list li").length !== good || !good) return `Дұрыс жол - ${good}, ал бетте ${$$("#list li").length} \`li\` бар`;
  return text($("#status")).includes(`Өтпеген жол: ${rows.length - good}`) || `#status ішінде «${text($("#status"))}» тұр`;
  }
- «Жаңарту» басылса, жаңа жауап көрінеді :: {
  const row = JSON.parse(src("api.json"))["GET /api/items"].find((x) => isItem(x));
  if (!row) return "Қорғаушыдан өткен бірде-бір жол жоқ";
  server.set("GET /api/items", { body: [row, null, "бөтен мәтін"] });
  await click($("#refresh"));
  await wait(150);
  const now = `${$$("#list li").length} жол, «${text($("#status"))}»`;
  return ($$("#list li").length === 1 && text($("#status")).includes("Өтпеген жол: 2")) || `Сервер 1 дұрыс, 2 бүлінген жол жіберді, ал бетте ${now}`;
  }
- Күтіп тұрғанда `Жүктеліп жатыр…` жазуы тұрады :: {
  server.delay(200);
  const done = load();
  await tick();
  const now = text($("#status"));
  await done;
  return now.includes("Жүктеліп жатыр") || `Сұрау кетіп тұрғанда #status ішінде «${now}» тұрды`;
  }
- Сервер қате қайтарса, тізім босап, себебі жазылады :: {
  server.fail("GET /api/items", 503);
  await load();
  const now = text($("#status"));
  if ($$("#list li").length) return `Қатеден кейін тізімде ${$$("#list li").length} жол қалып қойды`;
  return (now !== "" && !/Жүктеліп|Өтпеген жол/.test(now)) || `Қатеден кейін #status ішінде «${now}» тұр`;
  }
=== hints
- Дерекпен баста: `api.json` ішіне бес жол жаз, біреуінің бір өрісін әдейі бүлдір. Сосын `Item` типін сол жолға қарап толтыр.
- `load` ішіндегі рет: күту жазуы, сұрау, `response.ok`, `unknown`, тізім екенін тексеру, `filter(isItem)`, бетке шығару. Бәрі `try` ішінде.
- Өтпеген жолдың саны: `data.length - items.length`. `catch` ішінде `list.replaceChildren()` тізімді босатады, себебін `error instanceof Error` тексеруінен кейін жаз.
=== after
Енді `api.json` ішінен үтірді өшіріп, не бір өрістің атын өзгертіп көр. Бет құламай, не болғанын айтып тұрса, шекарадағы күзет мықты.
:::

:::quiz
1. `index.html` ішінде `<p id="total">` анық тұр. Сонда да `document.querySelector("#total")` типі неге `Element | null`?
a) Абзацтың ішіндегі мәтін бос болуы мүмкін
b) TypeScript `index.html` файлын оқымайды !
c) Модуль бет дайын болмай тұрып орындалады
d) `id` бойынша іздеуде тип табылмайды
> TypeScript тек кодты көреді, сондықтан элементтің бар-жоғы оған белгісіз. Модуль бет оқылып болған соң орындалады, демек себеп уақытта емес.

2. Төрт жолдың қайсысы код орындалып тұрғанда элементтің шынымен өріс екенін тексереді?
```ts
const first = document.querySelector<HTMLInputElement>("#age");
const second = document.querySelector("#age") as HTMLInputElement;
const third = document.querySelector("#age")!;
const fourth = find("#age", HTMLInputElement);
```
a) `first`
b) `second`
c) `third`
d) `fourth` !
> Алғашқы үшеуі типтерге ғана қатысты, JavaScript-ке айналғанда өшеді. `find` ішінде `instanceof` бар, ол орындалып тұрып тексереді, сай келмесе, қате лақтырады.

3. Батырманың ішінде SVG белгіше бар. Белгішенің үстін басқанда да жұмыс істейтін код қайсысы?
a) `event.target instanceof HTMLButtonElement` деп тексеріп, `event.target` қолдану
b) `event.target instanceof HTMLElement` деп тексеріп, `closest("button")` шақыру
c) `event.target instanceof Element` деп тексеріп, `closest("button")` шақыру !
d) `event.target` мәнін тексермей, `dataset` өрісін бірден оқу
> Басылған элемент - `svg`. Ол `Element`, бірақ `HTMLElement` емес, сондықтан екінші нұсқа да шықпай қалады.

4. Сервер `price` өрісін `cost` деп атай бастады, ал кодта `const trip: Trip = await response.json();` тұр. Не болады?
a) `response.json()` бірден қате лақтырады
b) TypeScript осы жолдың астын қызыл сызады
c) `price` өрісі өздігінен `0` болып толады
d) Бұл жол өтіп кетеді, `undefined` кейін шығады !
> `response.json()` типі - `any`, ол `Trip` типіне сөзсіз сыяды. Қате пайда болған жерінен емес, `trip.price` қолданылған алыс жолдан көрінеді.

5. Қорғаушыда `typeof value === "object"` шартынан кейін неге `value !== null` тұрады?
a) `typeof null` та `"object"` болып шығады !
b) `null` мәнін JSON ішінде жіберуге болмайды
c) Оны жазбаса, массив өтіп кетеді
d) Бұл шарт кодты жылдамдатады
> Екінші шарт болмаса, `null` ары қарай өтіп, `"city" in value` қате лақтырады. Массивті ол тоқтатпайды: массив те объект, оны өрістерін тексеру ұстайды.

6. `Trip` типіне `seats: number` өрісі қосылды, ал `isTrip` өзгермеді. Не болады?
a) TypeScript `isTrip` функциясының астын сызады
b) Қорғаушы жаңа өрісті өзі тексере бастайды
c) `seats` өрісі жоқ жол да өте береді !
d) Тізімнің барлық жолы өтпей қалады
> `value is Trip` жазуына TypeScript сенеді, ішіндегі шарттардың толық екенін тексермейді. Сондықтан тип пен қорғаушы қатар тұрады және бірге өзгереді.

7. Мына мәндердің қайсысын код орындалып тұрғанда тексерудің қажеті жоқ?
a) Кодтың өзінде жазылған `const price = 1800` !
b) `localStorage` ішінен оқылған себет
c) Адам формаға терген жасы
d) Серверден келген рейстер тізімі
> Бірінші мән бағдарламаның ішінде туған, оны TypeScript көріп тұр. Қалған үшеуі сенім шекарасынан өтеді: оларды адам, ескі нұсқа не басқа бағдарлама өзгерте алады.

8. `npm run dev` жұмыс істеп тұр, бет ашылды, батырмалар да дұрыс. Типтер туралы не айтуға болады?
a) Тип қатесі жоқ, әйтпесе бет ашылмас еді
b) Әзірге ештеңе, оны `npx tsc` айтады !
c) Тек `main.ts` файлының типтері тексерілді
d) Типтерді қазір браузер тексеріп жатыр
> Vite типтерді тексермей өшіреді, сондықтан бет қатесі бар кодпен де ашыла береді. Браузерге тип мүлде жетпейді.
:::
