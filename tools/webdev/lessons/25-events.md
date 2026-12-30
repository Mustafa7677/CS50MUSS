---
stage: js
title: Оқиғалар
lead: Осыған дейін код бет ашылғанда бір рет орындалып, тоқтайтын. Енді ол адамды тыңдайды: батырма басылды, өріске әріп терілді, перне басылды. Сабақ соңында тауар қосылатын, саны азаятын себет жасайсың.
time: 70
goals:
- Батырмаға, өріске және пернеге жауап беретін код жазу
- Оқиға объектісінен не болғанын және қай элементте болғанын білу
- Браузердің әдепкі әрекетін керек жерде тоқтату
- Кейін қосылған элементтерді де бір тыңдаушымен қамту
- Керек болмай қалған тыңдаушыны алып тастау
terms:
- оқиға | event | Бетте бір нәрсе болғаны туралы браузердің хабары: батырма басылды, әріп терілді, форма жіберілді.
- тыңдаушы | event listener | Белгілі бір хабар келгенде браузер шақыратын функция.
- оқиға объектісі | event object | Функцияға берілетін мәлімет: не болды, қай элементте болды, қай перне басылды.
- әдепкі әрекет | default action | Браузердің өзі істейтін жұмысы: сілтеме басқа бетке апарады, форма жіберіледі.
- көтерілу | event bubbling | Хабардың басылған элементтен сыртқы элементтерге қарай кезекпен жетуі.
- оқиға делегациясы | event delegation | Әр элементке бөлек емес, оларды қоршап тұрған ортақ элементке бір ғана тыңдаушы қою.
recap:
- `button.addEventListener("click", fn)` функцияны браузерге тапсырады, ал шақыратын - браузер. Сондықтан `fn` сөзінен кейін жақша қойылмайды.
- Функцияға оқиға объектісі беріледі: `event.target` - оқиға болған элемент, `event.key` - басылған перне.
- `event.preventDefault()` әдепкі әрекетті тоқтатады, мысалы форма жіберілгенде беттің қайта ашылуын.
- `input` өріс әр өзгергенде, `change` таңдау бекігенде, `submit` форма жіберілгенде болады.
- Оқиға сыртқы элементтерге көтеріледі. Сол себепті тізімге бір тыңдаушы қойып, басылған батырманы `event.target.closest("button")` арқылы табасың.
- Бір рет қана керек тыңдаушыға `{ once: true }` бер. `removeEventListener` функцияның дәл өзін сұрайды.
---
## Бет тыңдай бастайды {#listen}

«Гол!» батырмасын бірнеше рет бас. Есеп әр басқан сайын өседі.

:::live score
@ note: `goals += 1` орнына `goals += 2` жазып көр. Сосын соңғы жолдан кейін `console.log("Код бітті");` деп қос: ол жазу басқанға дейін шығады.
@ view: both
=== script.js
const button = document.querySelector("button");
const score = document.querySelector("#score");
let goals = 0;

button.addEventListener("click", () => {
  goals += 1;
  score.textContent = goals;
});
=== index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Ауыл кубогы</h1>
<p>Біздің команда: <strong id="score">0</strong></p>
<button type="button">Гол!</button>
=== style.css
body { font-family: system-ui, sans-serif; }
#score { font-size: 2rem; color: #8a1f3d; }
button { padding: 10px 22px; font-size: 1rem; }
:::

Бұл код та бұрынғыдай жоғарыдан төмен орындалып, бірден бітеді. Бірақ `addEventListener` браузерге тапсырма қалдырды: «осы батырма басылса, мына функцияны шақыр».

Батырманың басылуы - **оқиға** (event), соны күтіп тұрған функция - **тыңдаушы** (event listener). `addEventListener` оқиғаның аты мен функцияны алады.

`goals` функцияның сыртында жарияланған, сондықтан екі басудың арасында сақталып тұрады. Функцияның ішінде болса, әр басқанда нөлден басталар еді.

Функцияны бөлек жазып, атын беруге де болады. Мұнда бір жақша бәрін бұзады:

:::live early
@ note: Ештеңе баспасаң да, есеп 1 болып тұр, ал батырма жұмыс істемейді. `addGoal()` соңындағы жақшаны алып таста.
=== script.js
const button = document.querySelector("button");
const score = document.querySelector("#score");
let goals = 0;

function addGoal() {
  goals += 1;
  score.textContent = goals;
}

button.addEventListener("click", addGoal());
=== index.html
<script src="script.js" defer></script>
<h1>Ауыл кубогы</h1>
<p>Біздің команда: <strong id="score">0</strong></p>
<button type="button">Гол!</button>
:::

:::warn
`addGoal()` - функцияны қазір шақыру, `addGoal` - функцияның өзі. Жақша тұрса, функция бет ашылғанда-ақ орындалып кетеді, ал браузерге оның нәтижесі, яғни `undefined` беріледі. Қате туралы хабар да шықпайды.
:::

## Оқиға не хабарлайды {#event}

Үш батырмаға үш функция жазудың қажеті жоқ. Қайсысы басылғанын функция өзі біле алады.

:::live days
@ view: both
@ note: Функцияның ішіне бірінші жол қылып `console.log(event.type, event.target);` қос та, батырмаларды кезек бас.
=== script.js
const answer = document.querySelector("#answer");

function showDay(event) {
  const button = event.target;
  answer.textContent = `${button.textContent}: ${button.dataset.lessons}`;
}

for (const button of document.querySelectorAll("button")) {
  button.addEventListener("click", showDay);
}
=== index.html
<script src="script.js" defer></script>
<h1>Қай күні не сабақ?</h1>
<button type="button" data-lessons="алгебра, тарих, биология">Дүйсенбі</button>
<button type="button" data-lessons="физика, қазақ тілі, химия">Сейсенбі</button>
<button type="button" data-lessons="информатика, геометрия">Сәрсенбі</button>
<p id="answer">Күнді таңда</p>
:::

Браузер тыңдаушыны шақырған сайын оған **оқиға объектісін** (event object) береді. Параметрдің атын өзің қоясың, көбіне `event` деп жазады. `event.type` - оқиғаның аты, `event.target` - оқиға болған элемент. Керек дерек сол элементтің `data-` атрибутында тұр.

Кей оқиғаға браузердің дайын жауабы бар: сілтеме басқа бетке апарады, форма жіберіліп, бет қайта ашылады. Мұны **әдепкі әрекет** (default action) дейді. Оның орнына өз кодың жұмыс істесін десең, `event.preventDefault()` шақырасың.

:::live wishes
@ note: Тілек жазып, `Enter` пернесін бас. Сосын `event.preventDefault();` жолын өшіріп, тағы көр: форма жіберіліп кетеді, тілек сақталмайды.
=== script.js
const form = document.querySelector("form");
const field = document.querySelector("#wish");
const wall = document.querySelector("#wall");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const item = document.createElement("li");
  item.textContent = field.value;
  wall.prepend(item);

  field.value = "";
});
=== index.html
<script src="script.js" defer></script>
<h1>Мектептің туған күніне тілек</h1>
<form>
  <label for="wish">Тілегің</label>
  <input id="wish" name="wish" required>
  <button type="submit">Қосу</button>
