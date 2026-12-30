---
stage: react
title: React + TypeScript
lead: Компонентке қате дерек берсең, оны бет ашылмай тұрып редактордың өзі көрсетеді. Осы сабақта props, күй және оқиға типтерін жазып, мағынасыз қолдануды мүмкін емес етесің, ал бір тізім компонентін кез келген деректе қолданасың.
time: 70
goals:
- Компоненттің props типін жазып, қате қолдануды бетті ашпай тұрып табу
- Күй мен оқиға өңдеушісіне дұрыс тип беру
- Бірге келмейтін props-ты union арқылы шектеу
- Кез келген дерекпен жұмыс істейтін generic компонент жазу
- Reducer мен контекстке тип беріп, қате әрекетті редакторда ұстау
terms:
- props типі | props type | Компонент қандай дерек күтетінінің сипаттамасы: әр өрістің аты, мәнінің түрі және міндетті ме.
- React түйіні | React node | JSX ішінде тұра алатын кез келген нәрсе: элемент, мәтін, сан, солардың тізімі не бос мән. Типі - `ReactNode`.
- оқиға типі | event type | Өңдеушіге келетін объектінің сипаттамасы. Ол оқиғаның түрін ғана емес, қай элементте болғанын да біледі.
- мүмкін емес күй | impossible state | Код рұқсат етсе де, өмірде болмауы керек мәндер қосындысы, мысалы әрі күтіп тұрған, әрі қатесі бар бет.
- generic компонент | generic component | Элементінің типін алдын ала білмейтін, бірақ қолданған жерде оны есте сақтайтын бөлшек.
recap:
- Props типі параметрдің жанына жазылады: `function RouteCard({ name, km }: RouteCardProps)`. Қайтаратын типін TypeScript өзі шығарады.
- `hard?: boolean` міндетті емес өріс. `children` үшін `ReactNode`, кері шақыру үшін `(km: number) => void` сияқты функция типі алынады.
- Бос массив пен `null`-дан басталатын күйдің типін өзің айтасың: `useState<Route[]>([])`, `useState<Route | null>(null)`.
- JSX ішінде жазылған өңдеушінің типін TypeScript өзі біледі. Бөлек функцияға `ChangeEvent<HTMLInputElement>` не `SubmitEvent<HTMLFormElement>` керек.
- Бірге келетін өрістерді union нұсқаларына бөлсең, мағынасыз қосындыны жазу мүмкін болмайды.
- Generic компонент элемент типін қолданған жерден алады, сондықтан `render` ішінде де типі белгілі.
- Типтер іске қосылғанда жоғалады. Серверден не `localStorage`-тен келген деректі бұрынғыша кодпен тексересің.
---
## Қызыл сызық бет ашылмай тұрып шығады {#first}

Жорық клубының бетінде бағыт карточкалары тұр. `RouteCard` үш дерек күтеді: бағыттың аты, ұзындығы және қиын ба. Осыны ол өзінің типінде айтып қойған.

:::live first
@ height: 220
@ note: `km={11}` дегенді `km="11"` қылып жаз. Іске қоспай-ақ, редактор қай сөздің астын сызды?
=== App.tsx
import RouteCard from "./RouteCard.tsx";

export default function App() {
  return (
    <main>
      <RouteCard name="Арша шатқалы" km={11} />
      <RouteCard name="Қарлы асу" km={24} hard />
    </main>
  );
}
=== RouteCard.tsx
type RouteCardProps = {
  name: string;
  km: number;
  hard?: boolean;
};

export default function RouteCard({ name, km, hard = false }: RouteCardProps) {
  return (
    <article>
      <h2>{name}</h2>
      <p>{km} км, шамамен {Math.ceil(km / 3)} сағат{hard && ", қиын"}</p>
    </article>
  );
}
:::

`RouteCardProps` - **props типі** (props type). Бұл өзіңе таныс [объект типі](week-33.html), тек енді ол компоненттің параметрін сипаттайды. TypeScript `<RouteCard …>` тұрған әр жерде атрибуттарды осы типпен салыстырады.

Файлдың аты `.tsx` деп аяқталады: ішінде тип те, JSX те бар. Компонент қайтаратын нәрсенің типін жазбаймыз, оны TypeScript өзі шығарады.

Енді қатені әдейі жасайық. Үш қолданудың үшеуі де дұрыс емес.

:::live wrong
@ error: expected
@ height: 220
@ note: Қатені бір-бірлеп түзет: бірінші жолда тырнақшаны жүйелі жақшаға ауыстыр, екіншісіне жетпейтін өрісті қос, үшіншісінен артығын өшір.
=== App.tsx
import RouteCard from "./RouteCard.tsx";

export default function App() {
  return (
    <main>
      <RouteCard name="Арша шатқалы" km="11" />
      <RouteCard name="Қарлы асу" />
      <RouteCard name="Көл жағасы" km={6} hours={2} />
    </main>
  );
}
=== RouteCard.tsx
type RouteCardProps = {
  name: string;
  km: number;
};

export default function RouteCard({ name, km }: RouteCardProps) {
  return <p>{name}: {km} км</p>;
}
:::

| Хабардың басы | Мағынасы |
|---|---|
| `Type 'string' is not assignable to type 'number'` | сан күтілген жерге мәтін берілді |
| `Property 'km' is missing in type …` | міндетті өріс ұмытылды |
| `Property 'hours' does not exist on type …` | компонентте ондай өріс жоқ, атын тексер |

:::note
Өз компьютеріңде Vite типтерді тексермейді, тек алып тастайды. Сондықтан тип қатесі бар бет те браузерде ашыла береді. Қатені редактор көрсетеді, ал `npm run build` алдымен типтерді тексеріп, қатесі бар жобаны жинамайды.
:::

:::predict saved
@ q: Сақталған деректе ұзындық мәтін болып тұр. Бетте не шығады?
=== App.tsx
type Stop = { name: string; km: number };

const saved = '{"name":"Бұлақ","km":"4"}';

export default function App() {
  const stop = JSON.parse(saved) as Stop;
  return <p>{stop.name}: барып-келу {stop.km + stop.km} км</p>;
}
=== options
* Бұлақ: барып-келу 8 км
*! Бұлақ: барып-келу 44 км
* Бұлақ: барып-келу NaN км
* Бет орнына тип қатесі шығады
=== why
`as Stop` ештеңені тексермейді, ол «маған сен» деген сөз. Іске қосылғанда тип жоқ, `km` мәтін күйінде қалды да, `"4" + "4"` жалғанды. Сырттан келген деректі [тип сақшысымен](week-37.html) тексеріп барып қолданасың.
:::

## Міндетті емес өріс, мазмұн және кері шақыру {#props}

Компонентке сан мен мәтіннен басқа да нәрсе беріледі: тегтер арасындағы мазмұн, батырма басылғанда шақырылатын функция. Олардың да типі бар.

:::live panel
@ height: 190
@ note: `onClose={…}` атрибутын өшір: қате жоқ, тек батырма жоғалады. Сосын `title` атрибутын өшір. Бұл жолы неге қате шықты?
=== App.tsx
import { useState } from "react";
import type { ReactNode } from "react";

type PanelProps = {
  title: string;
  children: ReactNode;
  onClose?: () => void;
};

function Panel({ title, children, onClose }: PanelProps) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
      {onClose && <button onClick={onClose}>Жабу</button>}
    </section>
  );
}

export default function App() {
  const [open, setOpen] = useState(true);
  if (!open) return <p>Хабарландыру жабылды.</p>;

  return (
    <Panel title="Жорық ертең" onClose={() => setOpen(false)}>
      <p>Мектеп алдында <strong>7:30-да</strong> жиналамыз.</p>
      <p>Су мен бас киім ал.</p>
    </Panel>
  );
}
:::

`children` өрісінің типі - `ReactNode`, қазақша айтсақ **React түйіні** (React node). Оған JSX ішінде тұра алатын нәрсенің бәрі жатады: элемент, мәтін, сан, солардың тізімі, `null`.

`() => void` - аргументі жоқ, нәтижесі керек емес функция. Кері шақыру мән берсе, оны да жазасың: `onPick: (km: number) => void`.

