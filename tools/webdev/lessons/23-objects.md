---
stage: js
title: Объектілер және JSON
lead: Кітаптың атауы, авторы мен бет саны бір мәнде бірге жүреді. Кітапхана сөресін объектілер массивінен құрып, одан іздейсің, кілті бойынша санайсың, бәрін бір мәтінге айналдырасың. Соңында өз топтамаңнан іздейтін бет жасайсың.
time: 75
goals:
- Бір нәрсе туралы мәліметтерді объектіге жинап, оқу, өзгерту және қосу
- Ішкі объектіге `?.` арқылы жетіп, мәні жоқ жерде кодты тоқтатпау
- Объектіні бөлшектеп алу, бастапқысын бұзбай өзгертілген көшірмесін жасау
- Объектілер массивін сүзу, сұрыптау, кілті бойынша санау
- Деректі JSON мәтініне айналдырып, қайта оқу
terms:
- объект | object | Бір нәрсе туралы бірнеше мәліметті аттарымен бірге ұстайтын мән.
- қасиет | property | Аты мен мәнінен тұратын жұп, мысалы `pages: 276`.
- кілт | key | Жұптың сол жағындағы ат. Мәнді сол арқылы табасың.
- ішкі объект | nested object | Басқа объектінің қасиеті болып тұрған, өз қасиеттері бар мән.
- қауіпсіз тізбек | optional chaining | `?.` белгісі: сол жағында `null` не `undefined` тұрса, код тоқтамайды, `undefined` қайтады.
- бөлшектеп алу | destructuring | Керек мәндерді бір жолда бөлек айнымалыларға шығару: `const { title, pages } = book;`.
- JSON | JavaScript Object Notation | Деректі файлда сақтауға, желімен жіберуге арналған мәтін пішімі.
recap:
- Объект үтірмен бөлінген `кілт: мән` жұптарынан тұрады. Аты белгілі қасиет нүктемен оқылады, аты айнымалыда тұрса, тік жақшамен: `book.title`, `book[field]`.
- Жоқ қасиет `undefined` береді, қате шықпайды. Ал `null` мәнінің қасиетін оқысаң, код тоқтайды, ондай жерге `?.` мен `??` керек.
- `const { title, pages } = book;` қасиеттерді айнымалыларға шығарады.
- `{ ...book, reader: null }` өзгертілген көшірме береді. Бірдей кілттің соңғысы жеңеді, ішкі объектілер ортақ қалады.
- `===` екі объектінің мазмұнын салыстырмайды, «сол бір объект пе?» деп тексереді.
- Кілт бойынша санау: `count[key] = (count[key] ?? 0) + 1`. Нәтижені `Object.entries(count)` аралатады.
- `JSON.stringify` объектіден мәтін, `JSON.parse` мәтіннен жаңа объект жасайды. JSON ішінде кілт пен мәтін қос тырнақшада тұрады.
---
## Бір кітап - бір объект {#object}

Мектеп кітапханасының сөресін бетке шығару керек. Әр кітаптың атауы, авторы, бет саны бар, кейбірі оқырманның қолында.