</form>
<ul id="wall"></ul>
:::

Тыңдаушы батырмаға емес, форманың өзіне қойылған. `submit` оқиғасы батырма басылғанда да, өрісте `Enter` басылғанда да болады. Өріс бос болса, `required` оны тоқтатады, `submit` мүлде болмайды.

Өрістегі мәтін `textContent` емес, `value` қасиетінде тұрады. Кодпен `value` мәнін өзгертсең, өріс те өзгереді, мұнда соңғы жол оны босатады.

## Теру және пернелер {#keys}

Іздеу өрісі `Enter` күтпейді: әр әріптен кейін тізім қысқарады. Ол үшін `input` оқиғасын тыңдайсың.

:::live towns
@ note: «ақ» деп тер, сосын `Escape` пернесін бас. Кейін `"input"` орнына `"change"` жаз: тізім енді теру біткенде, `Enter` басылғанда не өрістен шыққанда ғана жаңарады.
=== script.js
const field = document.querySelector("#q");
const towns = document.querySelectorAll("#towns li");

function filter() {
  const q = field.value.trim().toLowerCase();
  for (const town of towns) {
    town.hidden = !town.textContent.toLowerCase().includes(q);
  }
}

field.addEventListener("input", filter);

field.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    field.value = "";
    filter();
  }
});
=== index.html
<script src="script.js" defer></script>
<label for="q">Қаланы ізде</label>
<input id="q" type="text" autocomplete="off">
<ul id="towns">
  <li>Ақтау</li>
  <li>Ақтөбе</li>
  <li>Орал</li>
  <li>Тараз</li>
  <li>Шымкент</li>
</ul>
:::

`event.key` басылған перненің атын береді: `"Escape"`, `"Enter"`, `"ArrowLeft"`, `"a"`. Ал `value` мәнін код өзгертсе, `input` оқиғасы болмайды, сондықтан `filter()` функциясын `Escape` кезінде өзіміз шақырдық.

:::note
Әріп пернелерінде `event.key` пернетақта тіліне байланысты. Қазақ пернетақтасы қосулы тұрса, `"a"` емес, `"ф"` келеді. Ойынға перненің орны керек болса, `event.code` қара: екі жағдайда да `"KeyA"` шығады.
:::

| Оқиға | Қашан болады |
|---|---|
| `click` | элемент басылғанда; батырмада `Enter` мен бос орын пернесі де |
| `input` | өрістің мәні әр өзгергенде |
| `change` | таңдау жасалғанда; мәтіндік өрісте теру біткенде: `Enter` басылғанда не өрістен шыққанда |
| `submit` | форма жіберілгенде |
| `keydown` | перне басылғанда |

:::warn
Басылатын нәрсеге `<div>` алу. `<div>` элементіне `click` тыңдаушысын қойсаң, тінтуірмен жұмыс істейді. Бірақ `Tab` оған жетпейді, `Enter` де әсер етпейді, экран оқу құралы оны батырма деп айтпайды. `<button>` осының бәрін дайын береді.
:::

## Бір тыңдаушы, бүкіл тізім {#delegation}

Тізімнің әр жолында батырма болса, әрқайсысына тыңдаушы қою қисынды көрінеді. Бірақ тізім өзгеріп отырады.

:::predict late
@ view: console
@ q: Код барлық батырмаға тыңдаушы қойды, сосын тағы бір батырма қосты. Соңында екеуі де кодпен басылады. Консольге не шығады?
=== index.html
<script src="script.js" defer></script>
<div id="box"><button type="button">Алма</button></div>
=== script.js
const box = document.querySelector("#box");

for (const button of box.querySelectorAll("button")) {
  button.addEventListener("click", () => console.log(button.textContent));
}

const extra = document.createElement("button");
extra.textContent = "Алмұрт";
box.append(extra);

box.children[0].click();
box.children[1].click();
=== options
*! Алма
* Алма\nАлмұрт
* Алмұрт
* Алма\nАлма
=== why
Цикл жүргенде бетте бір ғана батырма бар еді, тыңдаушы соған қойылды. Кейін қосылған батырма туралы ешкімге айтылған жоқ. `click()` әдісі элементті адам басқандай қылып «басады».
:::

Шешімі - батырмаларға емес, оларды қоршап тұрған элементке тыңдаушы қою. Бұл мүмкін, себебі оқиға басылған элементте бітпейді: одан сыртқысына, оның сыртындағысына, `document` деңгейіне дейін жетеді. Мұны **көтерілу** (event bubbling) дейді. Оқиғалардың көбі осылай көтеріледі, көтерілмейтіндері аз: мысалы, `focus` пен `blur`.

```text
<ul>              3. ең соңында ul біледі
  <li>            2. сосын li
    <button>      1. басылған элемент
```

:::predict order
@ view: console
@ q: Үш элементтің үшеуінде де тыңдаушы бар. Код `<li>` элементін басты. Консольге не шығады?
=== index.html
<script src="script.js" defer></script>
<ul><li>Нан <button type="button">Өшіру</button></li></ul>
=== script.js
for (const tag of ["ul", "li", "button"]) {
  document.querySelector(tag).addEventListener("click", () => {
    console.log(tag);
  });
}

document.querySelector("li").click();
=== options
* li
* ul\nli\nbutton
*! li\nul
* button\nli\nul
=== why
Оқиға басылған элементтен сыртқа қарай жүреді: `li`, сосын `ul`. Ішіндегі батырмаға түспейді, себебі ол басылған жоқ.
:::

Енді тізімге бір-ақ тыңдаушы жетеді, кейін қосылған жолдарды да сол қамтиды. Бұл тәсілді **оқиға делегациясы** (event delegation) дейді.

:::live guests
@ note: Үш қонақ қосып, ортаңғысын өшір. Сосын `if (!button) return;` жолын алып тастап, батырманың емес, аттың үстін бас: консольде қандай қате шығады?
@ view: both
=== script.js
const form = document.querySelector("form");
const field = document.querySelector("#guest");
const list = document.querySelector("#guests");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Өшіру";
  item.append(`${field.value} `, button);

  list.append(item);
  field.value = "";
});

list.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  button.closest("li").remove();
});
=== index.html
<script src="script.js" defer></script>
<h1>Тойға шақырылғандар</h1>
<form>
  <label for="guest">Аты</label>
  <input id="guest" autocomplete="off" required>
  <button type="submit">Қосу</button>
</form>
<ul id="guests"></ul>
:::

`closest("button")` элементтің өзінен бастап сыртқа қарай жүріп, селекторға сай бірінші элементті береді. Адам жолдың бос жерін басса, батырма табылмайды да, `null` шығады. Сондықтан `if (!button) return;` керек.

`event.target` мәнін тікелей қолданбаудың себебі де осында. Батырманың ішінде белгіше тұрса, адам соны басады, `target` та батырма емес, белгіше болады. `closest` бәрібір батырмаға жеткізеді. Тыңдаушы қойылған элементтің өзі керек болса, ол `event.currentTarget` ішінде.

