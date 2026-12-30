---
stage: react
title: Формалар
lead: Өріске терілген әр әріп бірден футболканың арқасына түседі. Осы сабақта сол футболканы жасап, тапсырыс формасына айналдырасың: ол қатені өрістің жанында айтады, дайын тапсырысты тізімге қосады, сосын серверге жібереді.
time: 75
goals:
- Өрістің мәнін state-ке байланыстырып, терілген мәтінді орнында өңдеу
- Бірнеше өрісті бір объектімен және бір функциямен басқару
- Қатені өрістің жанында, керек сәтінде көрсету
- Форманы жіберіп, күту мен сәтсіз жауапты адамға білдіру
terms:
- басқарылатын өріс | controlled input | Не көрсететінін компоненттің state-і шешетін енгізу орны: мәні `value` арқылы беріледі.
- басқарылмайтын өріс | uncontrolled input | Терілген мәтінді браузердің өзі сақтайтын енгізу орны. Код оны форма жіберілгенде ғана оқиды.
- есептелетін кілт | computed property name | Объектідегі қасиеттің атын айнымалыдан алатын жазу: `{ [name]: value }`.
- қате хабары | error message | Өрістің жанында тұрып, нені қалай түзеу керегін айтатын сөйлем.
- жіберу күйі | submission status | Тапсырыс жолда ма, қабылданды ма, сәтсіз болды ма - соны бір сөзбен сақтайтын state.
recap:
- Басқарылатын өрісте `value` state-тен алынады, `onChange` сол state-ті жаңартады. Өріс state-те не тұрса, соны көрсетеді.
- React-те `onChange` өрістен шыққанда емес, әр әріптен кейін шақырылады.
- Бірнеше өріске бір объект пен бір функция жетеді: `setForm({ ...form, [name]: value })`. `...form` ұмытылса, қалған қасиеттер жоғалады.
- Құсбелгінің күйі `checked` ішінде. `type="number"` өрісінен де мәтін келеді, есеп алдында оны `Number` арқылы санға айналдыр.
- Қате хабары state-ке жазылмайды, форманың мәнінен есептеледі. Оны адам жіберіп көргеннен кейін көрсет.
- Серверге жібергенде күту, сәтті және сәтсіз күйдің әрқайсысын көрсет, терілген мәтінді жоғалтпа.
---
## Өрісті state басқарады {#jersey}

Спорт дүкенінің бетінде футболканың арқасына жазу бастыруға болады. Екі өріске де өзіңше жазып көр.

:::live jersey
@ height: 260
@ note: Атыңды кіші әріппен тер: футболкада да, өрістің өзінде де бас әріп шығады. Сосын `.toUpperCase()` бөлігін өшіріп, қайта көр.
=== App.jsx
import { useState } from "react";
import Jersey from "./Jersey.jsx";
import "./style.css";

