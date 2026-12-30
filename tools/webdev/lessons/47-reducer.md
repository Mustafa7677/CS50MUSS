---
stage: react
title: useReducer және Context
lead: Бір басу бірнеше мәнді бірден өзгертсе, ережені бір функцияға жинаған дұрыс. Осы сабақта ойын есебін жүргізетін сондай функция жазасың, оны бетсіз тексересің, ал режим мен тілді аралық компоненттерден өткізбей, керек жеріне тура жеткізесің.
time: 70
goals:
- Бірге өзгеретін күйді әрекеттер мен бір reducer функциясына жинау
- Reducer функциясын бетті ашпай, консольде тексеру
- Режим мен тілді контекст арқылы тереңдегі компонентке жеткізу
- Props, `children`, контекст және `useReducer` ішінен жағдайға сайын таңдау
terms:
- әрекет | action | Не болғанын айтатын объект: `type` өрісінде оқиғаның аты, қалған өрістерінде мәліметі тұрады.
- reducer функциясы | reducer | Қазіргі күй мен болған оқиғаны алып, жаңа күйді қайтаратын таза функция.
- әрекет жіберу | dispatch | Болған оқиғаны React-ке хабарлау. Жаңа күйді есептету мен бетті қайта салу соның ісі.
- бірлік тест | unit test | Кодтың шағын бөлігін беттен бөлек іске қосып, нәтижесін күткенмен салыстыру.
- қолдан қолға өткізу | prop drilling | Мәнді оны өзі қолданбайтын аралық компоненттер арқылы props қылып төмен түсіру.
- контекст | context | Ағаштың жоғарғы жағындағы мәнді кез келген тереңдіктегі компонентке props-сыз жеткізетін жол.
- жеткізуші | provider | Мәнді өз ішіндегі бүкіл бұтаққа тарататын элемент, оны `value` атрибуты арқылы береді.
recap:
- `useReducer(reducer, start)` қазіргі күй мен `dispatch` функциясын қайтарады.
- Компонент не болғанын ғана айтады, мысалы `dispatch({ type: "undo" })`. Күйдің қалай өзгеретінін reducer шешеді.
- Reducer - таза функция. Ол берілген күйге тимейді, жаңасын тұтас қайтарады. Кездейсоқ сан, уақыт, сұрау мен сақтау оның ішінде тұрмайды.
- Таза функцияны бетсіз тексеруге болады. `journal.reduce(reducer, start)` әрекеттердің бүкіл тізімін қайта ойнатады.
- Контекст үш қадамнан тұрады: `createContext` жасайды, `<ThemeContext value={theme}>` таратады, `useContext` оқиды. Ең жақын жеткізушінің мәні алынады.
- Жеткізушінің мәні өзгерсе, оны оқитын әр компонент қайта салынады. Контекст сирек өзгеріп, көп жерге керек болатын мәнге сай.
- Мән бір-екі деңгейге ғана керек болса, props пен `children` жеткілікті.
---
## Төреші қате басып қалды {#board}

Сыныпта үстел теннисінен жарыс өтіп жатыр. Партияны 11 ұпайға бірінші жеткен ойыншы ұтады, бірақ айырма кемінде екі ұпай болуы керек. Төреші қателессе, соңғы ұпайды қайтара алады.

:::live board
@ height: 270
@ note: Айшаға 11 ұпай жинап, батырманы тағы бас: есеп енді өспейді. Сосын «Соңғысын қайтару» батырмасын бірнеше рет бас.
=== App.jsx
import { useReducer } from "react";
import { reducer, start, winnerOf } from "./game.js";
import "./style.css";

export default function App() {
  const [game, dispatch] = useReducer(reducer, start);
  const winner = winnerOf(game);

  return (
    <main>
      <p className="score">{game.aisha} : {game.erlan}</p>
      <p role="status">{winner ? `Партияны ${winner} ұтты` : "Партия жүріп жатыр"}</p>
      <button onClick={() => dispatch({ type: "point", who: "aisha" })}>Айшаға ұпай</button>
      <button onClick={() => dispatch({ type: "point", who: "erlan" })}>Ерланға ұпай</button>
      <button onClick={() => dispatch({ type: "undo" })}>Соңғысын қайтару</button>
    </main>
  );
}
=== game.js
export const start = { aisha: 0, erlan: 0, prev: null };

export function winnerOf({ aisha, erlan }) {
  if (Math.max(aisha, erlan) < 11 || Math.abs(aisha - erlan) < 2) return null;
  return aisha > erlan ? "Айша" : "Ерлан";
}

