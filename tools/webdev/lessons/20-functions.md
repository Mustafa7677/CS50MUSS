---
stage: js
title: Функциялар
lead: Бір есеп үш жерде керек болса, оны үш рет жазбайсың: ат бересің де, шақырасың. Функцияға мән беруді, одан жауап алуды және ұзын кодты бөлек тексерілетін шағын бөліктерге бөлуді үйренесің.
time: 80
goals:
- Қайталанатын есепті функция қылып жазып, әртүрлі мәнмен шақыру
- Нәтижені консольге шығармай, `return` арқылы қайтару
- Параметрге әдепкі мән қою
- Қысқа функцияны бағдарша арқылы бір жолға жазу
- Функцияның ішіндегі айнымалы сыртқа неге көрінбейтінін түсіндіру
terms:
- функция | function | Ат берілген, керек кезінде шақырылатын код бөлігі.
- параметр | parameter | Функцияны жасағанда жақшаға жазылатын ат. Шақырғанда берілген мән соған түседі.
- аргумент | argument | Шақырған кезде жақшаға қойылатын нақты мән.
- қайтарылатын мән | return value | Функция бітіргенде шақырылған жеріне беретін жауап. Болмаса, орнында `undefined` тұрады.
- бағдарша функция | arrow function | `=>` белгісімен жазылатын қысқа түрі, мысалы `(n) => n * 2`.
- көріну аймағы | scope | Айнымалыны қолдануға болатын жер. Көбіне ол жасалған фигуралы жақшаның іші.
- таза функция | pure function | Бірдей аргументке әрдайым бірдей жауап беретін әрі сыртқы ештеңені өзгертпейтін түрі.
recap:
- Функцияны бір рет жасайсың, қанша керек болса, сонша шақырасың. Шақырылмаса, оның денесі орындалмайды.
- `return` жауапты шақырылған жерге береді де, функцияны сол сәтте бітіреді. `console.log` тек көрсетеді, жауап бермейді.
- Берілмеген аргументтің орнында `undefined` тұрады. Оған әдепкі мән қоюға болады, мысалы `(hour = 17)`.
- Бағдарша функцияда фигуралы жақша болмаса, өрнектің мәні өзі қайтарылады. Жақша болса, `return` керек.
- `let` пен `const` арқылы жасалған айнымалы тек өз жақшасының ішінде көрінеді.
- Айрықша жағдайларды функцияның басында ерте қайтарып жібер, негізгі есеп соңында тұрсын.
- Таза функция сыртқы айнымалыны өзгертпейді, сондықтан оны тексеру де, қайта қолдану да оңай.
---
## Бір есеп, көп шақыру {#start}

Айнымалылар сабағында 135 минутты сағат пен минутқа бөлгенсің. Енді сол есеп үш жерде керек. Оны бір рет жазып, үш рет шақырамыз.

