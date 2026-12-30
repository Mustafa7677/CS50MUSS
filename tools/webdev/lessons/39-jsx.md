---
stage: react
title: Компонент және JSX
lead: Бетті қадам-қадам түзеткеннің орнына оның қандай болуы керегін бір рет сипаттайсың, қалғанын React істейді. Сабақ соңында өз дерегіңнен шығатын, бөлшектерге бөлінген алғашқы React бетің дайын болады.
time: 65
goals:
- Дерек пен бет неге қайшы келетінін көрсету және оны компонентпен түзету
- HTML-ді JSX ережесіне сай қайта жазу
- Жүйелі жақша ішіне өрнек қойып, бетті деректен шығару
- Бетті компоненттерге бөліп, бөлек файлдарға жинау
- Өз компьютеріңде React жобасын ашу
terms:
- компонент | component | Беттің бір бөлігін сипаттап қайтаратын функция. Аты бас әріптен басталады.
- JSX | JavaScript XML | Кодтың ішінде тегтерді тікелей жазуға мүмкіндік беретін синтаксис.
- өрнек | expression | Есептегенде бір мән шығатын код бөлігі, мысалы `price * 2` не `trip.to`.
- декларативті тәсіл | declarative approach | Өзгертудің қадамдарын емес, нәтиженің қандай болуы керегін жазу.
- фрагмент | fragment | Бірнеше элементті біріктіретін, бірақ бетте өзі көрінбейтін бос тег: `<>` пен `</>`.
- кітапхана | library | Өз кодыңнан шақыратын дайын функциялар жинағы, мысалы React.
- түбір элемент | root element | Компонент қайтаратын, қалғанының бәрін ішіне алып тұрған жалғыз тег.
recap:
- Компонент - беттің бір бөлігін сипаттап қайтаратын функция. Аты бас әріптен басталады, `<Board />` түрінде қолданылады.
- Бет деректен шығады: бір мән өзгерсе, соған сүйенген жазудың бәрі бірге жаңарады.
- `{ }` ішіне өрнек қойылады. `if` пен цикл `return` сөзінен бұрын тұрады.
- `true`, `false`, `null`, `undefined` бетте көрінбейді, `0` көрінеді, объект қате береді.
- Компонент бір түбір элемент қайтарады. Артық тег керек болмаса, `<>` мен `</>` ішіне ал.
- JSX-те әр тег жабылады, `class` орнына `className`, `for` орнына `htmlFor` тұрады, `style` ішіне объект жазылады.
- Көп жолды JSX `return (` жолынан басталады. `return` жалғыз қалса, бет үнсіз бос шығады.
---
## Бет өтірік айтқанда {#drift}

[Оқиғалар сабағындағы](week-25.html) «Ауыл кубогының» таблосына екі жазу қосылды: ойынның барысы мен голдың жалпы саны. «Гол!» батырмасын екі рет бас та, үш жазуды салыстыр.

:::live drift
@ height: 260
@ note: `addGoal` ішінде екі жол жетіспейді. `#state` пен `#total` мәтінін де жаңартып көр. Сосын «Қонақтарға гол» деген батырма қосу керек болса, тағы неше жол жазатыныңды сана.
=== script.js
let home = 1;
let guest = 1;

function addGoal() {
  home += 1;
  document.querySelector("#home").textContent = home;
}

document.querySelector("#goal").addEventListener("click", addGoal);
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<section class="board">
  <h1>Ауыл кубогы</h1>
  <p class="score"><span id="home">1</span> : <span id="guest">1</span></p>
  <p id="state">Тең ойын</p>
  <p id="total">Барлығы 2 гол</p>
  <button type="button" id="goal">Гол!</button>