export default function App() {
  const [name, setName] = useState("АЛУА");
  const [number, setNumber] = useState("7");

  return (
    <div className="shop">
      <div className="fields">
        <label>
          Арқадағы жазу
          <input
            value={name}
            maxLength={12}
            onChange={(event) => setName(event.target.value.toUpperCase())}
          />
        </label>
        <label>
          Нөмірі
          <input
            value={number}
            maxLength={2}
            onChange={(event) => setNumber(event.target.value)}
          />
        </label>
      </div>
      <Jersey name={name} number={number} />
    </div>
  );
}
=== Jersey.jsx
// Дайын компонент: футболканы SVG-мен салады
export default function Jersey({ name, number, color = "#7c1d2e" }) {
  return (
    <svg className="jersey" viewBox="0 0 220 220" role="img" aria-label={`${name} ${number}`}>
      <path
        fill={color}
        d="M72 18 20 46l18 46 24-10v124h96V82l24 10 18-46-52-28q-38 30-76 0z"
      />
      <path fill="#000" opacity="0.15" d="M110 33q19 0 38-15l52 28-18 46-24-10v124h-48z" />
      <path
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        d="M72 18q38 30 76 0M27 43l18 47M193 43l-18 47"
      />
      <g fill="#fff" textAnchor="middle" fontWeight="700">
        <text x="110" y="82" fontSize={Math.min(20, 120 / name.length)}>{name}</text>
        <text x="110" y="164" fontSize="76">{number}</text>
      </g>
    </svg>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; }
.shop { display: flex; align-items: center; gap: 20px; }
.fields { flex: 1; display: grid; gap: 14px; min-width: 0; max-width: 280px; }
label { display: grid; gap: 4px; }
input { width: 100%; box-sizing: border-box; font: inherit; padding: 8px 10px; }
.jersey { width: 45%; max-width: 220px; }
:::

«әлия» деп терсең, өрістің ішінде «ӘЛИЯ» тұрады. Кәдімгі өріс бұлай істемейді: адам не терсе, соны көрсетеді.

Мұнда өрісте не тұратынын браузер емес, React шешеді. `name` деген бір state екі жерге барады: өрістің `value` атрибутына және футболкаға. Сондықтан екеуі ешқашан екі түрлі болып қалмайды.

:::note
Мәтінді теріліп жатқанда түрлендірудің бір кемшілігі бар: сөздің ортасына кіші әріп қоссаң, меңзер соңына секіріп кетеді, себебі React өрістің мәнін қайта жазды. Ұзын мәтінде түрлендіруді көрсетер не жіберер сәтке қалдыр.
:::

## Бір әріптің жолы {#path}

Перне басылғаннан экран жаңарғанға дейін не болатынын консольден көрейік.

:::live path
@ view: both
@ height: 110
@ note: «Орал» деп тер: әр әріпке екі жол түседі. Сосын `setCity` тұрған жолды өшіріп, қайта тер. Әріптер қайда кетті?
=== App.jsx
import { useState } from "react";
import "./style.css";

export default function App() {
  const [city, setCity] = useState("");
  console.log(`2. Экранда: «${city}»`);

  function handleChange(event) {
    console.log(`1. Терілді: «${event.target.value}»`);
    setCity(event.target.value);
  }

  return (
    <label>
      Қайда барасың?{" "}
      <input value={city} onChange={handleChange} />
    </label>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; }
input { font: inherit; padding: 8px 10px; }
:::

Әр әріп төрт қадамнан өтеді:

1. Адам перне басады.
2. React `handleChange` функциясын шақырады. `event.target.value` ішінде өрістің жаңа мәтіні тұр.
3. `setCity` state-ті жаңартады, сондықтан компонент қайта шақырылады.
4. Өріс жаңа `value` мәнін, яғни жаңа `city` мәтінін көрсетеді.

Мұндай өрісті **басқарылатын өріс** (controlled input) дейді. Оған екі атрибут керек: `value` не көрсету керегін айтады, `onChange` адамның не тергенін хабарлайды. Біреуін алып тастасаң, шеңбер үзіледі.

[Оқиғалар сабағында](week-25.html) `change` өрістен шыққанда ғана болатын еді. React-тің `onChange` атрибуты басқаша: ол әр әріптен кейін, браузердің `input` оқиғасындай шақырылады.

:::predict frozen
@ q: Адам өрістің соңына «ау» деп терді. Өрісте не тұрады?
=== App.jsx
import { useState } from "react";

export default function App() {
  const [city] = useState("Орал");

  return (
    <label>
      Қайда барасың? <input value={city} />
    </label>
  );
}
=== options
* «Оралау»
* «ау»
* Өріс бос қалады
*! «Орал», терілген әріптер шықпайды
=== why
`value={city}` өрісте «Орал» тұруы керек дейді, ал `city` ешқашан өзгермейді. Сондықтан React әр әріптен кейін өріске қайтадан «Орал» деп жазады. Нәтижедегі өріске өзің теріп көр.
:::

:::warn
`value` жазып, `onChange` қоюды ұмыту. Өріс «қатып» қалады, ал консольде `You provided a value prop to a form field without an onChange handler` деген ескерту шығады. Өріс шынымен тек оқуға арналса, қасына `readOnly` жаз. Адам өзгертетін бастапқы мән ғана керек болса, `value` орнына `defaultValue` бар.
:::

## Бірнеше өріс, бір объект {#many}

Футболканың түсі, өлшемі, капитан белгісі де керек болды. Әр өріске бөлек `useState` пен бөлек функция жазбай, бәрін бір объектіге жинаймыз. Оң жақта сол объектінің қазіргі күйі тұр.

:::live order
@ height: 400
@ note: Әр өрісті өзгертіп, объектідегі қай қасиет ауысқанына қара. Сосын `[name]` дегеннің тік жақшасын алып таста: өрістер қатып қалады, ал объектіде `name` деген бөтен қасиет пайда болады.
=== App.jsx
import { useState } from "react";
import Jersey from "./Jersey.jsx";
import "./style.css";

const COLORS = [
  { value: "#7c1d2e", label: "Қызыл" },
  { value: "#1f4d8f", label: "Көк" },
  { value: "#1c6236", label: "Жасыл" },
];

export default function App() {
  const [order, setOrder] = useState({
    text: "ДӘУРЕН", number: "10", size: "M", color: "#1f4d8f", captain: false,
  });

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setOrder({ ...order, [name]: type === "checkbox" ? checked : value });
  }

  return (
    <div className="shop">
      <div className="fields">
        <label>
          Арқадағы жазу
          <input name="text" value={order.text} maxLength={12} onChange={handleChange} />
        </label>
        <label>
          Нөмірі
          <input name="number" value={order.number} maxLength={2} onChange={handleChange} />
        </label>
        <label>
          Өлшемі
          <select name="size" value={order.size} onChange={handleChange}>
            <option>S</option>
            <option>M</option>
            <option>L</option>
          </select>
        </label>
        <fieldset>
          <legend>Түсі</legend>
          {COLORS.map(({ value, label }) => (
            <label key={value} className="line">
              <input
                type="radio"
                name="color"
                value={value}
                checked={order.color === value}
                onChange={handleChange}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="line">
          <input
            type="checkbox"
            name="captain"
            checked={order.captain}
            onChange={handleChange}
          />
          Капитан белгісі
        </label>
      </div>
      <div className="view">
        <Jersey {...order} />
        <pre>{JSON.stringify(order, null, 2)}</pre>
      </div>
    </div>
  );
}
=== Jersey.jsx
// Дайын компонент: футболканы SVG-мен салады
export default function Jersey({ text, number, color, captain }) {
  return (
    <svg className="jersey" viewBox="0 0 220 220" role="img" aria-label={`${text} ${number}`}>
      <path
        fill={color}
        d="M72 18 20 46l18 46 24-10v124h96V82l24 10 18-46-52-28q-38 30-76 0z"
      />
      <path fill="#000" opacity="0.15" d="M110 33q19 0 38-15l52 28-18 46-24-10v124h-48z" />
      <path
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        d="M72 18q38 30 76 0M27 43l18 47M193 43l-18 47"
      />
      {captain && <path fill="#f3c14b" d="M42 34l12-6 4 56-10 4z" />}
      <g fill="#fff" textAnchor="middle" fontWeight="700">
        <text x="110" y="82" fontSize={Math.min(20, 120 / text.length)}>{text}</text>
        <text x="110" y="164" fontSize="76">{number}</text>
      </g>
    </svg>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; }
.shop { display: flex; gap: 28px; }
.fields { display: grid; gap: 12px; align-content: start; }
label { display: grid; gap: 4px; }
.line { display: flex; align-items: center; gap: 8px; }
input, select { font: inherit; padding: 6px 10px; }
fieldset { border: 1px solid #b9ad9a; border-radius: 8px; }
.jersey { width: 170px; }
pre { margin: 0; font-size: 14px; }
@media (max-width: 540px) {
  .shop { flex-direction: column-reverse; }
  .view { position: sticky; top: 0; display: flex; gap: 12px; background: #fff; }
  .jersey { width: 110px; }
  pre { font-size: 12px; }
}
:::

Бес өріске бір `handleChange` жетті. Әр өрістің `name` атрибуты объектідегі қасиеттің атымен бірдей, функция соған қарап керек қасиетті табады.

`[name]: value` жазуындағы тік жақша қасиеттің атын айнымалыдан алады. `name` ішінде `"size"` тұрса, `size` қасиеті өзгереді. Мұны **есептелетін кілт** (computed property name) дейді. Алдындағы `...order` қалған төрт қасиетті жаңа объектіге көшіреді.

Өрістің түріне қарай байланысатын атрибут та, оқылатын мән де ауысады:

| Өріс | State-тен алатыны | `onChange` ішінде оқылатыны |
|---|---|---|
| мәтін, сан, күн, `<textarea>` | `value={form.text}` | `event.target.value` |
| тізім | `<select value={form.size}>` | `event.target.value` |
| құсбелгі | `checked={form.captain}` | `event.target.checked` |
| таңдау батырмасы | `checked={form.color === "red"}` | `event.target.value` |

:::predict spread
@ q: Адам «Қайда» өрісін «Орал» деп өзгертті. Төмендегі абзацта не тұрады?
=== App.jsx
import { useState } from "react";

export default function App() {
  const [trip, setTrip] = useState({ from: "Алматы", to: "Тараз" });

  function handleChange(event) {
    const { name, value } = event.target;
    setTrip({ [name]: value });
  }

  return (
    <>
      <label>Қайдан <input name="from" value={trip.from} onChange={handleChange} /></label>
      <br />
      <label>Қайда <input name="to" value={trip.to} onChange={handleChange} /></label>
      <p>Рейс: {trip.from} → {trip.to}</p>
    </>
  );
}
=== options
* «Рейс: Алматы → Орал»
* «Рейс: Алматы → Тараз»
*! «Рейс: → Орал»
* «Рейс: Орал → Орал»
=== why
Жаңа объектіде `to` ғана бар, `...trip` жазылмағандықтан `from` жоғалды. Ең қауіптісі - бірінші өрісте «Алматы» деген жазу әлі тұр: `value` мәні `undefined` болған өрісті React браузерге қайтарып береді. Адам бәрі дұрыс деп ойлайды, ал state бос.
:::

`type="number"` өрісі сан ғана тергізеді, бірақ `event.target.value` бәрібір мәтін. Оның зияны қосу кезінде білінеді.

:::predict glue
@ view: console
@ q: Өрістен келген 2 state-ке мәтін болып түсті. Консольге не шығады?
=== App.jsx
import { useState } from "react";

export default function App() {
  const [count] = useState("2");
  console.log(count * 3, count + 3);

  return <p>Билет саны: {count}</p>;
}
=== options
* 6 5
*! 6 23
* 222 23
* NaN 5
=== why
`*` мәтінді өзі санға айналдырады, ал `+` мәтінді көрсе, жалғап қояды. Сондықтан қате бірден байқалмайды: көбейту дұрыс шығады, қосу бұзылады. Есептің алдында `Number(count)` жаз.
:::

## Қатені керек сәтінде айт {#errors}

Енді форма бос жазу мен оғаш нөмірді қабылдамауы керек. Ештеңе жазбай «Тапсырыс беру» батырмасын бас.

:::live check
@ height: 270
@ note: Екі қате шыққан соң, өрістерді біртіндеп түзет: хабар қай сәтте жоғалады? Сосын `tried ? validate(order) : {}` орнына `validate(order)` жазып, қайта іске қос.
=== App.jsx
import { useState } from "react";
import { validate } from "./validate.js";
import "./style.css";

export default function App() {
  const [order, setOrder] = useState({ text: "", number: "" });
  const [tried, setTried] = useState(false);

  const errors = tried ? validate(order) : {};

  function handleChange(event) {
    setOrder({ ...order, [event.target.name]: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    setTried(true);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="text">Арқадағы жазу</label>
      <input
        id="text"
        name="text"
        value={order.text}
        onChange={handleChange}
        aria-invalid={Boolean(errors.text)}
        aria-describedby="text-error"
      />
      <p id="text-error" className="error">{errors.text}</p>

      <label htmlFor="number">Нөмірі</label>
      <input
        id="number"
        name="number"
        value={order.number}
        onChange={handleChange}
        aria-invalid={Boolean(errors.number)}
        aria-describedby="number-error"
      />
      <p id="number-error" className="error">{errors.number}</p>

      <button type="submit">Тапсырыс беру</button>
    </form>
  );
}
=== validate.js
export function validate(order) {
  const errors = {};
  if (order.text.trim() === "") {
    errors.text = "Арқаға не жазылатынын тер";
  }

  const number = Number(order.number);
  if (!Number.isInteger(number) || number < 1 || number > 99) {
    errors.number = "Нөмір 1 мен 99 арасындағы бүтін сан болады";
  }
  return errors;
}
=== style.css
body { font-family: system-ui, sans-serif; }
label { display: block; }
input, button { font: inherit; padding: 8px 10px; }
input[aria-invalid="true"] { border: 2px solid #a3271d; }
.error { min-height: 1.4em; margin: 4px 0 10px; color: #a3271d; }
:::

`validate` - кәдімгі функция: форманы алып, қателер объектісін қайтарады. Қате жоқ болса, объект бос.

`errors` state-ке салынбаған. Ол компонент шақырылған сайын `order` ішінен қайта есептеледі, сондықтан өріс түзелген сәтте **қате хабары** (error message) өзі жоғалады. `setErrors` жазсаң, хабарды қашан өшіру керегін де өзің ойлап отырар едің.

State-те тұрғаны - `tried`, яғни «адам жіберіп көрді ме?» деген сұрақтың жауабы. Ол болмаса, бет ашылған бойда бос өрістер қызарып тұрар еді: адам әлі ештеңе істеген жоқ, ал форма ұрысып жатыр.

`noValidate` браузердің өз тексеруін өшіреді, әйтпесе екі хабар қатар шығады. `aria-invalid` мен `aria-describedby` арқылы экран оқу құралы өріске жеткенде қате мәтінін де оқиды.

:::warn
Қате бар кезде батырманы `disabled` қылып қою. Адам батырманың неге басылмайтынын білмей, бетті жауып кетуі мүмкін. Батырма басылсын, ал форма нені түзеу керегін өрістің жанында айтсын.
:::

## Жіберу {#submit}

Бүкіл командаға футболка керек. «Қосу» басылса, жаңа футболка ілгішке қосылады да, форма келесі ойыншыға босайды.

:::live team
@ height: 330
@ note: 9 нөмірін терші: ілгіштегі қай футболка белгіленді? Екі ойыншы қос, сосын `setForm(EMPTY)` жолын өшіріп көр. Келесі адамға не ыңғайсыз?
=== App.jsx
import { useState } from "react";
import Jersey from "./Jersey.jsx";
import "./style.css";

const EMPTY = { text: "", number: "" };

export default function App() {
  const [team, setTeam] = useState([
    { id: 1, text: "САНЖАР", number: "9" },
    { id: 2, text: "ӘЛИЯ", number: "7" },
  ]);
  const [form, setForm] = useState(EMPTY);

  const owner = team.find((player) => player.number === form.number);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value.toUpperCase() });
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (owner) return;

    setTeam([...team, { ...form, id: Date.now() }]);
    setForm(EMPTY);
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <label>
          Жазу <input name="text" value={form.text} onChange={handleChange} required />
        </label>
        <label>
          Нөмір <input name="number" value={form.number} onChange={handleChange} required />
        </label>
        <button type="submit">Қосу</button>
      </form>
      <p role="status">{owner && `${owner.number} нөмірін ${owner.text} алған`}</p>
      <ul>
        {team.map((player) => (
          <li key={player.id} className={player === owner ? "busy" : ""}>
            <Jersey {...player} />
          </li>
        ))}
      </ul>
    </>
  );
}
=== Jersey.jsx
// Дайын компонент: футболканы SVG-мен салады
export default function Jersey({ text, number, color = "#1f4d8f" }) {
  return (
    <svg className="jersey" viewBox="0 0 220 220" role="img" aria-label={`${text} ${number}`}>
      <path
        fill={color}
        d="M72 18 20 46l18 46 24-10v124h96V82l24 10 18-46-52-28q-38 30-76 0z"
      />
      <path fill="#000" opacity="0.15" d="M110 33q19 0 38-15l52 28-18 46-24-10v124h-48z" />
      <path
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        d="M72 18q38 30 76 0M27 43l18 47M193 43l-18 47"
      />
      <g fill="#fff" textAnchor="middle" fontWeight="700">
        <text x="110" y="82" fontSize={Math.min(20, 120 / text.length)}>{text}</text>
        <text x="110" y="164" fontSize="76">{number}</text>
      </g>
    </svg>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; }
form { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
input, button { font: inherit; padding: 6px 10px; }
[name="text"] { width: 8em; }
[name="number"] { width: 3em; }
[role="status"] { min-height: 1.4em; margin: 8px 0; }
ul { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
li { padding: 6px; border: 3px solid transparent; border-radius: 12px; }
.busy { border-color: #c8321f; }
.jersey { display: block; width: 104px; }
:::

`onSubmit` батырмаға емес, `<form>` тегіне қойылады: батырма басылса да, өрісте `Enter` басылса да шақырылады. Бірінші жолы - `event.preventDefault()`, онсыз бет қайта ашылып, state-тің бәрі жоғалады. Бос өрісті `required` атрибуты өткізбейді, оны браузердің өзі тексереді.

Форманы тазалау үшін өрістерге тиіспедік. State бос объектіге ауысты, өрістер соны көрсетті.

`owner` - нөмірдің иесі. Ол да state емес, `team` мен `form` ішінен есептеледі, сондықтан нөмір терілген сәтте-ақ хабар шығып, иесінің футболкасы белгіленеді. Бұл ұрысу емес, кеңес: адам бос нөмірді бірден таңдайды.

Тапсырыс серверге барса, арада біраз уақыт өтеді, ал жауап сәтсіз болуы да мүмкін. Формада оның бәрі көрінуі керек.

:::live send
@ height: 150
@ note: Жіберіп көр, сосын `/api/orders` орнына `/api/error` жаз: сервер 500 деп жауап береді. Терілген мәтін орнында қалды ма?
=== App.jsx
import { useState } from "react";
import "./style.css";

export default function App() {
  const [text, setText] = useState("ТИМУР");
  const [status, setStatus] = useState("idle");

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("sending");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) throw new Error(`Жауап коды: ${response.status}`);
      setStatus("done");
      setText("");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Арқадағы жазу{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>{" "}
      <button type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Жіберіліп жатыр…" : "Жіберу"}
      </button>
      {status === "done" && <p role="status">Тапсырыс қабылданды.</p>}
      {status === "failed" && <p role="alert">Жіберілмеді. Мәтінің орнында, қайта көр.</p>}
    </form>
  );
}
=== style.css
body { font-family: system-ui, sans-serif; }
input, button { font: inherit; padding: 8px 10px; }
[role="status"] { color: #1c6236; }
[role="alert"] { color: #a3271d; }
=== api.json
{ "/api/orders": [] }
:::

`status` - **жіберу күйі** (submission status), бір сәтте төрт сөздің біреуі ғана. `isSending`, `isDone`, `isFailed` деген үш бөлек state болса, «жіберіліп те жатыр, бітіп те қойды» деген мағынасыз жағдай шығып кетуі мүмкін еді.

Күту кезінде батырма басылмайды, әйтпесе асыққан адам бір тапсырысты екі рет жібереді. Мұнда `disabled` орынды: себебі батырманың өзінде жазулы тұр.

Сұраныс `handleSubmit` ішінен кетеді, себебі ол адамның басуына жауап. Бет ашылғанда өзі келуі керек дерек басқаша алынады, оны [useEffect сабағында](week-45.html) үйренесің.

:::deep әр өрісті басқару міндетті ме
Кейде тергенде ештеңе өзгермейді, дерек жібергенде ғана керек. Ондайда `value` мен `onChange` жазбай, мәтінді браузердің өзіне қалдыруға болады. Бұл - **басқарылмайтын өріс** (uncontrolled input), мәнін [FormData](week-26.html) жинап береді:

```jsx
function save(formData) {
  console.log(formData.get("city"));
}

<form action={save}>
  <input name="city" defaultValue="Орал" />
  <button type="submit">Сақтау</button>
</form>
```

`<form>` тегінің `action` атрибутына функция беру React 19-да пайда болды. Функцияға дайын `FormData` келеді, `event.preventDefault()` керек емес, ал функция сәтті аяқталған соң React мұндай өрістерді бастапқы мәніне өзі қайтарады.

Таңдау оңай: әр әріпке жауап керек болса (тірі көрініс, қалған таңба саны, бірден шығатын кеңес), өрісті state басқарсын. Дерек тек жібергенде керек болса, FormData жетеді.
:::

:::task badge
@ level: 1
@ title: Олимпиада бейджі
=== text
Олимпиадаға келген оқушы экранға есімін тереді, бейджі қасында бірден толады. Өрісті state-ке байланыстыр:

- бет ашылғанда өріс бос, `#badge` ішінде «Есімің осында шығады» деп тұрады;
- терілген мәтін `#badge` ішінде әр әріппен бірге өзгереді;
- «Тазалау» батырмасы өрісті де, бейджді де бастапқы күйіне қайтарады.
=== start App.jsx
import { useState } from "react";
import "./style.css";

export default function App() {
  return (
    <main>
      <label>
        Есімің <input id="name" />
      </label>{" "}
      <button type="button" id="clear">Тазалау</button>
      <p id="badge">Есімің осында шығады</p>
    </main>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; }
input, button { font: inherit; padding: 6px 10px; }
#badge { width: fit-content; padding: 18px 26px; border: 3px solid #1f4d8f; border-radius: 12px; }
=== ref App.jsx
import { useState } from "react";
import "./style.css";

export default function App() {
  const [name, setName] = useState("");

  return (
    <main>
      <label>
        Есімің{" "}
        <input id="name" value={name} onChange={(event) => setName(event.target.value)} />
      </label>{" "}
      <button type="button" id="clear" onClick={() => setName("")}>Тазалау</button>
      <p id="badge">{name || "Есімің осында шығады"}</p>
    </main>
  );
}
=== tests
- Басында өріс бос, бейджде үлгі сөз тұр :: $("#name").value === "" && text($("#badge")) === "Есімің осында шығады"
- Терілген есім бейджге әріптеп түседі :: await type($("#name"), "Да");
  const half = text($("#badge"));
  await type($("#name"), "Дана");
  return (half === "Да" && text($("#badge")) === "Дана") || `«Да» терілгенде бейджде «${half}», «Дана» терілгенде «${text($("#badge"))}» тұр`
- Терілген мәтін өрістің өзінде де қалады :: await type($("#name"), "Жанель");
  return $("#name").value === "Жанель" || `Өрісте «${$("#name").value}» тұр. value бар жерде onChange state-ті жаңартуы керек`
- «Тазалау» өрісті де, бейджді де босатады :: await type($("#name"), "Санжар");
  await click($("#clear"));
  if ($("#name").value !== "") return "Өрісте мәтін қалып қойды. Оның value мәні state-тен алына ма?";
  return text($("#badge")) === "Есімің осында шығады"
=== hints
- Бір ғана state керек: терілген есім. Өріс те, бейдж де соны көрсетеді.
- Өріске `value` мен `onChange` қос. Батырма state-ті бос мәтінге ауыстырады, өріске тиіспейді.
- Бейдж ішінде `{name || "Есімің осында шығады"}` жаз: бос мәтін - жалған мән, сондықтан екіншісі алынады.
=== after
«Тазалау» батырмасы өріс туралы ештеңе білмейді, ол тек state-ті босатты. State өзгерсе, оған байланған жердің бәрі өзі жаңарады.
:::

:::task reader
@ level: 1
@ title: Оқу режимі
=== text
Электрондық кітаптың бетінде оқырман қаріпті үлкейтіп, түнгі режимді қосады. Екі өрісті state-ке байланыстыр:

- `#size` жүгірткісі 16-дан 32-ге дейін, бастапқы мәні 18. `#page` мәтінінің қаріп өлшемі сонша пиксель болады;
- `#info` мәтіні - «Қаріп: 18 px», сан жүгірткімен бірге өзгереді;
- `#night` құсбелгісі қойылса, `#page` элементіне `night` класы қосылады, алынса, жоғалады.
=== start App.jsx
import { useState } from "react";
import "./style.css";

export default function App() {
  return (
    <>
      <label>
        Қаріп өлшемі <input type="range" id="size" min="16" max="32" />
      </label>
      <label>
        <input type="checkbox" id="night" /> Түнгі режим
      </label>
      <p id="info">Қаріп: 18 px</p>
      <article id="page" style={{ fontSize: "18px" }}>
        Кеш түсті. Қойшы от жағып, шәйнегін ілді. Алыстан поездың дауысы естілді.
      </article>
    </>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: block; margin-block: 8px; }
#page { padding: 18px; border-radius: 10px; background: #fbf3e4; color: #2b2320; line-height: 1.5; }
#page.night { background: #1d2433; color: #f1e9d8; }
=== ref App.jsx
import { useState } from "react";
import "./style.css";

export default function App() {
  const [size, setSize] = useState("18");
  const [night, setNight] = useState(false);

  return (
    <>
      <label>
        Қаріп өлшемі{" "}
        <input
          type="range"
          id="size"
          min="16"
          max="32"
          value={size}
          onChange={(event) => setSize(event.target.value)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          id="night"
          checked={night}
          onChange={(event) => setNight(event.target.checked)}
        />{" "}
        Түнгі режим
      </label>
      <p id="info">Қаріп: {size} px</p>
      <article id="page" className={night ? "night" : ""} style={{ fontSize: `${size}px` }}>
        Кеш түсті. Қойшы от жағып, шәйнегін ілді. Алыстан поездың дауысы естілді.
      </article>
    </>
  );
}
=== tests
- Басында жүгірткі 18-де, түнгі режим өшірулі :: ($("#size").value === "18" && !$("#night").checked && !$("#page").classList.contains("night")) || `Жүгірткінің мәні: ${$("#size").value}. Оны state-тен алып тұр ма?`
- Жүгірткі қаріпті үлкейтеді :: await type($("#size"), "26");
  return css($("#page"), "font-size") === "26px" || `Жүгірткі 26-да, ал қаріп ${css($("#page"), "font-size")}`
- `#info` ішіндегі сан бірге өзгереді :: await type($("#size"), "31");
  return text($("#info")) === "Қаріп: 31 px"
- Құсбелгі `night` класын қосады :: await check($("#night"), true);
  return ($("#page").classList.contains("night") && $("#night").checked) || "Құсбелгі қойылды, бірақ #page элементінде night класы жоқ"
- Құсбелгі алынса, класс жоғалады :: await check($("#night"), true);
  await check($("#night"), false);
  return !$("#page").classList.contains("night") || "Құсбелгі алынды, ал класс қалып қойды. event.target.checked мәнін оқы"
=== hints
- Екі state керек: өлшем және түнгі режим. Жүгірткі - кәдімгі өріс, мәні `value` ішінде.
- Құсбелгіде `value` емес, `checked` байланысады. `onChange` ішінде де `event.target.checked` оқылады.
- Класты `className={night ? "night" : ""}` береді. Өлшемі - `style={{ fontSize: size + "px" }}`, ал `#info` ішінде 18 орнына `{size}` тұрсын.
=== after
Жүгірткіден де мәтін келді: `"26"`. Мұнда ол зиян емес, өйткені CSS-ке бәрібір `26px` деген мәтін керек. Есепке салсаң, алдымен санға айналдырасың.
:::

:::task camp
@ level: 2
@ type: fix
@ title: Анкета жауапты ұмытып қалады
=== text
Жазғы лагерьдің анкетасында үш өріс бар, ал `#sum` ішінде соның қысқаша мазмұны тұруы керек. Мысалы: «Тимур, 2-ауысым, автобуспен». Құсбелгі қойылмаса, соңы «өзі келеді» болады.

Кодта үш қате бар:

- ауысымды таңдасаң, тізім бұрынғы нұсқаға қайтып кетеді;
- бір өрісті толтырсаң, қалғандарының мәні жоғалады;
- автобус құсбелгісін алып тастасаң да, «автобуспен» деген сөз қалып қояды.

Үшеуін де түзет, өрістердің `id` мәндерін өзгертпе.
=== start App.jsx
import { useState } from "react";

export default function App() {
  const [form, setForm] = useState({ name: "", shift: "1", bus: false });

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ [name]: value });
  }

  return (
    <>
      <p>
        <label htmlFor="name">Есімің</label>{" "}
        <input id="name" name="name" value={form.name} onChange={handleChange} />
      </p>
      <p>
        <label htmlFor="shift">Ауысым</label>{" "}
        <select id="shift" name="shifts" value={form.shift} onChange={handleChange}>
          <option value="1">1-ауысым</option>
          <option value="2">2-ауысым</option>
          <option value="3">3-ауысым</option>
        </select>
      </p>
      <p>
        <label>
          <input
            type="checkbox"
            id="bus"
            name="bus"
            checked={form.bus}
            onChange={handleChange}
          />{" "}
          Автобуспен барамын
        </label>
      </p>
      <p id="sum">
        {form.name}, {form.shift}-ауысым, {form.bus ? "автобуспен" : "өзі келеді"}
      </p>
    </>
  );
}
=== ref App.jsx
import { useState } from "react";

export default function App() {
  const [form, setForm] = useState({ name: "", shift: "1", bus: false });

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  return (
    <>
      <p>
        <label htmlFor="name">Есімің</label>{" "}
        <input id="name" name="name" value={form.name} onChange={handleChange} />
      </p>
      <p>
        <label htmlFor="shift">Ауысым</label>{" "}
        <select id="shift" name="shift" value={form.shift} onChange={handleChange}>
          <option value="1">1-ауысым</option>
          <option value="2">2-ауысым</option>
          <option value="3">3-ауысым</option>
        </select>
      </p>
      <p>
        <label>
          <input
            type="checkbox"
            id="bus"
            name="bus"
            checked={form.bus}
            onChange={handleChange}
          />{" "}
          Автобуспен барамын
        </label>
      </p>
      <p id="sum">
        {form.name}, {form.shift}-ауысым, {form.bus ? "автобуспен" : "өзі келеді"}
      </p>
    </>
  );
}
=== tests
- Ауысым таңдалған күйінде қалады :: await select($("#shift"), "3");
  return ($("#shift").value === "3" && text($("#sum")).includes("3-ауысым")) || "Тізім бұрынғы нұсқаға қайтты. Өрістің name мәнін state-тегі қасиетпен салыстыр"
- Ауысымды өзгерткенде есім жоғалмайды :: await type($("#name"), "Тимур");
  await select($("#shift"), "2");
  return text($("#sum")) === "Тимур, 2-ауысым, өзі келеді"
- Есімді өзгерткенде ауысым мен автобус сақталады :: await select($("#shift"), "2");
  await check($("#bus"), true);
  await type($("#name"), "Мадина");
  return text($("#sum")) === "Мадина, 2-ауысым, автобуспен"
- Құсбелгіні алып тастауға болады :: await type($("#name"), "Ерлан");
  await check($("#bus"), true);
  const on = text($("#sum"));
  await check($("#bus"), false);
  if (!on.endsWith("автобуспен")) return `Құсбелгі қойылғанда «${on}» шықты`;
  return text($("#sum")) === "Ерлан, 1-ауысым, өзі келеді"
=== hints
- Біріншісін `<select>` тегінен ізде: оның `name` атрибуты state-тегі қасиеттің атымен әріптеп бірдей болуы керек.
- Жаңа объектіде бұрынғы қасиеттер де болсын: алдына `...form` қос.
- Құсбелгінің күйі `value` емес, `checked` ішінде: `[name]: type === "checkbox" ? checked : value`.
=== after
Үш қатенің ешқайсысы экранға қате шығарған жоқ. `name` мен қасиет сәйкес келмегенде де код үнсіз жұмыс істеді: `shifts` деген керексіз жаңа қасиет пайда бола берді.
:::

:::task canteen
@ level: 2
@ title: Палаудың бағасы
=== text
Асхана тапсырысты бет арқылы қабылдайды. Бағалар `menu.js` ішінде тұр. Дайын формаға state қосып, `#total` мәтінін есепте:

- порция `size` таңдау батырмаларымен таңдалады, бастапқысы - `half`;
- `salad` және `tea` құсбелгілері бағаға қосымша қосады, басында екеуі де қойылмаған;
- `count` - порция саны, бастапқысы 1. Барлығы: (порция + қосымшалар) × саны;
- `#total` мәтіні - «Барлығы: 900 теңге». Сан өрісі бос не 1-ден кіші болса, «Порция санын жаз».
=== start App.jsx
import { useState } from "react";
import { SIZES, EXTRAS } from "./menu.js";
import "./style.css";

export default function App() {
  return (
    <form>
      <fieldset>
        <legend>Порция</legend>
        {Object.entries(SIZES).map(([id, { name, price }]) => (
          <label key={id}>
            <input type="radio" name="size" value={id} /> {name}, {price} теңге
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Қосымша</legend>
        {Object.entries(EXTRAS).map(([id, { name, price }]) => (
          <label key={id}>
            <input type="checkbox" name={id} /> {name}, {price} теңге
          </label>
        ))}
      </fieldset>
      <label>
        Саны <input type="number" name="count" min="1" />
      </label>
      <p id="total"></p>
    </form>
  );
}
=== ro menu.js
export const SIZES = {
  half: { name: "Жарты порция", price: 900 },
  full: { name: "Толық порция", price: 1500 },
};

export const EXTRAS = {
  salad: { name: "Қызанақ салаты", price: 400 },
  tea: { name: "Сүт қосқан шай", price: 200 },
};
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: block; margin-block: 6px; }
#total { font-size: 1.25rem; font-weight: 700; }
=== ref App.jsx
import { useState } from "react";
import { SIZES, EXTRAS } from "./menu.js";
import "./style.css";

export default function App() {
  const [form, setForm] = useState({ size: "half", salad: false, tea: false, count: "1" });

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  let one = SIZES[form.size].price;
  for (const id of Object.keys(EXTRAS)) {
    if (form[id]) one += EXTRAS[id].price;
  }
  const count = Number(form.count);

  return (
    <form>
      <fieldset>
        <legend>Порция</legend>
        {Object.entries(SIZES).map(([id, { name, price }]) => (
          <label key={id}>
            <input
              type="radio"
              name="size"
              value={id}
              checked={form.size === id}
              onChange={handleChange}
            />{" "}
            {name}, {price} теңге
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Қосымша</legend>
        {Object.entries(EXTRAS).map(([id, { name, price }]) => (
          <label key={id}>
            <input type="checkbox" name={id} checked={form[id]} onChange={handleChange} />{" "}
            {name}, {price} теңге
          </label>
        ))}
      </fieldset>
      <label>
        Саны{" "}
        <input
          type="number"
          name="count"
          min="1"
          value={form.count}
          onChange={handleChange}
        />
      </label>
      <p id="total">{count >= 1 ? `Барлығы: ${one * count} теңге` : "Порция санын жаз"}</p>
    </form>
  );
}
=== tests
- Басында жарты порция таңдалған, баға 900 :: ($('[value="half"]').checked && $('[name="count"]').value === "1") ? text($("#total")) === "Барлығы: 900 теңге" : "Бет ашылғанда жарты порция белгіленіп, саны 1 болып тұруы керек"
- Толық порция 1500 теңге :: await check($('[value="full"]'), true);
  if ($('[value="half"]').checked) return "Екі порция қатар белгіленіп тұр. checked әр батырмада өз value мәнімен салыстырылсын";
  return text($("#total")) === "Барлығы: 1500 теңге"
- Қосымшалар бағаға қосылады және алынады :: await check($('[name="salad"]'), true);
  await check($('[name="tea"]'), true);
  const both = text($("#total"));
  await check($('[name="salad"]'), false);
  if (both !== "Барлығы: 1500 теңге") return `Жарты порция, салат, шай: «${both}» шықты, 1500 болуы керек`;
  return text($("#total")) === "Барлығы: 1100 теңге"
- Саны бүкіл бағаны көбейтеді :: await check($('[value="full"]'), true);
  await check($('[name="tea"]'), true);
  await type($('[name="count"]'), "3");
  return text($("#total")) === "Барлығы: 5100 теңге" || `3 × (1500 + 200) = 5100, ал бетте «${text($("#total"))}»`
- Сан өрісі бос не 0 болса, баға орнына сөз тұрады :: await type($('[name="count"]'), "");
  const empty = text($("#total"));
  await type($('[name="count"]'), "0");
  return (empty === "Порция санын жаз" && text($("#total")) === "Порция санын жаз") || `Бос өрісте «${empty}», 0 болғанда «${text($("#total"))}» шықты`
=== hints
- Бір объект жеткілікті: `{ size: "half", salad: false, tea: false, count: "1" }`. Қорытынды баға state емес, содан есептеледі.
- Таңдау батырмасында `checked={form.size === id}`, құсбелгіде `checked={form[id]}`. Екеуіне де бір `handleChange` жарайды.
- Бір порцияның бағасын `SIZES[form.size].price` береді. Оған қойылған қосымшаларды қос, сосын `Number(form.count)` санына көбейт.
=== after
`#total` үшін бөлек state керек болған жоқ. Форма өзгерсе, компонент қайта шақырылады да, баға жаңадан есептеледі, екеуі ешқашан алшақтамайды.
:::

:::task rent
@ level: 2
@ title: Велосипед прокаты
=== text
Прокатқа келген адам есімі мен жасын жазады. Қателер `validate` функциясында есептеліп, өрістің жанында тұрсын:

- есім бос не тек бос орын болса, `#name-error` ішінде «Есіміңді жаз»;
- жасы 14-тен кіші, бос не сан емес болса, `#age-error` ішінде «Прокат 14 жастан басталады»;
- батырма бірінші рет басылғанша ешқандай қате көрінбейді, содан кейін хабар өріс түзелген сәтте өзі жоғалады;
- бәрі дұрыс болып, батырма басылса, `#done` ішінде «Велосипед алған: Дәурен» шығады. Есімнің шетіндегі бос орын алынып тасталады.

Батырма басылғанда қате қалса, `#done` бос болады.
=== start App.jsx
import { useState } from "react";
import "./style.css";

function validate(form) {
  const errors = {};
  return errors;
}

export default function App() {
  const [form, setForm] = useState({ name: "", age: "" });

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  return (
    <form noValidate>
      <label htmlFor="name">Есімің</label>
      <input id="name" name="name" value={form.name} onChange={handleChange} />
      <p id="name-error" className="error"></p>

      <label htmlFor="age">Жасың</label>
      <input id="age" name="age" value={form.age} onChange={handleChange} />
      <p id="age-error" className="error"></p>

      <button type="submit">Велосипед алу</button>
      <p id="done"></p>
    </form>
  );
}
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: block; }
input, button { font: inherit; padding: 8px 10px; }
.error { min-height: 1.4em; margin: 4px 0 10px; color: #a3271d; }
#done { color: #1c6236; font-weight: 700; }
=== ref App.jsx
import { useState } from "react";
import "./style.css";

function validate(form) {
  const errors = {};
  if (form.name.trim() === "") {
    errors.name = "Есіміңді жаз";
  }
  if (!(Number(form.age) >= 14)) {
    errors.age = "Прокат 14 жастан басталады";
  }
  return errors;
}

export default function App() {
  const [form, setForm] = useState({ name: "", age: "" });
  const [tried, setTried] = useState(false);
  const [rider, setRider] = useState("");

  const errors = validate(form);
  const shown = tried ? errors : {};

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    setTried(true);
    const ok = Object.keys(errors).length === 0;
    setRider(ok ? form.name.trim() : "");
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="name">Есімің</label>
      <input
        id="name"
        name="name"
        value={form.name}
        onChange={handleChange}
        aria-invalid={Boolean(shown.name)}
        aria-describedby="name-error"
      />
      <p id="name-error" className="error">{shown.name}</p>

      <label htmlFor="age">Жасың</label>
      <input
        id="age"
        name="age"
        value={form.age}
        onChange={handleChange}
        aria-invalid={Boolean(shown.age)}
        aria-describedby="age-error"
      />
      <p id="age-error" className="error">{shown.age}</p>

      <button type="submit">Велосипед алу</button>
      <p id="done">{rider && `Велосипед алған: ${rider}`}</p>
    </form>
  );
}
=== tests
- Батырма басылғанша қате көрінбейді :: await type($("#age"), "9");
  return (text($("#name-error")) === "" && text($("#age-error")) === "") || "Адам әлі жіберген жоқ, ал қате шығып тұр"
- Бос форма жіберілсе, екі қате де шығады :: await click($("button"));
  return (text($("#name-error")) === "Есіміңді жаз" && text($("#age-error")) === "Прокат 14 жастан басталады") || `Қазір: «${text($("#name-error"))}», «${text($("#age-error"))}»`
- Өріс түзелген сәтте оның хабары жоғалады :: await click($("button"));
  await type($("#name"), "Алуа");
  if (text($("#name-error")) !== "") return "Есім жазылды, ал хабары әлі тұр. Қатені state-ке сақтамай, форманың мәнінен есепте";
  return text($("#age-error")) === "Прокат 14 жастан басталады"
- 13 жас та, «он төрт» те өтпейді :: await type($("#name"), "Алуа");
  await type($("#age"), "13");
  await click($("button"));
  const young = text($("#age-error"));
  await type($("#age"), "он төрт");
  return (young !== "" && text($("#age-error")) !== "" && text($("#done")) === "") || `13 жаста: «${young}», «он төрт» деп жазылғанда: «${text($("#age-error"))}»`
- Дұрыс толтырылса, `#done` ішінде есім шығады :: await type($("#name"), "  Дәурен ");
  await type($("#age"), "14");
  await click($("button"));
  return text($("#done")) === "Велосипед алған: Дәурен"
- Тек бос орыннан тұратын есім қабылданбайды :: await type($("#name"), "   ");
  await type($("#age"), "16");
  await click($("button"));
  return (text($("#name-error")) === "Есіміңді жаз" && text($("#done")) === "") || "Есімге үш бос орын терілді, форма оны қабылдап жіберді"
=== hints
- Екі нәрсе керек: қателерді есептейтін `validate` және «адам жіберіп көрді ме?» деген бір state.
- `<form>` тегіне `onSubmit` қой, ішінде алдымен `event.preventDefault()`, сосын `setTried(true)`. Қате бар-жоғын `Object.keys(errors).length` айтады.
- Жасты `if (!(Number(form.age) >= 14))` деп тексер. `Number("он төрт")` - `NaN`, онымен салыстыру әрдайым `false` береді, сондықтан ол да қатеге түседі.
=== after
`Number(form.age) < 14` деп жазсаң, «он төрт» өтіп кетер еді: `NaN < 14` те `false`. Шартты «қашан дұрыс емес» деп емес, «қашан дұрыс» деп жазып, сосын терістеген сенімдірек.
:::

:::task lost
@ level: 2
@ title: Табылған заттар
=== text
Мектеп күзетшісі тапқан заттарды тізімге жазып отырады. Форманы іске қос:

- «Қосу» басылса не `#item` ішінде `Enter` басылса, `#list` тізімінің ең басына жаңа `<li>` қосылады. Мәтіні: «Қолшатыр - Асхана»;
- қосылған соң `#item` босайды, ал `#place` таңдауы сол күйі қалады;
- заттың аты бос не тек бос орын болса, ештеңе қосылмайды;
- `#count` мәтіні: «Барлығы: 1».
=== start App.jsx
import { useState } from "react";

export default function App() {
  const [things, setThings] = useState([{ id: 1, item: "Кілт", place: "Дәліз" }]);

  return (
    <>
      <form>
        <label>
          Не табылды? <input id="item" />
        </label>{" "}
        <label>
          Қай жерден?{" "}
          <select id="place">
            <option>Дәліз</option>
            <option>Асхана</option>
            <option>Спортзал</option>
          </select>
        </label>{" "}
        <button type="submit">Қосу</button>
      </form>
      <p id="count">Барлығы: {things.length}</p>
      <ul id="list">
        {things.map((thing) => (
          <li key={thing.id}>{thing.item} - {thing.place}</li>
        ))}
      </ul>
    </>
  );
}
=== ref App.jsx
import { useState } from "react";

export default function App() {
  const [things, setThings] = useState([{ id: 1, item: "Кілт", place: "Дәліз" }]);
  const [item, setItem] = useState("");
  const [place, setPlace] = useState("Дәліз");

  function handleSubmit(event) {
    event.preventDefault();
    if (item.trim() === "") return;

    setThings([{ id: things.length + 1, item: item.trim(), place }, ...things]);
    setItem("");
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <label>
          Не табылды?{" "}
          <input id="item" value={item} onChange={(event) => setItem(event.target.value)} />
        </label>{" "}
        <label>
          Қай жерден?{" "}
          <select id="place" value={place} onChange={(event) => setPlace(event.target.value)}>
            <option>Дәліз</option>
            <option>Асхана</option>
            <option>Спортзал</option>
          </select>
        </label>{" "}
        <button type="submit">Қосу</button>
      </form>
      <p id="count">Барлығы: {things.length}</p>
      <ul id="list">
        {things.map((thing) => (
          <li key={thing.id}>{thing.item} - {thing.place}</li>
        ))}
      </ul>
    </>
  );
}
=== tests
- «Қосу» жаңа затты тізімнің басына қояды :: await type($("#item"), "Қолшатыр");
  await select($("#place"), "Асхана");
  await click($("button"));
  return eq($$("#list li").map(text), ["Қолшатыр - Асхана", "Кілт - Дәліз"]) || `Тізімде: ${$$("#list li").map(text).join("; ")}`
- `Enter` да қосады :: await type($("#item"), "Бір сыңар қолғап");
  await press($("#item"), "Enter");
  return $$("#list li").length === 2 || "Enter басылғанда ештеңе қосылмады. onSubmit батырмада емес, <form> тегінде тұр ма?"
- Қосылған соң `#item` босайды, `#place` қалады :: await type($("#item"), "Доп");
  await select($("#place"), "Спортзал");
  await click($("button"));
  return ($("#item").value === "" && $("#place").value === "Спортзал") || `#item: «${$("#item").value}», #place: «${$("#place").value}»`
- Бос зат қосылмайды :: await click($("button"));
  await type($("#item"), "    ");
  await click($("button"));
  return $$("#list li").length === 1 || "Аты жоқ зат тізімге түсіп кетті"
- `#count` тізіммен бірге өседі :: for (const thing of ["Шапка", "Дәптер", "Термос"]) { await type($("#item"), thing); await click($("button")); }
  return text($("#count")) === "Барлығы: 4" && text($("#list li")) === "Термос - Дәліз"
- React `key` туралы ескертпейді :: for (const thing of ["Шапка", "Дәптер", "Термос"]) { await type($("#item"), thing); await click($("button")); }
  return !logs.some((line) => /key/.test(line)) || "Екі заттың key мәні бірдей не жоқ. Әр жаңа затқа өз id-ін бер"
=== hints
- Әр өріске бір state: `item` және `place`. Тізімнің state-і дайын тұр.
- `handleSubmit` реті: `preventDefault`, бос атты тексеру, жаңа массив, `#item` өрісін босату.
- Басына қосу: `setThings([{ id: things.length + 1, item: item.trim(), place }, ...things])`. Заттар өшірілмейді, сондықтан мұндай `id` қайталанбайды.
=== after
Күзетші асханадан бес зат әкелсе, орнын бес рет таңдамайды: `place` әдейі тазаланған жоқ. Форманы түгел босату әрдайым ыңғайлы бола бермейді.
:::

:::task notices
@ level: 3
@ title: Хабарландыру: қосу және түзету
=== text
Ауыл тақтасындағы хабарландыруды қосатын да, түзететін де бір форма болсын.

- «Түзету» басылса, сол хабарландырудың мәтіні `#text` өрісіне түседі, `#save` батырмасының жазуы «Қосу» орнына «Сақтау» болады және `#cancel` батырмасы пайда болады;
- «Сақтау» мәтінді өз орнында ауыстырады, тізімнің реті мен ұзындығы өзгермейді, форма қосу режиміне қайтады;
- `#cancel` ештеңе өзгертпей, қосу режиміне қайтарады;
- қосу режимінде жаңа хабарландыру тізімнің соңына түседі;
- бос мәтін екі режимде де қабылданбайды. Әр сақтаудан кейін өріс босайды.
=== start App.jsx
import { useState } from "react";

const START = [
  { id: 1, text: "Сиыр сатылады, 2 жаста" },
  { id: 2, text: "Домбыра үйретемін" },
  { id: 3, text: "Сенбіде арық тазалаймыз" },
];

export default function App() {
  const [notices, setNotices] = useState(START);
  const [text, setText] = useState("");
  const [editId, setEditId] = useState(null); // null - қосу режимі

  function handleSubmit(event) {
    event.preventDefault();
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <label>
          Мәтіні{" "}
          <input id="text" value={text} onChange={(event) => setText(event.target.value)} />
        </label>{" "}
        <button type="submit" id="save">Қосу</button>
      </form>
      <ul>
        {notices.map((notice) => (
          <li key={notice.id}>
            <span>{notice.text}</span> <button type="button">Түзету</button>
          </li>
        ))}
      </ul>
    </>
  );
}
=== ref App.jsx
import { useState } from "react";

const START = [
  { id: 1, text: "Сиыр сатылады, 2 жаста" },
  { id: 2, text: "Домбыра үйретемін" },
  { id: 3, text: "Сенбіде арық тазалаймыз" },
];

export default function App() {
  const [notices, setNotices] = useState(START);
  const [text, setText] = useState("");
  const [editId, setEditId] = useState(null); // null - қосу режимі

  function reset() {
    setText("");
    setEditId(null);
  }

  function startEdit(notice) {
    setText(notice.text);
    setEditId(notice.id);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const clean = text.trim();
    if (clean === "") return;

    if (editId === null) {
      setNotices([...notices, { id: Date.now(), text: clean }]);
    } else {
      setNotices(notices.map((n) => (n.id === editId ? { ...n, text: clean } : n)));
    }
    reset();
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <label>
          Мәтіні{" "}
          <input id="text" value={text} onChange={(event) => setText(event.target.value)} />
        </label>{" "}
        <button type="submit" id="save">{editId === null ? "Қосу" : "Сақтау"}</button>{" "}
        {editId !== null && (
          <button type="button" id="cancel" onClick={reset}>Болдырмау</button>
        )}
      </form>
      <ul>
        {notices.map((notice) => (
          <li key={notice.id}>
            <span>{notice.text}</span>{" "}
            <button type="button" onClick={() => startEdit(notice)}>Түзету</button>
          </li>
        ))}
      </ul>
    </>
  );
}
=== tests
- Жаңа хабарландыру соңына қосылады :: await type($("#text"), "Күшік беремін");
  await click($("#save"));
  return (eq($$("li span").map(text), ["Сиыр сатылады, 2 жаста", "Домбыра үйретемін", "Сенбіде арық тазалаймыз", "Күшік беремін"]) && $("#text").value === "") || `Тізімде: ${$$("li span").map(text).join("; ")}. Өрісте: «${$("#text").value}»`
- «Түзету» мәтінді өріске әкеліп, батырманы «Сақтау» қылады :: await click($$("li button")[1]);
  if ($("#text").value !== "Домбыра үйретемін") return `Өрісте «${$("#text").value}» тұр`;
  return (text($("#save")) === "Сақтау" && !!$("#cancel")) || "Түзету режимінде «Сақтау» жазуы мен #cancel батырмасы болуы керек"
- «Сақтау» өз орнында ауыстырады :: await click($$("li button")[1]);
  await type($("#text"), "Домбыра мен қобыз үйретемін");
  await click($("#save"));
  return eq($$("li span").map(text), ["Сиыр сатылады, 2 жаста", "Домбыра мен қобыз үйретемін", "Сенбіде арық тазалаймыз"]) || `Тізімде: ${$$("li span").map(text).join("; ")}`
- Сақтаған соң форма қайтадан қосуға дайын :: await click($$("li button")[0]);
  await type($("#text"), "Сиыр сатылды");
  await click($("#save"));
  const ready = text($("#save")) === "Қосу" && !$("#cancel") && $("#text").value === "";
  await type($("#text"), "Бұзау сатылады");
  await click($("#save"));
  return (ready && $$("li").length === 4) || "Сақтағаннан кейін режим null мәніне қайтпаған"
- `#cancel` ештеңені өзгертпейді :: await click($$("li button")[2]);
  await type($("#text"), "қате жазу");
  await click($("#cancel"));
  return ($("#text").value === "" && text($("#save")) === "Қосу" && text($$("li span")[2]) === "Сенбіде арық тазалаймыз" && $$("li").length === 3) || "Болдырмағаннан кейін өріс бос, тізім бұрынғыдай болуы керек"
- Бос мәтін екі режимде де өтпейді :: await type($("#text"), "   ");
  await click($("#save"));
  const added = $$("li").length;
  await click($$("li button")[0]);
  await type($("#text"), "");
  await click($("#save"));
  return (added === 3 && text($("li span")) === "Сиыр сатылады, 2 жаста") || "Бос мәтін тізімге түсіп кетті не бар хабарландыруды өшірді"
=== hints
- Режимді `editId` айтады: `null` - қосу, сан - сол хабарландыруды түзету. Батырманың жазуы да, `#cancel` да соған қарайды.
- «Түзету» екі state-ті қатар өзгертеді: `setText(notice.text)` және `setEditId(notice.id)`. Екеуін қайтадан босататын `reset` функциясы бірнеше жерге керек болады.
- Өз орнында ауыстыру: `notices.map((n) => (n.id === editId ? { ...n, text: clean } : n))`.
=== after
Екі форма жазбай, бір форманың екі режимін жасадың. Режим бір ғана `editId` мәнінде тұр: «түзетіп жатырмын» деген бөлек state қоссаң, ол `editId` мәніне қайшы келіп қалуы мүмкін еді.
:::

:::task seats
@ level: 3
@ title: Экскурсияға орын
=== text
Мұражай экскурсиясына орын серверде брондалады. Форма `/api/bookings` мекенжайына `POST` сұранысын жібереді, денесі - JSON, мысалы `{ "name": "Айша", "count": 2 }`. Мұнда `count` - сан, мәтін емес.

- күту кезінде `#send` батырмасы басылмайды, жазуы «Жіберіліп жатыр…» болады;
- сервер қабылдаса, `#message` ішінде «Орын брондалды» шығады, `#name` босайды, `#count` қайтадан 1 болады;
- сервер қате код қайтарса, `#message` ішінде сервердің жауабындағы `error` мәтіні шығады, терілген мәліметтер орнында қалады;
- жаңадан жіберген сәтте ескі хабар жоғалады.
=== start App.jsx
import { useState } from "react";

export default function App() {
  const [form, setForm] = useState({ name: "", count: "1" });

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>
        <label htmlFor="name">Есімің</label>{" "}
        <input id="name" name="name" value={form.name} onChange={handleChange} required />
      </p>
      <p>
        <label htmlFor="count">Неше адам</label>{" "}
        <input
          type="number"
          id="count"
          name="count"
          min="1"
          value={form.count}
          onChange={handleChange}
        />
      </p>
      <button type="submit" id="send">Орын алу</button>
      <p id="message"></p>
    </form>
  );
}
=== ro server.js
// Оқу сервері: 5 орын бар, артық сұрағанға 409 коды қайтады
let left = 5;

app.post("/api/bookings", (req, res) => {
  const { name, count } = req.body;
  if (!name || typeof count !== "number") {
    return res.status(400).json({ error: "Есім не адам саны дұрыс емес" });
  }
  if (count > left) {
    return res.status(409).json({ error: `Бос орын қалғаны: ${left}` });
  }
  left -= count;
  res.status(201).json({ name, count, left });
});
=== ref App.jsx
import { useState } from "react";

const EMPTY = { name: "", count: "1" };

export default function App() {
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setMessage("");

    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name, count: Number(form.count) }),
    });
    const answer = await response.json();

    if (response.ok) {
      setMessage("Орын брондалды");
      setForm(EMPTY);
    } else {
      setMessage(answer.error);
    }
    setSending(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>
        <label htmlFor="name">Есімің</label>{" "}
        <input id="name" name="name" value={form.name} onChange={handleChange} required />
      </p>
      <p>
        <label htmlFor="count">Неше адам</label>{" "}
        <input
          type="number"
          id="count"
          name="count"
          min="1"
          value={form.count}
          onChange={handleChange}
        />
      </p>
      <button type="submit" id="send" disabled={sending}>
        {sending ? "Жіберіліп жатыр…" : "Орын алу"}
      </button>
      <p id="message" role="status">{message}</p>
    </form>
  );
}
=== tests
- Серверге есім мен сан түрінде `count` барады :: await type($("#name"), "Айша");
  await type($("#count"), "2");
  await click($("#send"));
  for (let i = 0; i < 40 && text($("#message")) === ""; i++) await wait(50);
  const post = requests.find((r) => r.method === "POST");
  if (!post) return "Серверге POST сұранысы келген жоқ";
  return eq(post.body, { name: "Айша", count: 2 }) || `Серверге келгені: ${JSON.stringify(post.body)}`
- Күту кезінде батырма басылмайды :: await type($("#name"), "Айша");
  await click($("#send"));
  if (!$("#send").disabled) return "Сұраныс жолда, ал батырманы әлі басуға болады";
  if (text($("#send")) !== "Жіберіліп жатыр…") return `Батырмада «${text($("#send"))}» деп тұр`;
  for (let i = 0; i < 40 && $("#send").disabled; i++) await wait(50);
  return (!$("#send").disabled && text($("#send")) === "Орын алу") || "Жауап келді, ал батырма бұрынғы күйіне қайтпады"
- Қабылданса, хабар шығып, форма босайды :: await type($("#name"), "Ерлан");
  await type($("#count"), "3");
  await click($("#send"));
  for (let i = 0; i < 40 && text($("#message")) === ""; i++) await wait(50);
  if (text($("#message")) !== "Орын брондалды") return `#message: «${text($("#message"))}»`;
  return ($("#name").value === "" && $("#count").value === "1") || `Өрістерде «${$("#name").value}» пен «${$("#count").value}» қалып қойды`
- Орын жетпесе, сервердің сөзі шығып, форма сақталады :: await type($("#name"), "Мадина");
  await type($("#count"), "9");
  await click($("#send"));
  for (let i = 0; i < 40 && text($("#message")) === ""; i++) await wait(50);
  if (text($("#message")) !== "Бос орын қалғаны: 5") return `#message: «${text($("#message"))}». Жауаптың JSON-ынан error мәтінін ал`;
  return ($("#name").value === "Мадина" && $("#count").value === "9") || "Сәтсіз жауаптан кейін терілген мәліметтер өшіп кетті"
- Екінші рет жібергенде ескі хабар жоғалады :: await type($("#name"), "Мадина");
  await type($("#count"), "9");
  await click($("#send"));
  for (let i = 0; i < 40 && text($("#message")) === ""; i++) await wait(50);
  await type($("#count"), "2");
  await click($("#send"));
  if (text($("#message")) !== "") return `Сұраныс жолда, ал экранда ескі хабар тұр: «${text($("#message"))}»`;
  for (let i = 0; i < 40 && text($("#message")) === ""; i++) await wait(50);
  return text($("#message")) === "Орын брондалды"
=== hints
- Екі жаңа state керек: сұраныс жолда ма және қандай хабар көрсетіледі. `handleSubmit` басында біріншісін қосып, екіншісін босат.
- `response.ok` `false` болса да, денесінде JSON бар: `const answer = await response.json();`. Сәтсіз жауапта `answer.error` көрсетіледі.
- Денесі: `JSON.stringify({ name: form.name, count: Number(form.count) })`. Форманы тек сәтті жауаптан кейін босат.
=== after
Сервердің «жоқ» дегені де - толық жауап, ол `catch` ішіне түспейді. Сондықтан екі жолды `response.ok` ажыратады, ал `catch` желі үзілгенде ғана керек болар еді.
:::

:::quiz
1. Өрісте `value={name}` тұр, ал `onChange` ішінде `setName(event.target.value.trim())` жазылған. Адам «Қызыл орда» деп теруге тырысты. Өрісте не шығады?
a) «Қызыл орда», `trim()` ортадағы бос орынға тимейді
b) «Қызыл», бос орыннан кейінгі әріптер шықпайды
c) «Қызылорда», бос орын терілген сәтте кесіліп отырады !
d) «орда», бос орынға дейінгі бөлігі өшіп қалады
> Бос орын терілген сәтте ол мәтіннің ең соңында тұр, сондықтан `trim()` оны бірден алып тастайды. Келесі әріп «Қызыл» сөзіне жалғанады. `trim()` әр әріпте емес, форма жіберілгенде керек.

2. Құсбелгінің `onChange` функциясы `setTea(event.target.value)` деп жазылған, `value` атрибуты жоқ. Құсбелгіні қойып, қайта алып тастаса, `tea` ішінде не тұрады?
a) `"on"` !
b) `false`
c) `"off"`
d) `undefined`
> Құсбелгінің `value` мәні қойылғанына қарамайды, берілмесе, әрдайым `"on"`. Қойылған-қойылмағаны `event.target.checked` ішінде. `false` сол қасиетті оқығанда ғана шығар еді.

3. Үш өрісі бар формада `setForm({ [name]: value })` жазылған. Екінші өріс толтырылғанда state-те не болады?
a) Үш қасиет те жаңа мән алады
b) Тек екінші қасиет қалады, қалған екеуі жоғалады !
c) Екінші қасиет өзгереді, қалғаны орнында
d) `[name]` деген массив пайда болады
> `useState` жаңа объектіні ескісіне қоспайды, орнына қояды. Қалған қасиеттерді `...form` арқылы өзің көшіруің керек.

