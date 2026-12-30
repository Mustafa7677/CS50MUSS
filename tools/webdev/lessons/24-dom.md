---
stage: js
title: DOM: бетті кодпен өзгерту
lead: Осыған дейін кодың нәтижесін консольге жазып келді. Енді ол беттің өзімен жұмыс істейді: элементті табады, мәтінін ауыстырады, жаңасын қосады. Сабақ соңында массивтен тұтас рейс тақтасын құрасың.
time: 60
goals:
- Элементті селектормен тауып, мәтінін, класын және атрибутын кодпен өзгерту
- `data-` атрибутындағы мәнді оқып, онымен есеп шығару
- Объектілер массивінен беттегі тізімді құру және оны қайта құру
- Бөтен адам жазған мәтінді бетке қауіпсіз шығару
terms:
- DOM | Document Object Model | Браузер HTML-ден құрып, JavaScript-ке `document` деген атпен беретін элементтер ағашы.
- түйіндер тізімі | NodeList | `querySelectorAll` қайтаратын жиын: ұзындығы бар, `for…of` циклімен жүруге болады, бірақ `map` пен `filter` әдістері жоқ.
- дерек атрибуты | data attribute | Элементтің жанына өз мәнімізді жазып қоятын, аты `data-` деп басталатын орын. Кодта `dataset` арқылы оқылады.
- рендер | render | Деректі алып, беттің бір бөлігін сол дерекке сай басынан құру.
- XSS осалдығы | cross-site scripting | Бөтен адам жіберген мәтіннің ішіндегі код сенің бетіңде орындалып кететін қауіп.
recap:
- `document.querySelector` селекторға сай бірінші элементті береді, таппаса, `null` қайтарады. `querySelectorAll` бәрін жинап береді.
- Мәтінді `textContent`, класты `classList`, атрибутты `href`, `alt`, `hidden` сияқты қасиеттер өзгертеді.
- `data-price` атрибуты кодта `dataset.price` болып оқылады. Мәні әрдайым мәтін, есеп үшін оны `Number` арқылы санға айналдырасың.
- `createElement` жасаған элемент `append` сияқты әдіс шақырылғанша бетте көрінбейді.
- Дерек өзгерсе, тізімді тұтас қайта құр: `replaceChildren()` ішін тазалайды, цикл қайта толтырады.
- Бөтен мәтінді `innerHTML` арқылы шығарма: ішіндегі код орындалып кетуі мүмкін. `textContent` оны жай мәтін күйінде көрсетеді.
---
## Тақтаны код толтырады {#board-first}

[Массивтер сабағында](week-21.html) тізімді бетке `show.js` деген дайын файл шығарған еді. Енді сондай кодты өзің жазасың. Мына беттің HTML-інде бірде-бір автобус жоқ, бос тізім ғана тұр, қалғанын код массивтен құрады.

:::live board
@ note: Массивке `{ route: 61, minutes: 15 }` объектісін қосып, іске қос. HTML-ге тимесең де, тақтада үшінші жол шығады.
=== script.js
const buses = [
  { route: 12, minutes: 4 },
  { route: 37, minutes: 9 },
];

const board = document.querySelector("#board");

for (const bus of buses) {
  const row = document.createElement("li");
  row.textContent = `№${bus.route} автобус ${bus.minutes} минутта келеді`;
  board.append(row);
}
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>«Саябақ» аялдамасы</h1>
<ul id="board"></ul>
=== style.css
#board { list-style: none; padding: 0; }
#board li { padding: 10px 14px; border-bottom: 1px solid #b9c4ad; }
:::

Кодта төрт қадам бар: тізімді табу, жаңа `<li>` жасау, ішіне мәтін жазу, тізімнің соңына қосу. Осы сабақта төртеуін бір-бірлеп үйренесің.

Браузер HTML-ді оқып болған соң, жадында элементтер ағашын құрады. Бұл ағаштың аты - **DOM** (Document Object Model). JavaScript-ке ол `document` деген атпен беріледі. Ағаштағы әр элемент - [объект](week-23.html): оның қасиеттері мен әдістері бар.

Код файлды емес, осы ағашты өзгертеді. `index.html` сол күйі қалады. Бет қайта ашылса, ағаш файлдан жаңадан құрылып, код басынан орындалады.

:::note
Осындай бетті өз компьютеріңде ашып, екі жерге қара. `Ctrl + U` файлдың мәтінін көрсетеді, онда тізім бос. `F12` терезесіндегі Elements бөлімі ағаштың қазіргі күйін көрсетеді, онда `<li>` элементтері тұр.
:::

## Элементті табу {#find}

Элементті өзгерту үшін алдымен оны табу керек. `querySelector` әдісіне [CSS-тен](week-7.html) білетін селекторды бересің.

:::live library
@ view: both
@ note: `"#closed"` орнына `".day"` жаз. Бетте ондай екі абзац бар. Консольге қайсысы шығады?
=== script.js
const title = document.querySelector("h1");
const closed = document.querySelector("#closed");
const days = document.querySelectorAll(".day");

console.log(closed.textContent);
console.log(`Кестеде ${days.length} жол бар`);

title.textContent = "Кітапхана бүгін ашық";
=== index.html
<script src="script.js" defer></script>
<h1>Мектеп кітапханасы</h1>
<p class="day">Дүйсенбі-жұма: 9:00-18:00</p>
<p class="day">Сенбі: 10:00-14:00</p>
<p id="closed">Жексенбі: жабық</p>
:::

`querySelector` селекторға сай бірінші элементті қайтарады. `querySelectorAll` бәрін **түйіндер тізіміне** (NodeList) жинайды. Оның `length` қасиеті бар, `for…of` циклімен жүруге болады. Бірақ бұл массив емес: `map` не `filter` керек болса, `[...days]` деп массивке көшіріп аласың.

`textContent` элементтің ішіндегі мәтінді береді. Оған жаңа мән меншіктесең, бет бірден өзгереді.

:::predict onlyfirst
@ view: console
@ q: Бетте үш баға тұр. Консольге не шығады?
=== index.html
<script src="script.js" defer></script>
<p class="price">350</p>
<p class="price">120</p>
<p class="price">200</p>
=== script.js
document.querySelector(".price").textContent = "0";

const prices = document.querySelectorAll(".price");
console.log([...prices].map((p) => p.textContent).join(" "));
=== options
* 0 0 0
* 350 120 200
*! 0 120 200
* 0
=== why
`querySelector` үш элементтің біріншісін ғана береді, сондықтан бір ғана баға өзгерді. Үшеуін де нөлге айналдыру үшін `querySelectorAll` алып, циклмен жүру керек.
:::

Ал селекторға сай элемент мүлде болмаса ше? `querySelector` қате бермейді, `null` қайтарады. Қате келесі жолда, сол `null` мәніне мәтін жазбақ болғанда шығады.