## Тыңдауды тоқтату {#stop}

Тыңдаушы бет жабылғанша жұмыс істейді. Ал ойын біткен соң батырма ұпай қоспауы керек, сауалнамада дауыс бір-ақ рет берілуі керек. Мұндайда тыңдаушыны алып тастайды.

:::live stop
@ note: Он рет басып жеңгеннен кейін де басып көр: жауап жоқ. Сосын соңғы жолды `button.addEventListener("click", pull, { once: true });` қылып өзгерт.
=== script.js
const button = document.querySelector("button");
const rope = document.querySelector("progress");
const result = document.querySelector("#result");

function pull() {
  rope.value += 1;

  if (rope.value === rope.max) {
    button.removeEventListener("click", pull);
    result.textContent = "Жеңдің!";
  }
}

button.addEventListener("click", pull);
=== index.html
<script src="script.js" defer></script>
<h1>Арқан тартыс</h1>
<progress value="0" max="10" aria-label="Арқан қаншаға тартылды"></progress>
<button type="button">Тарт!</button>
<p id="result">Он рет тартқан жеңеді</p>
:::

`<progress>` - барысты көрсететін дайын элемент: `value` - қазіргі мәні, `max` - толық мәні. Мән толғанда ойын бітеді де, код тыңдаушыны алып тастайды.

`removeEventListener` әдісіне оқиғаның аты мен сол функцияның өзі беріледі. Сол үшін функцияның аты болуы керек. Тыңдаушы бір-ақ рет керек болса, қолмен алып тастамай, үшінші аргумент бересің:

```js
button.addEventListener("click", start, { once: true });
```

Бірінші оқиғадан кейін браузер мұндай тыңдаушыны өзі алып тастайды.

:::predict twin
@ view: console
@ q: Тыңдаушы қойылды да, бірден алынғандай көрінеді. Батырма басылғанда консольге не шығады?
=== index.html
<script src="script.js" defer></script>
<button type="button">Қоңырау</button>
=== script.js
const button = document.querySelector("button");

button.addEventListener("click", () => console.log("Дың!"));
button.removeEventListener("click", () => console.log("Дың!"));

button.click();
=== options
* Ештеңе шықпайды
*! Дың!
* Дың!\nДың!
* Қате шығады
=== why
Екі бағдарша функцияның мәтіні бірдей, бірақ олар - екі бөлек функция. `removeEventListener` екіншісін таппай, үнсіз өте береді. Функцияны айнымалыға сақтап, екі жерге де сол атты беру керек.
:::

:::deep бірнеше тыңдаушыны бірден тоқтату
Ойын біткенде бес тыңдаушыны бір-бірлеп алып тастау қолайсыз. Оларға ортақ «сөндіргіш» беруге болады:

```js
const game = new AbortController();

document.addEventListener("keydown", move, { signal: game.signal });
button.addEventListener("click", jump, { signal: game.signal });

game.abort(); // екеуі де тоқтады
```

`new AbortController()` жаңа сөндіргіш жасайды. Оның `signal` қасиетін алған тыңдаушылардың бәрі `abort()` шақырылғанда бірден алынады.
:::

:::task bus
@ level: 1
@ title: Автобуста неше адам бар?
=== text
Кондуктор әр аялдамада батырма басып, жолаушыларды санап отырады.

- «Кірді» батырмасы санды бірге арттырады, «Шықты» бірге кемітеді;
- сан нөлден төмен түспейді: бос автобустан ешкім шыға алмайды;
- `#people` ішінде әрдайым соңғы сан тұрады.
=== start script.js
const counter = document.querySelector("#people");
let people = 0;

// «Кірді» - #enter, «Шықты» - #leave
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>№5 автобус</h1>
<p>Ішінде <strong id="people">0</strong> жолаушы бар</p>
<button type="button" id="enter">Кірді</button>
<button type="button" id="leave">Шықты</button>
=== ro style.css
body { font-family: system-ui, sans-serif; }
button { padding: 10px 20px; font-size: 1rem; }
=== ref script.js
const counter = document.querySelector("#people");
let people = 0;

document.querySelector("#enter").addEventListener("click", () => {
  people += 1;
  counter.textContent = people;
});

document.querySelector("#leave").addEventListener("click", () => {
  if (people > 0) {
    people -= 1;
    counter.textContent = people;
  }
});
=== tests
- «Кірді» үш рет басылса, 3 адам болады :: await click($("#enter")); await click($("#enter")); await click($("#enter"));
  return text($("#people")) === "3"
- Екеуі кіріп, біреуі шықса, 1 адам қалады :: await click($("#enter")); await click($("#enter")); await click($("#leave"));
  return text($("#people")) === "1"
- Бос автобуста «Шықты» ештеңе өзгертпейді :: await click($("#leave")); await click($("#leave"));
  if (text($("#people")) !== "0") return `Автобус бос, ал бетте ${text($("#people"))} тұр`;
  await click($("#enter"));
  return text($("#people")) === "1" || `Бір адам кірді, ал бетте ${text($("#people"))} тұр. people айнымалысы нөлден төмен кетіп қалған`
=== hints
- Екі батырма бар, әрқайсысына бөлек тыңдаушы қой. Алдымен «Кірді» батырмасын жұмыс істет.
- Тыңдаушының ішінде екі іс бар: айнымалыны өзгерту және `counter.textContent` мәнін жаңарту.
- «Шықты» үшін шарт керек: `if (people > 0) { people -= 1; counter.textContent = people; }`.
=== after
Санды беттен қайта оқып отырған жоқсың: ол `people` айнымалысында тұр, ал бет соны көрсетеді ғана. Шынайы мән бір жерде сақталса, шатасу азаяды.
:::

:::task sms
@ level: 1
@ title: Хабар бір SMS-ке сыя ма?
=== text
Кирилл әрпімен жазылған бір SMS-ке 70 таңба сыяды. Адам хабар теріп отырғанда, бет санап тұрсын:

- `#length` мәтіні өрістегі мәтін өзгерген сайын жаңарады, терілсе де, көшіріп қойылса да, мысалы «5 / 70»;
- таңба саны 70-тен асса, `#warning` көрінеді;
- мәтін қайта қысқарса, `#warning` жасырылады.
=== start script.js
const field = document.querySelector("#message");
const counter = document.querySelector("#length");
const warning = document.querySelector("#warning");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<p><label for="message">Хабарың</label></p>
<textarea id="message" rows="4"></textarea>
<p id="length">0 / 70</p>
<p id="warning" hidden>Хабар бір SMS-ке сыймайды</p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
textarea { width: 100%; box-sizing: border-box; font: inherit; }
#warning { font-weight: 700; color: #8f1d1d; }
=== ref script.js
const field = document.querySelector("#message");
const counter = document.querySelector("#length");
const warning = document.querySelector("#warning");

