---
stage: js
title: Шарттар мен логика
lead: Алдыңғы сабақта код бір жолмен ғана жүрді. Енді ол жағдайға қарап таңдайды: аязда бір кеңес, жылыда басқа кеңес береді. Шартты дұрыс құруды және шекарадағы мәнде қателеспеуді үйренесің.
time: 75
goals:
- Бағдарламаны `if`, `else if`, `else` арқылы бірнеше жолға бөлу
- Шарттарды `&&`, `||`, `!` арқылы біріктіру
- Шартты шекарадағы мәндермен тексеру
- Жоқ мәннің орнына әдепкісін `??` арқылы қою
- Таңдауға `if`, `switch` не `? :` жазуларының қайсысы ыңғайлы екенін шешу
terms:
- шарт | condition | Жауабы `true` не `false` болатын сұрақ. `if` сөзінен кейінгі жақшада тұрады.
- блок | block | Фигуралы жақшаға алынған, бірге орындалатын жолдар.
- логикалық оператор | logical operator | Екі тексеруді біріктіретін не жауапты керісінше қылатын белгі, мысалы `&&` мен `!`.
- жалғанға тең мән | falsy value | `if` ішінде `false` болып саналатын нәрсе: `0`, `""`, `null`, `undefined`, `NaN`.
- үштік оператор | ternary operator | Екі мәннің бірін бір жолда таңдайтын жазу: `шарт ? мән1 : мән2`.
- әдепкі мән | default value | Адам ештеңе таңдамағанда қолданылатын дайын жауап.
recap:
- `if` жақшасындағы шарт `true` болса, бірінші блок орындалады, әйтпесе `else` блогы.
- `else if` тізбегі жоғарыдан төмен тексеріледі, бірінші `true` шыққан блок қана орындалады. Сондықтан шарттардың реті маңызды.
- `&&` - екеуі де, `||` - кемінде біреуі, `!` - керісінше. Аралық екі бөлек салыстырумен жазылады.
- Жалғанға тең мәндер: `false`, `0`, `""`, `null`, `undefined`, `NaN`. `"0"` мәтіні бұл тізімде жоқ.
- `шарт ? a : b` екі мәннің бірін береді, `a ?? b` сол жағы `null` не `undefined` болса ғана `b` алады.
- `switch` бір мәнді нақты нұсқалармен салыстырады. `break` ұмытылса, келесі нұсқа да орындалып кетеді.
- Шартты жазған соң дәл шекарадағы мәнді қойып тексер.
---
## Код жағдайға қарап таңдайды {#if}

Мына бағдарлама далаға шығар алдында кеңес береді. Ол екі сөйлемді де біледі, бірақ біреуін ғана айтады.

:::live frost
@ note: `temp` мәнін `4`, сосын тура `-15` қыл. Дәл сол шекарада қай кеңес шығады?
=== script.js
const temp = -18;

if (temp < -15) {
  console.log("Қалың киін: тон, бөрік, биялай.");
} else {
  console.log("Күртеше жетеді.");
}

console.log("Жолың болсын!");
:::

Қай сөйлем шығатынын жақшадағы **шарт** (condition) шешеді. `temp < -15` - салыстыру, оның жауабы не `true`, не `false`.

- `if (…)` «егер» дегенді білдіреді. Шарт `true` болса, одан кейінгі фигуралы жақшаның іші орындалады.
- `else` - «әйтпесе». Оның жақшасы шарт `false` болғанда ғана орындалады.
- `{ }` бірге орындалатын жолдарды біріктіреді, мұндай бөлікті **блок** (block) дейді. Ішіндегі жолдар екі бос орынға шегіндіріледі.
- Соңғы жол блоктардың сыртында тұр, сондықтан екі жағдайда да шығады.

`else` міндетті емес. Шарт орындалмағанда істейтін ештеңе болмаса, оны жазбайсың.

Салыстыру белгілері алтау:

| Белгісі | Оқылуы | Мысалы |
|---|---|---|
| `===` | тең | `7 === 7` нәтижесі `true` |
| `!==` | тең емес | `7 !== 7` нәтижесі `false` |
| `<` | кіші | `-18 < -15` нәтижесі `true` |
| `<=` | кіші не тең | `-15 <= -15` нәтижесі `true` |
| `>` | үлкен | `-15 > -15` нәтижесі `false` |
| `>=` | үлкен не тең | `-15 >= -15` нәтижесі `true` |

`===` үш теңдік белгісімен, `!==` леп белгісі мен екі теңдік белгісімен теріледі, араларында бос орын болмайды.

:::note
«−15 градустан суық» пен «−15 градус не одан суық» - екі бөлек ереже: бірінде `<`, екіншісінде `<=` тұрады. Шарт жазған сайын дәл шекарадағы санды қойып көр. Шарттағы қатенің көбі сол жерден шығады.
:::

## Екіден көп жол: else if {#chain}

Саябақтағы әткеншекке адамды бойына қарап жібереді. Мұнда жауап екеу емес, үшеу.

