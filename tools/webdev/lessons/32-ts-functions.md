---
stage: ts
title: Функция мен массив типтері
lead: Күндіз дұрыс, кешке «undefined» деп сәлемдесетін бет бар. Осы сабақта функцияға не алып, не қайтаратынын уәде қылып жазасың, сонда ұмытылған тармақ пен ұмытылған аргумент бірден көрінеді. Соңында сырттан келген бейтаныс мәнді қауіпсіз тексеріп үйренесің.
time: 85
goals:
- Функцияның қайтару типін жазып, ұмытылған тармағын табу
- Міндетті емес, әдепкі мәні бар және жинаушы параметрді орнымен қолдану
- Массив пен кортеждің типін жазу
- Басқа функцияны қабылдайтын параметрді типпен сипаттау
- Сырттан келген мәнді `any` емес, `unknown` деп алып, тексеру
terms:
- қайтару типі | return type | Функция қандай мән беретінін айтатын белгі. Параметрлер жақшасынан кейін тұрады, мысалы `(hour: number): string`.
- міндетті емес параметр | optional parameter | Атынан кейін `?` тұрады. Шақырғанда берілмесе, ішінде `undefined` болады.
- жинаушы параметр | rest parameter | Алдында үш нүкте тұрған соңғысы: қалған аргументтердің бәрін бір массивке алады.
- кортеж | tuple | Ұзындығы белгілі, әр орнының өз типі бар массив, мысалы `[number, string]`.
- функция типі | function type | Қандай аргумент алып, не қайтаратынын көрсететін жазу, мысалы `(mark: number) => boolean`.
- any типі | any type | Тексеруді өшіретін жазу. Мұндай мәнмен не істесең де, TypeScript үндемейді.
- unknown типі | unknown type | «Ішінде не барын әлі білмеймін» деген жазу. Мәнді тексермей тұрып қолдануға болмайды.
recap:
- Қайтару типі жақшадан кейін жазылады, мысалы `function greeting(hour: number): string`. Ұмытылған тармақ сонда функцияның өзінен табылады.
- `author?: string` берілмеуі мүмкін, сондықтан қолданбай тұрып тексер. Әдепкі мәні бар параметрге тип жазбайсың.
- `...laps: number[]` қалған аргументтерді бір массивке жинайды, әрдайым соңында тұрады.
- Массивтің типі - `number[]` не `string[]`. Бос массивке оны өзің жаз, мысалы `const names: string[] = [];`.
- `[number, string]` кортежі әр орынның типін де, ұзындығын да бекітеді.
- `(mark: number) => boolean` - функцияның типі. Жауабы керек емес функция `void` қайтарады.
- `any` тексеруді өшіреді. Сырттан келген мәнге `unknown` жазып, `typeof` арқылы тексер.
---
## Кешке бұзылатын бет {#return}

Оқу порталы кірген адаммен сәлемдеседі. Әзірлеуші оны таңертең де, түсте де ашып көрді, бәрі дұрыс. Кешкі сегізде беттің түрі мынадай:

:::live greet
@ kind: web
@ height: 210
@ note: Жылжытқышты 9 бен 15-ке апар: сәлем дұрыс шығады. Бет дәл қай сағаттан бастап бұзылады?
=== script.js
function greeting(hour) {
  if (hour < 12) return "Қайырлы таң";
  if (hour < 18) return "Қайырлы күн";
}

const input = document.querySelector("#hour");

function show() {
  const hour = Number(input.value);
  document.querySelector("#time").textContent = `Сағат ${hour}:00`;
  document.querySelector("#hello").textContent = `${greeting(hour)}, Айша!`;
}

input.addEventListener("input", show);
show();
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<p id="time"></p>
<h2 id="hello"></h2>
<label>Сағатты жылжыт
  <input id="hour" type="range" min="6" max="22" value="20">
