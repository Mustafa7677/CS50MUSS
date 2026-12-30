---
stage: js
title: Форма және сақтау
lead: Форманың барлық жауабын бір жол кодпен жинап, қатесін адамға өз сөзіңмен түсіндіресің. Жиналған дерек браузерде сақталып, бет қайта ашылғанда орнына келеді. Соңында бәрін есінде ұстайтын жүгіру күнделігін құрасың.
time: 75
goals:
- Форманың барлық жауабын `FormData` арқылы бір объектіге жинау
- Қате туралы хабарды өз сөзіңмен, өрістің жанына жазу
- Деректі `localStorage` ішінде сақтап, бет ашылғанда қайтару
- Браузерде нені сақтауға болмайтынын білу
terms:
- форма дерегі | form data | Өрістердің `name` мәні мен адам жауабынан құралған жұптар.
- қолмен қойылған қате | custom validity | Өріске кодпен берілетін хабар. Ол бос болмаса, форма жіберілмейді.
- жергілікті қойма | local storage | Браузердің осы сайтқа бөлген жады. Бет жабылса да, ондағы жазба өшпейді.
- сеанс қоймасы | session storage | Қойынды жабылғанша ғана сақтайтын жад.
- токен | access token | Сайтқа кіргеніңді растайтын құпия мәтін. Оны иеленген адам сенің атыңнан әрекет ете алады.
recap:
- `new FormData(form)` жауаптарды `name` бойынша жинайды, `Object.fromEntries` олардан объект жасайды. Жауаптың бәрі - мәтін.
- Белгіленбеген жалауша дерекке кірмейді. Бір аты бар бірнеше жалаушаны `getAll()` массив қылып береді.
- `setCustomValidity("…")` өріске өз қатеңді қояды. Адам түзеткен соң оны `setCustomValidity("")` арқылы өшір.
- `novalidate` браузердің хабарын өшіреді, ал `validity` мен `checkValidity()` жұмыс істей береді.
- `localStorage` мәтін ғана сақтайды: жазарда `JSON.stringify`, оқығанда `JSON.parse`. Жазба болмаса, `null` келеді.
- Алдымен деректі өзгерт, сосын сақта, содан кейін бетті қайта құр.
- Құпиясөз, токен, ЖСН сияқты мәліметті браузер қоймасына жазба.
---
## Бетті жапсаң да қалады {#notebook}

[Алдыңғы сабақтың](week-25.html) тізімдері бет жаңарғанда жоғалатын. Мына сөздік дәптері жазғаныңды ұмытпайды.

:::live words
@ note: Екі сөз қосып, «Іске қосу» батырмасын бас: бет басынан ашылады, ал сөздер орнында тұрады. Сосын `localStorage.setItem` жолын өшіріп, үшінші сөзді қос та, тағы іске қос: ол жоғалады.
=== script.js
const form = document.querySelector("form");
const list = document.querySelector("#words");
const words = JSON.parse(localStorage.getItem("words")) ?? [];

function render() {
  list.replaceChildren();
  for (const item of words) {
    const row = document.createElement("li");
    row.textContent = `${item.word}: ${item.meaning}`;
    list.append(row);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  words.push(Object.fromEntries(new FormData(form)));
  localStorage.setItem("words", JSON.stringify(words));

  form.reset();
  render();
});

render();
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Ағылшын сөздері</h1>
<form>
  <label>Сөз <input name="word" autocomplete="off" required></label>
  <label>Аудармасы <input name="meaning" autocomplete="off" required></label>
  <button type="submit">Қосу</button>
</form>
<ul id="words"></ul>
=== style.css
body { font-family: system-ui, sans-serif; }
label { display: block; margin-block: 8px; }
:::

Кодта екі жаңалық бар:

- `Object.fromEntries(new FormData(form))` екі өрістің жауабын бірден объектіге жинады;
- `localStorage` тізімді браузерде сақтады. Бет қайта ашылғанда код оны сол жерден оқыды.

## Жауаптарды бірден жинау {#collect}

Екі өрістің `value` мәнін бөлек-бөлек оқуға болады. Өріс онға жетсе, ондай код ұзарып кетеді. `FormData` бүкіл форманы өзі аралап шығады.

:::live cake
@ view: both
@ note: Батырманы басып, консольдегі объектіні оқы: `kilos` мәні тырнақшада тұр ма? Сосын жалаушаны қойып, қайта бас: объектіде жаңа кілт пайда болады.
=== script.js
const form = document.querySelector("form");
const price = document.querySelector("#price");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const order = Object.fromEntries(new FormData(form));
  console.log(order);

  price.textContent = `Бағасы: ${Number(order.kilos) * 4500} ₸`;
});
=== index.html
<script src="script.js" defer></script>
<h1>Торт тапсырысы</h1>
<form>
  <p><label>Атың <input name="client" value="Дана"></label></p>
  <p><label>Неше кг <input name="kilos" type="number" min="1" max="10" value="2"></label></p>
  <p><label><input name="candles" type="checkbox" value="иә"> Шырақ қосу</label></p>
  <button type="submit">Тапсыру</button>
</form>
<p id="price"></p>
:::

`new FormData(form)` **форма дерегін** (form data) жинайды. Ол - `name` мен жауаптан тұратын жұптар, [серверге кететін](week-4.html) жұптардың дәл өзі. `Object.fromEntries` сол жұптардан объект жасайды: `{ client: "Дана", kilos: "2" }`.

Үш нәрсені ұмытпа:

- Кілтке `id` емес, `name` алынады. `name` жоқ өріс дерекке кірмейді.
- Жауаптың бәрі - мәтін, `type="number"` өрісінен де мәтін келеді. Есепке қоспас бұрын `Number(…)` керек.
- Белгіленбеген жалаушадан жұп шықпайды, `order.candles` ондайда `undefined` болады.

:::predict pairs
@ view: console
@ q: Цикл форма дерегіндегі жұптарды шығарады. Жалауша қойылмаған. Консольге не түседі?
=== index.html
<script src="script.js" defer></script>
<form>
  <input name="city" value="Тараз">
  <input id="phone" value="8 700 000 00 00">
  <label><input name="gift" type="checkbox"> Сыйлық қосу</label>
</form>
=== script.js
const form = document.querySelector("form");

for (const [name, value] of new FormData(form)) {
  console.log(name, value);
}
=== options
* city Тараз\nphone 8 700 000 00 00\ngift off
* city Тараз\nphone 8 700 000 00 00
*! city Тараз
* city Тараз\ngift null
=== why
Екінші өрісте `name` жоқ, `id` оның орнын баспайды. Қойылмаған жалауша «off» деп те, `null` деп те жазылмайды, оған жұп мүлде жасалмайды.
:::

:::predict compare
@ view: console
@ q: Айша 9 км, Нұрлан 10 км жүгірді. Салыстыру не береді?
=== index.html
<script src="script.js" defer></script>
<form>
  <label>Айша, км <input name="aisha" type="number" value="9"></label>
  <label>Нұрлан, км <input name="nurlan" type="number" value="10"></label>
</form>
=== script.js
const data = new FormData(document.querySelector("form"));

console.log(data.get("aisha") > data.get("nurlan"));
=== options
* false
*! true
* undefined
* NaN
=== why
Екі жауап та - мәтін. Мәтіндер сан қылып емес, бірінші таңбасынан бастап салыстырылады, ал «9» таңбасы «1» таңбасынан кейін тұр. `Number(data.get("aisha"))` деп айналдырсаң, `false` шығады.
:::

Бір аты бар бірнеше жалауша болса, `Object.fromEntries` соңғысын ғана қалдырады: объектіде бір кілт екі рет тұра алмайды. Ондайда бәрін `getAll` жинайды:

```js
const data = new FormData(form);
console.log(data.getAll("day")); // ["дүйсенбі", "жұма"]
```

## Қатені өз сөзіңмен айту {#messages}

Бос өрісті, шектен шыққан санды HTML атрибуттары өздері ұстайды. Бірақ «екі өріс бірдей болсын» деген ережеге атрибут жоқ, оны код тексереді.

:::live twice
@ note: Екі өріске де `a@b.kz` деп жазып, батырманы бас: пошта бірдей, ал форма жіберілмейді. `compare` ішіндегі `if` бөлігінен кейін `else { second.setCustomValidity(""); }` қос.
=== script.js
const form = document.querySelector("form");
const first = document.querySelector("#mail");
const second = document.querySelector("#again");

