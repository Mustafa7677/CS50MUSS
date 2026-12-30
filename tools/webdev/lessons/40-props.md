---
stage: react
title: Props және композиция
lead: Бір компоненттен түсі, көлемі мен иесі әртүрлі тұтас ауыл шығады. Сабақ соңында деректі компонентке беріп, бетті бірінің ішіне бірі салынған бөлшектерден құрастырасың.
time: 75
goals:
- Компонентке props арқылы мән беру және оны ішінде қолдану
- Мәнді тырнақшаға не жақшаға дұрыс жазып, әдепкі мән қою
- Кез келген мазмұнды `children` арқылы қоршайтын компонент жасау
- Массивтен `map` арқылы карточкалар шығару
- Ата компоненттің дерегін бүлдірмей есептеу
terms:
- props | component properties | Компонентке сырттан берілетін мәндер. Функцияға бір объект болып келеді.
- ата компонент | parent component | Ішінде басқасын қолданып, оған мән беретін компонент.
- бала компонент | child component | Басқасының ішінде тұрып, мәнді содан алатын компонент.
- композиция | composition | Үлкен бөлікті кішілерінен құрау: бірінің ішіне екіншісін салу.
- әдепкі мән | default value | Ештеңе берілмегенде қолданылатын мән, мысалы `size = 150`.
- таза функция | pure function | Сырттағы деректі өзгертпейтін, бірдей аргументке бірдей жауап беретін функция.
recap:
- Атрибуттар бір объектіге жиналып, компонентке props болып келеді: `function Yurt({ owner, size })`.
- Мәтін тырнақшаға, қалған мәннің бәрі жақшаға жазылады. Жалғыз тұрған ат `true` дегенді білдіреді.
- Әдепкі мән қасиет жазылмағанда ғана қойылады, 0 мен бос мәтін сол күйі қалады.
- Тегтің арасындағы мазмұн `children` болып келеді, оның орнын `{children}` көрсетеді.
- Массивтен `map` арқылы компоненттер шығады, әрқайсысына тұрақты `key` беріледі.
- Дерек атадан балаға жүреді. Бала алған мәнін оқиды, бірақ өзгертпейді: `sort` емес, `toSorted`.
---
## Бір компоненттен тұтас ауыл {#aul}

Өткен сабақта киіз үй біреу еді. `Yurt.jsx` ішінде қазір де бір үй ғана сипатталған, ал бетте үшеуі тұр, әрқайсысы өзінше.

:::live aul
@ height: 220
@ note: Әлия апайдың үйіне `color="#1c6236"` қос. Сосын `</main>` жолының алдына өз үйіңді тік: `<Yurt owner="…" size={170} />`.
=== App.jsx
import "./style.css";
import Yurt from "./Yurt.jsx";