:::live shelf
@ kind: web
@ height: 300
@ note: Төртінші кітап қос: жақшасын, үтірін және төрт қасиетін ұмытпа. Сосын бірінші кітаптың `reader` мәнін `null` қыл.
=== script.js
const books = [
  { title: "Түнгі пойыз", author: "Сәкен Дүйсен", pages: 276, reader: "Дана" },
  { title: "Марстағы шай", author: "Камила Сейіт", pages: 288, reader: null },
  { title: "Күйші бала", author: "Гүлжан Омарова", pages: 224, reader: null },
];
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<script src="show.js" defer></script>
<h1>Кітапхана сөресі</h1>
<div id="shelf"></div>
=== style.css
h1 { font-size: 22px; }
#shelf {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}
.book {
  padding: 12px;
  border: 1px solid #b9ad9a;
  border-top: 6px solid #2c4a08;
  border-radius: 8px;
}
.book.taken { border-top-color: #a03a1c; }
.book h2 { margin: 0 0 6px; font-size: 18px; }
.book p { margin: 4px 0; }
=== show.js
// Дайын файл: books массивін бетке шығарады
for (const book of books) {
  const title = document.createElement("h2");
  title.textContent = book.title;

  const info = document.createElement("p");
  info.textContent = `${book.author}, ${book.pages} бет`;

  const state = document.createElement("p");
  state.textContent = book.reader ? `Оқып жүр: ${book.reader}` : "Сөреде тұр";

  const card = document.createElement("article");
  card.className = book.reader ? "book taken" : "book";
  card.append(title, info, state);
  document.querySelector("#shelf").append(card);
}
:::

Өткен сабақта массивте уақыттар ғана тұрды да, қайсысы кімдікі екені белгісіз қалды. Бір нәрсе туралы бірнеше мәлімет бірге жүруі керек болса, **объект** (object) құрасың.

Объект фигуралы жақшаға алынады, ішінде үтірмен бөлінген жұптар тұрады. Қос нүктенің сол жағы - **кілт** (key), оң жағы - мәні. Осындай бір жұпты **қасиет** (property) дейді. `pages: 276` қасиетінің кілті - `pages`, мәні - 276. Мәннің орнында сан, мәтін, `null`, массив, тіпті басқа объект те тұра алады.

Жазылуы CSS қасиетіне ұқсайды, бірақ мұнда атты өзің қоясың, ал жұптар нүктелі үтірмен емес, үтірмен бөлінеді.

:::live read
@ note: Соңғы жолда екі әріптің орны ауысып кеткен. Түзет те, қайта іске қос: `undefined` орнына не шықты?
=== script.js
const book = { title: "Күйші бала", pages: 224, reader: null };

console.log(book.title);
console.log(`Жартысы: ${book.pages / 2} бет`);

book.reader = "Тимур";
book.shelf = "Б2";
console.log(book);

console.log(book.tilte);
:::

Қасиетті нүкте арқылы оқисың, `=` арқылы өзгертесің. `shelf` деген кілт бастапқыда жоқ еді, меншіктеу оны қосты. Керексіз қасиетті `delete book.shelf` алып тастайды.

`const` бұған кедергі емес. Ол `book` атына басқа мән беруге тыйым салады, ал объектінің іші өзгере береді. Массивпен де солай болған.

Кілт қате жазылса, код тоқтамайды, үндемей `undefined` береді. Сондықтан беттен «undefined» деген сөзді көрсең, алдымен кілттің жазылуын тексер.

:::predict bracket
@ q: Кілттің аты айнымалыда тұр. Консольге не шығады?
=== script.js
const book = { title: "Күйші бала", pages: 224 };
const field = "pages";
console.log(book.field, book[field]);
=== options
* 224 224
* pages 224
*! undefined 224
* undefined pages
=== why
Нүктеден кейінгі сөз - кілттің дәл өзі, ал объектіде `field` деген кілт жоқ. Тік жақшада алдымен айнымалының мәні алынады, демек `book["pages"]` оқылды. Кілтте бос орын не дефис болса да тік жақша керек: `book["бет саны"]`.
:::

## Ішкі объект және жоқ мән {#nested}

Оқырманның аты ғана емес, сыныбы да керек болды. Онда `reader` қасиетіне тағы бір объект қоямыз. Мұндайды **ішкі объект** (nested object) дейді, оған нүктелер тізбегімен жетесің: `book.reader.name`.

:::live reader
@ error: expected
@ note: `book.reader.name` орнына `book.reader?.name ?? "сөреде тұр"` деп жаз. Үш жол да шықты ма?
=== script.js
const books = [
  { title: "Түнгі пойыз", reader: { name: "Дана", grade: "8А" } },
  { title: "Марстағы шай", reader: null },
  { title: "Күйші бала", reader: { name: "Тимур", grade: "9Ә" } },
];

for (const book of books) {
  console.log(`${book.title}: ${book.reader.name}`);
}
:::

Екінші кітапта код тоқтады. Chrome мұндайда `Cannot read properties of null (reading 'name')` деп жазады, яғни `null` мәнінен `name` қасиетін оқи алмадым. Демек `name` дұрыс жазылған, бос тұрған - оның сол жағындағы `book.reader`: кітапты ешкім алмаған.

`?.` белгісі осындай жерге арналған. Сол жағы `null` не `undefined` болса, ол әрі қарай оқымай, `undefined` қайтарады. Мұны **қауіпсіз тізбек** (optional chaining) дейді. Одан кейінгі `??` сол `undefined` орнына әдепкі мән қояды.

:::warn
Барлық нүктені `?.` қыла берме. Ол мәні шынымен болмауы мүмкін жерге ғана керек: кітапты ешкім алмауы мүмкін. Ал `book` айнымалысының өзі бос қалса, ол - қате. `book.title` ондайда кодты тоқтатып, қай жолды қарау керегін айтады. `book?.title` үндемейді, себебін кейін бетте қалған «undefined» сөзінен іздейсің.
:::

### Объектінің өз әдісі {#methods}

Қасиеттің мәні функция болса, ол - әдіс. Массивтің `push` пен `map` әдістері де осындай.

```js
const book = {
  title: "Күйші бала",
  pages: 224,
  days(perDay) {
    return Math.ceil(this.pages / perDay);
  },
};

console.log(book.days(30)); // 8
```

`Math.ceil` санды жоғары қарай дөңгелектейді: соңғы күнге аз бет қалса да, ол - тағы бір күн. `this` - әдіс шақырылған объект, яғни нүктенің сол жағында тұрған `book`. Бағдарша функцияның өз `this` мәні жоқ, сондықтан объектінің әдісін осындай қысқа түрде жаз.

## Бөлшектеп алу және көшірме {#copy}

Дана кітапты қайтарды. Журналдағы ескі жазба сақталуы керек, сондықтан оны өзгертпей, жаңа объект жасаймыз.

:::live copy
@ note: `returned` жолында ретін ауыстыр: `{ reader: null, ...book }`. Дана неге қалып қойды?
=== script.js
const book = { title: "Түнгі пойыз", pages: 276, reader: "Дана" };

const { title, pages } = book;
console.log(title, pages);

const returned = { ...book, reader: null };
console.log(book);
console.log(returned);
:::

`const { title, pages } = book;` жазуын **бөлшектеп алу** (destructuring) дейді. Фигуралы жақшада керек кілттер тұр, әрқайсысынан сол атпен бір айнымалы шығады. Керісінше де болады: `title` пен `pages` айнымалылары дайын тұрса, `{ title, pages }` олардан объект құрады. Бұл - `{ title: title, pages: pages }` дегеннің қысқасы.

Бөлшектеп алу функцияның параметрінде де жұмыс істейді:

```js
function label({ title, shelf = "белгісіз" }) {
  return `${title}, сөресі: ${shelf}`;
}

console.log(label(book));
// Түнгі пойыз, сөресі: белгісіз
```

Мұндағы әдепкі мән қасиет `undefined` болғанда ғана алынады. Мәні `null` болса, `null` күйінде қалады.

`{ ...book, reader: null }` ішінде үш нүкте `book` қасиеттерін жаңа объектіге көшіреді, сосын `reader` жаңа мән алады. Бірдей кілт екі рет кездессе, соңғысы жеңеді. Сол себепті өзгерісті үш нүктеден кейін жазады.

:::predict same
@ q: Екі объект бірдей толтырылған. Консольге не шығады?
=== script.js
const a = { city: "Тараз" };
const b = { city: "Тараз" };
const c = a;
console.log(a === b, a === c);
=== options
* true true
* true false
* false false
*! false true
=== why
`===` объектінің мазмұнын қарамайды, «бұл сол бір объект пе?» деп сұрайды. `a` мен `b` - бірдей толтырылған екі бөлек объект. `c` - `a` объектісінің екінші аты: `c.city` өзгерсе, `a.city` те өзгереді.
:::

Үш нүкте үстірт көшірме жасайды. `reader` ішінде тағы бір объект тұрса, ол екі кітапқа ортақ болып қалады. Түбіне дейін бөлек көшірме керек болса, `structuredClone(book)` бар.

## Объектілер массиві {#list}

Өткен сабақтағы жарысқа оралайық. Енді әр уақыттың иесі бар.

:::live runners
@ note: `runners` сөзінен кейін `.filter((runner) => runner.grade === 7)` жолын қос. Сосын `a.time - b.time` орнына `a - b` жазып көр: тізім реттелді ме?
=== script.js
const runners = [
  { name: "Ерлан", grade: 8, time: 9.4 },
  { name: "Айша", grade: 7, time: 8.9 },
  { name: "Дана", grade: 8, time: 10.2 },
  { name: "Санжар", grade: 7, time: 9.7 },
];

const table = runners
  .toSorted((a, b) => a.time - b.time)
  .map(({ name, time }, i) => `${i + 1}-орын: ${name}, ${time} с`);

for (const line of table) {
  console.log(line);
}

const dana = runners.find((runner) => runner.name === "Дана");
console.log(dana.grade);
:::

Әдістер таныс, тек берілген функцияға енді сан емес, объект келеді. Сондықтан не бойынша салыстыратыныңды айтасың: `a.time - b.time`. Объектіні объектіден азайтсаң, `NaN` шығады да, рет өзгермейді, қате хабары да болмайды.

`find()` объектінің көшірмесін емес, массивте тұрғанның өзін қайтарады. `dana.time = 9` деп жазсаң, `runners` ішінде де өзгереді.

:::warn
`map()` әр элементтен жаңа объект жасасын десең, оны дөңгелек жақшаға ал: `runners.map((runner) => ({ name: runner.name }))`. Жақшасыз `{` белгісі функцияның денесі болып оқылады да, нәтижеде `undefined` тұрады не `SyntaxError` шығады.
:::

## Кілт бойынша санау {#entries}

Сынып саяхатқа қайда баратынын дауыспен шешті. Қай жерге неше дауыс берілді? Кілттер алдын ала белгісіз, олар деректің өзінен шығады.

:::live votes
@ note: `(count[place] ?? 0) + 1` орнына `count[place] + 1` деп жаз. Санның орнында не шықты?
=== script.js
const votes = ["мұражай", "тау", "көл", "тау", "тау", "көл"];
const count = {};

for (const place of votes) {
  count[place] = (count[place] ?? 0) + 1;
}
console.log(count);

for (const [place, n] of Object.entries(count)) {
  console.log(`${place}: ${n} дауыс`);
}
:::

Жер бірінші рет аталғанда оның кілті әлі жоқ, `count[place]` мәні - `undefined`. `?? 0` соның орнына нөл қояды да, бір қосылады. Келесі жолы сол кілт табылады, саны өседі.

`for…of` циклі объектіні тікелей аралай алмайды. Алдымен одан массив аласың:

| Жазылуы | `{ тау: 3, көл: 2 }` үшін нәтижесі |
|---|---|
| `Object.keys(count)` | `["тау", "көл"]` |
| `Object.values(count)` | `[3, 2]` |
| `Object.entries(count)` | `[["тау", 3], ["көл", 2]]` |

Цикл басындағы `[place, n]` - массивті бөлшектеп алу: жұптың бірінші элементі `place`, екіншісі `n` атын алады. `Object.entries()` қайтарғаны - кәдімгі массив, оны сұрыптауға да болады. Жеңген жер: `Object.entries(count).toSorted((a, b) => b[1] - a[1])[0]`.

:::deep дайын топтау: Object.groupBy
Санын емес, тізімнің өзін топқа бөлу керек болса, дайын функция бар:

```js
const byGrade = Object.groupBy(
  runners,
  (runner) => runner.grade,
);
console.log(byGrade[7].length); // 2
```

Екінші аргумент әр элемент үшін топтың кілтін қайтарады. Нәтижеде әр кілттің мәні - сол топтың массиві.
:::

## JSON: объект мәтінге айналады {#json}

Объект код жұмыс істеп тұрғанда ғана жадта болады. Оны файлға жазу, серверге жіберу не браузерде сақтау үшін мәтінге айналдыру керек. Осыған арналған ортақ пішім - **JSON** (JavaScript Object Notation).

:::live json
@ note: `JSON.stringify` ішіндегі `, null, 2` бөлігін өшір: мәтін бір жолға жиналады. `shelf` қасиеті қайда кетті?
=== script.js
const book = { title: "Түнгі пойыз", pages: 276, reader: null, shelf: undefined };

const text = JSON.stringify(book, null, 2);
console.log(typeof text);
console.log(text);

const loaded = JSON.parse(text);
console.log(loaded.pages + 24);
:::

`JSON.stringify` объектіден мәтін, `JSON.parse` мәтіннен жаңа объект жасайды. `null, 2` мәтінді екі бос орынмен шегіндіреді, адам оқитын файлға ғана керек.

Жазылуы JavaScript-ке ұқсайды, бірақ ережесі қатаң:

- кілт те, мәтін де қос тырнақшада тұрады;
- соңғы элементтен кейін үтір болмайды, түсініктеме жазылмайды;
- мәні - мәтін, сан, `true`, `false`, `null`, массив не объект. Мәні `undefined` болған қасиет пен әдіс мәтінге түспейді.

Осының бірі бұзылса, `JSON.parse` `SyntaxError` береді. Мысалы, `JSON.parse("{ title: 'Күйші бала' }")` өтпейді: кілт тырнақшасыз, мәтін жалғыз тырнақшада.

:::predict text
@ q: Объект мәтінге айналды, бірақ қайта оқылған жоқ. Консольге не шығады?
=== script.js
const book = { title: "Күйші бала", pages: 224 };
const text = JSON.stringify(book);
console.log(text.pages);
=== options
* 224
*! undefined
* pages
* {"pages":224}
=== why
`text` ішінде объект емес, `{"title":"Күйші бала","pages":224}` деген бір мәтін тұр. Мәтінде `pages` қасиеті жоқ. Қасиеттерге жету үшін алдымен `JSON.parse(text)` керек.
:::

JSON-ды браузерде сақтауды [форма сабағында](week-26.html), серверден алуды одан кейін үйренесің.

:::task ticket
@ level: 1
@ title: Қалааралық билет
=== text
Автовокзал кассасына екі функция керек.

1. `makeTicket(from, to, price)` билет объектісін қайтарады. Қасиеттері: `from`, `to`, `price` және `paid`. Жаңа билет әлі төленбеген, `paid` мәні - `false`.
2. `ticketLine(ticket)` билеттен бір жол мәтін жасайды: `Тараз - Шымкент: 2500 ₸, төленбеген`. Билет төленген болса (`paid` мәні `true`), соңғы сөз `төленген` болады.
=== start script.js
function makeTicket(from, to, price) {
  // осы жерге жаз
}

function ticketLine(ticket) {
  // осы жерге жаз
}

const ticket = makeTicket("Тараз", "Шымкент", 2500);
console.log(ticket);
=== ref script.js
function makeTicket(from, to, price) {
  return { from, to, price, paid: false };
}

function ticketLine(ticket) {
  const state = ticket.paid ? "төленген" : "төленбеген";
  return `${ticket.from} - ${ticket.to}: ${ticket.price} ₸, ${state}`;
}

const ticket = makeTicket("Тараз", "Шымкент", 2500);
console.log(ticket);
console.log(ticketLine(ticket));
=== tests
- `makeTicket` төрт қасиеті бар объект қайтарады :: { const r = makeTicket("Тараз", "Шымкент", 2500); if (r === undefined) return "makeTicket ештеңе қайтармады. Объектіні return арқылы қайтар"; return eq(r, { from: "Тараз", to: "Шымкент", price: 2500, paid: false }) || `Қайтқаны: ${JSON.stringify(r)}. from, to, price, paid қасиеттерін тексер`; }
- Әр билет - бөлек объект :: { const a = makeTicket("Семей", "Аягөз", 1800), b = makeTicket("Ақтөбе", "Орал", 4200); return (a !== b && a.from === "Семей" && b.from === "Ақтөбе") || "Екінші билет жасалғанда біріншісі өзгеріп кетті"; }
- `ticketLine` төленбеген билетті сипаттайды :: { const r = ticketLine({ from: "Семей", to: "Аягөз", price: 1800, paid: false }); return r === "Семей - Аягөз: 1800 ₸, төленбеген" || `«${r}» қайтты, «Семей - Аягөз: 1800 ₸, төленбеген» болуы керек`; }
- Төленген билетте соңғы сөз ауысады :: { const r = ticketLine({ from: "Ақтөбе", to: "Орал", price: 4200, paid: true }); return r === "Ақтөбе - Орал: 4200 ₸, төленген" || `«${r}» қайтты, «Ақтөбе - Орал: 4200 ₸, төленген» болуы керек`; }
- Екі функция бірге жұмыс істейді :: { const r = ticketLine(makeTicket("Тараз", "Шымкент", 2500)); return r === "Тараз - Шымкент: 2500 ₸, төленбеген" || `«${r}» қайтты`; }
=== hints
- Бірінші функция объект құрады, екіншісі оның қасиеттерін оқиды. Екеуіне де `return` керек.
- Айнымалының аты кілтпен бірдей болса, `{ from, to }` деп қысқа жазуға болады. `paid` мәнін өзің бересің.
- Екінші функцияда алдымен сөзді таңда: `const state = ticket.paid ? "төленген" : "төленбеген";`. Сосын бәрін кері тырнақшадағы мәтінге жина.
=== after
`ticketLine` билеттің қалай жасалғанын білмейді, оған керек қасиеттер болса жетеді. Билетке кейін орын нөмірі қосылса да, бұл функция бұзылмайды.
:::

:::task levelup
@ level: 1
@ title: Келесі деңгей
=== text
Ойыншы деңгейді аяқтады. `levelUp(player)` функциясын жаз, ол **жаңа** объект қайтарсын:

- `level` мәні бірге өседі;
- `lives` мәні қайтадан 3 болады;
- қалған қасиеттердің бәрі сол күйінде көшіріледі. Олардың қандай болатыны алдын ала белгісіз: біреуде `coins`, біреуде `pet` бар.

Берілген `player` өзгермейді: ойыншы алдыңғы деңгейге қайтқысы келуі мүмкін.
=== start script.js
function levelUp(player) {
  // осы жерге жаз
}

const player = { name: "Батыр", level: 4, lives: 1, coins: 120 };
console.log(levelUp(player));
console.log(player);
=== ref script.js
function levelUp(player) {
  return { ...player, level: player.level + 1, lives: 3 };
}

const player = { name: "Батыр", level: 4, lives: 1, coins: 120 };
console.log(levelUp(player));
console.log(player);
=== tests
- Деңгей өсіп, `lives` 3 болады :: { const r = levelUp({ name: "Батыр", level: 4, lives: 1, coins: 120 }); if (!r) return "Функция ештеңе қайтармады. Жаңа объектіні return арқылы қайтар"; return (r.level === 5 && r.lives === 3) || `level мәні ${r.level}, lives мәні ${r.lives}. 5 және 3 болуы керек`; }
- Басқа қасиеттер жоғалмайды :: { const r = levelUp({ name: "Жебе", level: 1, lives: 2, pet: "тазы", coins: 0 }); return eq(r, { name: "Жебе", level: 2, lives: 3, pet: "тазы", coins: 0 }) || `Қайтқаны: ${JSON.stringify(r)}. name, pet, coins сол күйінде қалуы керек`; }
- Берілген объект өзгермейді :: { const p = { name: "Батыр", level: 4, lives: 1 }; levelUp(p); return eq(p, { name: "Батыр", level: 4, lives: 1 }) || `Функциядан кейін player мынадай болды: ${JSON.stringify(p)}`; }
- Екі рет шақырса, деңгей екіге өседі :: { const r = levelUp(levelUp({ level: 7, lives: 0 })); return (r.level === 9 && r.lives === 3) || `level мәні ${r.level}, 9 болуы керек`; }
=== hints
- Қасиеттерді бір-бірлеп көшіре алмайсың, олардың аттары белгісіз. Бәрін бірден көшіретін жазу қайсы?
- `{ ...player }` барлық қасиетті жаңа объектіге көшіреді. Соның артынан екі қасиетке жаңа мән жаз.
- `return { ...player, level: player.level + 1, lives: 3 };`
=== after
`player.level + 1` ескі объектіні тек оқиды, нәтижесі жаңасына жазылады. `player.level++` деп жазсаң, ескі сан да өзгеріп, ойыншының жазбасы бұзылар еді.
:::

:::task weather
@ level: 2
@ type: fix
@ title: Нөл градус жоғалып кетті
=== text
Ауа райы сайты қалалардағы станциялардан дерек алады. Станция үнсіз қалса, оның `now` мәні `null` болады не бұл қасиет мүлде жазылмайды.

Қазір екі қате бар: дәл 0 градус болған қалаға «дерек жоқ» деп жазылады, ал үнсіз станцияға жеткенде код тоқтап қалады. `weatherLine(station)` функциясын түзет:

| `station` | Нәтижесі |
|---|---|
| `{ city: "Қарағанды", now: { temp: -12 } }` | `Қарағанды: -12°` |
| `{ city: "Ақтау", now: { temp: 0 } }` | `Ақтау: 0°` |
| `{ city: "Жезқазған", now: null }` | `Жезқазған: дерек жоқ` |
| `{ city: "Арқалық" }` | `Арқалық: дерек жоқ` |
=== start script.js
function weatherLine(station) {
  const temp = station.now.temp;
  return temp ? `${station.city}: ${temp}°` : `${station.city}: дерек жоқ`;
}

const stations = [
  { city: "Қарағанды", now: { temp: -12 } },
  { city: "Ақтау", now: { temp: 0 } },
  { city: "Жезқазған", now: null },
  { city: "Арқалық" },
];

for (const station of stations) {
  console.log(weatherLine(station));
}
=== ref script.js
function weatherLine(station) {
  const temp = station.now?.temp;
  return temp === undefined ? `${station.city}: дерек жоқ` : `${station.city}: ${temp}°`;
}

const stations = [
  { city: "Қарағанды", now: { temp: -12 } },
  { city: "Ақтау", now: { temp: 0 } },
  { city: "Жезқазған", now: null },
  { city: "Арқалық" },
];

for (const station of stations) {
  console.log(weatherLine(station));
}
=== tests
- Кәдімгі температура :: { const r = weatherLine({ city: "Қарағанды", now: { temp: -12 } }); return r === "Қарағанды: -12°" || `«${r}» қайтты, «Қарағанды: -12°» болуы керек`; }
- 0 градус - бар дерек :: { const r = weatherLine({ city: "Ақтау", now: { temp: 0 } }); return r === "Ақтау: 0°" || `«${r}» қайтты, «Ақтау: 0°» болуы керек. 0 саны жалғанға тең, бірақ температура белгілі`; }
- `now` мәні `null` болса, код тоқтамайды :: { const r = weatherLine({ city: "Жезқазған", now: null }); return r === "Жезқазған: дерек жоқ" || `«${r}» қайтты, «Жезқазған: дерек жоқ» болуы керек`; }
- `now` мүлде жоқ болса да :: { const r = weatherLine({ city: "Арқалық" }); return r === "Арқалық: дерек жоқ" || `«${r}» қайтты, «Арқалық: дерек жоқ» болуы керек`; }
=== hints
- Консольдегі қатеден баста: қай мәннен `temp` оқылғалы тұр? Сол мән кейде жоқ.
- `station.now?.temp` үнсіз станцияда `undefined` береді. Енді шартты қара: `temp ?` деген сұрақ 0-ді қалай түсінеді?
- Шарт «жалған ба?» емес, «бар ма?» деп сұрауы керек: `temp === undefined`.
=== after
Екі қате де «мән жоқ» пен «мән нөл» дегенді шатастырудан шықты. Санға `if (temp)` деп шарт қойсаң, нөл әрдайым шетте қалады. Мән бар ма, соны білгің келсе, `undefined` не `null` екенін сұра.
:::

:::task rides
@ level: 2
@ title: Қалаға кім барады?
=== text
Ауыл чатында көлігі бар адамдар қалаға бос орын ұсынады. Әр жазба - объект, жүргізушісі - ішкі объект:

```js
{
  driver: { name: "Нұрлан" },
  to: "Қостанай",
  seats: 3,
  price: 2500,
}
```

`findRides(rides, to, people)` функциясын жаз. Ол `to` қаласына баратын, `people` адам сыятын көліктерді тауып, мәтіндер массивін қайтарсын:

- алдымен арзаны тұрады, бағасы бірдей болса, бұрынғы реті сақталады;
- әр жол мынадай: `Нұрлан: 2500 ₸, 3 бос орын`;
- сай көлік жоқ болса, бос массив қайтады;
- берілген `rides` өзгермейді.
=== start script.js
const rides = [
  { driver: { name: "Нұрлан" }, to: "Қостанай", seats: 3, price: 2500 },
  { driver: { name: "Мадина" }, to: "Рудный", seats: 4, price: 1200 },
  { driver: { name: "Дәурен" }, to: "Қостанай", seats: 1, price: 900 },
  { driver: { name: "Әлия" }, to: "Қостанай", seats: 2, price: 2000 },
];

function findRides(rides, to, people) {
  // осы жерге жаз
}

console.log(findRides(rides, "Қостанай", 2));
=== ref script.js
const rides = [
  { driver: { name: "Нұрлан" }, to: "Қостанай", seats: 3, price: 2500 },
  { driver: { name: "Мадина" }, to: "Рудный", seats: 4, price: 1200 },
  { driver: { name: "Дәурен" }, to: "Қостанай", seats: 1, price: 900 },
  { driver: { name: "Әлия" }, to: "Қостанай", seats: 2, price: 2000 },
];

function findRides(rides, to, people) {
  return rides
    .filter((ride) => ride.to === to && ride.seats >= people)
    .toSorted((a, b) => a.price - b.price)
    .map(({ driver, price, seats }) => `${driver.name}: ${price} ₸, ${seats} бос орын`);
}

console.log(findRides(rides, "Қостанай", 2));
=== tests
- Екі адамға Қостанайға :: { const all = [{ driver: { name: "Нұрлан" }, to: "Қостанай", seats: 3, price: 2500 }, { driver: { name: "Мадина" }, to: "Рудный", seats: 4, price: 1200 }, { driver: { name: "Әлия" }, to: "Қостанай", seats: 2, price: 2000 }]; const r = findRides(all, "Қостанай", 2); if (r === undefined) return "Функция ештеңе қайтармады. Массивті return арқылы қайтар"; return eq(r, ["Әлия: 2000 ₸, 2 бос орын", "Нұрлан: 2500 ₸, 3 бос орын"]) || `${JSON.stringify(r)} қайтты, ["Әлия: 2000 ₸, 2 бос орын", "Нұрлан: 2500 ₸, 3 бос орын"] болуы керек`; }
- Орны жетпейтін көлік тізімге кірмейді :: { const r = findRides([{ driver: { name: "Дәурен" }, to: "Тараз", seats: 1, price: 900 }, { driver: { name: "Жанель" }, to: "Тараз", seats: 4, price: 1500 }], "Тараз", 3); return eq(r, ["Жанель: 1500 ₸, 4 бос орын"]) || `${JSON.stringify(r)} қайтты. 3 адамға Дәуреннің 1 орны жетпейді`; }
- 900 ₸ 1500 ₸-ден бұрын тұрады :: { const r = findRides([{ driver: { name: "Ерлан" }, to: "Тараз", seats: 2, price: 1500 }, { driver: { name: "Дәурен" }, to: "Тараз", seats: 2, price: 900 }], "Тараз", 1); return eq(r, ["Дәурен: 900 ₸, 2 бос орын", "Ерлан: 1500 ₸, 2 бос орын"]) || `${JSON.stringify(r)} қайтты. Алдымен арзаны тұруы керек`; }
- Бағасы бірдей болса, реті сақталады :: { const r = findRides([{ driver: { name: "Тимур" }, to: "Семей", seats: 1, price: 1000 }, { driver: { name: "Алуа" }, to: "Семей", seats: 1, price: 1000 }], "Семей", 1); return eq(r, ["Тимур: 1000 ₸, 1 бос орын", "Алуа: 1000 ₸, 1 бос орын"]) || `${JSON.stringify(r)} қайтты. Тимур бірінші жазған, бірінші тұруы керек`; }
- Сай көлік жоқ не тізім бос :: { const x = findRides([{ driver: { name: "Тимур" }, to: "Семей", seats: 1, price: 1000 }], "Орал", 1), y = findRides([], "Орал", 1); return (eq(x, []) && eq(y, [])) || `${JSON.stringify(x)} және ${JSON.stringify(y)} қайтты, екеуі де бос массив болуы керек`; }
- `rides` өзгермейді :: { const all = [{ driver: { name: "Ерлан" }, to: "Тараз", seats: 2, price: 1500 }, { driver: { name: "Дәурен" }, to: "Тараз", seats: 2, price: 900 }], before = structuredClone(all); findRides(all, "Тараз", 1); return eq(all, before) || `Функциядан кейін бірінші жазба: ${all[0]?.driver?.name}. Бастапқы массивті сұрыптама`; }
=== hints
- Үш қадам, үш әдіс: сүзу, сұрыптау, мәтінге айналдыру. Тізбек қылып жаз.
- Сүзгіде екі шарт бар, екеуі де орындалуы керек: қаласы мен орын саны. Салыстыру `a.price - b.price` арқылы жүреді.
- Мәтіндегі есім ішкі объектіде тұр: `ride.driver.name`. Параметрді `({ driver, price, seats })` деп бөлшектеп алсаң, `driver.name` жеткілікті.
=== after
Мәтінді ең соңында жасаған дұрыс. Алдымен `map()` шақырсаң, `price` мәтіннің ішіне кіріп кетеді де, сұрыптайтын сан қалмайды.
:::

:::task birds
@ level: 2
@ title: Көлдегі құс санағы
=== text
Экология үйірмесі көл басында құс санады. Әр оқушы көргенін жазып отырды, сондықтан бір құс бірнеше рет кездеседі.

`birdReport(notes)` функциясын жаз. Ол әр құстың санын қосып, көбінен азына қарай реттелген мәтіндер массивін қайтарсын:

```js
birdReport([
  { bird: "аққу", count: 2 },
  { bird: "үйрек", count: 12 },
  { bird: "үйрек", count: 5 },
])
// ["үйрек: 17", "аққу: 2"]
```

- Саны тең болса, бірінші жазылған құс бұрын тұрады.
- Жазба жоқ болса, бос массив қайтады.
- Функция қайта шақырылса, есеп басынан басталады.
=== start script.js
const notes = [
  { bird: "аққу", count: 2 },
  { bird: "үйрек", count: 12 },
  { bird: "тырна", count: 4 },
  { bird: "үйрек", count: 5 },
];

function birdReport(notes) {
  const total = {};
  // осы жерге жаз
}

console.log(birdReport(notes));
=== ref script.js
const notes = [
  { bird: "аққу", count: 2 },
  { bird: "үйрек", count: 12 },
  { bird: "тырна", count: 4 },
  { bird: "үйрек", count: 5 },
];

function birdReport(notes) {
  const total = {};
  for (const { bird, count } of notes) {
    total[bird] = (total[bird] ?? 0) + count;
  }
  return Object.entries(total)
    .toSorted((a, b) => b[1] - a[1])
    .map(([bird, count]) => `${bird}: ${count}`);
}

console.log(birdReport(notes));
=== tests
- Бір құстың жазбалары қосылады :: { const r = birdReport([{ bird: "аққу", count: 2 }, { bird: "үйрек", count: 12 }, { bird: "үйрек", count: 5 }]); if (r === undefined) return "Функция ештеңе қайтармады. Массивті return арқылы қайтар"; return eq(r, ["үйрек: 17", "аққу: 2"]) || `${JSON.stringify(r)} қайтты, ["үйрек: 17", "аққу: 2"] болуы керек`; }
- Көбінен азына қарай тұрады :: { const r = birdReport([{ bird: "тырна", count: 9 }, { bird: "шағала", count: 30 }, { bird: "аққу", count: 2 }, { bird: "қаз", count: 100 }]); return eq(r, ["қаз: 100", "шағала: 30", "тырна: 9", "аққу: 2"]) || `${JSON.stringify(r)} қайтты, рет мынадай болуы керек: қаз 100, шағала 30, тырна 9, аққу 2`; }
- Саны тең болса, бірінші жазылғаны бұрын :: { const r = birdReport([{ bird: "шағала", count: 3 }, { bird: "аққу", count: 5 }, { bird: "шағала", count: 2 }]); return eq(r, ["шағала: 5", "аққу: 5"]) || `${JSON.stringify(r)} қайтты. Екеуі де 5, шағала бұрын жазылған`; }
- Бір жазба болса да жұмыс істейді :: { const r = birdReport([{ bird: "бірқазан", count: 1 }]); return eq(r, ["бірқазан: 1"]) || `${JSON.stringify(r)} қайтты, ["бірқазан: 1"] болуы керек`; }
- Жазба жоқ болса, бос массив :: { const r = birdReport([]); return eq(r, []) || `${JSON.stringify(r)} қайтты, бос массив болуы керек`; }
- Екінші рет шақырса, есеп басынан :: { const n = [{ bird: "аққу", count: 2 }]; birdReport(n); const r = birdReport(n); return eq(r, ["аққу: 2"]) || `Екінші шақыруда ${JSON.stringify(r)} қайтты. total объектісі функцияның ішінде жасалуы керек`; }
=== hints
- Екі бөлікке бөл. Алдымен `total` объектісін толтыр: кілті - құстың аты, мәні - жалпы саны. Сосын одан мәтіндер жаса.
- Толтыру дауыс санаған мысалға ұқсайды, тек 1 емес, `count` қосылады. Объектіден реттеуге болатын массивті `Object.entries()` береді.
- `Object.entries(total)` ішіндегі әр элемент - `["үйрек", 17]` сияқты жұп. Саны бойынша кему реті: `(a, b) => b[1] - a[1]`.
=== after
Объект санауға ыңғайлы, өйткені кілт арқылы бірден табасың. Ал ретке келтіру - массивтің жұмысы. Екеуінің арасындағы көпір - `Object.entries()`.
:::

:::task settings
@ level: 2
@ title: Оқу қосымшасының баптаулары
=== text
Кітап оқитын қосымша баптауларын JSON мәтіні қылып сақтайды. Қосымша ашылғанда `loadSettings(text)` функциясы сол мәтіннен баптау объектісін жасауы керек.

- Мәтінде бар қасиет `defaults` ішіндегі мәннің орнын басады.
- Мәтінде жоқ қасиет `defaults` ішінен алынады.
- Адам әлі ештеңе сақтамаған болса, `text` мәні `null` болады. Онда `defaults` көшірмесі қайтады.
- `defaults` объектісінің өзі өзгермейді.

Мысалы, `loadSettings('{"size":20}')` нәтижесі - `{ size: 20, theme: "жарық", speech: false }`.
=== start script.js
const defaults = { size: 16, theme: "жарық", speech: false };

function loadSettings(text) {
  // осы жерге жаз
}

console.log(loadSettings('{"size":20}'));
console.log(loadSettings(null));
=== ref script.js
const defaults = { size: 16, theme: "жарық", speech: false };

function loadSettings(text) {
  if (text === null) return { ...defaults };
  return { ...defaults, ...JSON.parse(text) };
}

console.log(loadSettings('{"size":20}'));
console.log(loadSettings(null));
=== tests
- Сақталған мән әдепкісін ауыстырады :: { const r = loadSettings('{"size":20}'); if (r === undefined) return "Функция ештеңе қайтармады. Объектіні return арқылы қайтар"; return r.size === 20 || `size мәні ${JSON.stringify(r.size)}, 20 болуы керек`; }
- Сақталмағаны `defaults` ішінен алынады :: { const r = loadSettings('{"size":20}'); return eq(r, { size: 20, theme: "жарық", speech: false }) || `Қайтқаны: ${JSON.stringify(r)}. theme мен speech та болуы керек`; }
- Бәрі сақталса, бәрі ауысады :: { const r = loadSettings('{"theme":"күңгірт","speech":true,"size":14}'); return eq(r, { size: 14, theme: "күңгірт", speech: true }) || `Қайтқаны: ${JSON.stringify(r)}`; }
- Ештеңе сақталмаса, әдепкі баптаулар :: { const r = loadSettings(null); return eq(r, { size: 16, theme: "жарық", speech: false }) || `null берілгенде қайтқаны: ${JSON.stringify(r)}`; }
- `defaults` өзгермейді :: { loadSettings('{"size":40}'); const r = loadSettings(null); r.size = 99; const again = loadSettings(null); return (defaults.size === 16 && again.size === 16) || `defaults.size енді ${defaults.size}. Объектінің өзін емес, көшірмесін қайтар`; }
=== hints
- Екі объектіні біріктіру керек: әдепкілері және сақталғаны. Бірдей кілт кездессе, қайсысы жеңуі керек?
- Мәтін әлі объект емес, алдымен `JSON.parse(text)`. Үш нүктемен екі объектіні бір жақшаға жаюға болады.
- `{ ...defaults, ...JSON.parse(text) }`: сақталғаны соңында тұр, сондықтан жеңеді. `null` үшін `{ ...defaults }` қайтар.
=== after
`return defaults` деп жазсаң да, бірінші қарағанда дұрыс жұмыс істейді. Бірақ біреу қайтқан объектіні өзгертсе, әдепкі баптаулардың өзі бұзылады. Бұл қате алғашқы шақыруда көрінбейді, сондықтан табу қиын.
:::

:::task league
@ level: 3
@ title: Аула лигасының кестесі
@ view: page
@ height: 260
=== text
Төрт аула футбол ойнап жүр. `standings(matches)` функциясын жаз, ол ойындардан турнир кестесін шығарсын. Әр ойын мынадай: `{ home: "Барыс", away: "Қыран", goals: [2, 1] }`. Бірінші сан - `home`, екіншісі - `away` командасының голдары.

- Жеңіс - 3 ұпай, тең ойын - 1 ұпай, жеңіліс - 0.
- Функция объектілер массивін қайтарады. Әр объектіде `team` (аты), `games` (ойын саны), `points` (ұпайы) бар.
- Ұпайы көбі жоғары тұрады. Ұпай тең болса, аты әліпби ретімен.
- Ойын болмаса, бос массив қайтады.

Дайын `show.js` нәтижені кесте қылып бетке шығарады.
=== start script.js
const matches = [
  { home: "Барыс", away: "Қыран", goals: [2, 1] },
  { home: "Сұңқар", away: "Тұлпар", goals: [0, 0] },
  { home: "Қыран", away: "Сұңқар", goals: [3, 1] },
  { home: "Тұлпар", away: "Барыс", goals: [2, 2] },
];

function standings(matches) {
  // осы жерге жаз
  return [];
}
=== ref script.js
const matches = [
  { home: "Барыс", away: "Қыран", goals: [2, 1] },
  { home: "Сұңқар", away: "Тұлпар", goals: [0, 0] },
  { home: "Қыран", away: "Сұңқар", goals: [3, 1] },
  { home: "Тұлпар", away: "Барыс", goals: [2, 2] },
];

function pointsFor(own, other) {
  if (own > other) return 3;
  return own === other ? 1 : 0;
}

function standings(matches) {
  const table = {};

  function add(team, points) {
    const row = table[team] ?? { team, games: 0, points: 0 };
    table[team] = { ...row, games: row.games + 1, points: row.points + points };
  }

  for (const { home, away, goals } of matches) {
    const [homeGoals, awayGoals] = goals;
    add(home, pointsFor(homeGoals, awayGoals));
    add(away, pointsFor(awayGoals, homeGoals));
  }

  return Object.values(table)
    .toSorted((a, b) => b.points - a.points || a.team.localeCompare(b.team, "kk"));
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<script src="show.js" defer></script>
<h1>Аула лигасы</h1>
<table>
  <thead><tr><th>Команда</th><th>Ойын</th><th>Ұпай</th></tr></thead>
  <tbody id="rows"></tbody>
</table>
=== ro style.css
h1 { font-size: 22px; }
table { border-collapse: collapse; }
th, td { padding: 6px 14px; border-bottom: 1px solid #b9ad9a; text-align: left; }
=== ro show.js
// Дайын файл: standings() қайтарған кестені бетке шығарады
for (const { team, games, points } of standings(matches) ?? []) {
  const row = document.createElement("tr");
  for (const value of [team, games, points]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(cell);
  }
  document.querySelector("#rows").append(row);
}
=== tests
- Үй иесі жеңген ойын :: { const r = standings([{ home: "Барыс", away: "Қыран", goals: [2, 1] }]); if (!Array.isArray(r)) return "Функция массив қайтаруы керек"; const s = r.map((x) => `${x.team} ${x.games} ${x.points}`); return eq(s, ["Барыс 1 3", "Қыран 1 0"]) || `Шыққаны: ${s.join(" / ") || "бос массив"}. Керегі: Барыс 1 3 / Қыран 1 0`; }
- Қонақ жеңген ойын :: { const s = standings([{ home: "Барыс", away: "Қыран", goals: [0, 4] }]).map((x) => `${x.team} ${x.games} ${x.points}`); return eq(s, ["Қыран 1 3", "Барыс 1 0"]) || `Шыққаны: ${s.join(" / ") || "бос массив"}. Керегі: Қыран 1 3 / Барыс 1 0`; }
- Тең ойында екеуіне бір ұпайдан, реті әліпбимен :: { const s = standings([{ home: "Тұлпар", away: "Қыран", goals: [1, 1] }]).map((x) => `${x.team} ${x.games} ${x.points}`); return eq(s, ["Қыран 1 1", "Тұлпар 1 1"]) || `Шыққаны: ${s.join(" / ") || "бос массив"}. Керегі: Қыран 1 1 / Тұлпар 1 1`; }
- Бірнеше ойынның ұпайы қосылады :: { const s = standings([{ home: "Барыс", away: "Қыран", goals: [2, 1] }, { home: "Сұңқар", away: "Тұлпар", goals: [0, 0] }, { home: "Қыран", away: "Сұңқар", goals: [3, 1] }, { home: "Тұлпар", away: "Барыс", goals: [2, 2] }]).map((x) => `${x.team} ${x.games} ${x.points}`); return eq(s, ["Барыс 2 4", "Қыран 2 3", "Тұлпар 2 2", "Сұңқар 2 1"]) || `Шыққаны: ${s.join(" / ") || "бос массив"}. Керегі: Барыс 2 4 / Қыран 2 3 / Тұлпар 2 2 / Сұңқар 2 1`; }
- 10 ұпай 9-дан жоғары тұрады :: { const m = []; for (let i = 0; i < 3; i++) m.push({ home: "Барыс", away: "Қыран", goals: [1, 0] }, { home: "Тұлпар", away: "Сұңқар", goals: [2, 0] }); m.push({ home: "Тұлпар", away: "Сұңқар", goals: [0, 0] }); const s = standings(m).map((x) => `${x.team} ${x.points}`); return eq(s, ["Тұлпар 10", "Барыс 9", "Сұңқар 1", "Қыран 0"]) || `Шыққаны: ${s.join(" / ") || "бос массив"}. Керегі: Тұлпар 10 / Барыс 9 / Сұңқар 1 / Қыран 0`; }
- Ойын болмаса, бос массив :: { const r = standings([]); return eq(r, []) || `Бос массив болуы керек, ${JSON.stringify(r)} қайтты`; }
- Кесте бетте тұр :: { const want = standings(matches); return (want.length > 0 && $$("#rows tr").length === want.length && text($("#rows tr td")) === want[0].team) || `Бетте ${$$("#rows tr").length} жол бар, функция ${want.length} команда қайтарды`; }
=== hints
- Бір объектіде әр команданың жолын жина: кілті - команданың аты, мәні - `{ team, games, points }`. Әр ойын екі команданы қозғайды.
- Бірдей жұмысты екі рет жазбау үшін ішкі функция құр: `add(team, points)`. Команда бірінші рет кездессе, `table[team] ?? { team, games: 0, points: 0 }` бос жол береді.
- Соңында `Object.values(table)` массив береді. Екі шартты сұрыптау: `b.points - a.points || a.team.localeCompare(b.team, "kk")`. Ұпай айырмасы 0 болса, `||` екінші салыстыруды алады.
=== after
Үлгі шешімдегі `||` «бірінші салыстыру шеше алмаса, екіншісіне өт» деген мағынада тұр: 0 - жалғанға тең мән. Осылай үшінші шартты да, мысалы гол айырмасын, қосуға болады.
:::

:::task search
@ level: 3
@ title: Өз топтамаңнан іздеу
@ view: page
@ height: 330
=== text
Өзің білетін тақырыпты таңда: ойындар, өсімдіктер, футболшылар, фильмдер. Деректі `items` массивіне жаз, ал `search(list, query)` функциясы одан іздейтін болсын.

**Дерек.** `items` ішінде кемінде 5 объект бар. Бәрінің кілттері бірдей, саны кемінде 3. Кемінде бір қасиеттің мәні - сан.

**Іздеу.** `search(list, query)` кемінде бір қасиетінің мәнінде `query` кездесетін объектілерді қайтарады:

- бас әріп пен кіші әріптің айырмасы жоқ: `алма` деп іздесе, «Алмалы» да табылады;
- сандардан да іздейді: `201` деген сұрау `2015` мәнін табады;
- `query` бос мәтін болса, бәрі қайтады, ештеңе табылмаса, бос массив қайтады;
- `list` өзгермейді. Тексеру оның орнына кілттері басқа тізім де береді.

`"Алмалы".toLowerCase()` мәтіннің кіші әріпті көшірмесін береді. Дайын `show.js` кестені салып, іздеу өрісін сенің функцияңа жалғап қойған.
=== start script.js
const items = [
  { name: "Асық ату", players: 2, place: "дала" },
];

function search(list, query) {
  // осы жерге жаз
  return list;
}
=== ref script.js
const items = [
  { name: "Асық ату", players: 2, place: "дала" },
  { name: "Тоғызқұмалақ", players: 2, place: "үстел" },
  { name: "Арқан тартыс", players: 16, place: "дала" },
  { name: "Бес тас", players: 4, place: "үй іші" },
  { name: "Ханталапай", players: 6, place: "үй іші" },
];

function search(list, query) {
  const wanted = query.toLowerCase();
  return list.filter((item) =>
    Object.values(item).some((value) => String(value).toLowerCase().includes(wanted)),
  );
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<script src="show.js" defer></script>
<h1>Менің топтамам</h1>
<p><label>Іздеу: <input id="query" type="search"></label> <span id="found" role="status"></span></p>
<table>
  <thead id="head"></thead>
  <tbody id="rows"></tbody>
</table>
=== ro style.css
h1 { font-size: 22px; }
input { padding: 8px; font-size: 16px; }
table { border-collapse: collapse; }
th, td { padding: 6px 14px; border-bottom: 1px solid #b9ad9a; text-align: left; }
=== ro show.js
// Дайын файл: кестені салады, іздеу өрісін search() функциясына жалғайды
function addRow(place, tag, values) {
  const row = document.createElement("tr");
  for (const value of values) {
    const cell = document.createElement(tag);
    cell.textContent = value;
    row.append(cell);
  }
  place.append(row);
}

function show() {
  const found = search(items, document.querySelector("#query").value) ?? [];
  document.querySelector("#rows").replaceChildren();
  for (const item of found) addRow(document.querySelector("#rows"), "td", Object.values(item));
  document.querySelector("#found").textContent = `Табылды: ${found.length}`;
}

addRow(document.querySelector("#head"), "th", Object.keys(items[0]));
document.querySelector("#query").addEventListener("input", show);
show();
=== tests
- `items` ішінде кемінде 5 толық объект бар :: { const bad = items.find((x) => Object.keys(x).join() !== Object.keys(items[0]).join()); if (items.length < 5) return `Қазір ${items.length} объект бар, кемінде 5 керек`; if (Object.keys(items[0]).length < 3) return "Әр объектіде кемінде 3 қасиет болсын"; if (bad) return `Кілттері не реті басқа объект бар: ${JSON.stringify(bad)}`; return items.some((x) => Object.values(x).some((v) => typeof v === "number")) || "Кемінде бір қасиеттің мәні сан болсын (тырнақшасыз)"; }
- Мәтіннің бір бөлігінен табады :: { const L = [{ name: "Алмалы", year: 2015, line: 1 }, { name: "Абай", year: 2011, line: 1 }, { name: "Райымбек", year: 2020, line: 2 }]; const r = search(L, "бай"); return eq(r?.map((x) => x.name), ["Абай"]) || `«бай» сұрауына ${JSON.stringify(r)} қайтты, «Абай» ғана табылуы керек`; }
- Бас әріп пен кіші әріп бірдей :: { const L = [{ name: "Алмалы", year: 2015 }, { name: "Абай", year: 2011 }]; const x = search(L, "алма"), y = search(L, "АБАЙ"); return (eq(x.map((i) => i.name), ["Алмалы"]) && eq(y.map((i) => i.name), ["Абай"])) || `«алма» сұрауына ${x.length}, «АБАЙ» сұрауына ${y.length} нәтиже шықты, екеуінде де 1 болуы керек`; }
- Сандардан да іздейді :: { const L = [{ name: "Алмалы", year: 2015 }, { name: "Абай", year: 2011 }, { name: "Райымбек", year: 2020 }]; const r = search(L, "201"); return eq(r.map((x) => x.name), ["Алмалы", "Абай"]) || `«201» сұрауына ${JSON.stringify(r)} қайтты, 2015 пен 2011 табылуы керек`; }
- Бос сұрау бәрін, табылмағаны бос массив қайтарады :: { const L = [{ name: "Алмалы" }, { name: "Абай" }]; const x = search(L, ""), y = search(L, "метро"); return (x.length === 2 && eq(y, [])) || `Бос сұрауға ${x.length} нәтиже, «метро» сұрауына ${JSON.stringify(y)} қайтты`; }
- Берілген тізім өзгермейді :: { const L = [{ name: "Алмалы", year: 2015 }, { name: "Абай", year: 2011 }]; search(L, "абай"); return eq(L, [{ name: "Алмалы", year: 2015 }, { name: "Абай", year: 2011 }]) || `Іздегеннен кейін тізім өзгеріп кетті: ${JSON.stringify(L)}`; }
- Беттегі іздеу өрісі жұмыс істейді :: { const word = String(Object.values(items[0])[0]); await type($("#query"), word); const n = $$("#rows tr").length; const want = search(items, word).length; await type($("#query"), ""); return (n === want && n > 0 && $$("#rows tr").length === items.length) || `«${word}» тергенде кестеде ${n} жол қалды, функция ${want} объект қайтарады`; }
=== hints
- Алдымен деректі толтыр, сосын функцияны жаз. Функция - бір ғана `filter()`: шарты «осы объектінің бір мәнінде сұрау бар ма?».
- Объектінің барлық мәнін `Object.values(item)` береді, «кемінде біреуі» дегенге `some()` сай келеді. Екі жағын да кіші әріпке айналдыр.
- Санда `toLowerCase()` жоқ, алдымен мәтін жаса: `String(value).toLowerCase().includes(query.toLowerCase())`.
=== after
Функция `name`, `year` деген кілттерді білмейді, сондықтан кез келген объектілер массивінен іздей береді. Массивіңді сақтап қой: келесі сабақта оны бетке шығаратын кодты да өзің жазасың.
:::

:::quiz
1. Консольге не шығады?
```js
const bus = {
  route: 12,
  seats: 40,
};
bus.seats = 38;
console.log(bus.seats);
```
a) `40`
b) `38` !
c) `undefined`
d) `TypeError` қатесі
> `const` тек `bus` атын басқа мәнге ауыстырудан қорғайды, объектінің ішін қорғамайды. Қате `bus = { seats: 38 }` деп жазғанда шығар еді.

2. Тапсырыстың мекенжайы көрсетілмеген. Консольге не шығады?
```js
const order = {
  id: 7,
  address: null,
};
const city = order.address?.city;
console.log(city ?? "белгісіз");
```
a) `null`
b) `undefined`
c) `TypeError` қатесі
d) `белгісіз` !
> `?.` белгісінің сол жағы `null`, сондықтан `city` оқылмайды, `undefined` қайтады. `??` оның орнына әдепкі мәтінді қояды. Жай нүкте тұрса, шынымен `TypeError` шығар еді.