function compare() {
  if (first.value !== second.value) {
    second.setCustomValidity("Екі пошта бірдей емес");
  }
}

first.addEventListener("input", compare);
second.addEventListener("input", compare);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#done").textContent = "Билет поштаңа жіберілді";
});
=== index.html
<script src="script.js" defer></script>
<form>
  <p><label for="mail">Поштаң</label> <input id="mail" name="mail" type="email" required></p>
  <p><label for="again">Поштаң тағы бір рет</label> <input id="again" type="email" required></p>
  <button type="submit">Билет алу</button>
</form>
<p id="done"></p>
:::

`setCustomValidity` өріске **қолмен қойылған қате** (custom validity) береді. Мәтіні бос болмаса, браузер форманы жібермейді, сенің сөзіңді көрсетеді.

Екінші поштаны тере бастағанда екі мән әлі бірдей емес еді, қате сол сәтте қойылды. Кейін мәндер теңелді, бірақ қатені ешкім өшірген жоқ. Бос мәтін `""` «бұл өрісте қате жоқ» дегенді білдіреді, сондықтан екі жағдайды бір жолмен жазған сенімді:

```js
second.setCustomValidity(first.value === second.value ? "" : "Екі пошта бірдей емес");
```

### Хабар өрістің жанында {#near}

Браузердің терезесі бірінші қате өріске ғана шығады, басқа жерді бассаң, жоғалады, тілі де браузерге байланысты. Хабарды өрістің астына өзің жазсаң, үшеуі де шешіледі.

:::live robot
@ note: Ештеңе жазбай батырманы бас. Сосын атыңды, жасыңа 8 жазып, тағы бас. Соңында `explain` ішіндегі мәтіндерді өзіңше өзгерт.
@ height: 330
=== script.js
const form = document.querySelector("form");
const done = document.querySelector("#done");

function explain(field) {
  if (field.validity.valueMissing) return "Бұл өрісті толтыр";
  if (field.validity.rangeUnderflow) return `Үйірмеге ${field.min} жастан бастап алады`;
  if (field.validity.rangeOverflow) return `Үйірме ${field.max} жасқа дейін`;
  return "";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  done.textContent = "";

  for (const field of form.querySelectorAll("input")) {
    const message = explain(field);
    document.querySelector(`#${field.id}-error`).textContent = message;
    field.setAttribute("aria-invalid", message !== "");
  }

  if (form.checkValidity()) {
    done.textContent = "Жазылдың";
  } else {
    form.querySelector("input:invalid").focus();
  }
});
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Робот үйірмесі</h1>
<form novalidate>
  <label for="student">Атың</label>
  <input id="student" name="student" required aria-describedby="student-error">
  <p class="error" id="student-error"></p>

  <label for="age">Жасың</label>
  <input id="age" name="age" type="number" min="10" max="16" required aria-describedby="age-error">
  <p class="error" id="age-error"></p>

  <button type="submit">Жазылу</button>
</form>
<p id="done"></p>
=== style.css
body { font-family: system-ui, sans-serif; }
label { display: block; }
.error { min-height: 1.5em; margin: 4px 0; color: #9b1c1c; }
[aria-invalid="true"] { border: 2px solid #9b1c1c; }
:::

`novalidate` атрибуты браузердің терезесін өшіреді, енді қатесі бар форма да `submit` оқиғасына жетеді. Ережелер жоғалмайды: қайсысы бұзылғанын өрістің `validity` объектісі айтып тұрады.

| Қасиет | Қашан `true` болады |
|---|---|
| `valueMissing` | `required` өріс бос |
| `rangeUnderflow`, `rangeOverflow` | сан `min` мәнінен кіші, `max` мәнінен үлкен |
| `typeMismatch` | пошта не сілтеме дұрыс жазылмаған |
| `patternMismatch` | жауап `pattern` үлгісіне сай емес |
| `customError` | `setCustomValidity` қойған мәтін бар |

`form.checkValidity()` бәрі дұрыс болса ғана `true` қайтарады. `input:invalid` селекторы қатесі бар бірінші өрісті табады.

Хабар көрініп қана қоймай, естілуі де керек:

- `aria-describedby` хабардың `id` мәнін алады, экран оқу құралы өріске жеткенде оны да оқиды;
- `aria-invalid="true"` өрістің қате екенін білдіреді, CSS те соған қарап жиегін бояйды;
- `focus()` меңзерді бірінші қате өріске апарады, адам оны іздемейді.

## Браузердің жады {#storage}

**Жергілікті қойма** (local storage) - браузердің осы сайтқа бөлген жады. Бет жаңарса да, браузер жабылса да, ондағы жазба өшпейді. Мына ертегі беті қаріптің өлшемін сонда сақтайды.

:::live size
@ note: «Ірілеу» батырмасын үш рет басып, «Іске қосу» арқылы бетті қайта аш: өлшем сақталған. Сосын кодтағы `"size"` атын екі жерде де `"font"` қыл: өлшем неге 18-ге қайтты?
=== script.js
const story = document.querySelector("#story");
let size = Number(localStorage.getItem("size") ?? 18);

function show() {
  story.style.fontSize = `${size}px`;
}

function change(step) {
  size += step;
  localStorage.setItem("size", size);
  show();
}

document.querySelector("#bigger").addEventListener("click", () => change(2));
document.querySelector("#smaller").addEventListener("click", () => change(-2));

show();
=== index.html
<script src="script.js" defer></script>
<button type="button" id="smaller">Ұсақтау</button>
<button type="button" id="bigger">Ірілеу</button>
<p id="story">Ерте, ерте, ертеде, ешкі жүні бөртеде бір қария үш ұлымен тұрыпты.</p>
:::

Әр жазбаның аты мен мәні болады. Негізгі үш әдіс бар:

| Код | Не істейді |
|---|---|
| `localStorage.setItem("size", 20)` | `size` атына мән жазады, бұрынғысы ауысады |
| `localStorage.getItem("size")` | мәнін береді, ондай жазба жоқ болса, `null` |
| `localStorage.removeItem("size")` | жазбаны өшіреді |

Қойма мәтін ғана сақтайды: 20 деп жазсаң, `"20"` болып қайтады. Кодтағы `Number(…)` сол үшін керек. Ал `?? 18` бетке алғаш кірген адамға арналған: оның қоймасы бос.

:::predict object
@ view: console
@ kind: web
@ q: Кітап туралы объект қоймаға тура жазылды. Консольге не шығады?
=== script.js
const book = { title: "Қара сөздер", page: 40 };

localStorage.setItem("book", book);

console.log(localStorage.getItem("book"));
=== index.html
<script src="script.js" defer></script>
<p>Оқылып жатқан кітап</p>
=== options
* {"title":"Қара сөздер","page":40}
* null
* Қара сөздер,40
*! [object Object]
=== why
Қойма кез келген мәнді мәтінге айналдырады, ал объектінің мәтіні осындай. Атауы да, беті де жоғалды, оны енді қайтара алмайсың. Объектіні жазбас бұрын `JSON.stringify(book)` керек.
:::

Сондықтан объект пен массивті қоймаға [JSON мәтіні](week-23.html) қылып саласың, оқығанда `JSON.parse` арқылы қайтарасың. Осы жерде тағы бір тұзақ бар:

:::live trips
@ error: expected
@ note: Бірінші жолды `const trips = JSON.parse(localStorage.getItem("trips")) ?? [];` қылып түзет. Сосын бірнеше рет іске қосып көр: саны өсе береді.
=== script.js
const trips = JSON.parse(localStorage.getItem("trips"));

trips.push("Түркістан");
localStorage.setItem("trips", JSON.stringify(trips));

document.querySelector("#count").textContent = `Сапар саны: ${trips.length}`;
=== index.html
<script src="script.js" defer></script>
<h1>Менің сапарларым</h1>
<p id="count">Сапар саны белгісіз</p>
:::

Жазба әлі жоқ, сондықтан `getItem` те, `JSON.parse` та `null` береді, ал `null` мәнінде `push` болмайды. Мұндай қатені әзірлеуші көрмей қалады: оның браузерінде ескі жазба бар, бәрі жұмыс істеп тұр. Дайын бетті браузердің жеке терезесінде (инкогнито) де ашып тексер, онда қойма бос болады.

:::deep sessionStorage: қойынды жабылғанша
`sessionStorage` дәл сондай әдістермен жұмыс істейді, бірақ жазбасы осы қойындыда ғана тұрады, қойынды жабылса, өшеді. Оны **сеанс қоймасы** (session storage) дейді. Бірнеше беттік форманың аралық жауаптарына ыңғайлы: бет байқаусызда жаңарса, жауап қалады, ал жұмыс біткен соң із қалмайды.

Екі қойма да сайтқа бөлек ашылады: бір сайттың жазғанын басқа сайт көре алмайды.
:::

## Дерек, сақтау, бет {#cycle}

Затын досына беріп, кімге бергенін ұмытатын адамға арналған бет. Мұнда жазба қосылып қана қоймай, өшіріледі де.

:::live loans
@ note: Екі жазба қосып, біріншісін «Қайтарды» деп өшір де, бетті қайта аш. Сосын `update()` ішіндегі `localStorage.setItem` жолын алып тастап, қайтала: өшірген жазбаң қайта шығады, ал қосқандарың жоқ.
@ height: 330
=== script.js
const form = document.querySelector("form");
const list = document.querySelector("#loans");
let loans = JSON.parse(localStorage.getItem("loans")) ?? [];

function render() {
  list.replaceChildren();
  for (const loan of loans) {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Қайтарды";
    button.dataset.id = loan.id;
    row.append(`${loan.friend}: ${loan.thing} `, button);
    list.append(row);
  }
}

function update() {
  localStorage.setItem("loans", JSON.stringify(loans));
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const answers = Object.fromEntries(new FormData(form));
  loans.push({ ...answers, id: crypto.randomUUID() });
  update();
  form.reset();
});

list.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  loans = loans.filter((loan) => loan.id !== button.dataset.id);
  update();
});

