---
stage: ts
title: Объект типтері
lead: Бір тізімді үш адам толтырса, бірі `minutes`, бірі `minute` деп жазады, ал бет «NaN12 минут» көрсетеді. Осы сабақта объектінің қандай болуы керегін бір рет сипаттап қоясың, сонда қате жазылған өріс сол жолдың өзінде қызарады.
time: 90
goals:
- Объектіге тип жазып, жоқ, артық және қате жазылған өрісті табу
- Болмауы мүмкін және кейін өзгермейтін өрістерді белгілеу
- Бір типті екіншісінің ішінде қолданып, күрделі деректі сипаттау
- Дайын типке өріс қосып, жаңасын құру
- Кілттері алдын ала белгісіз объектіні сипаттау
terms:
- тип атауы | type alias | Объектінің сипаттамасына қойылған ат, мысалы `type Act = { … }`. Кейін оны `string` сияқты кез келген жерде қолданасың.
- міндетті емес өріс | optional property | Атынан кейін `?` тұрады: объектіде болмауы мүмкін, онда мәні - `undefined`.
- тек оқуға арналған өріс | readonly property | Объект құрылғанда бір рет толтырылады. Кейін жаңа мән берсең, хабар шығады.
- интерфейс | interface | Объектінің өрістерін сипаттайтын екінші жазу. `extends` арқылы басқасынан өріс алады.
- қиылысу типі | intersection type | `&` белгісімен біріктірілген сипаттама: мәнде екі жақтың да барлық өрісі болуы керек.
- құрылымдық типтеу | structural typing | Мәнді сипаттаманың атына емес, өрістеріне қарап салыстыру.
- индекс сигнатурасы | index signature | Кілттері алдын ала белгісіз объектінің сипаттамасы, мысалы `{ [place: string]: number }`.
recap:
- `type Act = { title: string; minutes: number };` объектінің қандай болуы керегін бір рет айтады. Жоқ, артық не қате жазылған өріс объект құрылған жолда табылады.
- `phone?: string` болмауы мүмкін, қолданбай тұрып тексер. `readonly card` құрылғаннан кейін өзгермейді.
- Тип басқа типтің ішінде тұра алады, мысалы `stops: Stop[]`. Өз атын өзі де қолдана алады.
- `interface B extends A` мен `A & { … }` дайын типке өріс қосады.
- TypeScript типтің атын емес, өрістерін салыстырады: керегі бар болса, артығы кедергі емес.
- Кілттері белгісіз объект `{ [place: string]: number }` деп сипатталады. Кілт жоқ болып шығуы мүмкін екенін ол айтпайды, `?? 0` дегенді өзің жазасың.
- `readonly` да, міндетті өріс те - код орындалғанға дейінгі тексеру. Орындалып тұрған кодта типтер жоқ.
---
## Үш адам толтырған тізім {#shape}

Мектеп концертінің бағдарламасына үш сынып өз нөмірін қосты. Қанша уақыт кететінін бет өзі есептеуі керек еді.

:::live concert
@ height: 230
@ note: Қатесі бар екі жолды тап та, түзет. Дұрыс қосынды - 26 минут.
=== script.js
const acts = [
  { title: "Домбыра сазы", minutes: 6 },
  { title: "Вальс", minute: 8 },
  { title: "Көрініс", minutes: "12" },
];

const list = document.querySelector("#acts");
let total = 0;

for (const act of acts) {
  const item = document.createElement("li");
  item.textContent = `${act.title}, ${act.minutes} минут`;
  list.append(item);
  total += act.minutes;
}

document.querySelector("#total").textContent = `Барлығы: ${total} минут`;
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h2>Мектеп концерті</h2>
<ol id="acts"></ol>
<p id="total"></p>
=== style.css
body { font-family: system-ui, sans-serif; }
h2 { margin: 0 0 8px; }
li { padding: 3px 0; }
#total { font-size: 1.3rem; font-weight: 700; color: #8a1f3d; }
:::

Екі қате бір-біріне ұқсамайды. «Вальс» жолында `minutes` орнына `minute` жазылған, оқығанда `undefined` шықты. «Көрініс» жолында сан тырнақшаға алынған, ал бет оны дұрыс сияқты көрсетіп тұр. Отыз нөмірлік тізімде мұны көзбен іздеу қиын.

Одан да нөмірдің қандай болуы керегін бір рет жазып қоямыз.

:::live act
@ error: expected
@ note: Хабарлар көрсеткен екі жолды түзет. Сосын біріншісінен `minutes: 6` дегенді мүлде өшіріп көр: хабар қалай өзгерді?
=== script.ts
type Act = {
  title: string;
  minutes: number;
};

const acts: Act[] = [
  { title: "Домбыра сазы", minutes: 6 },
  { title: "Вальс", minute: 8 },
  { title: "Көрініс", minutes: "12" },
];

let total = 0;
for (const act of acts) total += act.minutes;
console.log(`Барлығы: ${total} минут`);
:::

`type Act = { … }` объектінің сипаттамасына ат қояды, оны **тип атауы** (type alias) дейді. Ішінде мәндер емес, типтер тұрады, әр жолы нүктелі үтірмен бітеді. Енді `Act` сөзін `string` сияқты қолданасың, ал `Act[]` - осындай объектілердің массиві.

Объектілер сабағында `minutes: 6` жұбын қасиет дедік. Тип туралы сөйлегенде оны **өріс** деп те атайды, ағылшынша хабарда ол - `property`.

:::predict missing
@ q: Ұзақтығын жазуды ұмытып кеттік. Консольдің басына не шығады?
=== script.ts
type Act = { title: string; minutes: number };

const dance: Act = { title: "Вальс" };
console.log(dance.minutes);
=== options
* TS18048 'dance.minutes' is possibly 'undefined'.
* TS2322 Type 'string' is not assignable to type 'number'.
* TS2551 Property 'title' does not exist on type 'Act'.
*! TS2741 Property 'minutes' is missing in type '{ title: string; }' but required in type 'Act'.
=== why
`is missing in type` - берілген объектіде жоқ, `required in type` - типте міндетті деп жазылған. Хабар өріс оқылған жерден емес, объект құрылған жолдан шықты. Астында `undefined` да тұр: типтер кодты тоқтатпайды.
:::

