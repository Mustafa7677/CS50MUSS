---
stage: ts
title: Дайын типтер мен типтен тип жасау
lead: Бір типті төрт жерге көшіріп жазсаң, біреуін түзетуді бір күні ұмытасың. Осы сабақта қалған үшеуін біріншісінен жасап шығарасың, тізім мен объектінің өзінен де тип аласың. Соңында дайын типтердің ішін ашып, өзіңдікін құрасың.
time: 80
goals:
- Бір типтен өзгеріске, карточкаға және жаңа жазбаға арналған тип жасау
- Әр күйге мән берілгенін `Record` арқылы тексерту
- Кодтағы тізімнен, объектіден және функциядан тип алу
- Объектіні `satisfies` арқылы аттарын жоғалтпай тексеру
- Қарапайым тип түрлендіргішін оқу және жазу
terms:
- дайын тип | utility type | TypeScript-пен бірге келетін, бар типтен жаңасын жасап беретін жазу, мысалы `Partial<Robot>`.
- мәннің типін алу | type query | Бар айнымалының не функцияның сипаттамасын `typeof` арқылы шығару, оны қолмен қайта жазбау.
- тұрақты етіп бекіту | const assertion | Мәннің соңындағы `as const`: әр бөлігі дәл сол қалпында, тек оқуға ғана болатын болып қабылданады.
- сай екенін тексеру | satisfies operator | Мәннің берілген пішінге келетінін сұрау. Мәннің өз дәл сипаттамасы жоғалмайды.
- тип түрлендіргіші | mapped type | Басқа типтің өрістерін бір-бірлеп аралап, жаңасын құратын жазу.
recap:
- `Partial<Robot>` - өзгеріске, `Omit<Robot, "id">` - жаңа жазбаға, `Pick<Robot, "name">` - карточкаға. `Robot` өзгерсе, үшеуі де өзгереді.
- `Record<Status, string>` әр күйге мән береді: біреуі ұмытылса, қате шығады.
- `as const` тізімнің мәндерін дәл сақтайды, `(typeof MOODS)[number]` содан union жасайды. Тізімге қосылған сөз типке де қосылады.
- `keyof typeof COLORS` - объект кілттерінің типі, `ReturnType<typeof build>` - функция қайтаратын тип.
- `: Record<string, string>` деген жазу объектінің өз аттарын ұмыттырады, `satisfies` тексереді де, аттарын сақтайды.
- `{ [Key in keyof Form]?: string }` - цикл сияқты: әр өріс атынан жаңа өріс жасайды.
- Тип қиылғанымен, объект қиылмайды. Артық өріс жіберілмеуі керек болса, жаңа объект құр.
---
## Өзгерген бөлігін ғана бер {#partial}

Робот шеберханасында тапсырыс өзгере береді: біреуге үшінші көз керек, біреуге басқа түс. Батырмаларды бас.

:::live robot
@ kind: ts
@ view: page
@ note: Соңына өз батырмаңды қос: `onClick("Жаңа түр", () => change({ name: "Болат", eyes: 4 }));`. Сосын `eyes` орнына `eye` деп жазып көр.
=== main.ts
import { show, onClick } from "./robot.js";

type Robot = { name: string; color: string; eyes: number; antenna: boolean };

let robot: Robot = { name: "Темір", color: "#2f6b3a", eyes: 2, antenna: false };
show(robot);

function change(changes: Partial<Robot>): void {
  robot = { ...robot, ...changes };
  show(robot);
}

onClick("Үшінші көз", () => change({ eyes: 3 }));
onClick("Күрең бояу", () => change({ color: "#7c1d2e" }));
onClick("Антенна", () => change({ antenna: true }));
=== robot.js
// Дайын файл: роботты салады және батырма қосады
const root = document.querySelector("#robot");
const head = root.querySelector(".head");

export function show({ name, color, eyes, antenna }) {
  const list = Array.from({ length: eyes }, () => document.createElement("i"));
  root.style.setProperty("--color", color);
  root.classList.toggle("antenna", antenna);
  root.querySelector(".eyes").replaceChildren(...list);
  root.querySelector("figcaption").textContent = name;
  head.ariaLabel = `Робот, көзі: ${eyes}, антеннасы ${antenna ? "бар" : "жоқ"}`;
}