:::live ride
@ note: `height` мәнін 109, 110, 139, 140 қылып көр. Жауап қай сандарда ауысады?
=== script.js
const height = 128;

if (height < 110) {
  console.log("Бұл әткеншекке әлі ерте.");
} else if (height < 140) {
  console.log("Ересек адаммен бірге отыр.");
} else {
  console.log("Өзің отыра бер.");
}
:::

Шарттар жоғарыдан төмен қарай тексеріледі. Бірінші `true` шыққан блок орындалады да, қалғанына код қарамайды. Сондықтан екінші шартта `height >= 110` деп қайталаудың керегі жоқ: кезек оған жетсе, бойдың 110-нан кем емес екені белгілі.

Осыдан тағы бір нәрсе шығады: шарттардың орнын ауыстырсаң, жауап та ауысуы мүмкін.

:::predict medal
@ q: Оқушы 95 ұпай жинады. Консольге не шығады?
=== script.js
const points = 95;
let medal = "жоқ";

if (points >= 50) {
  medal = "қола";
} else if (points >= 70) {
  medal = "күміс";
} else if (points >= 90) {
  medal = "алтын";
}
console.log(medal);
=== options
* алтын
* күміс
*! қола
* жоқ
=== why
95 саны 50-ден үлкен, сондықтан бірінші шарт-ақ `true` болды, қалған екеуі тексерілген жоқ. Мұндай тізбекте ең қатаң шарт бірінші тұруы керек: алдымен 90, сосын 70, соңында 50.
:::

:::do
1. Алдыңғы сабақта жасаған `script.js` файлын аш та, ішіндегі кодты өшір.
2. Бірінші жолға `const height = Number(prompt("Бойың неше сантиметр?"));` деп жаз. `prompt` терезе ашады да, адам терген мәтінді қайтарады.
3. Оның астына әткеншек туралы шарттарды көшіріп қой.
4. Бетті браузерде аш, сұраққа жауап бер де, консольге қара. `console.log` орнына `alert` жазсаң, жауап та терезеде шығады.
:::

## Бірнеше шартты біріктіру {#logic}

Тау үйірмесі 10 мен 14 жас аралығындағы балаларды алады, ата-анасының келісімі де керек. Бір салыстыру бұған жетпейді.

:::live climb
@ note: `hasConsent` мәнін `true` қыл. Сосын `age` мәнін 15-ке ауыстыр. Әр жолы қай жолдар шығатынын алдын ала айтып көр.
=== script.js
const age = 12;
const hasConsent = false;

if (age >= 10 && age <= 14 && hasConsent) {
  console.log("Үйірмеге жазылдың.");
}
if (age < 10 || age > 14) {
  console.log("Жасың сай келмейді.");
}
if (!hasConsent) {
  console.log("Ата-анаңның келісімін ала кел.");
}
:::

Шарттарды біріктіретін белгілерді **логикалық оператор** (logical operator) дейді:

| Жазылуы | Оқылуы | Қашан `true` |
|---|---|---|
| `a && b` | a және b | екеуі де `true` болса |
| `a || b` | a немесе b | кемінде біреуі `true` болса |
| `!a` | a емес | a `false` болса |

`&&` белгісі `||` белгісінен бұрын орындалады, көбейту қосудан бұрын орындалғандай. Екеуі бір шартта тұрса, жақша қой: `hasTicket && (isStudent || isTeacher)`. Сонда код та, оны оқыған адам да шатаспайды.

:::warn
Аралықты математикадағыдай `10 <= age <= 14` деп жазу. Код алдымен `10 <= age` салыстыруын орындап, `true` не `false` алады, сосын сол жауапты 14-пен салыстырады. Нәтиже әрдайым `true`, 40 жастағы адам да «сай келеді». Аралық екі салыстырудан тұрады: `age >= 10 && age <= 14`.
:::

:::deep код екінші шартты кейде қарамайды
`a && b` ішінде `a` жалғанға тең болса, жауап белгілі: `b` қандай болса да, `false`. Сондықтан код `b` бөлігін мүлде орындамайды. `a || b` ішінде `a` ақиқатқа тең болса, тура солай тоқтайды. Мұны қысқа тізбек (short-circuit evaluation) дейді.

Бұл қасиет бөлуде көмектеседі: `count > 0 && total / count > 100` шартында `count` нөл болса, бөлу орындалмайды.
:::

## Мәннің өзі шарт болса {#truthy}

Мына код сәрсенбіні де демалыс деп жариялады. Қате оң жақтағы шартта.

:::live weekend
@ note: Оң жақтағы бөлікті `day === "жексенбі"` қылып түзет. Сосын `day` мәніне әр күннің атын қойып тексер.
=== script.js
const day = "сәрсенбі";

if (day === "сенбі" || "жексенбі") {
  console.log("Бүгін демалыс!");
} else {
  console.log("Бүгін сабақ бар.");
}
:::