field.addEventListener("input", () => {
  const count = field.value.length;
  counter.textContent = `${count} / 70`;
  warning.hidden = count <= 70;
});
=== tests
- «Сәлем» терілсе, «5 / 70» шығады :: await type($("#message"), "Сәлем"); return text($("#length")) === "5 / 70"
- Мәтін пернесіз қойылса да, сан бірден жаңарады :: $("#message").value = "Келдім бе"; $("#message").dispatchEvent(new Event("input", { bubbles: true }));
  return text($("#length")) === "9 / 70" || "Мәтін көшіріп қойылды, бірақ бет соны байқамады. input оқиғасын тыңда"
- 70 таңбада ескерту жоқ, 71-де бар :: await type($("#message"), "а".repeat(70));
  if (css($("#warning"), "display") !== "none") return "70 таңба әлі сыяды, ескерту ерте шықты";
  await type($("#message"), "а".repeat(71));
  return css($("#warning"), "display") !== "none" || "71 таңба болды, бірақ ескерту көрінбейді"
- Мәтін қысқарса, ескерту жоғалады :: await type($("#message"), "б".repeat(75)); await type($("#message"), "Келдім");
  return (css($("#warning"), "display") === "none" && text($("#length")) === "6 / 70") || "Мәтін қысқарды, ал ескерту не сан ескі күйінде қалды"
=== hints
- Теруді `input` оқиғасы хабарлайды. Өрістегі мәтін `field.value` қасиетінде, ұзындығы - `field.value.length`.
- Тыңдаушының ішінде алдымен санды айнымалыға сақта, сосын `counter` мәтінін құр.
- Ескерту бір жолмен шешіледі: `warning.hidden = count <= 70`. Шарт өзгерген сайын мәні де өзгереді.
=== after
`hidden` мәнін шарттан алдың, сондықтан ескертудің шығуы да, жоғалуы да бір жолға сыйды. `if` ішінде тек көрсетсең, оны жасыруды ұмытып кетуің оңай.
:::

:::task seats
@ level: 2
@ title: Театрдан орын таңдау
=== text
Қуыршақ театрының сайтында әр орын - бір батырма, бағасы `data-price` атрибутында жазылған. Үшінші орын сатылып кеткен, оның батырмасы `disabled`.

- бос орын басылса, батырмаға `mine` класы қосылады, тағы басылса, алынады;
- `#sum` таңдалған орын саны мен жалпы бағаны көрсетеді: «2 орын, 3500 ₸»;
- ештеңе таңдалмаса, `#sum` мәтіні - «Орын таңда»;
- батырмалардың арасындағы бос жер басылса, ештеңе өзгермейді.
=== start script.js
const hall = document.querySelector("#hall");
const sum = document.querySelector("#sum");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Қуыршақ театры</h1>
<div id="hall">
  <button type="button" data-price="1500">1</button>
  <button type="button" data-price="1500">2</button>
  <button type="button" data-price="2000" disabled>3</button>
  <button type="button" data-price="2000">4</button>
</div>
<p id="sum">Орын таңда</p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
#hall { display: flex; gap: 10px; padding: 14px; background: #ece6da; }
#hall button { width: 48px; height: 48px; font-size: 1rem; }
#hall .mine { background: #1c6236; color: #fff; }
=== ref script.js
const hall = document.querySelector("#hall");
const sum = document.querySelector("#sum");

hall.addEventListener("click", (event) => {
  const seat = event.target.closest("button");
  if (!seat) return;

  seat.classList.toggle("mine");

  const mine = [...hall.querySelectorAll(".mine")];
  const total = mine.reduce((acc, item) => acc + Number(item.dataset.price), 0);
  sum.textContent = mine.length > 0 ? `${mine.length} орын, ${total} ₸` : "Орын таңда";
});
=== tests
- Бір орын басылса, ол белгіленіп, бағасы шығады :: await click($$("#hall button")[0]);
  return ($$("#hall button")[0].classList.contains("mine") && text($("#sum")) === "1 орын, 1500 ₸") || `Белгіленген орын: ${$$(".mine").length}, #sum: «${text($("#sum"))}»`
- Екі орынның бағасы қосылады :: await click($$("#hall button")[1]); await click($$("#hall button")[3]);
  return text($("#sum")) === "2 орын, 3500 ₸"
- Екінші рет басса, орын босайды :: await click($$("#hall button")[0]); await click($$("#hall button")[3]); await click($$("#hall button")[0]);
  return ($$(".mine").length === 1 && text($("#sum")) === "1 орын, 2000 ₸") || `Белгіленген орын: ${$$(".mine").length}, #sum: «${text($("#sum"))}»`
- Бәрінен бас тартса, «Орын таңда» қайта шығады :: await click($$("#hall button")[1]); await click($$("#hall button")[1]);
  return text($("#sum")) === "Орын таңда"
- Сатылған 3-орын таңдалмайды :: await click($$("#hall button")[2]); await click($$("#hall button")[3]);
  return (!$$("#hall button")[2].classList.contains("mine") && text($("#sum")) === "1 орын, 2000 ₸") || `#sum: «${text($("#sum"))}»`
- Бос жер басылса, ештеңе болмайды :: await click($("#hall"));
  return ($$(".mine").length === 0 && text($("#sum")) === "Орын таңда") || "Батырма басылмаса да, бірдеңе белгіленді. closest(\"button\") нәтижесін тексер"
=== hints
- Екі жол бар: әр батырмаға тыңдаушы қою не `hall` элементіне біреуін қойып, басылған батырманы `closest` арқылы табу. Екеуі де жарайды.
- Әр басқаннан кейін бағаны басынан есепте: `hall.querySelectorAll(".mine")` таңдалғандарды береді, соларды циклмен қос.
- Бағасы - `Number(seat.dataset.price)`. Мәтіні: таңдалғаны бар болса, `${mine.length} орын, ${total} ₸`, әйтпесе «Орын таңда».
=== after
Соманы қосып-азайтып отырмай, әр жолы белгіленген орындардан қайта есептедің. Сондықтан ол белгілерден ешқашан ауытқымайды. Нағыз сайтта `aria-pressed` атрибутын да ауыстыр: класты экран оқу құралы көрмейді.
:::

:::task saplings
@ level: 2
@ type: fix
@ title: Жаңа жол өшпей қойды
=== text
Сынып көшет отырғызуға барады, керек заттың тізімі бетте тұр. Кодта үш қате бар:

- «Қосу» басылғанда форма жіберіліп, бет қайта ашылады, сондықтан жаңа жол жоғалып кетеді;
- «Өшіру» батырманың өзін ғана алып тастайды, жол орнында қалады;
- кейін қосылған жолдағы «Өшіру» мүлде жұмыс істемейді.

Үшеуін де түзет. Заттың аты мен «Өшіру» батырмасы бұрынғыдай бір `<li>` ішінде тұрсын.
=== start script.js
const form = document.querySelector("form");
const field = document.querySelector("#thing");
const list = document.querySelector("#list");

form.addEventListener("submit", () => {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Өшіру";
  item.append(`${field.value} `, button);

  list.append(item);
  field.value = "";
});

for (const button of list.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    button.remove();
  });
}
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Көшет егуге не керек</h1>
<form>
  <label for="thing">Зат</label>
  <input id="thing" autocomplete="off" required>
  <button type="submit">Қосу</button>