export default function App() {
  return (
    <main className="aul">
      <Yurt owner="Ерлан" color="#1d5b79" />
      <Yurt owner="Әлия апай" size={190} />
      <Yurt owner="Дана" color="#5b7a1f" size={120} />
    </main>
  );
}
=== Yurt.jsx
export default function Yurt({ owner, color = "#8a1f3d", size = 150 }) {
  return (
    <figure>
      <svg viewBox="28 20 184 118" width={size} aria-hidden="true">
        <path d="M30 86 Q60 42 100 30 H140 Q180 42 210 86 Z" fill="#efe0c4" />
        <rect x="30" y="86" width="180" height="50" fill="#fbf5e8" />
        <rect x="30" y="82" width="180" height="9" fill={color} />
        <ellipse cx="120" cy="30" rx="22" ry="7" fill={color} />
        <rect x="104" y="96" width="32" height="40" fill={color} />
      </svg>
      <figcaption>{owner}</figcaption>
    </figure>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.aul { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; align-items: end; }
.aul { padding: 24px 16px 12px; border-radius: 14px; }
.aul { background: linear-gradient(#cfe6f2 100px, #a9c48a 100px); }
figure { margin: 0; text-align: center; }
figcaption { font-weight: 600; }
:::

`<Yurt owner="Ерлан" color="#1d5b79" />` деген жолдағы атрибуттарды React бір объектіге жинап, функцияға береді. Шамамен былай шақырады:

```js
Yurt({ owner: "Ерлан", color: "#1d5b79" })
```

Осы объектіні **props** (component properties) дейді. Біз оны жақшаның ішінде бірден [бөлшектеп](week-23.html) алдық, `size = 150` - ештеңе берілмегендегі мәні. Бөлшектемей жазсаң, мағынасы сол күйі қалады:

```jsx
function Yurt(props) {
  return <figcaption>{props.owner}</figcaption>;
}
```

Мән беретін `App` - **ата компонент** (parent component), алатын `Yurt` - **бала компонент** (child component). Дерек атадан балаға қарай ғана жүреді. Бетте қате мән тұрса, оны балаға кім бергенін жоғарыдан іздейсің.

:::warn
Жүйелі жақшаны ұмыту: `function Yurt(owner, color)`. Компонентке бір ғана аргумент келеді, сондықтан `owner` ішінде ат емес, бүкіл объект тұрады, ал `color` бос қалады. Бетке шығарсаң, `Objects are not valid as a React child` деген қате көресің.
:::

## Тырнақша ма, жақша ма {#values}

Асхана мәзірінде салмағы жазылмаған тағамға 250 г қойылады, ал `spicy` біреуінде ғана тұр.

:::live menu
@ height: 225
@ note: Бәлішке `spicy` сөзін қос. Сосын оны `spicy="false"` деп ауыстыр: тағам әлі ащы. Себебін төмендегі кестеден тап.
=== App.jsx
import "./style.css";

function Dish({ name, price, grams = 250, spicy = false }) {
  return (
    <li>
      <b>{name}</b> {spicy ? "(ащы)" : ""}
      <br />
      {grams} г, {price} ₸
    </li>
  );
}

export default function App() {
  return (
    <ul>
      <Dish name="Лағман" price={1400} grams={400} spicy />
      <Dish name="Бәліш" price={900} />
      <Dish name="Балқаймақ" price={650} grams={120} />
    </ul>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
ul { max-width: 320px; margin: 0; padding: 0; list-style: none; }
li { padding: 10px 14px; border-left: 5px solid #a87b2d; margin-bottom: 8px; background: #fffaf0; }
:::

| Жазуы | Компонентке не келеді |
|---|---|
| `name="Лағман"` | мәтін |
| `price={1400}` | сан |
| `spicy` | `true` |
| `spicy={false}` | `false` |
| `spicy="false"` | мәтін, ал бос емес мәтін шартта ақиқатқа тең |
| `tags={["ет", "кеспе"]}` | массив, объектіні де осылай береді |
| мүлде жазылмаса | `undefined`, сонда әдепкі мән қойылады |

Мәтінге тырнақша, қалғанының бәріне жақша керек. Екеуін шатастырсаң, қате хабары шықпайды, тек есеп бұзылады.

:::predict sum
@ height: 90
@ q: Екі сан да тырнақшада берілді. Бетте не көрінеді?
=== App.jsx
function Total({ home, guest }) {
  return <p>Барлығы {home + guest} гол</p>;
}

export default function App() {
  return <Total home="2" guest="1" />;
}
=== options
* Барлығы 3 гол
*! Барлығы 21 гол
* Барлығы NaN гол
* Барлығы home + guest гол
=== why
Тырнақшадағы 2 мен 1 - мәтін, ал `+` мәтіндерді жалғайды. `home={2} guest={1}` деп берсең, 3 шығады. Алу мен көбейту мәтінді санға өзі айналдырады, сондықтан бұл қате көбіне қосуда ғана білінеді.
:::

:::predict tea
@ height: 120
@ q: `sugar` мәнінің әдепкісі - 2. Екі шайда қанша қант бар?
=== App.jsx
function Tea({ sugar = 2 }) {
  return <p>Шай, {sugar} қасық қант</p>;
}

export default function App() {
  return (
    <>
      <Tea sugar={0} />
      <Tea />
    </>
  );
}
=== options
* Екеуінде де 2 қасық
* Екеуінде де 0 қасық
*! Біріншісінде 0, екіншісінде 2 қасық
* Біріншісінде 2, екіншісінде 0 қасық
=== why
Әдепкі мән қасиет жазылмағанда не `undefined` келгенде ғана қойылады. 0 - әдейі берілген мән, оны ештеңе ауыстырмайды. Ал `sugar || 2` деп жазсаң, қантсыз шайға екі қасық салынар еді: `||` үшін 0 - жалғанға тең мән.
:::

## Ішіне не салса да болады {#children}

Екі қораптың жиегі бірдей, іші мүлде бөлек: бірінде абзац, екіншісінде тізім.

:::live frame
@ height: 390
@ note: Бірінші `<Frame>` ішіне `<button type="button">Барамын</button>` қос. Сосын `Frame.jsx` ішінен `{children}` жолын өшір: екі қораптың іші де үнсіз жоғалады.
=== App.jsx
import "./style.css";
import Frame from "./Frame.jsx";

export default function App() {
  return (
    <>
      <Frame title="Тұсаукесер">
        <p>Сенбі күні сағат 15:00-де біздің үйге кел!</p>
      </Frame>
      <Frame title="Дастарқанда не бар">
        <ul>
          <li>Бауырсақ пен қаймақ</li>
          <li>Ыстық қуырдақ</li>
        </ul>
      </Frame>
    </>
  );
}
=== Frame.jsx
export default function Frame({ title, children }) {
  return (
    <section className="frame">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.frame { max-width: 384px; margin: 0 0 14px; padding: 30px 20px; background-color: #fffaf0; }
.frame { background-image: url("oyu.svg"), url("oyu.svg"); background-repeat: repeat-x; }
.frame { background-position: top, bottom; background-size: 48px 24px; }
=== oyu.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 24">
  <rect width="48" height="24" fill="#8a1f3d"/>
  <g fill="none" stroke="#f6dfae" stroke-width="3">
    <path d="M24 24 V13 Q24 4 15 4 Q7 4 7 11 Q7 17 13 17 Q17 17 17 13"/>
    <path d="M24 13 Q24 4 33 4 Q41 4 41 11 Q41 17 35 17 Q31 17 31 13"/>
  </g>
  <path d="M0 24 L5 19 L0 14 Z M48 24 L43 19 L48 14 Z" fill="#f6dfae"/>
</svg>
:::

`<Frame>` пен `</Frame>` арасына жазғаныңның бәрі компонентке `children` деген атпен келеді. `Frame` оның не екенін білмейді, тек қай жерде тұратынын көрсетеді.

Бірінің ішіне бірін салып, үлкен бетті осылай құрауды **композиция** (composition) дейді. Компонентіңде `text`, `list`, `image`, `buttonText` деген қасиеттер көбейе бастаса, көбіне олардың бәрінің орнына бір `children` жетеді.

:::warn
`{children}` жазуды ұмыту. Тегтің арасындағы мазмұн бетке өздігінен шықпайды: компонент оны орналастырмаса, React үндемей тастап кетеді. Бір бөлік жоғалса, алдымен оны қоршап тұрған компонентті аш.
:::

## Ауылды деректен тігу {#data}

Нағыз бетте үйлер кодқа бір-бірлеп жазылмайды, тізімі дерекпен бірге келеді. Массивті элементтерге [таныс](week-22.html) `map` айналдырады.

:::live homes
@ height: 220
@ note: `homes.js` ішіне төртінші үйді қос, `id` қайталанбасын. Сосын `homes.map` орнына `homes.filter((home) => home.size > 130).map` деп жаз.
=== App.jsx
import "./style.css";
import Yurt from "./Yurt.jsx";
import { homes } from "./homes.js";

export default function App() {
  return (
    <main className="aul">
      {homes.map((home) => (
        <Yurt key={home.id} owner={home.owner} color={home.color} size={home.size} />
      ))}
    </main>
  );
}
=== homes.js
export const homes = [
  { id: 1, owner: "Тимур", color: "#1d5b79", size: 140 },
  { id: 2, owner: "Мадина", color: "#8a1f3d", size: 170 },
  { id: 3, owner: "Санжар", color: "#a65f00", size: 120 },
];
=== Yurt.jsx
export default function Yurt({ owner, color = "#8a1f3d", size = 150 }) {
  return (
    <figure>
      <svg viewBox="28 20 184 118" width={size} aria-hidden="true">
        <path d="M30 86 Q60 42 100 30 H140 Q180 42 210 86 Z" fill="#efe0c4" />
        <rect x="30" y="86" width="180" height="50" fill="#fbf5e8" />
        <rect x="30" y="82" width="180" height="9" fill={color} />
        <ellipse cx="120" cy="30" rx="22" ry="7" fill={color} />
        <rect x="104" y="96" width="32" height="40" fill={color} />
      </svg>
      <figcaption>{owner}</figcaption>
    </figure>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.aul { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; align-items: end; }
.aul { padding: 24px 16px 12px; border-radius: 14px; }
.aul { background: linear-gradient(#cfe6f2 100px, #a9c48a 100px); }
figure { margin: 0; text-align: center; }
figcaption { font-weight: 600; }
:::

`map` ішіндегі функция әр үйге бір `<Yurt />` қайтарады, ал жүйелі жақша массивтің элементтерін қатарынан шығарады. `=>` белгісінен кейін кәдімгі жақша тұрғанына қара. `{ }` ашсаң, `return` сөзін өзің жазасың, ұмытсаң, бет бос қалады.

`key` - тізімдегі әр элементтің белгісі. Ол React-тің өзіне керек, компонентке props болып келмейді. Әзірге деректің `id` мәнін бер, не үшін екенін [тізім сабағында](week-42.html) көресің.

:::note
Деректегі аттар props аттарымен бірдей болса, жаю жазуды қысқартады: `<Yurt key={home.id} {...home} />`. Объектінің бар өрісі, керексізі де, компонентке кетеді. Сондықтан өріс аз болса, атап жазған түсініктірек.
:::

## Алған мәнді бүлдірме {#readonly}

Сынып 400 метрге жүгірді. Сөреге Айша, Тимур, Дана деген ретпен шықты. Беттегі тізім неге басқаша?

:::live run
@ height: 260
@ note: `<Winner list={runners} />` жолын өшіріп көр: тізім дұрысталады. Жолды қайтарып қой да, `sort` орнына `toSorted` жаз.
=== App.jsx
import "./style.css";

const runners = [
  { id: 1, name: "Айша", time: 82 },
  { id: 2, name: "Тимур", time: 76 },
  { id: 3, name: "Дана", time: 71 },
];

function Winner({ list }) {
  const best = list.sort((a, b) => a.time - b.time)[0];
  return <p className="winner">Жеңімпаз: {best.name}, {best.time} секунд</p>;
}

function StartList({ list }) {
  return <ol>{list.map((runner) => <li key={runner.id}>{runner.name}</li>)}</ol>;
}

export default function App() {
  return (
    <section>
      <Winner list={runners} />
      <h2>Сөреге шыққан реті</h2>
      <StartList list={runners} />
    </section>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
section { max-width: 340px; padding: 10px 18px; border-radius: 12px; background: #f3ead9; }
.winner { padding: 8px 12px; color: #fffaf0; background: #1c6236; }
h2 { font-size: 1.1rem; }
:::

`sort` массивтің өзін өзгертеді. Екі компонентке массивтің көшірмесі емес, бір массивтің нұсқары барды, сондықтан `Winner` бүлдірген рет `StartList` ішінде көрінді. Консоль таза, ал кінәлі компонент басқа файлда жатуы да мүмкін.

Ереже мынадай: компонент алған мәнін оқиды, одан жаңасын есептейді, бірақ өзін өзгертпейді. Сонда ол - [өзіңе таныс](week-20.html) **таза функция** (pure function): бірдей props берсең, бірдей сипаттама шығады.

| Бүлдіреді | Жаңасын береді |
|---|---|
| `list.sort(…)` | `list.toSorted(…)` |
| `list.reverse()` | `list.toReversed()` |
| `list.shift()` | `list[0]`, қалғаны `list.slice(1)` |
| `list.push(item)` | `[...list, item]` |
| `home.size = 90` | `{ ...home, size: 90 }` |

Props объектісінің өзін React құлыптап қойған: `props.owner = "Дана"` деген жол бірден `Cannot assign to read only property` қатесін береді. Ал оның ішіндегі массив пен объект құлыпталмаған, оларды өзің сақтайсың.

:::deep Компонент неге екі рет шақырылады
Vite жобасындағы `<StrictMode>` код жазылып жатқанда әр компонентті екі рет шақырып, бір нәтижесін тастайды. Таза компонентке бұл білінбейді. Ішінде `list.push(…)` тұрса, тізім бірден екі элементке ұзарып, қате сол сәтте көзге түседі. Дайын сайтта бұл қосымша шақыру болмайды.

Таза болудың тағы бір пайдасы бар: React мәні өзгермеген компонентті қайта шақырмай, бұрынғы нәтижесін ала береді. Бірдей сұраққа бірдей жауап шықпаса, бұлай істеуге болмас еді.
:::

:::task kui
@ level: 1
@ title: Күй кеші
=== text
Мәдениет үйі концерттің бағдарламасын шығарды. `App.jsx` дайын, ол `Piece` компонентін үш рет қолданады, ал компоненттің өзі бос.

`Piece.jsx` ішінде `name`, `author` және `minutes` қасиеттерін ал да, `<li>` ішіне мына үлгімен шығар: **Адай** - Құрманғазы, 3 минут. Күйдің аты `<b>` тегінде тұрсын.
=== start Piece.jsx
export default function Piece() {
  return (
    <li>

    </li>
  );
}
=== ro App.jsx
import "./style.css";
import Piece from "./Piece.jsx";

export default function App() {
  return (
    <section>
      <h1>Күй кеші</h1>
      <ol>
        <Piece name="Адай" author="Құрманғазы" minutes={3} />
        <Piece name="Сарыжайлау" author="Тәттімбет" minutes={5} />
        <Piece name="Жігер" author="Дәулеткерей" minutes={4} />
      </ol>
    </section>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #f6ecd9; background: #3b1420; }
section { max-width: 360px; padding: 4px 20px; }
li { padding: 8px 0; border-bottom: 1px solid #7b4a55; }
b { color: #ffd36b; }
=== ref Piece.jsx
export default function Piece({ name, author, minutes }) {
  return (
    <li>
      <b>{name}</b> - {author}, {minutes} минут
    </li>
  );
}
=== tests
- Бірінші тармақ - «Адай» :: text($$("ol li")[0]) === "Адай - Құрманғазы, 3 минут"
- Екінші тармақ - «Сарыжайлау» :: text($$("ol li")[1]) === "Сарыжайлау - Тәттімбет, 5 минут"
- Үшінші тармақ - «Жігер» :: text($$("ol li")[2]) === "Жігер - Дәулеткерей, 4 минут"
- Күйлердің аты `<b>` тегінде :: eq($$("ol li b").map(text), ["Адай", "Сарыжайлау", "Жігер"])
=== hints
- Қасиеттер функцияның жақшасына бір объект болып келеді. Одан үш атты бірден бөлшектеп ал.
- Бірінші жолы мынадай болады: `export default function Piece({ name, author, minutes })`.
- `<li>` ішінде: `<b>{name}</b> - {author}, {minutes} минут`.
=== after
`Piece` ішінде бірде-бір күйдің аты жоқ, сондықтан ол келесі концертке де жарайды. Бағдарламаға күй қосу үшін `App.jsx` ішіне бір жол жазылады.
:::

:::task podium
@ level: 1
@ type: fix
@ title: Жеңімпаздар тұғыры
=== text
Күрес жарысының тұғыры ашылмай тұр. Екі қатесі бар: біреуі `Step.jsx` ішінде, біреуі `App.jsx` ішінде.

Дұрысталған бетте:

- үш баспалдақтың әрқайсысында балуанның орны мен аты көрінеді;
- бірінші орынның биіктігі ең үлкен, үшіншінікі ең кіші;
- `gold` класы бірінші орында ғана тұр.
=== start App.jsx
import "./style.css";
import Step from "./Step.jsx";

export default function App() {
  return (
    <section>
      <h1>Қазақша күрес, 48 кг</h1>
      <div className="podium">
        <Step name="Санжар" place="2" />
        <Step name="Нұрлан" place="1" />
        <Step name="Дәурен" place="3" />
      </div>
    </section>
  );
}
=== start Step.jsx
export default function Step(name, place) {
  const height = 190 - place * 40;   // стильде бұл сан пиксельге айналады

  return (
    <div className={place === 1 ? "step gold" : "step"} style={{ height }}>
      <b>{place}</b>
      {name}
    </div>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.podium { display: flex; gap: 6px; align-items: end; }
.step { width: 96px; padding-top: 6px; text-align: center; background: #d9cdb8; }
.step b { display: block; font-size: 1.6rem; }
.gold { background: #ffd36b; }
=== ref App.jsx
import "./style.css";
import Step from "./Step.jsx";

export default function App() {
  return (
    <section>
      <h1>Қазақша күрес, 48 кг</h1>
      <div className="podium">
        <Step name="Санжар" place={2} />
        <Step name="Нұрлан" place={1} />
        <Step name="Дәурен" place={3} />
      </div>
    </section>
  );
}
=== ref Step.jsx
export default function Step({ name, place }) {
  const height = 190 - place * 40;   // стильде бұл сан пиксельге айналады

  return (
    <div className={place === 1 ? "step gold" : "step"} style={{ height }}>
      <b>{place}</b>
      {name}
    </div>
  );
}
=== tests
- Үш баспалдақ көрінеді :: $$(".step").length === 3 || "Бет әлі ашылмайды. Консольдегі қате Step ішіне не келіп тұрғанын айтады"
- Әр баспалдақта орны мен аты бар :: eq($$(".step").map((s) => text(s).replace(/\s/g, "")), ["2Санжар", "1Нұрлан", "3Дәурен"])
- Орны жоғары болса, баспалдағы биік :: { const h = $$(".step").map((s) => rect(s).height), [second, first, third] = h; if (h.length < 3) return "Алдымен үш баспалдақ бетке шықсын"; return (first > second && second > third) || `Биіктіктері: 1-орын ${first}, 2-орын ${second}, 3-орын ${third}`; }
- `gold` класы бірінші орында ғана :: { const g = $$(".step.gold").map((s) => text(s).replace(/[\d\s]/g, "")); return eq(g, ["Нұрлан"]) || (g.length ? `gold класы мыналарда тұр: ${g.join(", ")}` : "gold класы ешкімде жоқ. place мәнінің типі қандай, 1 мен \"1\" тең бе?"); }
=== hints
- Қате хабарындағы `object with keys {name, place}` деген сөзге қара: `name` ішінде ат емес, бүкіл объект тұр.
- Функцияның жақшасында жүйелі жақша жетіспейді: `Step({ name, place })`.
- Баспалдақтар шықты, бірақ алтын түс жоқ болса, `place="1"` мәтін беріп тұр, ал `===` типін де салыстырады. `place={1}` деп жаз.
=== after
Екінші қате туралы консоль үндемеді. `190 - place * 40` мәтінмен де есептелді, ал `place === 1` үндемей `false` берді. Санды әрдайым жақшамен бер.
:::

:::task price
@ level: 2
@ title: Дүкеннің баға белгісі
=== text
Спорт дүкенінің бетіне `Price` компоненті керек. Ол `now` (қазіргі баға), `was` (бұрынғы баға, болмауы мүмкін) және `unit` (ақша белгісі, әдепкісі `₸`) қасиеттерін алады.

`<span className="price">` ішінде:

- `<strong>` - қазіргі баға мен белгісі: «38000 ₸». Баға 0 болса, оның орнына «Тегін»;
- `was` берілсе, `<s>` ішінде бұрынғы баға: «50000 ₸», `<em>` ішінде бүтінге дөңгелектелген жеңілдік: «-24%»;
- `was` берілмесе, `<s>` те, `<em>` те болмайды.
=== start Price.jsx
export default function Price({ now }) {
  return (
    <span className="price">
      <strong>{now}</strong>
    </span>
  );
}
=== ro App.jsx
import "./style.css";
import Price from "./Price.jsx";

export default function App() {
  return (
    <ul className="shop">
      <li>Шаңғы <Price now={38000} was={50000} /></li>
      <li>Қолғап <Price now={2500} /></li>
      <li>Шетелдік жарысқа билет <Price now={19} was={30} unit="$" /></li>
      <li>Мұз айдыны, бірінші сағат <Price now={0} /></li>
    </ul>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #17324a; }
.shop { max-width: 360px; margin: 0; padding: 0; list-style: none; }
.shop li { padding: 10px 14px; margin-bottom: 8px; border-radius: 10px; background: #e6f1f8; }
.price { display: block; margin-top: 4px; line-height: 1.8; }
.price s { margin: 0 8px; color: #55636f; }
.price em { padding: 2px 8px; border-radius: 8px; font-style: normal; }
.price em { color: #fff; background: #b3261e; }
=== ref Price.jsx
export default function Price({ now, was, unit = "₸" }) {
  const off = Math.round((1 - now / was) * 100);

  return (
    <span className="price">
      <strong>{now === 0 ? "Тегін" : `${now} ${unit}`}</strong>
      {was ? <s>{was} {unit}</s> : null}
      {was ? <em>-{off}%</em> : null}
    </span>
  );
}
=== tests
- Шаңғының үш мәні де дұрыс :: { const p = $$(".shop .price")[0]; return eq([text($("strong", p)), text($("s", p)), text($("em", p))], ["38000 ₸", "50000 ₸", "-24%"]); }
- Жеңілдігі жоқ қолғапта тек баға тұр :: { const p = $$(".shop .price")[1]; return text(p) === "2500 ₸"; }
- Билетте басқа ақша белгісі, жеңілдік дөңгелектелген :: { const p = $$(".shop .price")[2]; return eq([text($("strong", p)), text($("s", p)), text($("em", p))], ["19 $", "30 $", "-37%"]); }
- Бағасы 0 болса, «Тегін» деп жазылады :: { const p = $$(".shop .price")[3]; return text(p) === "Тегін"; }
- `<s>` пен `<em>` керек жерде ғана бар :: ($$(".price s").length === 2 && $$(".price em").length === 2) || `Бетте ${$$(".price s").length} <s> және ${$$(".price em").length} <em> бар, ал жеңілдік екі затта ғана`
=== hints
- Алдымен қасиеттерді ал: `{ now, was, unit = "₸" }`. Берілмеген `was` мәні `undefined` болады, ал ол - жалғанға тең.
- Жеңілдік: қазіргі бағаның бұрынғыға қатынасын 1-ден шегер де, 100-ге көбейтіп, `Math.round` арқылы дөңгелекте.
- Элементті шартпен шығару үшін үштік оператор мен `null` жетеді: `{was ? <s>{was} {unit}</s> : null}`. «Тегін» сөзін де үштік оператор таңдайды: `now === 0 ? "Тегін" : …`.
=== after
`null` бетте ештеңе қалдырмайды, сондықтан «жоқ» деген жағдай бос тегсіз шықты. Компонент төрт жағдайды өзі айырады, ал дүкеннің беті тек сандарды береді.
:::

:::task notice
@ level: 2
@ title: Кіреберістегі хабарландыру
=== text
Көпқабатты үйдің бетінде үш хабарландыру тұр. Іштері әртүрлі: абзац, тізім, сілтеме. Соның бәріне бір `Notice` компоненті жарайтын болсын. Ол `title`, `tone` (әдепкісі `info`) және `children` алады.

- `<section>` тегінің екі класы бар: `notice` және `tone` мәні, мысалы `notice danger`;
- тақырыбы `<h2>` ішінде. `tone` мәні `danger` болса, алдына «Маңызды: » деген сөз қосылады, өйткені кейбір адам қызыл түсті айыра алмайды;
- тақырыптан кейін тегтің арасында берілген мазмұн тұрады.
=== start Notice.jsx
export default function Notice() {
  return (
    <section className="notice">
      <h2>Тақырып</h2>
    </section>
  );
}
=== ro App.jsx
import "./style.css";
import Notice from "./Notice.jsx";

export default function App() {
  return (
    <main>
      <Notice title="Су тоқтатылады" tone="danger">
        <p>Сейсенбіде 9:00-ден 13:00-ге дейін су болмайды.</p>
      </Notice>
      <Notice title="Аулаға ағаш егеміз">
        <p>Жексенбі, 11:00. Өзіңмен бірге ал:</p>
        <ul>
          <li>қолғап</li>
          <li>күрек</li>
        </ul>
      </Notice>
      <Notice title="Лифт іске қосылды" tone="good">
        <a href="#lift">Жөндеу туралы есеп</a>
      </Notice>
    </main>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.notice { max-width: 380px; margin-bottom: 12px; padding: 4px 18px 14px; border-left: 8px solid; }
.notice h2 { font-size: 1.15rem; }
.info { border-color: #1d5b79; background: #e6f1f8; }
.good { border-color: #1c6236; background: #e4efe0; }
.danger { border-color: #b3261e; background: #fbe9e7; }
=== ref Notice.jsx
export default function Notice({ title, tone = "info", children }) {
  return (
    <section className={`notice ${tone}`}>
      <h2>{tone === "danger" ? "Маңызды: " : ""}{title}</h2>
      {children}
    </section>
  );
}
=== tests
- Үш хабарландырудың да класы екеуден :: { const want = ["danger", "info", "good"], bad = $$("section").findIndex((s, i) => !s.classList.contains("notice") || !s.classList.contains(want[i])); return bad < 0 || `${bad + 1}-хабарландырудың класы «${$$("section")[bad].className}», «notice ${want[bad]}» болуы керек`; }
- Тақырыптары дұрыс :: eq($$("section h2").map(text), ["Маңызды: Су тоқтатылады", "Аулаға ағаш егеміз", "Лифт іске қосылды"])
- Бірінші хабарландырудың абзацы орнында :: text($("section p")) === "Сейсенбіде 9:00-ден 13:00-ге дейін су болмайды."
- Тізім мен сілтеме де шықты :: ($$("section li").length === 2 && $$("section a").length === 1) || "Тегтің арасындағы мазмұн толық шықпады: {children} жолы керек"
- Мазмұн тақырыптан кейін тұр :: { const s = $$("section")[2], a = $("a", s); return (a && rect($("h2", s)).bottom <= rect(a).top + 1) || "Сілтеме тақырыптан төмен тұруы керек"; }
=== hints
- Үш қасиетті бөлшектеп ал: `{ title, tone = "info", children }`.
- Екі класты үлгі литералмен жина: жақшаның ішінде `notice` сөзі, бос орын және `tone` мәні тұрады.
- Соңында `<section>` ішінде екі нәрсе қалады: `<h2>{tone === "danger" ? "Маңызды: " : ""}{title}</h2>` және `{children}`.
=== after
`Notice` тізім мен сілтеме туралы ештеңе білмейді, бірақ екеуін де дұрыс көрсетті. Ертең хабарландыруға сурет қосылса да, компонентті ашпайсың.
:::

:::task baige
@ level: 2
@ title: Бәйге барысы
=== text
Аламан бәйгеде 25 шақырым жол бар. `horses.js` ішінде әр сәйгүліктің жүрген жолы тұр. `App` массивтен тізім шығарсын, озып келе жатқаны бірінші тұрсын.

Әр жолды `Lane` компоненті көрсетеді, `<li className="lane">` ішінде:

- `<b>` - орны мен аты: «1. Тайбурыл»;
- `<progress>` - `value` мәні жүрген жолы, `max` мәні барлық жол, `aria-label` мәтіні сәйгүліктің аты;
- `<span>` - «3 км қалды», мәреге жеткені болса, «Мәреде».

`App` ішіндегі тізім - `<ol className="baige">`. `horses` массивінің өз реті өзгермесін, консольде ескерту болмасын.
=== start App.jsx
import "./style.css";
import Lane from "./Lane.jsx";
import { horses, total } from "./horses.js";

export default function App() {
  return (
    <ol className="baige">

    </ol>
  );
}
=== start Lane.jsx
export default function Lane({ place, name, km, total }) {
  return (
    <li className="lane">

    </li>
  );
}
=== ro horses.js
export const total = 25;

export const horses = [
  { id: "bai", name: "Байшұбар", km: 17 },
  { id: "tai", name: "Тайбурыл", km: 25 },
  { id: "aqt", name: "Ақтабан", km: 19 },
  { id: "qul", name: "Құлагер", km: 22 },
];
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.baige { max-width: 380px; margin: 0; padding: 12px; list-style: none; background: #dfe8cc; }
.lane { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; padding: 8px 0; }
.lane progress { grid-column: 1 / -1; order: 1; width: 100%; height: 14px; accent-color: #8a1f3d; }
=== ref App.jsx
import "./style.css";
import Lane from "./Lane.jsx";
import { horses, total } from "./horses.js";

export default function App() {
  const order = horses.toSorted((a, b) => b.km - a.km);

  return (
    <ol className="baige">
      {order.map((horse, index) => (
        <Lane key={horse.id} place={index + 1} name={horse.name} km={horse.km} total={total} />
      ))}
    </ol>
  );
}
=== ref Lane.jsx
export default function Lane({ place, name, km, total }) {
  return (
    <li className="lane">
      <b>{place}. {name}</b>
      <progress value={km} max={total} aria-label={name} />
      <span>{km === total ? "Мәреде" : `${total - km} км қалды`}</span>
    </li>
  );
}
=== tests
- Төрт сәйгүлік жүрген жолына қарай тізілген :: eq($$(".baige .lane b").map(text), ["1. Тайбурыл", "2. Құлагер", "3. Ақтабан", "4. Байшұбар"])
- Жолақтар жүрген жолды көрсетеді :: eq($$(".lane progress").map((p) => `${p.value}/${p.max}`), ["25/25", "22/25", "19/25", "17/25"])
- Әр жолақтың `aria-label` мәтіні - сәйгүліктің аты :: eq($$(".lane progress").map((p) => p.getAttribute("aria-label")), ["Тайбурыл", "Құлагер", "Ақтабан", "Байшұбар"])
- Қалған жолы жазылған :: eq($$(".lane span").map(text), ["Мәреде", "3 км қалды", "6 км қалды", "8 км қалды"])
- `horses` массивінің реті бұрынғыдай :: eq(horses.map((h) => h.id), ["bai", "tai", "aqt", "qul"]) || "horses массивінің өзі қайта сұрыпталып кетті. sort орнына toSorted керек"
- Консольде ескерту жоқ :: { const w = logs.find((x) => /unique "key"|same key/.test(x)); return !w || "React әр <Lane> элементіне key сұрап тұр: деректегі id мәнін бер"; }
=== hints
- `Lane` ішінен баста: ол бір сәйгүлікті ғана көрсетеді, деректің қайдан келгенін білмейді.
- `App` ішінде `return` алдында сұрыпталған жаңа массив ал: `horses.toSorted((a, b) => b.km - a.km)`. Орынды `map` беретін индекс арқылы табасың.
- Бір жолы мынадай болады: `<Lane key={horse.id} place={index + 1} name={horse.name} km={horse.km} total={total} />`.
=== after
Орынды `Lane` өзі біле алмайды: ол көршілерін көрмейді. Бүкіл тізімді көріп тұрған - `App`, сондықтан салыстыруды қажет ететін есеп атада жасалып, балаға дайын мән болып келеді.
:::

:::task timetable
@ level: 2
@ type: fix
@ title: Алгебра қайда кетті
=== text
Сабақ кестесінің беті «5 сабақ» дейді, ал тізімде төртеуі ғана бар, реті де кері. `First` пен `Last` компоненттері алған массивін бүлдіріп жатыр.

- Екеуін түзет: олар алған `list` массивін өзгертпесін.
- Тізімде бес сабақ `lessons` ішіндегі ретімен тұрсын.
- Бірінші және соңғы сабақ туралы екі жол да дұрыс қалсын.
=== start App.jsx
import "./style.css";

const lessons = ["Алгебра", "Қазақ тілі", "Биология", "Тарих", "Информатика"];

function First({ list }) {
  const lesson = list.shift();
  return <p className="first">Бірінші сабақ: {lesson}</p>;
}

function Last({ list }) {
  const lesson = list.reverse()[0];
  return <p className="last">Соңғы сабақ: {lesson}</p>;
}

function Timetable({ list }) {
  return <ol>{list.map((lesson) => <li key={lesson}>{lesson}</li>)}</ol>;
}

export default function App() {
  return (
    <section>
      <h1>Дүйсенбі, {lessons.length} сабақ</h1>
      <First list={lessons} />
      <Last list={lessons} />
      <Timetable list={lessons} />
    </section>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
section { max-width: 340px; padding: 6px 20px; border-radius: 12px; background: #e6f1f8; }
h1 { font-size: 1.4rem; }
.first, .last { font-weight: 600; color: #1d5b79; }
=== ref App.jsx
import "./style.css";

const lessons = ["Алгебра", "Қазақ тілі", "Биология", "Тарих", "Информатика"];

function First({ list }) {
  return <p className="first">Бірінші сабақ: {list[0]}</p>;
}

function Last({ list }) {
  return <p className="last">Соңғы сабақ: {list.at(-1)}</p>;
}

function Timetable({ list }) {
  return <ol>{list.map((lesson) => <li key={lesson}>{lesson}</li>)}</ol>;
}

export default function App() {
  return (
    <section>
      <h1>Дүйсенбі, {lessons.length} сабақ</h1>
      <First list={lessons} />
      <Last list={lessons} />
      <Timetable list={lessons} />
    </section>
  );
}
=== tests
- Тізімде бес сабақ, реті дұрыс :: eq($$("ol li").map(text), ["Алгебра", "Қазақ тілі", "Биология", "Тарих", "Информатика"])
- Бірінші сабақ - алгебра :: text($(".first")) === "Бірінші сабақ: Алгебра"
- Соңғы сабақ - информатика :: text($(".last")) === "Соңғы сабақ: Информатика"
- `First` алған массивін өзгертпейді :: { const box = ["а", "ә", "б"]; First({ list: box }); return eq(box, ["а", "ә", "б"]) || `First компонентіне ["а", "ә", "б"] берілді, содан кейін массивте ${JSON.stringify(box)} қалды`; }
- `Last` алған массивін өзгертпейді :: { const box = ["а", "ә", "б"]; Last({ list: box }); return eq(box, ["а", "ә", "б"]) || `Last компонентіне ["а", "ә", "б"] берілді, содан кейін массивте ${JSON.stringify(box)} қалды`; }
=== hints
- `shift` бірінші элементті массивтен алып тастайды, `reverse` массивтің өзін аударады. Саған элементті көру ғана керек.
- Бірінші элемент - `list[0]`. Соңғысын теріс индекспен алуға болады: `list.at(-1)`.
- `First` ішінде `const lesson = list[0];`, `Last` ішінде `const lesson = list.at(-1);` деп жазсаң болды.
=== after
`h1` ішіндегі 5 саны дұрыс шықты, себебі `App` оны балалары шақырылмай тұрып есептеді. Мұндай қатеде беттің бір бөлігі екіншісіне қайшы келеді, сондықтан алдымен «деректі кім өзгертті?» деп сұра.
:::

:::task toi
@ level: 3
@ title: Той үстелдері
=== text
Той иесі қонақтарды үстелдерге бөліп қойды. `guests.js` ішінде үстелдер мен қонақтар бар, бетті соған қарап құрастыр. `Table.jsx` ішінде `Table` компонентін өзің жаз, оған қандай props керегін өзің шеш.

`App` ішінде:

- `<h1>` - «Тойға 7 қонақ келеді»;
- `<section className="hall">` - әр үстелге бір `Table`;
- класы `free` болатын `<p>` - «Бос орын: 8», бүкіл залдағы саны.

Әр `Table` - `<article className="table">`:

- `<h2>` - «1. Нағашы жұрт»;
- `<ul>` - осы үстелдегі қонақтар, әрқайсысы өз `<li>` тегінде, қазақ әліпбиінің ретімен;
- `<p>` - «1 орын бос», ал бос орын қалмаса, «Орын толды».

Сандардың бәрін код есептесін, `guests` массивінің өзі өзгермесін.
=== start App.jsx
import "./style.css";
import Table from "./Table.jsx";
import { tables, guests } from "./guests.js";

export default function App() {
  return (
    <main>
      <h1>Тойға … қонақ келеді</h1>
    </main>
  );
}
=== start Table.jsx
export default function Table() {
  return (
    <article className="table">

    </article>
  );
}
=== ro guests.js
export const tables = [
  { number: 1, name: "Нағашы жұрт", seats: 4 },
  { number: 2, name: "Достар", seats: 3 },
  { number: 3, name: "Көршілер", seats: 4 },
  { number: 4, name: "Қосымша үстел", seats: 4 },
];

export const guests = [
  { id: 1, name: "Мадина", table: 2 },
  { id: 2, name: "Ерлан", table: 1 },
  { id: 3, name: "Әлия", table: 1 },
  { id: 4, name: "Тимур", table: 2 },
  { id: 5, name: "Жанель", table: 3 },
  { id: 6, name: "Дәурен", table: 2 },
  { id: 7, name: "Алуа", table: 1 },
];
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.hall { display: flex; flex-wrap: wrap; gap: 14px; }
.table { width: 150px; padding: 4px 16px; border: 5px double #a87b2d; border-radius: 20px; }
.table { background: #fffaf0; }
.table h2 { font-size: 1.05rem; }
.table ul { margin: 0; padding-left: 18px; }
.free { font-weight: 700; color: #1c6236; }
=== ref App.jsx
import "./style.css";
import Table from "./Table.jsx";
import { tables, guests } from "./guests.js";

export default function App() {
  const seats = tables.reduce((sum, table) => sum + table.seats, 0);

  return (
    <main>
      <h1>Тойға {guests.length} қонақ келеді</h1>
      <section className="hall">
        {tables.map((table) => (
          <Table
            key={table.number}
            title={`${table.number}. ${table.name}`}
            seats={table.seats}
            guests={guests.filter((guest) => guest.table === table.number)}
          />
        ))}
      </section>
      <p className="free">Бос орын: {seats - guests.length}</p>
    </main>
  );
}
=== ref Table.jsx
export default function Table({ title, seats, guests }) {
  const names = guests.toSorted((a, b) => a.name.localeCompare(b.name, "kk"));
  const left = seats - guests.length;

  return (
    <article className="table">
      <h2>{title}</h2>
      <ul>
        {names.map((guest) => <li key={guest.id}>{guest.name}</li>)}
      </ul>
      <p>{left > 0 ? `${left} орын бос` : "Орын толды"}</p>
    </article>
  );
}
=== tests
- Қонақтар саны тақырыпта :: text($("h1")) === "Тойға 7 қонақ келеді"
- Төрт үстелдің аты дұрыс :: eq($$(".hall .table h2").map(text), ["1. Нағашы жұрт", "2. Достар", "3. Көршілер", "4. Қосымша үстел"])
- Қонақтар өз үстелінде, әліпби ретімен :: { const r = $$(".table").map((t) => $$("li", t).map(text).join(", ")); return eq(r, ["Алуа, Әлия, Ерлан", "Дәурен, Мадина, Тимур", "Жанель", ""]) || `Үстелдер бойынша шыққаны: ${r.map((x) => x || "бос").join(" | ")}. Керегі: Алуа, Әлия, Ерлан | Дәурен, Мадина, Тимур | Жанель | бос`; }
- Әр үстелдегі бос орын жазылған :: eq($$(".table p").map(text), ["1 орын бос", "Орын толды", "3 орын бос", "4 орын бос"])
- Залдағы бос орын саналған :: text($(".free")) === "Бос орын: 8"
- `guests` массивінің реті бұрынғыдай :: eq(guests.map((g) => g.id), [1, 2, 3, 4, 5, 6, 7]) || "guests массивінің өзі өзгеріп кетті. sort орнына toSorted керек"
- Консольде ескерту жоқ :: { const w = logs.find((x) => /unique "key"|same key/.test(x)); return !w || "React тізімнің элементтеріне key сұрап тұр: үстелдерге де, қонақтарға да керек"; }
=== hints
- Алдымен бір үстелді ойла: оның аты, орын саны және өз қонақтары керек. Осы үшеуі - `Table` алатын props.
- Қонақтарды `App` бөліп береді: `guests.filter((guest) => guest.table === table.number)`. Әліпби ретіне `localeCompare` пен `"kk"` керек.
- `Table` ішінде `const left = seats - guests.length;` деп сақта да, жазуын `left > 0` шарты бойынша үштік оператормен таңда. Залдағы бос орын - барлық `seats` қосындысынан `guests.length` алғандағы сан.
=== after
`Table` бүкіл тізімді көрмейді, өз қонақтарын ғана алады. Сондықтан оны басқа тойға да, сынып отырысына да апаруға болады. Қонақсыз үстел де бұзылмады: бос массивтен `map` ештеңе шығармайды.
:::

:::task quilt
@ level: 3
@ title: Өз құрақ көрпең
=== text
Құрақ көрпе бірдей қиындылардан құралады: әрқайсысының түсі мен бұрылуы ғана басқа. Өз өрнегіңді ойлап тап.

- `Patch` компоненті `a` (үшбұрыштың түсі), `b` (фонның түсі) және `turn` (бұрылу градусы) қасиеттерін алады;
- `App` 16 қиындыны `patches` массивінен `map` арқылы шығарады, 4 × 4 торды `style.css` өзі құрайды;
- көрпеде кемінде үш түрлі `a` түсі және кемінде үш түрлі бұрылу бар;
- `aria-label` өрнегіңді бір сөйлеммен сипаттайды, «Құрақ көрпе» деген бастапқы жазу қалмайды;
- консольде ескерту жоқ.
=== start App.jsx
import "./style.css";
import Patch from "./Patch.jsx";

const patches = [
  { id: 1, a: "#8a1f3d", b: "#f6dfae", turn: 0 },
  { id: 2, a: "#1d5b79", b: "#f6dfae", turn: 90 },
];

export default function App() {
  return (
    <div className="quilt" role="img" aria-label="Құрақ көрпе">
      <Patch />
      <Patch />
    </div>
  );
}
=== start Patch.jsx
export default function Patch() {
  return (
    <svg className="patch" viewBox="0 0 10 10" style={{ transform: "rotate(0deg)" }}>
      <rect width="10" height="10" fill="#f6dfae" />
      <path d="M0 0 H10 L0 10 Z" fill="#8a1f3d" />
    </svg>
  );
}
=== start style.css
.quilt { display: grid; grid-template-columns: repeat(4, 1fr); width: min(320px, 100%); }
.quilt { box-sizing: border-box; border: 10px solid #5b1a2c; border-radius: 10px; }
.patch { display: block; width: 100%; }
=== ref App.jsx
import "./style.css";
import Patch from "./Patch.jsx";

const red = "#8a1f3d";
const blue = "#1d5b79";
const gold = "#d9822b";
const cream = "#f6dfae";

const patches = [
  { id: 1, a: red, b: cream, turn: 0 },
  { id: 2, a: blue, b: cream, turn: 90 },
  { id: 3, a: blue, b: cream, turn: 0 },
  { id: 4, a: red, b: cream, turn: 90 },
  { id: 5, a: blue, b: cream, turn: 270 },
  { id: 6, a: gold, b: cream, turn: 180 },
  { id: 7, a: gold, b: cream, turn: 270 },
  { id: 8, a: blue, b: cream, turn: 180 },
  { id: 9, a: blue, b: cream, turn: 0 },
  { id: 10, a: gold, b: cream, turn: 90 },
  { id: 11, a: gold, b: cream, turn: 0 },
  { id: 12, a: blue, b: cream, turn: 90 },
  { id: 13, a: red, b: cream, turn: 270 },
  { id: 14, a: blue, b: cream, turn: 180 },
  { id: 15, a: blue, b: cream, turn: 270 },
  { id: 16, a: red, b: cream, turn: 180 },
];

export default function App() {
  return (
    <div className="quilt" role="img" aria-label="Ортасында сары, шетінде көк және қызыл өрнек">
      {patches.map((patch) => (
        <Patch key={patch.id} a={patch.a} b={patch.b} turn={patch.turn} />
      ))}
    </div>
  );
}
=== ref Patch.jsx
export default function Patch({ a, b, turn }) {
  return (
    <svg className="patch" viewBox="0 0 10 10" style={{ transform: `rotate(${turn}deg)` }}>
      <rect width="10" height="10" fill={b} />
      <path d="M0 0 H10 L0 10 Z" fill={a} />
    </svg>
  );
}
=== tests
- Көрпеде 16 қиынды бар :: $$(".quilt .patch").length === 16 || `Қазір ${$$(".quilt .patch").length} қиынды тұр`
- Кемінде үш түрлі үшбұрыш түсі бар :: { const c = new Set($$(".patch path").map((p) => css(p, "fill"))); return c.size >= 3 || `Қазір ${c.size} түс бар. Patch ішінде path тегінің fill мәні a қасиетінен алына ма?`; }
- Кемінде үш түрлі бұрылу бар :: { const t = new Set($$(".patch").map((p) => css(p, "transform").replace("none", "matrix(1, 0, 0, 1, 0, 0)"))); return t.size >= 3 || `Қазір ${t.size} бұрылу бар. style ішіндегі rotate мәні turn қасиетінен алына ма?`; }
- Қиындылар `patches` массивінен шығады :: (/patches[\s\S]*\.map\(/.test(src("App.jsx")) && [...src("App.jsx").matchAll(/<Patch[\s/>]/g)].length <= 2) || "<Patch /> көп рет қолмен жазылған. Оның орнына patches.map(…) керек"
- `aria-label` өз өрнегіңді сипаттайды :: { const l = ($(".quilt").getAttribute("aria-label") || "").trim(); return (l.length >= 12 && l !== "Құрақ көрпе") || `aria-label қазір «${l}». Көрмейтін адамға өрнектің түсі мен пішінін айт`; }
- Консольде ескерту жоқ :: { const w = logs.find((x) => /^Invalid|unique "key"|same key/.test(x)); return !w || `Консольде: ${w}`; }
=== hints
- `Patch` ішінен баста: үш жердегі дайын мәнді қасиетке ауыстыр. Бұрылу үлгі литералмен жазылады: `rotate(` мен `deg)` арасында `${turn}` тұрады.
- `App` ішінде `<Patch />` жолдарын өшіріп, орнына `patches.map((patch) => …)` қой. `key` мәні - `patch.id`.
- Өрнекті төрт қиындыдан баста: бұрылуы 0, 90, 270, 180 болса, ортасында ромб шығады. Массивте осындай төрттікті қайталап, түстерін ауыстыр.
=== after
Көрпеңнің бүкіл өрнегі - бір массив. Соны досыңның бетіне көшірсең, дәл сол көрпе шығады, ал `Patch` ішіндегі пішінді өзгертсең, 16 қиындының бәрі бірге өзгереді.
:::

:::quiz
1. `<Yurt owner="Дана" size={90} />` деп жаздың. `Yurt` функциясына не келеді?
a) Екі аргумент: `"Дана"` және `90`
b) Бір объект: `{ owner: "Дана", size: 90 }` !
c) Екі элементті массив: `["Дана", 90]`
d) Бетте құрылған дайын DOM элементі
> Атрибуттардың бәрі бір объектіге жиналады. Сондықтан жақшада `(owner, size)` емес, `({ owner, size })` тұрады.

2. `<Ticket price="500" count={3} />` ішінде `{price * count}` пен `{price + count}` не береді?
a) 1500 және 503
b) NaN және 5003
c) 1500 және NaN
d) 1500 және 5003 !
> `price` - мәтін. Көбейту оны санға айналдырады, ал қосу `"500"` бен 3-ті жалғап, 5003 шығарады. `price={500}` деп берсең, екеуі де дұрыс болады.

3. `<Card title="Ереже">` ішіне абзац жаздың. Тақырып бетте бар, абзац жоқ, қате де жоқ. Неден?
a) `Card` ішінде `{children}` жазылмаған !
b) Абзацқа `key` берілмеген
c) Абзац `<Card>` тегінен бұрын тұруы керек
d) `title` мен абзацты қатар беруге болмайды
> Тегтің арасындағы мазмұн `children` болып келеді, бірақ оны компоненттің өзі орналастырады. `key` жоқ болса, элемент көрінеді, тек ескерту шығады.

4. `function Badge({ text, color = "gray" })` берілген. Қай жазуда түс `gray` болады?
a) `<Badge text="Жаңа" color="" />`
b) `<Badge text="Жаңа" color={null} />`
c) `<Badge text="Жаңа" color="undefined" />`
d) `<Badge text="Жаңа" />` !
> Әдепкі мән қасиет берілмегенде ғана қойылады. Бос мәтін мен `null` - берілген мән, ал тырнақшадағы `undefined` - жай ғана сөз.

5. Компонент алған массивінен ең үлкен санды табуы керек. Қай жазу ата компоненттің дерегін бүлдірмейді?
a) `list.sort((a, b) => b - a)[0]`
b) `list.toSorted((a, b) => b - a)[0]` !
c) `list.reverse()[0]`
d) `list.splice(0, 1)[0]`
> `sort`, `reverse` және `splice` массивтің өзін өзгертеді, көрші компонент те соны көреді. `toSorted` жаңа массив қайтарады.

6. `<Shop open="false" />` ішінде `open ? "Ашық" : "Жабық"` тұр. Бетте не шығады?
a) «Жабық», себебі мән - `false`
b) Ештеңе, себебі логикалық мән көрінбейді
c) «Ашық», себебі бұл - бос емес мәтін !
d) Қате, себебі `open` тек `true` болады
> Тырнақшада логикалық мән емес, бес әріптен тұратын мәтін тұр, ал бос емес мәтін ақиқатқа тең. Дұрысы: `open={false}`.

7. Бетте `Price` қате баға көрсетіп тұр, себебі `App` оған бұрынғы бағаны берген. Қай жерден түзетесің?
a) `App` ішінен: мән балаға сол жерден беріледі !
b) `Price` ішінен: `props.value` мәнін қайта меншіктеп
c) Беттен: элементтің мәтінін `textContent` арқылы
d) `Price` ішінен: әдепкі мәнін жаңа бағаға ауыстырып
> Дерек атадан балаға жүреді. `props.value` мәнін өзгерту қате береді, ал әдепкі мән берілген мәнді жеңе алмайды.

8. Бірдей жиекті қорапқа бүгін мәтін, ертең сурет, кейін форма салынады. Қай шешім ыңғайлы?
a) Қорапқа `text`, `image` және `form` қасиеттерін қосу
b) Әр мазмұнға бөлек қорап компонентін жазу
c) `children` алатын бір қорап жасау !
d) Қораптың ішін әр жолы көшіріп, қолмен ауыстыру
> `children` кез келген мазмұнды қабылдайды, қораптың өзі өзгермейді. Үш қасиет қоссаң, төртінші түрі шыққанда компонентті тағы ашасың.
:::