</label>
=== style.css
body { font-family: system-ui, sans-serif; }
h2 { margin: 4px 0 18px; font-size: 1.7rem; }
#time { margin: 0; color: #5a5148; }
label { display: grid; gap: 6px; }
input { min-height: 32px; accent-color: #8a1f3d; }
:::

`greeting` екі шартты ғана біледі. 20 ешқайсысына түспеді, функция `return` сөзіне жетпей бітті де, `undefined` қайтарды. Бұл қатені көру үшін біреу бетті дәл кешке ашуы керек еді.

Кешті күтпеудің жолы бар. Функция не қайтаратынын уәде қылып жазамыз: параметрлер жақшасынан кейін `: string`.

:::live promise
@ error: expected
@ note: Функцияның соңына кешке арналған үшінші `return` жолын қос. Хабар жоғалды ма?
=== script.ts
function greeting(hour: number): string {
  if (hour < 12) return "Қайырлы таң";
  if (hour < 18) return "Қайырлы күн";
}

console.log(greeting(9));
console.log(greeting(15));
:::

Екі шақыру да дұрыс жауап берді, қате сонда да табылды. TypeScript функцияны сынап көрген жоқ, ішіндегі барлық жолды қарап шықты. Хабарын бөліп оқиық:

| Бөлігі | Не дейді |
|---|---|
| `Function lacks ending return statement` | функцияның соңында `return` жетіспейді |
| `return type does not include 'undefined'` | қайтару типінде `undefined` болуы мүмкін деп айтылмаған |

Жақшадан кейін жазылған типті **қайтару типі** (return type) дейді. Оны жазбасаң да болады, TypeScript `return` жолдарына қарап өзі анықтайды. Бірақ онда ол «мәтін не `undefined`» деп шешеді де, функцияға шағымданбайды. Қате кейін, жауапты қолданған басқа жолдан шығады. Сондықтан тармағы бар функцияға уәдені өзің жазған дұрыс.

## Берілмеген аргумент {#params}

[Функциялар сабағындағы](week-20.html) шақыру қағазы. Мадинаға уақытын ғана айтқымыз келді, ал орнын аттап кеттік.

:::live invite
@ error: expected
@ note: Екінші шақыруды `invite("Мадина", undefined, 12)` деп, үшіншісіне бір есім жазып түзет.
=== script.ts
function invite(name: string, place = "мектеп алаңында", hour = 17) {
  return `${name}, ${place} кездесеміз, сағат ${hour}:00.`;
}

console.log(invite("Тимур"));
console.log(invite("Мадина", 12));
console.log(invite());
:::

JavaScript «Мадина, 12 кездесеміз» деп жаза берді. TypeScript екі шақыруды тоқтатты:

- 6-жолда 12 саны мәтін күткен `place` орнына түскен;
- 7-жолда `Expected 1-3 arguments, but got 0` дейді: бірден үшке дейін аргумент керек, ал берілгені - нөл.

`place` пен `hour` параметрлеріне тип жазбадық. Әдепкі мәні бар параметрдің типі сол мәннен анықталады.

Кейде әдепкі мән де болмайды: кітаптың авторы белгісіз болуы мүмкін. Ондайда аттан кейін сұрау белгісі қойылады.

```ts
function bookLabel(title: string, author?: string): string {
  return author ? `${title}, ${author}` : title;
}

bookLabel("Дала ертегілері");
bookLabel("Күйші бала", "Гүлжан Омарова");
```

Бұл - **міндетті емес параметр** (optional parameter). Функция ішінде оның типі `string | undefined`, сондықтан қолданбай тұрып тексересің. Ондай параметрлер міндеттілерден кейін тұрады.

:::warn
Міндетті емес параметрді тексермей, мәтінге қою. `${title}, ${author}` деген мәтінге TypeScript үндемейді, себебі оған `undefined` та сыяды. Бетте «Дала ертегілері, undefined» деген жазу шығады. Хабар `author.toUpperCase()` сияқты әдіс шақырған жерде ғана шығады.
:::

Аргументтің саны алдын ала белгісіз болса ше? Эстафетада төрт кезең де, он кезең де болуы мүмкін. Соңғы параметрдің алдына үш нүкте қойсаң, ол қалған аргументтердің бәрін бір массивке жинайды. Оны **жинаушы параметр** (rest parameter) дейді.

:::predict relay
@ q: Функцияға төрт аргумент берілді. Консольге не шығады?
=== script.ts
function relay(team: string, ...laps: number[]) {
  let total = 0;
  for (const lap of laps) total += lap;
  return `${team}: ${laps.length} кезең, ${total} секунд`;
}

console.log(relay("7Ә", 14, 13, 15));
=== options
* 7Ә: 4 кезең, 42 секунд
*! 7Ә: 3 кезең, 42 секунд
* 7Ә: 1 кезең, 14 секунд
* TS2554 Expected 2 arguments, but got 4.
=== why
Бірінші аргументті `team` алды, қалған үшеуі `laps` массивіне жиналды: `[14, 13, 15]`. `number[]` олардың әрқайсысы сан болсын дейді. Массив алдындағы үш нүкте элементтерді жаяды, параметр алдындағысы аргументтерді жинайды.
:::

## Массивтің ішіндегі тип {#arrays}

Үш баға бар еді, мұғалім төртіншісін формадан қосты. Бес балдық жүйеде орташа баға қандай шықты?

:::live marks
@ error: expected
@ note: Екінші жолдағы тырнақшаны алып таста. Сосын кодты аш та, меңзерді `marks` сөзінің үстіне апар: типі қалай жазылған?
=== script.ts
const marks = [4, 5, 4];
marks.push("5");

let sum = 0;
for (const mark of marks) sum += mark;
console.log(`Орташа баға: ${sum / marks.length}`);
:::

33.75. `push` массивке `"5"` мәтінін қосты, цикл соңында `+` оны 13-ке жалғап, 135 жасады. TypeScript қатені қосындыдан емес, `push` жолынан тапты: `marks` үш саннан құралған, демек оның типі - `number[]`.

`number[]` - сандар массиві, `string[]` - мәтіндер массиві. Кейбір хабарда `Array<number>` деген түрі кездеседі, ол да сол. Массив әдісінің нәтижесіне де осылай тип табылады:

| Өрнек | Нәтижесінің типі |
|---|---|
| `marks.filter((m) => m > 3)` | `number[]` |
| `marks.map((m) => m + " балл")` | `string[]` |
| `marks.find((m) => m === 2)` | `number | undefined` |
| `marks.join(", ")` | `string` |

`m` параметріне тип жазылмаған, бірақ хабар шықпайды. Массив не сақтайтыны белгілі болғандықтан, `m` - сан екенін TypeScript өзі біледі.

Ал бастапқыда массив бос болса ше?

:::predict empty
@ q: Бос массивке мәтін де, сан да қосылды. Консольге не шығады?
=== script.ts
const names = [];
names.push("Айша");
names.push(7);
console.log(names);
=== options
* TS2322 Type 'number' is not assignable to type 'string'.
* TS2345 Argument of type 'number' is not assignable to parameter of type 'string'.
* ["Айша", "7"]
*! ["Айша", 7]
=== why
Бос массивте қарайтын мән жоқ, сондықтан TypeScript оған кез келген нәрсе қостыра береді. `const names: string[] = [];` деп жазсаң, `push(7)` бірден қатеге айналады. Бос массивке типті әрдайым өзің жаз.
:::

:::note
`marks[10]` типі де - `number`, ал ішінде `undefined` тұр. TypeScript индекстің шегін тексермейді, оны өзің қадағалайсың. Соңғы элементке `marks.at(-1)` ыңғайлы: оның типі - `number | undefined`, тексеруді ұмытуға жол бермейді.
:::

## Екі жауап бірден {#tuple}

Рецептті екі есе көбейту керек. Ол үшін `2.5 кг` деген мәтіннен санын да, өлшемін де алу керек. Функция екеуін бірден қайтарады.

:::live recipe
@ note: `: [number, string]` бөлігін өшіріп, іске қос. `flour * 2` туралы қандай хабар шықты?
=== script.ts
function parseSize(text: string): [number, string] {
  const [amount, unit] = text.split(" ");
  return [Number(amount), unit];
}

const [flour, unit] = parseSize("2.5 кг");
console.log(`Екі есе көп ұн: ${flour * 2} ${unit}`);
:::

`[number, string]` - **кортеж** (tuple): ұзындығы белгілі, әр орнының өз типі бар массив. Бірінші орында әрдайым сан, екіншісінде мәтін. Типті өшірсең, бұл жай массивке айналады: кез келген элементі сан да, мәтін де болуы мүмкін, ондай мәнді 2-ге көбейтуге болмайды.

Кортежде жоқ орынды сұрасаң да, хабар шығады:

```ts
const [flour, unit, price] = parseSize("2.5 кг");
// Tuple type '[number, string]' of length '2' has no element at index '2'.
```

Мұндай жұпты бұрын көргенсің: `Object.entries(count)` әр кілтті мәнімен бірге `[string, number]` қылып береді. Екі-үш мәнге кортеж ыңғайлы. Одан көп болса, объект құр: `[4, 7, 12, true]` деген жазудан қайсысы не екенін ешкім таппайды.

## Функция қабылдайтын функция {#callback}

`filter` әдісіне шартты функция қылып бересің. Өз функцияң да солай шарт қабылдай алады, тек оның не алып, не қайтаратынын типпен айту керек.

:::live count
@ note: Соңғы жолдағы `mark === 2` орнына `mark + " балл"` деп жаз. TypeScript қай сөздің астын сызды?
=== script.ts
function countIf(marks: number[], test: (mark: number) => boolean): number {
  let count = 0;
  for (const mark of marks) {
    if (test(mark)) count += 1;
  }
  return count;
}

const marks = [5, 3, 4, 5, 2, 4];
console.log("Төрт пен бес:", countIf(marks, (mark) => mark >= 4));
console.log("Екілік:", countIf(marks, (mark) => mark === 2));
:::

`(mark: number) => boolean` - **функция типі** (function type). Оны «сан алып, логикалық мән қайтаратын функция» деп оқы. Мұндағы `=>` функция жасамайды: сол жағында кіретіні, оң жағында шығатыны тұр.

Кейбір функцияның жауабы ешкімге керек емес, ол тек бір іс істейді. Оның қайтару типі - `void`:

```ts
function repeat(times: number, action: (i: number) => void): void {
  for (let i = 1; i <= times; i++) action(i);
}

repeat(3, (i) => console.log(`${i}-айналым`));
```

Дайын функцияны да атымен бере саласың. Бірақ мұнда бір қақпан бар:

:::predict shelf
@ q: `label` функциясының екінші параметрі міндетті емес. Консольге не шығады?
=== script.ts
function label(name: string, shelf?: number) {
  return shelf ? `${name}, ${shelf}-сөре` : name;
}

console.log(["Атлас", "Сөздік", "Ертегі"].map(label));
=== options
* ["Атлас", "Сөздік", "Ертегі"]
* ["Атлас, 1-сөре", "Сөздік, 2-сөре", "Ертегі, 3-сөре"]
*! ["Атлас", "Сөздік, 1-сөре", "Ертегі, 2-сөре"]
* TS2554 Expected 2 arguments, but got 1.
=== why
`map` функцияға элементтен бөлек оның индексін де береді. Индекс те, `shelf` те сан, сондықтан TypeScript разы болды. Бірінші индекс - 0, ол жалған мән, сол себепті «Атлас» сөресіз қалды. Дұрысы - `.map((name) => label(name))`.
:::

## Тексеруді өшіретін сөз {#any}

`localStorage` ішінен келген бір мәтінді екі рет оқыдық. Бірінші атқа `any`, екіншісіне `unknown` деген тип жаздық.

:::live saved
@ error: expected
@ note: Қай жолды TypeScript көрсетті, қай жолда код құлады? Сосын 6-жолды өшір де, 7-жолды `if (typeof b === "number") { … }` ішіне ал.
=== script.ts
const text = '"41"';

const a: any = JSON.parse(text);
const b: unknown = JSON.parse(text);

console.log(a.toFixed(1));
console.log(b.toFixed(1));
:::

TypeScript 7-жолды көрсетті, ал код 6-жолда құлады. Керісінше болғаны кездейсоқ емес.

`any` («кез келген») тексеруді өшіреді. `a.toFixed(1)`, `a.abc`, `a + "?"` - бәріне рұқсат, сондықтан қауіпті жол үнсіз өтіп кетті. `JSON.parse` нәтижесінің типі де - `any`, ол қайда жетсе, сол жерде тексеру тоқтайды.

`unknown` («белгісіз») - «ішінде не барын әлі білмеймін» деген сөз. Оған да кез келген мәнді салуға болады, бірақ тексермей тұрып қолдана алмайсың:

```ts
if (typeof b === "number") {
  console.log(b.toFixed(1)); // мұнда b - сан
} else {
  console.log("Рекорд жоқ");
}
```

| Сұрақ | `any` | `unknown` |
|---|---|---|
| Кез келген мән сала аламын ба | иә | иә |
| Тексермей қолдансам ше | үндемейді, код құлауы мүмкін | қате көрсетеді |
| Қашан жазамын | мүмкін болса, жазба | сырттан келген мәнге |

:::warn
Хабардан құтылу үшін `any` жазу. Қызыл сызық жоғалады, бірақ онымен бірге сол мәнге қатысты барлық тексеру де жоғалады. Типін әлі білмесең, `unknown` жаз: ол да хабарды тоқтатады, бірақ тексеруді ұмыттырмайды.
:::

:::deep as number мәнді тексере ме
Бөтен кодтан `JSON.parse(text) as number` деген жазуды жиі көресің. Ол мәнді тексермейді де, түрлендірмейді де, TypeScript-ке «сөзіме сен» дейді. Ішінде мәтін тұрса, қате `any` сияқты жасырынып қалады. Объект пен массивті шынымен тексеруді [кейін үйренесің](week-37.html).
:::

:::task city
@ level: 1
@ title: «Қала» ойыны
=== text
«Қала» ойынында кезекпен қала атын айтасың, айтылған қала қайталанбайды. `canSay` функциясы дұрыс жұмыс істейді, тек типі жоқ.

1. Үш параметрге тип жаз: `city` - мәтін, `used` - мәтіндер массиві, `minLetters` - сан.
2. Қайтару типін жаз: жауап - логикалық мән.

Функцияның денесіне тиіспе.
=== start script.ts
function canSay(city, used, minLetters) {
  return city.length >= minLetters && !used.includes(city);
}

const said = ["Атырау", "Орал", "Тараз"];
console.log(canSay("Семей", said, 4));
console.log(canSay("Орал", said, 4));
=== ref script.ts
function canSay(city: string, used: string[], minLetters: number): boolean {
  return city.length >= minLetters && !used.includes(city);
}

const said = ["Атырау", "Орал", "Тараз"];
console.log(canSay("Семей", said, 4));
console.log(canSay("Орал", said, 4));
=== types
// Дұрыс шақыру қатесіз өтуі керек
const _said: boolean = canSay("Семей", ["Орал"], 4);
// Бірінші аргумент сан болса, қате шығуы керек
// @ts-expect-error
canSay(5, ["Орал"], 4);
// Тізімнің орнына бір ғана қала берілсе, қате шығуы керек
// @ts-expect-error
canSay("Семей", "Орал", 4);
// Әріп саны мәтін болса, қате шығуы керек
// @ts-expect-error
canSay("Семей", ["Орал"], "4");
=== tests
- Қайтару типі жазылған :: uses(/\)\s*:\s*boolean\s*(?:\{|=>)/) || "Параметрлер жақшасынан кейін `: boolean` деп жаз"
- Айтылмаған қалаға `true`, айтылғанына `false` :: { const a = canSay("Семей", ["Орал", "Тараз"], 4), b = canSay("Тараз", ["Орал", "Тараз"], 4); return (a === true && b === false) || `Айтылмаған қалаға ${a}, айтылғанына ${b} қайтты`; }
- Тым қысқа ат өтпейді :: canSay("Ом", [], 4) === false || "Екі әріпті атқа `false` қайтуы керек еді"
=== hints
- Тип әр параметрдің өзінен кейін, қос нүктеден соң тұрады. Үшеуінің түрі шартта аталған.
- Мәтіндер массиві `string[]` деп жазылады. Қайтару типі дөңгелек жақша мен `{` белгісінің арасында тұрады.
- `function canSay(city: string, used: string[], minLetters: number): boolean {`
=== after
Типсіз кезде `canSay("Семей", "Орал", 4)` деген қате шақыру да үнсіз өтетін: мәтінде де `includes` әдісі бар. Жауап кездейсоқ дұрыс болып, қате ұзақ жасырынар еді.
:::

:::task battery
@ level: 1
@ type: fix
@ title: Сағат экранындағы undefined
=== text
Смарт-сағат қуатын сөзбен көрсетеді. Күндіз бәрі дұрыс еді, кешке экранда «undefined» деген жазу пайда болды. TypeScript себебін көрсетіп тұр.

Жетіспейтін тармақты қос: қуаты 20%-дан аз болса, `Зарядтау керек` деген мәтін қайтсын. Қайтару типі өзгермейді.
=== start script.ts
function battery(level: number): string {
  if (level >= 80) return "Қуаты толық";
  if (level >= 20) return "Қуаты жетеді";
}

console.log(battery(95));
console.log(battery(40));
console.log(battery(12));
=== ref script.ts
function battery(level: number): string {
  if (level >= 80) return "Қуаты толық";
  if (level >= 20) return "Қуаты жетеді";
  return "Зарядтау керек";
}

console.log(battery(95));
console.log(battery(40));
console.log(battery(12));
=== types
// Функция сан алып, әрдайым мәтін қайтаруы керек
type _battery = Expect<Equal<typeof battery, (level: number) => string>>;
=== tests
- Қуаты аз болса, зарядтауды сұрайды :: { const bad = [12, 1, 0].find((n) => battery(n) !== "Зарядтау керек"); return bad === undefined || `battery(${bad}) нәтижесі - «${battery(bad)}»`; }
- 19 бен 20 екі түрлі жауап береді :: { const a = battery(19), b = battery(20); return (a === "Зарядтау керек" && b === "Қуаты жетеді") || `battery(19) - «${a}», battery(20) - «${b}»`; }
- Қалған екі тармақ бұрынғыдай :: (battery(80) === "Қуаты толық" && battery(79) === "Қуаты жетеді") || `battery(80) - «${battery(80)}», battery(79) - «${battery(79)}»`
=== hints
- `battery(12)` екі шарттың қайсысына түседі? Ешқайсысына түспесе, функция қалай бітеді?
- Екі `if` те өтпей қалса ғана жететін жер - функцияның соңы. Онда шартсыз `return` тұруы керек.
- Екінші `if` жолынан кейін `return "Зарядтау керек";` деп жаз.
=== after
Енді функцияның кез келген жолы мәтінмен бітеді. Қайтару типін `string | undefined` қылсаң да хабар жоғалар еді, бірақ сағат экранындағы «undefined» сол күйі қалар еді.
:::

:::task award
@ level: 2
@ title: Мақтау қағазы
=== text
Байқаудан кейін әр қатысушыға қағаз беріледі. `award(name, contest, place)` функциясы қағаздың бір жолын қайтарады:

| Шақыру | Нәтижесі |
|---|---|
| `award("Аружан", "Шахмат турнирі", 2)` | `Аружан, Шахмат турнирі, 2-орын` |
| `award("Санжар", "Шахмат турнирі")` | `Санжар, Шахмат турнирі, қатысушы` |

Алғашқы екі параметр - мәтін. Орын міндетті емес, берілсе, сан болады. Функцияны типтерімен бірге толық жаз.
=== start script.ts
// award функциясын осы жерге жаз


console.log(award("Аружан", "Шахмат турнирі", 2));
console.log(award("Санжар", "Шахмат турнирі"));
=== ref script.ts
function award(name: string, contest: string, place?: number): string {
  const result = place === undefined ? "қатысушы" : `${place}-орын`;
  return `${name}, ${contest}, ${result}`;
}

console.log(award("Аружан", "Шахмат турнирі", 2));
console.log(award("Санжар", "Шахмат турнирі"));
=== types
// Орынсыз да, орынмен де шақыруға болады
const _a: string = award("Дана", "Ән байқауы");
const _b: string = award("Дана", "Ән байқауы", 1);
// Орын мәтін болып берілсе, қате шығуы керек
// @ts-expect-error
award("Дана", "Ән байқауы", "1");
// Байқаудың аты ұмытылса, қате шығуы керек
// @ts-expect-error
award("Дана");
=== tests
- Орны бар қатысушы :: { const r = award("Дана", "Ән байқауы", 1); return r === "Дана, Ән байқауы, 1-орын" || `award("Дана", "Ән байқауы", 1) нәтижесі - «${r}»`; }
- Орны жоқ қатысушы :: { const r = award("Тимур", "Робот жарысы"); return r === "Тимур, Робот жарысы, қатысушы" || `Орын берілмегенде нәтиже - «${r}»`; }
- Мысалдағы екі жол консольде :: eq(logs, ["Аружан, Шахмат турнирі, 2-орын", "Санжар, Шахмат турнирі, қатысушы"]) || `Консольде қазір: «${logs.join(" / ")}»`
=== hints
- Үшінші параметрді шақырғанда жазбауға болады. Мұндай параметрдің атынан кейін қандай белгі тұрады?
- `place?: number` ішінде `undefined` болуы мүмкін. Алдымен соңғы сөзді таңда: `қатысушы` ма, әлде орны ма?
- `const result = place === undefined ? "қатысушы" : place + "-орын";`. Сосын үшеуін үтірмен біріктіріп қайтар.
=== after
`place = 0` деген әдепкі мәнмен де шығаруға болар еді, бірақ «нөлінші орын» деген өмірде жоқ. `place?: number` ойды тура айтады: орын болмауы мүмкін.
:::

:::task lift
@ level: 2
@ title: Лифт көтере ме
=== text
Лифттің қабырғасында «400 кг» деп жазулы тұр. `canLift` функциясының бірінші аргументі - осы шек, одан кейінгілері - кірген адамдардың салмағы. Олар нешеу болатыны алдын ала белгісіз.

Салмақтардың қосындысы шектен аспаса, `true`, асып кетсе, `false` қайтсын. Ешкім кірмесе де, жауап - `true`.

- `canLift(400, 72, 55, 80)` нәтижесі - `true`
- `canLift(150, 72, 55, 80)` нәтижесі - `false`
=== start script.ts
function canLift(limit: number) {
  // функцияны аяқта
}

console.log(canLift(400, 72, 55, 80));
console.log(canLift(150, 72, 55, 80));
=== ref script.ts
function canLift(limit: number, ...people: number[]): boolean {
  let total = 0;
  for (const weight of people) total += weight;
  return total <= limit;
}

console.log(canLift(400, 72, 55, 80));
console.log(canLift(150, 72, 55, 80));
=== types
// Адам саны қанша болса да, шақыруға болады
const _none: boolean = canLift(400);
const _five: boolean = canLift(400, 60, 70, 80, 55, 48);
// Салмақ мәтін болып берілсе, қате шығуы керек
// @ts-expect-error
canLift(400, "72");
// Бірнеше салмақ бір массив болып берілсе, қате шығуы керек
// @ts-expect-error
canLift(400, [72, 55]);
=== tests
- Салмақ шектен аспаса, `true` :: { const r = canLift(400, 72, 55, 80); return r === true || `canLift(400, 72, 55, 80) нәтижесі - ${r}`; }
- Салмақ асып кетсе, `false` :: { const r = canLift(200, 90, 60, 51); return r === false || `Қосынды 201, шек 200, нәтиже - ${r}`; }
- Дәл шегіне тең салмақты көтереді :: { const r = canLift(150, 80, 70); return r === true || `Қосынды 150, шек 150, нәтиже - ${r}`; }
- Бос лифт те, бір адам да есептеледі :: { const a = canLift(100), b = canLift(100, 101); return (a === true && b === false) || `Бос лифтте ${a}, 101 келілік бір адамда ${b} қайтты`; }
=== hints
- Салмақтарды бір-бірлеп параметр қылма, олар нешеу екенін білмейсің. Қалған аргументтің бәрін жинайтын параметр керек.
- Жинаушы параметрдің алдында үш нүкте, соңында массив типі тұрады: `...people: number[]`.
- Қосындыны циклмен не `reduce` арқылы тап, сосын `return total <= limit;`.
=== after
Адам кірмегенде `people` - бос массив, қосынды 0 болып қалады, бөлек шарт керек болмады. `canLift(400, [72, 55])` деп шақырғың келсе, массивті жаясың: `canLift(400, ...weights)`.
:::

:::task point
@ level: 2
@ title: Картадағы нүкте
=== text
Карта қосымшасы нүктені екі санмен белгілейді: алдымен ендік, сосын бойлық. Пайдаланушы оны көшірген кезде бір мәтін келеді: `51.17, 71.45`. Сандардың арасында әрдайым үтір мен бос орын тұрады.

`parsePoint` әзірге екі мәтін қайтарып отыр, сондықтан соңғы жолдағы қосу `51.171` деген қате жауап береді. Функция екі саннан тұратын кортеж қайтарсын, қайтару типін де соған сай жаз. Шақыратын жолдар өзгермейді.
=== start script.ts
function parsePoint(text: string) {
  return text.split(", ");
}

const [lat, lng] = parsePoint("51.17, 71.45");
console.log(`Ендік ${lat}, бойлық ${lng}`);
console.log(`Бір градус солтүстікке: ${lat + 1}`);
=== ref script.ts
function parsePoint(text: string): [number, number] {
  const [lat, lng] = text.split(", ");
  return [Number(lat), Number(lng)];
}

const [lat, lng] = parsePoint("51.17, 71.45");
console.log(`Ендік ${lat}, бойлық ${lng}`);
console.log(`Бір градус солтүстікке: ${lat + 1}`);
=== types
// Функция мәтін алып, екі саннан тұратын кортеж қайтаруы керек
type _point = Expect<Equal<ReturnType<typeof parsePoint>, [number, number]>>;
type _text = Expect<Equal<Parameters<typeof parsePoint>, [string]>>;
=== tests
- Екі мән де сан, реті сақталған :: { const r = parsePoint("43.24, 76.89"); return eq(r, [43.24, 76.89]) || `parsePoint("43.24, 76.89") нәтижесі - ${JSON.stringify(r)}, керегі [43.24,76.89]`; }
- Теріс координатаны да оқиды :: { const r = parsePoint("-33.87, 151.21"); return eq(r, [-33.87, 151.21]) || `parsePoint("-33.87, 151.21") нәтижесі - ${JSON.stringify(r)}`; }
- Қосу дұрыс шығады :: near(Number(String(logs.at(-1)).split(": ")[1]), 52.17, 0.001) || `Соңғы жолда «${logs.at(-1)}» тұр`
=== hints
- `split` екі мәтін береді. Әрқайсысын санға айналдырып, жаңа массивке салу керек.
- Қайтару типі - екі орны бар кортеж, екі орында да `number`.
- `const [lat, lng] = text.split(", ");`, сосын `return [Number(lat), Number(lng)];`. Функцияның басында `: [number, number]` тұрсын.
=== after
`text.split(", ").map(Number)` да екі сан береді, бірақ TypeScript оған келіспейді: массивтің дәл екі элементі барын `map` уәде етпейді. Кортежді екі орнымен қолмен құрсаң, күмән қалмайды.
:::

:::task pulse
@ level: 2
@ type: fix
@ title: Білезік NaN көрсетеді
=== text
Фитнес білезік жүрек соғысын төрт рет өлшеп, орташасын шығаруы керек. Экранда `NaN` тұр, ал TypeScript үндемейді: параметрдің типі `any`, сондықтан ол функцияның ішін тексермейді.

`any` орнына дұрыс типін жаз. Жасырынған қате сол сәтте өзі шығады, оны да түзет. Консольде `Орташа соғысы: 81` болуы керек.
=== start script.ts
function average(beats: any) {
  let sum = 0;
  for (const beat of beats) sum += beat;
  return Math.round(sum / beats.lenght);
}

const today = [72, 88, 95, 69];
console.log(`Орташа соғысы: ${average(today)}`);
=== ref script.ts
function average(beats: number[]) {
  let sum = 0;
  for (const beat of beats) sum += beat;
  return Math.round(sum / beats.length);
}

const today = [72, 88, 95, 69];
console.log(`Орташа соғысы: ${average(today)}`);
=== types
// Сандар массивімен шақыруға болады
const _avg: number = average([60, 70]);
// Мәтіндер массиві берілсе, қате шығуы керек
// @ts-expect-error
average(["60", "70"]);
// Массивтің орнына бір сан берілсе, қате шығуы керек
// @ts-expect-error
average(60);
=== tests
- Төрт өлшемнің орташасы - 81 :: logs.at(-1) === "Орташа соғысы: 81" || `Консольде «${logs.at(-1)}» тұр`
- Басқа өлшемдерді де есептейді :: { const a = average([60]), b = average([70, 71, 75]); return (a === 60 && b === 72) || `average([60]) нәтижесі ${a}, average([70, 71, 75]) нәтижесі ${b}. 60 пен 72 керек`; }
- Кодта `any` қалмаған :: !uses(/\bany\b/) || "`any` тұрған жерде тексеру әлі өшіп тұр"
=== hints
- `today` ішінде не тұр? Параметрге соның типін жазасың.
- Сандар массиві - `number[]`. Жазған бойда төртінші жолдың асты сызылады, хабардың соңында дұрыс ат ұсынылған.
- `beats: number[]` және `beats.length`.
=== after
`beats.lenght` бар болғаны `undefined` беріп, 324-ті соған бөлгенде `NaN` шықты. Осындай бір әріптік қатені адам ұзақ іздейді, ал TypeScript `any` алынған сәтте тапты.
:::

:::task pick
@ level: 3
@ title: Өз filter функцияң
=== text
Массивтің `filter` әдісі іштей не істейді? Соны өзің құрастыр. `pick` функциясының екі параметрі бар:

- `words` - мәтіндер массиві;
- `test` - бір мәтін алып, логикалық мән қайтаратын функция.

`pick` әр сөзге `test` функциясын бір рет шақырады да, `true` қайтқан сөздерді бұрынғы ретімен жаңа массивке жинап қайтарады. Берілген массив өзгермейді. Дайын `filter` әдісін қолданба.
=== start script.ts
// pick функциясын осы жерге жаз


const dishes = ["бауырсақ", "ет", "қуырдақ", "сорпа", "бешбармақ"];
console.log(pick(dishes, (dish) => dish.length > 5));
console.log(pick(dishes, (dish) => dish.includes("р")));
=== ref script.ts
function pick(words: string[], test: (word: string) => boolean): string[] {
  const result: string[] = [];
  for (const word of words) {
    if (test(word)) result.push(word);
  }
  return result;
}

const dishes = ["бауырсақ", "ет", "қуырдақ", "сорпа", "бешбармақ"];
console.log(pick(dishes, (dish) => dish.length > 5));
console.log(pick(dishes, (dish) => dish.includes("р")));
=== types
// Нәтижесі - мәтіндер массиві
const _words: string[] = pick(["шай", "сүт"], (word) => word.length > 1);
// Шарт логикалық мән емес, мәтін қайтарса, қате шығуы керек
// @ts-expect-error
pick(["шай"], (word) => word.toUpperCase());
// Сөздердің орнына сандар берілсе, қате шығуы керек
// @ts-expect-error
pick([1, 2], () => true);
// Функцияның орнына мәтін берілсе, қате шығуы керек
// @ts-expect-error
pick(["шай"], "шай");
=== tests
- Шартқа сай сөздер бұрынғы ретімен қалады :: { const r = pick(["шай", "ірімшік", "нан", "қаймақ"], (w) => w.length > 3); return eq(r, ["ірімшік", "қаймақ"]) || `Төрт сөзден ${JSON.stringify(r)} қалды, керегі ["ірімшік","қаймақ"]`; }
- Бірде-бір сөз сай келмесе, бос массив қайтады :: { const r = pick(["шай", "нан"], () => false); return eq(r, []) || `Нәтиже - ${JSON.stringify(r)}`; }
- `test` әр сөзге бір рет шақырылады :: { const seen = []; pick(["а", "б", "в"], (w) => { seen.push(w); return true; }); return eq(seen, ["а", "б", "в"]) || `test мына ретпен шақырылды: ${seen.join(", ") || "шақырылмады"}`; }
- Берілген массив өзгермейді :: { const list = ["шай", "нан"], r = pick(list, () => true); return (eq(list, ["шай", "нан"]) && r !== list) || "Нәтижені жаңа массивке жина, `words` сол күйі қалсын"; }
- Дайын `filter` қолданылмаған :: !uses(/\.filter\s*\(/) || "`filter` ішін өзің жаз: цикл мен `push` жеткілікті"
=== hints
- Екінші параметрдің типі `countIf` мысалындағы `test` сияқты, тек сан орнына мәтін алады: `(word: string) => boolean`.
- Бос массивтен баста, типін ұмытпа: `const result: string[] = [];`. Циклде `test(word)` шын болса, сөзді қос.
- Басы: `function pick(words: string[], test: (word: string) => boolean): string[] {`. Циклде `if (test(word)) result.push(word);`, соңында `return result;`.
=== after
Функцияң шарттың не туралы екенін білмейді, тек «иә» не «жоқ» дегенін естиді. Сандарға да жарайтын `pick` жазу үшін `string` сөзін ауыстыра беру керек пе? Жоқ, оның жолын [кейін көресің](week-35.html).
:::

:::task record
@ level: 3
@ title: Сақталған рекорд
=== text
Ойын рекордты браузерде мәтін қылып сақтайды. Ескі нұсқа оған басқа нәрсе жазып кеткен болуы мүмкін, ал кейбіреулер санды қолмен өзгертеді. `readRecord` функциясы кез келген мәтіннен аман шығуы керек:

| `text` ішінде | Нәтижесі |
|---|---|
| `4200`, `0` | сол санның өзі |
| `"4200"`, `null`, `[4200]`, `-5` | 0 |
| `{4200` сияқты бүлінген JSON не бос мәтін | 0, код құламайды |

`any` тұрған жерге `unknown` жаз. Сонда TypeScript мәнді тексермей қайтартпайды.
=== start script.ts
function readRecord(text: string): number {
  const data: any = JSON.parse(text);
  return data;
}

console.log(readRecord("4200"));
console.log(readRecord('"4200"'));
console.log(readRecord("{4200"));
=== ref script.ts
function readRecord(text: string): number {
  try {
    const data: unknown = JSON.parse(text);
    if (typeof data === "number" && data >= 0) {
      return data;
    }
  } catch {
    return 0;
  }
  return 0;
}

console.log(readRecord("4200"));
console.log(readRecord('"4200"'));
console.log(readRecord("{4200"));
=== types
// Функция мәтін алып, сан қайтаруы керек
type _record = Expect<Equal<typeof readRecord, (text: string) => number>>;
=== tests
- Дұрыс рекорд өзгермей қайтады :: { const a = readRecord("4200"), b = readRecord("0"), c = readRecord("37.5"); return (a === 4200 && b === 0 && c === 37.5) || `4200, 0, 37.5 мәтіндерінен ${JSON.stringify([a, b, c])} шықты`; }
- Сан емес дерекке 0 қайтады :: { const bad = ['"4200"', "null", "[4200]", "true", '{"score":4200}'].find((t) => readRecord(t) !== 0); return bad === undefined || `${bad} берілгенде ${JSON.stringify(readRecord(bad))} қайтты, 0 керек`; }
- Теріс рекорд 0 болады :: { const r = readRecord("-5"); return r === 0 || `-5 берілгенде ${r} қайтты`; }
- Бүлінген мәтін кодты құлатпайды :: { for (const t of ["{4200", "", "рекорд"]) { let r; try { r = readRecord(t); } catch (e) { return `«${t}» берілгенде код құлады: ${e.message}`; } if (r !== 0) return `«${t}» берілгенде ${JSON.stringify(r)} қайтты, 0 керек`; } return true; }
- `any` орнында `unknown` тұр :: { if (uses(/\bany\b/)) return "`any` әлі қалып қойған"; return uses(/\bunknown\b/) || "`JSON.parse` нәтижесіне `unknown` типін жаз"; }
=== hints
- Екі бөлек қауіп бар. Мәтін JSON емес болса, `JSON.parse` қате лақтырады. JSON болса да, ішінде сан болмауы мүмкін.
- `const data: unknown = JSON.parse(text);` деген соң, `if (typeof data === "number" && data >= 0)` ішінде ғана `data` қайтаруға болады.
- Осының бәрін `try { … }` ішіне ал, `catch { return 0; }` қос. Шартқа түспеген мән үшін де соңында `return 0;` керек.
=== after
Функцияға не берсең де, шығатыны - 0 не оң сан. Мұндай «кіре берістегі күзетші» біреу болса, қалған код рекордтың сан екеніне сене алады.
:::

:::quiz
1. TypeScript мына функцияда `return` жетіспейтінін айтты. Қай шақыру `undefined` қайтарады?
```ts
function size(cm: number): string {
  if (cm > 40) return "үлкен";
  if (cm < 36) return "кіші";
}
```
a) `size(41)`
b) `size(35)`
c) `size(40)` !
d) `size(20)`
> 40 саны 40-тан үлкен де, 36-дан кіші де емес: екі шарт та өтпейді. 36 мен 40-тың арасындағы өлшемнің бәрі осындай, сондықтан соңында шартсыз `return` керек.