Объект туралы хабарлардың үшеуі жиі кездеседі:

| Хабардың басы | Не болған |
|---|---|
| `Property 'minutes' is missing` | міндетті өріс жазылмай қалған |
| `Object literal may only specify known properties` | типте жоқ өріс жазылған: артық не аты қате |
| `Type 'string' is not assignable to type 'number'` | өріс бар, бірақ мәні басқа типті |

## Болмауы мүмкін, өзгермеуі керек {#modifiers}

Кітапхана билетінде оқырманның телефоны жазылмауы мүмкін, ал билет нөмірі ешқашан ауыспайды. Екеуін де типте айтуға болады.

:::live reader
@ error: expected
@ note: Нөмірді ауыстыратын 9-жолды өшір, соңғы жолда `reader.phone?.length` деп жаз.
=== script.ts
type Reader = {
  readonly card: number;
  name: string;
  phone?: string;
};

const reader: Reader = { card: 1048, name: "Жанель" };

reader.card = 1049;
console.log(reader);
console.log(reader.phone.length);
:::

`phone?: string` - **міндетті емес өріс** (optional property). Оның типі, міндетті емес параметр сияқты, `string | undefined`: қолданбай тұрып тексересің.

`readonly card` - **тек оқуға арналған өріс** (readonly property). Ол объект құрылғанда бір рет толтырылады, кейін жаңа мән беру қате саналады. Бірақ консольге қара: нөмір бәрібір 1049 болып кеткен. `readonly` да - тип, код орындалғанда ол жоқ. Сені тоқтататын нәрсе - хабардың өзі.

Өзгерген нұсқасы керек болса, көшірме жасайсың: `{ ...reader, card: 1049 }`. Ескісі сол күйі қалады.

| Өрістің жазылуы | Мағынасы |
|---|---|
| `name: string` | міндетті, өзгертуге болады |
| `phone?: string` | болмауы мүмкін |
| `readonly card: number` | кейін өзгертілмейді |
| `books: string[]` | мәтіндер массиві |
| `onSave: (card: number) => void` | сан алатын функция |

:::deep readonly массивтің ішін қорғай ма
`readonly books: string[]` деген өріске басқа массив бере алмайсың, ал `reader.books.push("Күйші бала")` өте береді: қорғалғаны - өрістің өзі, массивтің іші емес. Ішін де қорғау үшін `readonly books: readonly string[]` деп жазады, онда `push` туралы хабар шығады.
:::

## Типтің ішіндегі тип {#nested}

Дерек көбіне бір қабаттан тұрмайды. Экскурсияның гиді де, аялдамалары да бар. Әр бөлігіне бөлек тип жазып, бірін екіншісінің ішінде қолданасың.

```ts
type Guide = { name: string; phone?: string };
type Stop = { place: string; minutes: number };

type Tour = {
  title: string;
  guide: Guide;
  stops: Stop[];
};
```

VS Code-та `tour.` деп нүкте қойсаң, ол `title`, `guide`, `stops` өрістерін өзі ұсынады, `tour.guide.` дегеннен кейін `name` мен `phone` шығады. Типін жазғаныңның бір пайдасы осы.

Тип өз атын өзі де қолдана алады. Жеті атасын біретін қазақ үшін бұл таныс нәрсе: әр адамның әкесі бар, ол да - адам.

:::live shezhire
@ note: Қасымға да әке қос: `{ name: "Қасым", father: { name: "Бекзат" } }`. Циклді өзгертудің керегі болды ма?
=== script.ts
type Person = {
  name: string;
  father?: Person;
};

const alua: Person = {
  name: "Алуа",
  father: {
    name: "Ержан",
    father: { name: "Мұрат", father: { name: "Қасым" } },
  },
};

let person = alua;
while (person.father) {
  person = person.father;
  console.log(person.name);
}
:::

`father` өрісінің сұрау белгісі мұнда міндетті. Ол болмаса, әр әкеге тағы бір әке керек болып, мұндай объектіні ешқашан құрып бітіре алмас едің. Ал шежіре бір жерде үзіледі, `while (person.father)` соны тексереді. Сондықтан циклдің ішінде әкесі бар екені анық, хабар шықпайды.

## Дайын типке өріс қосу {#extend}

Пойыз билетінде вагон бар, ұшақ билетінде жүк салмағы бар. Ал қайдан, қайда, қанша тұратыны екеуіне ортақ. Ортақ өрістерді бір-ақ рет жазамыз.

:::live tickets
@ note: `train` объектісінен `wagon: 7` дегенді өшір. Хабарда қай типтің аты аталды?
=== script.ts
interface Ticket {
  from: string;
  to: string;
  price: number;
}

interface TrainTicket extends Ticket {
  wagon: number;
}

type PlaneTicket = Ticket & { baggage: number };

function line(ticket: Ticket): string {
  return `${ticket.from} - ${ticket.to}: ${ticket.price} теңге`;
}

const train: TrainTicket = { from: "Астана", to: "Алматы", price: 14500, wagon: 7 };
const plane: PlaneTicket = { from: "Ақтау", to: "Астана", price: 38900, baggage: 20 };

console.log(line(train));
console.log(line(plane));
:::

`interface Ticket { … }` - объектіні сипаттаудың екінші жолы, **интерфейс** (interface). Теңдік белгісі жоқ, қалғаны `type` сияқты. `extends Ticket` деген «`Ticket` өрістерінің бәрін ал, үстіне мынаны қос» дейді.

`Ticket & { baggage: number }` - **қиылысу типі** (intersection type), нәтижесі сондай: мәнде екі жақтың да өрістері болуы керек. Айырмалары мынада:

| Не істейсің | `type` | `interface` |
|---|---|---|
| объектіні сипаттау | болады | болады |
| өріс қосу | `&` арқылы | `extends` арқылы |
| кортежге, функция типіне ат қою | болады | ыңғайсыз, `type` жаз |
| бір атты екі рет жариялау | қате | өрістері бірігіп кетеді |

Объектіге екеуі де жарайды. Жобада қайсысы қолданылса, соны жалғастыр.