:::live duration
@ note: Тағы бір жол қос: өзің соңғы көрген фильмнің ұзақтығын осы функция есептеп берсін.
=== script.js
function duration(total) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${hours} сағат ${minutes} минут`;
}

console.log("Фильм:", duration(135));
console.log("Концерт:", duration(80));
console.log("Футбол:", duration(105));
:::

Мұндай ат берілген код бөлігін **функция** (function) дейді. Ол екі кезеңнен тұрады.

Алдымен функцияны жасайсың: `function` сөзі, аты, жақшада **параметр** (parameter), фигуралы жақшада денесі. Бұл жерде ештеңе орындалмайды, браузер тек не істеу керегін есте сақтайды.

Сосын оны шақырасың: `duration(135)`. Жақшадағы нақты мәнді **аргумент** (argument) дейді. 135 саны `total` параметріне түседі, дене орындалады, ал `return` жанындағы нәтиже `duration(135)` деп жазылған жерге келіп тұрады. Екінші шақыруда `total` 80 болады, біріншісінен ештеңе қалмайды.

Функцияның аты әрекетті не нәтижені айтсын: `countDays`, `duration`, `isOpen`. Жақшасыз `duration` деп жазсаң, шақыру болмайды, ол - функцияның өзі.

## Жауап қайтару {#return}

Келесі функцияда `return` жоқ, оның орнында `console.log` тұр. Айырмасы қандай?

:::predict print
@ q: Консольге не шығады?
=== script.js
function double(n) {
  console.log(n * 2);
}

const result = double(4);
console.log(result);
=== options
* 8
* 8\n8
*! 8\nundefined
* undefined
=== why
Бірінші жолды функцияның ішіндегі `console.log` шығарды. Бірақ функция ештеңе қайтармады, сондықтан `result` ішінде `undefined` қалды.
:::

`console.log` нәтижені адамға көрсетеді, `return` оны кодқа береді. Қайтарылған мәнді айнымалыға салуға, басқа есепке қосуға, келесі функцияға беруге болады:

:::live paint
@ note: Екінші қабырға қос: ені 5, биіктігі 3 метр, есігі жоқ. Барлығы неше шаршы метр болды?
=== script.js
function area(width, height) {
  return width * height;
}

const wall = area(4, 3);
const door = area(1, 2);

console.log(`Бояйтын жер: ${wall - door} шаршы метр`);
console.log(`Екі қабат жақсақ: ${(wall - door) * 2} шаршы метр`);
:::

Екі параметр үтірмен бөлінеді, аргументтер де сол ретпен беріледі: біріншісі - ені, екіншісі - биіктігі.

`return` функцияны сол сәтте бітіреді, одан кейінгі жолдар орындалмайды.

:::warn
`return` сөзінен кейін жаңа жолға өту. Код сол жолдың соңына өзі `;` қояды да, функция `undefined` қайтарады, ал келесі жолдағы есеп орындалмай қалады. Нәтиже ұзын болса, ашылған жақшаны `return` жанында қалдыр: `return (`.
:::

## Параметрдің әдепкі мәні {#params}

Кездесудің орны мен уақыты көбіне бірдей. Оларды әр шақыруда қайталамау үшін параметрге бірден мән беріп қоямыз.

:::live invite
@ note: Тек сағатын өзгерткің келсе ше? `invite("Дана", undefined, 10)` деген шақыру қосып көр.
=== script.js
function invite(name, place = "мектеп алаңында", hour = 17) {
  return `${name}, ${place} кездесеміз, сағат ${hour}:00.`;
}

console.log(invite("Тимур"));
console.log(invite("Мадина", "кітапханада"));
console.log(invite("Ерлан", "саябақта", 12));
:::

Аргумент берілмесе не `undefined` берілсе, теңдіктен кейінгі әдепкі мән алынады. `0` мен `""` - берілген мән, олар ауыспайды. Әдепкісі бар параметрлерді соңына қойған ыңғайлы: шақырғанда оларды жазбай-ақ қоясың.

Ал әдепкі мән де, аргумент те болмаса ше?

:::predict missing
@ q: Екінші аргумент ұмытылды. Консольге не шығады?
=== script.js
function ticketSum(price, count) {
  return price * count;
}

console.log(ticketSum(500));
=== options
* 500
* 0
* undefined
*! NaN
=== why
`count` мәні берілмеді, сондықтан ол `undefined` болды. 500-ді `undefined`-ке көбейткенде сан шықпайды: `NaN`. JavaScript аргумент санын тексермейді, қате де көрсетпейді.
:::

## Бағдарша функция {#arrow}

Қысқа функцияны бір жолға сыйдыруға болады. Жазуындағы `=>` белгісіне қарап, оны **бағдарша функция** (arrow function) дейді.

:::live arrow
@ note: `fare` функциясының ішіндегі `return` сөзін өшір. Үшінші жолда не шықты?
=== script.js
const double = (n) => n * 2;
const fullTitle = (name, year) => `«${name}», ${year} жыл`;

const fare = (km) => {
  const start = 400;
  return start + km * 120;
};

console.log(double(21));
console.log(fullTitle("Дала ертегілері", 2024));
console.log(fare(5));
:::

Функция мұнда да мән сияқты: оны `const` арқылы атап сақтап қойдық, шақыруы бұрынғыдай. Бағдарша екі таңбамен теріледі: алдымен `=`, сосын `>`. Сол жағында параметрлер, оң жағында денесі тұр.

- Дене бір ғана өрнек болса, фигуралы жақша да, `return` те жазылмайды: өрнектің мәні өзі қайтарылады.
- Бірнеше жол керек болса, фигуралы жақша ашылады. Онда `return` міндетті.

Атаулы, ұзындау функцияға `function` жазуы оқуға ыңғайлы. Бағдарша түрі функцияны басқа функцияға бергенде керек болады, оны [массив әдістері](week-22.html) туралы сабақта көресің.

:::deep функцияны жасалған жерінен бұрын шақыруға бола ма
`function duration(…)` түрінде жазылғанын файлдың басында да шақыруға болады: браузер мұндай функцияларды код орындалмай тұрып тауып алады. Бағдарша функция `const` айнымалысында тұр, ал айнымалы өз жолына жеткенше дайын емес. Оны ерте шақырсаң, қате шығады. Chrome оны `Cannot access 'double' before initialization` деп жазады.
:::

## Айнымалы қай жерде көрінеді {#scope}

Функция ішінде `sum` есептелді. Оны сыртта шығарып көрейік.

:::live scope
@ error: expected
@ note: Соңғы жолдағы `sum` орнына `total(3)` қойып, қатені түзет.
=== script.js
const price = 900;

function total(count) {
  const sum = price * count;
  return sum;
}

console.log(total(2));
console.log(sum);
:::

`const` пен `let` арқылы жасалған айнымалы өзі тұрған фигуралы жақшаның ішінде ғана көрінеді. Сол жерді оның **көріну аймағы** (scope) дейді. Ереже бір бағытта жүреді: функция сыртындағы `price` атын көреді, ал сырт жақ функцияның ішін көрмейді. Функциядан мән шығарудың жолы - `return`.

`if` пен циклдің жақшасы да осындай аймақ. Сол себепті цикл ішінде жасалған айнымалы одан кейін жоқ болып кетеді.

Мұның пайдасы бар: әр функцияда `sum`, `count`, `i` деген аттарды қорықпай қолданасың, олар бір-біріне кедергі болмайды.

:::predict inside
@ q: Сыртта да, функция ішінде де `count` бар. Консольге не шығады?
=== script.js
let count = 10;

function restart() {
  let count = 0;
  count++;
  return count;
}

console.log(restart(), count);
=== options
*! 1 10
* 1 1
* 11 11
* 0 10
=== why
`let count = 0` функция ішінде жаңа айнымалы жасады, сыртқы `count` оған қатысы жоқ бөлек айнымалы болып қалды. `let` сөзі болмаса, функция сыртқы айнымалының өзін өзгертіп, `1 1` шығар еді.
:::

## Ерте қайтару және таза функция {#pure}

Кітапты кешіктірген оқырман күніне 50 теңге төлейді, бірақ айыппұл 1500 теңгеден аспайды.

:::live fine
@ note: `fine(30)` пен `fine(31)` нәтижесін шығар. Бірінші `if` жолын өшірсең, `fine(-2)` не береді?
=== script.js
function fine(days) {
  if (days <= 0) return 0;
  if (days > 30) return 1500;
  return days * 50;
}

console.log(fine(-2));
console.log(fine(4));
console.log(fine(45));
:::

`return` функцияны бірден бітіретіндіктен, айрықша жағдайларды басында шешіп, шығарып жіберуге болады. `else` тізбегі де, қабат-қабат жақша да керек болмайды: үшінші жолға тек кәдімгі жағдай жетеді. Мұны **ерте қайтару** (early return) дейді.

Енді екі функцияны салыстыр:

```js
let total = 0;

// сыртқы айнымалыны өзгертеді
function addToTotal(price) {
  total += price;
  return total;
}

// тек өз параметрлеріне қарайды
function add(sum, price) {
  return sum + price;
}
```

`addToTotal(100)` бірінші шақырғанда 100, екіншісінде 200 қайтарады: жауап бұрын не болғанына байланысты. `add(0, 100)` қашан шақырсаң да, 100. Екіншісі - **таза функция** (pure function): бірдей аргументке әрдайым бірдей жауап береді, сыртқы ештеңеге тимейді.

Консольге жазу, айнымалыны өзгерту, бетке бірдеңе шығару бәрібір керек, оларды **жанама әсер** (side effect) дейді. Есепті таза функцияға, ал көрсетуді бөлек жолға шығарсаң, кодты түсіну де, тексеру де жеңілдейді.

Осы сабақтан бастап «Тексеру» функцияңды өзі шақырады: мысалы, `cost(300, 4)` деп шақырып, 1200 қайтқанын қарайды. Сондықтан функцияның аты шарттағыдай болсын, ал жауап консольге шығарылмай, қайтарылсын.

:::task cost
@ level: 1
@ title: Бірінші функцияң
=== text
`cost` деген функция жаз. Ол екі параметр алады: бір заттың бағасы және саны. Қайтаратыны - жалпы баға.

Файлдағы соңғы жол оны шақырып тұр, функция дайын болғанда консольге 1200 шығады.
=== start script.js
// Функцияны осы жерге жаз

console.log(cost(300, 4));
=== ref script.js
function cost(price, count) {
  return price * count;
}

console.log(cost(300, 4));
=== tests
- 300 теңгелік 4 зат - 1200 теңге :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[300, 4], 1200]]) {
    const got = cost(...args);
    if (got !== want) return `\`cost(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Басқа баға мен санға да есептейді :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[90, 25], 2250], [[1450, 1], 1450]]) {
    const got = cost(...args);
    if (got !== want) return `\`cost(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Зат саны 0 болса, 0 қайтарады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[500, 0], 0]]) {
    const got = cost(...args);
    if (got !== want) return `\`cost(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
=== hints
- Құрылымы бояу туралы мысалдағы `area` функциясымен бірдей: `function`, аты, жақшада екі параметр, фигуралы жақшада денесі.
- Денеде жауапты консольге шығарма, `return` арқылы қайтар. Консольге шығаратын жол файлда бар.
- `function cost(price, count) { return price * count; }`, тек денесін бөлек жолға жазған оқуға жеңіл.
=== after
Функция өз параметрлеріне ғана қарайды, сондықтан тексеру оны кез келген санмен шақыра алды. Аттарын `a`, `b` қылсаң да жүрер еді, бірақ `price` бен `count` не екенін айтып тұр.
:::

:::task delivery
@ level: 1
@ type: fix
@ title: Төлейтінің undefined теңге
=== text
Тапсырыс сомасына 700 теңге жеткізу ақысы қосылуы керек. Консольде 6000 саны да бар, бірақ соңғы жолда `Төлейтінің: undefined теңге` деп тұр. Функцияны түзет, сонда консольде бір ғана жол қалады:

```text
Төлейтінің: 6000 теңге
```
=== start script.js
function withDelivery(sum) {
  console.log(sum + 700);
}

const order = withDelivery(5300);
console.log(`Төлейтінің: ${order} теңге`);
=== ref script.js
function withDelivery(sum) {
  return sum + 700;
}

const order = withDelivery(5300);
console.log(`Төлейтінің: ${order} теңге`);
=== tests
- Функция соманы қайтарады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[5300], 6000], [[0], 700]]) {
    const got = withDelivery(...args);
    if (got !== want) return `\`withDelivery(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Консольде бір ғана дұрыс жол бар :: out.trim() === "Төлейтінің: 6000 теңге"
=== hints
- 6000 санын кім шығарды: функцияның өзі ме, соңғы жол ма? Функция шақырған жерге не берді?
- Нәтижені көрсетпей, қайтару керек.
- `console.log(sum + 700);` жолын `return sum + 700;` қылып ауыстыр.
=== after
Консольде дұрыс сан тұрғандықтан, мұндай қатені байқау қиын. Функцияның нәтижесі кейін керек болса, ол `return` жазуы тиіс.
:::

:::task fare
@ level: 2
@ title: Такси ақысы
=== text
`fare(km, perKm, start)` функциясын жаз. Ақы былай есептеледі: отырғаны үшін `start` теңге, оған әр километрге `perKm` теңге қосылады.

- Километр бағасы берілмесе, 120 теңге.
- Отыру ақысы берілмесе, 400 теңге.
- 0 да - берілген мән: `fare(5, 120, 0)` шақыруында отыру тегін.

Мысалы, `fare(5)` 1000 қайтарады, `fare(5, 200)` 1400 қайтарады.
=== start script.js
// fare функциясын осы жерге жаз

console.log(fare(5));
console.log(fare(5, 200));
console.log(fare(5, 120, 0));
=== ref script.js
function fare(km, perKm = 120, start = 400) {
  return start + km * perKm;
}

console.log(fare(5));
console.log(fare(5, 200));
console.log(fare(5, 120, 0));
=== tests
- Тек қашықтық берілсе, екі әдепкі мән де алынады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[5], 1000], [[0], 400]]) {
    const got = fare(...args);
    if (got !== want) return `\`fare(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Километр бағасын өзгертуге болады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[5, 200], 1400]]) {
    const got = fare(...args);
    if (got !== want) return `\`fare(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Үш аргумент те қолданылады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[10, 90, 300], 1200]]) {
    const got = fare(...args);
    if (got !== want) return `\`fare(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- 0 берілсе, ол әдепкі мәнге ауыспайды :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[5, 120, 0], 600], [[5, 0], 400]]) {
    const got = fare(...args);
    if (got !== want) return `\`fare(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
=== hints
- Алдымен әдепкі мәнсіз жазып, `fare(5, 120, 400)` 1000 беретінін тексер.
- Әдепкі мән жақшаның ішінде, параметрдің жанында жазылады: `perKm = 120`.
- `function fare(km, perKm = 120, start = 400)`, денесінде `return start + km * perKm;`.
=== after
Денеде `perKm || 120` деп жазсаң, акция күнгі тегін километр 120 теңгеге айналар еді. Жақшадағы әдепкі мән тек `undefined` орнына қойылады.
:::

:::task clock
@ level: 2
@ title: Электрон сағат
=== text
Электрон сағат 7 сағат 5 минутты `07:05` деп көрсетеді: екі сан да әрдайым екі цифрдан тұрады. `clock(hour, minute)` функциясы осындай мәтін қайтарсын.

| Шақыру | Нәтижесі |
|---|---|
| `clock(7, 5)` | `"07:05"` |
| `clock(18, 30)` | `"18:30"` |
| `clock(0, 0)` | `"00:00"` |

Аргументтер әрдайым дұрыс келеді: сағат 0-23, минут 0-59.
=== start script.js
function clock(hour, minute) {
  return `${hour}:${minute}`;
}

console.log(clock(7, 5));
console.log(clock(18, 30));
=== ref script.js
function two(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

function clock(hour, minute) {
  return `${two(hour)}:${two(minute)}`;
}

console.log(clock(7, 5));
console.log(clock(18, 30));
=== tests
- Бір таңбалы сандардың алдында нөл тұрады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[7, 5], "07:05"], [[0, 0], "00:00"]]) {
    const got = clock(...args);
    if (got !== want) return `\`clock(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Екі таңбалы сандарға артық нөл қосылмайды :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[18, 30], "18:30"], [[10, 10], "10:10"]]) {
    const got = clock(...args);
    if (got !== want) return `\`clock(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Бірі қысқа, бірі ұзын болса да дұрыс :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[12, 9], "12:09"], [[9, 59], "09:59"]]) {
    const got = clock(...args);
    if (got !== want) return `\`clock(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
=== hints
- Сан 10-нан кіші болса, алдына `0` таңбасы қосылады. Бұл сағатқа да, минутқа да керек.
- Бірдей жұмысты екі рет жазбау үшін шағын көмекші функция жаса: `two(5)` шақыруы `"05"` қайтарсын.
- `two` ішінде: `return n < 10 ? "0" + n : String(n);`. Сосын `clock` екі рет `two` шақырады.
=== after
Функция ішінен басқа функцияны шақыру - кәдімгі жағдай. Шағын `two` функциясын күнді, айды, таймерді көрсеткенде де қайта қолданасың.
:::

:::task basket
@ level: 2
@ type: fix
@ title: Себет өсіп барады
=== text
`basketTotal` себеттегі бағаларды қосып береді. Бірінші шақырғанда дұрыс: 800. Сол себетпен екінші рет шақырсаң, 1600 шығады, ал ол да 800 болуы керек.

Функция қанша рет шақырылса да, тек өзіне берілген тізімнің қосындысын қайтаратындай қылып түзет.
=== start script.js
let sum = 0;

function basketTotal(prices) {
  for (const price of prices) {
    sum += price;
  }
  return sum;
}

console.log(basketTotal([500, 300]));
console.log(basketTotal([500, 300]));
=== ref script.js
function basketTotal(prices) {
  let sum = 0;
  for (const price of prices) {
    sum += price;
  }
  return sum;
}

console.log(basketTotal([500, 300]));
console.log(basketTotal([500, 300]));
=== tests
- Бір себетті екі рет есептесе, жауабы бірдей :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[[500, 300]], 800], [[[500, 300]], 800]]) {
    const got = basketTotal(...args);
    if (got !== want) return `\`basketTotal(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Басқа себеттің қосындысы алдыңғысына қосылмайды :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[[1200, 90, 10]], 1300], [[[70]], 70]]) {
    const got = basketTotal(...args);
    if (got !== want) return `\`basketTotal(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Бос себетте 0 болады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[[]], 0]]) {
    const got = basketTotal(...args);
    if (got !== want) return `\`basketTotal(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
=== hints
- `sum` қай жерде жасалған? Екінші шақыру басталғанда оның мәні қандай?
- Әр шақыру нөлден басталуы керек. Айнымалы функцияның ішінде жасалса, әр шақыруда жаңасы пайда болады.
- `let sum = 0;` жолын функция денесінің бірінші жолына көшір. Циклдің ішіне емес: онда қосынды жиналмайды.
=== after
Енді бұл - таза функция. Сыртқы айнымалыны өзгерткен функция алғашқы шақыруда дұрыс жауап береді, сондықтан ондай қате көбіне кеш байқалады.
:::

:::task river
@ level: 2
@ title: Өзеннің деңгейі
=== text
Өзендегі датчик су деңгейін сантиметрмен жібереді. `riverState(cm)` функциясы оның күйін мәтін қылып қайтарсын:

| Деңгейі | Қайтаратыны |
|---|---|
| 0-ден төмен | `"датчик қатесі"` |
| 0-ден 150-ге дейін | `"қалыпты"` |
| 150-ден 300-ге дейін | `"көтерілді"` |
| 300 және одан жоғары | `"қауіпті"` |

150-дің өзі - «көтерілді», 300-дің өзі - «қауіпті». `else` қолданбай, ерте қайтару арқылы жазып көр.
=== start script.js
function riverState(cm) {

}

console.log(riverState(120));
console.log(riverState(310));
=== ref script.js
function riverState(cm) {
  if (cm < 0) return "датчик қатесі";
  if (cm < 150) return "қалыпты";
  if (cm < 300) return "көтерілді";
  return "қауіпті";
}

console.log(riverState(120));
console.log(riverState(310));
=== tests
- Төрт күйдің бәрін ажыратады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[-5], "датчик қатесі"], [[120], "қалыпты"], [[220], "көтерілді"], [[310], "қауіпті"]]) {
    const got = riverState(...args);
    if (got !== want) return `\`riverState(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- 0 мен 149 - әлі қалыпты :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[0], "қалыпты"], [[149], "қалыпты"]]) {
    const got = riverState(...args);
    if (got !== want) return `\`riverState(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Дәл 150 және дәл 300 келесі күйге жатады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[150], "көтерілді"], [[299], "көтерілді"], [[300], "қауіпті"]]) {
    const got = riverState(...args);
    if (got !== want) return `\`riverState(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
=== hints
- Ең айрықша жағдайдан баста: теріс сан - өлшем емес, датчиктің қатесі.
- Әр шартта бірден мәтін қайтар. Келесі `if` жолына код жетсе, алдыңғы шарт орындалмағаны белгілі.
- Реті: `cm < 0`, `cm < 150`, `cm < 300`. Соңғы `return "қауіпті";` жолының алдында шарт керек емес.
=== after
Айрықша жағдай бірінші тұрмаса, −5 саны `cm < 150` шартына түсіп, «қалыпты» болып шығар еді. Датчигі бұзылған өзен туралы ешкім білмей қалады.
:::

:::task bar
@ level: 3
@ title: Прогресс жолағы
=== text
Ойында ойыншының күші жолақпен көрсетіледі. `bar(value, max)` функциясы `max` таңбадан тұратын мәтін қайтарады: алдымен `value` дана `■`, қалғаны `□`.

- `bar(3)` нәтижесі - `"■■■□□□□□□□"`. Екінші аргумент берілмесе, `max` - 10.
- `bar(2, 5)` нәтижесі - `"■■□□□"`.
- `value` мәні `max` санынан асып кетсе, жолақ толық болады, бірақ ұзармайды.
- Теріс `value` берілсе, жолақ бос болады.
=== start script.js
const full = "■";
const empty = "□";

// bar функциясын осы жерге жаз

console.log(bar(3));
console.log(bar(2, 5));
console.log(bar(14));
console.log(bar(-2));
=== ref script.js
const full = "■";
const empty = "□";

function bar(value, max = 10) {
  let line = "";
  for (let i = 0; i < max; i++) {
    line += i < value ? full : empty;
  }
  return line;
}

console.log(bar(3));
console.log(bar(2, 5));
console.log(bar(14));
console.log(bar(-2));
=== tests
- `max` берілмесе, жолақ 10 таңбадан тұрады :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[3], "■■■□□□□□□□"], [[8], "■■■■■■■■□□"]]) {
    const got = bar(...args);
    if (got !== want) return `\`bar(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- `max` берілсе, ұзындығы соған тең :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[2, 5], "■■□□□"], [[1, 3], "■□□"]]) {
    const got = bar(...args);
    if (got !== want) return `\`bar(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- 0 және толық мән дұрыс көрінеді :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[0, 4], "□□□□"], [[4, 4], "■■■■"]]) {
    const got = bar(...args);
    if (got !== want) return `\`bar(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Артық не теріс мән жолақты бұзбайды :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[14], "■■■■■■■■■■"], [[-2, 6], "□□□□□□"]]) {
    const got = bar(...args);
    if (got !== want) return `\`bar(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
=== hints
- Циклмен `max` таңбаны бір-бірлеп жалға. Санауыш 0-ден басталсын.
- Әр қадамда қай таңба қойылатынын санауыш пен `value` мәнін салыстырып шеш.
- `line += i < value ? full : empty;` Бұл шарт артық мәнді де, теріс мәнді де өзі шешеді, бөлек `if` керек емес.
=== after
Цикл дәл `max` рет жүретіндіктен, `value` қандай болса да, жолақтың ұзындығы өзгермейді. Кейде дұрыс құрылған есеп айрықша жағдайларды өзі-ақ шешеді.
:::

:::task hike
@ level: 3
@ title: Жорыққа су
=== text
Сынып жорыққа шығады. Бір адамға күніне 2 литр су керек, су 5 литрлік бөтелкемен сатылады, бір бөтелкесі 650 теңге. `report(people, days)` функциясы осындай мәтін қайтарсын:

```text
24 литр су, 5 бөтелке, 3250 теңге
```

Бұл - `report(4, 3)` нәтижесі.

- Жарты бөтелке сатылмайды, сан жоғары қарай дөңгелектенеді. Ол үшін `Math.ceil` бар: `Math.ceil(4.8)` нәтижесі - 5.
- Адам саны не күн саны 1-ден кіші болса, `"Жорық болмайды"` қайтады.
- `report` бәрін өзі есептемесін: кемінде екі көмекші функция жазып, соларды шақыр. Аттары мен міндетін өзің таңда.
=== start script.js
// Көмекші функциялар

// report функциясы

console.log(report(4, 3));
console.log(report(0, 3));
=== ref script.js
function litersFor(people, days) {
  return people * days * 2;
}

function bottlesFor(liters) {
  return Math.ceil(liters / 5);
}

function report(people, days) {
  if (people < 1 || days < 1) return "Жорық болмайды";
  const liters = litersFor(people, days);
  const bottles = bottlesFor(liters);
  return `${liters} литр су, ${bottles} бөтелке, ${bottles * 650} теңге`;
}

console.log(report(4, 3));
console.log(report(0, 3));
=== tests
- 4 адам, 3 күнге есеп дұрыс :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[4, 3], "24 литр су, 5 бөтелке, 3250 теңге"]]) {
    const got = report(...args);
    if (got !== want) return `\`report(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Бөтелке саны жоғары қарай дөңгелектенеді :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[1, 1], "2 литр су, 1 бөтелке, 650 теңге"], [[5, 2], "20 литр су, 4 бөтелке, 2600 теңге"]]) {
    const got = report(...args);
    if (got !== want) return `\`report(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- Адам не күн жоқ болса, жорық болмайды :: const show = (x) => (typeof x === "string" ? JSON.stringify(x) : String(x));
  for (const [args, want] of [[[0, 3], "Жорық болмайды"], [[6, 0], "Жорық болмайды"]]) {
    const got = report(...args);
    if (got !== want) return `\`report(${args.map((x) => JSON.stringify(x)).join(", ")})\` нәтижесі \`${show(want)}\` болуы керек, қазір ${got === undefined ? "`undefined`: функция жауап қайтармады" : "`" + show(got) + "`"}`;
  }
  return true;