</form>
<ul id="list">
  <li>Күрек <button type="button">Өшіру</button></li>
  <li>Шелек <button type="button">Өшіру</button></li>
</ul>
=== ro style.css
body { font-family: system-ui, sans-serif; }
li { margin-block: 8px; }
=== ref script.js
const form = document.querySelector("form");
const field = document.querySelector("#thing");
const list = document.querySelector("#list");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Өшіру";
  item.append(`${field.value} `, button);

  list.append(item);
  field.value = "";
});

list.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  button.closest("li").remove();
});
=== tests
- Зат қосылғанда форма жіберілмейді :: await type($("#thing"), "Қолғап"); await click($("form button"));
  if (sent.length > 0) return "Форма жіберіліп кетті, бет қайта ашылады. Әдепкі әрекетті тоқтат";
  return eq($$("#list li").map(text), ["Күрек Өшіру", "Шелек Өшіру", "Қолғап Өшіру"])
- «Өшіру» жолды түгел алып тастайды :: await click($$("#list li")[0].querySelector("button"));
  return eq($$("#list li").map(text), ["Шелек Өшіру"])
- Жаңа жолды да өшіруге болады :: await type($("#thing"), "Су құтысы"); await press($("#thing"), "Enter");
  await click($$("#list li").at(-1).querySelector("button"));
  return eq($$("#list li").map(text), ["Күрек Өшіру", "Шелек Өшіру"])
- Екі зат қосып, біріншісін өшірсе, екіншісі қалады :: await type($("#thing"), "Қолғап"); await click($("form button")); await type($("#thing"), "Арқан"); await click($("form button"));
  await click($$("#list li")[2].querySelector("button"));
  return eq($$("#list li").map(text), ["Күрек Өшіру", "Шелек Өшіру", "Арқан Өшіру"])
- Заттың атын басқан жолды өшірмейді :: await click($$("#list li")[1]);
  return $$("#list li").length === 2 || "Батырма емес, жолдың өзі басылды, бірақ ол өшіп кетті"
=== hints
- Қателерді бір-бірлеп жой. Біріншісі `submit` тыңдаушысында: оған оқиға объектісін алатын параметр керек.
- Екінші қате: `button.remove()` батырманың өзін өшіреді, ал саған оны қоршап тұрған `<li>` керек. Үшінші қате: цикл бет ашылғанда бар батырмаларды ғана көрді.
- Циклдің орнына `list` элементіне бір тыңдаушы қой: `const button = event.target.closest("button");`, сосын `button.closest("li").remove();`.
=== after
Соңғы екі қатені бір тыңдаушы түзетті. Тізімге жол қосылып, өшіп тұратын болса, тыңдаушыны жолдарға емес, тізімнің өзіне қой.
:::

:::task qatyq
@ level: 2
@ title: Рецепті көрсеткімен парақтау
=== text
Қолы сүт болған адамға рецепті парақтау қиын. Беттің қадамдары батырмамен де, пернетақтаның көрсеткісімен де ауысатын болсын.

- бет ашылғанда бірінші қадам тұрады: `#place` мәтіні «1 / 4», `#step` мәтіні - қадамның өзі;
- «Келесі» батырмасы мен `ArrowRight` пернесі келесі қадамға, «Артқа» мен `ArrowLeft` алдыңғысына апарады;
- бірінші қадамда «Артқа», соңғысында «Келесі» батырмасы `disabled` болады, көрсеткі де одан әрі жылжытпайды.

Пернені `document` тыңдасын: сонда қай жер басылып тұрғаны маңызды емес.
=== start script.js
const steps = [
  "Сүтті қайнатып ал",
  "Саусағың күймейтіндей болғанша суыт",
  "Екі қасық ұйытқы қосып, араластыр",
  "Ыдысты орап, жылы жерге бір түнге қой",
];

let now = 0;
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Қатық ұйыту</h1>
<p id="place"></p>
<p id="step"></p>
<button type="button" id="back">Артқа</button>
<button type="button" id="next">Келесі</button>
=== ro style.css
body { font-family: system-ui, sans-serif; }
#step { min-height: 3em; font-size: 1.3rem; }
button { padding: 10px 20px; font-size: 1rem; }
=== ref script.js
const steps = [
  "Сүтті қайнатып ал",
  "Саусағың күймейтіндей болғанша суыт",
  "Екі қасық ұйытқы қосып, араластыр",
  "Ыдысты орап, жылы жерге бір түнге қой",
];

let now = 0;

const back = document.querySelector("#back");
const next = document.querySelector("#next");

function show() {
  document.querySelector("#place").textContent = `${now + 1} / ${steps.length}`;
  document.querySelector("#step").textContent = steps[now];
  back.disabled = now === 0;
  next.disabled = now === steps.length - 1;
}

function move(delta) {
  const target = now + delta;
  if (target < 0 || target >= steps.length) return;

  now = target;
  show();
}

back.addEventListener("click", () => move(-1));
next.addEventListener("click", () => move(1));

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") move(1);
  if (event.key === "ArrowLeft") move(-1);
});

show();
=== tests
- Бет ашылғанда бірінші қадам тұр :: text($("#place")) === "1 / 4" && text($("#step")) === "Сүтті қайнатып ал"
- «Келесі» мен «Артқа» қадамды ауыстырады :: await click($("#next")); await click($("#next"));
  if (text($("#place")) !== "3 / 4") return `«Келесі» екі рет басылды, #place мәтіні «${text($("#place"))}»`;
  await click($("#back"));
  return text($("#step")) === "Саусағың күймейтіндей болғанша суыт"
- Оң және сол көрсеткі де жұмыс істейді :: await press("ArrowRight"); await press("ArrowRight"); await press("ArrowLeft");
  return text($("#place")) === "2 / 4"
- Шеткі қадамдарда батырма өшірулі :: const first = $("#back").disabled && !$("#next").disabled;
  await click($("#next"));
  const middle = !$("#back").disabled && !$("#next").disabled;
  await click($("#next")); await click($("#next"));
  const last = !$("#back").disabled && $("#next").disabled;
  return (first && middle && last) || `Бірінші қадам: ${first ? "дұрыс" : "қате"}, ортасы: ${middle ? "дұрыс" : "қате"}, соңғысы: ${last ? "дұрыс" : "қате"}`
- Көрсеткі шеттен асып кетпейді :: await press("ArrowLeft"); await press("ArrowLeft");
  if (text($("#place")) !== "1 / 4") return `Бірінші қадамда сол көрсеткі басылды, #place мәтіні «${text($("#place"))}»`;
  for (let i = 0; i < 6; i++) await press("ArrowRight");
  if (text($("#place")) !== "4 / 4") return `Оң көрсеткі алты рет басылды, #place мәтіні «${text($("#place"))}»`;
  await press("ArrowLeft");
  return text($("#place")) === "3 / 4"
- Басқа перне ештеңе өзгертпейді :: await press("ArrowRight"); await press("a"); await press("ArrowUp");
  return text($("#place")) === "2 / 4"