render();
=== index.html
<script src="script.js" defer></script>
<h1>Кімге не бердім?</h1>
<form>
  <p><label>Кімге <input name="friend" autocomplete="off" required></label></p>
  <p><label>Не <input name="thing" autocomplete="off" required></label></p>
  <button type="submit">Жазып қою</button>
</form>
<ul id="loans"></ul>
:::

Әр әрекеттің реті бірдей:

```text
loans массиві өзгереді  ->  қоймаға жазылады  ->  тізім басынан құрылады
```

Код «бетте не жазылған еді?» деп іздемейді, бәрін `loans` массивінен біледі. `crypto.randomUUID()` әр шақырғанда қайталанбайтын мәтін береді, біз оны жазбаның `id` мәні қылдық. Затты атымен өшірсең, екі бірдей жазбаның екеуі де кетіп қалар еді.

:::warn
Жолды беттен ғана өшіру. `button.closest("li").remove()` жазсаң, жол көзден кетеді, ал массив пен қойма өзгермейді. Бет қайта ашылғанда жазба орнына қайта келеді. Алдымен деректі өзгерт, бет соған ілеседі.
:::

## Нені сақтауға болмайды {#never}

Қойма құлыпталмаған. Осы беттегі кез келген скрипт оны түгел оқи алады, сырттан қосылған жарнама скрипті де. Бетке [бөтен код](week-24.html) еніп кетсе, ол да оқиды. Мектептегі не кітапханадағы ортақ компьютерде жазбаң келесі адамға қалады.

| Сақтай бер | Сақтама |
|---|---|
| тіл, түс, қаріп өлшемі | құпиясөз, PIN код, карта нөмірі |
| жазылып жатқан мәтіннің жобасы | **токен** (access token): сайтқа кіргеніңді растайтын құпия мәтін |
| себетке салынған тауар | ЖСН, мекенжай, денсаулық туралы мәлімет |
| өзіңе ғана керек рекорд | бірден-бір данасы осы болатын маңызды дерек |

Соңғы жолдың себебі: адам браузердің дерегін тазаласа, қойма да өшеді, басқа құрылғыда ол мүлде жоқ. Көлемі де шағын, көп браузерде бір сайтқа 5 мегабайт шамасында. Маңызды дерек серверде тұруы керек.

Қоймадан оқыған дерекке толық сенуге де болмайды, оны адам өзі өзгерте алады. Өз көзіңмен көр:

:::do
1. Сөздік дәптерінің үш файлын өз компьютеріңе сақтап, `index.html` файлын браузерде аш.
2. Екі сөз қосып, `F12` бас.
3. Application қойындысын аш (Firefox-та Storage), сол жақтан Local storage бөлімін тап. Онда `words` аты мен JSON мәтіні тұр.
4. Мәнін екі рет шертіп, бір сөзді өзгерт те, бетті жаңарт. Тізім де өзгереді.
:::

Қолмен өзгерткенде тырнақша түсіп қалса, `JSON.parse` қате береді де, тізім мүлде шықпайды. Ондай жағдайда бетті құлатпауды [келесі сабақта](week-27.html) үйренесің.

:::task bread
@ level: 1
@ title: Наубайханаға тапсырыс
=== text
Форма дайын, бірақ «Тапсыру» батырмасы бетті қайта ашып жібереді. Мынадай болсын:

- бет қайта ашылмайды, `#receipt` ішінде тапсырыс тұрады: «Айша: Қара нан, 3 дана, 600 ₸»;
- бір нанның бағасы `prices` ішінен алынып, данасына көбейтіледі;
- жіберілген соң форма тазарады, келесі тапсырыс `#receipt` ішінде алдыңғысының орнына жазылады.
=== start script.js
const prices = { "Бидай нан": 180, "Қара нан": 200 };
const form = document.querySelector("form");
const receipt = document.querySelector("#receipt");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Наубайхана</h1>
<form>
  <p><label>Атың <input name="client" required></label></p>
  <p>
    <label>Қай нан
      <select name="kind">
        <option>Бидай нан</option>
        <option>Қара нан</option>
      </select>
    </label>
  </p>
  <p>
    <label>Неше дана <input name="count" type="number" min="1" max="20" value="1" required></label>
  </p>
  <button type="submit">Тапсыру</button>
</form>
<p id="receipt"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
input, select, button { padding: 6px 10px; font: inherit; }
#receipt { font-weight: 700; }
=== ref script.js
const prices = { "Бидай нан": 180, "Қара нан": 200 };
const form = document.querySelector("form");
const receipt = document.querySelector("#receipt");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const order = Object.fromEntries(new FormData(form));
  const total = prices[order.kind] * Number(order.count);
  receipt.textContent = `${order.client}: ${order.kind}, ${order.count} дана, ${total} ₸`;

  form.reset();
});
=== tests
- Айша үш қара нан алса, 600 ₸ болады :: await type($("[name=client]"), "Айша"); await select($("[name=kind]"), "Қара нан"); await type($("[name=count]"), "3"); await click($("button"));
  if (sent.length > 0) return "Форма жіберіліп кетті, бет қайта ашылады. Әдепкі әрекетті тоқтат";
  return text($("#receipt")) === "Айша: Қара нан, 3 дана, 600 ₸"
- Келесі тапсырыс алдыңғысын ауыстырады, Enter де жарайды :: await type($("[name=client]"), "Тимур"); await type($("[name=count]"), "2"); await click($("button"));
  await type($("[name=client]"), "Мадина"); await select($("[name=kind]"), "Бидай нан"); await type($("[name=count]"), "10"); await press($("[name=count]"), "Enter");
  return text($("#receipt")) === "Мадина: Бидай нан, 10 дана, 1800 ₸"
- Жіберілген соң форма тазарады :: await type($("[name=client]"), "Ерлан"); await type($("[name=count]"), "4"); await click($("button"));
  return ($("[name=client]").value === "" && $("[name=count]").value !== "4") || `Аты өрісінде «${$("[name=client]").value}», санында «${$("[name=count]").value}» қалып тұр`
- Аты жазылмаса, тапсырыс қабылданбайды :: await click($("button"));
  return text($("#receipt")) === "" || "Аты бос, ал #receipt толып тұр. Батырманың click оқиғасын емес, форманың submit оқиғасын тыңда"
=== hints
- `form` элементінің `submit` оқиғасын тыңда. Бірінші жол - әдепкі әрекетті тоқтату.
- `Object.fromEntries(new FormData(form))` үш кілті бар объект береді: `client`, `kind`, `count`. Саны мәтін болып келеді.
- Бағасы: `prices[order.kind] * Number(order.count)`. Соңында `form.reset()` өрістерді бастапқы күйіне қайтарады.
=== after
Нанның аты `prices` объектісінде кілт болып тұр, сондықтан `if` те керек болмады. Жаңа нан қоссаң, `prices` пен HTML-ге бір-бір жол қосылады, код сол күйі қалады.
:::

