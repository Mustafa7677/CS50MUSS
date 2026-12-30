---
stage: js
title: Циклдер
lead: Бір жолды жүз рет көшірудің керегі жоқ. Кодқа неше рет қайталау керегін не қашан тоқтау керегін айтасың, қалғанын өзі істейді. Сабақ соңында сан жинап, тізімнен іздеп, кілем өрнегін саласың.
time: 80
goals:
- Белгілі рет қайталанатын жұмысты `for` арқылы жазу
- Қашан бітетіні белгісіз жұмысты `while` арқылы жазу және оны дер кезінде тоқтату
- Цикл ішінде қосынды мен сан жинау
- Тізімнің әр мәнін `for…of` арқылы қарап шығу
- Артық қадамды `continue`, бүкіл циклді `break` арқылы тоқтату
terms:
- цикл | loop | Бір бөлікті шарт орындалып тұрғанша қайталайтын құрылым.
- итерация | iteration | Қайталанатын бөліктің бір рет орындалуы.
- санауыш | counter | Нешінші қадам екенін не неше рет кездескенін сақтайтын айнымалы.
- жинақтаушы | accumulator | Әр қадамда жаңа мән қосылып отыратын айнымалы, мысалы қосынды.
- шексіз цикл | infinite loop | Шарты ешқашан `false` болмайтын, сондықтан бітпейтін қайталау.
- ішкі цикл | inner loop | Басқа қайталаудың денесінде тұрған, оның әр қадамында басынан аяғына дейін жүретін қайталау.
recap:
- `for (бастау; шарт; қадам)`: бастау бір рет, шарт әр итерацияның алдында, қадам әр итерациядан кейін орындалады.
- Санауыш 0-ден басталып, шартта `<` тұрса, сол сан қанша болса, сонша итерация болады.
- Жинақтаушы циклден бұрын жасалады, ішінде толады, циклден кейін қолданылады.
- `while` шарт `false` болғанша жүреді. Шарттағы мән цикл ішінде өзгермесе, цикл бітпейді.
- `for…of` тізімнің не мәтіннің әр бөлігін кезекпен береді.
- `continue` келесі итерацияға өтеді, `break` циклді бүтіндей тоқтатады.
- Ішкі цикл сыртқы циклдің әр қадамында басынан аяғына дейін жүреді.
---
## Он жолдың орнына бір жол {#for}

Көбейту кестесінің бір бағаны - он ұқсас жол. Оларды қолмен жазбай, кодқа қайталатамыз.

:::live table
@ note: 10 орнына 15 қой. Сосын `i = 1` бөлігін `i = 5` қылып өзгерт. Неше жол шығатынын алдын ала айт.
=== script.js
const number = 7;

for (let i = 1; i <= 10; i++) {
  console.log(`${number} × ${i} = ${number * i}`);
}
:::

Қайталанатын құрылымды **цикл** (loop) дейді. Фигуралы жақшаның іші - оның денесі, ал `for` жақшасында нүктелі үтірмен бөлінген үш бөлік тұрады:

| Бөлігі | Қашан орындалады | Не істейді |
|---|---|---|
| `let i = 1` | бір рет, ең басында | санауышты жасайды |
| `i <= 10` | әр айналымның алдында | `true` болса, дене орындалады, `false` болса, цикл бітеді |
| `i++` | әр айналымнан кейін | санауышты бірге арттырады |

Дененің бір рет орындалуын **итерация** (iteration) дейді. `i` әр итерацияда жаңа мән алады: 1, 2, 3, сосын тағы, 10-ға дейін. 11 болғанда шарт `false` береді де, код циклден кейінгі жолға өтеді.

`i++` деген жазу `i = i + 1` дегенмен бірдей. `i--` бірге кемітеді, `i += 5` бірден 5 қосады. Сол сияқты `-=` пен `*=` де бар. Кері санау керек болса, үлкен саннан бастап, `i--` жазасың.

:::predict digits
@ q: Бұл жолы санауыш 0-ден басталып, шартта `<` тұр. Консольге не шығады?
=== script.js
let line = "";

for (let i = 0; i < 4; i++) {
  line = line + i;
}
console.log(line);
=== options
* 01234
* 1234
*! 0123
* 6
=== why
`i` мәні 0, 1, 2, 3 болады. 4 болғанда `4 < 4` шарты `false` береді, сондықтан ол жазылмайды. `line` басынан мәтін болғандықтан, `+` сандарды қоспай, жалғап отырды.
:::