=== hints
- Бетті `now` санына қарап толтыратын бір функция жаз: орнын, қадамын, екі батырманың `disabled` мәнін. Оны басында да, әр өзгерістен кейін де шақыр.
- Батырма да, перне де бір іс істейді. Сондықтан `move(1)` мен `move(-1)` қабылдайтын ортақ функция жаз, шекараны сол тексерсін.
- Пернелер: `document.addEventListener("keydown", (event) => { if (event.key === "ArrowRight") move(1); … })`. Соңғы қадам - `now === steps.length - 1`.
=== after
Төрт тыңдаушының бәрі бір `move` функциясына барады. Ертең экранды сырғыту қосылса да, шекара ережесін қайта жазбайсың.
:::

:::task trip
@ level: 2
@ title: Бір оқушы, бір дауыс
=== text
Сынып көктемгі демалыста қайда баратынын таңдайды. Дауыс саны `data-votes` атрибутында тұр, оқушы бір рет қана дауыс береді.

- батырма басылса, сол жердің дауысы бірге артады;
- содан кейін үш батырмада да нәтиже көрінеді: «Шарын: 7», «Түркістан: 10», «Бурабай: 4»;
- `#thanks` көрінеді, ал екінші рет басқан ештеңе өзгертпейді;
- батырмалардың арасындағы бос жерді басу дауыс болып саналмайды және оқушының дауысын «жеп қоймайды».
=== start script.js
const poll = document.querySelector("#poll");
const thanks = document.querySelector("#thanks");
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Қайда барамыз?</h1>
<div id="poll">
  <button type="button" data-votes="7">Шарын</button>
  <button type="button" data-votes="9">Түркістан</button>
  <button type="button" data-votes="4">Бурабай</button>
</div>
<p id="thanks" hidden>Дауысың қабылданды</p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
#poll { display: grid; gap: 12px; max-width: 260px; }
#poll button { padding: 12px; font-size: 1rem; }
=== ref script.js
const poll = document.querySelector("#poll");
const thanks = document.querySelector("#thanks");

function vote(event) {
  const chosen = event.target.closest("button");
  if (!chosen) return;

  poll.removeEventListener("click", vote);
  chosen.dataset.votes = Number(chosen.dataset.votes) + 1;

  for (const button of poll.querySelectorAll("button")) {
    button.textContent = `${button.textContent}: ${button.dataset.votes}`;
  }
  thanks.hidden = false;
}

poll.addEventListener("click", vote);
=== tests
- «Түркістан» басылса, үш батырмада да нәтиже шығады :: await click($$("#poll button")[1]);
  return eq($$("#poll button").map(text), ["Шарын: 7", "Түркістан: 10", "Бурабай: 4"])
- Дауыстан кейін алғыс көрінеді, оған дейін жасырын :: if (css($("#thanks"), "display") === "none") { await click($$("#poll button")[0]); return css($("#thanks"), "display") !== "none" || "Дауыс берілді, бірақ #thanks әлі жасырын"; } return "Ешкім дауыс бермей тұрып, #thanks көрініп тұр"
- Екінші дауыс саналмайды :: await click($$("#poll button")[2]); await click($$("#poll button")[2]); await click($$("#poll button")[0]);
  return eq($$("#poll button").map(text), ["Шарын: 7", "Түркістан: 9", "Бурабай: 5"])
- Бос жерді басқаннан кейін де дауыс беруге болады :: await click($("#poll"));
  if (css($("#thanks"), "display") !== "none") return "Батырма басылмаса да, дауыс қабылданып кетті";
  await click($$("#poll button")[0]);
  return text($$("#poll button")[0]) === "Шарын: 8" || `Бос жер бірінші дауысты «жеп қойды»: батырмада «${text($$("#poll button")[0])}» тұр`
=== hints
- Екі бөлек іс бар: дауысты санау және келесі дауысты тоқтату. Алдымен біріншісін жаса.
- `dataset.votes` - мәтін: `Number(...) + 1` деп есепте. Сосын циклмен үш батырманың мәтінін `Аты: саны` түріне келтір.
- `#poll` элементіне `{ once: true }` қойсаң, бос жерді басу да есепке кетеді. Батырма табылғаннан кейін ғана `poll.removeEventListener("click", vote)` шақыр.
=== after
`once` ыңғайлы, бірақ ол оқиғаны санайды, сенің шартыңды емес. Бет қайта ашылса, дауыс беруге тағы болады: нағыз сауалнамада дауысты сервер санайды.
:::

:::task cart
@ level: 3
@ title: Дүкен себеті
=== text
Кеңсе тауарлары дүкенінің себетін жаса. Дерек дайын: `goods` - тауарлар, `cart` - әр тауардан нешеуі алынғаны (басында бос).

- `#goods` ішінде әр тауарға бір батырма, реті массивтегідей, мәтіні «Дәптер, 350 ₸»;
- батырма басылса, себетке сол тауардың біреуі қосылады;
- `#cart` ішінде әр тауар түріне бір `<li>`: алдымен «Дәптер: 2 дана», сосын «Азайту» батырмасы;
- «Азайту» санды бірге кемітеді, сан нөлге жетсе, жол жоғалады;
- `#total` мәтіні «Барлығы: 820 ₸», себет бос болса, «Себет бос».
=== start script.js
const goods = [
  { id: "dapter", name: "Дәптер", price: 350 },
  { id: "qalam", name: "Қалам", price: 120 },
  { id: "boyau", name: "Бояу", price: 1800 },
];

const cart = {}; // мысалы, { dapter: 2 }: екі дәптер

function render() {
  // cart ішіндегіні бетке шығар
}

render();
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Кеңсе тауарлары</h1>
<div id="goods"></div>
<h2>Себет</h2>
<ul id="cart"></ul>
<p id="total"></p>
=== ro style.css
body { font-family: system-ui, sans-serif; }
#goods { display: flex; flex-wrap: wrap; gap: 10px; }
button { padding: 10px 14px; font-size: 1rem; }
#cart { padding: 0; list-style: none; }
#cart li { margin-block: 8px; }
=== ref script.js
const goods = [
  { id: "dapter", name: "Дәптер", price: 350 },
  { id: "qalam", name: "Қалам", price: 120 },
  { id: "boyau", name: "Бояу", price: 1800 },
];

const cart = {}; // мысалы, { dapter: 2 }: екі дәптер

const shop = document.querySelector("#goods");
const list = document.querySelector("#cart");

function makeButton(text, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.dataset.id = id;
  return button;
}

function render() {
  const taken = goods.filter((item) => cart[item.id] > 0);

  list.replaceChildren();
  for (const item of taken) {
    const row = document.createElement("li");
    row.append(`${item.name}: ${cart[item.id]} дана `, makeButton("Азайту", item.id));
    list.append(row);
  }

  const total = taken.reduce((sum, item) => sum + item.price * cart[item.id], 0);
  document.querySelector("#total").textContent =
    taken.length > 0 ? `Барлығы: ${total} ₸` : "Себет бос";
}

for (const item of goods) {
  shop.append(makeButton(`${item.name}, ${item.price} ₸`, item.id));
}

shop.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const id = button.dataset.id;
  cart[id] = (cart[id] ?? 0) + 1;
  render();
});

