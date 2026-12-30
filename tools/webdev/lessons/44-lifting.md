---
stage: react
title: State-ті көтеру
lead: Залдан орын бассаң, билеттегі сома да бірден өзгереді, ал билеттен бас тартсаң, орын қайта босайды. Осы сабақта екі компонентке ортақ деректі бір жерде сақтап, қалған жазудың бәрін содан шығаруды үйренесің.
time: 70
goals:
- Екі компоненттегі бірдей state неге алшақтайтынын көрсету
- State-ті ортақ атаға көтеріп, мәні мен функциясын props арқылы беру
- Есептеп алуға болатын мәнді state-ке салмау
- Компоненттер ағашынан state тұратын дұрыс жерді табу
terms:
- state-ті көтеру | lifting state up | Бірнеше компонентке керек мәнді олардың ең жақын ортақ атасына көшіру.
- жалғыз дерек көзі | single source of truth | Бір мәліметтің бір ғана жерде сақталуы, қалғандарының соны оқуы.
- өңдеуші қасиет | event handler prop | Атадан балаға берілетін функция. Бала оны басылғанда шақырып, не болғанын хабарлайды.
- ортақ ата | common parent | Бірнеше компоненттің бәрін ішіне алатын компонент. State көбіне сонда тұрады.
- туынды дерек | derived data | Бар мәндерден кез келген сәтте қайта есептеуге болатын нәтиже: қосынды, сүзілген тізім, пайыз.
recap:
- Бір мәнді екі компонентте бөлек сақтасаң, олар ерте ме, кеш пе алшақтайды.
- Көтеру үш қадам: state ортақ атаға көшеді, мәні props болып төмен түседі, өзгертетін функция да props болып беріледі.
- Props-ты `useState` ішіне көшірме. Бастапқы мән бір рет қана алынады, кейінгі өзгерісті көрмейді.
- Қосынды, сан, сүзілген тізім state емес, оларды әр шақыруда есепте. Таңдалған заттың өзін емес, `id` мәнін сақта.
- «Біреуі ғана қосулы» деген ереже болса, әр бөлікке бір `true`/`false` емес, бәріне ортақ бір `id` керек.
- State керек компоненттердің ең жақын ортақ атасында тұрады, одан жоғары көтерме.
---
## Бір таңдау, екі көрініс {#hall}

Мектеп театрының билеті осы бетте сатылады. Үш орын таңда, сосын біреуінен билет жағында бас тарт.

:::live hall
@ height: 320
@ note: Залдан таңдағаның билетке түседі, билеттен алып тастағаның залда босайды. Сосын `App.jsx` ішінде `useState([])` жақшасына `["2-қатар, 4-орын"]` деп жаз: бет ашылғанда екеуі де біледі.
=== App.jsx
import { useState } from "react";
import Hall from "./Hall.jsx";
import Ticket from "./Ticket.jsx";
import "./style.css";

export default function App() {
  const [chosen, setChosen] = useState([]);

  function toggle(seat) {
    if (chosen.includes(seat)) {
      setChosen(chosen.filter((one) => one !== seat));
    } else {
      setChosen([...chosen, seat]);
    }
  }

  return (
    <div className="page">
      <Hall chosen={chosen} onToggle={toggle} />
      <Ticket chosen={chosen} onToggle={toggle} />
    </div>
  );
}
=== Hall.jsx
const ROWS = [1, 2, 3];
const SEATS = [1, 2, 3, 4, 5, 6];
const SOLD = ["1-қатар, 3-орын", "1-қатар, 4-орын", "2-қатар, 1-орын", "3-қатар, 5-орын"];