`||` белгісінің оң жағында салыстыру емес, жалғыз мәтін тұр. `if` жақшасында `true` мен `false` ғана емес, кез келген мән тұра алады, код оны өзі екінің біріне айналдырады. Мына алтауы `false` болып саналады, оларды **жалғанға тең мән** (falsy value) дейді:

```js
false   0   ""   null   undefined   NaN
```

Осы курста кездесетін қалған мәндердің бәрі - **ақиқатқа тең мән** (truthy value): `if` оларды `true` деп қабылдайды. `"жексенбі"` мәтіні бос емес, демек ол да солай, сондықтан шарт әр күні орындалады.

Бұл ереже қатеге ғана емес, пайдаға да жарайды: `if (nick)` деген шарт «лақап аты бос емес пе» деп сұрайды.

:::predict zero
@ q: Адам формаға 0 деп терді, ал форма мәнді мәтін қылып береді. Консольге не шығады?
=== script.js
const typed = "0";

if (typed) {
  console.log("Бір нәрсе терілді");
} else {
  console.log("Өріс бос");
}
=== options
* Өріс бос
*! Бір нәрсе терілді
* Екі жол да шығады
* Ештеңе шықпайды
=== why
`0` саны жалғанға тең, бірақ мұнда сан емес, бір таңбадан тұратын `"0"` мәтіні тұр. Мәтіндердің ішінде тек бос мәтін `""` жалғанға тең.
:::

## Қысқа жазулар: `? :` және `??` {#short}

Екі мәннің бірін таңдау үшін бес жол `if` көп. Мұндайда **үштік оператор** (ternary operator) ыңғайлы: сұрақ белгісінен кейін шарт орындалғандағы мән, қос нүктеден кейін қалған жағдайдағы мән тұрады.

:::live short
@ note: `seats` мәнін 0, `nick` мәнін `"Алуа"` қыл. Сосын `nick` мәнін `""` қылып көр: неге «Қонақ» шықпады?
=== script.js
const seats = 3;
const nick = null;

const sign = seats > 0 ? "Орын бар" : "Орын жоқ";
const shown = nick ?? "Қонақ";

console.log(sign);
console.log(`Сәлем, ${shown}!`);
:::

`??` белгісі «жоқ болса, мынаны ал» дейді. Сол жағында `null` не `undefined` тұрса, оң жағындағы **әдепкі мән** (default value) алынады. Бос мәтін мен нөл - берілген мән, сондықтан `??` оларға тимейді.

Ескі кодта осы жұмысқа `||` қолданылады. Ол сол жағы жалғанға тең болса-ақ, оң жағын алады. Айырмасы нөлде көрінеді:

:::predict discount
@ q: Сатушы жеңілдікті әдейі 0 қылып қойды. Консольге не шығады?
=== script.js
const discount = 0;
console.log(discount || 10, discount ?? 10);
=== options
* 0 0
* 0 10
* 10 10
*! 10 0
=== why
`||` үшін 0 - жалғанға тең мән, сондықтан ол 10 деген санды алды: дүкен сұрамаған жеңілдік беріп қойды. `??` нөлді берілген мән деп түсінеді де, өзгертпейді.
:::

## switch: бір мән, көп нұсқа {#switch}

Апта күніне қарап үйірме таңдау керек болса, бір айнымалы қайта-қайта салыстырылады. Мұндай тізбекті `switch` ықшамдайды.

:::live club
@ note: Соңғы `break` жолын өшіріп көр. Неге енді екі жол шықты? Сосын `day` мәнін `"бейсенбі"` қыл.
=== script.js
const day = "сәрсенбі";

switch (day) {
  case "дүйсенбі":
  case "бейсенбі":
    console.log("Жүзу");
    break;
  case "сәрсенбі":
    console.log("Шахмат");
    break;
  default:
    console.log("Бүгін үйірме жоқ");
}
:::

`switch` жақшасындағы мәнді әр `case` жанындағы нұсқамен салыстырады, `===` сияқты дәл. Сай келген жерден бастап төмен қарай орындайды, `break` кездескенде шығады. Екі `case` қатар тұрса, екеуінің жауабы бір. `default` ешқайсысы сай келмегенде орындалады.

Енді таңдаудың төрт жолын білесің:

| Жағдай | Ыңғайлысы |
|---|---|
| сандар аралығы не бірнеше айнымалы | `if … else if` |
| бір айнымалының нақты мәндері | `switch` |
| екі мәннің бірін айнымалыға салу | `? :` |
| мән жоқ болса, орнына басқасын қою | `??` |

:::task cold
@ level: 1
@ title: Аязда сабақ қайда өтеді
=== text
Бір мектептің ережесі мынадай: таңертең −25 градус не одан суық болса, сабақ үйде өтеді. Код `temp` мәніне қарап, бір ғана жол шығарсын: `Сабақ үйде` не `Сабақ мектепте`.

Тексеру `temp` мәнін ауыстырып көреді, ішінде тура `-25` те бар.
=== start script.js
const temp = -27;