Бағдарлама жазатындар санауышты көбіне 0-ден бастап, `<` белгісін қояды. Сонда шарттағы сан итерация санына тең: `i < 4` болса, төрт рет.

## Цикл ішінде жинау {#sum}

Аружан жазға дейін күн сайын оқитын бетін аздап көбейтпек. Аптасына барлығы қанша бет болатынын осы код есептейді.

:::live pages
@ note: 7 орнына 30 қой: бір айда неше бет болады? Сосын `total += pages;` жолын `total = pages;` қылып көр.
=== script.js
let total = 0;

for (let day = 1; day <= 7; day++) {
  const pages = 10 + day * 2;
  total += pages;
  console.log(`${day}-күн: ${pages} бет, жиналғаны ${total}`);
}

console.log(`Аптасына ${total} бет`);
:::

`total` - **жинақтаушы** (accumulator). Ол циклден бұрын нөлден басталады, әр итерацияда өседі, цикл біткен соң дайын жауап болады. Қосындыны ғана емес, санды да осылай жинайды: шарт орындалған сайын `count++` жазасың.

Цикл түсініксіз жүріп тұрса, денесіне `console.log(day, total)` сияқты жол қосып көр. Әр итерацияда мәндер қалай өзгергені көз алдыңда тұрады.

:::warn
Жинақтаушыны цикл денесінің ішінде жасау. `let total = 0;` жолы жақшаның ішінде тұрса, әр итерация нөлден басталады да, алдыңғы қосынды жоғалады. Нөлдейтін жол `for` сөзінен жоғары тұруы керек.
:::

## Неше рет екені белгісіз болса: while {#while}

Тимур велосипедке ақша жинап жүр. Неше апта керегін әзірге білмейміз, бірақ қашан тоқтау керегі белгілі: ақша жеткенде.

:::live save
@ note: Апта сайын 3500 емес, 5000 теңге жинаса, неше апта керек? Сосын `saved` мәнін 50000 қылып көр: цикл неше рет айналды?
=== script.js
const goal = 45000;
let saved = 12000;
let weeks = 0;

while (saved < goal) {
  saved += 3500;
  weeks++;
}

console.log(`${weeks} аптадан кейін ${saved} теңге болады.`);
:::

`while` жақшасында тек шарт тұрады. Ол әр итерацияның алдында тексеріледі. Шарт бірден `false` болса, дене бір рет те орындалмайды. Қайталау саны белгілі болса, `for`, ал тек тоқтайтын сәті белгілі болса, `while` ыңғайлы.

`while` ішінде шарттағы мән өзгеріп отыруы керек. Бұл ұмытылса, не болатынын көр:

:::live water
@ error: expected
@ note: Цикл денесіне `water -= 4;` жолын қос. Енді неше жол шығады?
=== script.js
let water = 20;

while (water > 0) {
  console.log(`Бөтелкеде ${water} литр су бар`);
}

console.log("Су бітті");
:::

`water` кемімейді, сондықтан `water > 0` әрдайым `true`. Мұны **шексіз цикл** (infinite loop) дейді. Осы беттегі редактор мұндай кодты өзі тоқтатады, ал сенің жеке бетіңде браузер қойындысы қатып қалады. Ондайда қойындыны жап та, кодты түзетіп, қайта аш.

## Тізімнің әр мәні: for…of {#of}

Бір аптаның температурасы жазылған. Аязды күн нешеу?

:::live temps
@ note: Тізімге тағы екі сан қос. Циклдің өзіне тимедің, бірақ ол жаңа сандарды да санады.
=== script.js
const temps = [-3, 2, -7, 0, 5];
let cold = 0;

for (const temp of temps) {
  if (temp < 0) {
    cold++;
  }
}

console.log(`Аязды күндер саны: ${cold}`);
:::

Тік жақшаға алынған, үтірмен бөлінген мәндер қатары бір айнымалыда тұра алады. Оны **массив** (array) дейді, [Массивтер сабағында](week-21.html) толық үйренесің. Әзірге бір ғана нәрсе керек: `for (const temp of temps)` массивтің әр мәнін кезекпен `temp` атына береді де, денені орындайды. Санауыш та, шарт та керек емес, мәндер біткенде цикл өзі тоқтайды.