export function reducer(game, action) {
  switch (action.type) {
    case "point":
      if (winnerOf(game)) return game;
      return { ...game, [action.who]: game[action.who] + 1, prev: game };
    case "undo":
      return game.prev ?? game;
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}
=== style.css
main { max-width: 340px; padding: 16px; border-radius: 14px; background: #123c3a; color: #fff; }
.score { margin: 0; font: 700 64px/1.1 ui-monospace, monospace; text-align: center; }
[role="status"] { margin: 4px 0 14px; text-align: center; }
button { width: 100%; min-height: 44px; margin-top: 8px; border: 0; border-radius: 8px;
  background: #f4d58d; color: #2b2320; font: inherit; }
:::

Бір басу екі өрісті қатар өзгертеді: есепті және қайтаруға керек `prev` жазбасын. Оның үстіне жеңімпаз анықталса, ұпай қабылданбайды.

`App.jsx` осы ережелердің бірін де білмейді. Ол тек болған оқиғаны хабарлайды: «Айша ұпай алды», «соңғысын қайтар». Есептің қалай өзгеретінін `game.js` ішіндегі бір функция шешеді.

Мұны бірнеше `useState` арқылы да жазуға болар еді. Бірақ онда ереже батырмалардың өңдеушілеріне шашырайды. Бір өңдеушіде бір `set…` шақыруы ұмытылса, экранның жартысы жаңарып, жартысы ескі күйінде қалады.

## Әрекет және reducer {#reducer}

Ойынды екі-ақ әрекетке дейін қысқартайық, сонда құрылымы анық көрінеді.

:::live small
@ height: 190
@ note: Соңғы батырмадағы `"restart"` сөзін `"reset"` қылып жазып, оны бас. Қате хабарын қай жол шығарды?
=== App.jsx
import { useReducer } from "react";

const start = { aisha: 0, erlan: 0 };

function reducer(score, action) {
  switch (action.type) {
    case "point":
      return { ...score, [action.who]: score[action.who] + 1 };
    case "restart":
      return start;
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}

export default function App() {
  const [score, dispatch] = useReducer(reducer, start);

  return (
    <main>
      <h2>{score.aisha} : {score.erlan}</h2>
      <button onClick={() => dispatch({ type: "point", who: "aisha" })}>Айша</button>
      <button onClick={() => dispatch({ type: "point", who: "erlan" })}>Ерлан</button>
      <button onClick={() => dispatch({ type: "restart" })}>Жаңа партия</button>
    </main>
  );
}
:::

`useReducer` екі аргумент алады: функция және бастапқы күй. Қайтаратыны да екеу: қазіргі күй және `dispatch`.

**Әрекет** (action) - не болғанын айтатын кәдімгі объект. `type` - оқиғаның аты, қалған өрістері мәліметін береді, мұнда ол `who`. Аты мен өрістерін өзің ойлап табасың. **Reducer функциясы** (reducer) қазіргі күй мен әрекетті алып, жаңа күйді қайтарады.

```text
батырма басылды
      |
dispatch({ type: "point", who: "aisha" })     не болды
      |
reducer(қазіргі күй, әрекет)                  ереже
      |
жаңа күй -> React бетті қайта салады
```

Сен reducer-ді өзің шақырмайсың: `dispatch` әрекетті React-ке береді, қалғанын React істейді. Мұны **әрекет жіберу** (dispatch) дейді. `[action.who]` жазуын [формалар сабағынан](week-43.html) білесің: өрістің аты айнымалыдан алынады.

:::predict partial
@ q: Күй екі өрістен тұрады. Батырманы бір рет басқанда экранда не шығады?
=== App.jsx
import { useReducer } from "react";

function reducer(trip, action) {
  if (action.type === "sold") {
    return { free: trip.free - 1 };
  }
  return trip;
}

export default function App() {
  const [trip, dispatch] = useReducer(reducer, { city: "Тараз", free: 5 });

  return (
    <button onClick={() => dispatch({ type: "sold" })}>
      Қала: {trip.city}. Бос орын: {trip.free}
    </button>
  );
}
=== options
* Қала: Тараз. Бос орын: 4
* Қала: Тараз. Бос орын: 5
*! Қала: . Бос орын: 4
* Қала: undefined. Бос орын: 4
=== why
Reducer нені қайтарса, жаңа күй соның өзі. React оны ескісімен біріктірмейді, сондықтан `city` өрісі жоғалды. JSX `undefined` мәнін бетке шығармайды, қаланың орны бос қалды. Дұрысы: `{ ...trip, free: trip.free - 1 }`.
:::

:::note
`default` тармағында қате лақтырған пайдалы. Әрекеттің атын бір әріпке қате жазсаң, `return score` үндемей өткізіп жіберер еді, ал `throw` қатені бірінші басқанда-ақ көрсетеді.
:::

## Бетті ашпай тексеру {#pure}

Reducer - [таза функция](week-20.html): нәтижесі тек аргументтеріне байланысты. Сондықтан оған React те, батырма да керек емес. Мына мысалда ойынның жазбасы массивте тұр.

:::live replay
@ note: Жазбаның соңына `{ type: "restart" }` қосып, іске қос. Сосын `slice(0, 2)` ішіндегі 2-ні 3 қыл.
=== script.js
const start = { aisha: 0, erlan: 0 };

function reducer(score, action) {
  switch (action.type) {
    case "point":
      return { ...score, [action.who]: score[action.who] + 1 };
    case "restart":
      return start;
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}

const journal = [
  { type: "point", who: "aisha" },
  { type: "point", who: "erlan" },
  { type: "point", who: "aisha" },
];

console.log("Соңғы есеп:", journal.reduce(reducer, start));
console.log("Екінші ұпайдан кейін:", journal.slice(0, 2).reduce(reducer, start));
console.log("Бастапқы күй:", start);
:::

[Массив әдістерінен](week-22.html) таныс `reduce()` функцияны әр элементке кезекпен қолданып, нәтижесін келесі қадамға береді. Біздің функцияның пішіні де дәл сондай: күй мен әрекет кіреді, жаңа күй шығады. Reducer деген ат содан шыққан.

Жазба бар болса, ойынның кез келген сәтін қалпына келтіре аласың: тізімді керек жерінен қиып, қайта ойнатасың. Бірінші мысалдағы «Соңғысын қайтару» да осыған сүйенеді. Күй объектісі өзгермейді, сондықтан ескісін `prev` өрісіне сол күйі сақтап қоюға болады.

Енді ережені дәлелдейік. Функцияны шақырып, нәтижесін күткенмен салыстыратын шағын тексеріс **бірлік тест** (unit test) деп аталады.

:::live checks
@ note: Екінші тексеріс құлап тұр: 11:4 есебінен кейін де ұпай қосылып жатыр. Reducer ішіне бір `if` қосып, үшеуін де ✓ қыл.
=== script.js
function reducer(score, action) {
  if (action.type === "point") {
    return { ...score, [action.who]: score[action.who] + 1 };
  }
  return score;
}

function check(name, ok) {
  console.log(ok ? "✓" : "✗", name);
}

const point = { type: "point", who: "aisha" };
const middle = { aisha: 6, erlan: 4 };
const over = { aisha: 11, erlan: 4 };

check("ұпай қосылады", reducer(middle, point).aisha === 7);
check("партия біткен соң есеп өспейді", reducer(over, point).aisha === 11);
check("берілген күй өзгермейді", middle.aisha === 6);
:::

Бетте 11 ұпай жинап отырғаннан гөрі, осы үш жол тезірек. Ережені кейін өзгертсең, тексерістерді қайта іске қосып, ештеңе бұзылмағанына бірден көз жеткізесің.

:::predict dead
@ q: Мына reducer күйдің өзін өзгертеді. Батырманы үш рет басқаннан кейін экранда қандай сан тұрады?
=== App.jsx
import { useReducer } from "react";

function reducer(score, action) {
  if (action.type === "point") {
    score.aisha += 1;
  }
  return score;
}

export default function App() {
  const [score, dispatch] = useReducer(reducer, { aisha: 0 });

  return (
    <button onClick={() => dispatch({ type: "point" })}>
      Айшаның ұпайы: {score.aisha}
    </button>
  );
}
=== options
* 3
* 1
*! 0
* NaN
=== why
Функция сол объектінің өзін қайтарды. React ескі күй мен жаңасын `Object.is` арқылы салыстырады, екеуі бір объект болған соң «өзгеріс жоқ» деп есептеп, бетті қайта салмайды. Объектінің ішінде сан өсті, ал экран оны білмейді.
:::

:::warn
Reducer ішінде тек есеп тұрады. Күйді `push`, `sort` не `+=` арқылы өзгертуге, `Math.random()`, `Date.now()`, `fetch`, `localStorage` шақыруға болмайды. Ондай жұмысты оқиға өңдеушісінде не `useEffect` ішінде істеп, дайын мәнін әрекетпен бер: `dispatch({ type: "add", id: Date.now() })`.

Vite жасаған жобада `StrictMode` қосулы тұрады. Әзірлеу кезінде ол reducer-ді әдейі екі рет шақырады, сондықтан таза емес функцияның қатесі бірден көзге түседі: мысалы, бір басуда екі ұпай қосылады.
:::

:::deep кез келген reducer-ге «қайтару» қосу
«Қайтару» ережесін әр ойынға қайта жазбауға да болады. Мына функция дайын reducer-ді алып, оған `"undo"` әрекетін қосады да, жаңа reducer қайтарады:

```js
function withUndo(reducer) {
  return (state, action) => {
    if (action.type === "undo") return state.prev ?? state;
    const now = reducer(state.now, action);
    return now === state.now ? state : { now, prev: state };
  };
}
```

Күйдің пішіні сәл өзгереді: `{ now: { aisha: 0, erlan: 0 }, prev: null }`. Ішкі функция `reducer` айнымалысын есінде сақтап тұр, бұл - [тұйықталу](week-29.html).
:::

## Аралық компоненттен аттап өту {#context}

Енді басқа қиындық. Түнгі режимді қосатын батырма беттің басында, ал режим ең түбіндегі есеп тақталарына керек.

Props арқылы жеткізсең, `theme` мәні `App`, `Hall`, `Score` болып төмен түседі. `Hall` оны өзі қолданбайды, тек әрі қарай береді. Мұндай **қолдан қолға өткізу** (prop drilling) екі деңгейде зиянсыз. Ал бес деңгей болса, бір мәнді қосу үшін бес файлды өзгертесің.

:::live theme
@ height: 250
@ note: `createContext("light")` ішіндегі сөзді `"dark"` қылып, іске қос. Бет неге өзгермейді?
=== App.jsx
import { createContext, useContext, useState } from "react";
import "./style.css";

const ThemeContext = createContext("light");

export default function App() {
  const [theme, setTheme] = useState("light");

  return (
    <ThemeContext value={theme}>
      <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
        Режимді ауыстыру
      </button>
      <Hall />
    </ThemeContext>
  );
}

function Hall() {
  return (
    <section>
      <h2>Спорт залы</h2>
      <Score text="9 : 11" />
      <Score text="11 : 6" />
    </section>
  );
}

function Score({ text }) {
  const theme = useContext(ThemeContext);
  return <p className={`score ${theme}`}>{text}</p>;
}
=== style.css
.score { padding: 12px; border-radius: 10px; font-size: 24px; text-align: center; }
.light { background: #fbe7c6; color: #2b2320; }
.dark { background: #1f2a44; color: #f6efe2; }
:::

`Hall` ішінде `theme` деген сөз жоқ, бірақ тақталар режимді біледі. Мәнді **контекст** (context) жеткізді. Ол үш қадамнан тұрады:

1. `createContext("light")` контексті жасайды. Жақшадағы - жоғарыда жеткізуші болмаған кезде ғана алынатын мән.
2. `<ThemeContext value={theme}>` - **жеткізуші** (provider). Ол мәнді өз ішіндегі бүкіл бұтаққа таратады.
3. `useContext(ThemeContext)` мәнді оқиды. `theme` өзгерсе, React оқып тұрған компоненттерді өзі қайта салады.

:::note
React 18 және одан бұрынғы кодта жеткізуші `<ThemeContext.Provider value={theme}>` деп жазылады. Мағынасы бірдей. Жаңа кодта `.Provider` керек емес.
:::

:::predict nearest
@ q: Үш `Name` компоненті үш жерде тұр. Бетте олар қандай ретпен не шығарады?
=== App.jsx
import { createContext, useContext } from "react";

const TeamContext = createContext("командасыз");

function Name() {
  return <li>{useContext(TeamContext)}</li>;
}

export default function App() {
  return (
    <ul>
      <Name />
      <TeamContext value="Көк">
        <Name />
        <TeamContext value="Қызыл">
          <Name />
        </TeamContext>
      </TeamContext>
    </ul>
  );
}
=== options
* Көк, Көк, Қызыл
* командасыз, Көк, Көк
* Қызыл, Қызыл, Қызыл
*! командасыз, Көк, Қызыл
=== why
`useContext` ағаш бойымен жоғары қарап, ең жақын жеткізушіні табады. Бірінші `Name` үстінде жеткізуші жоқ, сондықтан `createContext` жақшасындағы сөз шықты. Үшіншісінің үстінде екі жеткізуші бар, жақыны - «Қызыл».
:::

## Тіл ауыстырғыш және өз хугің {#lang}

Контекст пен [өз хугіңді](week-46.html) қосса, бүкіл бетке тіл ауыстырғыш жасау бір файлға сыяды.

:::live lang
@ height: 200
@ note: `App` ішіндегі екі `LangProvider` сөзін `main` қылып өзгерт. Қате хабары не істеу керегін қалай айтты?
=== App.jsx
import { LangProvider, useLang } from "./lang.jsx";

export default function App() {
  return (
    <LangProvider>
      <Header />
      <Result home={11} guest={8} />
    </LangProvider>
  );
}

function Header() {
  const { t, lang, setLang } = useLang();
  return (
    <header>
      <h1>{t.title}</h1>
      <button onClick={() => setLang(lang === "kk" ? "en" : "kk")}>{t.other}</button>
    </header>
  );
}

function Result({ home, guest }) {
  const { t } = useLang();
  return <p>{t.final}: {home}:{guest}</p>;
}
=== lang.jsx
import { createContext, useContext, useState } from "react";

const words = {
  kk: { title: "Сынып біріншілігі", final: "Соңғы есеп", other: "English" },
  en: { title: "Class championship", final: "Final score", other: "Қазақша" },
};

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState("kk");
  return <LangContext value={{ lang, setLang, t: words[lang] }}>{children}</LangContext>;
}

export function useLang() {
  const value = useContext(LangContext);
  if (value === null) {
    throw new Error("useLang тек LangProvider ішінде жұмыс істейді");
  }
  return value;
}
:::

`lang.jsx` сыртқа екі-ақ нәрсе береді: жеткізуші компонент пен `useLang` хугі. Контекстің өзі файлдың ішінде қалады, сондықтан оны ешкім қате қолдана алмайды.

Контекст мәні - объект: ішінде қазіргі тіл, оны ауыстыратын функция және сол тілдің сөздері бар. Бастапқы мәні `null`. Компонент жеткізушінің сыртында қалса, хук мұны бірден байқап, түсінікті хабар береді.

:::note
Бет тілі ауысса, `<html>` тегіндегі `lang` атрибуты да ауысуы керек, әйтпесе экран оқу құралы ағылшынша сөзді қазақша оқиды. React ол тегті басқармайды, сондықтан `useEffect` ішінде `document.documentElement.lang = lang` деп жазасың. Мұны тапсырмада өзің істейсің.
:::

## Контекст қай кезде артық {#limits}

Контекст - тегін нәрсе емес. Мына мысалда әр компонент өзі салынған сайын консольге жазады.

:::live renders
@ view: both
@ height: 220
@ note: «Үлкейту» батырмасын бас. Алдымен төрт компоненттің бәрі салынған еді, енді қайсысы ғана қайталанды?
=== App.jsx
import { createContext, useContext, useState } from "react";

const SizeContext = createContext(16);

function SizeProvider({ children }) {
  const [size, setSize] = useState(16);
  return (
    <SizeContext value={size}>
      <button onClick={() => setSize(size + 4)}>Үлкейту</button>
      {children}
    </SizeContext>
  );
}

export default function App() {
  console.log("App салынды");
  return <SizeProvider><Page /></SizeProvider>;
}

function Page() {
  console.log("Page салынды");
  return <article><Story /><Footer /></article>;
}

function Story() {
  const size = useContext(SizeContext);
  console.log(`Story салынды: ${size} px`);
  return <p style={{ fontSize: size }}>Биыл жарысқа алты сынып қатысты.</p>;
}

function Footer() {
  console.log("Footer салынды");
  return <small>Мектеп газеті</small>;
}
:::

Мән өзгергенде оны `useContext` арқылы оқитын `Story` ғана қайта салынды. `Page` пен `Footer` орнында қалды, себебі олар `children` болып дайын күйінде келді.

Мұнда бір оқырман бар. Ал елу компонент оқитын мән әр перне басылған сайын өзгерсе, әр әріпте елуі де қайта салынады. Екінші құны - тәуелділік: `useContext` шақырған компонентті жеткізушісіз қолдана алмайсың.

| Жағдай | Не таңдайсың |
|---|---|
| Мән бір-екі деңгей төменге керек | props |
| Аралық компонент тек қоршап тұр | `children` |
| Мән көп жерге керек, бірақ сирек өзгереді: режим, тіл, кірген адамның аты | контекст |
| Бір оқиға бірнеше өрісті бірге өзгертеді | `useReducer` |
| Сондай күй көп компонентке керек | `useReducer` мен контекст бірге |

Соңғы жолдағы жұп былай жазылады: жеткізуші компонент `useReducer` шақырады да, контекст арқылы күй мен `dispatch` функциясын бірге береді.

```jsx
export function ShopProvider({ children }) {
  const [items, dispatch] = useReducer(shopReducer, []);
  return <ShopContext value={{ items, dispatch }}>{children}</ShopContext>;
}
```

:::warn
Бүкіл күйді бірден контекстке салу. Іздеу өрісіндегі мәтін бір компонентке ғана керек болса, ол сол компоненттің `useState`-інде тұрсын. Алдымен props пен `children` жеткілікті ме, соны қара. Мән шынымен көп жерге керек болғанда ғана контекстке көшір.
:::

:::task bus
@ level: 1
@ title: Автобустағы бос орын
=== text
Шағын автобуста 4 орын бар. Жүргізушінің экранында отырған адамның саны тұр. Батырмалар дайын, `reducer` функциясын аяқта:

- `"in"` әрекетінде бір адам мінеді. Бос орын қалмаса, сан өзгермейді;
- `"out"` әрекетінде бір адам түседі. Сан 0-ден төмен түспейді;
- `"last"` әрекетінде соңғы аялдама келді, автобус толық босайды.
=== start App.jsx
import { useReducer } from "react";

const SEATS = 4;

function reducer(count, action) {
  switch (action.type) {
    case "in":
      return count + 1;
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}

export default function App() {
  const [count, dispatch] = useReducer(reducer, 0);

  return (
    <main>
      <h1>14-маршрут</h1>
      <p id="count">{count} / {SEATS}</p>
      <button onClick={() => dispatch({ type: "in" })}>Мінді</button>
      <button onClick={() => dispatch({ type: "out" })}>Түсті</button>
      <button onClick={() => dispatch({ type: "last" })}>Соңғы аялдама</button>
    </main>
  );
}
=== ref App.jsx
import { useReducer } from "react";

const SEATS = 4;

function reducer(count, action) {
  switch (action.type) {
    case "in":
      return Math.min(count + 1, SEATS);
    case "out":
      return Math.max(count - 1, 0);
    case "last":
      return 0;
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}

export default function App() {
  const [count, dispatch] = useReducer(reducer, 0);

  return (
    <main>
      <h1>14-маршрут</h1>
      <p id="count">{count} / {SEATS}</p>
      <button onClick={() => dispatch({ type: "in" })}>Мінді</button>
      <button onClick={() => dispatch({ type: "out" })}>Түсті</button>
      <button onClick={() => dispatch({ type: "last" })}>Соңғы аялдама</button>
    </main>
  );
}
=== tests
- «Мінді» екі рет басылса, 2 адам болады :: const [plus] = $$("button");
  await click(plus);
  await click(plus);
  return text($("#count")) === "2 / 4" || `Қазір «${text($("#count"))}» тұр`
- Төрт орын толған соң сан өспейді :: const [plus] = $$("button");
  for (let i = 0; i < 6; i++) await click(plus);
  return text($("#count")) === "4 / 4" || `Алты рет басылды, экранда «${text($("#count"))}» тұр`
- «Түсті» басылса, сан бірге кемиді :: const [plus, minus] = $$("button");
  for (let i = 0; i < 3; i++) await click(plus);
  await click(minus);
  if (!$("#count")) return "Бет құлап қалды: консольдегі қатені оқы";
  return text($("#count")) === "2 / 4" || `Үшеу мініп, біреуі түсті, экранда «${text($("#count"))}» тұр`
- Бос автобустан адам түспейді :: const [plus, minus] = $$("button");
  await click(minus);
  await click(minus);
  if (!$("#count")) return "Бет құлап қалды: консольдегі қатені оқы";
  await click(plus);
  return text($("#count")) === "1 / 4" || `Екі рет «Түсті», бір рет «Мінді» басылды, экранда «${text($("#count"))}» тұр`
- «Соңғы аялдама» автобусты босатады :: const [plus, , last] = $$("button");
  await click(plus);
  await click(plus);
  await click(last);
  if (!$("#count")) return "Бет құлап қалды: консольдегі қатені оқы";
  return text($("#count")) === "0 / 4" || `Экранда «${text($("#count"))}» тұр`
=== hints
- Мұнда күй - объект емес, бір сан. Әр тармақ жаңа санды қайтарса болды.
- Екі жаңа `case` керек: `"out"` және `"last"`. Шектеуді үштік оператормен де, `Math.min` пен `Math.max` арқылы да жазуға болады.
- `"in"` тармағы мынадай болады: `return Math.min(count + 1, SEATS);`. `"out"` тармағында `Math.max` пен 0 тұрады.
=== after
Батырманың өңдеушісі шектеу туралы білмейді. Ертең экранға «Екі адам мінді» деген батырма қосылса да, ереже сол бір жерде тұрады.
:::

:::task weather
@ level: 1
@ title: Метеостанция жазбасы
=== text
Мектептің метеостанциясы күнделікті температураны тізімге жазады. Кезекші қате сан терсе, соңғысын алып тастай алады. Тізімнің күйін басқаратын `reducer(temps, action)` функциясын аяқта:

- `{ type: "add", value: -12 }` мәнді тізімнің соңына қосады;
- `{ type: "undo" }` соңғы мәнді алып тастайды;
- `{ type: "clear" }` бос тізім қайтарады.

Берілген `temps` массивін өзгертпе, әр жолы жаңасын қайтар. Жазба дұрыс ойнатылса, консольде `[-12, -7]` шығады.
=== start script.js
function reducer(temps, action) {
  switch (action.type) {
    case "add":
      return temps;
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}

const journal = [
  { type: "add", value: -12 },
  { type: "add", value: 70 },
  { type: "undo" },
  { type: "add", value: -7 },
];

console.log(journal.reduce(reducer, []));
=== ref script.js
function reducer(temps, action) {
  switch (action.type) {
    case "add":
      return [...temps, action.value];
    case "undo":
      return temps.slice(0, -1);
    case "clear":
      return [];
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}

const journal = [
  { type: "add", value: -12 },
  { type: "add", value: 70 },
  { type: "undo" },
  { type: "add", value: -7 },
];

console.log(journal.reduce(reducer, []));
=== tests
- `"add"` мәнді тізімнің соңына қосады :: const got = reducer([-3, 5], { type: "add", value: 8 });
  return eq(got, [-3, 5, 8]) || `[-3, 5] тізіміне 8 қосылғанда шыққаны: ${JSON.stringify(got)}`
- `"undo"` соңғы мәнді алып тастайды :: const got = reducer([-3, 5, 8], { type: "undo" });
  return eq(got, [-3, 5]) || `[-3, 5, 8] тізімінен шыққаны: ${JSON.stringify(got)}`
- Бос тізімде `"undo"` қате бермейді :: eq(reducer([], { type: "undo" }), [])
- `"clear"` бос тізім қайтарады :: eq(reducer([-3, 5], { type: "clear" }), [])
- Берілген массив өзгермейді :: const given = [4, 6];
  for (const action of [{ type: "add", value: 1 }, { type: "undo" }, { type: "clear" }]) {
  if (reducer(given, action) === given) return `"${action.type}" сол массивтің өзін қайтарды, жаңасы керек`;
  if (!eq(given, [4, 6])) return `"${action.type}" берілген массивті өзгертіп қойды. push, pop, splice орнына ... пен slice қолдан`;
  }
  return true;
- Жазба ойнатылса, `[-12, -7]` шығады :: eq([{ type: "add", value: -12 }, { type: "add", value: 70 }, { type: "undo" }, { type: "add", value: -7 }].reduce(reducer, []), [-12, -7])
=== hints
- Массивті өзгертпей көшірудің екі құралын білесің: `...` пен `slice`. `push` пен `pop` берілген массивтің өзін өзгертеді.
- `"add"` тармағы жаңа массив қайтарады: ескі мәндер, соңында `action.value`. `"undo"` үшін `slice(0, -1)` соңғысынан басқасының бәрін береді.
- Екі жолы мынадай: `return [...temps, action.value];` және `return temps.slice(0, -1);`.
=== after
Мұнда React мүлде жоқ, бірақ функция `useReducer(reducer, [])` ішіне сол күйі қойылады. Ережені осылай бөлек жазып, бөлек тексерген ыңғайлы.
:::

:::task cleanup
@ level: 2
@ type: fix
@ title: Сенбілік тізімі қозғалмайды
=== text
Аула сенбілігінің беті ашылады, бірақ батырмалар мен құсбелгілер ештеңе өзгертпейді. Консоль үндемейді. `reducer` ішінде үш қате бар, соларды түзет.

Дұрысталған бетте:

- құсбелгі басылса, қойылады, қайта басылса, алынады, ал `#done` мәтіні де ауысады, мысалы «Бітті: 1 / 3»;
- «Жұмыс қосу» тізімнің соңына жаңа жұмыс қосады;
- «Біткенін алып тастау» белгіленген жұмыстарды өшіреді.
=== start App.jsx
import { useReducer } from "react";

const start = [
  { id: 1, title: "Жапырақ жинау", done: false },
  { id: 2, title: "Орындықтарды сырлау", done: false },
  { id: 3, title: "Көшет суару", done: false },
];

function reducer(jobs, action) {
  switch (action.type) {
    case "toggle": {
      const job = jobs.find((item) => item.id === action.id);
      job.done = !job.done;
      return jobs;
    }
    case "add":
      jobs.push({ id: action.id, title: action.title, done: false });
      return jobs;
    case "clear":
      jobs.filter((job) => !job.done);
    default:
      return jobs;
  }
}

export default function App() {
  const [jobs, dispatch] = useReducer(reducer, start);
  const done = jobs.filter((job) => job.done).length;

  function addJob() {
    dispatch({ type: "add", id: Date.now(), title: "Қоқыс шығару" });
  }

  return (
    <main>
      <h1>Аула сенбілігі</h1>
      <ul>
        {jobs.map((job) => (
          <li key={job.id}>
            <label>
              <input
                type="checkbox"
                checked={job.done}
                onChange={() => dispatch({ type: "toggle", id: job.id })}
              />
              {job.title}
            </label>
          </li>
        ))}
      </ul>
      <p id="done">Бітті: {done} / {jobs.length}</p>
      <button onClick={addJob}>Жұмыс қосу</button>
      <button onClick={() => dispatch({ type: "clear" })}>Біткенін алып тастау</button>
    </main>
  );
}
=== ref App.jsx
import { useReducer } from "react";

const start = [
  { id: 1, title: "Жапырақ жинау", done: false },
  { id: 2, title: "Орындықтарды сырлау", done: false },
  { id: 3, title: "Көшет суару", done: false },
];

function reducer(jobs, action) {
  switch (action.type) {
    case "toggle":
      return jobs.map((job) => (job.id === action.id ? { ...job, done: !job.done } : job));
    case "add":
      return [...jobs, { id: action.id, title: action.title, done: false }];
    case "clear":
      return jobs.filter((job) => !job.done);
    default:
      return jobs;
  }
}

export default function App() {
  const [jobs, dispatch] = useReducer(reducer, start);
  const done = jobs.filter((job) => job.done).length;

  function addJob() {
    dispatch({ type: "add", id: Date.now(), title: "Қоқыс шығару" });
  }

  return (
    <main>
      <h1>Аула сенбілігі</h1>
      <ul>
        {jobs.map((job) => (
          <li key={job.id}>
            <label>
              <input
                type="checkbox"
                checked={job.done}
                onChange={() => dispatch({ type: "toggle", id: job.id })}
              />
              {job.title}
            </label>
          </li>
        ))}
      </ul>
      <p id="done">Бітті: {done} / {jobs.length}</p>
      <button onClick={addJob}>Жұмыс қосу</button>
      <button onClick={() => dispatch({ type: "clear" })}>Біткенін алып тастау</button>
    </main>
  );
}
=== tests
- Құсбелгі қойылады, санауыш өседі :: await click($$("input")[1]);
  if (!$$("input")[1].checked) return "Құсбелгі басылды, бірақ экранда қойылмады. Reducer сол массивтің өзін қайтарып тұрған жоқ па?";
  return text($("#done")) === "Бітті: 1 / 3" || `Санауышта «${text($("#done"))}» тұр`
- Құсбелгі қайта басылса, алынады :: await click($$("input")[1]);
  await click($$("input")[1]);
  return (!$$("input")[1].checked && text($("#done")) === "Бітті: 0 / 3") || `Екі рет басылды, санауышта «${text($("#done"))}» тұр`
- Басқа жұмыстар өзгермейді :: await click($$("input")[2]);
  return eq($$("input").map((x) => x.checked), [false, false, true]) || "Тек басылған жұмыс белгіленуі керек"
- «Жұмыс қосу» тізімнің соңына қосады :: await click($$("button")[0]);
  const rows = $$("li").map(text);
  return (rows.length === 4 && rows[3] === "Қоқыс шығару") || `Тізімде ${rows.length} жұмыс бар, төртеу болуы керек`
- «Біткенін алып тастау» белгіленгенін өшіреді :: await click($$("input")[0]);
  await click($$("button")[1]);
  const rows = $$("li").map(text);
  return eq(rows, ["Орындықтарды сырлау", "Көшет суару"]) || `Қалғаны: ${rows.join(", ")}`
=== hints
- React ескі күй мен жаңасын салыстырады. Екеуі бір массив болса, бет қайта салынбайды. Қай тармақтар `jobs` массивінің өзін қайтарып тұр?
- `"toggle"` үшін `map` пен `{ ...job, done: !job.done }`, `"add"` үшін `[...jobs, жаңасы]` керек. `"clear"` тармағында `filter` нәтижесі ешқайда берілмей тұр.
- `"toggle"` тармағы: `return jobs.map((job) => (job.id === action.id ? { ...job, done: !job.done } : job));`. `"clear"` тармағына `return` қос.
=== after
Үшінші қатеде `filter` дұрыс массив жасаған, бірақ `return` жоқ болған соң, код келесі тармаққа өтіп, ескі `jobs` массивін қайтарды. `switch` ішінде әр `case` не `return`, не `break` арқылы бітуі керек.
:::

:::task card
@ level: 2
@ title: Асхана картасы
=== text
Дананың асхана картасында 900 теңге бар. Бет жұмыс істейді, бірақ үш `useState` бір-бірімен келіспейді: картаға ақша салынғанда ескі ескерту өшпей қалады.

Үшеуінің орнына бір `useReducer` қолдан. Бастапқы күйі: `{ balance: 900, error: "", history: [] }`. Ережесі:

- тағам алынғанда ақша жетсе, баланс азаяды, тағамның аты `history` соңына қосылады, `error` босайды;
- ақша жетпесе, баланс пен тарих өзгермейді, ал `error` қанша жетпейтінін айтады: «150 теңге жетпейді»;
- карта толтырылғанда баланс 1000-ға өседі, `error` босайды, тарих өзгермейді.

Беттің элементтері мен мәтіндері сол күйі қалсын.
=== start App.jsx
import { useState } from "react";

const menu = [
  { title: "Сорпа", price: 450 },
  { title: "Самса", price: 300 },
  { title: "Шай", price: 100 },
];

export default function App() {
  const [balance, setBalance] = useState(900);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  function buy(dish) {
    if (dish.price > balance) {
      setError(`${dish.price - balance} теңге жетпейді`);
      return;
    }
    setBalance(balance - dish.price);
    setHistory([...history, dish.title]);
  }

  function fill() {
    setBalance(balance + 1000);
  }

  return (
    <main>
      <h1>Асхана картасы</h1>
      <p id="balance">{balance} теңге</p>
      {error && <p role="alert">{error}</p>}
      {menu.map((dish) => (
        <button key={dish.title} onClick={() => buy(dish)}>
          {dish.title}, {dish.price}
        </button>
      ))}
      <button onClick={fill}>1000 теңге салу</button>
      <p id="history">Алынғаны: {history.join(", ") || "әзірге жоқ"}</p>
    </main>
  );
}
=== ref App.jsx
import { useReducer } from "react";

const menu = [
  { title: "Сорпа", price: 450 },
  { title: "Самса", price: 300 },
  { title: "Шай", price: 100 },
];

const start = { balance: 900, error: "", history: [] };

function reducer(card, action) {
  switch (action.type) {
    case "buy": {
      const { title, price } = action.dish;
      if (price > card.balance) {
        return { ...card, error: `${price - card.balance} теңге жетпейді` };
      }
      return {
        balance: card.balance - price,
        error: "",
        history: [...card.history, title],
      };
    }
    case "fill":
      return { ...card, balance: card.balance + action.sum, error: "" };
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}

export default function App() {
  const [card, dispatch] = useReducer(reducer, start);

  return (
    <main>
      <h1>Асхана картасы</h1>
      <p id="balance">{card.balance} теңге</p>
      {card.error && <p role="alert">{card.error}</p>}
      {menu.map((dish) => (
        <button key={dish.title} onClick={() => dispatch({ type: "buy", dish })}>
          {dish.title}, {dish.price}
        </button>
      ))}
      <button onClick={() => dispatch({ type: "fill", sum: 1000 })}>1000 теңге салу</button>
      <p id="history">Алынғаны: {card.history.join(", ") || "әзірге жоқ"}</p>
    </main>
  );
}
=== tests
- Күйді `useReducer` басқарады, `useState` қалмаған :: (uses(/\buseReducer\s*\(/) && !uses(/\buseState\b/)) || "useReducer шақырып, үш useState жолын алып таста"
- Сорпа мен шай алынса, 350 теңге қалады :: const b = (t) => $$("button").find((x) => text(x).startsWith(t));
  await click(b("Сорпа"));
  await click(b("Шай"));
  if (text($("#balance")) !== "350 теңге") return `Баланста «${text($("#balance"))}» тұр`;
  return text($("#history")) === "Алынғаны: Сорпа, Шай" || `Тарихта «${text($("#history"))}» тұр`
- Ақша жетпесе, баланс пен тарих өзгермейді, ескерту шығады :: const b = (t) => $$("button").find((x) => text(x).startsWith(t));
  await click(b("Сорпа"));
  await click(b("Самса"));
  await click(b("Самса"));
  if (!$("[role=alert]")) return "150 теңге қалғанда 300 теңгелік самса сұралды, ескерту шықпады";
  if (text($("[role=alert]")) !== "150 теңге жетпейді") return `Ескертуде «${text($("[role=alert]"))}» тұр, «150 теңге жетпейді» болуы керек`;
  return (text($("#balance")) === "150 теңге" && text($("#history")) === "Алынғаны: Сорпа, Самса") || "Ақша жетпегенде баланс пен тарих сол күйі қалуы керек"
- Карта толтырылса, ескерту жоғалады :: const b = (t) => $$("button").find((x) => text(x).startsWith(t));
  await click(b("Сорпа"));
  await click(b("Сорпа"));
  await click(b("Шай"));
  await click(b("1000"));
  if (text($("#balance")) !== "1000 теңге") return `Баланста «${text($("#balance"))}» тұр, 1000 теңге болуы керек`;
  return !$("[role=alert]") || "Ескі ескерту әлі тұр: толтырғанда error босауы керек"
- Арзанырақ тағам алынса да, ескерту жоғалады :: const b = (t) => $$("button").find((x) => text(x).startsWith(t));
  await click(b("Сорпа"));
  await click(b("Самса"));
  await click(b("Самса"));
  await click(b("Шай"));
  return (!$("[role=alert]") && text($("#balance")) === "50 теңге") || "Сәтті сатып алудан кейін error бос болуы керек"
=== hints
- Алдымен бетте қандай оқиғалар болатынын сана: тағам алынды және карта толтырылды. Демек екі әрекет керек.
- `buy` мен `fill` ішіндегі шарт пен есепті reducer-ге көшір. Әр тармақ үш өрісі бар тұтас объект қайтарады, өзгермегенін `...card` береді.
- Ақша жетпейтін тармақ: `return { ...card, error: … };`. Батырма болса, `onClick={() => dispatch({ type: "buy", dish })}` деп жазылады.
=== after
Ескерту енді ұмытылып қалмайды: әр тармақ `error` өрісінің не болатынын айтып тұр. Бірге өзгеретін мәндер бір объектіде тұрса, олардың арасындағы келіспеушілік бірден көрінеді.
:::

:::task night
@ level: 2
@ title: Түнгі автобекет
=== text
Автобекеттің экраны түнде күңгірт болуы керек. Режим `App` ішінде сақталады, ал ол `Bus` карточкаларына керек. Арасындағы `Board.jsx` файлын өзгертуге болмайды, сондықтан мәнді контекст жеткізсін:

- `theme.js` ішінде `ThemeContext` жасап, экспортта;
- `App.jsx` оны бүкіл бетке таратсын;
- `Bus.jsx` режимді контекстен оқып, `<li>` элементіне `bus` класымен бірге `day` не `night` класын берсін.

Бет ашылғанда режим `day`, батырма оны ауыстырып тұрады.
=== start App.jsx
import { useState } from "react";
import Board from "./Board.jsx";
import "./style.css";

export default function App() {
  const [theme, setTheme] = useState("day");

  return (
    <main>
      <button onClick={() => setTheme(theme === "day" ? "night" : "day")}>
        Режимді ауыстыру
      </button>
      <Board />
    </main>
  );
}
=== start theme.js
import { createContext } from "react";
=== start Bus.jsx
export default function Bus({ to, time }) {
  return <li className="bus">{time}, {to}</li>;
}
=== ro Board.jsx
import Bus from "./Bus.jsx";

export default function Board() {
  return (
    <section>
      <h1>Кететін автобустар</h1>
      <ul>
        <Bus to="Қордай" time="21:15" />
        <Bus to="Шу" time="22:40" />
        <Bus to="Мерке" time="23:05" />
      </ul>
    </section>
  );
}
=== ro style.css
ul { list-style: none; padding: 0; }
.bus { margin: 8px 0; padding: 12px 16px; border-radius: 10px; }
.day { background: #fbe7c6; color: #2b2320; }
.night { background: #16202e; color: #f4d58d; }
=== ref App.jsx
import { useState } from "react";
import Board from "./Board.jsx";
import { ThemeContext } from "./theme.js";
import "./style.css";

export default function App() {
  const [theme, setTheme] = useState("day");

  return (
    <ThemeContext value={theme}>
      <main>
        <button onClick={() => setTheme(theme === "day" ? "night" : "day")}>
          Режимді ауыстыру
        </button>
        <Board />
      </main>
    </ThemeContext>
  );
}
=== ref theme.js
import { createContext } from "react";

export const ThemeContext = createContext("day");
=== ref Bus.jsx
import { useContext } from "react";
import { ThemeContext } from "./theme.js";

export default function Bus({ to, time }) {
  const theme = useContext(ThemeContext);
  return <li className={`bus ${theme}`}>{time}, {to}</li>;
}
=== tests
- Бет ашылғанда үш карточкада да `day` класы бар :: ($$(".bus").length === 3 && $$(".bus.day").length === 3) || `Карточка саны: ${$$(".bus").length}, day класы барлары: ${$$(".bus.day").length}`
- Батырма басылса, үшеуі де `night` болады :: await click($("button"));
  if ($$(".bus.night").length === 3 && $$(".day").length === 0) return true;
  return $$(".bus.night").length === 0 ? "Карточкалар түнгі режимге өтпеді. App ішінде жеткізуші бар ма, оның value мәні theme айнымалысы ма?" : "night қосылғанда day класы алынуы керек"
- Екінші рет басылса, `day` қайтып келеді :: await click($("button"));
  await click($("button"));
  return $$(".bus.day").length === 3 || "Екі рет басылған соң күндізгі режим болуы керек"
- `bus` класы мен рейс мәтіні сақталған :: eq($$(".bus").map(text), ["21:15, Қордай", "22:40, Шу", "23:05, Мерке"])
- Режим контекст арқылы оқылады :: (/createContext\s*\(/.test(src("theme.js")) && /\b(useContext|use)\s*\(/.test(src("Bus.jsx"))) || "theme.js ішінде createContext, Bus.jsx ішінде useContext болуы керек"
=== hints
- Үш қадамды еске түсір: жасау, тарату, оқу. Әрқайсысы бөлек файлда тұрады.
- `theme.js` ішінде `export const ThemeContext = createContext("day");` жаз. Оны `App.jsx` та, `Bus.jsx` та `import { ThemeContext } from "./theme.js"` арқылы алады.
- `App` қайтаратын JSX сыртынан `<ThemeContext value={theme}>` және `</ThemeContext>` тегімен қоршалады. `Bus` ішінде `const theme = useContext(ThemeContext);` тұрады.
=== after
Контексті бөлек файлға шығарғанымыз тегін емес. Ол `App.jsx` ішінде тұрса, `App` пен `Bus` бірін-бірі импорттап, тұйық шеңбер пайда болар еді.
:::

:::task ticket
@ level: 2
@ title: Екі тілді билет
=== text
Бекеттің билеті екі тілде көрсетіледі. Сөздер `words` объектісінде дайын, ал `lang.jsx` ішіндегі жеткізуші мен хук бос. Оларды аяқта:

- `LangProvider` тілді күйде сақтайды, бастапқысы `"kk"`, және `children` ішіне контекст арқылы таратады;
- `useLang()` үш өрісі бар объект қайтарады: `lang`, `setLang` және сол тілдің сөздері `t`;
- тіл ауысқан сайын `<html>` тегінің `lang` атрибуты да ауысады: `document.documentElement.lang`.

`App.jsx` дайын, оны өзгертпейсің.
=== start lang.jsx
import { createContext, useContext, useEffect, useState } from "react";

const words = {
  kk: { title: "Автобус билеті", seat: "Орын", gate: "Шығу есігі", other: "English" },
  en: { title: "Bus ticket", seat: "Seat", gate: "Gate", other: "Қазақша" },
};

export function LangProvider({ children }) {
  return children;
}

export function useLang() {
  return { lang: "kk", setLang() {}, t: words.kk };
}
=== ro App.jsx
import { LangProvider, useLang } from "./lang.jsx";

export default function App() {
  return (
    <LangProvider>
      <Ticket seat={27} gate="Б" />
    </LangProvider>
  );
}

function Ticket({ seat, gate }) {
  const { t } = useLang();
  return (
    <article>
      <h1>{t.title}</h1>
      <p id="seat">{t.seat}: {seat}</p>
      <p id="gate">{t.gate}: {gate}</p>
      <LangButton />
    </article>
  );
}

function LangButton() {
  const { t, lang, setLang } = useLang();
  return <button onClick={() => setLang(lang === "kk" ? "en" : "kk")}>{t.other}</button>;
}
=== ref lang.jsx
import { createContext, useContext, useEffect, useState } from "react";

const words = {
  kk: { title: "Автобус билеті", seat: "Орын", gate: "Шығу есігі", other: "English" },
  en: { title: "Bus ticket", seat: "Seat", gate: "Gate", other: "Қазақша" },
};

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState("kk");

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <LangContext value={{ lang, setLang, t: words[lang] }}>{children}</LangContext>;
}

export function useLang() {
  const value = useContext(LangContext);
  if (value === null) {
    throw new Error("useLang тек LangProvider ішінде жұмыс істейді");
  }
  return value;
}
=== tests
- Билет қазақша ашылады :: (text($("h1")) === "Автобус билеті" && text($("#seat")) === "Орын: 27") || `Тақырыпта «${text($("h1"))}» тұр`
- Батырма бүкіл билетті ағылшыншаға ауыстырады :: await click($("button"));
  if (text($("h1")) !== "Bus ticket") return `Тақырыпта «${text($("h1"))}» тұр, «Bus ticket» болуы керек`;
  return (text($("#seat")) === "Seat: 27" && text($("#gate")) === "Gate: Б") || "Орын мен есік жолдары ауыспай қалды"
- Екінші рет басылса, қазақшаға қайтады :: await click($("button"));
  await click($("button"));
  return (text($("h1")) === "Автобус билеті" && text($("button")) === "English") || `Тақырыпта «${text($("h1"))}» тұр`
- `<html>` тегінің `lang` атрибуты тілмен бірге ауысады :: await click($("button"));
  await tick();
  if (document.documentElement.lang !== "en") return `Бет ағылшынша, ал lang атрибутында «${document.documentElement.lang}» тұр`;
  await click($("button"));
  await tick();
  return document.documentElement.lang === "kk" || "Қазақшаға қайтқанда lang мәні де kk болуы керек"
- Тіл контекст арқылы таратылады :: (/createContext\s*\(/.test(src("lang.jsx")) && /\b(useContext|use)\s*\(/.test(src("lang.jsx"))) || "createContext пен useContext екеуі де керек"
=== hints
- Сабақтағы `lang.jsx` файлын еске түсір. Мұнда да сол екі бөлік: жеткізуші компонент пен хук. Жаңасы - бір `useEffect`.
- Файлдың басында контекст жаса. `LangProvider` ішінде `useState("kk")` тұрады, ал қайтаратыны - `value` атрибуты бар жеткізуші. `useLang` сол контексті оқиды.
- `value={{ lang, setLang, t: words[lang] }}` деп бер. Эффект мынадай: `useEffect(() => { document.documentElement.lang = lang; }, [lang]);`.
=== after
`App.jsx` тілдің қайда сақталатынын білмейді, тек `useLang()` шақырады. Ертең тілді `localStorage` ішіне сақтағың келсе, бір `lang.jsx` файлын ғана өзгертесің.
:::

:::task units
@ level: 3
@ type: fix
@ title: Фаренгейтке ауыспайтын болжам
=== text
Ауа райы бетіндегі батырма Цельсий мен Фаренгейтті ауыстыруы керек, бірақ әр блок өз бетінше тұр: біреуі үнемі Фаренгейтпен, екіншісі үнемі Цельсиймен көрсетеді. Екі қатені тап.

Дұрыс бетте алдымен «Қазір: -5 °C» пен «Ертең: 10 °C» тұрады. Батырма басылса, екеуі де ауысады: «Қазір: 23 °F», «Ертең: 50 °F». Тағы басылса, Цельсий қайтады.

Есептеу формуласы дұрыс, оған тиме.
=== start App.jsx
import { useState } from "react";
import { UnitContext } from "./unit.js";
import Now from "./Now.jsx";
import Tomorrow from "./Tomorrow.jsx";

export default function App() {
  const [unit, setUnit] = useState("C");

  return (
    <main>
      <UnitContext value={{ unit }}>
        <button onClick={() => setUnit(unit === "C" ? "F" : "C")}>Өлшем бірлігі</button>
        <Now temp={-5} />
      </UnitContext>
      <Tomorrow temp={10} />
    </main>
  );
}
=== ro unit.js
import { createContext } from "react";

export const UnitContext = createContext({ unit: "C" });

export function show(temp, unit) {
  return unit === "C" ? `${temp} °C` : `${(temp * 9) / 5 + 32} °F`;
}
=== start Now.jsx
import { useContext } from "react";
import { UnitContext, show } from "./unit.js";

export default function Now({ temp }) {
  const unit = useContext(UnitContext);
  return <p id="now">Қазір: {show(temp, unit)}</p>;
}
=== start Tomorrow.jsx
import { useContext } from "react";
import { UnitContext, show } from "./unit.js";

export default function Tomorrow({ temp }) {
  const { unit } = useContext(UnitContext);
  return <p id="tomorrow">Ертең: {show(temp, unit)}</p>;
}
=== ref App.jsx
import { useState } from "react";
import { UnitContext } from "./unit.js";
import Now from "./Now.jsx";
import Tomorrow from "./Tomorrow.jsx";

export default function App() {
  const [unit, setUnit] = useState("C");

  return (
    <main>
      <UnitContext value={{ unit }}>
        <button onClick={() => setUnit(unit === "C" ? "F" : "C")}>Өлшем бірлігі</button>
        <Now temp={-5} />
        <Tomorrow temp={10} />
      </UnitContext>
    </main>
  );
}
=== ref Now.jsx
import { useContext } from "react";
import { UnitContext, show } from "./unit.js";

export default function Now({ temp }) {
  const { unit } = useContext(UnitContext);
  return <p id="now">Қазір: {show(temp, unit)}</p>;
}
=== tests
- Бет ашылғанда екеуі де Цельсиймен тұр :: (text($("#now")) === "Қазір: -5 °C" && text($("#tomorrow")) === "Ертең: 10 °C") || `Қазір: «${text($("#now"))}», «${text($("#tomorrow"))}»`
- Батырма басылса, екеуі де Фаренгейтке ауысады :: await click($("button"));
  if (text($("#tomorrow")) === "Ертең: 10 °C") return "«Ертең» блогы ауыспады. Ол жеткізушінің ішінде тұр ма?";
  return (text($("#now")) === "Қазір: 23 °F" && text($("#tomorrow")) === "Ертең: 50 °F") || `Қазір: «${text($("#now"))}», «${text($("#tomorrow"))}»`
- Тағы басылса, Цельсий қайтады :: await click($("button"));
  await click($("button"));
  return (text($("#now")) === "Қазір: -5 °C" && text($("#tomorrow")) === "Ертең: 10 °C") || `Қазір: «${text($("#now"))}», «${text($("#tomorrow"))}»`
=== hints
- Екі блокты бөлек қара. «Қазір» блогы контекстен не алып тұр: мәтін бе, әлде объект пе? «Ертең» блогының үстінде жеткізуші бар ма?
- `value={{ unit }}` объект береді. Оны оқитын жерде өрісін бөліп алу керек. Ал жеткізушінің сыртындағы компонент `createContext` жақшасындағы мәнді алады.
- `Now.jsx` ішінде `const { unit } = useContext(UnitContext);` деп жаз, `<Tomorrow temp={10} />` жолын `</UnitContext>` тегінің алдына көшір.
=== after
Екі қатеде де консоль үнсіз. Бірінші компонент объектіні `"C"` мәтінімен салыстырды, екіншісі бастапқы мәнді оқып отырды. Контекстен оғаш мән келсе, екі нәрсені тексер: жеткізуші не береді және компонент оның ішінде ме.
:::

:::task shop
@ level: 3
@ title: Ауыл дүкенінің себеті
=== text
Дүкен бетінде тауар тізімі мен себет екі бөлек компонент, ал дерегі ортақ. `shop.jsx` файлын аяқта, қалған файлдар дайын.

`shopReducer(items, action)` себеттегі тауарлардың массивін басқарады, әр элементі - `{ id, name, price, count }`:

- `{ type: "add", product }` тауарды `count: 1` мәнімен қосады. Ол себетте бар болса, екінші жол шықпайды, `count` бірге өседі;
- `{ type: "less", id }` санын бірге азайтады, соңғысы болса, тауар себеттен шығады;
- `{ type: "clear" }` себетті босатады.

`ShopProvider` сол күй мен `dispatch` функциясын контекст арқылы таратады, `useShop()` оны `{ items, dispatch }` түрінде қайтарады. Себет өзгерген сайын `localStorage` ішіндегі `sebet` кілтіне JSON болып сақталсын.
=== start shop.jsx
import { createContext, useContext, useEffect, useReducer } from "react";

export function shopReducer(items, action) {
  return items;
}

export function ShopProvider({ children }) {
  return children;
}

export function useShop() {
  return { items: [], dispatch() {} };
}
=== ro App.jsx
import { ShopProvider } from "./shop.jsx";
import Goods from "./Goods.jsx";
import Basket from "./Basket.jsx";
import "./style.css";

export default function App() {
  return (
    <ShopProvider>
      <h1>Ауыл дүкені</h1>
      <Goods />
      <Basket />
    </ShopProvider>
  );
}
=== ro Goods.jsx
import { useShop } from "./shop.jsx";

const goods = [
  { id: "nan", name: "Нан", price: 180 },
  { id: "airan", name: "Айран", price: 420 },
  { id: "bal", name: "Бал", price: 2600 },
];

export default function Goods() {
  const { dispatch } = useShop();
  return (
    <div className="goods">
      {goods.map((product) => (
        <button key={product.id} onClick={() => dispatch({ type: "add", product })}>
          {product.name}, {product.price}
        </button>
      ))}
    </div>
  );
}
=== ro Basket.jsx
import { useShop } from "./shop.jsx";

export default function Basket() {
  const { items, dispatch } = useShop();
  const total = items.reduce((sum, item) => sum + item.price * item.count, 0);

  if (items.length === 0) return <p id="empty">Себет бос</p>;

  return (
    <section className="basket">
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <span>{item.name} × {item.count}</span>
            <button
              aria-label={`${item.name}: біреуін алып тастау`}
              onClick={() => dispatch({ type: "less", id: item.id })}
            >
              −
            </button>
          </li>
        ))}
      </ul>
      <p id="total">Барлығы: {total} теңге</p>
      <button id="clear" onClick={() => dispatch({ type: "clear" })}>Себетті босату</button>
    </section>
  );
}
=== ro style.css
.goods { display: flex; flex-wrap: wrap; gap: 8px; }
button { min-height: 44px; min-width: 44px; padding: 8px 14px; font: inherit; }
.basket ul { padding: 0; list-style: none; }
.basket li { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; }
#total { font-weight: 700; }
=== ref shop.jsx
import { createContext, useContext, useEffect, useReducer } from "react";

export function shopReducer(items, action) {
  switch (action.type) {
    case "add": {
      const { product } = action;
      if (items.some((item) => item.id === product.id)) {
        return items.map((item) =>
          item.id === product.id ? { ...item, count: item.count + 1 } : item,
        );
      }
      return [...items, { ...product, count: 1 }];
    }
    case "less":
      return items
        .map((item) => (item.id === action.id ? { ...item, count: item.count - 1 } : item))
        .filter((item) => item.count > 0);
    case "clear":
      return [];
    default:
      throw new Error(`Белгісіз әрекет: ${action.type}`);
  }
}

const ShopContext = createContext(null);

export function ShopProvider({ children }) {
  const [items, dispatch] = useReducer(shopReducer, []);

  useEffect(() => {
    localStorage.setItem("sebet", JSON.stringify(items));
  }, [items]);

  return <ShopContext value={{ items, dispatch }}>{children}</ShopContext>;
}

export function useShop() {
  const value = useContext(ShopContext);
  if (value === null) {
    throw new Error("useShop тек ShopProvider ішінде жұмыс істейді");
  }
  return value;
}
=== tests
- Нан мен айран қосылса, себетте екі жол мен дұрыс қосынды тұрады :: const b = (t) => $$(".goods button").find((x) => text(x).startsWith(t));
  await click(b("Нан"));
  await click(b("Айран"));
  if ($$(".basket li").length !== 2) return `Себеттегі жол саны: ${$$(".basket li").length}, екеу болуы керек`;
  return text($("#total")) === "Барлығы: 600 теңге" || `Қосындыда «${text($("#total"))}» тұр`
- Бір тауар екі рет қосылса, жол біреу, саны екеу :: const b = (t) => $$(".goods button").find((x) => text(x).startsWith(t));
  await click(b("Нан"));
  await click(b("Нан"));
  if ($$(".basket li").length !== 1) return `Екі рет бірдей нан қосылды, себетте ${$$(".basket li").length} жол тұр`;
  return text($(".basket li span")) === "Нан × 2" || `Жолда «${text($(".basket li span"))}» тұр`
- «−» санды азайтады, соңғысында жол жоғалады :: const b = (t) => $$(".goods button").find((x) => text(x).startsWith(t));
  await click(b("Бал"));
  await click(b("Бал"));
  await click($(".basket li button"));
  if (!$(".basket li span") || text($(".basket li span")) !== "Бал × 1") return "Екі балдың біреуі алынды, «Бал × 1» қалуы керек";
  await click($(".basket li button"));
  return !!$("#empty") || "Соңғы тауар алынған соң «Себет бос» деген жазу шығуы керек"
- «Себетті босату» бәрін алып тастайды :: const b = (t) => $$(".goods button").find((x) => text(x).startsWith(t));
  await click(b("Нан"));
  await click(b("Бал"));
  if (!$("#clear")) return "Себетке тауар қосылмай тұр";
  await click($("#clear"));
  return !!$("#empty") || "Себет босамады"
- Себет `localStorage` ішіне сақталады :: const b = (t) => $$(".goods button").find((x) => text(x).startsWith(t));
  await click(b("Айран"));
  await click(b("Айран"));
  await tick();
  const saved = JSON.parse(localStorage.getItem("sebet") ?? "null");
  if (!Array.isArray(saved)) return "sebet кілтінде массив жоқ";
  const last = saved.at(-1);
  return (last?.id === "airan" && last.count === 2) || `sebet кілтінде ${JSON.stringify(saved)} тұр`
=== hints
- Үш бөлікті ретімен жаз: reducer, сосын жеткізуші, соңынан хук. Reducer дайын болмаса, қалғаны тексерілмейді.
- `"add"` тармағында алдымен `some` арқылы тауар бар ма, соны сұра. Бар болса, `map` ішінде санын өсір, жоқ болса, `[...items, { ...product, count: 1 }]` қайтар. `"less"` - `map` пен `filter` тізбегі.
- Жеткізуші: `const [items, dispatch] = useReducer(shopReducer, []);`, сосын `[items]` тәуелділігі бар `useEffect` ішінде `localStorage.setItem("sebet", JSON.stringify(items));`, соңында `<ShopContext value={{ items, dispatch }}>{children}</ShopContext>`.
=== after
`Goods` пен `Basket` бір-бірін білмейді, ортақ файлы - `shop.jsx`. Сақталған себетті бет ашылғанда қайта оқу үшін `useReducer` үшінші аргумент қабылдайды: бастапқы күйді есептейтін функция. Оны жобада қолданасың.
:::

:::quiz
1. `dispatch({ type: "undo" })` жолы орындалғанда не болады?
a) `undo` деген функция шақырылады
b) Әрекет reducer-ге барады, ол қайтарған мән жаңа күй болады !
c) Күй бірден алдыңғы мәніне қайтады, reducer қатыспайды
d) Барлық жіберілген әрекет журналдан өшеді
> `type` - жай ғана мәтін, оның мағынасын reducer береді. React өздігінен ештеңені қайтармайды, ол reducer нәтижесін ғана алады.

2. Күй - `{ name: "Алуа", steps: 4000 }`. Reducer `return { steps: 4500 }` қайтарды. Жаңа күй қандай?
a) `{ name: "Алуа", steps: 4500 }`
b) `{ name: "Алуа", steps: 4000 }`
c) `{ name: "", steps: 4500 }`
d) `{ steps: 4500 }` !
> Reducer қайтарған мән күйдің орнын тұтас басады, ескісімен біріктірілмейді. Қалған өрістерді сақтау үшін `...` арқылы көшіресің.

3. Жаңа тауарға кездейсоқ `id` керек. `Math.random()` қай жерде шақырылғаны дұрыс?
a) Батырманың өңдеушісінде, дайын `id` әрекетпен беріледі !
b) Reducer ішінде, `"add"` тармағында
c) Компонент денесінде, JSX алдында
d) `createContext` жақшасында
> Reducer таза болуы керек: бір күй мен бір әрекетке әрқашан бір жауап береді. Ішінде кездейсоқ сан тұрса, әр шақыруда нәтиже басқа шығады, оны қайта ойнату да, тексеру де мүмкін болмайды.

4. Reducer массивке `push` жасап, сол массивті қайтарды. Экранда не өзгереді?
a) Жаңа элемент тізімнің соңына шығады
b) Консольде қате шығып, бет тоқтайды
c) Ештеңе: React бұрынғы массивті көріп, бетті қайта салмайды !
d) Тізім толық тазарып, жаңа элемент қана қалады
> React ескі мен жаңа күйді салыстырады. Массив сол күйінде бір объект, сондықтан өзгеріс байқалмайды. Қате де шықпайды, осынысымен қауіпті.