// Шартты осы жерге жаз
=== ref script.js
const temp = -27;

if (temp <= -25) {
  console.log("Сабақ үйде");
} else {
  console.log("Сабақ мектепте");
}
=== tests
- −27 градуста сабақ үйде :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temp: -27 }, ["Сабақ үйде"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Тура −25 градуста да үйде :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temp: -25 }, ["Сабақ үйде"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Жылырақ болса, мектепте :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ temp: -24 }, ["Сабақ мектепте"]], [{ temp: 3 }, ["Сабақ мектепте"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Екі жауаптың бірі шығуы керек, демек `if` пен `else` жеткілікті. Бірінші мысалдың құрылымын ал.
- «−25 не одан суық» деген сөз −25-тің өзін де қамтиды. Салыстыру белгісін соған қарап таңда.
- Шарты: `temp <= -25`. Бірінші блокта «Сабақ үйде», `else` блогында «Сабақ мектепте» шығады.
=== after
`<` жазсаң, −27 де, −24 те дұрыс шығар еді, қате тек −25 градуста білінер еді. Шекараны бөлек тексеретініміз сондықтан.
:::

:::task shop
@ level: 1
@ type: fix
@ title: Дүкен әрдайым жабық
=== text
Есікте «ашық» деп тұр, ал бағдарлама «жабық» дейді. Шарттағы бір қатені тап та, түзет.

`sign` мәні `"ашық"` болса, `Дүкен ашық, кіре бер.` деген жол, `"жабық"` болса, `Дүкен жабық, ертең кел.` деген жол шығуы керек. Тексеру екі жазуды да қойып көреді.
=== start script.js
let sign = "ашық";

if (sign = "жабық") {
  console.log("Дүкен жабық, ертең кел.");
} else {
  console.log("Дүкен ашық, кіре бер.");
}
=== ref script.js
let sign = "ашық";

if (sign === "жабық") {
  console.log("Дүкен жабық, ертең кел.");
} else {
  console.log("Дүкен ашық, кіре бер.");
}
=== tests
- Есікте «ашық» тұрса, кіруге болады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ sign: "ашық" }, ["Дүкен ашық, кіре бер."]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Есікте «жабық» тұрса, ертең келуге айтады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ sign: "жабық" }, ["Дүкен жабық, ертең кел."]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- `if` жолынан кейін `console.log(sign);` деп жазып көр. Мәні неге өзгеріп кетті?
- Бір теңдік белгісі салыстырмайды, айнымалыға жаңа мән береді. Бос емес мәтін - `true`.
- Салыстыру үш белгімен жазылады: `if (sign === "жабық")`.
=== after
`const sign` деп жазылғанда, браузер қатені бірден айтар еді: тұрақты айнымалыға мән беруге болмайды. Мәні өзгермейтін айнымалыны `const` қылудың тағы бір пайдасы - осы.
:::

:::task parcel
@ level: 2
@ title: Сәлемдеменің ақысы
=== text
Пошта сәлемдеменің ақысын салмағына қарап алады:

| Салмағы | Ақысы |
|---|---|
| 1 кг және одан жеңіл | 900 теңге |
| 1 кг-нан ауыр, 5 кг-нан аспайды | 1600 теңге |
| 5 кг-нан ауыр, 20 кг-нан аспайды | 3200 теңге |
| 20 кг-нан ауыр | қабылданбайды |

Код `weight` мәніне қарап, бір жол шығарсын: `Ақысы: 1600 теңге` сияқты не `Қабылданбайды`. Тексеру салмақты ауыстырып көреді, ішінде тура 1, 5 және 20 кг де бар.
=== start script.js
const weight = 3.4;
=== ref script.js
const weight = 3.4;