Мәтінді де осылай әріптеп қарап шығуға болады:

```js
for (const letter of "Дос") {
  console.log(letter); // Д, о, с
}
```

`temp` пен `letter` - өзің таңдайтын ат. Көпше түрдегі тізімге жекеше ат берсең, код сөйлем сияқты оқылады: «`temps` ішіндегі әр `temp` үшін».

## Өткізіп жіберу және тоқтау {#break}

Жанельде 3000 теңге бар. Ол сөредегі заттарды ретімен қарайды: қымбатын өткізіп жібереді, ақшасы бітуге жақындағанда тоқтайды.

:::live shop
@ note: `money` мәнін 6000 қыл. Қай заттар алынды? Соңғы бағаға кезек жетті ме?
=== script.js
const prices = [1200, 900, 2600, 450, 300];
let money = 3000;

for (const price of prices) {
  if (price > money) {
    console.log(`${price} теңге жетпейді, келесісін қарайды`);
    continue;
  }
  money -= price;
  console.log(`${price} теңгеге алды, қалғаны ${money}`);
  if (money < 500) {
    break;
  }
}
:::

- `continue` осы итерацияның қалған жолдарын тастап, келесісіне өтеді. 2600 теңгелік зат сондықтан алынбады.
- `break` бүкіл циклді тоқтатады. Қалған ақша 500-ден аз болған соң, 300 теңгелік зат қаралмай қалды.

Іздегенің табылса, қалғанын қараудың мәні жоқ. `break` көбіне сол үшін керек.

:::predict skip
@ q: `if` ішінде бір ғана нұсқау болса, фигуралы жақшаны жазбауға болады. Консольге не шығады?
=== script.js
for (let i = 1; i <= 5; i++) {
  if (i === 2) continue;
  if (i === 4) break;
  console.log(i);
}
=== options
* 1\n3\n5
*! 1\n3
* 1
* 1\n3\n4
=== why
2 болғанда `continue` сол итерацияны ғана тастады, цикл 3-ке өтті. 4 болғанда `break` циклді тоқтатты, сондықтан 4 те, 5 те шықпады.
:::

## Циклдің ішіндегі цикл {#nested}

Кілемнің өрнегін салайық. Әр қатарда алты белгі, барлығы алты қатар.

:::live carpet
@ note: `% 2` орнына `% 3` қой: шахмат тақтасы қиғаш жолаққа айналады. Сосын `size` мәнін 12 қылып көр.
=== script.js
const size = 6;

for (let row = 0; row < size; row++) {
  let line = "";
  for (let col = 0; col < size; col++) {
    line += (row + col) % 2 === 0 ? "◆" : "◇";
  }
  console.log(line);
}
:::

Сыртқы цикл қатарларды санайды. Әр қатарда **ішкі цикл** (inner loop) басынан аяғына дейін жүріп, алты белгіні `line` мәтініне жалғайды. Қатар дайын болған соң ғана `console.log` оны шығарады.

`let line = "";` бұл жерде сыртқы циклдің ішінде тұр, әрі дұрыс тұр: әр қатар бос мәтіннен басталуы керек. Алдыңғы ескертудегі қосынды мұндай емес еді. Айнымалы қай кезде қайта басталуы керек болса, сол циклдің денесінде жасалады.

:::predict inner
@ q: Ішкі циклдің денесі барлығы неше рет орындалады?
=== script.js
let count = 0;

for (let i = 0; i < 3; i++) {
  for (let j = 0; j < 4; j++) {
    count++;
  }
}
console.log(count);
=== options
* 7
* 4
* 3
*! 12
=== why
Сыртқы циклдің бір қадамына ішкі циклдің төрт қадамы келеді. Үш қадамға 3 × 4 = 12. Қосу емес, көбейту: сондықтан екі үлкен цикл бірінің ішінде бірі тұрса, жұмыс тез көбейеді.
:::

:::task countdown
@ level: 1
@ title: Кері санау
=== text
Зымыран ұшар алдындағы кері санауды шығар. `start` мәнінен бастап 1-ге дейін әр сан бөлек жолда, ең соңында `Ұштық!` деген сөз тұрады:

```text
5
4
3
2
1
Ұштық!
```

Тексеру `start` мәнін ауыстырып көреді.
=== start script.js
const start = 5;
=== ref script.js
const start = 5;

for (let i = start; i >= 1; i--) {
  console.log(i);
}
console.log("Ұштық!");
=== tests
- 5-тен бастап дұрыс санайды :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ start: 5 }, ["5", "4", "3", "2", "1", "Ұштық!"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа саннан бастаса да, 1-де бітеді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ start: 3 }, ["3", "2", "1", "Ұштық!"]], [{ start: 1 }, ["1", "Ұштық!"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Санауыш бұл жолы 1-ден емес, `start` мәнінен басталып, кемиді.
- Қадамы - `i--`, шарты - `i >= 1`. Соңғы сөз циклдің ішінде ме, сыртында ма?
- `for (let i = start; i >= 1; i--)` денесінде `console.log(i);` тұрады, ал «Ұштық!» жолы жақша жабылған соң жазылады.
=== after
`i > 0` деп жазсаң да, дәл сондай нәтиже шығады: бүтін сандар үшін екі шарт бірдей. Өзіңе түсініктісін таңда.
:::

:::task tea
@ level: 1
@ type: fix
@ title: Бітпейтін шай
=== text
Таймер шай дайын болғанша қалған минутты шығаруы керек еді, бірақ код бітпей, тоқтатылып қалады. Іске қосып көр де, бір жол қосып түзет:

```text
Қалғаны: 4 минут
Қалғаны: 3 минут
Қалғаны: 2 минут
Қалғаны: 1 минут
Шай дайын!
```

Тексеру `minutes` мәнін ауыстырып көреді.
=== start script.js
let minutes = 4;

while (minutes > 0) {
  console.log(`Қалғаны: ${minutes} минут`);
}

console.log("Шай дайын!");
=== ref script.js
let minutes = 4;

while (minutes > 0) {
  console.log(`Қалғаны: ${minutes} минут`);
  minutes--;
}

console.log("Шай дайын!");
=== tests
- 4 минуттан бастап санап, «Шай дайын!» дейді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ minutes: 4 }, ["Қалғаны: 4 минут", "Қалғаны: 3 минут", "Қалғаны: 2 минут", "Қалғаны: 1 минут", "Шай дайын!"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа уақытта да дұрыс тоқтайды :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ minutes: 2 }, ["Қалғаны: 2 минут", "Қалғаны: 1 минут", "Шай дайын!"]], [{ minutes: 0 }, ["Шай дайын!"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Шартта қай айнымалы тұр? Ол цикл ішінде өзгере ме?
- Әр айналымда `minutes` бірге азаюы керек. Оны қай жолдан кейін азайтқан дұрыс: алдымен шығарып алу керек пе?
- `console.log` жолынан кейін, жақша жабылмай тұрып, `minutes--;` деп жаз.
=== after
`minutes--` жолын `console.log` алдына қойсаң, санау 3-тен басталып, 0-мен бітер еді. Цикл денесіндегі жолдардың реті де нәтижеге әсер етеді.
:::

:::task steps
@ level: 2
@ title: Апталық қадам
=== text
Телефон бір аптадағы қадам санын жинап қойған. Код үш жол шығарсын:

```text
Барлығы: 52290 қадам
Орташа: 7470 қадам
Мақсатқа жеткен күн: 3
```

Орташа мән жақын бүтін санға дөңгелектеледі. Мақсатқа жеткен күн - қадамы `goal` санынан кем емес күн. Тексеру тізімді де, `goal` мәнін де ауыстырады, күн саны да басқа болуы мүмкін.
=== start script.js
const steps = [8200, 4300, 10150, 6900, 12040, 7600, 3100];
const goal = 8000;
=== ref script.js
const steps = [8200, 4300, 10150, 6900, 12040, 7600, 3100];
const goal = 8000;

let total = 0;
let days = 0;
let good = 0;

for (const count of steps) {
  total += count;
  days++;
  if (count >= goal) {
    good++;
  }
}

console.log(`Барлығы: ${total} қадам`);
console.log(`Орташа: ${Math.round(total / days)} қадам`);
console.log(`Мақсатқа жеткен күн: ${good}`);
=== tests
- Берілген аптаға үш жол да дұрыс :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ steps: [8200, 4300, 10150, 6900, 12040, 7600, 3100], goal: 8000 }, ["Барлығы: 52290 қадам", "Орташа: 7470 қадам", "Мақсатқа жеткен күн: 3"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа тізімге де есептейді, орташасы дөңгелектеледі :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ steps: [5000, 6001, 7001], goal: 7000 }, ["Барлығы: 18002 қадам", "Орташа: 6001 қадам", "Мақсатқа жеткен күн: 1"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Мақсатқа дәл жеткен күн де есептеледі :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ steps: [4000, 9000], goal: 4000 }, ["Мақсатқа жеткен күн: 2"]], [{ steps: [4000, 9000], goal: 9500 }, ["Мақсатқа жеткен күн: 0"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Үш жауапқа үш айнымалы керек: қосынды, күн саны, мақсатқа жеткен күн саны. Үшеуі де циклден бұрын нөлден басталады.
- `for…of` ішінде әр сан үшін: қосындыға қос, күнді сана, шарт орындалса, үшінші айнымалыны да бірге арттыр.
- Цикл біткен соң орташа мән - `Math.round(total / days)`. «Кем емес» деген шарт `>=` арқылы жазылады.
=== after
Бір цикл үш сұраққа бірден жауап берді. Орташа мәнді цикл ішінде есептеудің керегі жоқ, ол қосынды толық болғанда ғана дұрыс.
:::

:::task letters
@ level: 2
@ title: Әріп санау
=== text
`text` ішінде `letter` әрпі неше рет кездесетінін сана:

```text
а әрпі 6 рет кездеседі
```

Мәтін де, әріп те кіші әріппен жазылған. Тексеру екі айнымалыны да ауыстырып көреді. Әріп мәтінде мүлде болмаса, 0 шығады.
=== start script.js
const text = "алмалы бақта алма піседі";
const letter = "а";
=== ref script.js
const text = "алмалы бақта алма піседі";
const letter = "а";

let count = 0;

for (const symbol of text) {
  if (symbol === letter) {
    count++;
  }
}

console.log(`${letter} әрпі ${count} рет кездеседі`);
=== tests
- Берілген сөйлемде 6 «а» бар :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ text: "алмалы бақта алма піседі", letter: "а" }, ["а әрпі 6 рет кездеседі"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа мәтін мен әріпті де санайды :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ text: "жол жүрсең жолдасың болсын", letter: "ж" }, ["ж әрпі 3 рет кездеседі"]], [{ text: "сабақ", letter: "қ" }, ["қ әрпі 1 рет кездеседі"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Әріп жоқ болса, 0 шығады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ text: "қысқы демалыс", letter: "ө" }, ["ө әрпі 0 рет кездеседі"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Мәтінді `for…of` арқылы әріптеп қарап шығуға болады.
- Циклден бұрын нөлден басталатын санауыш жаса. Әр таңбаны `letter` мәнімен салыстыр.
- Денесінде: `if (symbol === letter) { count++; }`. Шығаратын жол циклден кейін бір-ақ рет орындалады.
=== after
Әріп табылмаған жағдайға бөлек шарт жазған жоқсың. Санауыш нөлден басталғандықтан, жауап өзінен өзі дұрыс шықты.
:::

:::task paper
@ level: 2
@ title: Қағазды неше рет бүктеу керек
=== text
Қағаздың қалыңдығы 0,1 миллиметр. Бір рет бүктесең, қалыңдығы екі есе артады. Қалыңдық `target` миллиметрден асуы үшін оны неше рет бүктеу керек?

```text
Бүктеу саны: 10
Қалыңдығы: 102.4 мм
```

Тексеру `target` мәнін ауыстырып көреді.
=== start script.js
const target = 100;
let thickness = 0.1;
=== ref script.js
const target = 100;
let thickness = 0.1;
let folds = 0;

while (thickness <= target) {
  thickness *= 2;
  folds++;
}

console.log(`Бүктеу саны: ${folds}`);
console.log(`Қалыңдығы: ${thickness} мм`);
=== tests
- 100 миллиметрден асуға 10 рет керек :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ target: 100 }, ["Бүктеу саны: 10", "Қалыңдығы: 102.4 мм"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа қалыңдықты да табады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ target: 1 }, ["Бүктеу саны: 4", "Қалыңдығы: 1.6 мм"]], [{ target: 8849000 }, ["Бүктеу саны: 27", "Қалыңдығы: 13421772.8 мм"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Дәл тең болса, әлі асқан жоқ, тағы бүктейді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ target: 0.4 }, ["Бүктеу саны: 3", "Қалыңдығы: 0.8 мм"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Неше рет бүктейтініміз белгісіз, ал тоқтайтын сәтіміз белгілі. Екі циклдің қайсысы ыңғайлы?
- Цикл қалыңдық `target` мәнінен аспай тұрғанша жүреді. Денесінде екі нәрсе өзгереді: қалыңдық пен бүктеу саны.
- `while (thickness <= target)` денесінде `thickness *= 2;` және `folds++;` тұрады. `folds` циклден бұрын нөлден басталады.
=== after
Тексерудегі 8849000 миллиметр - Эверест шыңының биіктігі, 8849 метр. Оған 27 рет-ақ жетеді: екі еселеніп өскен сан бізге елеусіз көрінеді де, тез алып болып кетеді. Нағыз қағаз, әрине, ондай бүктелмейді.
:::

:::task warm
@ level: 2
@ type: fix
@ title: Ең жылы күн 0 градус па
=== text
Код бір аптадағы ең жоғары температураны табады. Жазда ол дұрыс істеп тұрған, ал қаңтарда `Ең жоғарысы: 0 градус` деп шығарды, тізімде ондай сан жоқ. Дұрыс жауабы:

```text
Ең жоғарысы: -4 градус
```

Себебін тап та, түзет. Тексеру жазғы да, қысқы да тізімді қойып көреді.
=== start script.js
const temps = [-12, -7, -15, -4, -9];
let highest = 0;

for (const temp of temps) {
  if (temp > highest) {
    highest = temp;
  }
}

console.log(`Ең жоғарысы: ${highest} градус`);
=== ref script.js
const temps = [-12, -7, -15, -4, -9];
let highest = -Infinity;

for (const temp of temps) {
  if (temp > highest) {
    highest = temp;
  }
}

console.log(`Ең жоғарысы: ${highest} градус`);
=== tests
- Қаңтардағы ең жоғарысы −4 :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temps: [-12, -7, -15, -4, -9] }, ["Ең жоғарысы: -4 градус"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Басқа суық апталарда да дұрыс :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temps: [-31, -28, -35] }, ["Ең жоғарысы: -28 градус"]], [{ temps: [-3] }, ["Ең жоғарысы: -3 градус"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Жазда бұрынғыдай жұмыс істейді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temps: [24, 31, 28] }, ["Ең жоғарысы: 31 градус"]], [{ temps: [-2, 0, 5] }, ["Ең жоғарысы: 5 градус"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Циклге `console.log(temp, highest);` қосып көр. Шарт неше рет `true` болды?
- `highest` нөлден басталады, ал теріс сандардың бәрі нөлден кіші. Бастапқы мән кез келген температурадан төмен болуы керек.
- JavaScript-те кез келген саннан кіші мән бар: `let highest = -Infinity;`. Бірінші температураның өзі-ақ оны ауыстырады.
=== after
Жинақтаушы әрдайым нөлден басталмайды. Қосындыға 0, көбейтіндіге 1, ең үлкенін іздегенде `-Infinity`, ең кішісін іздегенде `Infinity` сай келеді.
:::

:::task frost
@ level: 3
@ title: Алғашқы аяз
=== text
Күзгі температуралар 1 қазаннан бастап ретімен жазылған. Алғаш рет 0 градус не одан суық болған күнді тап:

```text
Алғашқы аяз: 5-күн
```

- Кей күні аспап істемей қалған, онда тізімде `null` тұр. Ол күн де саналады, бірақ аяз деп алынбайды.
- Аяз мүлде болмаса, `Аяз болған жоқ` деген жол шығады.
- Консольде бір ғана жол болады.

Тексеру тізімді ауыстырып көреді.
=== start script.js
const temps = [7, 4, null, 2, -1, 3, -6];
=== ref script.js
const temps = [7, 4, null, 2, -1, 3, -6];

let day = 0;
let found = 0;

for (const temp of temps) {
  day++;
  if (temp === null) continue;
  if (temp <= 0) {
    found = day;
    break;
  }
}

if (found > 0) {
  console.log(`Алғашқы аяз: ${found}-күн`);
} else {
  console.log("Аяз болған жоқ");
}
=== tests
- Берілген тізімде алғашқы аяз - 5-күн :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temps: [7, 4, null, 2, -1, 3, -6] }, ["Алғашқы аяз: 5-күн"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Тура 0 градус та аяз :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temps: [6, 0, -3] }, ["Алғашқы аяз: 2-күн"]], [{ temps: [-2, 5] }, ["Алғашқы аяз: 1-күн"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- `null` аяз деп саналмайды :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temps: [null, 3, null, -4] }, ["Алғашқы аяз: 4-күн"]], [{ temps: [2, null] }, ["Аяз болған жоқ"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Аяз болмаса, соны айтады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temps: [9, 6, 3, 1] }, ["Аяз болған жоқ"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Күннің нөмірін өзің сана: циклден бұрын `let day = 0;`, денесінің бірінші жолында `day++;`.
- `null <= 0` салыстыруы `true` береді, өйткені `null` мұнда 0-ге айналады. Сондықтан `null` екенін бөлек тексеріп, өткізіп жібер.
- Табылған күнді циклден тыс жасалған `found` айнымалысына сақта да, `break` жаз. Қай жол шығатынын цикл біткен соң `if (found > 0)` шешеді.
=== after
Хабарды циклдің ішінде шығарсаң, «болған жоқ» дегенді қай жерде айту керегі түсініксіз болып қалады. Алдымен табылғанын сақтап, қорытындыны циклден кейін жасаған анық.
:::

:::task ornament
@ level: 3
@ title: Өз өрнегің
=== text
Екі цикл арқылы өз өрнегіңді сал. Таңбаларды да, ережені де өзің таңдайсың.

- Консольге дәл `size` қатар шығады, әр қатарда дәл `size` таңба бар.
- Кемінде екі түрлі таңба қолданылады.
- Қатарлардың бәрі бірдей болмайды.
- `size` өзгерсе, өрнек те соған сай үлкейеді не кішірейеді.

Идея: шеті бір таңбадан, іші екіншісінен тұратын шаршы, диагональ, баспалдақ, шахмат тақтасы. Эмодзи қолданба: кей эмодзи екі таңба болып есептеледі.
=== start script.js
const size = 8;

for (let row = 0; row < size; row++) {
  let line = "";
  // Ішкі цикл осы жерде
  console.log(line);
}
=== ref script.js
const size = 8;

for (let row = 0; row < size; row++) {
  let line = "";
  for (let col = 0; col < size; col++) {
    const onDiagonal = row === col || row + col === size - 1;
    line += onDiagonal ? "◆" : "·";
  }
  console.log(line);
}
=== tests
- Берілген өлшемде қатар да, таңба да `size` санына тең :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  run({ size: 8 });
  const bad = L.findIndex((x) => [...x].length !== 8);
  return (L.length === 8 && bad < 0) || (L.length !== 8 ? `size = 8 болғанда 8 қатар керек, қазір ${L.length}` : `${bad + 1}-қатарда ${[...L[bad]].length} таңба тұр, 8 керек`);
- Өлшемі өзгерсе, өрнек те өзгереді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const size of [5, 12]) {
    run({ size });
    const bad = L.findIndex((x) => [...x].length !== size);
    if (L.length !== size) return `size = ${size} болғанда ${size} қатар керек, қазір ${L.length}`;
    if (bad >= 0) return `size = ${size} болғанда ${bad + 1}-қатарда ${[...L[bad]].length} таңба тұр, ${size} керек`;
  }
  return true;
- Кемінде екі түрлі таңба бар, қатарлар бірдей емес :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  run({ size: 8 });
  const kinds = new Set(L.join("")).size, rows = new Set(L).size;
  return (kinds >= 2 && rows >= 2) || (kinds < 2 ? `Қолданылған таңба түрі: ${kinds}. Кемінде екеу керек` : "Барлық қатар бірдей: ереже қатар нөміріне де қарасын");
=== hints
- Ішкі цикл кілем туралы мысалдағыдай: `col` 0-ден `size` санына дейін, әр қадамда `line` мәтініне бір таңба жалғанады.
- Қай таңба қойылатынын шарт шешеді. Мысалы, `row === 0` - бірінші қатар, `col === size - 1` - соңғы баған, `row === col` - диагональ.
- `line += row >= col ? "◆" : "·";` деп жазсаң, баспалдақ шығады. Енді шартты өзіңше өзгерт.
=== after
Сурет, ойын алаңы, күнтізбе - бәрі қатар мен бағаннан тұрады, оларды да екі цикл салады. Өрнегіңді `size` 20 болғанда да көр.
:::

:::quiz
1. Консольге қандай сан шығады?
```js
let count = 0;

for (let i = 2; i <= 8; i += 2) {
  count++;
}
console.log(count);
```
a) 3
b) 4 !
c) 7
d) 8
> `i` мәні 2, 4, 6, 8 болады, сондықтан цикл денесі төрт рет орындалады. Шартта `<=` тұрғандықтан, 8 де кіреді, ал `<` тұрса, үш рет болар еді.