- `report` кемінде екі көмекші функцияны қолданады :: const c = src("script.js"), names = [...c.matchAll(/\bfunction\s+([\w$]+)|\b(?:const|let)\s+([\w$]+)\s*=\s*(?:function\b|(?:\([^()]*\)|[\w$]+)\s*=>)/g)].map((m) => m[1] || m[2]).filter((x) => x !== "report");
  const used = names.filter((x) => [...c.replace(RegExp("function\\s+" + x.replace(/\$/g, "\\$&") + "\\s*\\(", "g"), "").matchAll(/([\w$]+)\s*\(/g)].some((m) => m[1] === x));
  return used.length >= 2 || `Шақырылып тұрған көмекші функция саны: ${used.length}. Кемінде екеу керек`;
=== hints
- Есепті үшке бөл: неше литр керек, неше бөтелке алынады, қанша тұрады. Қайсысы бөлек функцияға сұранып тұр?
- Бір функцияның жауабы екіншісіне аргумент болады: литрді тапқан функцияның нәтижесі бөтелке санайтын функцияға беріледі.
- `report` басында ерте қайтару тұрсын: `if (people < 1 || days < 1) return "Жорық болмайды";`. Сосын `const liters = litersFor(people, days);`, одан кейін бөтелке саны.
=== after
Су нормасы өзгерсе, бір ғана шағын функцияны түзетесің, `report` денесіне тимейсің. Функцияға бөлудің негізгі пайдасы осында.
:::

:::quiz
1. Консольге не шығады?
```js
function hello() {
  console.log("Сәлем");
}
console.log("Басы");
```
a) Сәлем, сосын Басы
b) Тек Басы !
c) Басы, сосын Сәлем
d) Тек Сәлем
> Функция жасалды, бірақ шақырылған жоқ. Денесі `hello()` деген жол болғанда ғана орындалар еді.