`?` белгісі өрісті міндетті емес қылады. Ондай өрістің мәні `undefined` болуы мүмкін, сондықтан TypeScript `onClose` функциясын тексермей шақыруға рұқсат бермейді. Әдепкі мән алдыңғы мысалдағыдай, параметрдің өзінде жазылады: `hard = false`.

:::predict zero
@ q: Жорықта бос орын қалмады. Бетте не тұрады?
=== App.tsx
type TripProps = { title: string; places?: number };

function Trip({ title, places }: TripProps) {
  return <p>{title}{places && ` (${places} орын)`}</p>;
}

export default function App() {
  return <Trip title="Көл жағасы" places={0} />;
}
=== options
* Көл жағасы
* Көл жағасы (0 орын)
* Көл жағасы (undefined орын)
*! Көл жағасы0
=== why
`0 && …` өрнегінің мәні - 0, ал React нөлді бетке шығарады. TypeScript үндемеді, себебі 0 де `ReactNode`. Тип формасын тексереді, ойыңды емес. Дұрысы: `places !== undefined && …`.
:::

## Күй мен оқиғаның типі {#events}

Көп жағдайда күйдің типін жазудың керегі жоқ. `useState("")` дегеннен TypeScript мәтін екенін өзі түсінеді. Ал бос массивтің ішінде не болатынын ол қайдан білсін?

:::live signup
@ height: 200
@ note: `<string[]>` бөлігін өшір. `never` деген сөз қай жолда шықты? Сосын оны қайтарып қой.
=== App.tsx
import { useState } from "react";
import type { ChangeEvent, SubmitEvent } from "react";

export default function App() {
  const [name, setName] = useState("");
  const [people, setPeople] = useState<string[]>([]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setName(event.target.value);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === "") return;
    setPeople([...people, name.trim()]);
    setName("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Аты-жөнің <input value={name} onChange={handleChange} />
      </label>
      <button>Жорыққа жазылу</button>
      <p>Тізімде {people.length} адам: {people.join(", ")}</p>
    </form>
  );
}
:::

`useState([])` бос массивті көріп, «мұнда ештеңе болмайды» деп түйеді, оның типі - `never[]`. Сондықтан элемент типін бұрыштық жақшада айтасың. Басында мәні жоқ күй де сондай: `useState<Route | null>(null)`.

**Оқиға типі** (event type) екі бөліктен тұрады: оқиғаның түрі және ол болған элемент. Элемент керек, себебі `value` тек өрістерде бар.

| Атрибут | Параметрдің типі |
|---|---|
| `<input onChange>` | `ChangeEvent<HTMLInputElement>` |
| `<select onChange>` | `ChangeEvent<HTMLSelectElement>` |
| `<form onSubmit>` | `SubmitEvent<HTMLFormElement>` |
| `<button onClick>` | `MouseEvent<HTMLButtonElement>` |
| `<input onKeyDown>` | `KeyboardEvent<HTMLInputElement>` |

Кестені жаттама. Өңдеуші JSX ішінде жазылса, типін TypeScript атрибуттың өзінен біледі, ештеңе жазбайсың: `onChange={(event) => setName(event.target.value)}`. Бөлек функцияға тип керек болса, меңзерді `onChange` сөзіне апар: редактор керек атын көрсетеді.

:::warn
Қызыл сызықты `any` арқылы өшіру: `event: any`, `useState<any>([])`. Сызық жоғалады, бірақ тексеру де жоғалады: `event.target.valeu` деп жазсаң да, ештеңе айтылмайды. Типін білмесең, `import type` арқылы React-тен ал. Интернеттегі ескі кодта `FormEvent` кездеседі, қазір ол ескірген деп белгіленген, форма үшін `SubmitEvent` бар.
:::

## Мағынасыз қолдануға жол бермеу {#union}

Хабарламаның екі түрі бар. Жай хабарда батырма жоқ, ал қатеде «Қайталау» батырмасы міндетті. Екеуін бір типпен жазсақ, батырма міндетті емес өріс болып қалады:

```tsx
type NoticeProps = { kind: string; text: string; onRetry?: () => void };
```

Бұл тип батырмасы жоқ қатені де, батырмасы бар жай хабарды да өткізіп жібереді. Кодта жазуға болатын, ал өмірде болмауы керек ондай қосындыны **мүмкін емес күй** (impossible state) дейді. [Union](week-34.html) оны типтің деңгейінде жояды.

:::live notice
@ height: 180
@ note: Екінші `Notice` ішінен `onRetry` атрибутын өшір, сосын оны бірінші `Notice` ішіне жазып көр. Екі жолы да қате: неге?
=== App.tsx
type NoticeProps =
  | { kind: "info"; text: string }
  | { kind: "error"; text: string; onRetry: () => void };

function Notice(props: NoticeProps) {
  if (props.kind === "info") {
    return <p role="status">{props.text}</p>;
  }

  return (
    <div role="alert">
      <p>{props.text}</p>
      <button onClick={props.onRetry}>Қайталау</button>
    </div>
  );
}

export default function App() {
  return (
    <main>
      <Notice kind="info" text="Тізім 5 минут бұрын жаңарды." />
      <Notice kind="error" text="Байланыс үзілді." onRetry={() => location.reload()} />
    </main>
  );
}
:::

Екі нұсқа `kind` мәнімен ажырайды. `"error"` таңдалса, `onRetry` міндетті. `"info"` таңдалса, ондай өріс мүлде жоқ. Компонент ішінде `if` тексерісінен кейін TypeScript қай нұсқа қалғанын біледі, сондықтан `props.onRetry` қатесіз шақырылады.

:::warn
Мұндай props-ты параметрде бірден бөліп алу: `function Notice({ kind, text, onRetry }: NoticeProps)`. `onRetry` екі нұсқаның бірінде ғана бар, сондықтан TypeScript `Property 'onRetry' does not exist` дейді. Алдымен `props.kind` тексер, өрісті содан кейін ал.
:::

Күйге де осы тәсіл жарайды. Жүктеу кезеңін `loading`, `error`, `data` деген үш бөлек мәнмен сақтасаң, сегіз қосынды шығады, оның бесеуі мағынасыз. Union үшеуін ғана қалдырады:

:::predict load
@ q: Жүктеу бітті, бірақ бағыт табылмады. Консольге не шығады?
=== script.ts
type Load =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; routes: string[] };

function say(load: Load) {
  switch (load.status) {
    case "loading":
      return "Күте тұр";
    case "error":
      return load.message;
    case "ready":
      return `Бағыт саны: ${load.routes.length}`;
  }
}

console.log(say({ status: "ready", routes: [] }));
=== options
* Күте тұр
* undefined
*! Бағыт саны: 0
* Бағыт саны: undefined
=== why
Бос тізім - қате де, күту де емес, сәтті жауап. `status` мәні `"ready"` болғандықтан TypeScript `routes` бар екеніне кепіл береді. Дерек жоқтығын `null` арқылы белгілесең, «әлі келмеді» мен «бос келді» шатасар еді.
:::

## Бір тізім, кез келген дерек {#generic}

Бағыттар тізімі де, қатысушылар тізімі де бірдей көрінеді: атауы бар батырмалар қатары. Екі компонент жазбай, [generics](week-35.html) көмегімен біреуін жазайық.

:::live picker
@ height: 260
@ note: Бірінші `label` ішіндегі `route.km` орнына `route.hours` жаз. Компонент бағыт туралы ештеңе білмейді, ал қате қалай табылды?
=== App.tsx
import { useState } from "react";
import Picker from "./Picker.tsx";

const routes = [
  { name: "Арша шатқалы", km: 11 },
  { name: "Қарлы асу", km: 24 },
];
const guides = ["Нұрлан", "Мадина"];

export default function App() {
  const [km, setKm] = useState(0);
  const [guide, setGuide] = useState("әлі таңдалмады");

  return (
    <main>
      <Picker
        items={routes}
        label={(route) => `${route.name}, ${route.km} км`}
        onPick={(route) => setKm(route.km)}
      />
      <Picker items={guides} label={(name) => name} onPick={setGuide} />
      <p>Жол: {km} км. Жолбасшы: {guide}.</p>
    </main>
  );
}
=== Picker.tsx
type PickerProps<T> = {
  items: T[];
  label: (item: T) => string;
  onPick: (item: T) => void;
};

export default function Picker<T>({ items, label, onPick }: PickerProps<T>) {
  return (
    <ul>
      {items.map((item) => (
        <li key={label(item)}>
          <button onClick={() => onPick(item)}>{label(item)}</button>
        </li>
      ))}
    </ul>
  );
}
:::