Енді `line` функциясына қара. Ол `Ticket` күтеді, ал біз оған басқа атты екі тип бердік. TypeScript типтің атына емес, өрістеріне қарайды: керек үшеуі бар болса, жетеді. Мұны **құрылымдық типтеу** (structural typing) дейді.

:::predict city
@ q: `city` объектісінде `Point` типінде жоқ `name` өрісі бар. Консольге не шығады?
=== script.ts
type Point = { x: number; y: number };

function show(point: Point): string {
  return `${point.x}, ${point.y}`;
}

const city = { x: 71.4, y: 51.1, name: "Астана" };
console.log(show(city));
=== options
* TS2353 Object literal may only specify known properties, and 'name' does not exist in type 'Point'.
* TS2741 Property 'name' is missing in type 'Point' but required in type 'city'.
*! 71.4, 51.1
* 71.4, 51.1, Астана
=== why
`x` пен `y` бар, екеуі де сан, артық өріс кедергі емес. Ал объектіні бірден жақшаның ішінде жазсаң, `show({ x: 71.4, y: 51.1, name: "Астана" })`, хабар шығады. Ондай жерде артық өрісті ешкім кейін қолдана алмайды, демек ол қате терілген болуы мүмкін.
:::

## Кілті алдын ала белгісіз {#index}

Сынып саяхатқа қайда баратынын [объектілер сабағында](week-23.html) санағансың. Сол код `.ts` файлында екі хабар шығарады.

:::live votes
@ error: expected
@ note: Екінші жолды `const count: { [place: string]: number } = {};` деп жаз. Хабарлар жоғалды ма?
=== script.ts
const votes = ["тау", "көл", "тау", "мұражай", "тау"];
const count = {};

for (const place of votes) {
  count[place] = (count[place] ?? 0) + 1;
}
console.log(count);
:::

Хабар ұзын, мағынасы қысқа. `{}` - бірде-бір өрісі жоқ объект, ал сен одан кез келген мәтін кілтпен мән сұрап тұрсың. `Act` сияқты тип жаза алмаймыз: қай жерлерге дауыс берілетінін алдын ала ешкім білмейді.

`{ [place: string]: number }` дегенді «кез келген мәтін кілттің мәні - сан» деп оқы. Бұл - **индекс сигнатурасы** (index signature). `place` сөзін өзің таңдайсың, ол кілттің не екенін кодты оқыған адамға айтады.

:::predict ghost
@ q: Дүкенде ірімшік жоқ. Консольге не шығады?
=== script.ts
const prices: { [name: string]: number } = { нан: 180, сүт: 420 };

const cheese = prices["ірімшік"];
console.log(cheese + 100);
=== options
* 100
*! NaN
* undefined100
* TS18048 'cheese' is possibly 'undefined'.
=== why
Тип «әр кілттің мәні - сан» дейді, сондықтан TypeScript `cheese` атын да сан деп ойлайды. Шын мәнінде кілт жоқ, мәні - `undefined`. Мұндай объектіден оқығанда `?? 0` өзің жазасың: `(prices["ірімшік"] ?? 0) + 100`.
:::

:::warn
Өрістері белгілі объектіні де индекс сигнатурасымен сипаттау. `{ [key: string]: string }` кез келген кілтке рұқсат береді, сондықтан `reader.nmae` деген қате ат та хабарсыз өтіп кетеді. Өрістерін алдын ала білсең, әрқайсысын атымен жаз.
:::

:::task song
@ level: 1
@ title: Ойнатқыштағы ән
=== text
Ойнатқыш әннің ұзақтығын секундпен сақтайды, ал экранға `3:25` түрінде шығарады. `songLine` функциясы дайын, тек параметрінің типі жоқ.

`Song` деген тип жасап, оны параметрге жаз. Үш өрісі де міндетті: `title` мен `artist` - мәтін, `seconds` - сан.
=== start script.ts
// Song типін осы жерге жаз


function songLine(song) {
  const minutes = Math.floor(song.seconds / 60);
  const rest = song.seconds % 60;
  return `${song.artist} - ${song.title} (${minutes}:${rest < 10 ? "0" : ""}${rest})`;
}

console.log(songLine({ title: "Көктем", artist: "Арай тобы", seconds: 205 }));
=== ref script.ts
type Song = {
  title: string;
  artist: string;
  seconds: number;
};

function songLine(song: Song) {
  const minutes = Math.floor(song.seconds / 60);
  const rest = song.seconds % 60;
  return `${song.artist} - ${song.title} (${minutes}:${rest < 10 ? "0" : ""}${rest})`;
}

console.log(songLine({ title: "Көктем", artist: "Арай тобы", seconds: 205 }));
=== types
// `Song` типінде үш өріс бар
const _song: Song = { title: "Көктем", artist: "Арай тобы", seconds: 205 };
// Орындаушысы жазылмаған ән өтпеуі керек
// @ts-expect-error
songLine({ title: "Көктем", seconds: 205 });
// Ұзақтығы мәтін болса, өтпеуі керек
// @ts-expect-error
songLine({ title: "Көктем", artist: "Арай тобы", seconds: "205" });
// Аты қате жазылған өріс өтпеуі керек
// @ts-expect-error
songLine({ titel: "Көктем", artist: "Арай тобы", seconds: 205 });
=== tests
- Мысалдағы ән дұрыс шығады :: logs.at(-1) === "Арай тобы - Көктем (3:25)" || `Консольде «${logs.at(-1)}» тұр`
- Функцияның есебі бұрынғыдай :: { const r = songLine({ title: "Таң", artist: "Дана", seconds: 65 }); return r === "Дана - Таң (1:05)" || `65 секундтық ән «${r}» болып шықты, «Дана - Таң (1:05)» керек`; }
=== hints
- Үлгісі - `Act` типі: `type` сөзі, аты, теңдік, фигуралы жақшада өрістер.
- Әр өрістің жанына мәні емес, типі жазылады: `title: string;`. Сосын `song` параметріне осы типтің атын бер.
- `type Song = { title: string; artist: string; seconds: number };` және `function songLine(song: Song) {`.
=== after
Функцияның бір жолы да өзгерген жоқ, бірақ енді `seconds` өрісін ұмытқан адамға «3:NaN» емес, түсінікті хабар шығады. `interface Song { … }` деп жазсаң да дұрыс болар еді.
:::