2. Қай жұмысқа `while` циклі `for` циклінен ыңғайлы?
a) 30 оқушыға бірдей хат шығаруға
b) Аптаның жеті күнін қарап шығуға
c) Көбейту кестесінің он жолын шығаруға
d) Ойыншы дұрыс санды тапқанша сұрай беруге !
> Алғашқы үшеуінде қайталау саны алдын ала белгілі. Ойыншы неше рет қателесетінін білмейміз, тек тоқтайтын сәтін білеміз.

3. Консольге қандай үш сан шығады?
```js
const nums = [10, 20, 30];

for (const n of nums) {
  let total = 0;
  total += n;
  console.log(total);
}
```
a) 10, 20, 30 !
b) 10, 30, 60
c) 60, 60, 60
d) 0, 10, 30
> `total` цикл денесінде жасалған, сондықтан әр итерацияда нөлден басталады. 10, 30, 60 шығуы үшін оны `for` жолынан жоғары жасау керек.

4. Қай цикл өздігінен тоқтамайды?
a) `for (let i = 5; i > 0; i--)`
b) `for (let i = 5; i > 0; i++)` !
c) `for (let i = 5; i < 0; i++)`
d) `for (let i = 0; i < 5; i++)`
> 5-тен бастап өсе берген сан әрдайым нөлден үлкен. Үшіншісі де қате сияқты көрінеді, бірақ оның шарты бірден `false`, сондықтан дене бір рет те орындалмайды.