`Picker` - **generic компонент** (generic component). `T` - «қандай да бір тип», оның не екенін компонент сұрамайды. Бірінші қолдануда `items={routes}` берілді, сондықтан `T` бағыт объектісіне айналды. `label` ішіндегі `route` параметрінің типін біз жазған жоқпыз, бірақ TypeScript оны біледі.

`items: any[]` деп жазсақ, компонент бәрібір жұмыс істер еді. Бірақ `label` мен `onPick` ішінде тип жоғалып, `route.hours` сияқты қатені ешкім байқамас еді.

:::deep дайын батырманың бар атрибутын мұраға алу
Өз `Button` компонентіңе `disabled`, `aria-label`, `onClick` сияқты ондаған атрибут керек болуы мүмкін. Бәрін қолмен теріп шықпайсың:

```tsx
import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & { tone: "calm" | "danger" };

function Button({ tone, ...rest }: ButtonProps) {
  return <button className={tone} {...rest} />;
}
```

`ComponentProps<"button">` - кәдімгі батырма қабылдайтынның бәрі. `&` оған өз өрісіңді қосады, `...rest` қалғанын сол күйі тегке береді.
:::

## Reducer мен контекст типі {#reducer}

[Алдыңғы сабақта](week-47.html) әрекеттің аты қате жазылса, оны `default` тармағы бірінші басқанда ғана көрсететін. Union оны жазып отырған сәтте-ақ көрсетеді.

:::live team
@ height: 200
@ note: `type: "leave"` сөзін `"left"` қыл, сосын reducer ішіндегі `case "leave"` тармағын түгел өшір. TypeScript екеуін де көрді ме?
=== App.tsx
import { useReducer } from "react";

type Person = { id: number; name: string };

type Action =
  | { type: "join"; name: string }
  | { type: "leave"; id: number };

function reducer(team: Person[], action: Action): Person[] {
  switch (action.type) {
    case "join":
      return [...team, { id: team.length + 1, name: action.name }];
    case "leave":
      return team.filter((person) => person.id !== action.id);
  }
}

export default function App() {
  const [team, dispatch] = useReducer(reducer, []);

  return (
    <main>
      <button onClick={() => dispatch({ type: "join", name: "Тимур" })}>Тимурды қосу</button>
      {team.map((person) => (
        <button key={person.id} onClick={() => dispatch({ type: "leave", id: person.id })}>
          {person.name} шықты
        </button>
      ))}
      <p>Командада {team.length} адам</p>
    </main>
  );
}
:::

`Action` - әрекеттердің толық тізімі. `dispatch` тек соларды қабылдайды, әр әрекеттің өз өрістері бар. Reducer-дің қайтаратын типін `Person[]` деп жазғанымыз да бекер емес: тармақтың бірі ұмытылса, функция кейде ештеңе қайтармайтын болады, TypeScript соны бірден айтады.

Контекстің бастапқы мәні көбіне `null`, типі - `ShopValue | null`. Оны әр компонентте тексермес үшін тексерісті хуктің ішіне саласың:

```tsx
const ShopContext = createContext<ShopValue | null>(null);

export function useShop(): ShopValue {
  const value = useContext(ShopContext);
  if (value === null) throw new Error("useShop тек ShopProvider ішінде жұмыс істейді");
  return value;
}
```

`if` жолынан кейін `value` енді `null` бола алмайды, сондықтан `useShop()` шақырған компонент қосымша тексеріссіз жұмыс істейді.

:::task product
@ level: 1
@ title: Жәрмеңке тауары
=== text
`Product.tsx` бетте дұрыс көрінеді, бірақ қандай дерек күтетінін айтпайды, сондықтан редактор параметрлердің астын сызып тұр. `ProductProps` типін жазып, параметрге бер:

- `name` - мәтін, міндетті;
- `price` - сан, міндетті;
- `unit` - мәтін, міндетті емес. Берілмесе, оның орнында «дана» деген сөз тұрады.

`any` қолданба. `App.tsx` файлын өзгертпейсің.
=== start Product.tsx
export default function Product({ name, price, unit }) {
  return <li>{name}: {price} теңге / {unit}</li>;
}
=== ro App.tsx
import Product from "./Product.tsx";

export default function App() {
  return (
    <ul>
      <Product name="Бал" price={2600} unit="кг" />
      <Product name="Киіз қалпақ" price={7500} />
    </ul>
  );
}
=== ref Product.tsx
type ProductProps = {
  name: string;
  price: number;
  unit?: string;
};

export default function Product({ name, price, unit = "дана" }: ProductProps) {
  return <li>{name}: {price} теңге / {unit}</li>;
}
=== types
import Product from "./Product.tsx";

export const good = [
  <Product name="Құрт" price={900} />,
  <Product name="Құрт" price={900} unit="қап" />,
];
export const bad = [
  // @ts-expect-error price - сан, мәтін емес
  <Product name="Құрт" price="900" />,
  // @ts-expect-error price міндетті
  <Product name="Құрт" />,
  // @ts-expect-error name міндетті
  <Product price={900} />,
  // @ts-expect-error unit - мәтін, сан емес
  <Product name="Құрт" price={900} unit={5} />,
];
=== tests
- Екі тауар да бетте тұр :: $$("li").length === 2 || `Бетте ${$$("li").length} жол бар, екеу болуы керек`
- `unit` берілсе, сол көрінеді :: text($$("li")[0]) === "Бал: 2600 теңге / кг" || `Бірінші жолда «${text($$("li")[0])}» тұр`
- `unit` берілмесе, «дана» шығады :: text($$("li")[1]) === "Киіз қалпақ: 7500 теңге / дана" || `Екінші жолда «${text($$("li")[1])}» тұр`
- Кодта `any` жоқ :: !uses(/\bany\b/) || "any тексеруді өшіріп тастайды: нақты тип жаз"
=== hints
- Сабақтағы `RouteCardProps` типіне қара: өрістері басқа, құрылымы бірдей.
- Тип функциядан бұрын жазылады: `type ProductProps = { … };`. Міндетті емес өрістің атынан кейін `?` тұрады.
- Параметр мынадай болады: `{ name, price, unit = "дана" }: ProductProps`.
=== after
Әдепкі мән берілген соң `unit` функцияның ішінде әрдайым мәтін, `undefined` бола алмайды. Меңзерді `<li>` ішіндегі `unit` сөзіне апарып, типін көр.
:::

:::task step
@ level: 1
@ title: Рецепт қадамдары
=== text
`App.tsx` ішінде бауырсақтың рецепті дайын, бірақ қызыл сызыққа толы: `Step` компоненті әзірге тек `number` өрісін біледі. `Step.tsx` файлын толықтыр:

- тегтер арасындағы мазмұнды (`children`) қабылдап, `<p>` ішінде көрсетсін. Ол міндетті;
- `onDone` - аргументі жоқ функция, міндетті емес. Берілсе ғана «Дайын» деген батырма шығады, басылғанда сол функция шақырылады.
=== start Step.tsx
type StepProps = {
  number: number;
};

export default function Step({ number }: StepProps) {
  return (
    <li>
      <h2>{number}-қадам</h2>
    </li>
  );
}
=== ro App.tsx
import { useState } from "react";
import Step from "./Step.tsx";

export default function App() {
  const [done, setDone] = useState(0);

  return (
    <main>
      <h1>Бауырсақ</h1>
      <ol>
        <Step number={1} onDone={() => setDone(1)}>
          Ұнды елеп, <b>бір шымшым</b> тұз қос.
        </Step>
        <Step number={2} onDone={() => setDone(2)}>
          Қамырды илеп, <b>30 минут</b> бетін жауып қой.
        </Step>
        <Step number={3}>Майға қызарғанша пісір.</Step>
      </ol>
      <p id="done">Біткен қадам: {done}</p>
    </main>
  );
}
=== ref Step.tsx
import type { ReactNode } from "react";

type StepProps = {
  number: number;
  children: ReactNode;
  onDone?: () => void;
};

export default function Step({ number, children, onDone }: StepProps) {
  return (
    <li>
      <h2>{number}-қадам</h2>
      <p>{children}</p>
      {onDone && <button onClick={onDone}>Дайын</button>}
    </li>
  );
}
=== types
import Step from "./Step.tsx";