:::task sensors
@ level: 1
@ type: fix
@ title: Ауа сапасының датчиктері
=== text
Қаладағы төрт датчик ауадағы шаңды өлшейді. `Sensor` типі дұрыс, ал тізімнің үш жолында қате бар. Хабарларын оқып, тізімді түзет. Мектептегі датчик қазір істемейді.

```text
Орталық алаң: 48 мкг
Теміржол вокзалы: 72 мкг
Саябақ: 15 мкг
Мектеп: істен шыққан
```
=== start script.ts
type Sensor = {
  place: string;
  dust: number;
  works: boolean;
};

const sensors: Sensor[] = [
  { place: "Орталық алаң", dust: 48, works: true },
  { plase: "Теміржол вокзалы", dust: 72, works: true },
  { place: "Саябақ", dust: "15", works: true },
  { place: "Мектеп", dust: 30 },
];

for (const sensor of sensors) {
  const state = sensor.works ? `${sensor.dust} мкг` : "істен шыққан";
  console.log(`${sensor.place}: ${state}`);
}
=== ref script.ts
type Sensor = {
  place: string;
  dust: number;
  works: boolean;
};

const sensors: Sensor[] = [
  { place: "Орталық алаң", dust: 48, works: true },
  { place: "Теміржол вокзалы", dust: 72, works: true },
  { place: "Саябақ", dust: 15, works: true },
  { place: "Мектеп", dust: 30, works: false },
];

for (const sensor of sensors) {
  const state = sensor.works ? `${sensor.dust} мкг` : "істен шыққан";
  console.log(`${sensor.place}: ${state}`);
}
=== types
// `Sensor` типі өзгермеуі керек
type _sensor = Expect<Equal<Sensor, { place: string; dust: number; works: boolean }>>;
=== tests
- Төрт датчик те дұрыс шығады :: eq(logs, ["Орталық алаң: 48 мкг", "Теміржол вокзалы: 72 мкг", "Саябақ: 15 мкг", "Мектеп: істен шыққан"]) || `Консольде қазір: «${logs.join(" / ")}»`
- Барлық шаң көрсеткіші - сан :: { const bad = sensors.find((s) => typeof s.dust !== "number"); return !bad || `«${bad.place}» датчигінің dust мәні сан емес: ${JSON.stringify(bad.dust)}`; }
- Мектептегі датчик өшірулі деп жазылған :: { const s = sensors.at(-1); return (sensors.length === 4 && s.works === false) || `Соңғы датчиктің works мәні - ${s && s.works}`; }
=== hints
- Үш хабар үш түрлі: бірі атты қате дейді, бірі типті, бірі өріс жоқ дейді.
- `plase` сөзіндегі әріпті түзет, `"15"` тырнақшасыз жазылады. Соңғы жолға `works` өрісі керек.
- Соңғы жол: `{ place: "Мектеп", dust: 30, works: false },`.
=== after
Соңғы жолдағы қатені консольден байқау мүмкін емес еді: `works` жоқ болса, `undefined` те жалған мән, жазуы бірдей шығады. Тип «жоқ» пен «істемейді» дегенді ажыратуға мәжбүрледі.
:::

:::task exhibit
@ level: 2
@ title: Жәдігердің жазуы
=== text
Мұражайдағы әр жәдігердің жанында жазуы тұрады. Кейбірінің жасалған жылы белгісіз, ал залының нөмірі тізімге енген соң ауыспайды.

`Exhibit` типінің үш өрісі бар:

- `name` - атауы, мәтін, қатесі болса, кейін түзетуге болады;
- `hall` - залдың нөмірі, сан, кейін өзгертуге болмайды;
- `year` - жылы, сан, болмауы мүмкін.

`label(exhibit)` функциясы жазуын қайтарсын: `Күміс білезік (1870), 2-зал`. Жылы белгісіз болса: `Тас балта (жылы белгісіз), 1-зал`.
=== start script.ts
// Exhibit типін және label функциясын жаз


console.log(label({ name: "Күміс білезік", hall: 2, year: 1870 }));
console.log(label({ name: "Тас балта", hall: 1 }));
=== ref script.ts
type Exhibit = {
  name: string;
  readonly hall: number;
  year?: number;
};

function label(exhibit: Exhibit): string {
  const year = exhibit.year ?? "жылы белгісіз";
  return `${exhibit.name} (${year}), ${exhibit.hall}-зал`;
}

console.log(label({ name: "Күміс білезік", hall: 2, year: 1870 }));
console.log(label({ name: "Тас балта", hall: 1 }));
=== types
// Жылы жоқ жәдігер де жарайды, атауын түзетуге болады
const _axe: Exhibit = { name: "Тас балта", hall: 1 };
_axe.name = "Қола балта";
// Зал нөмірін кейін өзгертуге болмауы керек
// @ts-expect-error
_axe.hall = 5;
// Залы жазылмаған жәдігер өтпеуі керек
// @ts-expect-error
label({ name: "Қола айна" });
// Жылы мәтін болса, өтпеуі керек
// @ts-expect-error
label({ name: "Қола айна", hall: 3, year: "1870" });
=== tests
- Жылы белгілі жәдігер :: { const r = label({ name: "Қола айна", hall: 3, year: 1650 }); return r === "Қола айна (1650), 3-зал" || `«${r}» қайтты, «Қола айна (1650), 3-зал» керек`; }
- Жылы белгісіз жәдігер :: { const r = label({ name: "Ат әбзелі", hall: 4 }); return r === "Ат әбзелі (жылы белгісіз), 4-зал" || `«${r}» қайтты, «Ат әбзелі (жылы белгісіз), 4-зал» керек`; }
- Мысалдағы екі жазу консольде :: eq(logs, ["Күміс білезік (1870), 2-зал", "Тас балта (жылы белгісіз), 1-зал"]) || `Консольде қазір: «${logs.join(" / ")}»`
=== hints
- `Reader` типінде екі белгі де бар: бірі аттың алдында жазылады, бірі атынан кейін.
- `readonly hall: number;` және `year?: number;`. Функцияда жыл бар-жоғын `??` не `?:` арқылы тексер.
- `const year = exhibit.year ?? "жылы белгісіз";`, сосын үшеуін кері тырнақшадағы мәтінге жина.
=== after
`year: number | undefined` деп жазсаң, `year` өрісін әр объектіде жазу керек болар еді, мәні `undefined` болса да. Сұрау белгісі өрісті мүлде жазбауға рұқсат береді.
:::