3. `cap.size` мәні қандай?
```js
const base = {
  color: "көк",
  size: "M",
};
const cap = {
  size: "S",
  ...base,
};
```
a) `"M"` !
b) `"S"`
c) `undefined`
d) `["S", "M"]`
> Бірдей кілттің соңғысы жеңеді, ал `...base` соңында тұр. `"S"` керек болса, оны үш нүктеден кейін жазу керек еді.

4. Себеттегі тауардың санын 2 қылып, ескі объектіні өзгеріссіз қалдыру керек. Қайсысы дұрыс?
a) `item.count = 2;`
b) `const next = item; next.count = 2;`
c) `const next = { ...item, count: 2 };` !
d) `const next = { count: 2, ...item };`
> Екінші нұсқада `next` - сол объектінің екінші аты, ескісі де өзгереді. Төртіншісінде көшірме бар, бірақ `...item` ескі санды қайтарып қояды.

5. `field` айнымалысында `"price"` мәтіні тұр. Тауардың бағасын қайсысы береді?
a) `product.field`
b) `product[field]` !
c) `product["field"]`
d) `product.price[field]`
> Тік жақшадағы тырнақшасыз `field` - айнымалы, оның мәні алынады. `product.field` пен `product["field"]` екеуі де `field` деген кілтті іздейді, ал ондай кілт жоқ.