2. Функцияның басы мынадай. Қай шақыру қатесіз өтеді?
```ts
function book(title: string, pages = 100, author?: string)
```
a) `book()`
b) `book("Атлас", undefined, "Дана")` !
c) `book("Атлас", "Дана")`
d) `book(100, "Атлас")`
> `undefined` берілсе, `pages` әдепкі мәнін алады, автор өз орнында қалады. Үшінші нұсқада «Дана» екінші орынға, сан күткен `pages` параметріне түсіп қалады.

3. `function pack(limit: number, ...items: string[])` функциясы `pack(3, "шам", "арқан")` деп шақырылды. `items` ішінде не бар?
a) `["шам", "арқан"]` !
b) `[3, "шам", "арқан"]`
c) `"шам"`
d) `"шам, арқан"`
> 3 саны `limit` параметріне кетті, жинаушы параметр қалғанын ғана алады. Оның ішінде әрдайым массив болады, тіпті бір ғана аргумент қалса да.

4. `const temps = [3, -2, 5];` деп жазылған. `temps.map((t) => t > 0)` нәтижесінің типі қандай?
a) `number[]`
b) `boolean`
c) `(number | boolean)[]`
d) `boolean[]` !
> `map` әр элементтің орнына функция қайтарған мәнді қояды, ал салыстыру логикалық мән береді. `number[]` дегенді `filter` қайтарар еді.