:::task city
@ level: 1
@ title: Қаланы есте сақта
=== text
Ауа райы беті адамның қаласын есте сақтасын:

- тізімнен қала таңдалса, `#now` мәтіні «Қалаң: Орал» болып жаңарады;
- бет қайта ашылғанда `#city` тізімінде де, `#now` ішінде де сол қала тұрады;
- бетке алғаш кірген адамға екі жерде де Астана көрінеді.
=== start script.js
const city = document.querySelector("#city");
const now = document.querySelector("#now");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Ауа райы</h1>
<label for="city">Қала</label>
<select id="city">
  <option>Астана</option>
  <option>Орал</option>
  <option>Тараз</option>
  <option>Өскемен</option>
</select>
<p id="now"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
select { padding: 6px 10px; font: inherit; }
#now { font-size: 1.3rem; }
=== ref script.js
const city = document.querySelector("#city");
const now = document.querySelector("#now");

function show() {
  now.textContent = `Қалаң: ${city.value}`;
}

city.value = localStorage.getItem("city") ?? "Астана";
show();

city.addEventListener("change", () => {
  localStorage.setItem("city", city.value);
  show();
});
=== tests
- Алғаш кіргенде екі жерде де Астана тұр :: $("#city").value === "Астана" && text($("#now")) === "Қалаң: Астана"
- Қала таңдалса, жазу бірден жаңарады :: await select($("#city"), "Орал");
  return text($("#now")) === "Қалаң: Орал"
- Бет қайта ашылса, сол қала тұрады :: // reload => бет қайта ашылады
  await select($("#city"), "Тараз");
  await reload();
  return ($("#city").value === "Тараз" && text($("#now")) === "Қалаң: Тараз") || `Бет қайта ашылғанда тізімде «${$("#city").value}», #now ішінде «${text($("#now"))}» тұр`
- Екі рет ауыстырса, соңғысы қалады :: // reload => бет қайта ашылады
  await select($("#city"), "Орал"); await select($("#city"), "Өскемен");
  await reload();
  return ($("#city").value === "Өскемен" && text($("#now")) === "Қалаң: Өскемен") || `Бет қайта ашылғанда тізімде «${$("#city").value}», #now ішінде «${text($("#now"))}» тұр`
=== hints
- Екі сәт бар: бет ашылғанда қаланы қоймадан оқу және адам таңдағанда қоймаға жазу.
- Тізімнен таңдау - `change` оқиғасы. Таңдалған қала `city.value` ішінде, оған мән берсең, тізім де ауысады.
- Бет ашылғанда: `city.value = localStorage.getItem("city") ?? "Астана";`. Жазуды жаңартатын жолды функцияға бөліп, екі жерде де шақыр.
=== after
`#now` мәтінін екі жерде бөлек жазбай, бір `show` функциясына бердің. Бет ашылғанда да, таңдағанда да бір код жұмыс істейді, екеуі ешқашан екі түрлі көрсетпейді.
:::

:::task camp
@ level: 2
@ title: Лагерь формасы: хабарын өзің жаз
=== text
Жазғы лагерь 10 мен 17 жас арасындағыларды алады. Ережелер HTML-де тұр, браузердің терезесі `novalidate` арқылы өшірілген. Хабарды сен жазасың:

- «Жазылу» басылғанда қатесі бар өрістің астында хабар шығады: аты үшін `#student-error`, жасы үшін `#age-error`;
- бос өріске бір хабар, шектен шыққан жасқа басқа хабар жаз. Екіншісінде 10 мен 17 сандары болсын;
- «Қате» деп қана қойма, адамға не істеу керегін айт;
- қате өрістің `aria-invalid` мәні `true` болады, меңзер бірінші қате өріске түседі;
- түзетілген өрістің хабары келесі басқанда жоғалады. Бәрі дұрыс болса, `#done` ішінде адамның аты бар қуанышты хабар шығады.
=== start script.js
const form = document.querySelector("form");
const student = document.querySelector("#student");
const age = document.querySelector("#age");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>«Көлсай» жазғы лагері</h1>
<form novalidate>
  <label for="student">Атың</label>
  <input id="student" name="student" required aria-describedby="student-error">
  <p class="error" id="student-error"></p>

  <label for="age">Жасың</label>
  <input id="age" name="age" type="number" min="10" max="17" required aria-describedby="age-error">
  <p class="error" id="age-error"></p>

  <button type="submit">Жазылу</button>