if (weight <= 1) {
  console.log("Ақысы: 900 теңге");
} else if (weight <= 5) {
  console.log("Ақысы: 1600 теңге");
} else if (weight <= 20) {
  console.log("Ақысы: 3200 теңге");
} else {
  console.log("Қабылданбайды");
}
=== tests
- 3,4 кг сәлемдеме - 1600 теңге :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ weight: 3.4 }, ["Ақысы: 1600 теңге"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Шекарадағы салмақтар дұрыс есептеледі :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ weight: 1 }, ["Ақысы: 900 теңге"]], [{ weight: 5 }, ["Ақысы: 1600 теңге"]], [{ weight: 20 }, ["Ақысы: 3200 теңге"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Шекарадан сәл ауыр болса, ақысы ауысады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ weight: 1.2 }, ["Ақысы: 1600 теңге"]], [{ weight: 5.1 }, ["Ақысы: 3200 теңге"]], [{ weight: 20.5 }, ["Қабылданбайды"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Төрт жауап бар, демек бір `if`, екі `else if` және бір `else` жетеді.
- Ең жеңілінен баста. Екінші шартқа код жетсе, салмақтың 1 кг-нан асқаны белгілі, оны қайталама.
- Алғашқы шарт - `weight <= 1`, келесісі - `weight <= 5`. Соңғы `else` блогында шарт жазылмайды.
=== after
Кестеде әр жолдың екі шекарасы бар, ал кодта біреуі ғана тұр. Төменгі шекараны алдыңғы шарттың өзі тексеріп қойды.
:::

:::task pool
@ level: 2
@ title: Бассейнге кім кіреді
=== text
Бассейнге кіру үшін арнайы қалпақ міндетті. Оған қоса адам не 12 жасқа толған болуы, не ересек адаммен бірге келуі керек.

Код `age`, `hasCap` (қалпағы бар ма) және `withAdult` (ересекпен келді ме) мәндеріне қарап, бір жол шығарсын: `Кіруге болады` не `Кіруге болмайды`. Тексеру үшеуін де әртүрлі қылып қояды.
=== start script.js
const age = 9;
const hasCap = true;
const withAdult = true;
=== ref script.js
const age = 9;
const hasCap = true;
const withAdult = true;

if (hasCap && (age >= 12 || withAdult)) {
  console.log("Кіруге болады");
} else {
  console.log("Кіруге болмайды");
}
=== tests
- Қалпағы бар 9 жасар бала ересекпен кіреді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ age: 9, hasCap: true, withAdult: true }, ["Кіруге болады"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Қалпақсыз ешкім кірмейді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ age: 9, hasCap: false, withAdult: true }, ["Кіруге болмайды"]], [{ age: 30, hasCap: false, withAdult: false }, ["Кіруге болмайды"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Жалғыз келгендер 12 жастан бастап кіреді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ age: 12, hasCap: true, withAdult: false }, ["Кіруге болады"]], [{ age: 11, hasCap: true, withAdult: false }, ["Кіруге болмайды"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- Ережені екіге бөл: біріншісі - міндетті талап, екіншісі - екі мүмкіндіктің бірі.
- «Міндетті» дегенге `&&`, «не… не…» дегенге `||` сай келеді. Екеуі қатар тұрса, жақша керек.
- `hasCap && (age >= 12 || withAdult)`. Логикалық мәнді `=== true` деп тексерудің керегі жоқ.
=== after
Жақшаны алып тастасаң, `&&` бірінші орындалады да, ересекпен келген бала қалпақсыз-ақ кіріп кетеді. Екінші тексеру дәл осыны ұстайды.
:::

:::task night
@ level: 2
@ type: fix
@ title: Кітапхана түнде де ашық
=== text
Кітапхана сағат 10-да ашылып, 18-де жабылады. Ал сайт түнгі 23-те де «ашық» деп көрсетеді. Шартты түзет.

`hour` - қазіргі сағат, 0 мен 23 арасындағы бүтін сан. Сағат 10-нан бастап `Кітапхана ашық`, 18-ден бастап `Кітапхана жабық` шығады. Тексеру бірнеше сағатты қойып көреді.
=== start script.js
const hour = 23;

if (10 <= hour <= 18) {
  console.log("Кітапхана ашық");
} else {
  console.log("Кітапхана жабық");
}
=== ref script.js
const hour = 23;

if (hour >= 10 && hour < 18) {
  console.log("Кітапхана ашық");
} else {
  console.log("Кітапхана жабық");
}
=== tests
- Түнгі 23-те жабық :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ hour: 23 }, ["Кітапхана жабық"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Күндіз ашық :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ hour: 10 }, ["Кітапхана ашық"]], [{ hour: 14 }, ["Кітапхана ашық"]], [{ hour: 17 }, ["Кітапхана ашық"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Ашылғанға дейін және сағат 18-де жабық :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ hour: 9 }, ["Кітапхана жабық"]], [{ hour: 18 }, ["Кітапхана жабық"]], [{ hour: 0 }, ["Кітапхана жабық"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- `console.log(10 <= hour);` деп жаз. Жауабы сан емес. Сосын код сол жауапты 18-бен салыстырады.
- Аралықты екі бөлек салыстыруға бөл де, «және» белгісімен біріктір.
- `hour >= 10 && hour < 18`. Сағат 18-де кітапхана жабық, сондықтан екінші белгіде теңдік жоқ.
=== after
`10 <= hour` жауабы `true` болса, 1 санына, `false` болса, 0 санына айналады. Екеуі де 18-ден кіші, сондықтан шарт әрдайым орындалады, ал консольде қате туралы хабар болмайды.
:::

:::task settings
@ level: 2
@ title: Ойынның баптауы
=== text
Ойын іске қосылғанда сақталған баптауды оқиды. Ойыншы әлі таңдамаған болса, мәннің орнында `null` тұрады. Код үш жол шығарсын:

```text
Дыбыс: 0
Тіл: қазақша
Деңгей: қиын
```

- Дыбыс таңдалмаған болса, 50 шығады. Ал 0 - ойыншының өзі таңдаған мәні, оған тиіспе.
- Тіл таңдалмаған болса, «қазақша» шығады.
- Деңгейдің атын `switch` арқылы тап: 1 - «жеңіл», 2 - «орташа», 3 - «қиын», басқа сан болса - «белгісіз».

Тексеру үш айнымалының да мәнін ауыстырады.
=== start script.js
const savedVolume = 0;
const savedLang = null;
const level = 3;
=== ref script.js
const savedVolume = 0;
const savedLang = null;
const level = 3;

let levelName;
switch (level) {
  case 1:
    levelName = "жеңіл";
    break;
  case 2:
    levelName = "орташа";
    break;
  case 3:
    levelName = "қиын";
    break;
  default:
    levelName = "белгісіз";
}

console.log(`Дыбыс: ${savedVolume ?? 50}`);
console.log(`Тіл: ${savedLang ?? "қазақша"}`);
console.log(`Деңгей: ${levelName}`);
=== tests
- Берілген баптаумен үш жол да дұрыс :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ savedVolume: 0, savedLang: null, level: 3 }, ["Дыбыс: 0", "Тіл: қазақша", "Деңгей: қиын"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Дыбыс пен тіл таңдалмаса, әдепкі мән шығады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ savedVolume: null, savedLang: null, level: 1 }, ["Дыбыс: 50", "Тіл: қазақша"]], [{ savedVolume: 80, savedLang: "ағылшынша", level: 1 }, ["Дыбыс: 80", "Тіл: ағылшынша"]]]) {
    const no = want.find((x) => !run(v).includes(x));
    if (no) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${no}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Әр деңгейдің аты бар, біреуі ғана шығады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [n, want] of [[1, "жеңіл"], [2, "орташа"], [3, "қиын"], [7, "белгісіз"]]) {
    const got = run({ level: n }).filter((x) => x.includes("Деңгей")).join(" / ");
    if (got !== "Деңгей: " + want) return `level = ${n} болғанда «Деңгей: ${want}» шығуы керек, ${L.length ? `ал консольде: «${got || L.join(" / ")}»` : "ал консоль бос"}`;
  }
  return true;