4. Қате хабарларын `setErrors` арқылы сақтамай, `const errors = validate(form)` деп есептеудің басты пайдасы қандай?
a) Код бір жолға қысқарады
b) React `validate` функциясын бір-ақ рет шақырады
c) Қателер серверге де өзі жіберіледі
d) Хабар форманың қазіргі мәніне әрдайым сай болады !
> Есептелген хабар ескіріп қалмайды: өріс түзелсе, келесі шақыруда ол жоқ. Бөлек сақталса, оны әр өзгерісте қолмен жаңарту керек болар еді. Шақыру саны азаймайды: `validate` әр жолы орындалады.

5. `type="number"` өрісіне 4 терілді. `const next = form.age + 1` нәтижесі қандай?
a) 5
b) `"41"` !
c) `NaN`
d) Қате шығады
> Өрістің түрі қандай болса да, `event.target.value` - мәтін. `"4" + 1` жалғанып, `"41"` болады. 5 шығуы үшін `Number(form.age) + 1` керек.

6. Адам телефон нөмірін енді тере бастады. «Нөмір қате» деген хабарды қашан көрсеткен дұрыс?
a) Бірінші цифр терілген сәтте
b) Бет ашылған бойда
c) Форманы жіберіп көргеннен кейін !
d) Ешқашан, батырманы өшіріп қойған жеткілікті
> Терілмей жатқан нөмір қате емес, ол тек бітпеген. Жіберіп көрген адамға хабар керек, содан кейін ол өріс түзелгенше тұра береді. Өшірулі батырма себебін айтпайды.

7. Форма серверге жіберіліп жатыр. Батырманы осы кезде `disabled` қылу неден сақтайды?
a) Бір тапсырыстың екі рет кетуінен !
b) Серверде қате шығуынан
c) Терілген мәтіннің өшіп қалуынан
d) Беттің қайта ашылуынан
> Асыққан адам батырманы екі-үш рет басады, әр басу жаңа сұраныс жібереді. Беттің қайта ашылуын `event.preventDefault()` тоқтатады, ал мәтінді сақтау state-ке байланысты.

8. `setForm({ ...form, name: value })` мен `setForm({ ...form, [name]: value })` айырмасы неде?
a) Айырмасы жоқ, екеуі бірдей жұмыс істейді
b) Біріншісі объектіні көшірмейді, өзгертеді
c) Екіншісі барлық қасиетке бірдей мән береді
d) Біріншісі әрдайым `name` атты қасиетті өзгертеді !
> Жақшасыз `name` - қасиеттің дәл аты, қай өріс толтырылса да, соған жазылады. Тік жақша айнымалының мәнін алады: `"city"` тұрса, `city` қасиеті өзгереді. Екеуінде де жаңа объект жасалады.
:::