export const good = [
  <Step number={4}>Салқында</Step>,
  <Step number={4} onDone={() => {}}><b>Салқында</b></Step>,
];
export const bad = [
  // @ts-expect-error мазмұнсыз қадам болмайды: children міндетті
  <Step number={4} />,
  // @ts-expect-error onDone - функция, мәтін емес
  <Step number={4} onDone="дайын">Салқында</Step>,
];
=== tests
- Үш қадамның мазмұны `<p>` ішінде тұр :: eq($$("li p").map(text), ["Ұнды елеп, бір шымшым тұз қос.", "Қамырды илеп, 30 минут бетін жауып қой.", "Майға қызарғанша пісір."]) || `Қазір <li> ішіндегі абзац саны: ${$$("li p").length}`
- Мазмұндағы `<b>` сақталған :: eq($$("li p b").map(text), ["бір шымшым", "30 минут"]) || "children мәтінге айналып кеткен: оны {children} деп сол күйі шығар"
- «Дайын» батырмасы алғашқы екі қадамда ғана бар :: eq($$("li").map((li) => li.querySelectorAll("button").length), [1, 1, 0]) || "onDone берілмеген үшінші қадамда батырма болмауы керек"
- Батырма басылса, `App` хабар алады :: const [, second] = $$("li button");
  if (!second) return "Екінші қадамда батырма жоқ";
  await click(second);
  return text($("#done")) === "Біткен қадам: 2" || `Екінші батырма басылды, бетте «${text($("#done"))}» тұр`
=== hints
- Екі жаңа өріс керек: бірі JSX мазмұны, екіншісі функция. Сабақтағы `PanelProps` типінде екеуі де бар.
- `children` үшін `import type { ReactNode } from "react"` жаз. Аргументсіз функцияның типі `() => void`, міндетті емес болса, атынан кейін `?` қойылады.
- Батырма жолы: `{onDone && <button onClick={onDone}>Дайын</button>}`. Параметрге `children` мен `onDone` атауларын қосуды ұмытпа.
=== after
`App.tsx` ішіндегі қызыл сызықтар `Step.tsx` өзгергенде жоғалды. Тип - екі файлдың арасындағы келісім: бірі өзгерсе, екіншісі соны бірден біледі.
:::

:::task throwball
@ level: 2
@ type: fix
@ title: Қызыл сызық бекер шықпайды
=== text
Доп лақтыру жарысының беті. TypeScript бірнеше жердің астын сызып тұр, ал бет те дұрыс істемейді: бірінші нәтижені жазған бойда құлап қалады. Түзетіп болған соң:

- нәтиже жазылса, `<ul>` ішінде жол пайда болады, мысалы «Әлия: 8 м»;
- `#best` элементінде ең алыс лақтырған адам тұрады: «Үздік: Санжар, 31 м». Ол саны бойынша анықталады: 31 метр 8 метрден артық;
- бірде-бір тип қатесі қалмайды, `any` қолданылмайды.
=== start App.tsx
import { useState } from "react";
import type { ChangeEvent } from "react";

type Result = { name: string; meters: number };

export default function App() {
  const [results, setResults] = useState([]);
  const [best, setBest] = useState(null);
  const [name, setName] = useState("Әлия");
  const [meters, setMeters] = useState("");

  function handleName(event: ChangeEvent<HTMLInputElement>) {
    setName(event.target.value);
  }

  function save() {
    const result: Result = { name, meters };
    setResults([...results, result]);
    if (result.meters > best.meters) {
      setBest(result);
    }
    setMeters("");
  }

  return (
    <main>
      <h1>Доп лақтыру</h1>
      <label>
        Қатысушы{" "}
        <select value={name} onChange={handleName}>
          <option>Әлия</option>
          <option>Санжар</option>
        </select>
      </label>{" "}
      <label>
        Метр <input value={meters} onChange={(event) => setMeters(event.target.value)} />
      </label>{" "}
      <button onClick={save}>Жазу</button>
      <ul>
        {results.map((result, i) => <li key={i}>{result.name}: {result.meters} м</li>)}
      </ul>
      <p id="best">{best ? `Үздік: ${best.name}, ${best.meters} м` : "Әзірге нәтиже жоқ"}</p>
    </main>
  );
}
=== ref App.tsx
import { useState } from "react";
import type { ChangeEvent } from "react";

type Result = { name: string; meters: number };

export default function App() {
  const [results, setResults] = useState<Result[]>([]);
  const [best, setBest] = useState<Result | null>(null);
  const [name, setName] = useState("Әлия");
  const [meters, setMeters] = useState("");

  function handleName(event: ChangeEvent<HTMLSelectElement>) {
    setName(event.target.value);
  }

  function save() {
    const result: Result = { name, meters: Number(meters) };
    setResults([...results, result]);
    if (best === null || result.meters > best.meters) {
      setBest(result);
    }
    setMeters("");
  }

  return (
    <main>
      <h1>Доп лақтыру</h1>
      <label>
        Қатысушы{" "}
        <select value={name} onChange={handleName}>
          <option>Әлия</option>
          <option>Санжар</option>
        </select>
      </label>{" "}
      <label>
        Метр <input value={meters} onChange={(event) => setMeters(event.target.value)} />
      </label>{" "}
      <button onClick={save}>Жазу</button>
      <ul>
        {results.map((result, i) => <li key={i}>{result.name}: {result.meters} м</li>)}
      </ul>
      <p id="best">{best ? `Үздік: ${best.name}, ${best.meters} м` : "Әзірге нәтиже жоқ"}</p>
    </main>
  );
}
=== tests
- Бірінші нәтиже жазылса, бет құламайды :: await type($("input"), "8");
  await click($("button"));
  if (!$("ul")) return "Бет құлап қалды. best басында null, оның өрісін тексермей оқуға болмайды";
  return text($("li")) === "Әлия: 8 м" || `Тізімде «${text($("li"))}» тұр`
- Бірінші нәтиже бірден үздік болады :: await type($("input"), "8");
  await click($("button"));
  return text($("#best")) === "Үздік: Әлия, 8 м" || `«${text($("#best"))}» тұр`
- 31 метр 8 метрден артық саналады :: await type($("input"), "8");
  await click($("button"));
  await select($("select"), "Санжар");
  await type($("input"), "31");
  await click($("button"));
  return text($("#best")) === "Үздік: Санжар, 31 м" || `8 м мен 31 м жазылды, бетте «${text($("#best"))}» тұр. Мәтін емес, сан салыстырылып тұр ма?`
- Одан қысқа лақтырыс үздікті өзгертпейді :: await type($("input"), "31");
  await click($("button"));
  await select($("select"), "Санжар");
  await type($("input"), "9");
  await click($("button"));
  return ($$("li").length === 2 && text($("#best")) === "Үздік: Әлия, 31 м") || `Тізімде ${$$("li").length} жол, «${text($("#best"))}» тұр`
- Кодта `any` жоқ :: !uses(/\bany\b/) || "any қызыл сызықты жасырады, қатені түзетпейді"
=== hints
- Хабарларды жоғарыдан төмен оқы. `never` бос массивтен шықты, `possibly 'null'` бетті құлатқан жерді көрсетіп тұр.
- Екі күйге тип керек: `useState<Result[]>([])` және `useState<Result | null>(null)`. Өңдеуші `<select>` элементінде тұр, `<input>` емес. Енгізілген мәтін `Number(...)` арқылы санға айналады.
- Салыстыру жолы: `if (best === null || result.meters > best.meters)`. `null` тексерісі бірінші тұруы керек.
=== after
Төрт қатенің екеуі нақты ақау болатын: бет құлайтын, ал сандар мәтін болып салыстырылатын. TypeScript екеуін де сен батырманы баспай тұрып айтты.
:::

:::task search
@ level: 2
@ title: Рейс сүзгісі
=== text
Бекет бетінде рейстер мәтін мен көлік түрі бойынша сүзіледі. `App.tsx` пен `data.ts` дайын, ал `Filter.tsx` ішінде тек белгілеу бар. Оны аяқта:

- `FilterProps` типін жаз: `query: string`, `kind: Kind`, мәтін қабылдайтын `onQuery` және `Kind` қабылдайтын `onKind` функциялары;
- екі өрістің де мәнін props-тан ал, өзгергенде `onQuery` не `onKind` шақыр.