- Деңгей `switch` арқылы таңдалған :: uses(/\bswitch\s*\(/) || "Шартта деңгейді switch арқылы табу сұралған"
=== hints
- Үш жол - үш бөлек жұмыс. Алдымен дыбыс пен тілді бітір, `switch` соңынан болсын.
- Мән `null` болса ғана басқасын алатын белгі бар: `??`. `||` нөлді де ауыстырып жіберетінін еске ал.
- `let levelName;` деп жаз да, `switch` ішінде соған мән бер: `case 1: levelName = "жеңіл"; break;`. Соңында бір рет шығар.
=== after
`switch` ішінде шығарудың орнына мәнді айнымалыға салдың. Сонда жазудың пішімін өзгерту керек болса, бір ғана жолды түзетесің.
:::

:::task bus
@ level: 3
@ title: Келесі автобус
=== text
Ауылдан қалаға күніне үш автобус шығады: 8:15, 12:30 және 17:45. `hour` пен `minute` - қазіргі уақыт. Код келесі автобусты және оған неше минут қалғанын шығарсын:

```text
Келесі автобус: 12:30
Қалған уақыт: 40 минут
```

Автобус дәл қазір шығып тұрса, қалған уақыт - 0 минут. Соңғы автобус кетіп қалған болса, бір ғана жол шығады: `Бүгін автобус жоқ`. Тексеру уақытты бірнеше рет ауыстырады.
=== start script.js
const hour = 11;
const minute = 50;
=== ref script.js
const hour = 11;
const minute = 50;

const now = hour * 60 + minute;
const first = 8 * 60 + 15;
const second = 12 * 60 + 30;
const third = 17 * 60 + 45;

if (now <= first) {
  console.log("Келесі автобус: 8:15");
  console.log(`Қалған уақыт: ${first - now} минут`);
} else if (now <= second) {
  console.log("Келесі автобус: 12:30");
  console.log(`Қалған уақыт: ${second - now} минут`);
} else if (now <= third) {
  console.log("Келесі автобус: 17:45");
  console.log(`Қалған уақыт: ${third - now} минут`);
} else {
  console.log("Бүгін автобус жоқ");
}
=== tests
- 11:50-де келесі автобусқа 40 минут бар :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ hour: 11, minute: 50 }, ["Келесі автобус: 12:30", "Қалған уақыт: 40 минут"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Таңертең бірінші автобусты көрсетеді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ hour: 7, minute: 55 }, ["Келесі автобус: 8:15", "Қалған уақыт: 20 минут"]], [{ hour: 0, minute: 0 }, ["Келесі автобус: 8:15", "Қалған уақыт: 495 минут"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Автобус дәл қазір шығып тұрса, 0 минут :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ hour: 8, minute: 15 }, ["Келесі автобус: 8:15", "Қалған уақыт: 0 минут"]], [{ hour: 17, minute: 45 }, ["Келесі автобус: 17:45", "Қалған уақыт: 0 минут"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
- Кешігіп қалсаң, келесісін не «жоқ» деп айтады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const [v, want] of [[{ hour: 8, minute: 16 }, ["Келесі автобус: 12:30", "Қалған уақыт: 254 минут"]], [{ hour: 17, minute: 46 }, ["Бүгін автобус жоқ"]], [{ hour: 22, minute: 5 }, ["Бүгін автобус жоқ"]]]) {
    if (run(v).join("\n") !== want.join("\n")) return `\`${Object.entries(v).map(([k, x]) => `${k} = ${JSON.stringify(x)}`).join(", ")}\` болғанда «${want.join(" / ")}» шығуы керек, ${L.length ? `ал консольде: «${L.join(" / ").slice(0, 200)}»` : "ал консоль бос"}`;
  }
  return true;
=== hints
- 8:15 пен 8:50-ді екі санмен салыстыру қиын. Алдыңғы сабақтағыдай, барлық уақытты тәулік басынан бергі минутқа айналдыр.
- `now` мен үш автобустың уақыты дайын болса, тізбек қысқа: `now` біріншіден аспаса, бірінші автобус, әйтпесе екіншісін тексер.
- `const now = hour * 60 + minute;`, `const first = 8 * 60 + 15;`. Бірінші шарт - `now <= first`, қалған уақыт - `first - now`.
=== after
Уақытты минутқа айналдырмай, `hour === 8 && minute <= 15` деп жазса да болар еді, бірақ шарт саны екі есе көбейер еді. Дерек ыңғайлы түрге келсе, логика да қысқарады.
:::

:::task advice
@ level: 3
@ title: Өз кеңесшің
=== text
Далаға шығар алдында кеңес беретін бағдарлама жаз. Кеңестің сөзін де, шекараларды да өзің таңдайсың. Берілгені екеу: `temp` - температура, `rain` - жаңбыр жауып тұр ма (`true` не `false`).

- Әр жағдайда дәл бір жол шығады, ол бос болмайды.
- Қатты аязда (`-20`), жылыда (`20`) және аптапта (`38`) кеңес үш түрлі.
- 20 градуста жаңбыр жауса, кеңес құрғақ күндегіден басқаша.
- Кемінде бір шартта `&&` не `||` бар.
=== start script.js
const temp = 20;
const rain = true;
=== ref script.js
const temp = 20;
const rain = true;

if (temp >= 30) {
  console.log("Су ала шық, көлеңкемен жүр.");
} else if (temp > 0 && rain) {
  console.log("Қолшатырыңды ұмытпа.");
} else if (temp >= 15) {
  console.log("Жеңіл киім жетеді.");
} else if (temp > -10) {
  console.log("Күртеше киіп ал.");
} else {
  console.log("Тон мен биялай керек.");
}
=== tests
- Әр жағдайда дәл бір кеңес шығады :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  for (const temp of [-20, -10, 0, 7, 15, 20, 30, 38]) for (const rain of [true, false]) {
    run({ temp, rain });
    if (L.length !== 1 || !L[0]) return `temp = ${temp}, rain = ${rain} болғанда консольге ${L.length} жол шықты${L.length ? `: «${L.join(" / ")}»` : ""}. Дәл бір кеңес керек`;
  }
  return true;
- Аязда, жылыда және аптапта кеңес үш түрлі :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  const [a, b, c] = [-20, 20, 38].map((temp) => run({ temp, rain: false }).join(" / "));
  return (a !== b && b !== c && a !== c) || `Кеңестер қайталанып тұр. -20: «${a}», 20: «${b}», 38: «${c}»`;
- Жаңбыр кеңесті өзгертеді :: const L = [], tag = document.createElement("script");
  const run = (v, more = "") => { let n = 0, c = src("script.js"); L.length = 0;
    for (const k in v) { const r = RegExp("\\b" + k + "\\s*=(?![=>])\\s*(?:\\[[^\\]]*\\]|[^;,\\n]*)"); if (!r.test(c)) throw new Error("Берілген «" + k + "» айнымалысы табылмады: оның атын өзгертпе"); c = c.replace(r, () => k + " = " + JSON.stringify(v[k])); }
    window.__t = { go: () => { if (++n > 20000) throw new Error("цикл тоқтамайды"); }, log: (...a) => { __t.go(); L.push(...a.map(String).join(" ").split("\n")); }, end: (e) => L.splice(9, L.length, "Қате: " + e.message) };
    tag.text = "{ const console = __t; try { " + c.replace(/\bwhile\s*\(/g, "while (__t.go(), ").replace(/\bfor\s*\(((?:[^;(){}]|\([^(){};]*\))*);(?!\s*;)/g, "for ($1; __t.go(), ") + "\n;" + more + "\n} catch (e) { __t.end(e); } }";
    document.head.append(tag.cloneNode(true)); return L.map((x) => x.replace(/ +/g, " ").trim()); };
  const wet = run({ temp: 20, rain: true }).join(" / "), dry = run({ temp: 20, rain: false }).join(" / ");
  return wet !== dry || `20 градуста жаңбырда да, құрғақта да бір кеңес шығып тұр: «${wet}»`;
- Кемінде бір шартта `&&` не `||` бар :: uses(/&&|\|\|/) || "Екі шартты && не || арқылы біріктір"
=== hints
- Алдымен қағазға үш-төрт аралық сызып, әрқайсысына бір сөйлем жаз. Жаңбыр қай аралықта маңызды?
- Бір ғана тізбек құр: `if`, бірнеше `else if`, соңында `else`. Бөлек `if` блоктары қатар тұрса, екі кеңес бірден шығып кетуі мүмкін.
- Жаңбыр шарты құрғақ күннің шартынан жоғары тұрсын: `else if (temp > 0 && rain)`, сосын ғана `else if (temp >= 15)`.
=== after
Соңғы `else` болғандықтан, кез келген сан жауапсыз қалмайды. Бағдарламаңды досыңа көрсет: ол ойламаған бір санды қойып көрсін.
:::

:::quiz
1. 50 ұпай алған оқушыға қандай жауап шығады?
```js
const score = 50;
if (score > 50) {
  console.log("Өттің");
} else {
  console.log("Қайта тапсыр");
}
```
a) Өттің
b) Қайта тапсыр !
c) Екі жол да шығады
d) Ештеңе шықпайды
> `50 > 50` салыстыруының жауабы - `false`. 50-дің өзі де өтсін десе, `>=` жазылуы керек еді.