:::live nothing
@ error: expected
@ note: Алдымен қате хабарын оқы. Сосын селекторға `#` қосып, қайта іске қос.
=== script.js
const temp = document.querySelector("temp");
temp.textContent = "Далада 12 градус";
=== index.html
<script src="script.js" defer></script>
<h1>Метеостанция</h1>
<p id="temp">Дерек күтілуде</p>
:::

Хабардағы `null` сөзі «ондай элемент табылмады» дегенді білдіреді. Код `<temp>` деген тегті іздеді, ал бетте `id="temp"` бар `<p>` тұр.

:::warn
`null` қатесінің жиі кездесетін екі себебі бар. Біріншісі - селектордағы жаңсақтық: `#` не `.` белгісі ұмытылған, id басқаша жазылған.

Екіншісі - код элементтен бұрын орындалған. Мысалдардың `index.html` файлында [бұрыннан таныс](week-17.html) `<script src="script.js" defer></script>` жолы тұр. `defer` сөзін өшірсең, скрипт `<h1>` әлі оқылмай тұрып орындалады да, ештеңе таппайды.
:::

## Мәтін, класс, атрибут {#change}

Табылған элементтің класы мен атрибуты да кодқа бағынады. Мына карточка `weather` объектісіне қарап өзгереді.

:::live weather
@ note: `temp` мәнін 8, `wind` мәнін 5 қыл. Карточканың түсі ауысып, ескерту жоғалады.
=== script.js
const weather = { temp: -6, wind: 17, page: "aqtau.html" };

const card = document.querySelector(".city");

card.querySelector(".temp").textContent = `${weather.temp} градус`;
card.classList.toggle("cold", weather.temp < 0);
card.querySelector(".storm").hidden = weather.wind < 15;
card.querySelector("a").href = weather.page;
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<article class="city">
  <h2>Ақтау</h2>
  <p class="temp"></p>
  <p class="storm" hidden>Қатты жел: жағаға барма</p>
  <a href="#">Апталық болжам</a>