list.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  cart[button.dataset.id] -= 1;
  render();
});

render();
=== tests
- Үш тауарға үш батырма бар :: eq($$("#goods button").map(text), ["Дәптер, 350 ₸", "Қалам, 120 ₸", "Бояу, 1800 ₸"])
- Басында «Себет бос» :: $$("#cart li").length === 0 && text($("#total")) === "Себет бос"
- Екі дәптер мен бір қалам: екі жол, 820 ₸ :: await click($$("#goods button")[0]); await click($$("#goods button")[1]); await click($$("#goods button")[0]);
  const rows = $$("#cart li").map(text);
  if (rows.length !== 2) return `Себетте ${rows.length} жол тұр, екеу болуы керек: ${rows.join("; ")}`;
  if (!rows.some((x) => x.startsWith("Дәптер: 2 дана")) || !rows.some((x) => x.startsWith("Қалам: 1 дана"))) return `Жолдар: ${rows.join("; ")}`;
  return text($("#total")) === "Барлығы: 820 ₸"
- «Азайту» санды кемітеді :: await click($$("#goods button")[2]); await click($$("#goods button")[2]); await click($("#cart li button"));
  return (text($("#cart li")).startsWith("Бояу: 1 дана") && text($("#total")) === "Барлығы: 1800 ₸") || `Себет: «${text($("#cart"))}», ${text($("#total"))}`
- Нөлге жеткен тауар себеттен кетеді :: await click($$("#goods button")[1]); await click($("#cart li button"));
  return ($$("#cart li").length === 0 && text($("#total")) === "Себет бос") || `Себет: «${text($("#cart"))}», ${text($("#total"))}`
- Кетіп қалған тауарды қайта қосуға болады :: await click($$("#goods button")[0]); await click($("#cart li button")); await click($$("#goods button")[0]); await click($$("#goods button")[2]);
  await click($$("#cart li").find((li) => text(li).startsWith("Бояу")).querySelector("button"));
  return (eq($$("#cart li").map((li) => text(li).slice(0, 14)), ["Дәптер: 1 дана"]) && text($("#total")) === "Барлығы: 350 ₸") || `Себет: «${text($("#cart"))}», ${text($("#total"))}`
=== hints
- Екіге бөл. `render()` тек `cart` пен `goods` ішіндегіні бетке шығарады. Тыңдаушылар тек `cart` ішіндегі санды өзгертіп, соңында `render()` шақырады.
- Батырманы жасағанда тауардың `id` мәнін `dataset.id` ішіне жаз. Тыңдаушы басылған батырмадан соны оқиды. `cart[id]` әлі жоқ болса, `(cart[id] ?? 0) + 1` көмектеседі.
- `render` басы: `const taken = goods.filter((item) => cart[item.id] > 0);`. Сосын `#cart` ішін тазалап, `taken` бойынша жолдарды, соңында `reduce` арқылы жалпы соманы шығар.
=== after
Тыңдаушылар бетке тимейді, тек деректі өзгертеді, ал бетті әрдайым `render` құрады. Осы тәртіппен ірі қосымшалар да, кейін өтетін React та жұмыс істейді.
:::

:::task trivia
@ level: 3
@ title: Өз викторинаң
=== text
Сүйікті тақырыбыңа викторина жаса: футбол, ғарыш, қазақ тілі, ойындар. Сұрақтарын өзің жазасың.

- `questions` ішінде кемінде 3 сұрақ бар. Әрқайсысында `text`, кемінде 3 нұсқадан тұратын `options` және дұрыс нұсқаның индексі `right` болады;
- бетте бір сұрақ тұрады: `#place` мәтіні «1 / 3», `#question` ішінде сұрақ, `#options` ішінде әр нұсқаға бір батырма, реті массивтегідей;
- нұсқа басылса, келесі сұрақ шығады;
- соңғы сұрақтан кейін `#options` босайды, `#result` ішінде «Ұпайың: 2 / 3» деген жазу шығады. Бірінші сан - дұрыс жауап саны.
=== start script.js
const questions = [
  {
    text: "Бір тәулікте неше сағат бар?",
    options: ["12", "24", "60"],
    right: 1,
  },
];

let now = 0;
let points = 0;
=== ro index.html
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
<h1>Викторина</h1>
<p id="place"></p>
<h2 id="question"></h2>
<div id="options"></div>
<p id="result"></p>
=== start style.css
body { font-family: system-ui, sans-serif; }
#options { display: grid; gap: 10px; max-width: 320px; }
#options button { padding: 12px; font-size: 1rem; text-align: left; }
#result { font-size: 1.4rem; }
=== ref script.js
const questions = [
  {
    text: "Бір тәулікте неше сағат бар?",
    options: ["12", "24", "60"],
    right: 1,
  },
  {
    text: "Шахмат тақтасында неше торкөз бар?",
    options: ["64", "81", "100", "32"],
    right: 0,
  },
  {
    text: "Екі жүзден кейінгі ең кіші жай сан қайсы?",
    options: ["201", "203", "211"],
    right: 2,
  },
];

let now = 0;
let points = 0;

const box = document.querySelector("#options");

function render() {
  box.replaceChildren();

  if (now === questions.length) {
    document.querySelector("#result").textContent = `Ұпайың: ${points} / ${questions.length}`;
    return;
  }

  const question = questions[now];
  document.querySelector("#place").textContent = `${now + 1} / ${questions.length}`;
  document.querySelector("#question").textContent = question.text;

  for (const option of question.options) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = option;
    box.append(button);
  }
}

box.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const chosen = [...box.children].indexOf(button);
  if (chosen === questions[now].right) {
    points += 1;
  }
  now += 1;
  render();
});

render();
=== tests
- Кемінде 3 толық сұрақ бар :: (questions.length >= 3 && questions.every((q) => q.text && Array.isArray(q.options) && q.options.length >= 3 && q.options[q.right] !== undefined)) || "Әр сұрақта text, кемінде 3 нұсқасы бар options және бар нұсқаны көрсететін right болуы керек"
- Бірінші сұрақ пен оның нұсқалары көрініп тұр :: const q = questions[0], n = questions.length;
  if (text($("#place")) !== `1 / ${n}`) return `#place мәтіні «${text($("#place"))}», «1 / ${n}» болуы керек`;
  if (!text($("#question")).includes(q.text.trim().replace(/\s+/g, " "))) return `#question ішінде бірінші сұрақ жоқ: «${text($("#question"))}»`;
  return eq($$("#options button").map(text), q.options.map((x) => String(x).trim()))
- Нұсқа басылса, келесі сұрақ шығады :: await click($$("#options button")[0]);
  return (text($("#place")) === `2 / ${questions.length}` && text($("#question")).includes(questions[1].text.trim()) && $$("#options button").length === questions[1].options.length) || `#place: «${text($("#place"))}», сұрақ: «${text($("#question"))}», батырма саны: ${$$("#options button").length}`