</form>
<p id="done"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: block; }
input, button { padding: 6px 10px; font: inherit; }
.error { min-height: 1.5em; margin: 4px 0; color: #9b1c1c; }
[aria-invalid="true"] { border: 2px solid #9b1c1c; }
#done { font-weight: 700; color: #1c6236; }
=== ref script.js
const form = document.querySelector("form");
const student = document.querySelector("#student");
const age = document.querySelector("#age");

function explain(field) {
  if (field.validity.valueMissing) return "Осы жолды толтыр";
  if (!field.validity.valid) return "Лагерь 10 мен 17 жас арасындағыларға арналған";
  return "";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  for (const field of [student, age]) {
    const message = explain(field);
    document.querySelector(`#${field.id}-error`).textContent = message;
    field.setAttribute("aria-invalid", message !== "");
  }

  const done = document.querySelector("#done");
  if (form.checkValidity()) {
    done.textContent = `${student.value}, сені лагерьде күтеміз!`;
  } else {
    done.textContent = "";
    form.querySelector("input:invalid").focus();
  }
});
=== tests
- Бос формада екі өрістің астында да хабар бар :: await click($("form button"));
  const a = text($("#student-error")), b = text($("#age-error"));
  if (!a || !b) return `Аты астында «${a}», жасы астында «${b}» тұр. Екеуіне де хабар керек`;
  return text($("#done")) === "" || "Форма бос, ал #done ішінде жазу бар"
- Жасы 9 не 18 болса, хабар 10 мен 17-ні айтады :: await type($("#student"), "Санжар");
  for (const v of ["9", "18"]) {
    await type($("#age"), v); await click($("form button"));
    const m = text($("#age-error"));
    if (!m.includes("10") || !m.includes("17")) return `Жасы ${v} болғанда хабар «${m}» болып тұр, 10 мен 17 айтылмаған`;
    if (text($("#student-error"))) return "Аты толтырылған, бірақ оның астында да хабар тұр";
    if (text($("#done"))) return `Жасы ${v}, ал #done ішінде «${text($("#done"))}» тұр`;
  }
  return true;
- Хабар не істеу керегін айтады, екі жағдайда екі бөлек :: await click($("form button")); const empty = text($("#age-error"));
  await type($("#age"), "40"); await click($("form button")); const far = text($("#age-error"));
  if (!empty || !far) return `Жасы бос болса да, 40 болса да, хабар керек. Қазір: «${empty}» және «${far}»`;
  if (empty === far) return `Бос өріске де, 40 жасқа да бір хабар шықты: «${far}»`;
  const lazy = [empty, far].find((m) => /^(қате|дұрыс емес|жарамайды)[.! ]*$/i.test(m));
  return !lazy || `«${lazy}» деген хабардан адам не істеу керегін білмейді`
- Қате өріс белгіленеді, меңзер соған түседі :: await type($("#age"), "5"); await type($("#student"), "Алуа"); await click($("form button"));
  if ($("#age").getAttribute("aria-invalid") !== "true") return `Жасы қате, ал aria-invalid мәні ${$("#age").getAttribute("aria-invalid")}`;
  if ($("#student").getAttribute("aria-invalid") === "true") return "Аты дұрыс, бірақ оның aria-invalid мәні true болып тұр";
  return document.activeElement === $("#age") || "Меңзер қате өріске түскен жоқ: focus() шақыр"
- 10 да, 17 де қабылданады :: for (const v of ["10", "17"]) {
    await type($("#student"), "Жанель"); await type($("#age"), v); await click($("form button"));
    if (!text($("#done")).includes("Жанель")) return `Жасы ${v}: #done ішінде «${text($("#done"))}» тұр, аты бар хабар шығуы керек. #age-error: «${text($("#age-error"))}»`;
  }
  return sent.length === 0 || "Форма жіберіліп кетті, бет қайта ашылады";
- Қатесін түзетсе, ескі хабар мен белгі жоғалады :: await click($("form button")); await type($("#student"), "Дәурен"); await type($("#age"), "12"); await click($("form button"));
  if (text($("#student-error")) || text($("#age-error"))) return `Бәрі түзелді, бірақ ескі хабар тұр: «${text($("#student-error"))} ${text($("#age-error"))}»`;
  return ($("#age").getAttribute("aria-invalid") !== "true" && text($("#done")).includes("Дәурен")) || `aria-invalid: ${$("#age").getAttribute("aria-invalid")}, #done: «${text($("#done"))}»`
=== hints
- Екі өріске бірдей жұмыс істелетін болғандықтан, цикл ыңғайлы: хабарды анықта, оны өрістің астына жаз, `aria-invalid` мәнін қой.
- Хабарды қайтаратын функция жаз. `field.validity.valueMissing` бос өрісті, `rangeUnderflow` мен `rangeOverflow` шектен шыққан санды ұстайды, бәрі дұрыс болса, `""` қайтсын.
- Соңында `if (form.checkValidity())` болса, `#done` ішіне хабар жаз, әйтпесе `form.querySelector("input:invalid").focus()` шақыр. Екінші жағдайда `#done` ішін босатуды ұмытпа.
=== after
Хабарларыңды дауыстап оқып көр: оқушы нені өзгерту керегін бірден түсіне ме? «Дұрыс емес мән» деген сөз көмектеспейді, «10 мен 17 жас арасы» көмектеседі.
:::

:::task gifts
@ level: 2
@ type: fix
@ title: Тізім әріпке бөлініп кетті
=== text
Жанель туған күнге сыйлық тізімін жасады. Сыйлық қосылып, бәрі дұрыс көрінеді. Бірақ екі сыйлық қосып, бетті қайта ашса, әр әріп бөлек жолға түседі, ал соңғы сыйлық мүлде жоқ.

Қателерін тауып түзет:

- бет қайта ашылғанда сыйлықтың бәрі сол қалпында тұрады;
- қайта ашылған бетке тағы сыйлық қосуға болады;
- атында үтір бар сыйлық бір жол болып қалады, мысалы «Кітап, дәптер».
=== start script.js
const form = document.querySelector("form");
const list = document.querySelector("#gifts");
const gifts = localStorage.getItem("gifts") ?? [];

function render() {
  list.replaceChildren();
  for (const gift of gifts) {
    const row = document.createElement("li");
    row.textContent = gift;
    list.append(row);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  localStorage.setItem("gifts", gifts);
  gifts.push(new FormData(form).get("gift"));

  form.reset();
  render();
});

render();
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Сыйлық тізімі</h1>
<form>
  <label for="gift">Сыйлық</label>
  <input id="gift" name="gift" autocomplete="off" required>
  <button type="submit">Қосу</button>
</form>
<ul id="gifts"></ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
input, button { padding: 6px 10px; font: inherit; }
=== ref script.js
const form = document.querySelector("form");
const list = document.querySelector("#gifts");
const gifts = JSON.parse(localStorage.getItem("gifts")) ?? [];

function render() {
  list.replaceChildren();
  for (const gift of gifts) {
    const row = document.createElement("li");
    row.textContent = gift;
    list.append(row);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  gifts.push(new FormData(form).get("gift"));
  localStorage.setItem("gifts", JSON.stringify(gifts));

  form.reset();
  render();
});

render();
=== tests
- Екі сыйлық бет қайта ашылғанда да бүтін :: // reload => бет қайта ашылады
  await type($("#gift"), "Доп"); await click($("form button")); await type($("#gift"), "Шахмат"); await click($("form button"));
  await reload();
  return eq($$("#gifts li").map(text), ["Доп", "Шахмат"])
- Жаңа адамға бос тізім ашылып, сыйлық қосылады :: if ($$("#gifts li").length !== 0) return "Тізім әлі бос болуы керек";
  await type($("#gift"), "Қобыз"); await click($("form button"));
  return eq($$("#gifts li").map(text), ["Қобыз"])
- Қайта ашылған бетке үшіншісін қосуға болады :: // reload => бет қайта ашылады
  await type($("#gift"), "Доп"); await click($("form button")); await type($("#gift"), "Шахмат"); await click($("form button"));
  await reload();
  await type($("#gift"), "Шам"); await click($("form button"));
  await reload();
  return eq($$("#gifts li").map(text), ["Доп", "Шахмат", "Шам"])
- Үтірі бар сыйлық бөлінбейді :: // reload => бет қайта ашылады
  await type($("#gift"), "Кітап, дәптер"); await click($("form button")); await type($("#gift"), "Асық"); await click($("form button"));
  await reload();
  return eq($$("#gifts li").map(text), ["Кітап, дәптер", "Асық"])
=== hints
- Екі симптомның екі себебі бар. «Соңғысы жоқ» дегенді ретімен қара: алдымен сақтап тұр ма, қосып тұр ма?
- Қойма массивті мәтінге айналдырады: `["Доп", "Шахмат"]` орнына `Доп,Шахмат` қалады. Мәтінді циклмен аралағанда әріптер шығады.
- Жазғанда `JSON.stringify(gifts)`, оқығанда `JSON.parse(localStorage.getItem("gifts")) ?? []`. `push` жолы `setItem` жолынан бұрын тұрсын.
=== after
Мәтінді `split(",")` арқылы бөлсең де, алғашқы сынақ өтер еді, бірақ «Кітап, дәптер» екі жолға түсер еді. JSON дерек ішіндегі үтірді де, тырнақшаны да бұзбай қайтарады.
:::

:::task password
@ level: 2
@ title: Құпиясөзді екі рет сұрау
=== text
Тіркелу формасында құпиясөз екі рет жазылады. Екеуін `setCustomValidity` арқылы салыстыр:

- екеуі бірдей болмаса, форма жіберілмейді, `#again` өрісінің хабары - «Құпиясөздер бірдей емес»;
- бірінші өрісті түзетсе де, екіншісін түзетсе де, тексеру қайта жүреді;
- бәрі дұрыс болса, `#done` ішінде «Тіркелдің, Dana07» деген жазу шығады, үтірден кейін лақап ат тұрады;
- құпиясөз `localStorage` ішіне де, консольге де, бетке де жазылмайды.
=== start script.js
const form = document.querySelector("form");
const pass = document.querySelector("#pass");
const again = document.querySelector("#again");
const done = document.querySelector("#done");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Шахмат клубы</h1>
<form>
  <label for="login">Лақап атың</label>
  <input id="login" name="login" autocomplete="username" required>
  <label for="pass">Құпиясөз</label>
  <input id="pass" name="pass" type="password" autocomplete="new-password" required>
  <label for="again">Құпиясөзді қайтала</label>
  <input id="again" type="password" autocomplete="new-password" required>
  <button type="submit">Тіркелу</button>
</form>
<p id="done"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: block; margin-top: 10px; }
input, button { padding: 6px 10px; font: inherit; }
button { display: block; margin-top: 14px; }
=== ref script.js
const form = document.querySelector("form");
const pass = document.querySelector("#pass");
const again = document.querySelector("#again");
const done = document.querySelector("#done");

function compare() {
  again.setCustomValidity(pass.value === again.value ? "" : "Құпиясөздер бірдей емес");
}

pass.addEventListener("input", compare);
again.addEventListener("input", compare);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  done.textContent = `Тіркелдің, ${new FormData(form).get("login")}`;
});
=== tests
- Екі құпиясөз екі түрлі болса, форма өтпейді :: await type($("#login"), "Dana07"); await type($("#pass"), "boztorgai-51"); await type($("#again"), "boztorgai-15"); await click($("form button"));
  if (text($("#done"))) return `Құпиясөздер екі түрлі, ал #done ішінде «${text($("#done"))}» тұр`;
  return $("#again").validationMessage === "Құпиясөздер бірдей емес"
- Бірдей болса, тіркеледі :: await type($("#login"), "Dana07"); await type($("#pass"), "boztorgai-51"); await type($("#again"), "boztorgai-51"); await click($("form button"));
  if (sent.length > 0) return "Форма жіберіліп кетті, бет қайта ашылады. Әдепкі әрекетті тоқтат";
  if (!text($("#done")) && $("#again").validationMessage) return `Құпиясөздер бірдей, бірақ форма өтпейді. #again өрісінің хабары: «${$("#again").validationMessage}»`;
  return text($("#done")) === "Тіркелдің, Dana07"