</article>
=== style.css
.city { padding: 16px; border-radius: 12px; background: #fbe7c6; color: #2b2320; }
.city.cold { background: #d5e8f3; }
.storm { font-weight: 700; color: #8f1d1d; }
.city a { color: #1d4e6b; }
:::

`card.querySelector(".temp")` бүкіл беттен емес, тек карточканың ішінен іздейді. Бетте бірнеше карточка болса, осылай шатаспайсың.

| Не өзгереді | Қалай жазылады |
|---|---|
| мәтін | `el.textContent = "Ашық"` |
| класс | `el.classList.add("cold")`, `el.classList.remove("cold")` |
| шарт бойынша класс | `el.classList.toggle("cold", temp < 0)` |
| сілтеме мен сурет | `link.href = "aqtau.html"`, `img.alt = "Тау көлі"` |
| көрінуі | `el.hidden = true` |
| кез келген атрибут | `el.setAttribute("aria-label", "Жабу")` |

`toggle` әдісінің екінші аргументі - шарт. Ол `true` болса, класс қосылады, `false` болса, алынады.

Түсті `card.style.background` арқылы кодтан тікелей беруге де болады. Бірақ онда көріністің жартысы CSS-те, жартысы JavaScript-те қалады. Код класты ауыстырсын, ал сол кластың қалай көрінетінін CSS шешсін.

Элементтің жанына өз мәніңді де жазып қоюға болады: тауардың бағасын, рейстің кодын. Ол үшін аты `data-` деп басталатын **дерек атрибуты** (data attribute) бар. HTML-дегі `data-price` кодта `dataset.price` болып оқылады, `data-bus-stop` - `dataset.busStop`.

:::predict glue
@ view: console
@ q: Екі бағаны қосамыз. Консольге не шығады?
=== index.html
<script src="script.js" defer></script>
<ul>
  <li data-price="350">Дәптер</li>
  <li data-price="120">Қалам</li>
</ul>
=== script.js
let total = 0;

for (const item of document.querySelectorAll("li")) {
  total += item.dataset.price;
}

console.log(total);
=== options
* 470
*! 0350120
* 350120
* NaN
=== why
Атрибуттың мәні әрдайым мәтін. `0 + "350"` қосылмайды, жалғанады да, `"0350"` болады, сосын оған `"120"` тіркеледі. Дұрысы: `total += Number(item.dataset.price)`.
:::

## Жаңа элемент қосу {#create}

`document.createElement("li")` элементті жадта ғана жасайды, бетте ол әлі жоқ. Ағаштың қай жеріне қосылатынын өзің айтасың.

:::live queue
@ note: Соңына `queue.querySelector("li").remove();` жолын қос. Кім кезектен шығады?
=== script.js
const queue = document.querySelector("#queue");

function makePerson(name) {
  const item = document.createElement("li");
  item.textContent = name;
  return item;
}

queue.append(makePerson("Санжар"));
queue.prepend(makePerson("Жәмила апай"));
=== index.html
<script src="script.js" defer></script>
<h2>Дәрігерге кезек</h2>
<ol id="queue">
  <li>Ерлан</li>
  <li>Мадина</li>
</ol>
:::

`append` элементті ішіне, соңына қосады, `prepend` - ішіне, басына. `before` мен `after` элементтің өзінің алдына және артына, яғни сыртына қояды. `remove` ағаштан алып тастайды.

```text
queue.before(x)
<ol id="queue">
  queue.prepend(x)
  <li>Ерлан</li>
  <li>Мадина</li>
  queue.append(x)
</ol>
queue.after(x)
```

:::predict move
@ view: console
@ q: Тізімдегі бірінші адамды тауып, оны `append` әдісіне қайта бердік. Консольге не шығады?
=== index.html
<script src="script.js" defer></script>
<ol id="queue"><li>Дана</li><li>Ерлан</li><li>Мадина</li></ol>
=== script.js
const queue = document.querySelector("#queue");
const first = queue.querySelector("li");

queue.append(first);

console.log([...queue.children].map((li) => li.textContent).join(", "));
=== options
* Дана, Ерлан, Мадина, Дана
* Дана, Ерлан, Мадина
* Ерлан, Мадина
*! Ерлан, Мадина, Дана
=== why
Бір элемент ағаштың екі жерінде қатар тұра алмайды. `append` дайын элементті көшірмейді, жаңа орнына ауыстырады. `queue.children` - тізімнің ішіндегі элементтер.
:::

## Деректен тізім құру {#list}

Дерек жиі өзгереді: тауар бітеді, рейс кешігеді. Әр өзгерісте беттегі жолдарды бір-бірлеп түзеткеннен гөрі, тізімді тұтас қайта құрған оңай. Беттің бір бөлігін деректен осылай басынан құруды **рендер** (render) дейді, оны істейтін функцияны да көбіне `render` деп атайды.

:::live fair
@ note: `list.replaceChildren();` жолын өшіріп, іске қос. Тізімде неге бес жол шықты?
=== script.js
const goods = [
  { name: "Алма", kg: 40 },
  { name: "Сәбіз", kg: 0 },
  { name: "Бал", kg: 12 },
];

const list = document.querySelector("#goods");
const count = document.querySelector("#count");

function render(items) {
  list.replaceChildren();

  for (const item of items) {
    const row = document.createElement("li");
    row.textContent = `${item.name}: ${item.kg} кг`;
    list.append(row);
  }

  count.textContent = items.length > 0 ? `Тауар түрі: ${items.length}` : "Тауар қалмады";
}

render(goods);
render(goods.filter((item) => item.kg > 0));
=== index.html
<script src="script.js" defer></script>
<h1>Күзгі жәрмеңке</h1>
<p id="count"></p>
<ul id="goods"></ul>
:::

`replaceChildren()` тізімнің ішін түгел тазалайды, сосын цикл оны қайта толтырады. Функция екі рет шақырылды, бірақ бетте соңғы нәтиже ғана тұр.

Бос массивті де ұмытпа. Тауар қалмаса, адам аппақ бетке қарап отырмауы керек, сондықтан `count` ондайда басқа сөз жазады.

:::deep бір жолмен толтыру
`replaceChildren` жақшасына элементтер берсең, ескісін өшіріп, орнына соларды қояды. Ал әр объектіден элемент жасайтын функция болса, цикл де керек емес:

```js
list.replaceChildren(...items.map(makeRow));
```

`map` элементтер массивін береді, ал `...` оны бөлек аргументтерге жаяды. Екі тәсілдің нәтижесі бірдей, өзіңе түсініктісін қолдан.
:::

## Бөтен мәтін және innerHTML {#safe}

`innerHTML` деген қасиет те бар: ол берілген мәтінді HTML деп оқып, элементтерге айналдырады. Ыңғайлы көрінеді, бірақ мәтінді бөтен адам жазса, қауіпті. Мына пікірді сайтқа келуші жіберді.

:::live comment
@ note: Кодта тақырыпқа тиетін жол жоқ, ал тақырып өзгеріп кетті. `innerHTML` сөзін `textContent` қылып, қайта іске қос.
=== script.js
const comment = `<img src="x" onerror="document.querySelector('h1').textContent = 'Сайт бұзылды'">`;

document.querySelector("#comment").innerHTML = comment;
=== index.html
<script src="script.js" defer></script>
<h1>Кітап туралы пікірлер</h1>
<p id="comment"></p>
:::

Пікірдің ішінде сөз емес, `<img>` тегі бар. Ондай сурет жоқ, сондықтан браузер `onerror` атрибутындағы кодты орындады. Осылай бөтен код сенің бетіңде іске қосылады: мәтінді өзгертеді, жалған форма шығарады, сақталған деректі оқиды. Бұл **XSS осалдығы** (cross-site scripting) деп аталады.

`textContent` мәтінді ешқашан HTML деп оқымайды: `<img` деген таңбалар бетте сол күйі, мәтін болып көрінеді. Сондықтан адам жазған, файлдан не серверден келген кез келген мәтінді `textContent` арқылы шығар. `innerHTML` тек өзің жазған, ішінде сырттан келген дерек жоқ мәтінге жарайды.

:::deep `<script>` тегін ғана өшіру неге жеткіліксіз
Пікірден `<script>` сөзін іздеп, өшіріп тастау ойға келуі мүмкін. Бірақ жоғарыдағы пікірде ондай тег жоқ, код атрибуттың ішінде тұр. Ондай жолдар көп: әр тегтің өз атрибуттары бар, бәрін қолмен қуып жете алмайсың. Сенімдісі - мәтінді HTML-ге айналдырмау.
:::

:::task rink
@ level: 1
@ title: Мұз айдынының тақтайшасы
=== text
Мұз айдынының бетінде кешегі мәлімет тұр. HTML-ге тимей, `script.js` ішінде жаңарт:

- `.today` элементінің мәтіні «Бүгін ашық» болсын және оған `open` класы қосылсын;
- `#ice` элементінің мәтіні «Мұз қалыңдығы: 14 см» болсын. Санды қолмен жазба, `rink` объектісінен ал.
=== start script.js
const rink = { ice: 14 };

// Екі элементті осы жерде тауып, өзгерт
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Мұз айдыны</h1>
<p class="today">Кеше жабық болды</p>
<p id="ice">Мұз қалыңдығы белгісіз</p>
=== ro style.css
.open { color: #1c6236; font-weight: 700; }
=== ref script.js
const rink = { ice: 14 };

const today = document.querySelector(".today");
today.textContent = "Бүгін ашық";
today.classList.add("open");

document.querySelector("#ice").textContent = `Мұз қалыңдығы: ${rink.ice} см`;
=== tests
- `.today` мәтіні «Бүгін ашық» :: text($(".today")) === "Бүгін ашық"
- `.today` элементінде `open` класы бар :: $(".today").classList.contains("open") || "Класты classList.add арқылы қос, атын нүктесіз жаз"
- `#ice` мәтіні «Мұз қалыңдығы: 14 см» :: text($("#ice")) === "Мұз қалыңдығы: 14 см"
- Объектідегі сан 21 болса, беттегі сан да 21 болады :: const again = document.createElement("script");
  again.textContent = "{" + src("script.js").replace(/\b14\b/, "21") + "}";
  document.head.append(again);
  return text($("#ice")) === "Мұз қалыңдығы: 21 см" || `Объектіде 21, ал бетте «${text($("#ice"))}» тұр. Санды rink.ice арқылы ал`
=== hints
- Екі элементті де `document.querySelector` табады. Біреуінде класс, екіншісінде id бар, селекторлары сәйкесінше `.` және `#` белгісінен басталады.
- Мәтінді `textContent` қасиетіне меншіктейсің, класты `classList.add` қосады.
- Екінші мәтін - үлгі литерал: кері тырнақша ішінде `Мұз қалыңдығы: ${rink.ice} см` деп жазасың.
=== after
`.today` элементін айнымалыға сақтап алсаң, оны екінші рет іздемейсің. Бір элементке бірнеше рет тисең, осылай еткен дұрыс.
:::

:::task shelf
@ level: 1
@ title: Таусылған тауарлар
=== text
Ауыл дүкенінің бетінде әр тауардың `data-left` атрибутына қанша қалғаны жазылған. Код мынаны істесін:

- қалғаны 0 болған тауарларға ғана `sold` класын қос;
- `#types` элементіне қолда бар тауар түрінің санын жаз: «Сатуда 3 түрлі тауар бар». Санды код есептеп шығарсын.
=== start script.js
for (const item of document.querySelectorAll("li")) {
  // item.dataset.left - қалған саны
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Ауыл дүкені</h1>
<ul>
  <li data-left="8">Сүт</li>
  <li data-left="0">Қаймақ</li>
  <li data-left="14">Нан</li>
  <li data-left="0">Ірімшік</li>
  <li data-left="3">Айран</li>
</ul>
<p id="types"></p>
=== ro style.css
.sold { color: #6b625c; text-decoration: line-through; }
=== ref script.js
let types = 0;

for (const item of document.querySelectorAll("li")) {
  const left = Number(item.dataset.left);
  item.classList.toggle("sold", left === 0);
  if (left > 0) {
    types += 1;
  }
}

document.querySelector("#types").textContent = `Сатуда ${types} түрлі тауар бар`;
=== tests
- «Қаймақ» пен «Ірімшік» белгіленген :: eq($$(".sold").map(text), ["Қаймақ", "Ірімшік"]) || ($$(".sold").length === 0 ? "Ешбір тауар белгіленбеді. dataset.left мәні сан емес, мәтін екенін ескер" : `Қазір белгіленгені: ${$$(".sold").map(text).join(", ")}`)
- Қалған үш тауарда `sold` класы жоқ :: $$("li").filter((li) => !li.classList.contains("sold")).length === 3
- `#types` мәтіні «Сатуда 3 түрлі тауар бар» :: text($("#types")) === "Сатуда 3 түрлі тауар бар"
- Сүт таусылса, код 2 түр деп есептейді :: $("li").dataset.left = "0";
  $("#types").textContent = "";
  const again = document.createElement("script");
  again.textContent = "{" + src("script.js") + "}";
  document.head.append(again);
  return text($("#types")) === "Сатуда 2 түрлі тауар бар"
=== hints
- Цикл дайын тұр: `item` кезекпен әр `<li>` болады. Оның қалғанын `item.dataset.left` береді.
- `dataset.left` - мәтін. Оны `Number(...)` арқылы санға айналдырып, нөлмен салыстыр.
- Класс үшін: `item.classList.toggle("sold", left === 0)`. Санау үшін циклден бұрын `let types = 0` жаз да, `left > 0` болғанда бірге арттыр.
=== after
`toggle` екінші аргументімен `if` пен `else` орнын басты: шарт орындалса, класс бар, әйтпесе жоқ.
:::

:::task poster
@ level: 2
@ title: Театр афишасы
=== text
Мектеп театрының беті апта сайын жаңарады. Объектіні алып, бетті толтыратын `showPlay(play)` функциясын аяқта:

- `h2` мәтіні - `play.title`, `.when` мәтіні - `play.when`;
- суреттің `src` мәні - `play.image`, `alt` мәні - `play.alt`;
- `.buy` сілтемесі `play.page` мекенжайына апарады;
- `play.tickets` нөлге тең болса, `.buy` жасырылып, `.none` көрінеді. Билет бар болса, керісінше.

Функция басқа қойылыммен қайта шақырылғанда да бәрі дұрыс ауысуы керек.
=== start script.js
const thisWeek = {
  title: "Жұлдызды түн",
  when: "Бейсенбі, 18:30",
  image: "night.svg",
  alt: "Түнгі аспан астындағы киіз үй",
  page: "bilet-1.html",
  tickets: 0,
};

function showPlay(play) {
  document.querySelector("h2").textContent = play.title;
}

showPlay(thisWeek);
=== ro index.html
<script src="script.js" defer></script>
<article>
  <img src="empty.svg" alt="" width="240" height="120">
  <h2>Қойылым</h2>
  <p class="when"></p>
  <a class="buy" href="#">Билет алу</a>
  <p class="none" hidden>Билет қалмады</p>
</article>
=== ro empty.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120">
  <rect width="240" height="120" fill="#d9d2c5"/>
</svg>
=== ro night.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120">
  <rect width="240" height="120" fill="#1c2b4a"/>
  <circle cx="196" cy="28" r="12" fill="#f3e3a7"/>
  <circle cx="60" cy="24" r="2" fill="#fff"/>
  <circle cx="110" cy="38" r="2" fill="#fff"/>
  <path d="M70 100v-26l40-22 40 22v26z" fill="#e8dcc4"/>
  <path d="M102 100v-20h16v20z" fill="#8a3b2a"/>
</svg>
=== ref script.js
const thisWeek = {
  title: "Жұлдызды түн",
  when: "Бейсенбі, 18:30",
  image: "night.svg",
  alt: "Түнгі аспан астындағы киіз үй",
  page: "bilet-1.html",
  tickets: 0,
};

function showPlay(play) {
  document.querySelector("h2").textContent = play.title;
  document.querySelector(".when").textContent = play.when;

  const image = document.querySelector("img");
  image.src = play.image;
  image.alt = play.alt;

  const buy = document.querySelector(".buy");
  buy.href = play.page;
  buy.hidden = play.tickets === 0;
  document.querySelector(".none").hidden = play.tickets > 0;
}

showPlay(thisWeek);
=== tests
- Атауы мен уақыты шығып тұр :: (text($("h2")) === "Жұлдызды түн" && text($(".when")) === "Бейсенбі, 18:30") || `Қазір: «${text($("h2"))}», «${text($(".when"))}»`
- Суреттің файлы мен балама мәтіні ауысқан :: ($("img").getAttribute("src") === "night.svg" && $("img").alt === "Түнгі аспан астындағы киіз үй") || `src: ${$("img").getAttribute("src")}, alt: «${$("img").alt}»`
- Сілтеме `bilet-1.html` бетіне апарады :: $(".buy").getAttribute("href") === "bilet-1.html"
- Билет жоқта «Билет алу» жасырын, «Билет қалмады» көрініп тұр :: (css($(".buy"), "display") === "none" && css($(".none"), "display") !== "none") || "Бір элементті жасырып, екіншісін көрсету керек: hidden қасиетін екеуіне де бер"
- Екінші қойылымда бәрі ауысады :: showPlay({ title: "Қобыз үні", when: "Жұма, 17:00", image: "empty.svg", alt: "Сұр шымылдық", page: "bilet-2.html", tickets: 25 });
  if (text($("h2")) !== "Қобыз үні" || text($(".when")) !== "Жұма, 17:00") return "Атауы не уақыты ескі күйінде қалды";
  if ($("img").getAttribute("src") !== "empty.svg" || $("img").alt !== "Сұр шымылдық") return "Сурет ескі күйінде қалды";
  if ($(".buy").getAttribute("href") !== "bilet-2.html") return "Сілтеме ескі бетке апарып тұр";
  if (css($(".buy"), "display") === "none") return "25 билет бар, бірақ «Билет алу» әлі жасырын";
  return css($(".none"), "display") === "none" || "25 билет бар, бірақ «Билет қалмады» жоғалмады"
=== hints
- `h2` жолы - үлгі. Қалған элементтерді де солай табасың, тек өзгеретін қасиеті басқа: `textContent`, `src`, `alt`, `href`, `hidden`.
- `hidden` - `true` не `false` қабылдайтын қасиет. Оған бірден шарттың нәтижесін бере аласың.
- Билет бөлігі екі жол: `buy.hidden = play.tickets === 0` және `none.hidden = play.tickets > 0`. Мұнда `buy` мен `none` - алдын ала табылған элементтер.
=== after
`if` ішінде тек «жасыру» жазылса, билет қайта пайда болғанда сілтеме жасырын қалар еді. Екі күй де айтылған функция қанша рет шақырылса да, дұрыс жұмыс істейді.
:::

:::task hike
@ level: 2
@ type: fix
@ title: Жорық тізімі бос тұр
=== text
Санжар тауға алатын заттарын бетке шығармақ болды, бірақ тізім бос. Кодта үш қате бар: біріншісі қате хабарымен тоқтатады, қалған екеуі үнсіз.

Дұрысталған бетте `#things` тізімінде төрт `<li>` тұрады: «Су», «Қолшам», «Қолғап», «Сіріңке». Әрқайсысында `thing` класы бар, сондықтан алдында жасыл белгі шығады.
=== start script.js
const things = ["Су", "Қолшам", "Қолғап", "Сіріңке"];
const list = document.querySelector("things");

for (const thing of things) {
  const item = document.createElement("li");
  item.textContent = thing;
  item.classList.add(".thing");
  list.append("item");
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Рюкзакқа не саламыз</h1>
<ul id="things"></ul>
=== ro style.css
#things { list-style: none; padding: 0; }
.thing { padding: 8px 0; }
.thing::before { content: "✓ "; color: #1c6236; }
=== ref script.js
const things = ["Су", "Қолшам", "Қолғап", "Сіріңке"];
const list = document.querySelector("#things");

for (const thing of things) {
  const item = document.createElement("li");
  item.textContent = thing;
  item.classList.add("thing");
  list.append(item);
}
=== tests
- Тізімде төрт `<li>` бар :: $$("#things li").length === 4 || (text($("#things")).includes("item") ? "Тізімге элемент емес, «item» деген сөз қосылып жатыр. Тырнақшаға қара" : `Тізімдегі <li> саны: ${$$("#things li").length}. Консольдегі қатені оқы`)
- Заттар ретімен тұр :: eq($$("#things li").map(text), ["Су", "Қолшам", "Қолғап", "Сіріңке"])
- Әр затта `thing` класы бар :: ($$("#things .thing").length === 4) || "classList ішінде кластың аты нүктесіз жазылады"
- Тізімде артық мәтін жоқ :: text($("#things")) === "СуҚолшамҚолғапСіріңке"
=== hints
- Бірінші қатені консоль айтады: `null` мәнінде `append` жоқ. Демек `list` табылмаған, селекторын HTML-мен салыстыр.
- Енді тізімде «item» деген сөз төрт рет шықты. Тырнақша ішіндегі `"item"` - мәтін, ал саған айнымалы керек.
- Нүкте тек селекторда керек: `querySelector(".thing")`. Класс қосқанда аты ғана жазылады: `classList.add("thing")`.
=== after
Екінші мен үшінші қатеде консоль үнсіз қалды: `append` мәтінді де қабылдайды, ал `.thing` - рұқсат етілген класс аты. Мұндайда нәтижеге қарап, «код нақты не істеді?» деп сұра.
:::

:::task dough
@ level: 2
@ title: Бауырсақ қанша адамға?
=== text
Бауырсақтың рецепті 4 адамға жазылған. `showRecipe(people)` функциясы мөлшерді адам санына қарай есептеп, бетке шығарсын:

- `#people` мәтіні: «6 адамға»;
- `#parts` тізімінде әр өнім бөлек `<li>`, мысалы 6 адамға «Ұн: 750 г»;
- функция қайта шақырылса, тізімде жаңа есеп қана тұрады, ескі жолдар қалмайды.
=== start script.js
const base = [
  { name: "Ұн", amount: 500, unit: "г" },
  { name: "Сүт", amount: 200, unit: "мл" },
  { name: "Жұмыртқа", amount: 2, unit: "дана" },
];

function showRecipe(people) {
  // base ішіндегі мөлшер - 4 адамға
}

showRecipe(6);
=== ro index.html
<script src="script.js" defer></script>
<h1>Бауырсақ</h1>
<p id="people"></p>
<ul id="parts"></ul>
=== ref script.js
const base = [
  { name: "Ұн", amount: 500, unit: "г" },
  { name: "Сүт", amount: 200, unit: "мл" },
  { name: "Жұмыртқа", amount: 2, unit: "дана" },
];

function showRecipe(people) {
  document.querySelector("#people").textContent = `${people} адамға`;

  const parts = document.querySelector("#parts");
  parts.replaceChildren();

  for (const part of base) {
    const item = document.createElement("li");
    item.textContent = `${part.name}: ${(part.amount / 4) * people} ${part.unit}`;
    parts.append(item);
  }
}

showRecipe(6);
=== tests
- Бет ашылғанда «6 адамға» деп тұр :: text($("#people")) === "6 адамға"
- 6 адамға есептелген үш өнім бар :: eq($$("#parts li").map(text), ["Ұн: 750 г", "Сүт: 300 мл", "Жұмыртқа: 3 дана"])
- 2 адамға қайта шақырса, жаңа есеп қана қалады :: showRecipe(2);
  const now = $$("#parts li").map(text);
  if (now.length > 3) return `Тізімде ${now.length} жол тұр: ескілері өшпеген`;
  return text($("#people")) === "2 адамға" && eq(now, ["Ұн: 250 г", "Сүт: 100 мл", "Жұмыртқа: 1 дана"])
- Бастапқы рецепт бұзылмаған: 4 адамға 500 г ұн :: showRecipe(10); showRecipe(4);
  return text($("#parts li")) === "Ұн: 500 г" || `4 адамға «${text($("#parts li"))}» шықты. base массивін өзгертпей, мөлшерді бөлек есепте`
=== hints
- Бір адамға қанша керек? Мөлшерді 4-ке бөл, сосын `people` санына көбейт.
- Тізімді толтырар алдында `parts.replaceChildren()` шақыр, сосын `base` бойынша цикл жаз.
- Циклдің ішінде: `createElement("li")`, сосын мәтіні `${part.name}: ${(part.amount / 4) * people} ${part.unit}`, соңында `parts.append(item)`.
=== after
Дерек пен көрініс бөлек тұр: `base` ешқашан өзгермейді, ал бет әр шақыруда содан қайта есептеледі. Сондықтан қателік жиналып қалмайды.
:::

:::task guestbook
@ level: 2
@ title: Музейдің қонақ кітабы
=== text
Музейге келгендер сайттағы қонақ кітабына пікір жазады. `showNotes(list)` функциясы пікірлерді `#book` ішіне шығарсын:

- әр пікір - бір `<article>`, ішінде аты `<h3>`, мәтіні `<p>` болып тұрады;
- адам пікіріне тег жазса, ол жазылған күйінде, мәтін болып көрінеді;
- массив бос болса, `#book` ішінде жалғыз `<p>` тұрады: «Әзірге пікір жоқ»;
- функция қайта шақырылса, ескі пікірлер қалмайды.
=== start script.js
const notes = [
  { name: "Дәурен", text: "Күміс бұйымдар залы ұнады" },
  { name: "Белгісіз қонақ", text: "<h1>ЖЕҢІЛДІК! БАСЫҢДАР!</h1>" },
];

function showNotes(list) {
  const book = document.querySelector("#book");
}

showNotes(notes);
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h2>Қонақ кітабы</h2>
<div id="book"></div>
=== ro style.css
article { padding: 4px 14px; margin-block: 10px; border-left: 4px solid #a87b2d; }
=== ref script.js
const notes = [
  { name: "Дәурен", text: "Күміс бұйымдар залы ұнады" },
  { name: "Белгісіз қонақ", text: "<h1>ЖЕҢІЛДІК! БАСЫҢДАР!</h1>" },
];

function makeText(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function showNotes(list) {
  const book = document.querySelector("#book");
  book.replaceChildren();

  if (list.length === 0) {
    book.append(makeText("p", "Әзірге пікір жоқ"));
    return;
  }

  for (const note of list) {
    const card = document.createElement("article");
    card.append(makeText("h3", note.name), makeText("p", note.text));
    book.append(card);
  }
}

showNotes(notes);
=== tests
- Екі пікір екі `<article>` болып тұр :: $$("#book article").length === 2
- Аттары `<h3>`, мәтіндері `<p>` ішінде :: (eq($$("#book article h3").map(text), ["Дәурен", "Белгісіз қонақ"]) && text($("#book article p")) === "Күміс бұйымдар залы ұнады") || "Әр <article> ішінде бір <h3> және бір <p> болуы керек"
- Пікірдегі тег мәтін болып көрінеді :: ($$("#book h1").length === 0 && text($$("#book article p")[1]) === "<h1>ЖЕҢІЛДІК! БАСЫҢДАР!</h1>") || "Пікірдің ішінен шынымен <h1> элементі жасалып кетті не мәтіні өзгерді"
- Атындағы тег те орындалмайды :: showNotes([{ name: "<b>Ерлан</b>", text: "Жақсы" }]);
  return ($$("#book b").length === 0 && text($("#book h3")) === "<b>Ерлан</b>") || "Атын да textContent арқылы шығар"
- Қайта шақырса, ескі пікір қалмайды :: showNotes([{ name: "Алуа", text: "Қайта келемін" }]);
  return ($$("#book article").length === 1 && text($("#book h3")) === "Алуа") || `Бір пікір болуы керек, қазір ${$$("#book article").length}`
- Бос массивте «Әзірге пікір жоқ» шығады :: showNotes([]);
  return ($$("#book article").length === 0 && $$("#book > p").length === 1 && text($("#book")) === "Әзірге пікір жоқ") || `Қазір #book ішінде «${text($("#book"))}» тұр`
=== hints
- Бір пікірге үш элемент керек: сыртқы `<article>`, оның ішіне `<h3>` пен `<p>`. Ішкілерін алдымен `<article>` ішіне қос, сосын оны `book` ішіне.
- Аты мен мәтінін `innerHTML` емес, `textContent` арқылы жаз. Бос массивті функцияның басында бөлек тексер.
- Басы мынадай: `book.replaceChildren();`, сосын `if (list.length === 0)` ішінде абзац жасап қосасың да, `return` арқылы шығасың.
=== after
Жарнама жазған қонақ ештеңеге жете алмады: оның тегтері бетте әріп болып қалды. Тегтерді іздеп өшірген жоқсың, тек мәтінді мәтін күйінде шығардың.
:::

:::task airport
@ level: 3
@ title: Әуежай тақтасы
=== text
`showFlights(flights, now)` функциясы әлі ұшпаған рейстерді тақтаға шығарады. `now` - қазіргі уақыт, мысалы `"09:30"`. Уақыты `now` мәнінен ерте рейс тақтаға шықпайды.

- `#flights` тізімінде рейстер ұшу уақыты бойынша, ертесінен кешіне қарай тұрады;
- әр рейс - `<li>`, мәтіні: «10:15 Ақтау, 4-қақпа»;
- оның `data-code` атрибутында рейстің коды тұрады;
- кешіккен рейсте (`late` мәні `true`) `late` класы, ал тізімдегі бірінші рейсте ғана `next` класы бар;
- `#left` мәтіні: «Қалған рейс: 3». Рейс қалмаса, тізім бос, `#left` мәтіні: «Бүгін басқа рейс жоқ»;
- функцияға берілген массивтің реті бұзылмайды.
=== start script.js
const today = [
  { code: "KZ 214", city: "Шымкент", time: "13:40", gate: 2, late: false },
  { code: "KZ 105", city: "Астана", time: "07:20", gate: 1, late: false },
  { code: "KZ 318", city: "Ақтау", time: "10:15", gate: 4, late: true },
  { code: "KZ 402", city: "Өскемен", time: "18:05", gate: 3, late: false },
];

function showFlights(flights, now) {
  // Сүз, сұрыпта, тазала, толтыр
}

showFlights(today, "09:30");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Ұшып шығу</h1>
<p id="left"></p>
<ol id="flights"></ol>
=== ro style.css
#flights { list-style: none; padding: 0; }
#flights li { padding: 10px 14px; border-left: 5px solid #8b98a5; margin-block: 6px; }
#flights .next { border-color: #1c6236; font-weight: 700; }
#flights .late::after { content: " (кешігеді)"; color: #8f1d1d; }
=== ref script.js
const today = [
  { code: "KZ 214", city: "Шымкент", time: "13:40", gate: 2, late: false },
  { code: "KZ 105", city: "Астана", time: "07:20", gate: 1, late: false },
  { code: "KZ 318", city: "Ақтау", time: "10:15", gate: 4, late: true },
  { code: "KZ 402", city: "Өскемен", time: "18:05", gate: 3, late: false },
];

function showFlights(flights, now) {
  const rest = flights
    .filter((flight) => flight.time >= now)
    .toSorted((a, b) => (a.time < b.time ? -1 : 1));

  const list = document.querySelector("#flights");
  list.replaceChildren();

  for (const flight of rest) {
    const row = document.createElement("li");
    row.textContent = `${flight.time} ${flight.city}, ${flight.gate}-қақпа`;
    row.dataset.code = flight.code;
    row.classList.toggle("late", flight.late);
    row.classList.toggle("next", flight === rest[0]);
    list.append(row);
  }

  document.querySelector("#left").textContent =
    rest.length > 0 ? `Қалған рейс: ${rest.length}` : "Бүгін басқа рейс жоқ";
}

showFlights(today, "09:30");
=== tests
- 09:30-да үш рейс уақыт ретімен тұр :: eq($$("#flights li").map(text), ["10:15 Ақтау, 4-қақпа", "13:40 Шымкент, 2-қақпа", "18:05 Өскемен, 3-қақпа"])
- Әр жолда рейс коды сақталған :: eq($$("#flights li").map((li) => li.dataset.code), ["KZ 318", "KZ 214", "KZ 402"]) || "Кодты dataset.code арқылы жаз"
- `next` класы тек бірінші жолда :: eq($$("#flights li").map((li) => li.classList.contains("next")), [true, false, false])
- `late` класы тек кешіккен рейсте :: eq($$("#flights .late").map((li) => li.dataset.code), ["KZ 318"])
- Қалған рейс саны жазылған :: text($("#left")) === "Қалған рейс: 3"
- Уақыт өткен сайын тақта қысқарады :: showFlights(today, "13:40");
  if ($$("#flights li").length > 2) return `13:40-та екі рейс қалуы керек, тақтада ${$$("#flights li").length} жол тұр`;
  return (eq($$("#flights li").map((li) => li.dataset.code), ["KZ 214", "KZ 402"]) && $("#flights li").classList.contains("next") && text($("#left")) === "Қалған рейс: 2") || "13:40-та ұшатын рейс әлі тақтада тұруы және next болуы керек"
- Рейс қалмаса, тізім бос, хабар бар :: showFlights(today, "22:00");
  return ($$("#flights li").length === 0 && text($("#left")) === "Бүгін басқа рейс жоқ") || `Тізімде ${$$("#flights li").length} жол, #left мәтіні «${text($("#left"))}»`
- Бастапқы массив өзгермеген :: { const list = [{ code: "B", city: "Орал", time: "20:00", gate: 1, late: false }, { code: "A", city: "Атырау", time: "06:00", gate: 2, late: false }]; showFlights(list, "05:00"); return eq(list.map((x) => x.code), ["B", "A"]) || "sort массивтің өзін ауыстырады, toSorted көшірмесін береді"; }
=== hints
- Екіге бөл. Алдымен DOM-ға тимей, керек рейстердің массивін дайында: `filter`, сосын `toSorted`. Тек содан кейін бетке шығар.
- Сағат екі таңбамен жазылғандықтан, уақытты мәтін күйінде салыстыруға болады: `"09:30" < "10:15"` дұрыс жауап береді.
- Дайын массив `rest` болса, `next` класы үшін шарт - `flight === rest[0]`, код үшін `row.dataset.code = flight.code`.
=== after
Функцияның бірінші жартысы тек дерекпен, екіншісі тек бетпен жұмыс істейді. Осылай бөлсең, қате қай жартысында екені бірден көрінеді.
:::

:::task collection
@ level: 3
@ title: Өз топтамаң
=== text
Тақырыбын өзің таңда: құстар, тау шыңдары, қала тарихы, ескі тиындар. Дерегің `items` массивінде тұрады, оны бетке `render(list)` функциясы шығарады.

- `items` ішінде кемінде 4 объект бар, әрқайсысында кемінде 3 өріс, біреуінің аты - `title`;
- `render` әр объектіден `#cards` ішіне бір `<article class="card">` құрады. Карточкада `<h2>` ішінде `title` және кемінде бір `<p>` тұрады;
- бір шартты өзің ойлап тап: оған сай карточкаларға `top` класы қосылады. `items` ішінде сай келетіні де, келмейтіні де болсын;
- `#count` мәтінінде карточкалардың саны бар;
- бос массив берілсе, `#cards` ішінде «Ештеңе табылмады» жазуы тұрады;
- бет ашылғанда `items` толық көрініп тұрады.

Түстерін `style.css` ішінде өзіңе ұнайтындай өзгерт.
=== start script.js
const items = [
  { title: "Мұзтау", height: 4506, place: "Алтай" },
];

function render(list) {
  const cards = document.querySelector("#cards");
}

render(items);
=== start index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Тау шыңдары</h1>
<p id="count"></p>
<div id="cards"></div>
=== start style.css
#cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
.card { padding: 14px; border-radius: 10px; background: #ece6da; color: #2b2320; }
.top { outline: 3px solid #a87b2d; }
=== ref script.js
const items = [
  { title: "Мұзтау", height: 4506, place: "Алтай" },
  { title: "Ақсораң", height: 1565, place: "Қызыларай" },
  { title: "Бектауата", height: 1213, place: "Балқаш маңы" },
  { title: "Көкшетау", height: 947, place: "Бурабай" },
];

function makeCard(item) {
  const card = document.createElement("article");
  card.className = "card";
  card.classList.toggle("top", item.height > 1500);

  const title = document.createElement("h2");
  title.textContent = item.title;

  const info = document.createElement("p");
  info.textContent = `${item.place}, ${item.height} м`;

  card.append(title, info);
  return card;
}

function render(list) {
  const cards = document.querySelector("#cards");
  cards.replaceChildren(...list.map(makeCard));

  if (list.length === 0) {
    cards.textContent = "Ештеңе табылмады";
  }
  document.querySelector("#count").textContent = `Барлығы: ${list.length}`;
}

render(items);
=== tests
- `items` ішінде кемінде 4 толық объект бар :: Array.isArray(items) && items.length >= 4 && items.every((x) => x && typeof x.title === "string" && x.title && Object.keys(x).length >= 3) || "Әр объектіде title және тағы кемінде екі өріс болуы керек, объект саны 4 не одан көп"
- Әр объектіге бір карточка :: ($$("#cards article.card").length === items.length) || `Карточка саны ${$$("#cards article.card").length}, массивте ${items.length} объект бар`
- Карточкада `<h2>` мен `<p>` бар :: $$("#cards .card").length > 0 && $$("#cards .card").every((c, i) => text(c.querySelector("h2")) === items[i].title.replace(/\s+/g, " ").trim() && c.querySelector("p") && text(c.querySelector("p")) !== "") || "Әр карточканың <h2> мәтіні сол объектінің title мәніне тең болып, <p> бос болмауы керек"
- `top` класы бәрінде емес, бірақ біреуінде бар :: ($$("#cards .top").length > 0 && $$("#cards .top").length < $$("#cards .card").length) || `Карточка саны ${$$("#cards .card").length}, top класы барлары ${$$("#cards .top").length}`
- `#count` ішінде карточка саны бар :: new RegExp("(^|\\D)" + items.length + "(\\D|$)").test(text($("#count"))) || `#count мәтінінде ${items.length} саны жоқ: «${text($("#count"))}»`
- Екі объектімен қайта шақырса, екі карточка қалады :: render(items.slice(1, 3));
  return ($$("#cards .card").length === 2 && text($("#cards h2")) === items[1].title.replace(/\s+/g, " ").trim() && /(^|\D)2(\D|$)/.test(text($("#count")))) || `Карточка саны ${$$("#cards .card").length}, #count мәтіні «${text($("#count"))}»`
- Бос массивте хабар шығады, кейін қайта толады :: render([]);
  if (!text($("#cards")).includes("Ештеңе табылмады") || $$("#cards .card").length) return `Бос массивте #cards ішінде «${text($("#cards"))}» тұр`;
  render(items);
  return ($$("#cards .card").length === items.length && !text($("#cards")).includes("Ештеңе табылмады")) || "Хабар карточкалармен бірге қалып қойды"
- Дерек ішіндегі тег мәтін болып шығады :: render([{ ...items[0], title: "<i>Сынақ</i>" }]);
  return ($$("#cards i").length === 0 && text($("#cards h2")) === "<i>Сынақ</i>") || "title мәнін textContent арқылы шығар"
=== hints
- Алдымен массивті толтыр. Әр объектіде бірдей өрістер болсын, олардың бірі шартқа жарайтын сан не `true`/`false` болғаны ыңғайлы.
- Бір карточка жасайтын `makeCard(item)` функциясын бөлек жаз: `<article>` ішіне `<h2>` пен `<p>` қосады да, соны қайтарады. `render` ішінде цикл оны шақырады.
- Шартты класс: `card.classList.toggle("top", item.height > 1500)`. Бос массив үшін `render` ішінде `if (list.length === 0)` жазып, `cards.textContent = "Ештеңе табылмады"` қыл.
=== after
Енді дерегің өзгерсе, HTML-ге тимейсің: массивке бір объект қоссаң, карточка өзі шығады. Келесі сабақта осы `render` функциясын адамның әрекеті шақыратын болады.
:::

:::quiz
1. Бетте үш `.task` элементі бар. `document.querySelector(".task").textContent = "Дайын";` жолынан кейін не болады?
a) Үшеуінің де мәтіні «Дайын» болады
b) Тек біріншісінің мәтіні «Дайын» болады !
c) Қате шығады, себебі элемент біреу емес
d) Ештеңе өзгермейді, себебі цикл жоқ
> `querySelector` сай келген бірінші элементті қайтарады, қалғанын көрмейді. Элемент көп болса да қате шықпайды. Бәрін өзгерту үшін `querySelectorAll` пен цикл керек.

2. Код `Cannot set properties of null (setting 'textContent')` деген қатемен тоқтады. Ең ықтимал себеп қайсы?
a) `textContent` қасиетіне сан берілген
b) Элементтің ішінде мәтін болмаған
c) `textContent` сөзі қате жазылған
d) Селекторға сай элемент бетте жоқ !
> `null` - `querySelector` әдісінің «таппадым» деген жауабы. Санды `textContent` өзі мәтінге айналдырады, ал қасиеттің аты қате жазылса, код мүлде қатесіз, үнсіз өтеді.

3. Мына код қатесіз орындалды, бірақ бетте ештеңе шықпады. Неге?
```js
const item = document.createElement("li");
item.textContent = "Палау";
```
a) Элемент жасалды, бірақ ағашқа қосылмады !
b) `createElement` алдымен `<ul>` жасауды талап етеді
c) Мәтін `innerHTML` арқылы жазылуы керек еді
d) Бетті қолмен жаңарту керек, сонда шығады
> Жаңа элемент `append` сияқты әдіс шақырылғанша жадта ғана тұрады. Бетті жаңартсаң, код қайта орындалады, бірақ нәтижесі тағы сол болады.

4. HTML-де `<li data-km="42">` тұр. `item.dataset.km + 8` нәтижесі қандай?
a) `50`
b) `NaN`
c) `"428"` !
d) `"42 + 8"`
> `dataset` әрдайым мәтін береді, ал мәтінге `+` қолданылса, екеуі жалғанады. `50` шығуы үшін `Number(item.dataset.km) + 8` деп жазасың.