`event.target.value` - кез келген мәтін, ал `onKind` тек `Kind` қабылдайды. Арасын өзің шеш, бірақ `any` қолданба.
=== start Filter.tsx
import type { Kind } from "./data.ts";

export default function Filter() {
  return (
    <div>
      <label>Қайда <input /></label>{" "}
      <label>
        Көлік{" "}
        <select>
          <option value="all">Бәрі</option>
          <option value="bus">Автобус</option>
          <option value="train">Пойыз</option>
        </select>
      </label>
    </div>
  );
}
=== ro App.tsx
import { useState } from "react";
import Filter from "./Filter.tsx";
import { trips } from "./data.ts";
import type { Kind } from "./data.ts";

export default function App() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("all");

  const found = trips.filter(
    (trip) =>
      (kind === "all" || trip.kind === kind) &&
      trip.to.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <main>
      <h1>Бекет</h1>
      <Filter query={query} kind={kind} onQuery={setQuery} onKind={setKind} />
      <ul>{found.map((trip) => <li key={trip.id}>{trip.time}, {trip.to}</li>)}</ul>
    </main>
  );
}
=== ro data.ts
export type Kind = "all" | "bus" | "train";

type Trip = { id: number; to: string; time: string; kind: "bus" | "train" };

export const trips: Trip[] = [
  { id: 1, to: "Қарағанды", time: "08:10", kind: "train" },
  { id: 2, to: "Қаскелең", time: "08:25", kind: "bus" },
  { id: 3, to: "Талғар", time: "09:00", kind: "bus" },
  { id: 4, to: "Тараз", time: "10:40", kind: "train" },
];
=== ref Filter.tsx
import type { ChangeEvent } from "react";
import type { Kind } from "./data.ts";

type FilterProps = {
  query: string;
  kind: Kind;
  onQuery: (query: string) => void;
  onKind: (kind: Kind) => void;
};

export default function Filter({ query, kind, onQuery, onKind }: FilterProps) {
  function handleKind(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    if (next === "all" || next === "bus" || next === "train") onKind(next);
  }

  return (
    <div>
      <label>
        Қайда <input value={query} onChange={(event) => onQuery(event.target.value)} />
      </label>{" "}
      <label>
        Көлік{" "}
        <select value={kind} onChange={handleKind}>
          <option value="all">Бәрі</option>
          <option value="bus">Автобус</option>
          <option value="train">Пойыз</option>
        </select>
      </label>
    </div>
  );
}
=== types
import Filter from "./Filter.tsx";

const same = () => {};
export const good = <Filter query="" kind="bus" onQuery={same} onKind={same} />;
export const bad = [
  // @ts-expect-error kind тек "all", "bus" не "train" болады
  <Filter query="" kind="plane" onQuery={same} onKind={same} />,
  // @ts-expect-error onQuery мәтін қабылдайтын функция болуы керек
  <Filter query="" kind="bus" onQuery={(n: number) => n} onKind={same} />,
  // @ts-expect-error onKind міндетті
  <Filter query="" kind="bus" onQuery={same} />,
];
=== tests
- Бет ашылғанда төрт рейс тұр, сүзгі бос :: ($$("li").length === 4 && $("input").value === "" && $("select").value === "all") || `Тізімде ${$$("li").length} рейс`
- «қа» терілсе, екі қала қалады :: await type($("input"), "қа");
  if ($("input").value !== "қа") return `Өрісте «${$("input").value}» тұр: value мен onChange екеуі де байланысқан ба?`;
  return eq($$("li").map(text), ["08:10, Қарағанды", "08:25, Қаскелең"]) || `Қалғаны: ${$$("li").map(text).join("; ") || "ештеңе"}`
- «Пойыз» таңдалса, пойыздар ғана қалады :: await select($("select"), "train");
  if ($("select").value !== "train") return "Таңдау қайтадан «Бәрі» болып кетті: onKind шақырылды ма?";
  return eq($$("li").map(text), ["08:10, Қарағанды", "10:40, Тараз"]) || `Қалғаны: ${$$("li").map(text).join("; ") || "ештеңе"}`
- Екі сүзгі бірге жұмыс істейді :: await select($("select"), "bus");
  await type($("input"), "та");
  return eq($$("li").map(text), ["09:00, Талғар"]) || `Автобус пен «та» таңдалды, қалғаны: ${$$("li").map(text).join("; ") || "ештеңе"}`
- Кодта `any` жоқ :: !uses(/\bany\b/) || "any орнына нақты тип жаз"
=== hints
- Екі өріс те [басқарылатын](week-43.html): мәні сырттан келеді, өзгерісі сыртқа хабарланады. Күй `App` ішінде, `Filter` ішінде `useState` керек емес.
- `onQuery` типі - `(query: string) => void`, `onKind` типі - `(kind: Kind) => void`. Таңдалған мәтінді үш мүмкін мәнмен `===` арқылы салыстырсаң, TypeScript оны `Kind` деп таниды.
- Таңдау өңдеушісі: `const next = event.target.value; if (next === "all" || next === "bus" || next === "train") onKind(next);`.
=== after
`event.target.value as Kind` деп жазсаң да өтер еді, бірақ ол тексеру емес, уәде. `<option>` ішіне жаңа мән қосылып, `Kind` өзгермей қалса, `as` үндемейді, ал салыстыру оны өткізбейді.
:::

:::task price
@ level: 2
@ title: Үш түрлі баға
=== text
Ауыл клубындағы кештердің бағасы үш түрлі болады. `PriceTag.tsx` ішіндегі тип бәрін міндетті емес қылып қойған, сондықтан мағынасыз баға да жазыла береді. Оны `kind` өрісімен ажырайтын union-ға айналдыр:

- `kind: "free"` - басқа өрісі жоқ, бетте «Кіру тегін»;
- `kind: "paid"` - `sum` міндетті, бетте «1200 теңге»;
- `kind: "sale"` - `sum` пен `old` екеуі де міндетті, бетте ескі баға `<s>` ішінде тұрады: `<s>1500</s> 900 теңге`.

Мәтіннің бәрі бір `<p>` ішінде.
=== start PriceTag.tsx
type PriceTagProps = {
  kind: string;
  sum?: number;
  old?: number;
};

export default function PriceTag(props: PriceTagProps) {
  return <p>{props.sum} теңге</p>;
}
=== ro App.tsx
import PriceTag from "./PriceTag.tsx";

export default function App() {
  return (
    <main>
      <h2>Айтыс кеші</h2>
      <PriceTag kind="free" />
      <h2>Концерт</h2>
      <PriceTag kind="paid" sum={1200} />
      <h2>Кино</h2>
      <PriceTag kind="sale" sum={900} old={1500} />
    </main>
  );
}
=== ref PriceTag.tsx
type PriceTagProps =
  | { kind: "free" }
  | { kind: "paid"; sum: number }
  | { kind: "sale"; sum: number; old: number };

export default function PriceTag(props: PriceTagProps) {
  switch (props.kind) {
    case "free":
      return <p>Кіру тегін</p>;
    case "paid":
      return <p>{props.sum} теңге</p>;
    case "sale":
      return <p><s>{props.old}</s> {props.sum} теңге</p>;
  }
}
=== types
import PriceTag from "./PriceTag.tsx";