- Екінші өрісті түзеткен соң өтеді :: await type($("#login"), "Timur"); await type($("#pass"), "kokzhal.2"); await type($("#again"), "kokzhal"); await click($("form button"));
  await type($("#again"), "kokzhal.2"); await click($("form button"));
  return text($("#done")) === "Тіркелдің, Timur"
- Бірінші өріс өзгерсе де, салыстыру қайта жүреді :: await type($("#login"), "Alua3"); await type($("#pass"), "narbota"); await type($("#again"), "narbota"); await type($("#pass"), "narbota9"); await click($("form button"));
  if (text($("#done"))) return "Бірінші құпиясөз кейін өзгерді, екеуі енді бірдей емес, ал форма өтіп кетті";
  await type($("#pass"), "narbota"); await click($("form button"));
  return text($("#done")).startsWith("Тіркелдің") || `Бірінші өріс түзелді, бірақ форма өтпеді. Хабар: «${$("#again").validationMessage}»`
- Құпиясөз ешқайда жазылмайды :: await type($("#login"), "Erlan"); await type($("#pass"), "qyran-88"); await type($("#again"), "qyran-88"); await click($("form button"));
  if (!text($("#done"))) return "Алдымен тіркелу жұмыс істесін";
  const where = Object.entries({ localStorage: JSON.stringify({ ...localStorage }), sessionStorage: JSON.stringify({ ...sessionStorage }), "консоль": logs.join(" "), "бет": text(document.body) }).find(([, v]) => v.includes("qyran-88"));
  return !where || `Құпиясөз мына жерде ашық тұр: ${where[0]}`
=== hints
- Салыстыратын бір функция жаз да, екі өрістің де `input` оқиғасында шақыр. Қатені тек `#again` өрісіне қой.
- Екі жағдайды да қамты: бірдей болмаса - хабар, бірдей болса - бос мәтін. Бос мәтінсіз қате мәңгі қалады.
- `again.setCustomValidity(pass.value === again.value ? "" : "Құпиясөздер бірдей емес");`. `submit` оқиғасына жетсе, демек бәрі дұрыс: лақап атты `new FormData(form).get("login")` арқылы ал.
=== after
`submit` ішінде салыстыру жазған жоқсың: қате тұрғанда браузер бұл оқиғаны мүлде бастамайды. Ал нағыз сайтта құпиясөзді сервер де тексереді және оны ашық күйінде сақтамайды.
:::

:::task backpack
@ level: 2
@ title: Жорық рюкзагі
=== text
Тауға шығар алдында заттың бәрін бір күнде жинай алмайсың. Белгілер сақталып тұрсын:

- `#left` қанша зат қалғанын айтады: «Қалғаны: 3». Бәрі белгіленсе, «Бәрі дайын»;
- бет қайта ашылғанда бұрынғы белгілер қойылып тұрады, `#left` те соған сай болады;
- белгіні алып тастау да сақталады.
=== start script.js
const form = document.querySelector("form");
const boxes = form.querySelectorAll("input");
const left = document.querySelector("#left");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Жорыққа не аламыз</h1>
<form>
  <label><input type="checkbox" name="item" value="tent"> Шатыр</label>
  <label><input type="checkbox" name="item" value="rope"> Арқан</label>
  <label><input type="checkbox" name="item" value="torch"> Қолшам</label>
  <label><input type="checkbox" name="item" value="water"> Су</label>
  <label><input type="checkbox" name="item" value="map"> Карта</label>
</form>
<p id="left"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: block; padding: 10px 0; font-size: 1.1rem; }
#left { font-weight: 700; }
=== ref script.js
const form = document.querySelector("form");
const boxes = form.querySelectorAll("input");
const left = document.querySelector("#left");

function show() {
  const rest = boxes.length - form.querySelectorAll(":checked").length;
  left.textContent = rest > 0 ? `Қалғаны: ${rest}` : "Бәрі дайын";
}

const saved = JSON.parse(localStorage.getItem("packed")) ?? [];
for (const box of boxes) {
  box.checked = saved.includes(box.value);
}
show();

form.addEventListener("change", () => {
  const packed = new FormData(form).getAll("item");
  localStorage.setItem("packed", JSON.stringify(packed));
  show();
});
=== tests
- Басында «Қалғаны: 5» :: text($("#left")) === "Қалғаны: 5"
- Екеуін белгілесе, үшеуі қалады :: await check($("[value=rope]"), true); await check($("[value=map]"), true);
  return text($("#left")) === "Қалғаны: 3"
- Бет қайта ашылса, белгілер орнында :: // reload => бет қайта ашылады
  await check($("[value=tent]"), true); await check($("[value=water]"), true);
  await reload();
  const on = $$("input").filter((x) => x.checked).map((x) => x.value);
  if (!eq(on, ["tent", "water"])) return `Шатыр мен су белгіленген еді, бет қайта ашылғанда белгіленгені: ${on.join(", ") || "ештеңе жоқ"}`;
  return text($("#left")) === "Қалғаны: 3"
- Алынған белгі қайта шықпайды :: // reload => бет қайта ашылады
  await check($("[value=tent]"), true); await check($("[value=torch]"), true);
  await reload();
  await check($("[value=tent]"), false);
  await reload();
  const on = $$("input").filter((x) => x.checked).map((x) => x.value);
  return eq(on, ["torch"]) || `Шатырдың белгісі алынды, қолшамдыкі қалуы керек. Бет қайта ашылғанда белгіленгені: ${on.join(", ") || "ештеңе жоқ"}`
- Бәрі белгіленсе, «Бәрі дайын» :: for (const box of $$("input")) await check(box, true);
  if (text($("#left")) !== "Бәрі дайын") return `Бәрі белгіленді, #left ішінде «${text($("#left"))}» тұр`;
  await check($("[value=water]"), false);
  return text($("#left")) === "Қалғаны: 1"
=== hints
- Жалауша ауысқанда `change` оқиғасы болады, ол формаға көтеріледі: бір тыңдаушы бесеуіне де жетеді.
- `new FormData(form).getAll("item")` белгіленгендердің `value` мәндерін массив қылып береді. Соны JSON түрінде сақта.
- Бет ашылғанда сақталған массивті оқып, әр жалаушаға `box.checked = saved.includes(box.value)` бер. Содан кейін ғана санды шығар.
=== after
Қоймаға «қай жолы белгіленген» емес, `value` мәндері жазылды. Ертең тізімге жаңа зат қосылса не реті ауысса да, ескі белгілер өз затында қалады.
:::

:::task draft
@ level: 3
@ title: Шығарма жобасы жоғалмасын
=== text
Телефон сөніп қалса да, жазып отырған шығарма жоғалмауы керек.

- мәтін өзгерген сайын `localStorage` ішіне `draft` атымен жазылады, бет қайта ашылғанда өріске қайтады;
- `#count` сөз санын көрсетеді: «12 сөз». Бет ашылған бойда да дұрыс тұрады, өріс бос болса, «0 сөз»;
- «Тапсыру» басылғанда мәтін 10 сөзден аз болса, `#message` ішінде «Тағы 4 сөз керек» деген жазу шығады, мәтін орнында қалады;
- 10 сөз не одан көп болса, `#message` ішінде «Шығарма қабылданды» тұрады, өріс босайды, `draft` жазбасы қоймадан өшеді.
=== start script.js
const form = document.querySelector("form");
const essay = document.querySelector("#essay");