2. Қай шарт «7-ден 12 жасқа дейін, екеуі де кіреді» дегенді білдіреді?
a) `7 <= age <= 12`
b) `age >= 7 || age <= 12`
c) `age >= 7 && age <= 12` !
d) `age > 7 && age < 12`
> Бірінші жазу математикада дұрыс, ал кодта әрдайым `true` береді. `||` жазылса да солай: кез келген жас екі шарттың біріне сай келеді. Соңғысы 7 мен 12-нің өзін кіргізбейді.

3. `let ready = false;` деп жазылған, одан кейін `if (ready = true)` тұр. Не болады?
a) `ready` мәні `true` болып, блок әрдайым орындалады !
b) Екі мән тең емес, блок орындалмайды
c) Код қате беріп тоқтайды
d) Блок орындалады, бірақ `ready` мәні `false` күйінде қалады
> Бір теңдік белгісі салыстырмайды, мән береді. Айнымалы `let` болғандықтан, қате туралы хабар да шықпайды.

4. Қоймада қалған тауар саны: `const stock = 0;`. `stock || 5` пен `stock ?? 5` не береді?
a) 5 пен 0 !
b) 0 мен 5
c) 5 пен 5
d) 0 мен 0
> `||` нөлді жалғанға тең мән деп, орнына 5 алады. `??` тек `null` мен `undefined` орнына басқа мән қояды, сондықтан 0 сақталады.