export const good = [
  <PriceTag kind="free" />,
  <PriceTag kind="paid" sum={500} />,
  <PriceTag kind="sale" sum={500} old={800} />,
];
export const bad = [
  // @ts-expect-error жеңілдікте ескі баға міндетті
  <PriceTag kind="sale" sum={500} />,
  // @ts-expect-error ақылы кіруде sum міндетті
  <PriceTag kind="paid" />,
  // @ts-expect-error тегін кіруде баға болмайды
  <PriceTag kind="free" sum={500} />,
  // @ts-expect-error жеңілдіксіз бағада old болмайды
  <PriceTag kind="paid" sum={500} old={800} />,
  // @ts-expect-error мұндай түр жоқ
  <PriceTag kind="gift" sum={500} />,
];
=== tests
- Тегін кеште «Кіру тегін» тұр :: text($$("p")[0]) === "Кіру тегін" || `Бірінші бағада «${text($$("p")[0])}» тұр`
- Ақылы кеште баға тұр :: text($$("p")[1]) === "1200 теңге" || `Екінші бағада «${text($$("p")[1])}» тұр`
- Жеңілдікте ескі баға сызылған :: ($$("s").length === 1 && text($("s")) === "1500") || "Ескі баға <s> ішінде, жалғыз өзі тұруы керек"
- Жеңілдікте жаңа баға да көрінеді :: text($$("p")[2]) === "1500 900 теңге" || `Үшінші бағада «${text($$("p")[2])}» тұр`
- Баға бір-бір `<p>` ішінде :: $$("p").length === 3 || `Бетте ${$$("p").length} абзац бар, үшеу болуы керек`
=== hints
- Сабақтағы `NoticeProps` екі нұсқадан құралған еді, мұнда үшеу керек. Әр нұсқада `kind` мәні нақты сөз болады, `string` емес.
- Нұсқалар `|` белгісімен бөлінеді: `| { kind: "paid"; sum: number }`. Компонент ішінде `switch (props.kind)` жазсаң, әр тармақта тек сол нұсқаның өрістері көрінеді.
- Жеңілдік тармағы: `return <p><s>{props.old}</s> {props.sum} теңге</p>;`.
=== after
Енді `kind="sale"` жазып, `old` ұмытылса, компонентті қолданған адам қатені сол жерде көреді. Үш нұсқаның бәрі қамтылған, сондықтан TypeScript `switch` соңында артық `return` сұрамайды.
:::

:::task list
@ level: 2
@ title: Бір компонент, екі тізім
=== text
Күнделік бетінде сабақ кестесі де, үй жұмысы да тізім болып тұрады. `List.tsx` ішінде кез келген массивпен жұмыс істейтін generic `List` компонентін жаз:

- `items` - `T` типті элементтердің массиві;
- `keyOf` - элементтен бірегей кілт алатын функция, мәтін не сан қайтарады;
- `render` - элементті бетке шығаратын функция, JSX не мәтін қайтарады;
- `empty` - тізім бос болғанда шығатын мәтін.

Элементтер `<ul>` ішіндегі `<li>` болады. Массив бос болса, `<ul>` орнына `<p>` ішінде `empty` мәтіні тұрады. `any` қолданба.
=== start List.tsx
import type { ReactNode } from "react";

export default function List() {
  return <ul></ul>;
}
=== ro App.tsx
import List from "./List.tsx";

const lessons = [
  { hour: 1, subject: "Физика", room: "304" },
  { hour: 2, subject: "Қазақ тілі", room: "212" },
  { hour: 3, subject: "Дене шынықтыру", room: "спортзал" },
];
const homework: string[] = [];

export default function App() {
  return (
    <main>
      <h1>Сейсенбі</h1>
      <List
        items={lessons}
        keyOf={(lesson) => lesson.hour}
        render={(lesson) => <><b>{lesson.subject}</b>, {lesson.room}</>}
        empty="Сабақ жоқ"
      />
      <h2>Үй жұмысы</h2>
      <List
        items={homework}
        keyOf={(line) => line}
        render={(line) => line}
        empty="Бүгін үй жұмысы жоқ"
      />
    </main>
  );
}
=== ref List.tsx
import type { ReactNode } from "react";

type ListProps<T> = {
  items: T[];
  keyOf: (item: T) => string | number;
  render: (item: T) => ReactNode;
  empty: string;
};

export default function List<T>({ items, keyOf, render, empty }: ListProps<T>) {
  if (items.length === 0) return <p>{empty}</p>;

  return (
    <ul>
      {items.map((item) => <li key={keyOf(item)}>{render(item)}</li>)}
    </ul>
  );
}
=== types
import List from "./List.tsx";

const cities = [{ name: "Семей", code: 7 }];
export const good = [
  <List items={cities} keyOf={(c) => c.code} render={(c) => c.name} empty="жоқ" />,
  <List items={[1, 2]} keyOf={(n) => n} render={(n) => <b>{n * 2}</b>} empty="жоқ" />,
];
export const bad = [
  // @ts-expect-error қалада area өрісі жоқ: render ішінде элементтің типі белгілі болуы керек
  <List items={cities} keyOf={(c) => c.code} render={(c) => c.area} empty="жоқ" />,
  // @ts-expect-error сан элементінде toUpperCase жоқ
  <List items={[1, 2]} keyOf={(n) => n} render={(n) => n.toUpperCase()} empty="жоқ" />,
  // @ts-expect-error empty міндетті
  <List items={cities} keyOf={(c) => c.code} render={(c) => c.name} />,
];
=== tests
- Кестеде үш сабақ тұр :: eq($$("ul li").map(text), ["Физика, 304", "Қазақ тілі, 212", "Дене шынықтыру, спортзал"]) || `Тізімде ${$$("ul li").length} жол бар`
- `render` қайтарған JSX сақталған :: eq($$("li b").map(text), ["Физика", "Қазақ тілі", "Дене шынықтыру"]) || "render нәтижесі <li> ішіне сол күйі қойылуы керек"
- Бос тізімнің орнында `empty` мәтіні тұр :: (text($("p")) === "Бүгін үй жұмысы жоқ" && $$("ul").length === 1) || `<ul> саны: ${$$("ul").length}. Массив бос болса, <ul> емес, <p> шығады`
- Кодта `any` жоқ :: !uses(/\bany\b/) || "any орнына T тип параметрін қолдан"
=== hints
- `Picker` сияқты: алдымен `ListProps<T>` типі, сосын `function List<T>(…)`. `T` қай өрістерде кездесетінін ойла.
- `keyOf` типі `(item: T) => string | number`, `render` типі `(item: T) => ReactNode`. Бос массивті компоненттің басында тексеріп, бірден `return` жаса.
- Негізгі жолы: `{items.map((item) => <li key={keyOf(item)}>{render(item)}</li>)}`.
=== after
`List` ішінде сабақ та, үй жұмысы да аталмайды. Сонда да `render` ішінде `lesson.rom` деп қате жазсаң, редактор бірден сызады: `T` қолданған жерде нақты типке айналады.
:::

:::task parcel
@ level: 3
@ title: Сәлемдеме қайда?
=== text
Пошта бетінде сәлемдеменің коды бойынша іздейді. `api.ts` дайын: `findParcel(code)` жауапты күттіріп барып, `unknown` типімен қайтарады, ондай код болмаса, қате лақтырады. Кейде жауаптың өзі бұзылып келеді.

`parcel.ts` ішінде:

- `Load` union типін жаз. Нұсқалары `status` өрісімен ажырайды: `"idle"`, `"loading"`, `message` мәтіні бар `"error"` және `parcel` өрісі бар `"ready"`;
- `isParcel(value: unknown): value is Parcel` тексерісін жаз: `city` - мәтін, `days` - сан.

`App.tsx` ішінде форма жіберілгенде іздеп, `#answer` элементіне мынаны шығар:

- күту кезінде «Іздеп жатырмын…»;
- табылса: «Қарағанды, 2 күн қалды»;
- қатеде `role="alert"` бар абзацта қатенің өз мәтіні, ал жауап бұзылса, «Сервер түсініксіз жауап берді».
=== start App.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import { findParcel } from "./api.ts";

export default function App() {
  const [code, setCode] = useState("KZ-17");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = await findParcel(code);
  }

  return (
    <main>
      <h1>Сәлемдеме іздеу</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Коды <input value={code} onChange={(event) => setCode(event.target.value)} />
        </label>{" "}
        <button>Іздеу</button>
      </form>
      <div id="answer"></div>
    </main>
  );
}
=== start parcel.ts
export type Parcel = { city: string; days: number };

export type Load = { status: "idle" };

export function isParcel(value: unknown): value is Parcel {
  return false;
}
=== ro api.ts
// Пошта серверінің орнына: KZ-17 мен KZ-42 дұрыс, KZ-13 бұзылған жауап береді, қалғаны табылмайды
const answers: Record<string, unknown> = {
  "KZ-17": { city: "Қарағанды", days: 2 },
  "KZ-42": { city: "Атырау", days: 5 },
  "KZ-13": { city: "Шымкент" },
};

export async function findParcel(code: string): Promise<unknown> {
  await new Promise((resolve) => setTimeout(resolve, 80));
  if (!(code in answers)) throw new Error(`${code} коды табылмады`);
  return answers[code];
}
=== ref App.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import { findParcel } from "./api.ts";
import { isParcel } from "./parcel.ts";
import type { Load } from "./parcel.ts";