// Дайын функция: мәтіндегі сөз саны
function countWords(text) {
  return text.split(/\s+/).filter((word) => word !== "").length;
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Шығарма: «Біздің көше»</h1>
<form>
  <label for="essay">Мәтіні</label>
  <textarea id="essay" name="essay" rows="6"></textarea>
  <p id="count"></p>
  <button type="submit">Тапсыру</button>
</form>
<p id="message"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
textarea { display: block; width: 100%; box-sizing: border-box; font: inherit; }
button { padding: 10px 20px; font: inherit; }
#message { font-weight: 700; }
=== ref script.js
const form = document.querySelector("form");
const essay = document.querySelector("#essay");
const message = document.querySelector("#message");

// Дайын функция: мәтіндегі сөз саны
function countWords(text) {
  return text.split(/\s+/).filter((word) => word !== "").length;
}

function showCount() {
  document.querySelector("#count").textContent = `${countWords(essay.value)} сөз`;
}

essay.value = localStorage.getItem("draft") ?? "";
showCount();

essay.addEventListener("input", () => {
  localStorage.setItem("draft", essay.value);
  showCount();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const words = countWords(essay.value);
  if (words < 10) {
    message.textContent = `Тағы ${10 - words} сөз керек`;
    return;
  }

  message.textContent = "Шығарма қабылданды";
  essay.value = "";
  localStorage.removeItem("draft");
  showCount();
});
=== tests
- Алғаш ашылғанда өріс бос, «0 сөз» тұр :: $("#essay").value === "" && text($("#count")) === "0 сөз"
- Терген сайын сөз саны жаңарады :: await type($("#essay"), "Біздің көше ұзын");
  return text($("#count")) === "3 сөз"
- Бет қайта ашылса, мәтін де, саны да орнында :: // reload => бет қайта ашылады
  await type($("#essay"), "Көшеде төрт терек бар");
  await reload();
  if ($("#essay").value !== "Көшеде төрт терек бар") return `Бет қайта ашылғанда өрісте «${$("#essay").value}» тұр`;
  return text($("#count")) === "4 сөз"
- Аз сөзбен тапсырылмайды, мәтін сақталады :: await type($("#essay"), "бір екі үш төрт бес алты"); await click($("button"));
  if (sent.length > 0) return "Форма жіберіліп кетті, бет қайта ашылады. Әдепкі әрекетті тоқтат";
  if (text($("#message")) !== "Тағы 4 сөз керек") return `6 сөз жазылды, #message ішінде «${text($("#message"))}» тұр`;
  return $("#essay").value === "бір екі үш төрт бес алты" || "Шығарма қабылданбады, ал мәтін өрістен жоғалып кетті"
- 10 сөз қабылданады, өріс босайды :: await type($("#essay"), "бір екі үш төрт бес алты жеті сегіз тоғыз он"); await click($("button"));
  if (text($("#message")) !== "Шығарма қабылданды") return `10 сөз жазылды, #message ішінде «${text($("#message"))}» тұр`;
  return ($("#essay").value === "" && text($("#count")) === "0 сөз") || `Өрісте «${$("#essay").value}», #count ішінде «${text($("#count"))}» тұр`
- Тапсырылған шығарма қайта шықпайды :: // reload => бет қайта ашылады
  await type($("#essay"), "бір екі үш төрт бес алты жеті сегіз тоғыз он он бір"); await click($("button"));
  if (localStorage.getItem("draft") !== null) return `Қоймада draft жазбасы қалып қойды: «${localStorage.getItem("draft")}»`;
  await reload();
  return $("#essay").value === "" || `Бет қайта ашылғанда ескі шығарма шықты: «${$("#essay").value}»`
=== hints
- Үш сәтті бөлек жаз: бет ашылғанда оқу, `input` кезінде сақтау, `submit` кезінде тексеру.
- Мәтіннің өзі сақталады, JSON керек емес. Бірінші рет `getItem` `null` береді, `?? ""` қой. `textarea` мәтіні де `value` ішінде.
- `submit` ішінде: `const words = countWords(essay.value);`, 10-нан аз болса, хабар жазып, `return`. Әйтпесе `essay.value = ""` және `localStorage.removeItem("draft")`. Санын жаңартуды ұмытпа: код `value` мәнін өзгерткенде `input` оқиғасы болмайды.
=== after
Уақытша жоба жұмысы біткен соң өшірілуі керек, әйтпесе келесі шығарма ескі мәтінмен ашылады. Ал тапсырылған шығарма, әрине, серверге кетуі керек еді, оны fetch сабағында үйренесің.
:::

:::task run
@ level: 3
@ title: Жүгіру күнделігі
=== text
Апта бойғы жүгіруді жазып отыратын күнделік жаса.

- «Қосу» басылғанда `#runs` ішіне `<li>` қосылады: алдымен «Дүйсенбі: 2400 м», сосын «Өшіру» батырмасы;
- қашықтық бос не 100-ден аз болса, жол қосылмайды, `#error` ішінде «Кемінде 100 метр жаз» тұрады. Дұрыс жазба қосылғанда хабар жоғалады;
- `#total` мәтіні - «Барлығы: 5400 м», жазба болмаса, «Әзірге жазба жоқ»;
- «Өшіру» сол бір жолды ғана алып тастайды, екі жазба бірдей болса да;
- бет қайта ашылғанда бәрі орнында: қосылғаны бар, өшірілгені жоқ.
=== start script.js
const form = document.querySelector("form");
const list = document.querySelector("#runs");
const total = document.querySelector("#total");
const error = document.querySelector("#error");

let runs = [];
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Жүгіру күнделігі</h1>
<form novalidate>
  <label for="day">Күні</label>
  <select id="day" name="day">
    <option>Дүйсенбі</option>
    <option>Сейсенбі</option>
    <option>Сәрсенбі</option>
    <option>Бейсенбі</option>
    <option>Жұма</option>
    <option>Сенбі</option>
    <option>Жексенбі</option>
  </select>
  <label for="metres">Қашықтық, метр</label>
  <input id="metres" name="metres" type="number" aria-describedby="error">
  <button type="submit">Қосу</button>
</form>
<p id="error"></p>
<ul id="runs"></ul>
<p id="total"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
label { display: block; margin-top: 10px; }
input, select, button { padding: 6px 10px; font: inherit; }
#error { color: #9b1c1c; }
#runs li { margin-block: 8px; }
#total { font-weight: 700; }
=== ref script.js
const form = document.querySelector("form");
const list = document.querySelector("#runs");
const total = document.querySelector("#total");
const error = document.querySelector("#error");

let runs = JSON.parse(localStorage.getItem("runs")) ?? [];

function render() {
  list.replaceChildren();
  for (const run of runs) {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Өшіру";
    button.dataset.id = run.id;
    row.append(`${run.day}: ${run.metres} м `, button);
    list.append(row);
  }

  const sum = runs.reduce((acc, run) => acc + run.metres, 0);
  total.textContent = runs.length > 0 ? `Барлығы: ${sum} м` : "Әзірге жазба жоқ";
}

function update() {
  localStorage.setItem("runs", JSON.stringify(runs));
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const data = new FormData(form);
  const metres = Number(data.get("metres"));
  if (metres < 100) {
    error.textContent = "Кемінде 100 метр жаз";
    return;
  }

  error.textContent = "";
  runs.push({ id: crypto.randomUUID(), day: data.get("day"), metres });
  update();
  form.reset();
});

list.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  runs = runs.filter((run) => run.id !== button.dataset.id);
  update();
});

render();
=== tests
- Басында «Әзірге жазба жоқ» :: $$("#runs li").length === 0 && text($("#total")) === "Әзірге жазба жоқ"
- Екі жазба қосылып, қосындысы шығады :: await select($("#day"), "Дүйсенбі"); await type($("#metres"), "2400"); await click($("form button"));
  await select($("#day"), "Сәрсенбі"); await type($("#metres"), "3000"); await press($("#metres"), "Enter");
  if (sent.length > 0) return "Форма жіберіліп кетті, бет қайта ашылады. Әдепкі әрекетті тоқтат";
  const rows = $$("#runs li").map(text);
  if (rows.length !== 2 || !rows[0].startsWith("Дүйсенбі: 2400 м") || !rows[1].startsWith("Сәрсенбі: 3000 м")) return `Тізімде: ${rows.join("; ") || "ештеңе жоқ"}`;
  return text($("#total")) === "Барлығы: 5400 м"
- Бос не 50 метр болса, жол қосылмайды :: for (const v of ["", "50"]) {
    await type($("#metres"), v); await click($("form button"));
    if ($$("#runs li").length !== 0) return `Қашықтық «${v}» болса да, жол қосылып кетті`;
    if (text($("#error")) !== "Кемінде 100 метр жаз") return `Қашықтық «${v}» болғанда #error ішінде «${text($("#error"))}» тұр`;
  }
  await type($("#metres"), "100"); await click($("form button"));
  return ($$("#runs li").length === 1 && text($("#error")) === "") || `100 метр қабылдануы керек. Жол саны: ${$$("#runs li").length}, #error: «${text($("#error"))}»`