6. Қай мәтінді `JSON.parse` қатесіз оқиды?
a) `{ title: "Тау" }`
b) `{ 'title': 'Тау' }`
c) `{ "title": "Тау", }`
d) `{ "title": "Тау" }` !
> JSON ішінде кілт те, мәтін де қос тырнақшада тұрады, соңғы үтір болмайды. Алғашқы үшеуі JavaScript кодында объект болып оқылады, сондықтан дұрыс көрінеді.

7. Массивтің көшірмесін алып, соның ішін өзгерттік. Консольге не шығады?
```js
const a = [{ goals: 1 }];
const b = [...a];
b[0].goals = 5;
console.log(a[0].goals);
```
a) `5` !
b) `1`
c) `6`
d) `undefined`
> `[...a]` жаңа массив жасайды, бірақ ішіне сол объектінің нұсқары түседі. Екі массив бір объектіні көрсетіп тұр. `1` қалуы үшін объектіні де көшіру керек.

8. Командада 22 ойыншы бар. Аты, нөмірі, голдары сақталады, тізім голдар бойынша жиі сұрыпталады. Қай құрылым ыңғайлы?
a) Аттар, нөмірлер және голдар үш бөлек массивте тұрады
b) Бір объект: кілті - гол саны, мәні - ойыншының аты
c) Әр ойыншы - бір объект, барлығы бір массивте !
d) Әр ойыншының әр мәліметіне жеке бір айнымалы
> Үш массивтің бірін сұрыптасаң, қалған екеуімен сәйкестік жоғалады. Кілті гол саны болса, голдары тең екі ойыншының бірі екіншісін өшіріп жібереді.
:::