export default function App() {
  const [code, setCode] = useState("KZ-17");
  const [load, setLoad] = useState<Load>({ status: "idle" });

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoad({ status: "loading" });
    try {
      const value = await findParcel(code);
      if (!isParcel(value)) throw new Error("Сервер түсініксіз жауап берді");
      setLoad({ status: "ready", parcel: value });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Белгісіз қате";
      setLoad({ status: "error", message });
    }
  }

  return (
    <main>
      <h1>Сәлемдеме іздеу</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Коды <input value={code} onChange={(event) => setCode(event.target.value)} />
        </label>{" "}
        <button>Іздеу</button>
      </form>
      <div id="answer">
        {load.status === "loading" && <p>Іздеп жатырмын…</p>}
        {load.status === "error" && <p role="alert">{load.message}</p>}
        {load.status === "ready" && (
          <p>{load.parcel.city}, {load.parcel.days} күн қалды</p>
        )}
      </div>
    </main>
  );
}
=== ref parcel.ts
export type Parcel = { city: string; days: number };

export type Load =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; parcel: Parcel };

export function isParcel(value: unknown): value is Parcel {
  return (
    typeof value === "object" &&
    value !== null &&
    "city" in value &&
    typeof value.city === "string" &&
    "days" in value &&
    typeof value.days === "number"
  );
}
=== types
import type { Load, Parcel } from "./parcel.ts";
import { isParcel } from "./parcel.ts";

const parcel: Parcel = { city: "Семей", days: 1 };
export const good: Load[] = [
  { status: "idle" },
  { status: "loading" },
  { status: "error", message: "қате" },
  { status: "ready", parcel },
];
export const bad: Load[] = [
  // @ts-expect-error қатенің message мәтіні болуы керек
  { status: "error" },
  // @ts-expect-error дайын жауапта parcel болуы керек
  { status: "ready" },
  // @ts-expect-error күту кезінде сәлемдеме әлі жоқ
  { status: "loading", parcel },
];
export const guard: (value: unknown) => value is Parcel = isParcel;
=== tests
- Күту кезінде «Іздеп жатырмын…» тұр :: await click($("button"));
  return text($("#answer")) === "Іздеп жатырмын…" || `Іздеу басталғанда «${text($("#answer"))}» тұр`
- Табылған сәлемдеме шығады :: await click($("button"));
  await wait(250);
  return text($("#answer")) === "Қарағанды, 2 күн қалды" || `«${text($("#answer"))}» тұр`
- Код табылмаса, қатенің мәтіні шығады :: await type($("input"), "");
  await type($("input"), "KZ-99");
  await click($("button"));
  await wait(250);
  if (!$("#answer [role=alert]")) return `role="alert" бар абзац жоқ, «${text($("#answer"))}» тұр`;
  return text($("#answer [role=alert]")) === "KZ-99 коды табылмады" || `Қатеде «${text($("#answer [role=alert]"))}» тұр`
- Бұзылған жауап қате болып көрінеді :: await type($("input"), "");
  await type($("input"), "KZ-13");
  await click($("button"));
  await wait(250);
  return text($("#answer [role=alert]")) === "Сервер түсініксіз жауап берді" || `days өрісі жоқ жауап келді, бетте «${text($("#answer"))}» тұр`
- Қатеден кейін қайта іздесе, қате жазуы жоғалады :: await type($("input"), "");
  await type($("input"), "KZ-99");
  await click($("button"));
  await wait(250);
  await type($("input"), "");
  await type($("input"), "KZ-42");
  await click($("button"));
  await wait(250);
  return (!$("[role=alert]") && text($("#answer")) === "Атырау, 5 күн қалды") || `«${text($("#answer"))}» тұр`
=== hints
- Алдымен типті жаз: төрт нұсқа, әрқайсысында тек өзіне керек өріс. Сосын бір күй жетеді: `useState<Load>({ status: "idle" })`.
- Ретімен: `setLoad({ status: "loading" })`, `try` ішінде `await`, `isParcel` тексерісі, `"ready"`, `catch` ішінде `"error"`. Бұзылған жауапта өзің `throw new Error(…)` жаса.
- `isParcel` ішінде `typeof value === "object" && value !== null && "city" in value && typeof value.city === "string"` деп басталады, `days` үшін де сондай екі шарт. Бетте: `{load.status === "ready" && <p>{load.parcel.city}, {load.parcel.days} күн қалды</p>}`.
=== after
Күй бір мән болғандықтан «әрі күтіп тұр, әрі қате бар» деген бет шыға алмайды. `load.parcel` өрісін `status` тексерілмей тұрып оқысаң, TypeScript рұқсат бермейді.
:::

:::task poll
@ level: 3
@ title: Сынып сауалнамасы
=== text
Сынып экскурсияға қайда баратынын дауыспен шешеді. Компоненттер дайын, `poll.tsx` ішіндегі типтер мен логиканы аяқта.

- `Action` - екі нұсқалы union: `{ type: "vote"; place: Place }` және `{ type: "cancel" }`.
- `reducer`: `"vote"` таңдалған жерге бір дауыс қосып, оны `mine` өрісіне жазады. Адам бұрын басқа жерді таңдаған болса, ол жерден бір дауыс алынады. Сол жерді қайта басса, ештеңе өзгермейді. `"cancel"` дауысты қайтарып алады, `mine` қайтадан `null` болады.
- `usePoll()` контексті оқып, `{ poll, dispatch }` қайтарады. Жеткізуші жоқ болса, қате лақтырады, сондықтан қайтаратын типінде `null` жоқ.
=== start poll.tsx
import { createContext, useContext, useReducer } from "react";
import type { ReactNode } from "react";

export type Place = "museum" | "mountains" | "theatre";
export type Poll = { votes: Record<Place, number>; mine: Place | null };
export type Action = { type: "cancel" };
type PollValue = { poll: Poll; dispatch: (action: Action) => void };

const start: Poll = { votes: { museum: 4, mountains: 9, theatre: 6 }, mine: null };

export function reducer(poll: Poll, action: Action): Poll {
  return poll;
}

const PollContext = createContext<PollValue | null>(null);

export function PollProvider({ children }: { children: ReactNode }) {
  const [poll, dispatch] = useReducer(reducer, start);
  return <PollContext value={{ poll, dispatch }}>{children}</PollContext>;
}

export function usePoll() {
  return useContext(PollContext);
}
=== ro App.tsx
import { PollProvider } from "./poll.tsx";
import Choices from "./Choices.tsx";
import Status from "./Status.tsx";

export default function App() {
  return (
    <PollProvider>
      <h1>Экскурсия қайда?</h1>
      <Choices />
      <Status />
    </PollProvider>
  );
}
=== ro Choices.tsx
import { usePoll } from "./poll.tsx";
import type { Place } from "./poll.tsx";

const places: { id: Place; name: string }[] = [
  { id: "museum", name: "Мұражай" },
  { id: "mountains", name: "Тау" },
  { id: "theatre", name: "Театр" },
];

export default function Choices() {
  const { poll, dispatch } = usePoll();
  return (
    <ul>
      {places.map(({ id, name }) => (
        <li key={id}>
          <button
            aria-pressed={poll.mine === id}
            onClick={() => dispatch({ type: "vote", place: id })}
          >
            {name}: {poll.votes[id]}
          </button>
        </li>
      ))}
    </ul>
  );
}
=== ro Status.tsx
import { usePoll } from "./poll.tsx";

export default function Status() {
  const { poll, dispatch } = usePoll();
  const all = Object.values(poll.votes).reduce((sum, n) => sum + n, 0);
  return (
    <p id="status">
      Барлығы {all} дауыс{" "}
      {poll.mine && <button onClick={() => dispatch({ type: "cancel" })}>Қайтарып алу</button>}
    </p>
  );
}
=== ref poll.tsx
import { createContext, useContext, useReducer } from "react";
import type { ReactNode } from "react";

export type Place = "museum" | "mountains" | "theatre";
export type Poll = { votes: Record<Place, number>; mine: Place | null };
export type Action = { type: "vote"; place: Place } | { type: "cancel" };
type PollValue = { poll: Poll; dispatch: (action: Action) => void };