:::task bike
@ level: 2
@ type: fix
@ title: Қайта боялған велосипед
=== text
Шеберхана велосипедті бояған сайын екі жазба сақтайды: бұрынғысы мен жаңасы. Ал консольде «Бұрын: көк, қазір: көк» деп тұр. Ескі түс қайда кетті?

TypeScript қатені көрсетіп тұр. `repaint` берілген объектіні өзгертпей, жаңа түсі бар бөлек объект қайтарсын. `Bike` типіне тиіспе: ондағы `readonly` дұрыс тұр.
=== start script.ts
type Bike = {
  readonly frame: string;
  readonly color: string;
  gears: number;
};

function repaint(bike: Bike, color: string): Bike {
  bike.color = color;
  return bike;
}

const old: Bike = { frame: "KZ-2049", color: "қызыл", gears: 21 };
const fresh = repaint(old, "көк");
console.log(`Бұрын: ${old.color}, қазір: ${fresh.color}`);
=== ref script.ts
type Bike = {
  readonly frame: string;
  readonly color: string;
  gears: number;
};

function repaint(bike: Bike, color: string): Bike {
  return { ...bike, color };
}

const old: Bike = { frame: "KZ-2049", color: "қызыл", gears: 21 };
const fresh = repaint(old, "көк");
console.log(`Бұрын: ${old.color}, қазір: ${fresh.color}`);
=== types
// `Bike` типі өзгермеуі керек
type _bike = Expect<Equal<Bike, { readonly frame: string; readonly color: string; gears: number }>>;
=== tests
- Ескі жазба сақталады :: { const b = { frame: "KZ-7", color: "сары", gears: 3 }; repaint(b, "ақ"); return b.color === "сары" || `repaint шақырылған соң ескі велосипедтің түсі «${b.color}» болып кетті`; }
- Жаңа жазбада түсі ауысқан, қалғаны сол күйі :: { const r = repaint({ frame: "KZ-7", color: "сары", gears: 3 }, "ақ"); return eq(r, { frame: "KZ-7", color: "ақ", gears: 3 }) || `Қайтқаны: ${JSON.stringify(r)}`; }
- Консольде екі түс те көрінеді :: logs.at(-1) === "Бұрын: қызыл, қазір: көк" || `Консольде «${logs.at(-1)}» тұр`
=== hints
- `old` пен `fresh` - бір объектінің екі аты болып тұр. `bike.color = color` қайсысын өзгертті?
- Объектіні үш нүктемен көшіріп, керек өрісіне жаңа мән беруге болады.
- Функцияның денесі бір жол: `return { ...bike, color };`
=== after
`readonly` қатені тапты, ал көшірме оны шешті. `readonly` сөзін өшірсең, хабар жоғалар еді де, ескі түс бәрібір жоғалар еді.
:::

:::task robot
@ level: 2
@ title: Робот қанша тартады
=== text
Робот жарысында әр роботтың салмағы тексеріледі. Командалар бөлшектерін тізіп береді, салмақты бет өзі есептейді.

1. `Part` типі: `name` - мәтін, `grams` - бір дананың салмағы, `count` - саны.
2. `Robot` типі: `name` - мәтін, `captain` - `name` (мәтін) мен `grade` (сан) өрістері бар объект, `parts` - `Part` массиві.
3. `weight(robot)` барлық бөлшектің жалпы салмағын граммен қайтарады.
=== start script.ts
// Part пен Robot типтерін және weight функциясын жаз


const tulpar: Robot = {
  name: "Тұлпар",
  captain: { name: "Нұрлан", grade: 9 },
  parts: [
    { name: "мотор", grams: 90, count: 4 },
    { name: "дөңгелек", grams: 55, count: 4 },
    { name: "корпус", grams: 420, count: 1 },
  ],
};
console.log(`${tulpar.name}: ${weight(tulpar)} грамм`);
=== ref script.ts
type Part = { name: string; grams: number; count: number };

type Robot = {
  name: string;
  captain: { name: string; grade: number };
  parts: Part[];
};

function weight(robot: Robot): number {
  let total = 0;
  for (const part of robot.parts) total += part.grams * part.count;
  return total;
}

const tulpar: Robot = {
  name: "Тұлпар",
  captain: { name: "Нұрлан", grade: 9 },
  parts: [
    { name: "мотор", grams: 90, count: 4 },
    { name: "дөңгелек", grams: 55, count: 4 },
    { name: "корпус", grams: 420, count: 1 },
  ],
};
console.log(`${tulpar.name}: ${weight(tulpar)} грамм`);
=== types
// Толық сипатталған робот қатесіз өтуі керек
const _motor: Part = { name: "мотор", grams: 90, count: 2 };
const _robot: Robot = { name: "Жебе", captain: { name: "Дана", grade: 8 }, parts: [_motor] };
const _grams: number = weight(_robot);
// Капитанның сыныбы жазылмаса, қате шығуы керек
// @ts-expect-error
const _a: Robot = { name: "Жебе", captain: { name: "Дана" }, parts: [] };
// Бөлшектің саны мәтін болса, қате шығуы керек
// @ts-expect-error
const _b: Part = { name: "мотор", grams: 90, count: "2" };
// Бөлшектер тізім болмаса, қате шығуы керек
// @ts-expect-error
const _c: Robot = { name: "Жебе", captain: { name: "Дана", grade: 8 }, parts: _motor };
=== tests
- «Тұлпар» 1000 грамм тартады :: logs.at(-1) === "Тұлпар: 1000 грамм" || `Консольде «${logs.at(-1)}» тұр`
- Басқа роботты да есептейді :: { const r = weight({ name: "Жебе", captain: { name: "Дана", grade: 8 }, parts: [{ name: "мотор", grams: 70, count: 2 }, { name: "датчик", grams: 15, count: 3 }] }); return r === 185 || `2 мотор (70) мен 3 датчик (15) үшін ${r} шықты, 185 керек`; }
- Бөлшегі жоқ робот - 0 грамм :: { const r = weight({ name: "Қағаз", captain: { name: "Дана", grade: 8 }, parts: [] }); return r === 0 || `Бөлшексіз роботқа ${r} қайтты`; }
=== hints
- Ішкі бөлігінен баста: алдымен `Part`, сосын соны қолданатын `Robot`.
- Объектінің ішіндегі объект те солай жазылады: `captain: { name: string; grade: number };`. Массив болса, `parts: Part[];`.
- Функцияда `robot.parts` массивін циклмен аралап, `part.grams * part.count` көбейтіндісін қос.
=== after
`captain` типіне бөлек ат берген жоқпыз, ол бір-ақ жерде керек болды. Екінші рет керек болса, оған да ат бересің.
:::