2. Функция шығарған қосындыны кейін жеңілдікті есептеуге қолдану керек. Денесінің соңында не тұруы керек?
a) `console.log(sum);`
b) `sum;`
c) `let sum;`
d) `return sum;` !
> Консольге шыққан санды код кейін ала алмайды, ол тек экранда көрінеді. Жай `sum;` деген жол да ештеңе қайтармайды.

3. `check(10)` шақырылғанда консольге не шығады?
```js
function check(n) {
  if (n > 10) return "көп";
  return "аз";
  console.log("тексерілді");
}
console.log(check(10));
```
a) көп
b) аз, сосын тексерілді
c) аз !
d) Тек тексерілді
> 10 саны 10-нан үлкен емес, сондықтан екінші `return` орындалады. Ол функцияны бітіреді, одан кейінгі жолға кезек жетпейді.

4. Мына шақыру не қайтарады?
```js
function greet(name = "қонақ") {
  return `Сәлем, ${name}!`;
}
greet("");
```
a) Сәлем, ! !
b) Сәлем, қонақ!
c) Сәлем, undefined!
d) Ештеңе, код қате береді
> Бос мәтін - берілген мән. Әдепкі мән аргумент жоқ не `undefined` болғанда ғана алынады. Бос атты да ауыстыру үшін функция ішінде бөлек шарт керек.