5. Бағасы түскен тауар қызыл болып көрінуі керек. Қай тәсіл дұрысырақ?
a) `item.style.color = "red"` деп, түсті кодқа жазу
b) `item.innerHTML` ішіне `<font>` тегін қосу
c) HTML-де екі бөлек тізім ұстап, бірін жасыру
d) `item.classList.add("sale")` деп, түсін CSS-те беру !
> Класс қосылса, көріністің бәрі CSS-те қалады: түсті ауыстыру үшін кодқа тимейсің, түнгі режимге де бөлек түс бере аласың. `style.color` да жұмыс істейді, бірақ көрініс екі файлға шашылады.

6. `const first = list.querySelector("li"); list.append(first);` Тізімде не өзгереді?
a) Бірінші жол соңына ауысады, жол саны өзгермейді !
b) Бірінші жолдың көшірмесі соңына қосылады
c) Бірінші жол тізімнен мүлде жоғалады
d) Ештеңе: элемент онсыз да осы тізімде тұр
> `append` дайын элементті көшірмейді, орнын ауыстырады, себебі бір элемент ағаштың екі жерінде қатар тұра алмайды.

7. `render(items)` әр шақырылған сайын тізім ұзара береді: 3 жол, 6 жол, 9 жол. Не істеу керек?
a) `render` функциясын бір рет қана шақыру
b) `append` орнына `prepend` қолдану
c) Функцияның басында тізімді `replaceChildren()` арқылы тазалау !
d) `items` массивін әр шақырудан кейін босату
> Функция жаңа жолдарды ескілерінің жанына қосып жатыр, сондықтан алдымен ішін тазалау керек. Массивті босатсаң, келесі шақыруда шығаратын дерек қалмайды.

8. Сайтқа келуші өз атын жазды, оны бетте көрсету керек. Қай жол қауіпсіз әрі дұрыс?
a) `el.innerHTML = name`, себебі ат әдетте қысқа болады
b) `el.textContent = name`, себебі тег жазылса да, ол мәтін болып қалады !
c) `el.innerHTML = name`, бірақ алдымен `<script>` сөзін өшіру
d) `el.outerHTML = name`, себебі ол элементтің өзін ауыстырады
> `textContent` мәтінді HTML деп оқымайды. `<script>` сөзін өшіру жеткіліксіз: код `onerror` сияқты атрибуттың ішінде де тұра алады.
:::