5. `Price` компоненті `useContext(MoneyContext)` шақырады, бірақ оның үстінде жеткізуші жоқ. Қандай мән алады?
a) `createContext` жақшасында берілген мәнді !
b) Әрқашан `undefined`
c) Ең соңғы рет таратылған мәнді
d) Көрші компоненттің күйіндегі мәнді
> Жеткізуші табылмаса, бастапқы мән алынады. Сондықтан кейде оны әдейі `null` қылып, хук ішінде тексереді: сонда ұмытылған жеткізуші бірден байқалады.

6. Қай мәнді контекстке салған орынды?
a) Бір формадағы өрістің қазіргі мәтінін
b) Карточканың өзіне берілген тақырыбын
c) Тізімдегі элементтің кезекті нөмірін
d) Бүкіл бетке ортақ тілді !
> Тіл көп жерге керек және сирек өзгереді. Өріс мәтіні бір ғана компонентке керек, әрі әр пернеде өзгереді, оған `useState` жетеді.

7. `LangProvider` ішіндегі `lang` өзгерді. `children` болып келген компоненттердің қайсысы қайта салынады?
a) Контексті оқитындары ғана !
b) Барлығы, қай тереңдікте тұрса да
c) Ешқайсысы, бетті қолмен жаңарту керек
d) Ең бірінші тұрған компонент қана
> `children` - дайын элементтер, жеткізуші қайта салынғанда олар өзгермейді. Тек `useContext` шақырған компоненттер жаңа мәнді алып, қайта салынады.

8. Викторинада бір басу сұрақтың нөмірін де, ұпайды да, соңғы хабарды да өзгертеді. Қайсысы ыңғайлы?
a) Үш бөлек `useState` және әр батырмада үш шақыру
b) Үш бөлек контекст, әрқайсысында бір мән
c) Бір `useReducer`: үш өріс те бір тармақта өзгереді !
d) Мәндерді `useRef` ішінде сақтап, бетті қолмен өзгерту
> Бірге өзгеретін өрістер бір жерде тұрса, біреуі ұмытылмайды. `useRef` өзгерсе, бет қайта салынбайды, ал контекст күйді сақтамайды, тек жеткізеді.
:::