</section>
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.board { max-width: 320px; padding: 16px; border-radius: 14px; background: #f3ead9; }
.board { text-align: center; }
.board h1 { margin: 0; font-size: 1.1rem; }
.score { margin: 8px 0; font-size: 2.6rem; font-weight: 800; color: #8a1f3d; }
button { padding: 10px 22px; font: inherit; }
:::

Есеп 3 : 1 болды, ал астында әлі «Тең ойын» мен «Барлығы 2 гол» тұр. Дерек біреу, бірақ бетте ол үш жерде көрінеді, әр жерін код бөлек жаңартуы керек. Біреуін ұмытсаң, консоль үндемейді, бет жай ғана өтірік айтып тұра береді.

[DOM сабағында](week-24.html) `render` функциясы тізімді әр жолы деректен қайта құрған еді. React осы ойды аяғына жеткізеді: сен беттің дерекке қарай қалай көрінетінін бір рет жазасың, ал бетті сонымен бірдей ұстауды ол өзіне алады.

:::live board
@ height: 230
@ note: `home` мәнін 0 қыл. Бір сан өзгерді, ал үш жазу бірге жаңарды. Енді екеуін теңестіріп көр.
=== App.jsx
import "./style.css";

const home = 3;
const guest = 1;

function verdict() {
  if (home === guest) return "Тең ойын";
  return home > guest ? "Алаң иелері алда" : "Қонақтар алда";
}

export default function App() {
  return (
    <section className="board">
      <h1>Ауыл кубогы</h1>
      <p className="score">{home} : {guest}</p>
      <p>{verdict()}</p>
      <p>Барлығы {home + guest} гол</p>
    </section>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.board { max-width: 320px; padding: 16px; border-radius: 14px; background: #f3ead9; }
.board { text-align: center; }
.board h1 { margin: 0; font-size: 1.1rem; }
.score { margin: 8px 0; font-size: 2.6rem; font-weight: 800; color: #8a1f3d; }
:::

`App` - кәдімгі функция. Ол бетті өзгертпейді, оның сипаттамасын қайтарады. Мұндай функцияны **компонент** (component) дейді. HTML-ге ұқсас жазудың аты - **JSX** (JavaScript XML). Ол тырнақшадағы мәтін емес, кодтың бөлігі, сондықтан ішіне `{home + guest}` деген есеп сыйып тұр.

Айырмасына қара. Бұрын «элементті тап, мәтінін ауыстыр» деген қадамдарды жаздың. Енді «бет мынадай болуы керек» деп нәтижені жаздың. Мұны **декларативті тәсіл** (declarative approach) дейді. Қадам жоқ жерде ұмытылатын қадам да жоқ.

Әзірге деректі кодтың ішінен қолмен өзгертіп отырмыз. Табло батырмаға қалай жауап беретінін [State сабағында](week-41.html) көресің.

:::deep React деген не
React - интерфейс құруға арналған JavaScript **кітапханасы** (library), яғни өз кодыңнан шақыратын дайын функциялар жинағы. Ол браузердің ішінде жоқ, бетпен бірге жүктеледі. Осы беттегі мысалдарда ол дайын тұр.

Ескі мақалалардан `class App extends React.Component` деген жазуды кездестіресің. Ол әлі жұмыс істейді, бірақ жаңа код функциямен жазылады. Бұл кезең React 19 нұсқасына арналған.
:::

## Жақшаның іші - JavaScript {#braces}

Билеттің бағасы да, бос орны да, жолағы да бір `trip` объектісінен шығады.

:::live ticket
@ height: 210
@ note: `people` мәнін 7 қыл: баға да, орын туралы жазу да өзгереді. Сосын `{trip.to}` ішіне `trip.to.toUpperCase()` жаз.
=== App.jsx
import "./style.css";

const trip = { from: "Қарағанды", to: "Балқаш", price: 4200, seats: 45, sold: 39 };
const people = 3;

export default function App() {
  const left = trip.seats - trip.sold;

  return (
    <article className="ticket">
      <h2>{trip.from} - {trip.to}</h2>
      <p>{people} билет: {trip.price * people} ₸</p>
      <progress value={trip.sold} max={trip.seats} aria-label="Сатылған орын" />
      <p>{left >= people ? `Бос орын: ${left}` : "Орын жетпейді"}</p>
    </article>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.ticket { max-width: 340px; padding: 6px 18px; background: #fffaf0; }
.ticket { border: 2px dashed #a87b2d; border-radius: 12px; }
progress { width: 100%; accent-color: #8a1f3d; }
:::

`{` белгісінен бастап JSX тоқтап, JavaScript басталады, `}` белгісінде қайтадан JSX жалғасады. Ортасына **өрнек** (expression) қойылады, яғни бір мән беретін код: айнымалы, есеп, функция шақыру, үштік оператор, үлгі литерал.

`if` пен `for` мән бермейді, сондықтан жақшаға сыймайды. Олар `return` сөзінен бұрын тұрады, дәл `left` айнымалысы сияқты.

| Жақшадағы мән | Бетте не көрінеді |
|---|---|
| сан, мәтін | өзі, `0` де көрінеді |
| `true`, `false`, `null`, `undefined` | ештеңе |
| массив | элементтері бірінен соң бірі |
| объект | қате: `Objects are not valid as a React child` |

:::warn
Жақшаны тырнақшаға алу. `value="{trip.sold}"` деп жазсаң, атрибутқа 39 саны емес, `{trip.sold}` деген мәтін барады да, жолақ бос қалады. Тырнақша дайын мәтінге керек: `className="ticket"`. Есептелетін мәнге жақша жетеді: `value={trip.sold}`.
:::

:::predict spaces
@ height: 100
@ q: Аты мен жасы екі бөлек жолда жазылған. Бетте не көрінеді?
=== App.jsx
const name = "Айша";
const age = 15;

export default function App() {
  return (
    <p>
      {name}
      {age}
    </p>
  );
}
=== options
* «Айша 15», арасында бір бос орын
*! «Айша15», арасында ештеңе жоқ
* «Айша» бір жолда, «15» келесі жолда
* «{name} {age}», жақшаларымен бірге
=== why
HTML-де жаңа жол бір бос орынға айналатын. JSX жаңа жолды шегінісімен бірге алып тастайды. Бос орын керек болса, екеуін бір жолға жаз не араларына `{" "}` қой.
:::

:::note
Жақшадағы мәтінді React HTML деп оқымайды. Біреудің пікірінде `<img onerror=…>` тұрса да, ол код болып орындалмай, әріп болып көрінеді. [DOM сабағындағы](week-24.html#safe) `textContent` сияқты, мұнда қорғаныс әдепкіден қосулы.
:::

## HTML-ден JSX-ке {#rules}

JSX HTML-ге ұқсайды, бірақ одан қатаң. Ұмытылған тегті браузер [үндемей кешіретін](week-0.html#errors), ал JSX бірден қате береді. Мына код HTML файлынан сол күйі көшірілген.

:::live paste
@ error: expected
@ height: 170
@ note: Қатені бір-бірлеп түзет те, әр жолы қайта іске қос. Алдымен үш элементті `<>` мен `</>` арасына ал, сосын `<input>` соңына `/` қой, соңында `class` пен `for` сөздерін кестеден қарап ауыстыр.
=== App.jsx
export default function App() {
  return (
    <h2 class="title">Шаңғы үйірмесі</h2>
    <label for="boot">Аяқ киім өлшемі</label>
    <input id="boot" type="number" min="33" max="46">
  );
}
:::

| HTML | JSX | Себебі |
|---|---|---|
| `class="title"` | `className="title"` | `class` - JavaScript-тің өз сөзі |
| `for="boot"` | `htmlFor="boot"` | `for` - циклдің сөзі |
| `<input>`, `<img>`, `<br>` | `<input />`, `<img />`, `<br />` | әр тег жабылады |
| `style="color: red"` | `style={{ color: "red" }}` | мәтін емес, объект |
| `tabindex`, `stroke-width` | `tabIndex`, `strokeWidth` | екінші сөз бас әріппен |
| `<!-- ескерту -->` | `{/* ескерту */}` | JavaScript түсініктемесі |

`aria-label` мен `data-price` сияқты атрибуттар дефисімен сол күйі қалады. `style` мәніндегі екі жақшаның сыртқысы JavaScript-ті ашады, ішкісі - объектінің өзі.

Бірінші қате неге шықты? Функция бір ғана мән қайтара алады, ал қатар тұрған үш элемент - үш мән. Сондықтан компоненттің бір **түбір элементі** (root element) болады. Оған бола артық `<div>` қосқың келмесе, **фрагмент** (fragment) бар: `<>` пен `</>` элементтерді біріктіреді, бірақ бетте өзі көрінбейді.

:::predict blank
@ height: 100
@ q: JSX `return` сөзінің астынан басталды. Бетте не көрінеді?
=== App.jsx
export default function App() {
  return
    <section>
      <h1>Қош келдің!</h1>
    </section>;
}
=== options
* «Қош келдің!» деген тақырып
* Қызыл түсті қате хабары
* «undefined» деген сөз
*! Ештеңе: бет бос, қате туралы хабар да жоқ
=== why
Жол `return` сөзімен бітсе, JavaScript оның соңына нүктелі үтір өзі қояды. Функция ештеңе қайтармайды, ал React оны «көрсететін нәрсе жоқ» деп түсінеді. Көп жолды JSX-ті `return (` мен `);` арасына жаз.
:::

## Бөлшектен құралған үй {#yurt}

Киіз үйдің сүйегі кереге, уық, шаңырақ және есіктен құралады. Әр бөлшегі бөлек жасалып, соңында бірге тігіледі. Компоненттен құралған бет те солай.

:::live yurt
@ height: 260
@ note: `App.jsx` ішіндегі `<Shanyraq />` жолын өшіріп көр. Сосын `parts.jsx` ішінде есіктің `fill` түсін `#1d5b79` қыл. Соңында `<Esik />` жолын `<Kerege />` жолынан жоғары қой: есік неге керегенің артына түсті?
=== App.jsx
import { Uyq, Kerege, Shanyraq, Esik } from "./parts.jsx";

export default function App() {
  return (
    <svg viewBox="20 15 200 130" width="300" role="img" aria-label="Киіз үйдің сүйегі">
      <Uyq />
      <Kerege />
      <Shanyraq />
      <Esik />
    </svg>
  );
}
=== parts.jsx
export function Uyq() {
  let lines = "";
  for (let i = 0; i <= 12; i++) {
    lines += `M${30 + i * 15} 86 Q${48 + i * 12} 52 ${102 + i * 3} 32 `;
  }
  return <path d={lines} stroke="#c98b45" strokeWidth="2.5" fill="none" />;
}

export function Kerege() {
  let lines = "";
  for (let x = 30; x < 210; x += 15) {
    lines += `M${x} 86 l15 50 M${x + 15} 86 l-15 50 `;
  }
  return <path d={lines} stroke="#a0642c" strokeWidth="2.5" fill="none" />;
}

export function Shanyraq() {
  return (
    <ellipse cx="120" cy="30" rx="24" ry="8" fill="#fff8ea" stroke="#8a1f3d" strokeWidth="4" />
  );
}

export function Esik() {
  return <rect x="102" y="88" width="36" height="48" rx="2" fill="#8a1f3d" />;
}
:::

`<Kerege />` деген тег HTML-де жоқ, ол - сенің функцияң. React оны көргенде `Kerege` функциясын шақырып, қайтарған сипаттамасын сол орынға қояды. Осылай компоненттің ішінде компонент тұрып, ағаш шығады:

```text
App
  Uyq
  Kerege
  Shanyraq
  Esik
```

Циклдер `return` сөзінен бұрын жұмыс істеп, `d` атрибутына керек мәтінді жинайды, JSX оның дайын нәтижесін ғана алады. Мұндағы `Q` - қисық сызық, ал кіші `l` қаламды тұрған жерінен есептеп жүргізеді.

Бөлшектер басқа файлда тұр, `App.jsx` оларды [модуль сабағындағыдай](week-29.html) `import` арқылы алады. Файлда бір ғана негізгі компонент болса, оны `App` сияқты `export default` деп шығарған ыңғайлы.

:::warn
Компоненттің атын кіші әріппен бастау. `<esik />` деп жазсаң, React оны өз функцияң емес, HTML тегі деп ұғады. Ондай тег жоқ, сондықтан бөлшек бетте көрінбей қалады. Кәдімгі бетте консоль `start its name with an uppercase letter` деп ескертеді.
:::

Бір компонентті қайта-қайта қолдануға болады. Бірақ әзірге әр `<Esik />` бірдей шығады. Түсі мен өлшемі әртүрлі үйлерден тұратын ауылды [келесі сабақта](week-40.html) тігесің.

## React бетке қалай түседі {#mount}

Бұған дейінгі мысалдарда бір `App.jsx` жетіп тұрды. Нағыз жобада оны бетке қоятын тағы екі файл бар.

:::live mount
@ height: 130
@ note: `index.html` ішіндегі `id="root"` мәнін `id="app"` қыл. Қатені оқы да, `main.jsx` файлындағы селекторды соған сай түзет.
=== main.jsx
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

createRoot(document.querySelector("#root")).render(<App />);
=== App.jsx
export default function App() {
  return <h1>Бүгін асханада қуырдақ</h1>;
}
=== index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Асхана</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="main.jsx"></script>
</body>
</html>
:::

HTML файлында бос `<div id="root">` қана бар. `createRoot` сол орынды React-ке береді, `render` ішіне бірінші компонентті қояды. Осы беттегі басқа мысалдарға бұл екі файлды зертхана өзі қосады, саған `App.jsx` жетеді.

Браузер JSX-ті түсінбейді. Код іске қосылмас бұрын әр тег функция шақыруына айналады:

```js
// жазғаның: <h1 className="big">Сәлем</h1>
jsx("h1", { className: "big", children: "Сәлем" })
```

Шақырудан элемент емес, `{ type: "h1", props: { … } }` түріндегі жеңіл объект шығады. Дерек өзгергенде React жаңа объектілерді ескісімен салыстырып, беттің айырмасы бар жерін ғана түзетеді.

Өз компьютеріңде JSX-ті [TypeScript жобасындағы](week-37.html#own) таныс құрастырушы, Vite аударады. Тек үлгісі басқа болады.

:::do
1. VS Code терминалында жоба жаса: `npm create vite@latest tablo -- --template react --no-interactive`. Сұрақ шықса, framework - React, variant - JavaScript деп жауап бер.
2. Бумасына кіріп, пакеттерін жүкте: `cd tablo`, сосын `npm install`.
3. `npm run dev` деп жаз да, шыққан мекенжайды браузерде аш. Дайын үлгі беті көрінеді.
4. `src/App.jsx` ішін тазалап, осы сабақтағы екінші таблоны қой. Оның `style.css` файлын да `src` бумасында құр.
5. Файлды сақта: бет өзі жаңарады. `home` мәнін өзгертіп көр.
:::

`index.html` мен `src/main.jsx` файлдарын аш: екеуі де таныс. `main.jsx` ішіндегі `<StrictMode>` жобаны жасап жатқанда компонентті әдейі екі рет шақырады, сондықтан `console.log` екі рет шығады. Мұның не үшін керегін келесі сабақта көресің.

:::task film
@ level: 1
@ title: Кино билеті
=== text
Кинотеатрдың қосымшасы билетті экранға шығарады. Дерегі `ticket` объектісінде тұр. `App` компоненті оны `<article className="ticket">` ішінде көрсетсін:

- `<h2>` ішінде фильмнің аты;
- бірінші `<p>`: «3-зал, 7-қатар, 12-орын»;
- екінші `<p>`, класы `price`: «Бағасы: 1800 ₸».

Атты да, сандарды да JSX ішіне қолмен жазба, объектіден ал.
=== start App.jsx
import "./style.css";

const ticket = { film: "Дала дауысы", hall: 3, row: 7, seat: 12, price: 1800 };

export default function App() {
  return (
    <article className="ticket">

    </article>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.ticket { max-width: 300px; padding: 4px 18px; background: #f3ead9; }
.ticket { border-left: 8px dotted #8a1f3d; }
.price { font-weight: 700; color: #8a1f3d; }
=== ref App.jsx
import "./style.css";

const ticket = { film: "Дала дауысы", hall: 3, row: 7, seat: 12, price: 1800 };

export default function App() {
  return (
    <article className="ticket">
      <h2>{ticket.film}</h2>
      <p>{ticket.hall}-зал, {ticket.row}-қатар, {ticket.seat}-орын</p>
      <p className="price">Бағасы: {ticket.price} ₸</p>
    </article>
  );
}
=== tests
- `<h2>` ішінде фильмнің аты тұр :: text($(".ticket h2")) === "Дала дауысы"
- Бірінші абзацта орын толық жазылған :: text($(".ticket p")) === "3-зал, 7-қатар, 12-орын"
- Екінші абзацта баға тұр, класы `price` :: text($(".ticket p.price")) === "Бағасы: 1800 ₸"
- Мәндер объектіден алынған :: ["Дала дауысы", "1800"].every((x) => src("App.jsx").split(x).length === 2) || "Фильмнің аты мен бағасы кодта бір рет қана, объектінің ішінде тұруы керек. Қалған жерде ticket.film, ticket.price деп жаз"
- Консольде ескерту жоқ :: { const w = logs.find((x) => /^Invalid|^The tag/.test(x)); return !w || `Консоль ескертіп тұр: ${w}`; }
=== hints
- Билет мысалына қайта қара: JSX ішінде объектінің өрісі жүйелі жақшаға алынады.
- Бір абзацқа бірнеше жақша сыяды, араларына кәдімгі мәтін жазыла береді: `{ticket.hall}-зал, …`.
- Соңғы абзац мынадай болады: `<p className="price">Бағасы: {ticket.price} ₸</p>`.
=== after
Кассир басқа билет сатса, `ticket` объектісі ғана ауысады, JSX сол күйі қалады. Компонент бір билетті емес, билеттің қалай көрінетінін сипаттайды.
:::

:::task puppy
@ level: 1
@ type: fix
@ title: Хабарландыру HTML-ден көшірілді
=== text
Дана күшігі туралы хабарландыруды бұрын HTML-мен жазған, енді соны компонентке көшірді. Бет ашылмай қалды. Төрт жерін түзет, сөздерін өзгертпе:

- тақырып, сурет және абзац артық тегсіз, фрагментпен біріктірілген;
- барлық тег жабылған;
- тақырыптың `alert` класы сақталған, консольде ескерту жоқ;
- абзацтың түсі - `#8f1d1d`.
=== start App.jsx
import "./style.css";

export default function App() {
  return (
    <h1 class="alert">Күшік жоғалды</h1>
    <img src="kushik.svg" alt="Бір құлағы қара ақ күшік" width="180">
    <p style="color: #8f1d1d">Аты - Ақтөс, қызыл қарғыбауы бар. Көрсең, 7-пәтерге хабар бер.</p>
  );
}
=== ro kushik.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">
  <rect width="120" height="100" rx="12" fill="#cfe6f2"/>
  <ellipse cx="60" cy="58" rx="30" ry="27" fill="#ffffff"/>
  <path d="M34 40 Q18 34 24 66 Q34 62 38 46z" fill="#2b2320"/>
  <path d="M86 40 Q102 34 96 66 Q86 62 82 46z" fill="#e9ddc7"/>
  <circle cx="50" cy="52" r="4" fill="#2b2320"/>
  <circle cx="70" cy="52" r="4" fill="#2b2320"/>
  <ellipse cx="60" cy="64" rx="6" ry="4.5" fill="#2b2320"/>
  <path d="M60 69 q0 8 -8 7 M60 69 q0 8 8 7" fill="none" stroke="#2b2320" stroke-width="2.5"/>
  <path d="M38 80 Q60 92 82 80" fill="none" stroke="#b3261e" stroke-width="6"/>
</svg>
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.alert { padding: 8px 14px; color: #ffffff; background: #8f1d1d; }
=== ref App.jsx
import "./style.css";

export default function App() {
  return (
    <>
      <h1 className="alert">Күшік жоғалды</h1>
      <img src="kushik.svg" alt="Бір құлағы қара ақ күшік" width="180" />
      <p style={{ color: "#8f1d1d" }}>
        Аты - Ақтөс, қызыл қарғыбауы бар. Көрсең, 7-пәтерге хабар бер.
      </p>
    </>
  );
}
=== tests
- Бет ашылды: тақырып, сурет және абзац бар :: ($$("h1").length === 1 && $$("img").length === 1 && $$("p").length === 1) || "Бет әлі бос. Консольдегі бірінші қатені оқып, соны түзет те, қайта іске қос"
- Тақырып пен абзацтың мәтіні сақталған :: text($("h1")) === "Күшік жоғалды" && text($("p")) === "Аты - Ақтөс, қызыл қарғыбауы бар. Көрсең, 7-пәтерге хабар бер."
- Үшеуі артық тегсіз біріктірілген :: $("h1").parentElement.id === "root" || `Үшеуі <${$("h1").parentElement.localName}> ішінде тұр. Оның орнына <> мен </> жаз`
- `alert` класы сақталған :: $("h1").matches(".alert") || "Тақырыпта alert класы жоқ"
- Абзацтың түсі - `#8f1d1d` :: color($("p")) === "#8f1d1d"
- Консольде ескерту жоқ :: { const w = logs.find((x) => /^Invalid/.test(x)); return !w || `Консоль ескертіп тұр: ${w}`; }
=== hints
- Консоль қатені бір-бірлеп береді. Біріншісі - қатар тұрған элементтер туралы: оларды бір түбірге жинау керек.
- HTML-ден JSX-ке кестесін аш. Саған одан үш жол керек: `class`, жабылмайтын тег және `style`.
- Абзацтың ашатын тегі мынадай болады: `<p style={{ color: "#8f1d1d" }}>`.
=== after
Алғашқы екі қатені код іске қосылмай тұрып синтаксис тексеруі тапты, ал `style` мен `class` туралы React-тің өзі айтты. HTML көшірген сайын осы төртеуін тексеруге дағдылан.
:::

:::task scooter
@ level: 2
@ title: Самокаттың заряды жете ме
=== text
Самокат жалға беретін қосымшаның карточкасын жаса. `scooter` объектісі берілген, 1% заряд 0,5 км жолға жетеді.

`<article className="card">` ішінде мыналар тұрсын:

- `<h2>` - самокаттың аты;
- `<progress>` - `value` мәні заряд, `max` мәні 100, `aria-label` мәтіні «Заряды»;
- класы `range` болатын `<p>` - «Тағы 32 км жүреді»;
- класы `cost` болатын `<p>` - «20 минут: 900 ₸»;
- класы `advice` болатын `<p>` - `advice(scooter.battery)` функциясының жауабы.

`advice(battery)` заряд 15-тен аз болса, «Басқасын таңда», 15-39 болса, «Қысқа жолға жетеді», 40 не одан көп болса, «Жолға дайын» қайтарады. Жол мен ақыны код есептесін.
=== start App.jsx
import "./style.css";

const scooter = { name: "Көкжал-7", battery: 64, price: 45, minutes: 20 };

function advice(battery) {
  // үш жауаптың бірін қайтар
}

export default function App() {
  return (
    <article className="card">
      <h2>{scooter.name}</h2>
    </article>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
.card { max-width: 300px; padding: 6px 18px; border-radius: 14px; background: #e4efe0; }
progress { width: 100%; height: 18px; accent-color: #1c6236; }
.advice { font-weight: 700; color: #1c6236; }
=== ref App.jsx
import "./style.css";

const scooter = { name: "Көкжал-7", battery: 64, price: 45, minutes: 20 };

function advice(battery) {
  if (battery < 15) return "Басқасын таңда";
  if (battery < 40) return "Қысқа жолға жетеді";
  return "Жолға дайын";
}

export default function App() {
  return (
    <article className="card">
      <h2>{scooter.name}</h2>
      <progress value={scooter.battery} max={100} aria-label="Заряды" />
      <p className="range">Тағы {scooter.battery / 2} км жүреді</p>
      <p className="cost">{scooter.minutes} минут: {scooter.minutes * scooter.price} ₸</p>
      <p className="advice">{advice(scooter.battery)}</p>
    </article>
  );
}
=== tests
- Аты `<h2>` ішінде :: text($(".card h2")) === "Көкжал-7"
- Жолақта заряд тұр, толық мөлшері 100 :: ($(".card progress").value === 64 && $(".card progress").max === 100) || `Жолақта value = ${$(".card progress").getAttribute("value")}, max = ${$(".card progress").getAttribute("max")}. Санды тырнақшасыз, жақшамен бер`
- Жолақтың `aria-label` мәтіні бар :: $(".card progress").getAttribute("aria-label") === "Заряды"
- Неше километр жүретіні жазылған :: text($(".card p.range")) === "Тағы 32 км жүреді"
- Сапардың ақысы жазылған :: text($(".card p.cost")) === "20 минут: 900 ₸"
- `advice` шекарадағы сандарда да дұрыс :: { const r = [0, 14, 15, 39, 40, 100].map((x) => advice(x)); return eq(r, ["Басқасын таңда", "Басқасын таңда", "Қысқа жолға жетеді", "Қысқа жолға жетеді", "Жолға дайын", "Жолға дайын"]) || `0, 14, 15, 39, 40, 100 зарядқа шыққан жауаптар: ${r.join("; ")}`; }
- Кеңес бетте көрінеді :: text($(".card p.advice")) === "Жолға дайын"
- Жол мен ақы есептелген, қолмен жазылмаған :: !/(^|\D)(32|900)(\D|$)/.test(src("App.jsx")) || "Кодта дайын 32 не 900 тұр. Оларды scooter өрістерінен есепте"
=== hints
- Алдымен `advice` функциясын бітір: ішінде JSX жоқ, кәдімгі `if` пен `return`.
- Есепті жақшаның ішінде жасауға болады: жолы `scooter.battery / 2`, ақысы минут пен бағаның көбейтіндісі.
- Жолақ пен кеңес: `<progress value={scooter.battery} max={100} aria-label="Заряды" />` және `<p className="advice">{advice(scooter.battery)}</p>`.
=== after
`if` жақшаға сыймайды, бірақ `if` бар функцияны шақыру - өрнек, ол сыяды. Шартың ұзарса, оны осылай бөлек функцияға шығар.
:::

:::task planet
@ level: 2
@ type: fix
@ title: Планетарий беті неге бос
=== text
Тимур планетарийдің келесі сеансын бетке шығармақ болды. Бет бос, консоль да үндемейді. Кодта төрт қате бар, біріншісі түзелгенше қалғаны көрінбейді.

Дұрысталған бетте:

- `<h2>` ішінде «Сатурнның сақиналары»;
- `<p>` ішінде «Ұзақтығы: 35 минут»;
- `<progress>` жолағының `value` мәні 48, `max` мәні 60;
- жолақ бұрынғыдай бөлек компоненттен шығады, оның атын `Hall` қыл.
=== start App.jsx
import "./style.css";

const show = { title: "Сатурнның сақиналары", minutes: 35, seats: 60, sold: 48 };

function hall() {
  return <progress value="{show.sold}" max={show.seats} aria-label="Толған орын" />;
}

export default function App() {
  return
    <section>
      <h2>{show.title}</h2>
      <p>Ұзақтығы: show.minutes минут</p>
      <hall />
    </section>;
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #f1ecff; background-color: #141b38; }
body { background-image: radial-gradient(#ffffff 1px, transparent 1.5px); }
body { background-size: 57px 43px; }
section { max-width: 320px; padding: 4px 20px 20px; border-radius: 14px; background: #26305c; }
progress { width: 100%; accent-color: #ffd36b; }
=== ref App.jsx
import "./style.css";

const show = { title: "Сатурнның сақиналары", minutes: 35, seats: 60, sold: 48 };

function Hall() {
  return <progress value={show.sold} max={show.seats} aria-label="Толған орын" />;
}

export default function App() {
  return (
    <section>
      <h2>{show.title}</h2>
      <p>Ұзақтығы: {show.minutes} минут</p>
      <Hall />
    </section>
  );
}
=== tests
- Бет бос емес, тақырыбы шықты :: ($$("h2").length === 1 && text($("h2")) === "Сатурнның сақиналары") || "Бет бос: App ештеңе қайтармай тұр. return сөзі тұрған жолға қара"
- Ұзақтығы санмен жазылған :: text($("p")) === "Ұзақтығы: 35 минут"
- Жолақ компоненттен шықты :: ($$("progress").length === 1 && $$("hall").length === 0) || "Бетте <hall> деген тег тұр: React оны компонент деп танымады. Аты қандай әріптен басталуы керек?"
- Жолақта 60 орынның 48-і толған :: ($("progress").value === 48 && $("progress").max === 60) || `Қазір value = ${$("progress").getAttribute("value")}, max = ${$("progress").getAttribute("max")}`
- Компоненттің аты - `Hall` :: typeof Hall === "function" && /<Hall[\s/>]/.test(src("App.jsx")) || "Hall функциясын жария етіп, App ішінде <Hall /> деп қолдан"
=== hints
- Бос беттің себебін алдыңғы болжау сұрағынан ізде: жол `return` сөзімен бітпеуі керек.
- Бет шыққан соң мәтінге қара: `show.minutes` әріп болып тұр. Жақша жоқ жерде JSX бәрін мәтін деп оқиды. Ал тырнақшадағы жақша да - мәтін.
- Соңғысы: функцияның аты да, тегі де бас әріптен басталсын, `function Hall()` және `<Hall />`.
=== after
Төрт қатенің екеуінде консоль мүлде үндемеді. Мұндайда бетке қарап, «қай мән шықпай тұр, ол JSX-те қалай жазылған?» деп сұра.
:::

:::task museum
@ level: 2
@ title: Бір файлды төртке бөл
=== text
Мұражайдың беті дұрыс жұмыс істейді, бірақ бәрі бір файлда. Оны бөлшектеп шық:

- `Header.jsx`, `Hours.jsx`, `Rules.jsx` файлдарының әрқайсысы аты файлымен бірдей бір компонентті `export default` арқылы шығарады;
- `App.jsx` ішінде тек импорт пен осы үш компонент қалады, бірде-бір сөйлем қалмайды;
- беттің көрінісі мен бөліктердің реті өзгермейді.
=== start App.jsx
import "./style.css";

export default function App() {
  return (
    <main>
      <header>
        <h1>Көне қала мұражайы</h1>
        <p>Отырар көшесі, 5</p>
      </header>
      <section className="hours">
        <h2>Жұмыс уақыты</h2>
        <p>Сейсенбіден жексенбіге дейін, 10:00-18:00</p>
      </section>
      <section className="rules">
        <h2>Ереже</h2>
        <p>Жәдігерге қол тигізбе, суретті жарқылсыз түсір.</p>
      </section>
    </main>
  );
}
=== start Header.jsx
// Header компонентін осы жерге көшір
=== start Hours.jsx
// Hours компоненті
=== start Rules.jsx
// Rules компоненті
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
header { padding: 10px 18px; color: #fffaf0; background: #5b1a2c; }
section { padding: 0 18px; }
.rules { border-left: 5px solid #a87b2d; }
=== ref App.jsx
import "./style.css";
import Header from "./Header.jsx";
import Hours from "./Hours.jsx";
import Rules from "./Rules.jsx";

export default function App() {
  return (
    <main>
      <Header />
      <Hours />
      <Rules />
    </main>
  );
}
=== ref Header.jsx
export default function Header() {
  return (
    <header>
      <h1>Көне қала мұражайы</h1>
      <p>Отырар көшесі, 5</p>
    </header>
  );
}
=== ref Hours.jsx
export default function Hours() {
  return (
    <section className="hours">
      <h2>Жұмыс уақыты</h2>
      <p>Сейсенбіден жексенбіге дейін, 10:00-18:00</p>
    </section>
  );
}
=== ref Rules.jsx
export default function Rules() {
  return (
    <section className="rules">
      <h2>Ереже</h2>
      <p>Жәдігерге қол тигізбе, суретті жарқылсыз түсір.</p>
    </section>
  );
}
=== tests
- Бет бұрынғыдай көрінеді :: eq($$("main h1, main h2, main p").map(text), ["Көне қала мұражайы", "Отырар көшесі, 5", "Жұмыс уақыты", "Сейсенбіден жексенбіге дейін, 10:00-18:00", "Ереже", "Жәдігерге қол тигізбе, суретті жарқылсыз түсір."]) || `Беттегі мәтіндердің реті не өзі өзгерді: ${$$("h1, h2, p").map(text).join(" | ").slice(0, 160)}`
- Тегтері мен кластары сақталған :: ($$("main > header").length === 1 && $$("main > .hours").length === 1 && $$("main > .rules").length === 1) || "<main> ішінде қатарынан header, .hours және .rules тұруы керек"
- `Header.jsx` ішінде `Header` компоненті бар :: (/export/.test(src("Header.jsx")) && /Отырар/.test(src("Header.jsx"))) || "Header.jsx әлі бос не export default жоқ"
- `Hours.jsx` ішінде `Hours` компоненті бар :: (/export/.test(src("Hours.jsx")) && /10:00/.test(src("Hours.jsx"))) || "Hours.jsx әлі бос не export default жоқ"
- `Rules.jsx` ішінде `Rules` компоненті бар :: (/export/.test(src("Rules.jsx")) && /Жәдігер/.test(src("Rules.jsx"))) || "Rules.jsx әлі бос не export default жоқ"
- `App.jsx` үшеуін де қолданады, мәтін қалмаған :: { const s = src("App.jsx"), no = ["Header", "Hours", "Rules"].filter((x) => !new RegExp("<" + x + "[\\s/>]").test(s)); if (no.length) return `App.jsx ішінде <${no[0]} /> жоқ`; return !/<(h1|h2|p)[\s>]/.test(s) || "App.jsx ішінде әлі h1, h2 не p қалды. Оларды өз файлына көшір"; }
=== hints
- Бір бөлігінен баста, мысалы `<header>`. Оны толық қиып алып, `Header.jsx` ішіндегі функцияның `return (…)` жақшасына қой.
- Әр файлда `export default function Header()` түріндегі бір функция болады. `App.jsx` оны `import Header from "./Header.jsx";` деп алады.
- Соңында `App` мынадай: `<main>` ішінде `<Header />`, `<Hours />`, `<Rules />`. Стильдің импорты `App.jsx` ішінде қала береді.
=== after
Бет бір таңбаға да өзгерген жоқ, бірақ енді ережені түзету үшін жүз жолдың ішінен іздемейсің, `Rules.jsx` файлын ашасың.
:::

:::task frost
@ level: 3
@ title: Аязды апта
=== text
Метеостанция апта бойғы түнгі температураны `nights` массивіне жазды. Бетті осы массивтен шығар.

Алдымен `App.jsx` ішінде екі функция жаз:

- `mean(list)` - орташа температура, мәтін түрінде, бір ондық таңбамен және үтірмен: `mean([-4, -5])` нәтижесі - `"-4,5"`;
- `verdict(list)` - тізімде −15 не одан суық түн болса, `"Қатты аяз"`, болмаса, `"Жұмсақ апта"`.

Сосын `<section className="week">` ішінде мынаны көрсет:

- `<h1>` - `verdict` нәтижесі;
- класы `cold` болатын `<p>` - «Ең суық түн: -18 градус»;
- класы `mean` болатын `<p>` - «Орташа: -6,9 градус»;
- класы `count` болатын `<p>` - «Аязды түн: 5», 0-ден төмен түндердің саны;
- `<progress>` - `value` мәні аязды түн саны, `max` мәні барлық түн саны, `aria-label` мәтіні «Аязды түндер».
=== start App.jsx
import "./style.css";
import { nights } from "./nights.js";

function mean(list) {
  // орташа температура, мәтін
}

function verdict(list) {
  // "Қатты аяз" не "Жұмсақ апта"
}

export default function App() {
  return (
    <section className="week">
      <h1>{verdict(nights)}</h1>
    </section>
  );
}
=== ro nights.js
export const nights = [-7, 1, -12, -18, -11, 2, -3];
=== ro style.css
body { font-family: system-ui, sans-serif; color: #17324a; }
.week { max-width: 320px; padding: 8px 20px 16px; border-radius: 14px; }
.week { background: linear-gradient(#e6f1f8, #cfe2ef); }
progress { width: 100%; accent-color: #1d5b79; }
=== ref App.jsx
import "./style.css";
import { nights } from "./nights.js";

function mean(list) {
  const sum = list.reduce((total, t) => total + t, 0);
  return (sum / list.length).toFixed(1).replace(".", ",");
}

function verdict(list) {
  return list.some((t) => t <= -15) ? "Қатты аяз" : "Жұмсақ апта";
}

export default function App() {
  const frosty = nights.filter((t) => t < 0).length;

  return (
    <section className="week">
      <h1>{verdict(nights)}</h1>
      <p className="cold">Ең суық түн: {Math.min(...nights)} градус</p>
      <p className="mean">Орташа: {mean(nights)} градус</p>
      <p className="count">Аязды түн: {frosty}</p>
      <progress value={frosty} max={nights.length} aria-label="Аязды түндер" />
    </section>
  );
}
=== tests
- `mean` басқа тізімдерде де дұрыс :: { const r = [[-4, -5], [3], [0, 1, 1]].map((x) => mean(x)); return eq(r, ["-4,5", "3,0", "0,7"]) || `[-4, -5], [3] және [0, 1, 1] тізімдеріне ${JSON.stringify(r)} шықты, ["-4,5", "3,0", "0,7"] болуы керек`; }
- `verdict` −15 градуста да «Қатты аяз» дейді :: { const r = [[-15, 2], [-14, 2], [-30], [5]].map((x) => verdict(x)); return eq(r, ["Қатты аяз", "Жұмсақ апта", "Қатты аяз", "Жұмсақ апта"]) || `[-15, 2], [-14, 2], [-30], [5] тізімдеріне шыққаны: ${r.join("; ")}`; }
- Тақырыпта аптаның бағасы тұр :: text($(".week h1")) === "Қатты аяз"
- Ең суық түн табылған :: text($(".week .cold")) === "Ең суық түн: -18 градус"
- Орташа температура жазылған :: text($(".week .mean")) === "Орташа: -6,9 градус"
- Аязды түндер саналған :: text($(".week .count")) === "Аязды түн: 5"
- Жолақта 7 түннің 5-і :: ($(".week progress").value === 5 && $(".week progress").max === 7) || `Жолақта value = ${$(".week progress").getAttribute("value")}, max = ${$(".week progress").getAttribute("max")}`
- Бетте бірде-бір сан қолмен жазылмаған :: !/(-18|6,9|6\.9|value=\{5\}|max=\{7\}|түн: 5)/.test(src("App.jsx")) || "Дайын санды жазба: массив ауысса, бет қайтадан өтірік айтады"
=== hints
- Алдымен функцияларды бітіріп, консольден тексер: `console.log(mean([-4, -5]))`. JSX-ке содан кейін кіріс.
- Орташа мән - қосындыны ұзындыққа бөлу: `reduce`, сосын `toFixed(1)` және `replace(".", ",")`. «Бар ма?» деген сұраққа `some` жауап береді.
- Ең кішісі - `Math.min(...nights)`. Аязды түн санын `return` алдында `const frosty = nights.filter((t) => t < 0).length;` деп сақта: ол екі жерде керек.
=== after
Есептің бәрі `return` алдында не бөлек функцияда, JSX дайын мәнді ғана орналастырады. `frosty` екі жерде көрінеді, бірақ бір рет есептелді, сондықтан екеуі ешқашан қайшы келмейді.
:::

:::task stamp
@ level: 3
@ title: Өз пошта маркаң
=== text
Өзің сүйетін жердің, жануардың не мерекенің пошта маркасын шығар. Суретін де, сөздерін де өзің ойлап тап, ал құрылымы мынадай болсын:

- `stamp` объектісінде кемінде `title`, `price` және `year` өрістері бар;
- `App` ішінде `<article className="stamp">` тұрады. Онда `<h2>` ішінде `title`, төменірек баға мен жыл көрінеді, бәрі объектіден алынады;
- марканың жасын код айтады: `year` 2000-нан кіші болса, «Сирек марка», әйтпесе «Жаңа марка» деген жазу шығады;
- суретті `Picture` компоненті қайтарады: `role="img"` мен бос емес `aria-label` бар `<svg>`;
- суреттің ішінде өзіңнің кемінде екі компонентің қолданылған, мысалы `Sun` мен `Lake`.

Түсі мен жиегін `style.css` ішінде өзгерте аласың.
=== start App.jsx
import "./style.css";

const stamp = { title: "Алакөл", price: 150, year: 2026 };

function Lake() {
  return <path d="M0 70 q15 -8 30 0 t30 0 t30 0 t30 0 V100 H0 z" fill="#1d5b79" />;
}

function Picture() {
  return (
    <svg viewBox="0 0 120 100" role="img" aria-label="Көл">
      <Lake />
    </svg>
  );
}

export default function App() {
  return (
    <article className="stamp">
      <Picture />
    </article>
  );
}
=== start style.css
body { font-family: system-ui, sans-serif; color: #2b2320; background: #d9cdb8; }
.stamp { width: 200px; margin: 16px auto; padding: 12px; }
.stamp { background: #fffaf0; outline: 6px dotted #d9cdb8; }
.stamp svg { display: block; width: 100%; background: #f6d9a8; }
.stamp h2 { margin: 10px 0 0; }
=== ref App.jsx
import "./style.css";

const stamp = { title: "Алакөл", price: 150, year: 1996 };

function Sun() {
  return <circle cx="88" cy="28" r="13" fill="#d9822b" />;
}

function Mountain() {
  return <path d="M0 70 L30 30 L52 58 L76 26 L120 70 z" fill="#7a8f5c" />;
}

function Lake() {
  return <path d="M0 70 q15 -8 30 0 t30 0 t30 0 t30 0 V100 H0 z" fill="#1d5b79" />;
}

function Picture() {
  return (
    <svg viewBox="0 0 120 100" role="img" aria-label="Таудың етегіндегі көл">
      <Sun />
      <Mountain />
      <Lake />
    </svg>
  );
}

export default function App() {
  return (
    <article className="stamp">
      <Picture />
      <h2>{stamp.title}</h2>
      <p>{stamp.price} ₸, {stamp.year} жыл</p>
      <p>{stamp.year < 2000 ? "Сирек марка" : "Жаңа марка"}</p>
    </article>
  );
}
=== tests
- `stamp` ішінде `title`, `price`, `year` бар :: (typeof stamp.title === "string" && stamp.title.trim() !== "" && Number(stamp.price) > 0 && Number(stamp.year) > 1800) || "stamp объектісінде title - мәтін, price мен year - сан болуы керек"
- `<h2>` ішінде марканың аты :: $$(".stamp h2").length > 0 && text($(".stamp h2")) === stamp.title.replace(/\s+/g, " ").trim() || `<h2> ішінде stamp.title тұруы керек: «${stamp.title}»`
- Баға мен жыл көрінеді :: { const t = text($(".stamp")).replace(/\s/g, ""); return (t.includes(String(stamp.price)) && t.includes(String(stamp.year))) || `Маркада ${stamp.price} пен ${stamp.year} сандары көрінуі керек`; }
- Жазуы жылына сай :: { const want = stamp.year < 2000 ? "Сирек марка" : "Жаңа марка", bad = stamp.year < 2000 ? "Жаңа марка" : "Сирек марка", t = text($(".stamp")); if (!t.includes(want)) return `${stamp.year} жылғы маркада «${want}» деген жазу болуы керек`; return !t.includes(bad) || "Екі жазудың екеуі де шығып тұр, біреуі ғана керек"; }
- Екі жазуды да код біледі :: (/Сирек марка/.test(src("App.jsx")) && /Жаңа марка/.test(src("App.jsx")) && /stamp\.year|year\b[^;]*2000|2000/.test(src("App.jsx"))) || "Жазуды жылға қарап таңдайтын шарт керек: year мәнін 2000-мен салыстыр"
- Суреттің `aria-label` мәтіні бар :: ($(".stamp svg").getAttribute("role") === "img" && ($(".stamp svg").getAttribute("aria-label") || "").trim() !== "") || "<svg> тегіне role=\"img\" мен суретті сипаттайтын aria-label керек"
- Суретте кемінде екі өз компонентің бар :: { const used = [...new Set([...src().matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]))].filter((n) => n !== "Picture"); return ($$(".stamp svg *").length >= 2 && used.length >= 2) || `Picture ішінде қолданылған компоненттер: ${used.join(", ") || "жоқ"}. Кемінде екеу керек`; }
- Консольде қате жоқ :: { const w = logs.find((x) => /^Invalid|^The tag|is not defined/.test(x)); return !w || `Консольде: ${w}`; }
=== hints
- Дайын көлден баста: жанына `Sun` деген функция қосып, ол бір `<circle … />` қайтарсын. Сосын оны `Picture` ішінде `<Sun />` деп қолдан.
- SVG элементтерінің кейінгісі алдыңғысының үстіне салынады. Аспандағы нәрсені жоғары, жақындағысын төмен жаз.
- Жазуы мынадай бола алады: `<p>{stamp.year < 2000 ? "Сирек марка" : "Жаңа марка"}</p>`. `year` мәнін 1995 қылып, екінші жазу да шығатынын көр.
=== after
Суреттің бөлшектері бір-бірін білмейді: `Sun` түсін өзгерткенде `Lake` бұзылмайды. Беттің үлкен бөліктері де осылай бөлінеді, тек олар шеңбер емес, мәзір, тізім, форма болады.
:::

:::quiz
1. Бетте бір бағаны үш элемент көрсетіп тұр. `textContent` арқылы біреуі ғана жаңарды. Не болады?
a) Қалған екі элементті браузер өзі жаңартып қояды
b) Консольге `TypeError` қатесі шығып, код тоқтайды
c) Үш элемент те бұрынғы бағаға өзі қайтады
d) Бетте екі түрлі баға қатар тұра береді !
> Браузер үш элементтің бір дерекке байланысты екенін білмейді. Код дұрыс орындалды, сондықтан қате хабары да болмайды.

2. `App` компоненті не қайтарады?
a) Беттің сипаттамасын, оны бетке React шығарады !
b) Бетке қосылып қойған дайын DOM элементтерін
c) HTML файлының мәтінін, оны браузер оқиды
d) Ештеңе қайтармайды, бетті өзі өзгертеді
> Компонент тек сипаттайды. Элементті жасап, ағашқа қосатын - React, сондықтан компонентте `querySelector` де, `append` те жоқ.

3. Мына абзацта не көрінеді?
```jsx
<p>Жеңіс: {5 > 3}</p>
```
a) Жеңіс: true
b) Жеңіс: 5 > 3
c) Тек «Жеңіс:» деген сөз !
d) Ештеңе, себебі қате шығады
> `5 > 3` нәтижесі - `true`, ал логикалық мәнді React бетке шығармайды. Сөз керек болса, `5 > 3 ? "иә" : "жоқ"` деп жазасың.

4. Қай жол JSX-те қатесіз де, ескертусіз де жұмыс істейді?
a) `<label for="age">Жасың</label>`
b) `<img src="tau.svg" alt="Тау" />` !
c) `<p class="note">Ескерту</p>`
d) `<p style="color: red">Қауіпті</p>`
> `for` орнына `htmlFor`, `class` орнына `className` керек, `style` ішіне объект жазылады. `<img>` өз соңындағы `/` белгісімен жабылған.

5. `function price()` компоненті бар, `App` ішінде `<price />` деп жазылған. Не болады?
a) Функция шақырылады, бірақ баға мәтін емес, тег болып шығады
b) `price is not defined` деген қате шығып, бет бос қалады
c) React оны HTML тегі деп ұғып, функцияны шақырмайды !
d) React атауды өзі `Price` деп түзетіп, функцияны шақырады
> Кіші әріптен басталған тегті React браузерге тапсырады. Функция сол күйі қала береді, оны ешкім шақырмайды. Атын екі жерде де `Price` қылу керек.

6. `{ }` ішіне `if (left > 0) { … }` жазуға неге болмайды?
a) Жақшаның ішінде айнымалы мен салыстыру қолданылмайды
b) Жақшаға мән беретін өрнек керек, ал `if` мән бермейді !
c) JSX ішінде `if` сөзінің басқаша жазылатын түрі бар
d) `if` тек `App` компонентінің ішінде ғана жұмыс істейді
> `if` - нұсқау, одан бетке шығаратын мән шықпайды. Шартты `return` алдында тексеріп, нәтижесін айнымалыға сақта не үштік оператор қолдан.

7. Компонент екі абзац қайтаруы керек, ал артық тег бетке түспесін. Қайсысы дұрыс?
a) Екі абзацты `<>` мен `</>` арасына алу !
b) Екі абзацты үтірмен бөліп жазу
c) Екі рет `return` жазу
d) Екі абзацты `<div>` ішіне алу
> Фрагмент біріктіреді, бірақ бетте элемент қалдырмайды. `<div>` те қате бермейді, алайда бетке артық тег түседі. Екінші `return` ешқашан орындалмайды.

8. Vite жобасының `index.html` файлында `<div id="root"></div>` бос тұр. Ол не үшін керек?
a) Vite беттің тақырыбы мен сипаттамасын сонда жазады
b) Компоненттердің стиль файлдары сол арқылы қосылады
c) Жоба іске қосылмаса, қате хабары сол жерге шығады
d) `createRoot` React шығаратын бетті сол орынға қояды !
> React-ке бетте өз орны керек. `main.jsx` сол элементті тауып, `createRoot(…).render(<App />)` арқылы компонентті ішіне салады.
:::