export function onClick(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", action);
  document.querySelector("#buttons").append(button);
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<figure id="robot">
  <div class="head" role="img"><div class="eyes"></div><div class="mouth"></div></div>
  <figcaption></figcaption>
</figure>
<div id="buttons"></div>
=== style.css
body { font-family: system-ui, sans-serif; }
#robot { --color: #2f6b3a; width: 176px; margin: 38px 0 14px; }
.head { display: grid; gap: 16px; align-content: center; justify-items: center; height: 118px; }
.head { position: relative; border-radius: 28px; background: var(--color); transition: 0.3s; }
.antenna .head::before { position: absolute; bottom: 100%; width: 5px; height: 22px; }
.antenna .head::before { background: #6b5a4a; content: ""; }
.antenna .head::after { position: absolute; top: -34px; width: 15px; height: 15px; content: ""; }
.antenna .head::after { border-radius: 50%; background: #c99a2e; }
.eyes { display: flex; gap: 9px; }
.eyes i { box-sizing: border-box; width: 27px; height: 27px; border: 8px solid #fff; }
.eyes i { border-radius: 50%; background: #222; }
.mouth { width: 54px; height: 8px; border-radius: 4px; background: #fff; }
figcaption { margin-top: 8px; font-size: 1.1rem; font-weight: 700; text-align: center; }
#buttons { display: flex; flex-wrap: wrap; gap: 8px; }
button { min-height: 44px; padding: 0 16px; font: inherit; }
:::

Әр батырма роботтың бір ғана өрісін береді, қалғаны орнында қалады. `change` параметрінің типі `Robot` болса, төрт өрісті де қайта жазып шығу керек болар еді. `Partial<Robot>` - сол типтің көшірмесі, бірақ онда барлық өріс міндетті емес:

```ts
type Changes = Partial<Robot>;
// { name?: string; color?: string; eyes?: number; antenna?: boolean }
```

Мұны қолмен жазуға да болады. Тек ертең `Robot` ішіне жаңа өріс қосылса, көшірмесін де түзету керек, ал оны ұмыту оңай. `Partial` әрдайым `Robot` типінен есептеледі. TypeScript-пен бірге келетін мұндай типтерді **дайын тип** (utility type) дейді.

Тағы біреуі - `Readonly<Robot>`: барлық өрісі бар, бірақ ешқайсысына жазуға болмайды. Роботты тек көрсететін функцияға осыны берсең, ол деректі байқаусызда өзгертіп қоя алмайды.

:::predict view
@ q: `view` типі - `Readonly<Robot>`, ал өзгеріс `robot` арқылы жасалды. Консольге не шығады?
=== main.ts
type Robot = { name: string; eyes: number };

const robot: Robot = { name: "Темір", eyes: 2 };
const view: Readonly<Robot> = robot;

robot.eyes = 3;
console.log(view.eyes);
=== options
* 2
* undefined
* TS2540 Cannot assign to 'eyes' because it is a read-only property.
*! 3
=== why
`Readonly` объектіні көшірмейді, қатырмайды да. `view` мен `robot` - бір объектінің екі аты, тыйым тек `view.eyes = 3` деген жазуға қатысты. Бөлек көшірме керек болса, `{ ...robot }` жаса.
:::

:::note
`change({ color: undefined })` қатесіз өтеді, өйткені міндетті емес өріске `undefined` беруге болады. Жаю оны ескі түстің үстіне жазады да, робот түссіз қалады. Өзгермейтін өрісті мүлде жазба.
:::

## Типтен тип қиып алу {#pick}

Роботтың нөмірін шеберхананың өзі береді, жаңа тапсырыста ол әлі жоқ. Демек екі тип керек: нөмірлі робот пен нөмірсіз тапсырыс. Екіншісін біріншісінен қиып аламыз.

:::live order
@ note: `Robot` типіне `wheels: number;` өрісін қос. `NewRobot` жолына тиіскен жоқсың, ал хабар қай жолдардан шықты?
=== main.ts
type Robot = { id: number; name: string; eyes: number };
type NewRobot = Omit<Robot, "id">;

let nextId = 101;

function build(data: NewRobot): Robot {
  const robot = { id: nextId, ...data };
  nextId += 1;
  return robot;
}

console.log(build({ name: "Темір", eyes: 2 }));
console.log(build({ name: "Болат", eyes: 3 }));
:::

`Omit<Robot, "id">` дегеніміз - `id` өрісінен басқасының бәрі. Керісінше, аталған өрістерді ғана `Pick` алады. Қайсысы қашан керек:

| Жазу | Не шығады |
|---|---|
| `Partial<Robot>` | бәрі міндетті емес: өзгеріске |
| `Omit<Robot, "id">` | `id` өрісінсіз: жаңа жазбаға |
| `Pick<Robot, "name" | "eyes">` | осы екеуі ғана: тізімдегі карточкаға |
| `Readonly<Robot>` | бәрі тек оқылады: көрсететін функцияға |

Төртеуі де `Robot` типіне байланып тұр. Оған бір өріс қоссаң, ескірген жерлердің тізімін TypeScript өзі береді.

Бірақ тип қиылғанымен, объект қиылмайды. `const card: Pick<Robot, "name"> = robot;` деп жазсаң, `card` ішінде `id` де, `eyes` те жүреді, тек TypeScript оларды көрсетпейді. Шынымен алып тастау керек болса, жаңа объект құр.

:::warn
`Omit<Robot, "idd">` деп жаңсақ жазу. `Pick` жоқ өрістің атын қабылдамайды, ал `Omit` үндемейді, `id` өрісі орнында қала береді. Хабар басқа жерден шығады: `build` шақырылған жолда `id` жетіспейді деп айтады. Ондайда алдымен `Omit` ішіндегі атты тексер.
:::

## Әр күйге бір мән {#record}

Шеберхананың тақтасында әр роботтың күйі адамға түсінікті сөзбен тұруы керек.

:::live labels
@ note: `Status` типіне `| "broken"` күйін қос. Хабар қай жолдан шықты? Жетіспейтін жазуды өзің ойлап тап.
=== main.ts
type Status = "waiting" | "building" | "ready";

const labels: Record<Status, string> = {
  waiting: "Кезекте тұр",
  building: "Жиналып жатыр",
  ready: "Алып кетуге болады",
};

const robots: { name: string; status: Status }[] = [
  { name: "Темір", status: "ready" },
  { name: "Болат", status: "building" },
];

for (const robot of robots) {
  console.log(`${robot.name}: ${labels[robot.status]}`);
}
:::

`Record<Status, string>` - әр күйге бір мәтін сақтайтын объектінің типі. Күйдің бірі ұмытылса да, артық кілт қосылса да, қате шығады.

[Union сабағында](week-34.html) ұмытылған күйді `switch` ішіндегі `never` тапқан еді. Әр күйде әртүрлі әрекет болса, сол ыңғайлы. Әр күйге бір ғана мән керек болса, `Record` әлдеқайда қысқа.

Кілті белгілі сөздер емес, кез келген мәтін болса, көмегі азаяды:

:::predict stock
@ q: Қоймада `gear` бар, ал кодта `gears` деп жазылған. Консольге не шығады?
=== main.ts
const stock: Record<string, number> = { bolt: 120, gear: 8 };

console.log(stock.gears);
console.log(stock.gears + 2);
=== options
*! undefined\nNaN
* 0\n2
* undefined\n2
* TS2551 Property 'gears' does not exist on type 'Record<string, number>'.
=== why
`Record<string, number>` «кілті кез келген мәтін болуы мүмкін» дейді, сондықтан `gears` те рұқсат етілген кілт, типі - `number`. Ал объектіде ондай кілт жоқ, `undefined + 2` - `NaN`. Мұның шешімі бесінші бөлімде.
:::

## Мәннен тип алу {#const}

Роботтың көңіл күйлері кодта бір-ақ жерде, `MOODS` тізімінде тұр. Батырмалар да, тип те содан шығады.

:::live moods
@ kind: ts
@ view: page
@ note: `MOODS` тізіміне `"ашулы"` деп қос. Батырма да шықты, енді соңғы жолда `setMood("ашулы")` деп жазуға да болады.
=== main.ts
import { face, onClick } from "./robot.js";

const MOODS = ["қуанышты", "таңғалған", "ұйқылы"] as const;
type Mood = (typeof MOODS)[number];

function setMood(mood: Mood): void {
  face(mood);
}

for (const mood of MOODS) {
  onClick(mood, () => setMood(mood));
}

setMood("қуанышты");
=== robot.js
// Дайын файл: роботтың көңіл күйін ауыстырады және батырма қосады
const root = document.querySelector("#robot");

export function face(mood) {
  root.dataset.mood = mood;
  root.querySelector(".head").ariaLabel = `Робот, көңіл күйі: ${mood}`;
  root.querySelector("figcaption").textContent = mood;
}

export function onClick(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", action);
  document.querySelector("#buttons").append(button);
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<figure id="robot">
  <div class="head" role="img">
    <div class="eyes"><i></i><i></i></div>
    <div class="mouth"></div>
  </div>
  <figcaption></figcaption>
</figure>
<div id="buttons"></div>
=== style.css
body { font-family: system-ui, sans-serif; }
#robot { width: 176px; margin: 10px 0 14px; }
.head { display: grid; gap: 16px; align-content: center; justify-items: center; }
.head { height: 126px; border-radius: 28px; background: #1d4e6b; }
.eyes { display: flex; gap: 14px; }
.eyes i { box-sizing: border-box; width: 30px; height: 30px; border: 9px solid #fff; }
.eyes i { border-radius: 50%; background: #222; }
.mouth { width: 54px; height: 8px; border-radius: 4px; background: #fff; }
[data-mood="қуанышты"] .mouth { height: 24px; border-radius: 0 0 27px 27px; }
[data-mood="таңғалған"] .mouth { width: 26px; height: 26px; border-radius: 50%; }
[data-mood="таңғалған"] .eyes i { scale: 1.25; }
[data-mood="ұйқылы"] .eyes i { height: 8px; border: 0; border-radius: 4px; background: #fff; }
[data-mood="ашулы"] .mouth { height: 20px; border-radius: 27px 27px 0 0; }
[data-mood="ашулы"] .eyes i:first-child { clip-path: polygon(0 0, 100% 45%, 100% 100%, 0 100%); }
[data-mood="ашулы"] .eyes i:last-child { clip-path: polygon(0 45%, 100% 0, 100% 100%, 0 100%); }
figcaption { margin-top: 8px; font-size: 1.1rem; font-weight: 700; text-align: center; }
#buttons { display: flex; flex-wrap: wrap; gap: 8px; }
button { min-height: 44px; padding: 0 16px; font: inherit; }
:::

Сөзді бір жерге қостың, ол екі жерде пайда болды. `type Mood` жолын бөлшектеп оқиық:

| Жазу | Типі |
|---|---|
| `typeof MOODS`, соңында `as const` жоқ | `string[]` |
| `typeof MOODS`, соңында `as const` бар | `readonly ["қуанышты", "таңғалған", "ұйқылы"]` |
| `(typeof MOODS)[number]` | `"қуанышты" | "таңғалған" | "ұйқылы"` |

`as const` - **тұрақты етіп бекіту** (const assertion): «бұл тізім өзгермейді, әр сөзін дәл сол қалпында есте сақта». Типтің ішіндегі `typeof` JavaScript-тегі `typeof` сияқты мәтін бермейді, ол - **мәннің типін алу** (type query). Соңындағы `[number]` «кез келген нөмірдегі элементтің типі» дегенді білдіреді.

Объект пен функциядан да тип алуға болады:

```ts
const COLORS = { green: "#2f6b3a", wine: "#7c1d2e" };
type ColorName = keyof typeof COLORS;      // "green" | "wine"

type Built = ReturnType<typeof build>;     // build не қайтарса, сол: Robot
```

:::predict xxl
@ q: `SIZES` тізімінде `"XXL"` жоқ. Консольдің басына не шығады?
=== main.ts
const SIZES = ["S", "M", "L"];
type Size = (typeof SIZES)[number];

const mine: Size = "XXL";
console.log(mine);
=== options
* TS2322 Type '"XXL"' is not assignable to type '"S" | "M" | "L"'.
* TS2322 Type '"XXL"' is not assignable to type 'string[]'.
*! XXL
* undefined
=== why
Тізімнің соңында `as const` жоқ, сондықтан оның типі - `string[]`, ал `Size` - кәдімгі `string`. Тип бар сияқты көрінеді, бірақ кез келген сөзді өткізеді. `as const` қоссаң, бірінші нұсқадағы хабар шығады.
:::

## Тексер, бірақ аттарын жоғалтпа {#satisfies}

Түстердің объектісінде әр мән мәтін болуы керек. Соны талап еткіміз келіп, айнымалының типін жаздық. Енді роботтың түсі шықпай қалды:

:::live colors
@ note: `: Record<string, string>` бөлігін өшір де, соңғы `}` жақшадан кейін ` satisfies Record<string, string>` деп жаз. Енді TypeScript жаңсақ атты көрсете ме?
=== main.ts
const colors: Record<string, string> = {
  green: "#2f6b3a",
  wine: "#7c1d2e",
  sand: "#c99a2e",
};

console.log(`Роботтың түсі: ${colors.wnie}`);
:::

Қос нүктеден кейінгі тип айнымалыға дәл сол қалпында беріледі: «кілті кез келген мәтін». Содан кейін TypeScript объектіде қандай аттар тұрғанын ұмытады. `satisfies` - **сай екенін тексеру** (satisfies operator): мәндер талапқа сай ма деп сұрайды да, айнымалыда өзінің дәл типін қалдырады.

| Жазу | Мәні сан болып кетсе | `colors.wnie` |
|---|---|---|
| `const colors: Record<string, string> = …` | қате | үндемейді |
| `const colors = …` | үндемейді | қате |
| `const colors = … satisfies Record<string, string>` | қате | қате |

Union сабағында ұмытылған күйді `const rest: never = order;` жолы ұстаған еді. Енді оны `order satisfies never;` деп қысқартасың: артық айнымалы керек емес, ал хабар бәрібір шығады.

## Дайын типтің іші {#mapped}

Тапсырыс формасы. Қате болса, ол өз өрісінің астына шығады, демек қателердің де аттары форманыкіндей болуы керек.

:::live form
@ kind: ts
@ view: page
@ note: Форманы осы күйінде жібер, сосын дұрыс толтырып, роботты жина. Соңында кодтағы `errors.eyes` орнына `errors.eye` деп жаз.
=== main.ts
import { onOrder } from "./form.js";

type NewRobot = { name: string; eyes: number };
type Errors<Form> = { [Key in keyof Form]?: string };

function check(robot: NewRobot): Errors<NewRobot> {
  const errors: Errors<NewRobot> = {};
  if (robot.name === "") errors.name = "Роботтың атын жаз";
  if (robot.eyes < 1 || robot.eyes > 5) errors.eyes = "Көзі 1 мен 5 арасында болсын";
  return errors;
}

onOrder(check);
=== form.js
// Дайын файл: форманы check() функциясына береді, қатесін өрістің астына жазады не роботты салады
const form = document.querySelector("form");
const head = document.querySelector(".head");
const caption = document.querySelector("figcaption");

form.addEventListener("input", () => {
  head.hidden = true;
  caption.textContent = "";
});

export function onOrder(check) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const robot = { name: data.get("name").trim(), eyes: Number(data.get("eyes")) };
    const errors = check(robot);

    for (const name of ["name", "eyes"]) {
      document.querySelector(`#${name}`).ariaInvalid = String(name in errors);
      document.querySelector(`#${name}-error`).textContent = errors[name] ?? "";
    }
    if (Object.keys(errors).length > 0) return;

    const eyes = Array.from({ length: robot.eyes }, () => document.createElement("i"));
    head.querySelector(".eyes").replaceChildren(...eyes);
    head.ariaLabel = `Робот, көзі: ${robot.eyes}`;
    head.hidden = false;
    caption.textContent = `${robot.name} дайын`;
  });
}
=== index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="main.ts"></script>
<form novalidate>
  <label for="name">Роботтың аты</label>
  <input id="name" name="name" autocomplete="off" aria-describedby="name-error">
  <p class="error" id="name-error"></p>
  <label for="eyes">Неше көзі болсын?</label>
  <input id="eyes" name="eyes" type="number" value="7" aria-describedby="eyes-error">
  <p class="error" id="eyes-error"></p>
  <button type="submit">Жинау</button>
</form>
<figure id="robot">
  <div class="head" role="img" hidden><div class="eyes"></div><div class="mouth"></div></div>
  <figcaption role="status"></figcaption>
</figure>
=== style.css
body { display: flex; flex-wrap: wrap; gap: 28px; font-family: system-ui, sans-serif; }
label { display: block; margin-bottom: 4px; font-weight: 700; }
input { box-sizing: border-box; width: 220px; min-height: 44px; padding: 0 10px; font: inherit; }
input[aria-invalid="true"] { border: 2px solid #b3261e; }
.error { min-height: 1.3em; margin: 4px 0 10px; color: #b3261e; font-size: 0.9rem; }
button { min-height: 44px; padding: 0 18px; font: inherit; }
#robot { min-width: 176px; margin: 8px 0 0; }
.head { display: grid; gap: 16px; align-content: center; justify-items: center; }
.head { height: 118px; padding: 0 16px; border-radius: 28px; background: #7c1d2e; }
.head[hidden] { display: none; }
.eyes { display: flex; gap: 9px; }
.eyes i { box-sizing: border-box; width: 27px; height: 27px; border: 8px solid #fff; }
.eyes i { border-radius: 50%; background: #222; }
.mouth { width: 54px; height: 8px; border-radius: 4px; background: #fff; }
figcaption { margin-top: 8px; font-weight: 700; text-align: center; }
:::

`Errors` типінің ішін цикл сияқты оқы: «`Form` өрістерінің әр атын ал да, сол атпен жаңа өріс жаса».

| Бөлігі | Мағынасы |
|---|---|
| `[Key in keyof Form]` | өріс аттарын бір-бірлеп алады |
| `?` | жаңа өріс міндетті емес |
| `: string` | жаңа өрістің типі |

Мұндай жазуды **тип түрлендіргіші** (mapped type) дейді. Енді `Partial` қалай жасалғанын да оқи аласың. TypeScript-тің өз файлында ол дәл осындай, тек аттары бір әріптен тұрады:

```ts
type Partial<T> = {
  [P in keyof T]?: T[P];
};
```

`T[P]` - өрістің бұрынғы типі, оны [generics сабағында](week-35.html) көрдің. Демек `Partial` әр өрістің типін сақтап, артына тек `?` қояды. Дайын типтердің ешқандай құпиясы жоқ, оларды өзің де жаза алар едің.

:::deep Типті қолмен қайта жазған дұрыс жағдай
Екі тип бүгін кездейсоқ ұқсас болуы мүмкін: оқушының профилі мен кітапханадағы оқырман карточкасы. Екіншісін біріншісінен `Pick` арқылы алсаң, профильге тиген өзгеріс карточканы да бұзады.

Өзіңнен сұра: бірі өзгерсе, екіншісі де міндетті түрде өзгеруі керек пе? Керек болса, типтен тип жаса. Керек болмаса, екеуін бөлек жаз. Дайын типтер үсті-үстіне жиналып, бір қарағанда оқылмайтын болса да, типті қолмен жазған дұрыс.
:::

:::task edit
@ level: 1
@ title: Кітаптың бір мәліметін түзету
=== text
Кітапханашы кітаптың бір-екі мәліметін ғана түзетеді: біреу алып кетті, бет саны қате жазылған. `edit(book, changes)` функциясын аяқта:

- екінші аргументте өзгерген өрістер ғана болады;
- кітапта жоқ өрісті және типі сай емес мәнді TypeScript өткізбейді;
- нәтижесі - өзгерістер енгізілген жаңа объект, `book` сол күйі қалады.
=== start main.ts
type Book = { title: string; author: string; pages: number; taken: boolean };

function edit(book: Book, changes: Book): Book {
  // осы жерге жаз
  return book;
}

const atlas: Book = {
  title: "Құстар атласы",
  author: "Сәуле Оспан",
  pages: 184,
  taken: false,
};

console.log(edit(atlas, { taken: true }));
=== ref main.ts
type Book = { title: string; author: string; pages: number; taken: boolean };

function edit(book: Book, changes: Partial<Book>): Book {
  return { ...book, ...changes };
}

const atlas: Book = {
  title: "Құстар атласы",
  author: "Сәуле Оспан",
  pages: 184,
  taken: false,
};

console.log(edit(atlas, { taken: true }));
=== types
// Бір өріс берсе де жарайды
edit(atlas, { taken: true });
// Екі өріс берсе де жарайды
edit(atlas, { pages: 190, title: "Дала құстары" });
// Кітапта жоқ өріс қате болып шығуы керек
// @ts-expect-error
edit(atlas, { page: 190 });
// Бет саны мәтін болса, қате шығуы керек
// @ts-expect-error
edit(atlas, { pages: "190" });
// Нәтижесі бүтін кітап болуы керек
const aoBook: Book = edit(atlas, {});
=== tests
- Бір өріс өзгереді, қалғаны орнында :: eq(edit(atlas, { taken: true }), { title: "Құстар атласы", author: "Сәуле Оспан", pages: 184, taken: true })
- Екі өріс бірден өзгереді :: eq(edit(atlas, { pages: 190, title: "Дала құстары" }), { title: "Дала құстары", author: "Сәуле Оспан", pages: 190, taken: false })
- Бастапқы кітап өзгермейді :: { edit(atlas, { pages: 1 }); return atlas.pages === 184; }
- Нәтижесі - жаңа объект :: edit(atlas, {}) !== atlas || "Функция сол объектінің өзін қайтарды, жаңасын құр"
=== hints
- Екінші параметрдің типі `Book` емес, оның барлық өрісі міндетті емес көшірмесі болуы керек.
- Ондай дайын тип - `Partial<Book>`. Жаңа объектіні жаю арқылы құр.
- `return { ...book, ...changes };` соңғы тұрған `changes` бұрынғы мәндердің үстіне жазылады.
=== after
Жаю реті маңызды: `{ ...changes, ...book }` деп жазсаң, өзгерістердің үстіне ескі мәндер түсіп, ештеңе өзгермес еді. TypeScript мұны көрсетпейді: екі нұсқаның да типі дұрыс.
:::

:::task hours
@ level: 1
@ type: fix
@ title: Есіктегі undefined
=== text
Кітапхананың есігіндегі жазуды бағдарлама шығарады. Жексенбіде онда «жк: undefined» деп тұр, ал TypeScript үндемейді: `hours` типі кез келген кілтке рұқсат береді.

1. `hours` типін `Record` арқылы қайта жаз: `Day` типіндегі әр күннің жазуы міндетті болсын.
2. TypeScript қай күн жетіспейтінін айтады. Сол күнге `Демалыс` деген мән қос.
=== start main.ts
type Day = "дс" | "сс" | "ср" | "бс" | "жм" | "сн" | "жк";

const hours: { [day: string]: string } = {
  дс: "9:00-18:00",
  сс: "9:00-18:00",
  ср: "9:00-18:00",
  бс: "9:00-18:00",
  жм: "9:00-17:00",
  сн: "10:00-15:00",
};

function sign(day: Day): string {
  return `${day}: ${hours[day]}`;
}

console.log(sign("сн"));
console.log(sign("жк"));
=== ref main.ts
type Day = "дс" | "сс" | "ср" | "бс" | "жм" | "сн" | "жк";

const hours: Record<Day, string> = {
  дс: "9:00-18:00",
  сс: "9:00-18:00",
  ср: "9:00-18:00",
  бс: "9:00-18:00",
  жм: "9:00-17:00",
  сн: "10:00-15:00",
  жк: "Демалыс",
};

function sign(day: Day): string {
  return `${day}: ${hours[day]}`;
}

console.log(sign("сн"));
console.log(sign("жк"));
=== types
// hours - әр күнге бір мәтін: Record<Day, string>
type AoHours = Expect<Equal<typeof hours, Record<Day, string>>>;
=== tests
- Жексенбінің жазуы бар :: sign("жк") === "жк: Демалыс"
- Қалған күндер өзгермеген :: eq(["дс", "сс", "ср", "бс", "жм", "сн"].map(sign), ["дс: 9:00-18:00", "сс: 9:00-18:00", "ср: 9:00-18:00", "бс: 9:00-18:00", "жм: 9:00-17:00", "сн: 10:00-15:00"])
=== hints
- `Record` екі нәрсе сұрайды: кілттерінің типі және мәндерінің типі.
- Кілттері - `Day`, мәндері - мәтін: `Record<Day, string>`. Оны `{ [day: string]: string }` орнына қой.
- Енді хабар `'жк' is missing` дейді. Объектінің соңына `жк: "Демалыс",` деп қос.
=== after
Қатені есіктегі оқырман емес, TypeScript бірінші көрді. Енді `Day` типіне мереке күнін қоссаң да, жазуын ұмытып кете алмайсың.
:::

:::task events
@ level: 2
@ title: Жаңа іс-шараның нөмірі
=== text
Мектеп күнтізбесіне жаңа іс-шара қосылады. Адам атауын, күнін және орын санын жазады, ал нөмірін бағдарлама өзі береді. `addEvent(events, data)` функциясын аяқта:

- `data` типін қолмен көшірме, `SchoolEvent` типінен дайын тип арқылы жаса: онда `id` болмайды, қалғаны міндетті;
- жаңа нөмір - тізімдегі ең үлкен `id` мәнінен 1-ге артық, тізім бос болса, 1;
- нәтижесі - жаңа массив, іс-шара соңына қосылады, `events` өзгермейді.
=== start main.ts
type SchoolEvent = { id: number; title: string; date: string; places: number };

function addEvent(events: SchoolEvent[], data: SchoolEvent): SchoolEvent[] {
  // осы жерге жаз
  return events;
}

const events: SchoolEvent[] = [
  { id: 7, title: "Робот сайысы", date: "2026-05-16", places: 24 },
  { id: 4, title: "Кітап апталығы", date: "2026-04-20", places: 60 },
];

console.log(addEvent(events, { title: "Жорық", date: "2026-06-03", places: 15 }));
=== ref main.ts
type SchoolEvent = { id: number; title: string; date: string; places: number };

function addEvent(events: SchoolEvent[], data: Omit<SchoolEvent, "id">): SchoolEvent[] {
  const id = Math.max(0, ...events.map((event) => event.id)) + 1;
  return [...events, { id, ...data }];
}

const events: SchoolEvent[] = [
  { id: 7, title: "Робот сайысы", date: "2026-05-16", places: 24 },
  { id: 4, title: "Кітап апталығы", date: "2026-04-20", places: 60 },
];

console.log(addEvent(events, { title: "Жорық", date: "2026-06-03", places: 15 }));
=== types
// id берілмейді, қалған үшеуі беріледі
addEvent(events, { title: "Жорық", date: "2026-06-03", places: 15 });
// id берілсе, қате болып шығуы керек
// @ts-expect-error
addEvent(events, { id: 9, title: "Жорық", date: "2026-06-03", places: 15 });
// Орын саны ұмытылса, қате болып шығуы керек
// @ts-expect-error
addEvent(events, { title: "Жорық", date: "2026-06-03" });
=== tests
- Нөмірі ең үлкенінен бір артық :: eq(addEvent(events, { title: "Жорық", date: "2026-06-03", places: 15 }).at(-1), { id: 8, title: "Жорық", date: "2026-06-03", places: 15 })
- Бұрынғылары орнында :: eq(addEvent(events, { title: "Жорық", date: "2026-06-03", places: 15 }).map((x) => x.id), [7, 4, 8])
- Бос тізімде нөмір 1-ден басталады :: eq(addEvent([], { title: "Концерт", date: "2026-03-07", places: 90 }), [{ id: 1, title: "Концерт", date: "2026-03-07", places: 90 }])
- Берілген массив өзгермейді :: { addEvent(events, { title: "Жорық", date: "2026-06-03", places: 15 }); return events.length === 2; }
- `data` типі `SchoolEvent` типінен жасалған :: uses(/\b(?:Omit|Pick)\s*<\s*SchoolEvent/) || "Өрістерді қолмен көшірме: SchoolEvent типінен id өрісін алып тастайтын дайын тип бар"
=== hints
- Дайын типтердің қайсысы бір өрісті ғана алып тастайды? Сабақтағы `NewRobot` жолын қара.
- `Omit<SchoolEvent, "id">`. Ең үлкен нөмірді `Math.max(0, ...events.map((event) => event.id))` табады, басындағы 0 бос тізімге керек.
- Соңғы жолы: `return [...events, { id, ...data }];`, мұндағы `id` - ең үлкен нөмірден 1-ге артық сан.
=== after
Ертең `SchoolEvent` типіне `teacher` өрісі қосылса, `data` типі де өзі өзгереді, ал ұмытылған шақыруларды TypeScript көрсетеді. Қолмен көшірілген тип болса, ескі күйінде қала берер еді.
:::

:::task sizes
@ level: 2
@ type: fix
@ title: Жоқ өлшем себетке түсті
=== text
Себетте екі киім бар, ал есепте біреуі ғана шығады. Екіншісінің өлшемі жаңсақ жазылған, бірақ `Size` типі оны өткізіп жіберді.

1. `SIZES` жолын түзет: `Size` типі тек тізімдегі төрт өлшемге рұқсат берсін. Өлшемдерді типке қолмен көшірме.
2. TypeScript көрсеткен қатені түзет: сатып алушы күртені `XL` өлшемімен сұраған.

Дұрысталған код мынаны шығарады:

```text
S: 0
M: 1
L: 0
XL: 1
```
=== start main.ts
const SIZES = ["S", "M", "L", "XL"];
type Size = (typeof SIZES)[number];

const cart: { name: string; size: Size }[] = [
  { name: "Жейде", size: "M" },
  { name: "Күрте", size: "LX" },
];

for (const size of SIZES) {
  const count = cart.filter((item) => item.size === size).length;
  console.log(`${size}: ${count}`);
}
=== ref main.ts
const SIZES = ["S", "M", "L", "XL"] as const;
type Size = (typeof SIZES)[number];

const cart: { name: string; size: Size }[] = [
  { name: "Жейде", size: "M" },
  { name: "Күрте", size: "XL" },
];

for (const size of SIZES) {
  const count = cart.filter((item) => item.size === size).length;
  console.log(`${size}: ${count}`);
}
=== types
// Size тек төрт өлшемнен тұруы керек
type AoSize = Expect<Equal<Size, "S" | "M" | "L" | "XL">>;
=== tests
- Төрт жол да дұрыс :: eq(logs, ["S: 0", "M: 1", "L: 0", "XL: 1"])
- `Size` типі `SIZES` тізімінен шығады :: uses(/typeof\s+SIZES/) || "Size типі SIZES тізімінен шығуы керек: typeof SIZES бөлігін қайтар"
=== hints
- Меңзерді `Size` сөзіне апар. Қазір оның типі не? Тізімдегі мәндер неге дәл сақталмады?
- Массивтің соңына екі сөз қосылады. Сабақтағы `MOODS` жолын қара.
- `const SIZES = ["S", "M", "L", "XL"] as const;`. Сосын TypeScript күртенің `"LX"` өлшемін көрсетеді.
=== after
Бұрын `Size` деген ат бар еді, бірақ оның артында жай `string` тұрған. Типтің аты ештеңеге кепіл емес: меңзерді үстіне апарып, ішінде не тұрғанын қара.
:::

:::task profile
@ level: 2
@ title: Телефон нөмірі сыртқа шықпасын
=== text
Ойын сайтындағы профильді кез келген адам аша алады. Онда лақап ат пен қала ғана көрінуі керек, ал телефон мен пошта ешкімге жіберілмейді. Қазір бәрі бірге кетіп жатыр.

`publicProfile(user)` функциясын түзет:

- нәтиженің типін `User` типінен `Pick` арқылы ал: тек `nick` пен `city`;
- қайтатын объектінің өзінде де осы екі өріс қана болсын, өйткені ол JSON болып желіге шығады;
- берілген `user` объектісі өзгермейді.
=== start main.ts
type User = { id: number; nick: string; city: string; phone: string; email: string };

function publicProfile(user: User): User {
  return user;
}

const user: User = {
  id: 52,
  nick: "aru_dombyra",
  city: "Тараз",
  phone: "+7 700 000 00 00",
  email: "aru@example.com",
};

console.log(JSON.stringify(publicProfile(user)));
=== ref main.ts
type User = { id: number; nick: string; city: string; phone: string; email: string };

function publicProfile(user: User): Pick<User, "nick" | "city"> {
  return { nick: user.nick, city: user.city };
}

const user: User = {
  id: 52,
  nick: "aru_dombyra",
  city: "Тараз",
  phone: "+7 700 000 00 00",
  email: "aru@example.com",
};

console.log(JSON.stringify(publicProfile(user)));
=== types
// Нәтиженің типінде nick пен city ғана болуы керек
type AoProfile = Expect<Equal<ReturnType<typeof publicProfile>, Pick<User, "nick" | "city">>>;
// Нәтиже арқылы телефонға жету қате болып шығуы керек
// @ts-expect-error
publicProfile(user).phone;
=== tests
- Лақап ат пен қала бар :: { const p = publicProfile(user); return eq([p.nick, p.city], ["aru_dombyra", "Тараз"]); }
- Желіге артық өріс кетпейді :: { const s = Object.keys(JSON.parse(JSON.stringify(publicProfile(user)))).filter((k) => k !== "nick" && k !== "city"); return !s.length || `JSON ішінде әлі бар: ${s.join(", ")}. Тип оларды жасырады, бірақ объектіден өшірмейді`; }
- Берілген объект өзгермейді :: eq(user, { id: 52, nick: "aru_dombyra", city: "Тараз", phone: "+7 700 000 00 00", email: "aru@example.com" })
=== hints
- Екі бөлек жұмыс бар: типті қию және объектінің өзінде керек өрістерді ғана қалдыру.
- Тип - `Pick<User, "nick" | "city">`. `return user;` деп қалдырсаң, TypeScript қарсы болмайды, бірақ телефон бәрібір кетеді.
- Жаңа объект құр: `return { nick: user.nick, city: user.city };`.
=== after
Мұнда типке ғана сенуге болмайды. Тип саған не көрінетінін айтады, ал желіге объектінің өзі кетеді. Құпия дерегі бар объектіден керек өрістерді әрдайым атап-атап көшір.
:::

:::task menu
@ level: 2
@ type: fix
@ title: Асханада NaN теңге
=== text
Асхананың кассасы шай, екі самса және көже үшін «NaN теңге» деп тұр. Тағамның бірінің аты кодта қате жазылған, бірақ `prices` типі, `Record<string, number>`, кез келген атқа рұқсат береді.

1. Айнымалының жанындағы типтің орнына `satisfies` қолдан: бағалардың сан екені бұрынғыдай тексерілсін, ал тізімде жоқ тағамның аты қате болып шықсын.
2. TypeScript көрсеткен жерді түзет.

Консольге `Төлейтін сома: 1750 теңге` шығуы керек.
=== start main.ts
const prices: Record<string, number> = {
  tea: 150,
  samsa: 450,
  soup: 700,
};

const total = prices.tea + prices.samsa * 2 + prices.sup;
console.log(`Төлейтін сома: ${total} теңге`);
=== ref main.ts
const prices = {
  tea: 150,
  samsa: 450,
  soup: 700,
} satisfies Record<string, number>;

const total = prices.tea + prices.samsa * 2 + prices.soup;
console.log(`Төлейтін сома: ${total} теңге`);
=== types
// Үш тағамның аты белгілі болуы керек
type AoFood = Expect<Equal<keyof typeof prices, "tea" | "samsa" | "soup">>;
// Тізімде жоқ тағам қате болып шығуы керек
// @ts-expect-error
prices.pizza;
// Бағасы сан болуы керек
const aoTea: number = prices.tea;
=== tests
- Сома дұрыс :: logs.at(-1) === "Төлейтін сома: 1750 теңге"
- Бағалар `satisfies` арқылы тексеріледі :: uses(/\bsatisfies\s+(?:Record|\{)/) || "Типті өшіре салу жеткіліксіз: бағасы мәтін болып кетсе, ешкім байқамайды. Объектінің соңына satisfies Record<string, number> жаз"
=== hints
- Қос нүктелі тип айнымалының атынан кейін тұрады, `satisfies` - объектінің соңғы жақшасынан кейін.
- `: Record<string, number>` бөлігін айнымалының жанынан алып, `}` жақшасынан кейін `satisfies Record<string, number>` деп жаз.
- Енді TypeScript `sup` деген өріс жоқ екенін айтады. Дұрысы - `soup`.
=== after
Типті жай өшіріп тастасаң да, `sup` көрінер еді. Бірақ онда біреу `tea: "150"` деп жазса, ешкім байқамас еді. `satisfies` екі қатені де ұстайды.
:::

:::task rules
@ level: 3
@ title: Лагерьге тіркелу ережелері
@ kind: ts
@ view: page
@ height: 400
=== text
Лагерьге тіркелу формасын `validate` функциясы тексереді. Оның коды дайын: әр өрістің ережесін шақырып, хабары бар өрістерді жинайды. Бірақ `Errors` пен `Rules` типтері әлі жоқ, орнында `any` тұр, сондықтан екі ереже ұмытылғанын ешкім байқамады.

`validate` ішіндегі қызыл сызыққа тиіспе: типтер дұрыс жазылса, ол өзі жоғалады.

1. `Errors<Form>` - `Form` өрістерімен аттас, міндетті емес мәтін өрістері.
2. `Rules<Form>` - `Form` өрістерінің әрқайсысына бір функция. Ол сол өрістің мәнін өз типімен алып, мәтін қайтарады. Бәрі міндетті.
3. `campRules` ережелерін жаз. Мән дұрыс болса, ереже бос мәтін қайтарады, әйтпесе:

| Өріс | Қашан қате | Хабары |
|---|---|---|
| `name` | шетіндегі бос орын саналмағанда 2 таңбадан қысқа | `Атыңды жаз` |
| `age` | 12-ден кіші не 17-ден үлкен | `Лагерь 12-17 жасқа арналған` |
| `agree` | `false` | `Ережемен келісу керек` |
=== start rules.ts
export type Camp = { name: string; age: number; agree: boolean };

export type Errors<Form> = any;
export type Rules<Form> = any;

export function validate<Form>(form: Form, rules: Rules<Form>): Errors<Form> {
  const errors: Errors<Form> = {};
  // for...in объектінің өріс аттарын бір-бірлеп береді
  for (const key in rules) {
    const message = rules[key](form[key]);
    if (message !== "") errors[key] = message;
  }
  return errors;
}

export const campRules: Rules<Camp> = {
  name: (value) => "",
};
=== ref rules.ts
export type Camp = { name: string; age: number; agree: boolean };

export type Errors<Form> = { [Key in keyof Form]?: string };
export type Rules<Form> = { [Key in keyof Form]: (value: Form[Key]) => string };

export function validate<Form>(form: Form, rules: Rules<Form>): Errors<Form> {
  const errors: Errors<Form> = {};
  // for...in объектінің өріс аттарын бір-бірлеп береді
  for (const key in rules) {
    const message = rules[key](form[key]);
    if (message !== "") errors[key] = message;
  }
  return errors;
}

export const campRules: Rules<Camp> = {
  name: (value) => (value.trim().length < 2 ? "Атыңды жаз" : ""),
  age: (value) => (value < 12 || value > 17 ? "Лагерь 12-17 жасқа арналған" : ""),
  agree: (value) => (value ? "" : "Ережемен келісу керек"),
};
=== ro show.js
// Дайын файл: форманы оқып, validate() тапқан қателерді өрістердің астына жазады
import { validate, campRules } from "./rules.ts";

const form = document.querySelector("form");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { name, age, agree } = form.elements;
  const camp = { name: name.value, age: Number(age.value), agree: agree.checked };
  const errors = validate(camp, campRules);

  for (const field of ["name", "age", "agree"]) {
    form.elements[field].ariaInvalid = String(field in errors);
    document.querySelector(`#${field}-error`).textContent = errors[field] ?? "";
  }
  const ok = Object.keys(errors).length === 0;
  document.querySelector("#done").textContent = ok ? "Тіркелдің, лагерьде кездескенше!" : "";
});
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="show.js"></script>
<form novalidate>
  <label for="name">Атың</label>
  <input id="name" name="name" autocomplete="off" aria-describedby="name-error">
  <p class="error" id="name-error"></p>
  <label for="age">Жасың</label>
  <input id="age" name="age" type="number" aria-describedby="age-error">
  <p class="error" id="age-error"></p>
  <label class="tick"><input name="agree" type="checkbox" aria-describedby="agree-error">
    Лагерь ережесімен келісемін</label>
  <p class="error" id="agree-error"></p>
  <button type="submit">Тіркелу</button>
  <p id="done" role="status"></p>
</form>
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: block; margin-bottom: 4px; font-weight: 700; }
input:not([type="checkbox"]) { box-sizing: border-box; width: 240px; min-height: 44px; }
input { font: inherit; }
input[aria-invalid="true"] { outline: 2px solid #b3261e; }
.tick { min-height: 32px; font-weight: 400; }
.error { min-height: 1.3em; margin: 4px 0 8px; color: #b3261e; font-size: 0.9rem; }
button { min-height: 44px; padding: 0 18px; font: inherit; }
#done { font-weight: 700; color: #2f6b3a; }
=== types
// Errors - аттас, міндетті емес мәтіндер
type AoErrors = Expect<Equal<Errors<Camp>, { name?: string; age?: string; agree?: string }>>;
// Бір өрістің ережесі ұмытылса, қате болып шығуы керек
// @ts-expect-error
const aoShort: Rules<Camp> = { name: () => "", age: () => "" };
// Ережеге мән өз типімен келуі керек: жас - сан
const aoRules: Rules<{ age: number }> = { age: (value) => value.toFixed(0) };
// Жастың ережесіне сан келеді, сондықтан trim() қате болып шығуы керек
// @ts-expect-error
const aoText: Rules<{ age: number }> = { age: (value) => value.trim() };
// Ереже мәтін қайтаруы керек, сан қайтарса, қате
// @ts-expect-error
const aoNumber: Rules<{ age: number }> = { age: (value) => value };
// Типтер басқа формаға да жарауы керек
type AoOther = Expect<Equal<Errors<{ city: string }>, { city?: string }>>;
=== tests
- Дұрыс толтырылса, қате жоқ :: eq(validate({ name: "Алуа", age: 14, agree: true }, campRules), {})
- Бос орын ат болып саналмайды :: eq(validate({ name: "  А ", age: 14, agree: true }, campRules), { name: "Атыңды жаз" })
- 11 мен 18 жас өтпейді :: eq([11, 18].map((age) => validate({ name: "Алуа", age, agree: true }, campRules).age), ["Лагерь 12-17 жасқа арналған", "Лагерь 12-17 жасқа арналған"])
- 12 мен 17 жас өтеді :: eq([12, 17].map((age) => validate({ name: "Алуа", age, agree: true }, campRules)), [{}, {}])
- Келіспесе, хабар шығады :: eq(validate({ name: "Алуа", age: 14, agree: false }, campRules), { agree: "Ережемен келісу керек" })
- Үш қате бірден шығады :: Object.keys(validate({ name: "", age: 5, agree: false }, campRules)).length === 3
- Беттегі форма да қатені көрсетеді :: { await type($("[name=name]"), "Алуа"); await type($("[name=age]"), "9"); await click($("button")); return eq([text($("#name-error")), text($("#age-error")), text($("#agree-error"))], ["", "Лагерь 12-17 жасқа арналған", "Ережемен келісу керек"]); }
=== hints
- Екі тип те `[Key in keyof Form]` деп басталады. Айырмасы: біріншісінде `?` бар, мәні - мәтін, екіншісінде `?` жоқ, мәні - функция.
- Ереженің типі: `(value: Form[Key]) => string`. `Form[Key]` - сол өрістің өз типі, сондықтан `age` ережесіне сан, `agree` ережесіне логикалық мән келеді.
- `Errors` былай жазылады: `{ [Key in keyof Form]?: string }`. `Rules` ішінде `?` болмайды, `string` орнына ереже функциясының типі тұрады. Жас ережесі: `(value) => (value < 12 || value > 17 ? "…" : "")`.
=== after
`validate` қай форманы тексеріп жатқанын білмейді, бірақ типтері оны біледі. `Camp` ішіне `city` өрісін қоссаң, `campRules` сол сәтте қызарады: ережесі жоқ өріс қалмайды.
:::

:::task settings
@ level: 3
@ title: Оқу бетінің баптаулары
@ kind: ts
@ view: page
@ height: 330
=== text
Оқу бетінің үш баптауы бар. Әдепкі мәндері `DEFAULTS` ішінде, ал оқырман таңдағаны `localStorage` ішінде `settings` кілтімен JSON болып сақталады.

- `Settings` типін қолмен жазба, `DEFAULTS` мәнінен ал.
- `loadSettings()` баптауларды береді. Қоймада ештеңе жоқ болса, бәрі әдепкі болады. Ескі жазбада кейбір өріс болмауы мүмкін, ондай өріс те `DEFAULTS` ішінен алынады. Нәтижесі - әрдайым жаңа объект.
- `setOption(key, value)` бір баптауды ауыстырады, бәрін қоймаға сақтайды және жаңа баптауларды қайтарады. `key` - бар баптаудың аты, `value` - дәл сол баптаудың типі: `setOption("size", "үлкен")` қате болып шығуы керек.
- `DEFAULTS` ешқашан өзгермейді, тіпті біреу `loadSettings()` берген объектіні өзгертсе де.
=== start settings.ts
export const DEFAULTS = { size: 18, dark: false, font: "serif" };

export type Settings = any;

export function loadSettings(): Settings {
  // осы жерге жаз
  return DEFAULTS;
}

export function setOption(key: string, value: unknown): Settings {
  // осы жерге жаз
  return DEFAULTS;
}
=== ref settings.ts
export const DEFAULTS = { size: 18, dark: false, font: "serif" };

export type Settings = typeof DEFAULTS;

export function loadSettings(): Settings {
  const saved = localStorage.getItem("settings");
  if (saved === null) return { ...DEFAULTS };
  return { ...DEFAULTS, ...JSON.parse(saved) };
}

export function setOption<Key extends keyof Settings>(key: Key, value: Settings[Key]): Settings {
  const next = { ...loadSettings(), [key]: value };
  localStorage.setItem("settings", JSON.stringify(next));
  return next;
}
=== ro show.js
// Дайын файл: баптауларды бетке қолданады, өзгерсе, setOption() шақырады
import { loadSettings, setOption } from "./settings.ts";

const form = document.querySelector("form");
const page = document.querySelector("article");

function draw({ size, dark, font }) {
  form.elements.size.value = size;
  form.elements.dark.checked = dark;
  form.elements.font.value = font;
  page.style.fontSize = `${size}px`;
  page.style.fontFamily = font;
  page.classList.toggle("dark", dark);
}

form.addEventListener("input", ({ target }) => {
  const value = target.type === "checkbox" ? target.checked : target.value;
  draw(setOption(target.name, target.type === "range" ? Number(value) : value));
});

draw(loadSettings());
=== ro index.html
<link rel="stylesheet" href="style.css">
<script type="module" src="show.js"></script>
<form>
  <label>Әріп өлшемі <input name="size" type="range" min="14" max="28"></label>
  <label><input name="dark" type="checkbox"> Түнгі режим</label>
  <label>Қаріп
    <select name="font">
      <option value="serif">Кертпешті</option>
      <option value="sans-serif">Кертпешсіз</option>
    </select>
  </label>
</form>
<article>
  <h2>Таңғы жол</h2>
  <p>Ауылдан шыққанда күн әлі көтерілмеген еді. Алда көпір, көпірдің арғы жағында мектеп.</p>
</article>
=== ro style.css
body { font-family: system-ui, sans-serif; }
form { display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; margin-bottom: 14px; }
label { display: inline-flex; gap: 8px; align-items: center; min-height: 44px; }
select { min-height: 40px; font: inherit; }
article { padding: 14px 18px; border-radius: 12px; background: #faf3e6; color: #2b2320; }
article.dark { background: #20242c; color: #f1ead9; }
h2 { margin: 0 0 6px; font-size: 1.25em; }
p { margin: 0; line-height: 1.6; }
=== types
// Settings типі DEFAULTS мәнімен бірдей болуы керек
type AoSettings = Expect<Equal<Settings, { size: number; dark: boolean; font: string }>>;
// Дұрыс жұптар қатесіз өтуі керек
const aoNext: Settings = setOption("size", 22);
// Өлшемге мәтін берілсе, қате болып шығуы керек
// @ts-expect-error
setOption("size", "үлкен");
// Түнгі режимге сан берілсе, қате болып шығуы керек
// @ts-expect-error
setOption("dark", 1);
// Жоқ баптаудың аты қате болып шығуы керек
// @ts-expect-error
setOption("colour", "#ffffff");
=== tests
- Қойма бос болса, әдепкі баптаулар :: { localStorage.clear(); return eq(loadSettings(), { size: 18, dark: false, font: "serif" }); }
- Бір баптау ауысады, қалғаны орнында :: { localStorage.clear(); return eq(setOption("size", 22), { size: 22, dark: false, font: "serif" }); }
- Екі өзгеріс те сақталады :: { localStorage.clear(); setOption("dark", true); setOption("font", "sans-serif"); return eq(loadSettings(), { size: 18, dark: true, font: "sans-serif" }); }
- Қоймада JSON тұр :: { localStorage.clear(); setOption("size", 20); return eq(JSON.parse(localStorage.getItem("settings")), { size: 20, dark: false, font: "serif" }); }
- Ескі жазбада жоқ өріс әдепкіден алынады :: { localStorage.setItem("settings", '{"size":24}'); return eq(loadSettings(), { size: 24, dark: false, font: "serif" }); }
- `setOption` әдепкі мәндерге тимейді :: { localStorage.clear(); setOption("size", 28); return eq(DEFAULTS, { size: 18, dark: false, font: "serif" }); }
- `loadSettings` жаңа объект береді :: { localStorage.clear(); loadSettings().font = "x"; return eq(DEFAULTS, { size: 18, dark: false, font: "serif" }); }
- `Settings` типі `DEFAULTS` мәнінен алынған :: uses(/typeof\s+DEFAULTS/) || "Өрістерді қолмен көшірме: типті DEFAULTS мәнінің өзінен ал"
- Беттегі «Түнгі режим» таңдауы жұмыс істейді :: { localStorage.clear(); await click($("[name=dark]")); return ($("article").classList.contains("dark") && loadSettings().dark === true) || "«Түнгі режим» қосылды, бірақ мақала күңгірт болған жоқ не таңдау сақталмады"; }
=== hints
- `Settings` бір жолда шығады: `typeof` бар мәннің типін береді. `loadSettings` ішінде екі объектіні жай: алдымен әдепкісі, оның үстіне сақталғаны.
- `setOption` generics сабағындағыдай екі нәрсені байланыстырады: `<Key extends keyof Settings>(key: Key, value: Settings[Key])`. Аты айнымалыда тұрған өрісті `[key]: value` деп жазасың.
- `const next = { ...loadSettings(), [key]: value };` деп жаңа баптауларды құр, сосын `localStorage.setItem("settings", JSON.stringify(next))` арқылы сақтап, `next` қайтар. Қойма бос болса, `{ ...DEFAULTS }` көшірмесін бер.
=== after
Жаңа баптау керек болса, `DEFAULTS` ішіне бір жол қосасың, болды: типі де, рұқсат етілген аттары да, әдепкі мәні де сол жерден шығады. Ескі жазбасы бар оқырманда да ештеңе бұзылмайды.
:::

:::quiz
1. `function change(changes: Partial<Robot>)` берілген, `Robot` ішінде `name`, `color`, `eyes` өрістері бар. Қай шақыру қате?
a) `change({})`
b) `change({ eyes: 3 })`
c) `change({ name: "Болат", eyes: 3 })`
d) `change({ eye: 3 })` !
> `Partial` өрістерді міндетті емес қылады, бірақ жаңа атқа рұқсат бермейді. Бос объект те дұрыс: ештеңе өзгермейді.

2. `Lesson` типінде `id` және тағы тоғыз өріс бар. Жаңа сабақ қосқанда `id` әлі белгісіз. Қай тип дәл келеді?
a) `Pick<Lesson, "id">`
b) `Omit<Lesson, "id">` !
c) `Partial<Lesson>`
d) `Readonly<Lesson>`
> `Omit` аталған өрістен басқасын қалдырады, бәрі міндетті болып қалады. `Partial` жарамайды: онда атауы да, уақыты да ұмытылып кетуі мүмкін.

3. Мына кодқа `"late"` күйі қосылды. Не болады?
```ts
type Status = "new" | "done" | "late";

const icons: Record<Status, string> = {
  new: "○",
  done: "●",
};
```
a) TypeScript `late` өрісі жетіспейтінін айтады !
b) Қате тек `icons.late` оқылғанда көрінеді
c) `icons.late` мәні өздігінен бос мәтін болады
d) TypeScript `Status` типін қысқартып тастайды
> `Record<Status, string>` әр күйге мән талап етеді, сондықтан қате объектінің өзінен шығады. Кілті жай `string` болса, екінші нұсқа дұрыс болар еді.

4. `const LEVELS = ["жеңіл", "орташа", "қиын"];` деп жазылған. `(typeof LEVELS)[number]` типі қандай?
a) `"жеңіл" | "орташа" | "қиын"`
b) `string[]`
c) `string` !
d) `number`
> Соңында `as const` жоқ, сондықтан TypeScript массивті `string[]` деп алды, оның элементі - `string`. Бірінші жауап `as const` қосылғанда дұрыс болар еді.

5. `const prices = { tea: 150 } satisfies Record<string, number>;` жолы туралы қайсысы дұрыс?
a) `prices.coffee` оқуға рұқсат, типі - `number`
b) Бағасы сан екені тексеріледі, `prices.coffee` - қате !
c) `satisfies` мәтін бағаны санға айналдырады
d) `prices` объектісін енді өзгертуге болмайды
> `satisfies` талапты тексереді де, айнымалыда дәл `{ tea: number }` типін қалдырады. Бірінші жауап `prices: Record<string, number>` деп жазылғанда дұрыс болар еді. Код орындалғанда `satisfies` болмайды, сондықтан ештеңені түрлендірмейді.