- Бәріне дұрыс жауап берсе, ұпай толық :: for (const q of questions) await click($$("#options button")[q.right]);
  const want = `Ұпайың: ${questions.length} / ${questions.length}`;
  return text($("#result")).includes(want) || `#result ішінде «${want}» болуы керек, ал онда «${text($("#result"))}» тұр`
- Бірінші сұрақтан қателессе, бір ұпай кем :: for (const [i, q] of questions.entries()) await click($$("#options button")[i === 0 ? (q.right + 1) % q.options.length : q.right]);
  const want = `Ұпайың: ${questions.length - 1} / ${questions.length}`;
  return text($("#result")).includes(want) || `#result ішінде «${want}» болуы керек, ал онда «${text($("#result"))}» тұр`
- Соңында нұсқалар жоғалады, оған дейін нәтиже шықпайды :: await click($$("#options button")[0]);
  if (text($("#result")).includes("Ұпайың")) return "Викторина әлі біткен жоқ, ал нәтиже шығып тұр";
  for (let i = 1; i < questions.length; i++) await click($$("#options button")[0]);
  return $$("#options button").length === 0 || "Соңғы сұрақтан кейін #options ішінде батырма қалмауы керек"
=== hints
- Күй екі саннан тұрады: `now` - қазіргі сұрақтың индексі, `points` - ұпай. Бетті солардан құратын `render()` функциясын жаз да, басында бір рет шақыр.
- Нұсқаның индексін білудің жолы көп: батырманың `dataset.index` мәніне жазу не `[...box.children].indexOf(button)`. Бірінші тәсілде `Number(...)` керек.
- Басылғанда: индексі `questions[now].right` мәніне тең болса, `points += 1`; сосын `now += 1` және `render()`. `render` басында `now === questions.length` болса, нәтижені шығарып, `return` жаса.
=== after
Сұрақ қоссаң, код өзгермейді, тек массив ұзарады. Әрі қарай: 1, 2, 3 пернелерімен таңдауды қос, қате жауап берілген сұрақтың дұрыс нұсқасын көрсет.
:::

:::quiz
1. `save` функциясы ештеңе қайтармайды. `button.addEventListener("click", save());` деп жазылса, не болады?
a) `save` батырма басылған сайын шақырылады
b) Браузер қате беріп, кодты тоқтатады
c) `save` бет ашылғанда бір рет орындалады, батырма үнсіз қалады !
d) `save` екі рет шақырылады: бірден және басылғанда
> Жақша функцияны сол сәтте шақырады, ал браузерге нәтижесі, яғни `undefined` беріледі. Мұны браузер қате деп санамайды, сондықтан хабар да шықпайды. Дұрысы: `save`, жақшасыз.

2. «Қосу» басылғанда тізімде жаңа жол жарқ етіп шығады да, бірден жоғалады. Ең ықтимал себеп қайсы?
a) `submit` тыңдаушысында `preventDefault` жоқ, бет қайта ашылып жатыр !
b) `append` орнына `prepend` жазылған, жол басына түсіп жатыр
c) `<li>` элементінің ішінде батырма бар, ол жолды өшіреді
d) `submit` орнына `click` тыңдалған, тізім кеш жаңарады
> Форманың әдепкі әрекеті - жіберіліп, бетті қайта ашу. Код орындалып үлгереді, бірақ ағаш файлдан жаңадан құрылады. `prepend` болса, жол жоғалмай, тізімнің басында тұрар еді.

3. Іздеу өрісі әр әріптен кейін нәтиже көрсетуі керек. Қай оқиға дұрыс?
a) `change`, себебі өрістің мәні өзгереді
b) `submit`, себебі іздеу сөзі жіберіледі
c) `click`, себебі адам өрісті басады
d) `input`, себебі ол мән өзгерген сайын болады !
> `change` те өзгерісті хабарлайды, бірақ мәтіндік өрісте ол теру біткенде ғана болады: `Enter` басылғанда не өрістен шыққанда. Сондықтан тізім әр әріптен кейін емес, соңында бір-ақ рет жаңарар еді.

4. Батырма: `<button data-id="7"><span class="icon"></span> Өшіру</button>`. Ортақ тыңдаушыда `event.target.dataset.id` кейде `undefined` болады. Неге?
a) `data-id` мәні сан емес, мәтін болып келеді
b) Белгіше басылса, `target` батырма емес, `<span>` болады !
c) Ортақ тыңдаушы ішкі элементтің атрибутын көрмейді
d) `dataset` тек `<li>` элементтерінде жұмыс істейді
> `target` - нақты басылған элемент, ол батырманың ішінде тұруы мүмкін. `event.target.closest("button")` қай жері басылса да батырманың өзін береді.

5. Тізімге кейін қосылған жолдардың «Өшіру» батырмасы жұмыс істемейді. Ең дұрыс шешім қайсы?
a) `<ul>` элементіне бір тыңдаушы қойып, батырманы `closest` арқылы табу !
b) Әр қосқаннан кейін бәріне қайтадан тыңдаушы қойып шығу
c) Жолдарды `append` орнына `innerHTML` арқылы қосу
d) Батырмаларға `{ once: true }` параметрін беру
> Екінші тәсілде ескі батырмаларда екі, үш тыңдаушы жиналып, бір басқанда бірнеше әрекет болады. Ортақ элементтегі тыңдаушы болашақ жолдарды да қамтиды.

6. `<ul>` те, оның ішіндегі `<li>` те `click` тыңдайды. Адам `<li>` үстін басты. Тәртібі қандай?
a) Алдымен `<ul>`, сосын `<li>`
b) Тек `<li>`, себебі басылған сол
c) Алдымен `<li>`, сосын `<ul>` !
d) Тек `<ul>`, себебі ол сыртқысы
> Оқиға басылған элементтен басталып, сыртқа қарай көтеріледі. «Тек `<li>`» деген жауап көтерілуді ескермейді, ал оқиға делегациясы дәл сол көтерілуге сүйенеді.

7. Әзірлеуші `<div class="btn">Сатып алу</div>` жасап, `click` тыңдаушысын қойды. Ең үлкен кемшілігі қандай?
a) `<div>` тінтуірмен басқанға жауап бермейді
b) `<div>` ішіне мәтін жазуға болмайды
c) Телефонда экранды түрткенде `click` болмайды
d) Пернетақтамен оған жету де, басу да мүмкін емес !
> Тінтуір мен саусаққа ол жауап береді, сондықтан қате байқалмай қалады. Бірақ `Tab` оған тоқтамайды, `Enter` әсер етпейді. `<button>` екеуін де дайын береді.

8. Мына код неге тыңдаушыны алып тастамайды?
```js
box.addEventListener("click", () => count());
box.removeEventListener("click", () => count());
```
a) `removeEventListener` тек батырмаға арналған әдіс
b) Екі жерде екі бөлек функция жасалған, олар тең емес !
c) Алдымен `box` элементін беттен өшіру керек
d) Бағдарша функцияны тыңдаушы қылуға болмайды
> Мәтіні бірдей болса да, әр жазылған функция - жаңа объект. Браузер екіншісін өз тізімінен таппайды да, үнсіз өтеді. Функцияны айнымалыға сақтап, екі жерде де сол атты қолдан.
:::