5. Консольге қай сандар шығады?
```js
const nums = [4, 7, 3];

for (const n of nums) {
  if (n > 5) {
    continue;
  }
  console.log(n);
}
```
a) Тек 4
b) Тек 7
c) 4 пен 3 !
d) 4, 7 және 3
> `continue` 7 кезіндегі итерацияны ғана тастайды, цикл әрі қарай жүреді де, 3 шығады. `break` тұрса, тек 4 шығар еді.

6. Консольге неше жол шығады?
```js
for (let row = 0; row < 4; row++) {
  let line = "";
  for (let col = 0; col < 5; col++) {
    line += "*";
  }
  console.log(line);
}
```
a) 4 !
b) 5
c) 9
d) 20
> `console.log` ішкі циклден тыс, сыртқы циклдің денесінде тұр, сондықтан әр қатарда бір рет орындалады. 20 - жұлдызшалардың саны.

7. Кітапта 10 бет бар. Басып шығаратын кодта `for (let page = 1; page < 10; page++)` деп тұр. Не болады?
a) Он беттің бәрі басылады
b) Бірінші бет басылмай қалады
c) Соңғы бет басылмай қалады !
d) Бір бет артық басылады
> `page` 10 болғанда шарт `false` береді, сондықтан соңғысы - 9-бет. Мұндай «бірге қателесу» циклде жиі кездеседі, сондықтан алғашқы және соңғы мәнді бөлек тексер.

8. Цикл біткенде `n` мәні қандай болады?
```js
let n = 1;
while (n < 20) {
  n *= 3;
}
```
a) 9
b) 18
c) 20
d) 27 !
> `n` мәні 1, 3, 9, 27 болып өседі. 9 болғанда шарт әлі `true`, сондықтан тағы бір рет көбейтіледі. Шарт итерацияның ортасында емес, келесісінің алдында ғана тексеріледі.
:::