const start: Poll = { votes: { museum: 4, mountains: 9, theatre: 6 }, mine: null };

export function reducer(poll: Poll, action: Action): Poll {
  const votes = { ...poll.votes };
  if (poll.mine) votes[poll.mine] -= 1;

  switch (action.type) {
    case "vote":
      votes[action.place] += 1;
      return { votes, mine: action.place };
    case "cancel":
      return { votes, mine: null };
  }
}

const PollContext = createContext<PollValue | null>(null);

export function PollProvider({ children }: { children: ReactNode }) {
  const [poll, dispatch] = useReducer(reducer, start);
  return <PollContext value={{ poll, dispatch }}>{children}</PollContext>;
}

export function usePoll(): PollValue {
  const value = useContext(PollContext);
  if (value === null) throw new Error("usePoll тек PollProvider ішінде жұмыс істейді");
  return value;
}
=== types
import { reducer, usePoll } from "./poll.tsx";
import type { Action, Place, Poll } from "./poll.tsx";

export const good: Action[] = [{ type: "vote", place: "museum" }, { type: "cancel" }];
export const bad: Action[] = [
  // @ts-expect-error дауыста қай жер екені айтылуы керек
  { type: "vote" },
  // @ts-expect-error мұндай жер тізімде жоқ
  { type: "vote", place: "cinema" },
  // @ts-expect-error қайтарып алуда place болмайды
  { type: "cancel", place: "museum" },
];
export type Mine = Expect<Equal<ReturnType<typeof usePoll>["poll"]["mine"], Place | null>>;
export const same: (poll: Poll, action: Action) => Poll = reducer;
=== tests
- Бірінші дауыс таңдалған жерге қосылады :: await click($$("li button")[1]);
  return eq($$("li button").map(text), ["Мұражай: 4", "Тау: 10", "Театр: 6"]) || `Қазір: ${$$("li button").map(text).join(", ")}`
- Басқа жер таңдалса, дауыс көшеді :: await click($$("li button")[1]);
  await click($$("li button")[2]);
  return eq($$("li button").map(text), ["Мұражай: 4", "Тау: 9", "Театр: 7"]) || `Алдымен тау, сосын театр таңдалды. Қазір: ${$$("li button").map(text).join(", ")}`
- Бір жерді екі рет басса, дауыс біреу :: await click($$("li button")[0]);
  await click($$("li button")[0]);
  return text($$("li button")[0]) === "Мұражай: 5" || `Мұражай екі рет басылды, қазір «${text($$("li button")[0])}»`
- Таңдалған батырма `aria-pressed="true"` алады :: await click($$("li button")[2]);
  return eq($$("li button").map((x) => x.getAttribute("aria-pressed")), ["false", "false", "true"]) || "mine өрісінде таңдалған жер тұруы керек"
- «Қайтарып алу» дауысты алып, өзі жоғалады :: await click($$("li button")[0]);
  if (!$("#status button")) return "Дауыс берілген соң «Қайтарып алу» батырмасы шығуы керек";
  await click($("#status button"));
  return (text($$("li button")[0]) === "Мұражай: 4" && !$("#status button") && text($("#status")) === "Барлығы 19 дауыс") || `Қазір: ${text($$("li button")[0])}, «${text($("#status"))}»`
=== hints
- Қызыл сызықтың көбі `Action` пен `usePoll` түзелгенде өзі жоғалады. Екеуінен баста, логикаға сосын көш.
- Reducer-де екі іс бар: бұрынғы дауысты алып тастау және жаңасын қосу. `votes` объектісінің көшірмесін жасап, соны өзгерт: `const votes = { ...poll.votes };`.
- Көшірмеден кейін `if (poll.mine) votes[poll.mine] -= 1;`, сосын `"vote"` тармағында `votes[action.place] += 1; return { votes, mine: action.place };`. Хукте `value === null` болса, `throw new Error(…)`.
=== after
Көшірмені өзгерту - таза функцияның ережесіне қайшы емес: берілген күй орнында қалды. Бір жерді екі рет басқанда дауыс алынып, қайта қосылады, сондықтан ол жағдайға бөлек шарт керек болмады.
:::

:::quiz
1. `type CardProps = { title: string; note?: string }`. Қай қолдануда қате шығады?
a) `<Card title="Жорық" />`
b) `<Card title="Жорық" note="ертең" />`
c) `<Card note="ертең" />` !
d) `<Card title={"Жорық"} />`
> `title` міндетті, оны ұмытуға болмайды. `note` өрісінде `?` бар, сондықтан ол болмаса да, қате жоқ. Тырнақшаны жүйелі жақшаға алу мағынаны өзгертпейді.

2. Тегтер арасына мәтін де, `<b>` элементі де, тізім де қойылуы мүмкін. `children` типі қандай болуы керек?
a) `string`
b) `HTMLElement`
c) `() => void`
d) `ReactNode` !
> `ReactNode` JSX ішінде тұра алатынның бәрін қамтиды. `string` болса, `<b>` қате болар еді, ал `HTMLElement` - браузердің дайын элементі, JSX емес.

3. `const [items, setItems] = useState([])` жазылды. `setItems(["нан"])` неге қате береді?
a) Типі `never[]` болып шықты, оған мәтін сыймайды !
b) Күйге массив сақтауға болмайды
c) `setItems` тек функция қабылдайды
d) Мәтін тырнақшамен емес, жақшамен жазылуы керек
> Бос массивтен TypeScript элемент типін біле алмайды. Оны `useState<string[]>([])` деп өзің айтасың. Күйдің ішінде массив те, объект те тұра береді.

4. Өңдеуші JSX ішінде жазылған: `onChange={(event) => setCity(event.target.value)}`. `event` параметріне тип жазу керек пе?
a) Иә, `any` деп жазу керек
b) Жоқ, оны TypeScript атрибуттан өзі біледі !
c) Иә, әйтпесе код іске қосылмайды
d) Жоқ, бірақ `event.target.value` тексерілмейді
> `onChange` қандай функция күтетіні белгілі, сондықтан `event` типі өзі шығады және толық тексеріледі. Тип бөлек жазылған функцияға ғана керек.

5. `Media` компоненті не `{ kind: "photo"; alt: string }`, не `{ kind: "map"; city: string }` қабылдайды. Union не береді?
a) Екі өрістің қайсысы берілсе де, қабылдай береді
b) Екі өрісті де міндетті қылады
c) `alt` жоқ фотоны жазуға мүмкіндік бермейді !
d) Берілген суретті іске қосылғанда тексереді
> Әр `kind` мәнінің өз міндетті өрістері бар. Екеуін `?` арқылы жазсақ, `alt` ұмытылған фото да өтіп кетер еді. Тексеру жазу кезінде болады, іске қосылғанда емес.

6. `List` компоненті `items: any[]` қабылдайды, бет дұрыс көрінеді. Не жоғалады?
a) Бет баяу салынады
b) `key` атрибуты жұмыс істемейді
c) Тізім тек мәтіннен тұра алады
d) `render` ішінде жоқ өріс жазылса, редактор үндемейді !
> `any` кез келген өрісті рұқсат етеді, сондықтан жаңсақтық жасырын қалады. Generic `T` бетке әсер етпейді, бірақ элементтің нақты типін сақтайды.

7. `const user = JSON.parse(text) as User`. Мәтіндегі `age` өрісі `"15"` болса, не болады?
a) `user.age` мәтін күйінде қалады, ал TypeScript оны сан деп ойлайды !
b) `as User` оны 15 санына айналдырады
c) `JSON.parse` қате лақтырады
d) TypeScript жинау кезінде қатені көрсетеді
> `as` мәнді өзгертпейді де, тексермейді де. Дерек сырттан келеді, оны TypeScript көре алмайды, сондықтан тип сақшысы керек.

8. Reducer-дің әрекеттері union болып жазылған. `dispatch({ type: "remov", id: 3 })` жазсаң, қатені қашан көресің?
a) Батырма бірінші рет басылғанда
b) Бет браузерде ашылған сәтте
c) Ешқашан, әрекет үндемей өткізіледі
d) Жазып отырған кезде, редактордың өзінде !
> `"remov"` union нұсқаларының ешқайсысына келмейді, сондықтан қызыл сызық бірден шығады. Типсіз reducer-де оны тек `default` тармағы, басқанда ғана көрсетер еді.
:::