:::task stock
@ level: 2
@ title: Қоймада не қалды
=== text
Кеңсе тауарлары қоймасының журналында келген тауар оң, кеткені теріс санмен жазылады. `stock(moves)` әр тауардан қанша қалғанын есептеп, бір объект қайтарсын: кілті - тауардың аты, мәні - саны.

Мысалдағы журнал үшін: `{ дәптер: 28, қалам: 100 }`. Тауарлардың атын алдын ала ешкім білмейді, типін соған сай таңда.
=== start script.ts
type Move = { item: string; count: number };

function stock(moves: Move[]) {
  const left = {};
  // журналды осы жерде есепте
  return left;
}

const journal: Move[] = [
  { item: "дәптер", count: 40 },
  { item: "қалам", count: 100 },
  { item: "дәптер", count: -12 },
];
console.log(stock(journal));
=== ref script.ts
type Move = { item: string; count: number };

function stock(moves: Move[]) {
  const left: { [item: string]: number } = {};
  for (const move of moves) {
    left[move.item] = (left[move.item] ?? 0) + move.count;
  }
  return left;
}

const journal: Move[] = [
  { item: "дәптер", count: 40 },
  { item: "қалам", count: 100 },
  { item: "дәптер", count: -12 },
];
console.log(stock(journal));
=== types
// Нәтижесінен кез келген тауардың санын сұрауға болады
const _pens: number | undefined = stock([])["қалам"];
// Қалған сан - мәтін емес, сан
// @ts-expect-error
const _text: string = stock([])["қалам"];
=== tests
- Мысалдағы журнал :: { const r = stock([{ item: "дәптер", count: 40 }, { item: "қалам", count: 100 }, { item: "дәптер", count: -12 }]); return eq(r, { дәптер: 28, қалам: 100 }) || `Нәтиже - ${JSON.stringify(r)}, керегі {"дәптер":28,"қалам":100}`; }
- Бәрі сатылған тауар 0 болып қалады :: { const r = stock([{ item: "өшіргіш", count: 5 }, { item: "өшіргіш", count: -5 }]); return eq(r, { өшіргіш: 0 }) || `5 келіп, 5 кеткенде ${JSON.stringify(r)} шықты`; }
- Бос журнал бос объект береді :: { const r = stock([]); return eq(r, {}) || `Бос журналға ${JSON.stringify(r)} қайтты`; }
- Журналдың өзі өзгермейді :: { const m = [{ item: "қалам", count: 3 }, { item: "қалам", count: 4 }]; stock(m); return eq(m, [{ item: "қалам", count: 3 }, { item: "қалам", count: 4 }]) || "Журналдағы жазбалар өзгеріп кетті"; }
=== hints
- `left` айнымалысының типі керек: кез келген мәтін кілт, мәні сан.
- `const left: { [item: string]: number } = {};` деп баста. Циклде тауардың бұрынғы санына жаңасын қос.
- Тауар алғаш кездескенде бұрынғы саны жоқ: `left[move.item] = (left[move.item] ?? 0) + move.count;`
=== after
Дауыс санағанда әр жолы 1 қосылатын, мұнда `count` қосылады, қалғаны бірдей. `?? 0` болмаса, TypeScript үндемес еді, ал дәптердің саны `NaN` болар еді.
:::

:::task coach
@ level: 3
@ title: Спорт мектебінің тізімі
=== text
Спорт мектебінде әр адамның аты `name` мен туған жылы `born` сақталады. Оған қосымша:

- спортшыда `results` бар - 60 метрге жүгірген уақыттары, сандар массиві;
- жаттықтырушыда `athletes` бар - спортшылар массиві.

`Person`, `Athlete`, `Coach` типтерін жаз, ортақ екі өріс бір-ақ жерде жазылсын. Сосын екі функция керек:

- `age(person, year)` - кез келген адам сол жылы неше жасқа толады;
- `fastest(coach)` - ең аз уақыт көрсеткен спортшының аты. Нәтижесі жоқ спортшы есепке алынбайды. Ешкімде нәтиже болмаса, бос мәтін қайтады.
=== start script.ts
// 1. Person, Athlete, Coach типтері

// 2. age және fastest функциялары


const coach: Coach = {
  name: "Дәурен",
  born: 1988,
  athletes: [
    { name: "Айша", born: 2012, results: [9.4, 9.1] },
    { name: "Тимур", born: 2011, results: [] },
    { name: "Мадина", born: 2012, results: [8.9, 9.3, 9.6] },
  ],
};
console.log(`${coach.name}: ${age(coach, 2026)} жас`);
console.log(`Ең жылдамы: ${fastest(coach)}`);
=== ref script.ts
interface Person {
  name: string;
  born: number;
}

interface Athlete extends Person {
  results: number[];
}

interface Coach extends Person {
  athletes: Athlete[];
}

function age(person: Person, year: number): number {
  return year - person.born;
}

function fastest(coach: Coach): string {
  let name = "";
  let best = Infinity;
  for (const athlete of coach.athletes) {
    for (const time of athlete.results) {
      if (time < best) {
        best = time;
        name = athlete.name;
      }
    }
  }
  return name;
}