- Біріншісін өшірсе, екіншісі қалады, қосынды азаяды :: await select($("#day"), "Жұма"); await type($("#metres"), "1500"); await click($("form button"));
  await select($("#day"), "Сенбі"); await type($("#metres"), "4200"); await click($("form button"));
  await click($("#runs li button"));
  const rows = $$("#runs li").map(text);
  return (rows.length === 1 && rows[0].startsWith("Сенбі: 4200 м") && text($("#total")) === "Барлығы: 4200 м") || `Тізімде: ${rows.join("; ") || "ештеңе жоқ"}. ${text($("#total"))}`
- Бірдей екі жазбаның біреуі ғана өшеді :: for (let i = 0; i < 2; i++) { await select($("#day"), "Бейсенбі"); await type($("#metres"), "800"); await click($("form button")); }
  await click($$("#runs li button")[1]);
  return ($$("#runs li").length === 1 && text($("#total")) === "Барлығы: 800 м") || `Екі бірдей жазбаның біреуі өшірілді, тізімде ${$$("#runs li").length} жол қалды. ${text($("#total"))}`
- Бет қайта ашылса, жазбалар орнында, жаңасы да қосылады :: // reload => бет қайта ашылады
  await select($("#day"), "Сейсенбі"); await type($("#metres"), "600"); await click($("form button"));
  await select($("#day"), "Жұма"); await type($("#metres"), "900"); await click($("form button"));
  await reload();
  if ($$("#runs li").length !== 2 || text($("#total")) !== "Барлығы: 1500 м") return `Бет қайта ашылғанда ${$$("#runs li").length} жол тұр, ${text($("#total"))}`;
  await select($("#day"), "Сенбі"); await type($("#metres"), "500"); await click($("form button"));
  return ($$("#runs li").length === 3 && text($("#total")) === "Барлығы: 2000 м") || `Қайта ашылған соң тағы 500 метр қосылды: ${$$("#runs li").length} жол, ${text($("#total"))}`
- Өшірілген жазба қайта шықпайды :: // reload => бет қайта ашылады
  await type($("#metres"), "700"); await click($("form button")); await type($("#metres"), "1100"); await click($("form button"));
  await click($("#runs li button"));
  await reload();
  const rows = $$("#runs li").map(text);
  return (rows.length === 1 && rows[0].includes("1100 м") && text($("#total")) === "Барлығы: 1100 м") || `Бет қайта ашылғанда тізімде: ${rows.join("; ") || "ештеңе жоқ"}. ${text($("#total"))}`
=== hints
- «Кімге не бердім?» мысалының құрылымын ал: `runs` массиві, оны бетке шығаратын `render()`, сақтап, сосын `render()` шақыратын `update()`.
- Қашықтық мәтін болып келеді. `Number(...)` арқылы айналдырып сақтасаң, шарт та, қосынды да дұрыс шығады: бос өрістен 0 келеді, ол 100-ден аз.
- Жазба: `{ id: crypto.randomUUID(), day: data.get("day"), metres }`. Батырмаға `button.dataset.id = run.id` бер де, басылғанда `runs.filter((run) => run.id !== button.dataset.id)` нәтижесін қайтадан `runs` ішіне сал.
=== after
Осы үш бөлік - шағын қосымшаның қаңқасы: дерек, сақтау, бетке шығару. Әрі қарай өзің жалғастыр: ең ұзақ жүгіруді ерекшеле не аптаның мақсатын қой.
:::

:::quiz
1. Адам телефон нөмірін жазды, бірақ `data.get("phone")` `null` берді. HTML-де қандай қате болуы ықтимал?
a) Өрістің `type` мәні `tel` емес, `text` болып тұр
b) Өрісте `id="phone"` бар, ал `name` атрибуты жоқ !
c) Өрісте `required` атрибуты жазылмай қалған
d) `<label>` өріспен `for` арқылы байланыспаған
> `FormData` өрісті `name` арқылы таниды. `required` болмағанда бос өрістен `null` емес, бос мәтін келер еді.

2. Екі өріс бірдей болмаса, код `setCustomValidity("Бірдей емес")` шақырады. Адам түзетті, екеуі бірдей, бірақ форма бәрібір өтпейді. Не жетіспейді?
a) `form.reset()`: форма ескі күйінде қалған
b) `event.preventDefault()`: әдепкі әрекет тоқтамаған
c) `novalidate`: браузердің тексеруі кедергі болып тұр
d) `setCustomValidity("")`: ескі қате өшірілмеген !
> Қолмен қойылған қатені браузер өзі алып тастамайды. `novalidate` қойсаң, форма өтер еді, бірақ онда тексерудің өзі өшіп қалады.

3. `<form>` тегіне `novalidate` қосылды. Не өзгереді?
a) Қатесі бар форма да `submit` оқиғасына жетеді !
b) `required` мен `min` атрибуттары мүлде елеусіз қалады
c) `checkValidity()` әрқашан `true` қайтаратын болады
d) Форманың дерегін браузер емес, сервер тексереді
> Өшетіні - браузердің терезесі мен тоқтатуы ғана. Ережелер орнында: `validity` пен `checkValidity()` бұрынғыдай жауап береді, хабарды сен жазасың.

4. `localStorage.setItem("team", ["Айша", "Ерлан"]);` Сосын `localStorage.getItem("team")` не береді?
a) Екі элементі бар массивтің өзін
b) `[object Object]` деген мәтінді
c) `Айша,Ерлан` деген бір мәтінді !
d) `null`, себебі массив сақталмайды
> Қойма мәнді мәтінге айналдырады, массивтің мәтіні - үтірмен жалғанған элементтері. `[object Object]` кәдімгі объектіден шығады.

5. Мына код әзірлеушінің браузерінде жұмыс істейді, ал жаңа адамда бірден тоқтайды. Неге?
```js
const notes = JSON.parse(localStorage.getItem("notes"));
notes.push("Жаңа жазба");
```
a) Жаңа адамда жазба жоқ, `notes` ішінде `null` тұр !
b) Жаңа адамның браузерінде `localStorage` болмайды
c) `JSON.parse` басқа құрылғының дерегін оқи алмайды
d) Жазбалар жаңа браузерге әлі көшіп үлгерген жоқ
> Әзірлеушіде ескі жазба бар, сондықтан ол қатені көрмейді. Жазбалар басқа браузерге өздігінен ешқашан көшпейді. Соңына `?? []` қойсаң, бос тізімнен басталады.

6. «Өшіру» басылғанда жол беттен кетеді, бірақ бет жаңарғанда қайта шығады. Тыңдаушыда `button.closest("li").remove();` деген жалғыз жол бар. Не істеу керек?
a) `event.preventDefault()` қосып, беттің жаңаруын тоқтату
b) Жолды өшірмей, оған `hidden` атрибутын қою
c) Тыңдаушыға `{ once: true }` параметрін беру
d) Жазбаны массивтен алып, қоймаға қайта жазу !
> `remove()` беттегі элементті ғана өшірді, ал бет қоймадағы дерекпен қайта құрылады. Дерек өзгермесе, жол қайта шыға береді.

7. Ойынның рекорды `localStorage` ішінде тұр. Апта жеңімпазына сыйлық беру үшін осы санға сенуге бола ма?
a) Иә, қойманы тек сайттың өз коды өзгерте алады
b) Жоқ, адам оны өз браузерінде өзгертіп қоя алады !
c) Иә, егер рекорд JSON мәтіні болып сақталса
d) Жоқ, браузер жабылғанда рекорд өшіп қалады
> Қойма `F12` терезесінде ашық тұр, мәнін қолмен өзгертуге болады. JSON қорғаныс емес, жазу пішімі ғана. Ал браузер жабылса да, `localStorage` өшпейді.

8. Формада `name="day"` деген үш жалауша бар, екеуі белгіленген. `Object.fromEntries(new FormData(form))` не береді?
a) `day` кілтінде екі күннен тұратын массив
b) `day` кілтінде `true` деген мән
c) `day` кілтінде соңғы белгіленген күн ғана !
d) `day` кілті мүлде болмайды
> Дерекке екі жұп кіреді, бірақ объектіде бір кілт бір рет тұрады, соңғысы алдыңғысын ауыстырады. Екеуі де керек болса, `getAll("day")` шақыр.
:::