export default function Hall({ chosen, onToggle }) {
  return (
    <div className="hall">
      <p className="stage">Сахна</p>
      {ROWS.map((row) => (
        <div key={row} className="row">
          {SEATS.map((n) => {
            const seat = `${row}-қатар, ${n}-орын`;
            return (
              <button
                key={n}
                type="button"
                className="seat"
                aria-label={seat}
                aria-pressed={chosen.includes(seat)}
                disabled={SOLD.includes(seat)}
                onClick={() => onToggle(seat)}
              >
                {n}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
=== Ticket.jsx
const PRICE = 1500;

export default function Ticket({ chosen, onToggle }) {
  return (
    <div className="ticket">
      <p className="sum">{chosen.length * PRICE} ₸</p>
      {chosen.length === 0 && <p>Орын таңда</p>}
      {chosen.map((seat) => (
        <button
          key={seat}
          type="button"
          aria-label={`${seat}, бас тарту`}
          onClick={() => onToggle(seat)}
        >
          {seat} ×
        </button>
      ))}
    </div>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
p { margin: 0; }
button { font: inherit; cursor: pointer; }
.page { display: flex; flex-wrap: wrap; align-items: start; gap: 14px 24px; }
.hall { display: grid; gap: 6px; }
.stage { border-radius: 4px 4px 40px 40px; background: #8a1f3d; color: #fff; text-align: center; }
.row { display: flex; gap: 6px; }
.seat { width: 44px; height: 44px; border: 1px solid #8a7a66; background: #fff; }
.seat { border-radius: 14px 14px 5px 5px; }
.seat[aria-pressed="true"] { background: #8a1f3d; color: #fff; }
.seat:disabled { background: #d9d2c7; color: #5a5248; cursor: default; }
.ticket { flex: 1; min-width: 180px; padding: 12px; border-left: 6px dotted #8a1f3d; }
.ticket { background: #f3ead9; }
.ticket button { margin: 6px 6px 0 0; padding: 8px 10px; border: 0; border-radius: 8px; }
.ticket button { background: #fff; }
.sum { font-size: 1.5rem; font-weight: 700; }
:::

`Hall` пен `Ticket` бір-бірін білмейді: екеуі екі файлда, бірі орындарды, бірі соманы салады. Бірақ олар ешқашан қайшы келмейді, өйткені екеуі де `App` ішіндегі жалғыз `chosen` массивін оқиды.

Сома да, «Орын таңда» жазуы да еш жерде сақталмаған. Екеуі `chosen` ұзындығынан шығады.

## Екі state, екі жауап {#split}

Енді мұндай ортақ жер болмаса не болатынын көрейік. Тойға келген қонақты зал санайды, ет салынған табақты ас үй санайды. Бір табақ бес адамға.

:::live apart
@ broken: yes
@ height: 210
@ note: «Тағы 10 қонақ» батырмасын үш рет бас. Қонақ 70 болды, оларға 14 табақ керек, ал ас үйде нешеу?
=== App.jsx
import { useState } from "react";
import "./style.css";

function Guests() {
  const [count, setCount] = useState(40);

  return (
    <section>
      <h2>Той залы: {count} қонақ</h2>
      <button type="button" onClick={() => setCount(count + 10)}>Тағы 10 қонақ</button>
    </section>
  );
}

function Kitchen() {
  const [count] = useState(40);
  const dishes = count / 5;

  return (
    <section>
      <h2>Ас үй: {dishes} табақ</h2>
      <p className="dishes" aria-hidden="true">{"●".repeat(dishes)}</p>
    </section>
  );
}

export default function App() {
  return (
    <>
      <Guests />
      <Kitchen />
    </>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
section { margin-bottom: 10px; padding: 10px 14px; border-radius: 12px; background: #f3ead9; }
h2 { margin: 0 0 6px; font-size: 1.1rem; }
button { font: inherit; padding: 8px 14px; }
.dishes { margin: 0; color: #b5651d; font-size: 1.7rem; line-height: 1; overflow-wrap: anywhere; }
:::

Әр `useState` тек өз компонентіне тиесілі. Екі `count` екі бөлек айнымалы, бастапқы мәндері бірдей болғаны - кездейсоқтық қана. Қате хабары жоқ, ал он бес қонақ аш отыр.

Түзетудің үш қадамы бар:

1. `count` state-ін екеуінің **ортақ атасына** (common parent), `App` ішіне көшір.
2. Мәнін екеуіне де props қылып бер.
3. Мәнді өзгертетін функцияны батырма тұрған компонентке бер.

:::live feast
@ height: 210
@ note: `Guests` ішіне «10 қонақ кетті» деген екінші батырма қос. Ол `onRemove` функциясын шақырсын, функцияны `App` берсін.
=== App.jsx
import { useState } from "react";
import "./style.css";

function Guests({ count, onAdd }) {
  return (
    <section>
      <h2>Той залы: {count} қонақ</h2>
      <button type="button" onClick={onAdd}>Тағы 10 қонақ</button>
    </section>
  );
}

function Kitchen({ count }) {
  const dishes = count / 5;

  return (
    <section>
      <h2>Ас үй: {dishes} табақ</h2>
      <p className="dishes" aria-hidden="true">{"●".repeat(dishes)}</p>
    </section>
  );
}

export default function App() {
  const [count, setCount] = useState(40);

  return (
    <>
      <Guests count={count} onAdd={() => setCount(count + 10)} />
      <Kitchen count={count} />
    </>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
section { margin-bottom: 10px; padding: 10px 14px; border-radius: 12px; background: #f3ead9; }
h2 { margin: 0 0 6px; font-size: 1.1rem; }
button { font: inherit; padding: 8px 14px; }
.dishes { margin: 0; color: #b5651d; font-size: 1.7rem; line-height: 1; overflow-wrap: anywhere; }
:::

Мұны **state-ті көтеру** (lifting state up) дейді. Қонақ саны енді бір жерде ғана тұр, ол - осы беттің **жалғыз дерек көзі** (single source of truth).

Дерек атадан балаға ғана жүреді, `Guests` өзіне келген `count` мәнін өзгерте алмайды. Бірақ функция да мән ғой, оны да props қылып беруге болады. Батырма басылса, `Guests` атасы берген `onAdd` функциясын шақырады, ал state-ті `App` өзі ауыстырады.

Мұндай props-ты **өңдеуші қасиет** (event handler prop) дейді, атын `on` сөзінен бастайды: `onAdd`, `onToggle`, `onSelect`. Бұл - ереже емес, келісім, бірақ оны көрген адам «мұнда функция беру керек» деп бірден түсінеді.

:::predict copy
@ q: Батырма екі рет басылды, онда «60 қонақ» деп тұр. Астында неше табақ жазулы?
=== App.jsx
import { useState } from "react";

function Kitchen({ count }) {
  const [dishes] = useState(count / 5);

  return <p>Ас үй: {dishes} табақ</p>;
}

export default function App() {
  const [count, setCount] = useState(40);

  return (
    <>
      <button type="button" onClick={() => setCount(count + 10)}>{count} қонақ</button>
      <Kitchen count={count} />
    </>
  );
}
=== options
* 12 табақ
*! 8 табақ
* 0 табақ
* 10 табақ
=== why
`useState` жақшасындағы мән компонент бірінші рет шыққанда ғана алынады. Кейін жаңа `count` келсе де, `dishes` бұрынғы 8 санын ұстап тұра береді. Props-ты state-ке көшірмей, тікелей есепте: `const dishes = count / 5;`.
:::

## Есептеп шығаратынды сақтама {#derived}

Жәрмеңкеде бір затты таңдап қойдың, сол кезде сатушы бәріне жеңілдік жариялады.

:::live fair
@ broken: yes
@ height: 270
@ note: Торсықты таңда, сосын «Бәріне 10% жеңілдік» батырмасын бас. Тізімдегі баға мен төмендегі жапсырманы салыстыр.
=== App.jsx
import { useState } from "react";
import "./style.css";

const START = [
  { id: 1, name: "Киіз қалпақ", price: 6000 },
  { id: 2, name: "Торсық", price: 14000 },
  { id: 3, name: "Қамшы", price: 9000 },
];

export default function App() {
  const [items, setItems] = useState(START);
  const [picked, setPicked] = useState(null);

  function sale() {
    setItems(items.map((item) => ({ ...item, price: Math.round(item.price * 0.9) })));
  }

  return (
    <>
      <button type="button" onClick={sale}>Бәріне 10% жеңілдік</button>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => setPicked(item)}>{item.name}</button>
            {item.price} ₸
          </li>
        ))}
      </ul>
      <p className="tag">
        {picked ? `Таңдағаның: ${picked.name}, ${picked.price} ₸` : "Бір зат таңда"}
      </p>
    </>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
button { font: inherit; padding: 8px 14px; }
ul { margin: 12px 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
li button { min-width: 130px; text-align: left; }
.tag { width: fit-content; margin: 0; padding: 10px 16px; border-radius: 4px 20px 20px 4px; }
.tag { background: #8a1f3d; color: #fff; }
:::

Тізімде 12600, ал жапсырмада әлі 14000. `sale` әр заттан жаңа объект жасады, ал `picked` ішінде сол бұрынғы объект қалып қойды. Бір заттың екі нұсқасы пайда болды.

State-ке заттың өзін емес, «қайсысы таңдалды?» деген сұрақтың жауабын ғана сал:

```jsx
const [pickedId, setPickedId] = useState(null);
const picked = items.find((item) => item.id === pickedId);
```

Енді `picked` - state емес, **туынды дерек** (derived data): ол әр шақыруда `items` ішінен қайта табылады, сондықтан ескіріп қалмайды. Басылғанда `setPickedId(item.id)` шақырылады.

Жаңа `useState` жазар алдында бір сұрақ қой: «Мұны бар мәндерден есептеп ала аламын ба?»

| Керек мән | State пе? |
|---|---|
| өріске терілген сөз | иә, оны адам ғана біледі |
| сол сөзбен сүзілген тізім | жоқ, `items.filter(…)` |
| себеттегі сома | жоқ, `reduce` не `length * PRICE` |
| таңдалған зат | `id` мәні ғана, өзі `find` арқылы табылады |

## Біреуі ғана қосулы {#one}

Мұражайда аудиогид бар. Екі жазба қатар сөйлеп кетпеуі керек.

:::live guide
@ height: 210
@ note: Бірін қосып, екіншісін бас: біріншісі өзі тоқтайды. Сосын `playing={id === playingId}` орнына `playing={playingId !== null}` деп жаз. Не болды?
=== App.jsx
import { useState } from "react";
import "./style.css";

const TRACKS = [
  { id: "qobyz", name: "Қобыз" },
  { id: "saukele", name: "Сәукеле" },
  { id: "sadaq", name: "Садақ" },
];

function Track({ name, playing, onToggle }) {
  return (
    <li>
      <button type="button" onClick={onToggle}>
        {playing ? "Тоқтату" : "Тыңдау"}: {name}
      </button>
      {playing && <span className="wave" aria-hidden="true"><i /><i /><i /><i /></span>}
    </li>
  );
}

export default function App() {
  const [playingId, setPlayingId] = useState(null);

  return (
    <ul>
      {TRACKS.map(({ id, name }) => (
        <Track
          key={id}
          name={name}
          playing={id === playingId}
          onToggle={() => setPlayingId(id === playingId ? null : id)}
        />
      ))}
    </ul>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; padding: 8px; }
li { border-radius: 12px; background: #f3ead9; }
button { min-width: 180px; padding: 10px 14px; font: inherit; text-align: left; }
.wave { display: flex; align-items: end; gap: 4px; height: 26px; }
.wave i { width: 5px; height: 100%; background: #8a1f3d; transform-origin: bottom; }
.wave i { animation: wave 0.7s ease-in-out infinite alternate; }
.wave i:nth-child(2) { animation-delay: -0.5s; }
.wave i:nth-child(3) { animation-delay: -0.2s; }
.wave i:nth-child(4) { animation-delay: -0.9s; }
@keyframes wave { from { transform: scaleY(0.2); } }
@media (prefers-reduced-motion: reduce) { .wave i { animation: none; } }
:::

Әр `Track` өз `playing` мәнін сақтаса, үшеуі қатар сөйлеп кетер еді: бірі екіншісінің бар екенін де білмейді. Оның орнына `App` бәріне ортақ бір сұрақтың жауабын сақтайды: «Қайсысы қосулы?»

Санап көр: үш `true`/`false` мәнінің сегіз түрлі қосындысы болады, соның төртеуі ғана дұрыс - ешқайсысы немесе біреуі. Бір `playingId` қате төртеуін мүлде көрсете алмайды.

`Track` ештеңе сақтамайды: не көрсету керегін де, басылғанда не істеу керегін де сырттан алады. `<input value={…} onChange={…} />` дәл осылай жұмыс істейді. Өткен сабақтағы [басқарылатын өріс](week-43.html#path) - state-і көтерілген бала компонент.

## State қай жерде тұрады {#where}

Компоненттер ағаш құрайды. Дүкеннің бетін алайық:

```text
App
├─ Header
├─ Catalog
│  ├─ Search     іздеу сөзін өзгертеді
│  └─ List       іздеу сөзімен сүзеді
└─ Basket
```

Іздеу сөзі екі компонентке керек: `Search` пен `List`. Олардың ең жақын ортақ атасы - `Catalog`, state сонда тұрады. `App` оған қатыссыз, `Basket` те оны білмеуі керек.

Орнын үш сұрақ табады:

1. Мәнді қай компоненттер көрсетеді, қайсысы өзгертеді?
2. Ол біреу-ақ па? Онда state соның өз ішінде қалады.
3. Бірнешеу ме? Онда state солардың ең жақын ортақ атасына барады.

Неге бірден ең жоғарыға қоя салмаймыз? Алдымен React нені қайта шақыратынын көр.

:::predict calls
@ view: both
@ height: 100
@ q: Бет ашылғанда консольге App, Photo, Likes жолдары шықты. Батырма бір рет басылса, тағы не қосылады?
=== App.jsx
import { useState } from "react";

function Likes() {
  const [count, setCount] = useState(0);
  console.log("Likes");

  return <button type="button" onClick={() => setCount(count + 1)}>Ұнады: {count}</button>;
}

function Photo() {
  console.log("Photo");

  return <p>Наурыз мерекесі, 2026</p>;
}

export default function App() {
  console.log("App");

  return (
    <>
      <Photo />
      <Likes />
    </>
  );
}
=== options
* App, Photo, Likes
* App, Likes
*! Likes
* Ештеңе қосылмайды
=== why
State өзгерсе, React сол state тұрған компонентті және оның ішіндегілерді ғана қайта шақырады. `count` `Likes` ішінде тұр, сондықтан `App` пен `Photo` тыныш қалды. Іске қосып, батырманы өзің бас.
:::

Демек state неғұрлым жоғары тұрса, соғұрлым көп компонент қайта шақырылады.

:::live high
@ view: both
@ height: 170
@ note: Бір әріп тер де, қосылған жолдарды сана. Сосын `useState` жолын `Catalog` ішіне көшір, `query` мен `onQuery` props-тарын екі жерден де өшір, `Search` ішіне `onQuery={setQuery}` бер. Енді бір әріпке неше жол?
=== App.jsx
import { useState } from "react";
import "./style.css";

const GOODS = ["Ер-тоқым", "Жүген", "Қамшы", "Тебеңгі"];

function Header() {
  console.log("Header");
  return <h1>Ат әбзелдері</h1>;
}

function Search({ query, onQuery }) {
  console.log("Search");
  return (
    <label>
      Іздеу <input value={query} onChange={(event) => onQuery(event.target.value)} />
    </label>
  );
}

function List({ query }) {
  console.log("List");
  const found = GOODS.filter((name) => name.toLowerCase().includes(query.toLowerCase()));
  return <p>{found.join(", ") || "Ештеңе табылмады"}</p>;
}

function Catalog({ query, onQuery }) {
  console.log("Catalog");
  return (
    <>
      <Search query={query} onQuery={onQuery} />
      <List query={query} />
    </>
  );
}

function Basket() {
  console.log("Basket");
  return <p>Себет бос</p>;
}

export default function App() {
  const [query, setQuery] = useState("");
  console.log("App");

  return (
    <>
      <Header />
      <Catalog query={query} onQuery={setQuery} />
      <Basket />
    </>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
h1 { margin: 0 0 8px; font-size: 1.2rem; }
input { font: inherit; padding: 6px 10px; }
:::

Бір әріпке алты компоненттің орнына үшеуі ғана шақырылады. Қайта шақыру өзі қорқынышты емес: React нәтижесін салыстырып, бетте өзгергенін ғана жаңартады. Бірақ `App` басқаның ісінен босады, ал `Catalog` өзіне керектің бәрін өз ішінде ұстайды, оны басқа бетке сол күйі алып кетуге болады.

:::warn
«Кейін керек болар» деп, барлық state-ті бірден `App` ішіне жинау. Он шақты `useState` пен ұзын props тізімінен қай мән кімдікі екенін табу қиын болады. State-ті алдымен төменде баста, екінші компонентке керек болғанда ғана бір саты жоғары көтер.
:::

Кейде ортақ ата өте алыс болып, мәнді бес-алты компоненттің қолынан өткізуге тура келеді. Ондай жағдайға арналған құралды кейін, [reducer және контекст сабағында](week-47.html) көресің.

:::task lamp
@ level: 1
@ title: Киіз үйдің шамы
=== text
Батырма басылады, жазуы да ауысады, ал киіз үй қараңғы күйінде қалады. Себебі `Switch` шамның күйін өз ішінде сақтап отыр, `Room` ол туралы білмейді.

State-ті `App` ішіне көтер:

- «Жағу» басылса, үй жарық болады, батырмада «Өшіру» тұрады;
- қайта басылса, бәрі бастапқы күйіне қайтады;
- `Room` компонентіне `on` деген props беріледі, `Room.jsx` файлы өзгермейді.
=== start App.jsx
import { useState } from "react";
import Room from "./Room.jsx";

function Switch() {
  const [on, setOn] = useState(false);

  return (
    <button type="button" id="switch" onClick={() => setOn(!on)}>
      {on ? "Өшіру" : "Жағу"}
    </button>
  );
}

export default function App() {
  return (
    <>
      <Switch />
      <Room on={false} />
    </>
  );
}
=== ro Room.jsx
export default function Room({ on }) {
  return (
    <figure id="room" style={{ margin: "12px 0", fontFamily: "system-ui, sans-serif" }}>
      <svg viewBox="0 0 320 190" width="280" role="img" aria-label="Киіз үйдің іші">
        <path d="M10 185V100Q160-40 310 100V185z" fill={on ? "#f2c879" : "#2c3142"} />
        <path
          d="M10 100h300M40 100l40 85m0-85-40 85m80-85 40 85m0-85-40 85m80-85 40 85m0-85-40 85"
          stroke={on ? "#a4622a" : "#495069"}
          strokeWidth="4"
          fill="none"
        />
        <path d="M160 30v34" stroke={on ? "#5a3a1c" : "#59617c"} strokeWidth="3" />
        <circle cx="160" cy="74" r="13" fill={on ? "#fffbe0" : "#59617c"} />
      </svg>
      <figcaption>{on ? "Үй жарық" : "Үй қараңғы"}</figcaption>
    </figure>
  );
}
=== ref App.jsx
import { useState } from "react";
import Room from "./Room.jsx";

function Switch({ on, onToggle }) {
  return (
    <button type="button" id="switch" onClick={onToggle}>
      {on ? "Өшіру" : "Жағу"}
    </button>
  );
}

export default function App() {
  const [on, setOn] = useState(false);

  return (
    <>
      <Switch on={on} onToggle={() => setOn(!on)} />
      <Room on={on} />
    </>
  );
}
=== tests
- Басында үй қараңғы, батырмада «Жағу» :: (text($("#room")) === "Үй қараңғы" && text($("#switch")) === "Жағу") || `Батырмада «${text($("#switch"))}», үйде «${text($("#room"))}»`
- «Жағу» басылса, үй жарық болады :: await click($("#switch"));
  return text($("#room")) === "Үй жарық" || "Батырма басылды, ал Room әлі қараңғы. Оның on props-ы App ішіндегі state-тен алына ма?"
- Батырманың жазуы да ауысады :: await click($("#switch"));
  return text($("#switch")) === "Өшіру"
- Екінші рет басылса, екеуі де қайтады :: await click($("#switch"));
  await click($("#switch"));
  return (text($("#room")) === "Үй қараңғы" && text($("#switch")) === "Жағу") || `Батырмада «${text($("#switch"))}», үйде «${text($("#room"))}»`
=== hints
- Шамның күйі екі компонентке керек: `Switch` пен `Room`. Олардың ортақ атасы - `App`.
- `useState` жолын `Switch` ішінен `App` ішіне көшір. `Room` үшін `on={on}` жаз.
- `Switch` енді екі props алады: `on` және басылғанда шақырылатын функция, мысалы `onToggle={() => setOn(!on)}`.
=== after
Батырма бұрын да істеп тұрған: жазуы ауысқан. Қате компоненттің ішінде емес, екеуінің арасында болды. Мұндай қатені әр бөлікті жеке тексеріп таба алмайсың.
:::

:::task steps
@ level: 1
@ title: Қадам күнделігі
=== text
Телефон бес күннің қадамын жазып қойған. «+1000» батырмалары дайын, ал қорытынды үш жазу бос тұр. Оларды `days` ішінен есепте:

- `#total`: «Барлығы: 36200 қадам»;
- `#best`: «Ең көп жүрген күн: Бс», тең болса, бұрынырақ күн жазылады;
- `#done`: «Мақсатқа жеткен күн: 2», мақсат - `GOAL` не одан көп қадам.

Жаңа `useState` қоспа: батырма басылғанда үшеуі де өзі жаңаруы керек.
=== start App.jsx
import { useState } from "react";
import "./style.css";

const GOAL = 8000;
const START = [
  { id: 1, day: "Дс", steps: 6200 },
  { id: 2, day: "Сс", steps: 8400 },
  { id: 3, day: "Ср", steps: 5000 },
  { id: 4, day: "Бс", steps: 9300 },
  { id: 5, day: "Жм", steps: 7300 },
];

export default function App() {
  const [days, setDays] = useState(START);

  function walk(id) {
    setDays(days.map((d) => (d.id === id ? { ...d, steps: d.steps + 1000 } : d)));
  }

  return (
    <>
      <ul>
        {days.map(({ id, day, steps }) => (
          <li key={id}>
            <b>{day}</b>
            <span className="bar" style={{ width: steps / 80 }}>{steps}</span>
            <button type="button" aria-label={`${day}: 1000 қадам қосу`} onClick={() => walk(id)}>
              +1000
            </button>
          </li>
        ))}
      </ul>
      <p id="total"></p>
      <p id="best"></p>
      <p id="done"></p>
    </>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.bar { padding: 6px 0; border-radius: 0 8px 8px 0; background: #1c6236; color: #fff; }
.bar { text-align: center; transition: width 0.2s; }
button { font: inherit; padding: 5px 10px; }
p { margin: 6px 0; }
=== ref App.jsx
import { useState } from "react";
import "./style.css";

const GOAL = 8000;
const START = [
  { id: 1, day: "Дс", steps: 6200 },
  { id: 2, day: "Сс", steps: 8400 },
  { id: 3, day: "Ср", steps: 5000 },
  { id: 4, day: "Бс", steps: 9300 },
  { id: 5, day: "Жм", steps: 7300 },
];

export default function App() {
  const [days, setDays] = useState(START);

  const total = days.reduce((sum, d) => sum + d.steps, 0);
  const best = days.reduce((top, d) => (d.steps > top.steps ? d : top), days[0]);
  const done = days.filter((d) => d.steps >= GOAL).length;

  function walk(id) {
    setDays(days.map((d) => (d.id === id ? { ...d, steps: d.steps + 1000 } : d)));
  }

  return (
    <>
      <ul>
        {days.map(({ id, day, steps }) => (
          <li key={id}>
            <b>{day}</b>
            <span className="bar" style={{ width: steps / 80 }}>{steps}</span>
            <button type="button" aria-label={`${day}: 1000 қадам қосу`} onClick={() => walk(id)}>
              +1000
            </button>
          </li>
        ))}
      </ul>
      <p id="total">Барлығы: {total} қадам</p>
      <p id="best">Ең көп жүрген күн: {best.day}</p>
      <p id="done">Мақсатқа жеткен күн: {done}</p>
    </>
  );
}
=== tests
- Бет ашылғанда үш жазу дұрыс :: eq([text($("#total")), text($("#best")), text($("#done"))], ["Барлығы: 36200 қадам", "Ең көп жүрген күн: Бс", "Мақсатқа жеткен күн: 2"])
- «+1000» басылса, барлығы бірге өседі :: await click($$("li button")[0]);
  await click($$("li button")[0]);
  return text($("#total")) === "Барлығы: 38200 қадам"
- Дәл 8000 қадам да мақсатқа жетеді :: for (let i = 0; i < 3; i++) await click($$("li button")[2]);
  return text($("#done")) === "Мақсатқа жеткен күн: 3" || `Сәрсенбіде 8000 қадам болды, ал бетте «${text($("#done"))}»`
- Ең көп жүрген күн ауысады :: await click($$("li button")[1]);
  return text($("#best")) === "Ең көп жүрген күн: Сс" || `Сс 9400 болды, Бс 9300. Бетте «${text($("#best"))}»`
- Тең болса, бұрынырақ күн жазылады :: await click($$("li button")[4]);
  await click($$("li button")[4]);
  return text($("#best")) === "Ең көп жүрген күн: Бс" || `Бс та, Жм да 9300 қадам. Бұрынырағы - Бс, ал бетте «${text($("#best"))}»`
- State біреу ғана :: (src("App.jsx").match(/useState\s*\(/g) || []).length === 1 || "useState біреу болса жетеді: қалғаны days ішінен есептеледі"
=== hints
- Үшеуін `return` сөзінен бұрын кәдімгі `const` қылып есепте. Компонент әр басқанда қайта шақырылады, демек олар да жаңарады.
- Қосынды - `days.reduce((sum, d) => sum + d.steps, 0)`, жеткен күн саны - `filter` нәтижесінің `length` мәні.
- Ең көбі: `days.reduce((top, d) => (d.steps > top.steps ? d : top), days[0])`. `>` белгісі тең болғанда бұрынғысын қалдырады.
=== after
Батырма тек бір күннің санын өзгертті, қалған үш жазу туралы ойланған жоқсың. Үшеуін бөлек state-ке салсаң, әр батырмада төрт `set` шақыру керек болар еді, біреуін ұмытсаң, бет өтірік айтады.
:::

:::task chess
@ level: 2
@ type: fix
@ title: Ескіріп қалған карточка
=== text
Шахмат үйірмесінде ойыншының атын басса, `#card` ішінде оның карточкасы ашылады. Екі қате бар:

- «+1 ұпай» басылса, тізімдегі ұпай өседі, ал ашық тұрған карточкада ескі сан қалады;
- «Шығару» басылып, ойыншы тізімнен кетсе де, карточкасы ашық тұра береді. Оның орнында «Ойыншы таңда» деген жазу шығуы керек.

Екеуінің түбірі бір. Соны тауып түзет. Басқа ойыншы шығарылса, ашық карточка орнында қалады.
=== start App.jsx
import { useState } from "react";

const START = [
  { id: 1, name: "Әлия", points: 3 },
  { id: 2, name: "Нұрлан", points: 5 },
  { id: 3, name: "Жанель", points: 4 },
];

export default function App() {
  const [players, setPlayers] = useState(START);
  const [chosen, setChosen] = useState(null);

  function win(id) {
    setPlayers(players.map((p) => (p.id === id ? { ...p, points: p.points + 1 } : p)));
  }

  function remove(id) {
    setPlayers(players.filter((p) => p.id !== id));
  }

  return (
    <>
      <ul>
        {players.map((player) => (
          <li key={player.id}>
            <button type="button" className="name" onClick={() => setChosen(player)}>
              {player.name}
            </button>{" "}
            <span className="points">{player.points}</span>{" "}
            <button type="button" className="win" onClick={() => win(player.id)}>
              +1 ұпай
            </button>{" "}
            <button type="button" className="out" onClick={() => remove(player.id)}>
              Шығару
            </button>
          </li>
        ))}
      </ul>
      <div id="card">
        {chosen ? `${chosen.name}, ұпайы: ${chosen.points}` : "Ойыншы таңда"}
      </div>
    </>
  );
}
=== ref App.jsx
import { useState } from "react";

const START = [
  { id: 1, name: "Әлия", points: 3 },
  { id: 2, name: "Нұрлан", points: 5 },
  { id: 3, name: "Жанель", points: 4 },
];

export default function App() {
  const [players, setPlayers] = useState(START);
  const [chosenId, setChosenId] = useState(null);

  const chosen = players.find((p) => p.id === chosenId);

  function win(id) {
    setPlayers(players.map((p) => (p.id === id ? { ...p, points: p.points + 1 } : p)));
  }

  function remove(id) {
    setPlayers(players.filter((p) => p.id !== id));
  }

  return (
    <>
      <ul>
        {players.map((player) => (
          <li key={player.id}>
            <button type="button" className="name" onClick={() => setChosenId(player.id)}>
              {player.name}
            </button>{" "}
            <span className="points">{player.points}</span>{" "}
            <button type="button" className="win" onClick={() => win(player.id)}>
              +1 ұпай
            </button>{" "}
            <button type="button" className="out" onClick={() => remove(player.id)}>
              Шығару
            </button>
          </li>
        ))}
      </ul>
      <div id="card">
        {chosen ? `${chosen.name}, ұпайы: ${chosen.points}` : "Ойыншы таңда"}
      </div>
    </>
  );
}
=== tests
- Атын басса, карточка ашылады :: await click($$(".name")[1]);
  return text($("#card")) === "Нұрлан, ұпайы: 5"
- Ұпай қосылса, карточка да жаңарады :: await click($$(".name")[1]);
  await click($$(".win")[1]);
  await click($$(".win")[1]);
  if (text($$(".points")[1]) !== "7") return `Тізімде ${text($$(".points")[1])} ұпай тұр, 7 болуы керек`;
  return text($("#card")) === "Нұрлан, ұпайы: 7" || `Тізімде 7, карточкада «${text($("#card"))}». Карточка ескі объектіні ұстап тұр`
- Таңдалған ойыншы шығарылса, карточка жабылады :: await click($$(".name")[2]);
  await click($$(".out")[2]);
  return ($$("li").length === 2 && text($("#card")) === "Ойыншы таңда") || `Жанель тізімнен шықты, ал карточкада «${text($("#card"))}»`
- Басқасы шығарылса, карточка қалады :: await click($$(".name")[0]);
  await click($$(".out")[1]);
  await click($$(".win")[0]);
  return text($("#card")) === "Әлия, ұпайы: 4" || `Әлия тізімде тұр, ал карточкада «${text($("#card"))}»`
=== hints
- `chosen` ішінде ойыншы объектісі тұр. `win` жаңа объект жасайды, ал `chosen` ескісін ұстап қалады.
- State-те `id` ғана болсын: `const [chosenId, setChosenId] = useState(null);`.
- Ойыншының өзін әр шақыруда тап: `const chosen = players.find((p) => p.id === chosenId);`. Табылмаса, `undefined` шығады да, «Ойыншы таңда» жазуы өзі көрінеді.
=== after
Екі қатенің себебі біреу еді, `remove` ішіне бірде-бір жол қосқан жоқсың. Кейде қатені әр жерде жамаудан гөрі, state-тің пішінін ауыстырған дұрыс.
:::

:::task mic
@ level: 2
@ title: Онлайн сабақтағы микрофон
=== text
Онлайн сабақта бәрі қатар сөйлеп кетпеуі үшін бір уақытта бір ғана микрофон қосылады. Қазір әр `Person` өз микрофонын өзі сақтайды, үшеуін де қосып қоюға болады. Қайта жаса:

- «Қосу» басылса, сол оқушының микрофоны қосылып, батырмасында «Өшіру» тұрады, ал бұрын қосулы тұрғаны өзі өшеді;
- «Өшіру» басылса, микрофон өшеді;
- `#now` мәтіні: «Сөйлеп тұр: Айша» не «Бәрі тыңдап отыр»;
- `#mute` батырмасы қосулы микрофонды өшіреді. Ешкімнің микрофоны қосулы болмаса, ол батырма басылмайды.
=== start App.jsx
import { useState } from "react";

const PEOPLE = ["Айша", "Тимур", "Мадина"];

function Person({ name }) {
  const [on, setOn] = useState(false);

  return (
    <li>
      {name}{" "}
      <button type="button" className="mic" onClick={() => setOn(!on)}>
        {on ? "Өшіру" : "Қосу"}
      </button>
    </li>
  );
}

export default function App() {
  return (
    <>
      <p id="now">Бәрі тыңдап отыр</p>
      <ul>
        {PEOPLE.map((name) => (
          <Person key={name} name={name} />
        ))}
      </ul>
      <button type="button" id="mute">Бәрін өшіру</button>
    </>
  );
}
=== ref App.jsx
import { useState } from "react";

const PEOPLE = ["Айша", "Тимур", "Мадина"];

function Person({ name, on, onToggle }) {
  return (
    <li>
      {name}{" "}
      <button type="button" className="mic" onClick={onToggle}>
        {on ? "Өшіру" : "Қосу"}
      </button>
    </li>
  );
}

export default function App() {
  const [speaker, setSpeaker] = useState(null);

  return (
    <>
      <p id="now">{speaker ? `Сөйлеп тұр: ${speaker}` : "Бәрі тыңдап отыр"}</p>
      <ul>
        {PEOPLE.map((name) => (
          <Person
            key={name}
            name={name}
            on={name === speaker}
            onToggle={() => setSpeaker(name === speaker ? null : name)}
          />
        ))}
      </ul>
      <button
        type="button"
        id="mute"
        disabled={speaker === null}
        onClick={() => setSpeaker(null)}
      >
        Бәрін өшіру
      </button>
    </>
  );
}
=== tests
- Қосылған микрофонның иесі `#now` ішінде жазылады :: const before = text($("#now"));
  await click($$(".mic")[1]);
  if (before !== "Бәрі тыңдап отыр") return `Басында «${before}» тұр`;
  return text($("#now")) === "Сөйлеп тұр: Тимур"
- Екіншісі қосылса, біріншісі өзі өшеді :: await click($$(".mic")[0]);
  await click($$(".mic")[2]);
  return eq($$(".mic").map(text), ["Қосу", "Қосу", "Өшіру"]) || `Батырмаларда: ${$$(".mic").map(text).join(", ")}. Микрофон біреу ғана болуы керек`
- Қосулы батырма қайта басылса, микрофон өшеді :: await click($$(".mic")[0]);
  await click($$(".mic")[0]);
  return (text($$(".mic")[0]) === "Қосу" && text($("#now")) === "Бәрі тыңдап отыр") || `Батырмада «${text($$(".mic")[0])}», жоғарыда «${text($("#now"))}»`
- `#mute` микрофонды өшіреді :: await click($$(".mic")[2]);
  await click($("#mute"));
  return (eq($$(".mic").map(text), ["Қосу", "Қосу", "Қосу"]) && text($("#now")) === "Бәрі тыңдап отыр") || "«Бәрін өшіру» басылды, ал микрофон әлі қосулы"
- `#mute` керек кезде ғана басылады :: const off = $("#mute").disabled;
  await click($$(".mic")[1]);
  return (off && !$("#mute").disabled) || "Микрофон қосулы болмаса, батырма disabled болсын, қосылса, босасын"
=== hints
- Микрофон біреу ғана қосылатын болса, үш `true`/`false` емес, бір сұрақтың жауабы керек: «Кім сөйлеп тұр?» Ол `App` ішінде тұрады.
- `Person` компонентіне екі props бер: `on={name === speaker}` және басылғанда шақырылатын функция.
- Қосу мен өшіру бір жолға сыяды: `setSpeaker(name === speaker ? null : name)`. `#mute` үшін `disabled={speaker === null}`.
=== after
«Бұрынғысын өшір» деген код жазылған жоқ. Бір `speaker` мәні ауысса, ескісі өзі өшеді: екі адам қатар сөйлейтін күйді бұл state көрсете алмайды.
:::

:::task lunch
@ level: 2
@ title: Түскі асқа дауыс
=== text
Сынып ертеңгі түскі асты дауыспен таңдайды. `Ballot` батырмаларды, `Chart` нәтижені көрсетеді. Екеуіне ортақ state-ті өзің ойлап тап:

- батырма басылған сайын сол тағамға бір дауыс қосылады, `#total` ішінде «Дауыс саны: 3»;
- `Chart` ішіндегі `.percent` мәтіндері пайызды бүтінге дейін дөңгелектеп көрсетеді, мысалы «67%», дауыс жоқта бәрі «0%»;
- `#leader`: «Алда: Плов», бірінші орын тең бөлінсе, «Әзірге тең», дауыс жоқта «Дауыс жоқ»;
- `#undo` соңғы дауысты алып тастайды, бірнеше рет басуға болады.
=== start App.jsx
import { useState } from "react";
import "./style.css";

const MEALS = [
  { id: "plov", name: "Плов" },
  { id: "manty", name: "Мәнті" },
  { id: "kespe", name: "Кеспе" },
];

function Ballot() {
  return (
    <p>
      {MEALS.map(({ id, name }) => (
        <button key={id} type="button" className="vote">{name}</button>
      ))}
      <button type="button" id="undo">Соңғысын қайтару</button>
    </p>
  );
}

function Chart() {
  return (
    <ul>
      {MEALS.map(({ id, name }) => (
        <li key={id}>
          {name} <span className="percent">0%</span>
          <span className="bar" style={{ width: "0%" }} />
        </li>
      ))}
    </ul>
  );
}

export default function App() {
  return (
    <>
      <Ballot />
      <p id="total">Дауыс саны: 0</p>
      <p id="leader">Дауыс жоқ</p>
      <Chart />
    </>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
button { margin: 0 6px 6px 0; padding: 8px 12px; font: inherit; }
ul { margin: 0; padding: 0; list-style: none; }
li { margin-bottom: 8px; }
.bar { display: block; height: 14px; border-radius: 0 7px 7px 0; background: #b5651d; }
.bar { transition: width 0.2s; }
=== ref App.jsx
import { useState } from "react";
import "./style.css";

const MEALS = [
  { id: "plov", name: "Плов" },
  { id: "manty", name: "Мәнті" },
  { id: "kespe", name: "Кеспе" },
];

function Ballot({ onVote, onUndo }) {
  return (
    <p>
      {MEALS.map(({ id, name }) => (
        <button key={id} type="button" className="vote" onClick={() => onVote(id)}>{name}</button>
      ))}
      <button type="button" id="undo" onClick={onUndo}>Соңғысын қайтару</button>
    </p>
  );
}

function Chart({ votes }) {
  return (
    <ul>
      {MEALS.map(({ id, name }) => {
        const count = votes.filter((vote) => vote === id).length;
        const percent = votes.length === 0 ? 0 : Math.round((count / votes.length) * 100);
        return (
          <li key={id}>
            {name} <span className="percent">{percent}%</span>
            <span className="bar" style={{ width: `${percent}%` }} />
          </li>
        );
      })}
    </ul>
  );
}

function leaderText(votes) {
  if (votes.length === 0) return "Дауыс жоқ";
  const counts = MEALS.map(({ id }) => votes.filter((vote) => vote === id).length);
  const top = Math.max(...counts);
  const first = MEALS.filter((meal, i) => counts[i] === top);
  return first.length === 1 ? `Алда: ${first[0].name}` : "Әзірге тең";
}

export default function App() {
  const [votes, setVotes] = useState([]);

  return (
    <>
      <Ballot
        onVote={(id) => setVotes([...votes, id])}
        onUndo={() => setVotes(votes.slice(0, -1))}
      />
      <p id="total">Дауыс саны: {votes.length}</p>
      <p id="leader">{leaderText(votes)}</p>
      <Chart votes={votes} />
    </>
  );
}
=== tests
- Басында дауыс жоқ, бәрі 0% :: eq([text($("#total")), text($("#leader")), ...$$(".percent").map(text)], ["Дауыс саны: 0", "Дауыс жоқ", "0%", "0%", "0%"])
- Дауыс қосылып, пайызы есептеледі :: for (const i of [0, 1, 0]) await click($$(".vote")[i]);
  if (text($("#total")) !== "Дауыс саны: 3") return `Үш рет басылды, ал бетте «${text($("#total"))}»`;
  return eq($$(".percent").map(text), ["67%", "33%", "0%"]) || `Пловқа 2, мәнтіге 1 дауыс берілді, ал пайыздар: ${$$(".percent").map(text).join(", ")}`
- Алда тұрған тағам жазылады :: for (const i of [2, 2, 1]) await click($$(".vote")[i]);
  return text($("#leader")) === "Алда: Кеспе"
- Тең болса, «Әзірге тең» шығады :: await click($$(".vote")[0]);
  await click($$(".vote")[2]);
  const two = text($("#leader"));
  await click($$(".vote")[1]);
  return (two === "Әзірге тең" && text($("#leader")) === "Әзірге тең") || `Бір-бірден дауыс берілді, ал бетте «${two}», сосын «${text($("#leader"))}»`
- Тек бірінші орынның теңдігі есептеледі :: for (const i of [0, 0, 1, 2]) await click($$(".vote")[i]);
  return text($("#leader")) === "Алда: Плов" || `Плов 2, мәнті 1, кеспе 1. Бетте «${text($("#leader"))}»`
- `#undo` соңғы дауысты алады :: for (const i of [1, 0, 2]) await click($$(".vote")[i]);
  await click($("#undo"));
  if (!eq($$(".percent").map(text), ["50%", "50%", "0%"])) return `Мәнті, плов, кеспе ретімен басылды, соңғысы қайтарылды. Пайыздар: ${$$(".percent").map(text).join(", ")}`;
  await click($("#undo"));
  return text($("#leader")) === "Алда: Мәнті"
- Дауыс жоқта `#undo` ештеңені бұзбайды :: await click($("#undo"));
  await click($$(".vote")[1]);
  return (text($("#total")) === "Дауыс саны: 1" && text($$(".percent")[1]) === "100%") || `Бетте «${text($("#total"))}»`
=== hints
- «Соңғысын қайтару» үшін дауыстардың саны жетпейді, реті де керек. State - басылған тағамдардың массиві, мысалы `["plov", "manty", "plov"]`.
- Қалғанының бәрі содан есептеледі: саны - `votes.length`, бір тағамның дауысы - `votes.filter((vote) => vote === id).length`.
- Соңғысыз көшірме: `votes.slice(0, -1)`. Бірінші орын тең бе, соны білу үшін ең үлкен санды `Math.max` арқылы тап та, сол санды алған тағамдарды сана.
=== after
Бір массивтен алты жазу шықты. Әр тағамның санын бөлек сақтасаң, «қайтару» батырмасы соңғы дауыстың кімдікі екенін білмес еді.
:::

:::task fuel
@ level: 2
@ title: Литр ба, теңге ме
=== text
Жанармай бекетінде бір литр 245 теңге тұрады. Адам қай өрісті толтырса, екіншісі өзі есептеледі:

- `#litre` ішіне 10 терілсе, `#money` ішінде 2450 шығады;
- `#money` ішіне 4900 терілсе, `#litre` ішінде 20 шығады;
- есептелген мән екі таңбаға дейін дөңгелектенеді: 1000 теңгеге `4.08` литр;
- адам теріп жатқан өрістің мәтіні сол күйі тұрады: `7.50` деп терсе, `7.5` болып өзгеріп кетпейді;
- бір өріс босаса, екіншісі де босайды.

`round` функциясы дайын.
=== start App.jsx
import { useState } from "react";

const PRICE = 245;
const round = (n) => String(Math.round(n * 100) / 100);

export default function App() {
  return (
    <>
      <label>
        Литр <input id="litre" inputMode="decimal" />
      </label>{" "}
      <label>
        Теңге <input id="money" inputMode="decimal" />
      </label>
    </>
  );
}
=== ref App.jsx
import { useState } from "react";

const PRICE = 245;
const round = (n) => String(Math.round(n * 100) / 100);

export default function App() {
  const [typed, setTyped] = useState({ field: "litre", text: "" });

  let litre = typed.text;
  let money = typed.text;
  if (typed.text !== "") {
    if (typed.field === "litre") money = round(typed.text * PRICE);
    if (typed.field === "money") litre = round(typed.text / PRICE);
  }

  return (
    <>
      <label>
        Литр{" "}
        <input
          id="litre"
          inputMode="decimal"
          value={litre}
          onChange={(event) => setTyped({ field: "litre", text: event.target.value })}
        />
      </label>{" "}
      <label>
        Теңге{" "}
        <input
          id="money"
          inputMode="decimal"
          value={money}
          onChange={(event) => setTyped({ field: "money", text: event.target.value })}
        />
      </label>
    </>
  );
}
=== tests
- Литр терілсе, теңге есептеледі :: await type($("#litre"), "10");
  return $("#money").value === "2450" || `10 литрге «${$("#money").value}» шықты`
- Теңге терілсе, литр есептеледі :: await type($("#money"), "4900");
  return $("#litre").value === "20" || `4900 теңгеге «${$("#litre").value}» литр шықты`
- Есептелген мән екі таңбаға дейін дөңгелектенеді :: await type($("#money"), "1000");
  return $("#litre").value === "4.08" || `1000 теңгеге «${$("#litre").value}» литр шықты, 4.08 керек`
- Теріліп жатқан мәтін өзгермейді :: await type($("#litre"), "7.50");
  if ($("#litre").value !== "7.50") return `«7.50» деп терілді, ал өрісте «${$("#litre").value}» тұр`;
  if ($("#money").value !== "1837.5") return `7.50 литрге «${$("#money").value}» шықты`;
  await type($("#money"), "1000");
  return $("#money").value === "1000" || `«1000» деп терілді, ал өрісте «${$("#money").value}» тұр. Ол литрге айналып, қайта есептелген`
- Бір өріс босаса, екіншісі де босайды :: await type($("#litre"), "3");
  await type($("#litre"), "");
  const first = $("#money").value;
  await type($("#money"), "500");
  await type($("#money"), "");
  return (first === "" && $("#litre").value === "") || `Өріс бос, ал екіншісінде «${first || $("#litre").value}» тұр`
=== hints
- Екі өріске екі state қойсаң, екеуін де әр әріпте жаңарту керек. Біреуі-ақ жетеді: соңғы рет қай өріске не терілді.
- State пішіні: `{ field: "litre", text: "10" }`. Екінші өрістің мәні содан есептеледі.
- Терілген өріске `typed.text` сол күйі барады, екіншісіне `round(typed.text * PRICE)` не `round(typed.text / PRICE)`. Бос мәтінді бөлек тексер.
=== after
Тек литрді сақтасаң, 1000 теңге `4.08` литрге айналып, қайта көбейткенде `999.6` болып шығар еді. Сондықтан state-ке есептің нәтижесі емес, адамның тергені жазылады.
:::

:::task bus
@ level: 3
@ title: Экскурсия автобусы
=== text
Жетекші оқушыларды автобусқа отырғызады. Алдымен оқушы таңдалады, сосын орын басылады. Тізім мен автобус екі бөлек компонент, state-тің қандай болатынын өзің шеш.

- `.pupil` басылса, оқушы таңдалады, батырмасында `aria-pressed="true"` тұрады. Қайта басылса, таңдау алынады;
- оқушы таңдалған кезде бос `.seat` басылса, ол сонда отырады: орында нөмірдің орнына есімі шығады, таңдау тазарады;
- бұрын отырған оқушы басқа орынға отырса, ескі орны босап, қайтадан нөмірін көрсетеді;
- бос емес орын басылса, ондағы оқушы тұрады. Ешкім таңдалмаса, бос орынды басу ештеңе өзгертпейді;
- `#left` мәтіні: «Орынсыз: 4».
=== start App.jsx
import { useState } from "react";
import "./style.css";

const PUPILS = ["Ерлан", "Дана", "Санжар", "Алуа"];
const SEATS = [1, 2, 3, 4, 5, 6];

function Pupils() {
  return (
    <div>
      {PUPILS.map((name) => (
        <button key={name} type="button" className="pupil" aria-pressed={false}>{name}</button>
      ))}
    </div>
  );
}

function Bus() {
  return (
    <div className="bus">
      {SEATS.map((n) => (
        <button key={n} type="button" className="seat">{n}</button>
      ))}
    </div>
  );
}

export default function App() {
  return (
    <>
      <Pupils />
      <p id="left">Орынсыз: 4</p>
      <Bus />
    </>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; color: #2b2320; }
button { font: inherit; cursor: pointer; }
.pupil { margin: 0 6px 6px 0; padding: 10px 14px; border: 2px solid #1d5b79; border-radius: 20px; }
.pupil { background: #fff; }
.pupil[aria-pressed="true"] { background: #1d5b79; color: #fff; }
.bus { display: grid; grid-template-columns: 76px 76px; gap: 8px; width: fit-content; }
.bus { padding: 34px 14px 14px; border-radius: 26px 26px 10px 10px; background: #f3c14b; }
.seat { height: 46px; padding: 0; border: 0; border-radius: 12px 12px 4px 4px; background: #fff; }
=== ref App.jsx
import { useState } from "react";
import "./style.css";

const PUPILS = ["Ерлан", "Дана", "Санжар", "Алуа"];
const SEATS = [1, 2, 3, 4, 5, 6];

function Pupils({ chosen, onChoose }) {
  return (
    <div>
      {PUPILS.map((name) => (
        <button
          key={name}
          type="button"
          className="pupil"
          aria-pressed={name === chosen}
          onClick={() => onChoose(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

function Bus({ places, onSeat }) {
  return (
    <div className="bus">
      {SEATS.map((n) => (
        <button key={n} type="button" className="seat" onClick={() => onSeat(n)}>
          {PUPILS.find((name) => places[name] === n) ?? n}
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const [places, setPlaces] = useState({}); // { Дана: 3 } - Дана 3-орында
  const [chosen, setChosen] = useState(null);

  const left = PUPILS.filter((name) => !places[name]).length;

  function handleSeat(n) {
    const owner = PUPILS.find((name) => places[name] === n);
    if (owner) {
      setPlaces({ ...places, [owner]: null });
    } else if (chosen) {
      setPlaces({ ...places, [chosen]: n });
      setChosen(null);
    }
  }

  return (
    <>
      <Pupils
        chosen={chosen}
        onChoose={(name) => setChosen(name === chosen ? null : name)}
      />
      <p id="left">Орынсыз: {left}</p>
      <Bus places={places} onSeat={handleSeat} />
    </>
  );
}
=== tests
- Бір уақытта бір оқушы ғана таңдалады :: const state = () => $$(".pupil").map((x) => x.getAttribute("aria-pressed")).join();
  await click($$(".pupil")[0]);
  await click($$(".pupil")[2]);
  const two = state();
  await click($$(".pupil")[2]);
  return (two === "false,false,true,false" && state() === "false,false,false,false") || `Ерлан, сосын Санжар басылғанда: ${two}. Санжар қайта басылғанда: ${state()}`
- Таңдалған оқушы бос орынға отырады :: await click($$(".pupil")[1]);
  await click($$(".seat")[3]);
  if (text($$(".seat")[3]) !== "Дана") return `4-орында «${text($$(".seat")[3])}» тұр, «Дана» болуы керек`;
  if ($$(".pupil")[1].getAttribute("aria-pressed") !== "false") return "Дана отырды, ал таңдау тазармады";
  return text($("#left")) === "Орынсыз: 3"
- Ешкім таңдалмаса, бос орын өзгермейді :: await click($$(".seat")[0]);
  return (eq($$(".seat").map(text), ["1", "2", "3", "4", "5", "6"]) && text($("#left")) === "Орынсыз: 4") || `Орындарда: ${$$(".seat").map(text).join(", ")}`
- Орын ауыстырса, ескісі босайды :: await click($$(".pupil")[1]);
  await click($$(".seat")[3]);
  await click($$(".pupil")[1]);
  await click($$(".seat")[0]);
  if (!eq($$(".seat").map(text), ["Дана", "2", "3", "4", "5", "6"])) return `Дана 4-орыннан 1-орынға ауысты, ал орындарда: ${$$(".seat").map(text).join(", ")}`;
  return text($("#left")) === "Орынсыз: 3"
- Бос емес орын басылса, оқушы тұрады :: await click($$(".pupil")[0]);
  await click($$(".seat")[5]);
  await click($$(".seat")[5]);
  return (text($$(".seat")[5]) === "6" && text($("#left")) === "Орынсыз: 4") || `6-орында «${text($$(".seat")[5])}», «${text($("#left"))}»`
- Төртеуі де отырады :: for (const [p, s] of [[0, 0], [1, 1], [2, 4], [3, 5]]) { await click($$(".pupil")[p]); await click($$(".seat")[s]); }
  return (eq($$(".seat").map(text), ["Ерлан", "Дана", "3", "4", "Санжар", "Алуа"]) && text($("#left")) === "Орынсыз: 0") || `Орындарда: ${$$(".seat").map(text).join(", ")}. ${text($("#left"))}`
- Біреудің орнына басқа оқушы отырып қалмайды :: await click($$(".pupil")[0]);
  await click($$(".seat")[2]);
  await click($$(".pupil")[3]);
  await click($$(".seat")[2]);
  return text($$(".seat")[2]) === "3" || `Ерлан отырған орын басылды. Ол босауы керек, ал онда «${text($$(".seat")[2])}» тұр`
=== hints
- Екі мән керек: кім таңдалды және кім қай орында. Екеуі де `Pupils` пен `Bus` үшін ортақ, демек `App` ішінде тұрады.
- Орындарды оқушының аты бойынша сақтасаң, бір оқушыға екі орын тимейді: `{ Дана: 3 }`. Ауысқанда сол қасиет жаңа мән алады.
- Орын басылғанда алдымен иесін ізде: `PUPILS.find((name) => places[name] === n)`. Табылса, босат, табылмаса және оқушы таңдалса, отырғыз. Санын `filter` береді.
=== after
State-ті «орын - оқушы» деп сақтасаң, ауысқан сайын ескі орнын іздеп өшіру керек болар еді. «Оқушы - орын» пішіні «бір адам - бір орын» ережесін өзі ұстап тұр.
:::

:::quiz
1. `Header` мен `Settings` компоненттерінің әрқайсысында `const [lang, setLang] = useState("kk")` жазылған. Баптауда тіл ауыстырылса, тақырыпта не болады?
a) Тақырып та ауысады, өйткені екі state-тің аты бірдей
b) Тақырып өзгермейді, ол өз state-ін оқиды !
c) React екі state-ті біріктіріп, ескерту шығарады
d) Тақырып келесі басуда ғана ауысады
> Әр `useState` өз компонентіне тиесілі, аттың бірдей болуы ештеңе білдірмейді. Ескерту де шықпайды, сондықтан мұндай қатені көзбен байқайсың.

2. `count` мәні `Counter`, `Chart` және `Summary` компоненттеріне керек. Ағашына қарап, state-тің орнын тап.
```text
App
├─ Header
└─ Report
   ├─ Counter
   └─ Results
      ├─ Chart
      └─ Summary
```
a) `App`, ең жоғарыда тұрғаны сенімді
b) `Counter`, батырма соның ішінде
c) `Results`, екі компонент соның ішінде
d) `Report`, үшеуі де соның ішінде !
> `Results` ішінде `Counter` жоқ, ал `Counter` өз state-ін көршісіне бере алмайды. Үшеуінің ең жақын ортақ атасы - `Report`. `App` та жарайды, бірақ `Header` босқа қайта шақырылады.

3. Мына мәндердің қайсысы state болуы керек?
a) Іздеу өрісіне терілген сөз !
b) Сол сөзбен табылған кітаптар тізімі
c) Табылған кітаптардың саны
d) «Ештеңе табылмады» жазуының көріну-көрінбеуі
> Терілген сөзді адамнан басқа ешкім білмейді. Қалған үшеуі сол сөз бен кітаптар тізімінен есептеледі, оларды сақтасаң, бәрін қатар жаңартып отыруың керек.

4. `Price` ішінде `const [value] = useState(props.price)` жазылған. Ата компонент `price` мәнін 500-ден 700-ге ауыстырды. `value` қандай?
a) 700, props өзгерсе, state те өзгереді
b) `undefined`, state тазарып қалады
c) 500, бастапқы мән бір рет қана алынады !
d) 1200, екі мән қосылады
> `useState` жақшасы компонент бірінші рет шыққанда ғана есепке алынады. Жаңа бағаны көрсету үшін state-ті алып тастап, `props.price` мәнін тікелей қолдан.

5. Бала компонент атасының state-ін қалай өзгерте алады?
a) Props-қа жаңа мән меншіктеп: `props.count = 5`
b) Атасы берген функцияны шақырып !
c) Өз ішінде дәл сол атпен `useState` жазып
d) Ешқалай, state тек бір компонентке көрінеді
> Мән төмен түседі, ал функция балаға «маған хабарла» деген жол ашады. Props-ты өзгерту қате береді, өз `useState` жазу екінші state жасайды.

6. Сұрақ-жауап бетінде он сұрақ бар, бір уақытта біреуінің жауабы ғана ашық тұруы керек. Қандай state дұрыс?
a) Әр сұрақтың ішінде `open`, мәні `true` не `false`
b) Ата компонентте он мәннен тұратын `[false, false, …]` массиві
c) Ата компонентте ашық сұрақтар саны
d) Ата компонентте `openId`, мәні сұрақтың `id`-і не `null` !
> `openId` екі сұрақ қатар ашық күйді мүлде көрсете алмайды. Массивпен де жасауға болады, бірақ онда «қалғанын жап» деген ережені өзің ұстап отырасың.

7. `<Row onDelete={remove(row.id)} />` деп жазылды. Бет ашылғанда не болады?
a) `remove` бірден, жол әлі басылмай тұрып шақырылады !
b) Батырма басылғанда жол өшеді
c) `onDelete` ешқашан шақырылмайды, қате де шықпайды
d) `remove` тек соңғы жолға қолданылады
> Жақша функцияны сол жерде шақырады, props-қа оның қайтарғаны барады. Ол state өзгертсе, React `Too many re-renders` деп тоқтайды. Керегі - `onDelete={() => remove(row.id)}`.

8. State-ті керек жерінен әлдеқайда жоғары көтерудің зияны қандай?
a) Мән төмен қарай жетпей қалады
b) React мұндайға рұқсат бермей, қате шығарады
c) Қатысы жоқ компоненттер де қайта шақырылып, props тізімі ұзарады !
d) State бет жаңарғанда өшіп қалады
> Код дұрыс жұмыс істей береді, сондықтан зияны бірден көрінбейді. Бет жаңарғанда state қай деңгейде тұрса да өшеді.
:::