const coach: Coach = {
  name: "Дәурен",
  born: 1988,
  athletes: [
    { name: "Айша", born: 2012, results: [9.4, 9.1] },
    { name: "Тимур", born: 2011, results: [] },
    { name: "Мадина", born: 2012, results: [8.9, 9.3, 9.6] },
  ],
};
console.log(`${coach.name}: ${age(coach, 2026)} жас`);
console.log(`Ең жылдамы: ${fastest(coach)}`);
=== types
// Спортшы да, жаттықтырушы да - адам
const _athlete: Athlete = { name: "Санжар", born: 2010, results: [9.8] };
const _coach: Coach = { name: "Әлия", born: 1990, athletes: [_athlete] };
const _people: Person[] = [_athlete, _coach];
const _n: number = age(_athlete, 2026);
// Спортшының туған жылы жазылмаса, қате шығуы керек
// @ts-expect-error
const _a: Athlete = { name: "Санжар", results: [9.8] };
// Жаттықтырушының шәкірті спортшы болмаса, қате шығуы керек
// @ts-expect-error
const _b: Coach = { name: "Әлия", born: 1990, athletes: ["Санжар"] };
=== tests
- Жасы туған жылынан есептеледі :: { const a = age({ name: "Санжар", born: 2010 }, 2026), b = age({ name: "Әлия", born: 1990 }, 2030); return (a === 16 && b === 40) || `2010 жылғы адам 2026 жылы ${a}, 1990 жылғы 2030 жылы ${b} жаста болып шықты`; }
- Ең аз уақыттың иесі табылады :: { const r = fastest({ name: "Әлия", born: 1990, athletes: [{ name: "Санжар", born: 2010, results: [10.1, 9.7] }, { name: "Алуа", born: 2011, results: [9.9, 9.5, 12] }, { name: "Ерлан", born: 2011, results: [9.6] }] }); return r === "Алуа" || `Ең аз уақыт 9.5, ол - Алуа, ал функция «${r}» қайтарды`; }
- Нәтижесі жоқ спортшы кедергі болмайды :: { const r = fastest({ name: "Әлия", born: 1990, athletes: [{ name: "Тимур", born: 2011, results: [] }, { name: "Айша", born: 2012, results: [11.2] }] }); return r === "Айша" || `Тимурда нәтиже жоқ, Айшада 11.2. Функция «${r}» қайтарды`; }
- Ешкімде нәтиже болмаса, бос мәтін :: { const a = fastest({ name: "Әлия", born: 1990, athletes: [] }), b = fastest({ name: "Әлия", born: 1990, athletes: [{ name: "Тимур", born: 2011, results: [] }] }); return (a === "" && b === "") || `Шәкіртсіз «${a}», нәтижесіз «${b}» қайтты`; }
- Ортақ өрістер бір рет жазылған :: { const n = (src("script.ts").match(/\bborn\s*:\s*number/g) || []).length; return n === 1 || `\`born: number\` ${n} рет жазылған. Оны \`Person\` ішінде қалдыр да, қалған екеуін содан кеңейт`; }
=== hints
- `Person` ішінде екі ортақ өріс. Қалғанын `interface Athlete extends Person { … }` не `type Athlete = Person & { … }` арқылы құр.
- `fastest` ішінде екі цикл керек: сыртқысы спортшыларды, ішкісі әр спортшының уақыттарын аралайды. Ең аз уақыт пен оның иесін екі айнымалыда сақта.
- `let name = "";` мен `let best = Infinity;` деп баста. Ішкі циклде `if (time < best)` болса, екеуін де жаңарт. Соңында `return name;`.
=== after
`age` функциясы `Person` күтеді, ал біз оған жаттықтырушыны бердік: керек екі өріс бар, жетеді. `Infinity` кез келген уақыттан үлкен, сондықтан бірінші нәтиже әрдайым одан озады.
:::

:::task ancestors
@ level: 3
@ title: Жеті ата
=== text
Жеті атасын жатқа айту - қазақтың ескі дәстүрі. Шежіреде әр адамның `father` өрісі әкесіне апарады, белгілі атаның ең ескісінде ол өріс жоқ.

1. `Person` типін жаз: `name` - мәтін, `father` - болмауы мүмкін, бар болса, ол да `Person`.
2. `ancestors(person)` әкеден бастап барлық атаның атын массив қылып қайтарады. Адамның өз аты кірмейді.
3. `toSeven(person)` жетіге жету үшін тағы неше атаны анықтау керегін қайтарады. Жетеу не одан көп болса, жауабы - 0.
=== start script.ts
// Person типін, ancestors пен toSeven функцияларын жаз


const alua: Person = {
  name: "Алуа",
  father: { name: "Ержан", father: { name: "Мұрат", father: { name: "Қасым" } } },
};
console.log(ancestors(alua).join(", "));
console.log(`Тағы ${toSeven(alua)} ата керек`);
=== ref script.ts
type Person = {
  name: string;
  father?: Person;
};

function ancestors(person: Person): string[] {
  const names: string[] = [];
  let current = person;
  while (current.father) {
    current = current.father;
    names.push(current.name);
  }
  return names;
}

function toSeven(person: Person): number {
  return Math.max(0, 7 - ancestors(person).length);
}