6. Функцияның қайтару типі - `Pick<User, "nick">`, ал ішінде `return user;` тұр. Нәтижені `JSON.stringify` мәтінге айналдырса, онда не болады?
a) Тек `nick`
b) Ештеңе: TypeScript қате береді
c) `nick` бар, қалғаны `null`
d) `user` объектісінің барлық өрісі !
> Тип объектіні қимайды. Артық өрісі бар объект те `Pick<User, "nick">` талабына сай, сондықтан TypeScript үндемейді. Құпия өріс кетпеуі керек болса, жаңа объект құр.

7. `function show(robot: Readonly<Robot>)` деген жазу нені болдырмайды?
a) Функцияның ішінде `robot.eyes = 5` деп жазуды !
b) Функцияға өзгеретін объект беруді
c) Объектінің кейін басқа жерде өзгеруін
d) Функцияны екі рет шақыруды
> Тыйым тек осы ат арқылы жазуға қатысты. Объектінің өзі қатырылмайды: басқа айнымалы арқылы оны бәрібір өзгертуге болады.

8. `Form` типі - `{ city: string; age: number }`. `{ [Key in keyof Form]?: string }` не береді?
a) `{ city: string; age: number }`
b) `{ city?: string; age?: number }`
c) `{ city?: string; age?: string }` !
d) `"city" | "age"`
> Аттары `Form` типінен алынады, ал әр мәннің типі қос нүктеден кейін жазылған `string`. Екінші жауап `Partial<Form>` болар еді: онда мәннің орнында `Form[Key]` тұрады.
:::