5. Мына код консольге нені шығарады?
```js
const size = "M";
switch (size) {
  case "S":
    console.log("кіші");
  case "M":
    console.log("орташа");
  case "L":
    console.log("үлкен");
}
```
a) орташа
b) кіші, орташа, үлкен
c) орташа, үлкен !
d) үлкен
> Орындау `case "M"` белгісінен басталады. `break` жоқ болғандықтан, код келесі нұсқаның жолын да орындап кетеді. Жоғарыда қалған «кіші» шықпайды.

6. `if (comment)` блогы қай мәнде орындалмайды?
a) `" "` (бір бос орын)
b) `"0"`
c) `"жоқ"`
d) `""` !
> Мәтіндердің ішінде тек бос мәтін жалғанға тең. Бір бос орын да - таңба, сондықтан `" "` болғанда блок орындалады, `"0"` болғанда да солай.

7. Ұшаққа билет те, төлқұжат та керек: `hasTicket && hasPassport`. Қай шарт «ұшаққа отыра алмайды» дегенді дәл білдіреді?
a) `!hasTicket && !hasPassport`
b) `!(hasTicket && hasPassport)` !
c) `hasTicket || hasPassport`
d) `!hasTicket || hasPassport`
> Біреуі жоқ болса да, отыра алмайды. Бірінші нұсқа екеуі де жоқ адамды ғана тоқтатады, билеті бар, төлқұжаты жоқ адам өтіп кетеді.

8. Қай жерде үштік оператор ең орынды?
a) Бес түрлі бағаның бірін таңдағанда
b) Шарт орындалса, үш жол шығару керек болғанда
c) Шарттың ішінде тағы бір шарт болғанда
d) Айнымалыға екі мәннің бірін бергенде !
> Үштік оператор бір мән береді, сондықтан екі мәннің бірін таңдауға ыңғайлы. Бес нұсқаға `else if` не `switch`, бірнеше жолға не қабат-қабат шартқа `if` блогы оқуға жеңіл.
:::