5. Мына функция 10-ның жартысын қайтармайды. Неге?
```js
const half = (n) => {
  n / 2;
};
console.log(half(10));
```
a) Параметр жақшаға алынбаған
b) Бағдарша функцияны `const` арқылы жасауға болмайды
c) Бөлудің нәтижесі айнымалыға салынбаған
d) Фигуралы жақша бар, ал `return` жоқ !
> Жақшасыз жазуда `(n) => n / 2` мәні өзі қайтарылады. Фигуралы жақша ашылса, жауапты тек `return` береді. Нәтижені айнымалыға салсаң да, `return` болмаса, `undefined` қайтады.

6. `label(15)` шақырылса, не болады?
```js
function label(age) {
  if (age < 18) {
    const text = "жасөспірім";
  }
  return text;
}
```
a) `жасөспірім` қайтады
b) Қате шығады: `text` тек `if` блогында көрінеді !
c) `undefined` қайтады
d) Бос мәтін қайтады
> `const` өзі тұрған фигуралы жақшаның ішінде ғана бар. Блок біткен соң `text` деген ат жоқ, сондықтан `ReferenceError` шығады. `let text;` жолын `if` алдына қою керек еді.

7. Қай функция таза?
a) `(a, b) => a * b` !
b) `(a) => { sum += a; return sum; }`
c) `(a) => { console.log(a); return a; }`
d) `() => Math.random()`
> Екіншісі сыртқы `sum` айнымалысын өзгертеді, үшіншісі консольге жазады. `Math.random` әр шақыруда басқа сан береді, ал таза функцияның жауабы тек аргументтеріне байланысты.

8. `addOne` санға 1 қосады, `double` екіге көбейтеді, екеуі де нәтижесін қайтарады. `double(addOne(3))` неге тең?
a) 6
b) 7
c) 8 !
d) 4
> Алдымен ішкі шақыру орындалады: 4. Сол сан `double` функциясына аргумент болады: 8. 7 шығуы үшін `addOne(double(3))` деп жазу керек.
:::