const alua: Person = {
  name: "Алуа",
  father: { name: "Ержан", father: { name: "Мұрат", father: { name: "Қасым" } } },
};
console.log(ancestors(alua).join(", "));
console.log(`Тағы ${toSeven(alua)} ата керек`);
=== types
// Әкесі белгісіз адам да жарайды
const _oldest: Person = { name: "Бекзат" };
const _names: string[] = ancestors(_oldest);
const _left: number = toSeven(_oldest);
// Әкесінің орнына тек аты жазылса, қате шығуы керек
// @ts-expect-error
const _a: Person = { name: "Алуа", father: "Ержан" };
// Аты жоқ әке өтпеуі керек
// @ts-expect-error
const _b: Person = { name: "Алуа", father: {} };
=== tests
- Аталар әкеден басталып, ретімен шығады :: { const r = ancestors({ name: "Санжар", father: { name: "Серік", father: { name: "Болат" } } }); return eq(r, ["Серік", "Болат"]) || `Санжардың аталары: ${JSON.stringify(r)}, керегі ["Серік","Болат"]`; }
- Әкесі белгісіз болса, тізім бос :: { const r = ancestors({ name: "Бекзат" }); return eq(r, []) || `Нәтиже - ${JSON.stringify(r)}`; }
- Жетіге дейін қанша қалғаны дұрыс :: { const a = toSeven({ name: "Бекзат" }), b = toSeven({ name: "Санжар", father: { name: "Серік", father: { name: "Болат" } } }); return (a === 7 && b === 5) || `Атасы белгісіз адамға ${a}, екі атасын білетінге ${b} қайтты. 7 мен 5 керек`; }
- Жеті не тоғыз атасын білсе, 0 :: { const chain = (n) => { let p = { name: "ата" }; for (let i = 0; i < n; i++) p = { name: `${i}`, father: p }; return p; }; const a = toSeven(chain(7)), b = toSeven(chain(9)); return (a === 0 && b === 0) || `Жеті атаға ${a}, тоғыз атаға ${b} қайтты. Екеуінде де 0 керек`; }
- Шежіренің өзі өзгермейді :: { const p = { name: "Санжар", father: { name: "Серік" } }; ancestors(p); toSeven(p); return eq(p, { name: "Санжар", father: { name: "Серік" } }) || `Шақырудан кейін шежіре мынадай болды: ${JSON.stringify(p)}`; }
=== hints
- Типі сабақтағы шежіре мысалындай. Цикл де сондай, тек консольге шығарудың орнына атын массивке қосасың.
- `let current = person;` деп баста. `while (current.father)` ішінде алдымен әкесіне көш, сосын `names.push(current.name)`.
- `toSeven` санауды қайталамасын: `return Math.max(0, 7 - ancestors(person).length);`
=== after
Бір тип, бір цикл, ал тереңдігі шексіз: үш ата да, он ата да осы кодпен оқылады. Өз шежіреңді үйдегілерден сұрап, қағазға жаз да, осы объектіге салып көр. Туыстарыңның толық аты-жөнін интернетке шығарма.
:::

:::quiz
1. Хабар: `Property 'price' is missing in type '{ name: string; }' but required in type 'Product'.` Дұрыс түзету қайсысы?
a) `Product` типінен `name` өрісін өшіру
b) Объектіге `price` өрісін қосу !
c) Объектідегі `name` атын `price` деп ауыстыру
d) `price` мәнін санға айналдыру
> `missing` - жетіспейді, `required` - міндетті. Объектіде `name` бар, оған `price` керек. Мәнін түрлендіретін ештеңе жоқ, себебі өрістің өзі жазылмаған.

2. `phone?: string` өрісі бар `reader` объектісі берілген. Телефон неше таңбадан тұрады, жазылмаса - 0. Қайсысы дұрыс?
a) `reader.phone.length`
b) `String(reader.phone).length`
c) `reader.phone?.length`
d) `reader.phone?.length ?? 0` !
> Екінші нұсқа хабарсыз өтеді, бірақ телефон жоқ болса, 9 береді: `undefined` сөзінде тоғыз әріп бар. Үшіншісі 0 емес, `undefined` қайтарады.

3. Қай жолда хабар шығады?
```ts
type Bike = { readonly frame: string; gears: number };
const bike: Bike = { frame: "KZ-1", gears: 7 };
```
a) `bike.frame = "KZ-2";` !
b) `bike.gears = 8;`
c) `const copy = { ...bike, frame: "KZ-2" };`
d) `console.log(bike.frame);`
> `readonly` тек сол объектінің өрісіне жаңа мән беруге тыйым салады. Оқуға да, басқа мәні бар көшірме жасауға да болады: көшірме - бөлек объект.

4. `type Person = { name: string; father: Person };` дегенде сұрау белгісі ұмытылған. Не болады?
a) TypeScript типтің өзін қате деп табады
b) `father` өздігінен `undefined` болып толады
c) Мұндай объектіні құрып бітіру мүмкін емес !
d) Ештеңе өзгермейді, хабар шықпайды
> Типтің өз атын өзі қолдануына болады. Бірақ енді әр әкеге міндетті түрде тағы бір әке керек, тізбек ешқашан бітпейді. `father?: Person` оған тоқтайтын жер береді.

5. `Pet` интерфейсінде `name: string` пен `age: number` бар. `interface Cat extends Pet { color: string }` типіне қай объект сай?
a) `{ color: "сары" }`
b) `{ name: "Мияу", age: 2, color: "сары" }` !
c) `{ name: "Мияу", color: "сары" }`
d) `{ name: "Мияу", age: "2", color: "сары" }`
> `extends` алдыңғы өрістердің бәрін сақтап, үстіне жаңасын қосады, сондықтан үшеуі де керек. Төртіншісінде жасы мәтін болып тұр.

6. `area(room)` шақыруы не береді?
```ts
function area(r: { w: number; h: number }) {
  return r.w * r.h;
}
const room = { w: 4, h: 5, name: "кабинет" };
```
a) Хабар шығады: `name` өрісі артық
b) Хабар шығады: `room` типінің аты басқа
c) 20 шығады, керек екі өріс бар !
d) 20 шығады, `name` өшіп қалады
> TypeScript өрістерді салыстырады, артығы кедергі емес. Артық өріс туралы хабар объектіні жақшаның ішінде бірден жазғанда ғана шығады. Объектінің өзіне ешкім тимейді.

7. `const price: { [name: string]: number } = { нан: 180 };` деп жазылған. `price["сүт"]` туралы қайсысы дұрыс?
a) Типі `number`, мәні `undefined` !
b) Типі `undefined`, мәні `undefined`
c) Типі `number`, мәні `0`
d) Хабар шығады, код тоқтайды
> Индекс сигнатурасы кез келген кілттің мәнін сан деп жариялайды. Кілттің шынымен бар-жоғын тип білмейді, сондықтан `?? 0` қосуды өзің ұмытпайсың.

8. Бағдарламаға адамдар әртүрлі сөзді іздейді, әр сөздің неше рет ізделгенін санау керек. Нәтиженің типі қайсысы?
a) `{ word: string; count: number }`
b) `{ word?: string; count?: number }`
c) `[string, number]`
d) `{ [word: string]: number }` !
> Сөздер алдын ала белгісіз, олар кілт болады, саны - мәні. Бірінші нұсқа бір ғана сөзді сипаттайды, оны сансыз сөзге қолдану үшін массив керек болар еді.
:::