5. Функция қаланың атын және халқының санын бірге қайтарады. Қайтару типінің қайсысы ең дәл?
a) `string[]`
b) `[string, number]` !
c) `(string | number)[]`
d) `[string | number]`
> Кортеж бірінші орында мәтін, екіншісінде сан тұрғанын айтады. Үшінші нұсқа кез келген орында екеуінің бірі болады дейді, төртіншісі - бір-ақ орны бар кортеж.

6. `function each(names: string[], action: (name: string) => void): void` деп жазылған. Қай шақыру дұрыс?
a) `each(names, (n) => console.log(n))` !
b) `each(names, console.log("Айша"))`
c) `each(names, (n: number) => n * 2)`
d) `each("Айша", (n) => n.length)`
> Екінші нұсқада функция берілген жоқ, `console.log` сол жерде бірден шақырылды да, оның жауабы берілді. Үшіншісі сан күтеді, ал аттар - мәтін.

7. Мына код туралы қайсысы дұрыс?
```ts
const user: any = JSON.parse('{"name": "Дана"}');
console.log(user.nmae.toUpperCase());
```
a) TypeScript `nmae` сөзін қызыл сызады
b) Консольге `ДАНА` шығады
c) Консольге `undefined` шығады
d) TypeScript үндемейді, код екінші жолда құлайды !
> `any` қате атты да тексертпейді. `user.nmae` мәні - `undefined`, ал `undefined` ішінен әдіс шақырғанда код тоқтайды, сондықтан консольге ештеңе шығып үлгермейді.

8. `data` типі - `unknown`. Оған 1 қосудың қауіпсіз жолы қайсысы?
a) `data + 1`
b) `(data as number) + 1`
c) `typeof data === "number" ? data + 1 : 0` !
d) `const n: any = data; n + 1`
> Тек `typeof` ішінде не барын шынымен қарайды. `as number` пен `any` хабарды ғана тоқтатады: `data` мәтін болса, `+` қоспай, жалғап қояды.
:::
