---
stage: css
title: Фон, көлеңке және күйлер
lead: Өлшемі дұрыс бет те жалаң көрінуі мүмкін. Осы сабақта карточканы градиентпен, дөңгелек бұрышпен, көлеңкемен безендіріп, батырманы тінтуір мен пернетақтаға жауап беретін қылып, элементті ретіне және ішіндегісіне қарай таңдайсың.
time: 70
goals:
- Градиент, дөңгелек бұрыш және көлеңке арқылы карточканы безендіру
- Батырмаға тінтуір, пернетақта және басу күйлерін беру
- Кесте мен тізімнің жолын ретіне қарай таңдау
- HTML-ді өзгертпей, `::before` пен `::after` арқылы белгі қосу
- Сыртқы элементті ішіндегісіне қарап `:has()` арқылы өзгерту
terms:
- градиент | gradient | Бір түстен екіншісіне біртіндеп өтетін фон. Браузер оны түс емес, сурет деп санайды.
- көлеңке | box shadow | Қораптың артына түсетін бұлдыр із. Орны, бұлдырлығы және түсі беріледі.
- псевдокласс | pseudo-class | Элементтің күйін не орнын білдіретін, бір қос нүктеден басталатын селектор, мысалы `:hover`.
- бұрыш радиусы | border radius | Қораптың үшкір ұшын алмастыратын шеңбер доғасының радиусы. Ол өскен сайын пішін дөңгелектене береді.
- псевдоэлемент | pseudo-element | HTML-де жоқ, стиль арқылы ғана қосылатын бөлік, мысалы `::before`. Екі қос нүктеден басталады.
- мөлдірлік | opacity | Түстің артындағыны қаншалықты өткізетіні: 0% болса, ол мүлде көрінбейді, 100% болса, тұтас.
recap:
- `background` түсті де, градиентті де, суретті де қабылдайды. `background-color` тек түс алады.
- Градиент үстіндегі мәтіннің контрасты екі шетіндегі түспен де тексеріледі.
- `border-radius: 50%` шаршыны дөңгелек қылады, `box-shadow` реті - оңға, төмен, бұлдырлық, түс.
- `:hover` - тінтуір үстінде, `:active` - басып тұрған сәт, `:focus-visible` - пернетақтамен жеткен кез. Фокус сызығын өшірме.
- `:nth-child(even)` - жұп орындағы, `:nth-child(3n)` - әр үшінші элемент. Санаққа көршілердің бәрі кіреді.
- `::before` мен `::after` тек `content` болса шығады. Маңызды сөз HTML-де тұрады.
- `li:has(:checked)` ішінде белгіленген өрісі бар `<li>` элементін таңдайды.
---
## Фон мен градиент {#background}

Өткен сабақтың қораптары бір түсті, бұрышы үшкір еді. Мына карточкада фон бір түстен екіншісіне ауысады, астында көлеңкесі бар, батырмасы тінтуірді сезеді.

:::live icecream
@ height: 250
@ note: Градиенттегі `160deg` мәнін `90deg` қыл, сосын екінші түсті өзің таңда. Тінтуірді батырманың үстіне апаруды да ұмытпа.
=== index.html
<article class="card">
  <h3>Балмұздақ күні</h3>
  <p>Сенбіде саябақта отыз түрлі балмұздақ болады.</p>
  <button type="button">Барамын</button>
</article>
=== style.css
.card {
  max-width: 300px;
  padding: 8px 24px 24px;
  border-radius: 16px;
  background: linear-gradient(160deg, #5b2a86, #a82a57);
  box-shadow: 0 8px 20px rgb(60 20 70 / 40%);
  color: white;
}

button {
  padding: 12px 20px;
  border: 0;
  border-radius: 8px;
  background-color: #ffe3b3;
  color: #4a1d5e;
  font: inherit;
}

button:hover {
  background-color: #ffffff;
}
:::

`linear-gradient(160deg, #5b2a86, #a82a57)` - **градиент** (gradient). Бірінші мәні - бағыты: `90deg` солдан оңға, `180deg` жоғарыдан төмен. Одан кейін түстер тізіледі, екеу де, үшеу де болады.

`background` - фонға қатысты бірнеше қасиеттің қысқа жазуы. Оған түс те, градиент те, сурет те беріледі. Мәтін градиенттің екі шетінде де оқылуы керек, сондықтан контрастты бірінші түспен де, соңғысымен де тексересің.

:::predict nobg
@ q: Градиент `background-color` ішіне жазылды. Фон қандай болады?
@ height: 110
=== index.html
<p class="line">Күзгі каникул 26 қазанда басталады.</p>
=== style.css
.line {
  padding: 16px;
  background-color: linear-gradient(90deg, gold, tomato);
}
=== options
* Сары түстен қызылға ауысады
* Тек сары, бірінші түс алынады
*! Фон болмайды
* Екі түстің орташасы - қызғылт сары
=== why
Браузер градиентті түс емес, сурет деп санайды. `background-color` тек түс қабылдайды, сондықтан жазба үндемей тасталды. Дұрысы - `background` не `background-image`.
:::

Градиент сурет болғандықтан, оны кішірейтіп, фонға қайталап төсеуге болады:

:::live dots
@ height: 160
@ note: `background-size` мәнін `12px 12px` қыл, сосын `40px 40px`. Нүктелердің көлемі өзгерді ме, әлде арасы ма?
=== index.html
<section class="paper">
  <h3>Шахмат кеші</h3>
  <p>Тақта бар, сағат бар, бәсекелес керек.</p>
</section>
=== style.css
.paper {
  padding: 8px 24px;
  background-color: #f8f2e4;
  background-image: radial-gradient(#d9c79d 2px, transparent 2px);
  background-size: 22px 22px;
}
:::

`radial-gradient` ортадан шетке қарай боялады: алғашқы 2 пиксель қоңырқай, одан әрі `transparent`, яғни мөлдір. `background-size` бір нүктенің ұяшығын 22 пиксель қылады, браузер сол ұяшықты бүкіл қорапқа қайталап шығады.

Фотосуретті де фонға қоюға болады. Оны қайталамайды, керісінше бүкіл қорапты жапқанша үлкейтеді:

```css
.hero {
  background: url("images/dala.jpg") center / cover no-repeat;
}
```

`cover` «бос жер қалмасын» дегені: артық шеті кесіледі, `center` болғандықтан, суреттің ортасы көрінеді. Суреттің өзі мазмұн болса, оны фонға емес, `alt` мәтіні бар `<img>` тегіне сал: фонды экран оқу құралы айтпайды.

## Бұрыш пен көлеңке {#shape}

:::live talk
@ height: 190
@ note: Көлеңкенің бастапқы үш мәнін кезекпен өзгерт: `20px 4px 14px`, `0 20px 14px`, `0 4px 40px`. Әр сан нені жылжытады?
=== index.html
<p class="avatar">АС</p>
<p class="bubble">Сабақтан кейін шахмат ойнаймыз ба?</p>
=== style.css
.avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background-color: #0b6e4f;
  color: white;
  line-height: 56px;
  text-align: center;
}

.bubble {
  max-width: 280px;
  padding: 12px 16px;
  border-radius: 16px;
  background-color: white;
  box-shadow: 0 4px 14px rgb(0 0 0 / 25%);
}
:::

`border-radius` - **бұрыш радиусы** (border radius), ол үшкір ұшты доғаға айналдырады. Шаршыға `50%` берсең, дөңгелек шығады. Бір жол мәтінді тігінен ортаға қою үшін `line-height` қораптың биіктігімен тең алынды.

`box-shadow` мәнінің реті мынадай: оңға жылжуы, төмен жылжуы, бұлдырлығы, түсі. Түстің соңындағы `/ 25%` - **мөлдірлік** (opacity): 0% болса, түс көрінбейді, 100% болса, тұтас. Көлеңке жұмсақ болуы үшін қара түс осылай әлсіретіледі.

:::predict pill
@ q: Ені 200, биіктігі 40 пиксель жолаққа тым үлкен радиус берілді. Пішіні қандай болады?
@ height: 100
=== index.html
<p class="tag"></p>
=== style.css
.tag {
  width: 200px;
  height: 40px;
  border-radius: 999px;
  background-color: teal;
}
=== options
* Сопақша, жұмыртқа сияқты
*! Екі ұшы жартылай шеңбер, ортасы түзу
* Дәл шеңбер
* Тік төртбұрыш: мән тым үлкен, есепке алынбайды
=== why
Радиус сыймаса, браузер оны қысқа қабырғаның жартысына дейін, яғни 20 пиксельге кішірейтеді. Сондықтан `999px` «ұшы толық дөңгелек болсын» дегенді білдіреді. Сопақша шығару үшін `50%` жазылады.
:::

## Күй: тінтуір, пернетақта, басу {#states}

Батырма басылатынын білдіріп тұруы керек. Ол үшін бір элементке бірнеше көрініс жазылады.

:::live tickets
@ height: 130
@ note: Тінтуірді апар, батырманы басып, жібермей ұстап тұр. Сосын `Tab` пернесімен екеуінің арасында жүр. Соңғы ережені өшірсең, не жоғалады?
=== index.html
<p>Мектеп театры, жұма, 17:00</p>
<button type="button">Билет алу</button>
<button type="button">Рөлдер тізімі</button>
=== style.css
button {
  padding: 12px 20px;
  border: 0;
  border-radius: 8px;
  background-color: #1d4e89;
  color: white;
  font: inherit;
}

button:hover {
  background-color: #163b68;
}

button:active {
  background-color: #0b2038;
}

button:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 3px;
}
:::

`:hover` - **псевдокласс** (pseudo-class). Ол элементтің тегін емес, қазіргі күйін айтады:

| Селектор | Қай кезде |
|---|---|
| `:hover` | тінтуір элементтің үстінде тұр |
| `:active` | элемент дәл қазір басылып тұр |
| `:focus` | фокус осы элементте, оған қалай жеткені маңызды емес |
| `:focus-visible` | фокус осында, әрі оны көрсету керек: пернетақтамен келдің не өріске жазып отырсың |

Фокуспен [семантика сабағында](week-5.html) таныстың: ол - пернетақтаның бетте қай жерде тұрғаны. Тінтуір ұстай алмайтын адамға сызық көрсеткіш сияқты керек. Ал батырманы тінтуірмен басқанда ол артық, сондықтан `:focus` емес, `:focus-visible` жазылады.

`outline` қораптың сыртынан жүреді, орын алмайды, сондықтан көршілер жылжып кетпейді. Псевдокласс нақтылықта класс болып саналады, сондықтан `button:hover` жай `button` ережесін жеңеді. Ал басқан сәтте тінтуір де үстінде тұрады, яғни `:hover` пен `:active` қатар тиеді. Олардың күші тең, сол себепті `:active` кейін жазылады.

:::warn
Дизайнға ұнамады деп `outline: none` жазу. Тінтуірмен жүрген адам байқамайды, ал пернетақтамен жүрген адам қай батырмада тұрғанын білмей қалады. Сызықты өшірме, `:focus-visible` ішінде өз түсіңмен қайта сал.
:::

:::note
Телефонда тінтуір жоқ. Бағаны, түсіндірмені не батырманы тек `:hover` кезінде көрсетсең, телефондағы адам оны таппай кетеді.
:::

:::deep «Мазмұнға өту» сілтемесін жасыру
Беттің басындағы «Мазмұнға өту» сілтемесі көретін адамға артық көрінеді. Оны фокус түспей тұрғанда ғана жасыруға болады:

```css
.skip:not(:focus) {
  display: block;
  height: 1px;
  overflow: hidden;
}
```

`:not()` керісінше таңдайды: жақшадағыға сай келмейтінін. `Tab` басқанда сілтеме фокус алады, шарт бұзылып, ол толық шығады. `display: none` мұнда жарамайды: беттен мүлде алынған элементке фокус та түспейді.
:::

## Ретіне қарай таңдау {#nth}

Ұзын кестеде көз көрші жолға ауып кетеді. Жолдарды кезекпен бояған көмектеседі, ал әр екінші жолға қолмен класс жазудың қажеті жоқ:

:::live run
@ height: 230
@ note: `even` орнына `3n` жаз, сосын `2n+1`. Енді `<tbody>` ішіне жаңа жол қос: өрнек өзі жалғасады.
=== index.html
<table>
  <caption>100 метрге жүгіру</caption>
  <thead>
    <tr><th scope="col">Оқушы</th><th scope="col">Уақыты</th></tr>
  </thead>
  <tbody>
    <tr><td>Тимур</td><td>12,4 с</td></tr>
    <tr><td>Алуа</td><td>12,9 с</td></tr>
    <tr><td>Нұрлан</td><td>13,1 с</td></tr>
    <tr><td>Жанель</td><td>13,8 с</td></tr>
  </tbody>
</table>
=== style.css
table {
  border-collapse: collapse;
}

th, td {
  padding: 8px 20px;
  text-align: start;
}

tbody tr:nth-child(even) {
  background-color: #dfeaf4;
}

tbody tr:first-child {
  font-weight: bold;
}
:::

`:nth-child()` элементтің сыртқы элемент ішіндегі орнына қарайды. `even` - жұп, `odd` - тақ орындар. Формула да беруге болады: `n` орнына 0, 1, 2, 3 қойып шық. `3n` дегені - 3, 6, 9, ал `3n+1` - 1, 4, 7. Бірінші мен соңғының өз атауы бар: `:first-child`, `:last-child`.

`border-collapse: collapse` ұяшықтардың арасындағы саңылауды жояды, сонда жолдың фоны үзілмейді.

:::predict second
@ q: `p:nth-child(2)` қай жолды қызартады?
@ height: 150
=== index.html
<section>
  <h3>Апта мәзірі</h3>
  <p>Дүйсенбі: палау</p>
  <p>Сейсенбі: кеспе</p>
</section>
=== style.css
p:nth-child(2) {
  color: crimson;
}
=== options
*! «Дүйсенбі: палау»
* «Сейсенбі: кеспе»
* Екеуін де
* Ешқайсысын
=== why
Санаққа тек абзацтар емес, көршілердің бәрі кіреді: тақырып - бірінші, «Дүйсенбі» - екінші. Селектор «екінші орында тұрсын, әрі `<p>` болсын» дейді. Екінші абзац керек болса, `p:nth-of-type(2)` жазылады.
:::

## HTML-де жоқ бөлік: ::before мен ::after {#pseudo}

Кітапхана сөресіне жаңа кітаптар түсті. «жаңа» деген белгіні әр жолға қолмен жазбай, класс арқылы қосамыз:

:::live shelf
@ height: 160
@ note: `content` жолын өшір. Қалған алты жол орнында тұр, бірақ белгі шықпайды.
=== index.html
<h3>Астрономия сөресі</h3>
<ul>
  <li class="new">Жұлдызды аспан картасы</li>
  <li>Айға сапар</li>
  <li class="new">Телескопты қолдан жасау</li>
</ul>
=== style.css
.new::after {
  content: "жаңа";
  margin-left: 8px;
  padding: 2px 10px;
  border-radius: 999px;
  background-color: #ffd166;
  color: #3d2c00;
  font-size: 0.8rem;
}
:::

`::before` элемент мазмұнының басына, `::after` соңына бір бөлік қосады. Ол HTML-де жоқ, бірақ беттен қорап болып көрінеді, сондықтан **псевдоэлемент** (pseudo-element) деп аталады. Псевдокласс бұрыннан бар элементті таңдайды, псевдоэлемент жаңа бөлік жасайды. Екеуін қос нүктенің санынан ажыратасың.

`content` міндетті. Мәтін емес, тек пішін керек болса, оны бос жазасың. Мысалы, жолдың басына жасыл нүкте қою:

```css
.free::before {
  content: "";
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 8px;
  border-radius: 50%;
  background-color: #1b7f4b;
}
```

:::note
Маңызды сөзді `content` ішіне жазба. Оны адам белгілеп көшіре алмайды, беттен іздесе, таппайды. Баға, күн, ескерту сияқты мазмұн HTML-де тұрады, ал мұнда тек безендіру болады. Мәтін өрісі мен суретте `::after` істемейді, себебі олардың ішіне мазмұн салынбайды.
:::

## Ішіне қарап таңдау: :has() {#has}

Осыған дейін селектор сырттан ішке қарай ғана жүрді. `:has()` керісінше жұмыс істейді: белгіленген өрісі бар жолдың өзін таңдайды.

:::live basket
@ height: 200
@ note: Ұяшықтарды белгілеп көр. Сосын `.item:has(:checked)` орнына `.item:not(:has(:checked))` жаз: енді қай жолдар боялды?
=== index.html
<h3>Дүкеннен алатын заттар</h3>
<p class="item"><label><input type="checkbox" checked> Нан</label></p>
<p class="item"><label><input type="checkbox"> Сүт</label></p>
<p class="item"><label><input type="checkbox"> Жұмыртқа</label></p>
=== style.css
.item {
  margin: 0 0 6px;
  padding: 10px 14px;
  border-radius: 8px;
  background-color: #eef1f5;
}

.item:has(:checked) {
  background-color: #cfeeda;
  text-decoration: line-through;
}
:::

`.item:has(:checked)` сөзбен оқылса: «ішінде белгіленген өрісі бар `.item`». Стиль сыртқы элементке тиді, ал шарт ішкісінде тұр. Бұрын мұндай тізімге JavaScript керек еді.

`:not()` болса, керісінше, жақшадағы сипатқа сай келмейтінін таңдайды. Екеуін бірге қолдансаң, «ішінде белгісі жоқ жол» деген шарт та шығады.

Форма өрісінің басқа да күйлері бар: `:required` - міндетті, `:disabled` - өшірулі, `:invalid` - дұрыс толтырылмаған. Оларды `:has()` ішіне де қоюға болады:

```css
.card:has(img) { padding: 0; }                 /* ішінде суреті бар карточка */
form:has(:invalid) button { opacity: 0.6; }    /* қатесі бар форманың батырмасы */
```

`opacity` бүкіл элементті мөлдір қылады. Барлық негізгі браузер `:has()` селекторын 2023 жылдың соңынан бері түсінеді.

:::task fair
@ level: 1
@ title: Күзгі жәрмеңке
=== text
Афишаның мәтіні ақ, ал фоны жоқ, сондықтан бет бос көрінеді. `.hero` ережесін толықтыр:

- фоны солдан оңға (`90deg`) `#8c1c2b` түсінен `#3d2c6b` түсіне өтетін градиент;
- төрт бұрышының радиусы `16px`, ішкі шегінісі төрт жағынан `24px`;
- көлеңкесі: оңға жылжымайды, төмен `6px`, бұлдырлығы `18px`, түсі `rgb(0 0 0 / 30%)`.
=== ro index.html
<section class="hero">
  <h1>Күзгі жәрмеңке</h1>
  <p>Бал, алма, қауын. Сенбіде орталық алаңда.</p>
</section>
=== start style.css
.hero {
  color: white;
}
=== ref style.css
.hero {
  color: white;
  background: linear-gradient(90deg, #8c1c2b, #3d2c6b);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 6px 18px rgb(0 0 0 / 30%);
}
=== tests
- Фоны солдан оңға өтетін градиент :: {
  const g = css($(".hero"), "background-image");
  if (!/linear-gradient/.test(g)) return "Градиент көрінбейді. Ол background ішіне жазылады, background-color оны қабылдамайды";
  const a = g.indexOf("140, 28, 43"), b = g.indexOf("61, 44, 107");
  if (a < 0 || b < 0) return "Градиенттің екі түсі #8c1c2b және #3d2c6b болуы керек";
  const right = /\(\s*(90deg|to right)/.test(g), left = /\(\s*(270deg|-90deg|to left)/.test(g);
  return (right && a < b) || (left && b < a) || "Бағыты не түстердің реті басқа: сол жағы #8c1c2b, оң жағы #3d2c6b болуы керек"; }
- Бұрышы `16px`, ішкі шегінісі `24px` :: { const x = $(".hero"); const r = ["top-left", "top-right", "bottom-right", "bottom-left"].every((k) => css(x, `border-${k}-radius`) === "16px"); const p = ["top", "right", "bottom", "left"].every((k) => css(x, `padding-${k}`) === "24px"); return (r && p) || `Қазір бұрыштың радиусы ${css(x, "border-top-left-radius")}, шегінісі ${css(x, "padding-top")} және ${css(x, "padding-left")}`; }
- Көлеңкесі шарттағыдай :: { const s = css($(".hero"), "box-shadow"); return /^rgba\(0, 0, 0, 0\.3\) 0px 6px 18px 0px$/.test(s) || (s === "none" ? "Көлеңке әлі жоқ" : `Көлеңке қазір мынадай: ${s}. Реті: оңға, төмен, бұлдырлық, түс`); }
- Мәтін ақ күйінде :: color($(".hero"), "color") === "#ffffff" || `Мәтіннің түсі қазір ${color($(".hero"), "color")}, ақ болып қалуы керек`
=== hints
- Балмұздақ карточкасының мысалында төрт қасиеттің төртеуі де бар. Сандары мен түстерін ауыстырасың.
- Градиенттің жазылу реті: бағыты, бірінші түсі, екінші түсі. Көлеңкенікі: оңға, төмен, бұлдырлық, түс.
- `background: linear-gradient(90deg, #8c1c2b, #3d2c6b);` және `box-shadow: 0 6px 18px rgb(0 0 0 / 30%);`.
=== after
Ақ мәтіннің градиенттегі екі түспен де контрасты 9:1-ден жоғары, сондықтан сөз қай жерде тұрса да оқылады.
:::

:::task team
@ level: 1
@ title: Дебат командасының белгілері
=== text
Команда мүшелерінің суреті жоқ, орнына аты-жөнінің бас әріптері тұрады. `.avatar` ережесін толықтырып, оны дөңгелек белгіге айналдыр:

- ені мен биіктігі `64px`, пішіні дәл дөңгелек;
- фоны `#1d4e89`, мәтіні ақ;
- әріптер көлденеңінен де, тігінен де ортада тұрсын.
=== ro index.html
<h1>Дебат командасы</h1>
<p class="avatar">АБ</p>
<p>Айша, бірінші спикер</p>
<p class="avatar">ЕС</p>
<p>Ерлан, екінші спикер</p>
=== start style.css
.avatar {
  background-color: #1d4e89;
}
=== ref style.css
.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background-color: #1d4e89;
  color: white;
  line-height: 64px;
  text-align: center;
}
=== tests
- Ені мен биіктігі 64 пиксель :: { const r = rect($(".avatar")); return $$(".avatar").every((x) => near(rect(x).width, 64, 0.6) && near(rect(x).height, 64, 0.6)) || `Белгінің көлемі қазір ${Math.round(r.width)} × ${Math.round(r.height)}`; }
- Пішіні дөңгелек :: {
  for (const k of ["top-left", "top-right", "bottom-right", "bottom-left"]) {
    const v = css($(".avatar"), `border-${k}-radius`);
    if (parseFloat(v) < (v.includes("%") ? 50 : 32)) return `Бұрыштың радиусы қазір ${v}. Шеңбер шығуы үшін ол қабырғаның жартысына жетуі керек`;
  }
  return true; }
- Фоны `#1d4e89`, мәтіні ақ :: (color($(".avatar"), "background-color") === "#1d4e89" && color($(".avatar"), "color") === "#ffffff") || `Мәтіннің түсі қазір ${color($(".avatar"), "color")}`
- Әріптер дәл ортада :: {
  for (const x of $$(".avatar")) {
    const r = document.createRange();
    r.selectNodeContents(x);
    const t = r.getBoundingClientRect(), b = rect(x);
    if (!near((t.left + t.right) / 2, (b.left + b.right) / 2, 2)) return "Әріптер көлденеңінен ортада емес";
    if (!near((t.top + t.bottom) / 2, (b.top + b.bottom) / 2, 3)) return "Әріптер тігінен ортада емес. Бір жол мәтінге line-height көмектеседі";
  }
  return true; }
=== hints
- Дөңгелек белгі «Бұрыш пен көлеңке» бөлімінің мысалында бар, көлемі ғана басқа.
- Алдымен шаршы жаса: ені мен биіктігі бірдей. Сосын бұрышын дөңгелектеп, әріптерді екі бағытта ортаға қой.
- Тігінен ортаға қою үшін `line-height: 64px;`, көлденеңінен `text-align: center;` жазылады.
=== after
`line-height` тәсілі бір жолға сыятын мәтінге ғана жарайды. Екі жол болса, екіншісі қораптан шығып кетер еді. Кез келген мазмұнды ортаға қоюды Flexbox сабағында үйренесің.
:::

:::task lost-focus
@ level: 2
@ type: fix
@ title: Tab бассаң, жоғалып кетесің
=== text
Кітап алмасу бетін пернетақтамен аралап көр: `Tab` басқанда қай сілтемеде тұрғаның көрінбейді. Тінтуірді апарғанда да мәтін оқылмай қалады. Стильді түзет:

- сілтеме мен батырмаға `Tab` арқылы жеткенде айналасында кемінде `3px` тұтас `outline` сызығы шықсын, оның ақ беттен контрасты кемінде 3:1 болсын;
- фокус жоқ кезде сызық көрінбесін;
- тінтуір үстінде тұрғанда фон бұрынғыдан өзгеше болсын, бірақ мәтінмен контрасты 4,5:1-ден төмендемесін.
=== ro index.html
<nav>
  <a href="#shelf">Сөрелер</a>
  <a href="#rules">Ереже</a>
</nav>
<h1 id="shelf">Кітап алмасу сөресі</h1>
<p>Бір кітап қойсаң, бір кітап аласың.</p>
<button type="button">Кітап қосу</button>
<p id="rules">Беті жыртылған кітап алынбайды.</p>
=== start style.css
* {
  outline: none;
}

a, button {
  display: inline-block;
  padding: 12px 16px;
  border: 0;
  background-color: #0b5563;
  color: white;
  font: inherit;
}

a:hover, button:hover {
  background-color: #fde68a;
}
=== ref style.css
a, button {
  display: inline-block;
  padding: 12px 16px;
  border: 0;
  background-color: #0b5563;
  color: white;
  font: inherit;
}

a:hover, button:hover {
  background-color: #fde68a;
  color: #1f2937;
}

a:focus-visible, button:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 3px;
}
=== tests
- Фокус түскенде кемінде `3px` тұтас сызық шығады :: {
  for (const x of $$("a, button")) {
    x.focus();
    const st = css(x, "outline-style"), w = parseFloat(css(x, "outline-width"));
    x.blur();
    if (st !== "solid") return `«${text(x)}» элементіне фокус түскенде сызық ${st === "none" ? "жоқ" : "тұтас емес"}`;
    if (w < 3) return `«${text(x)}» сызығының қалыңдығы ${w} пиксель`;
  }
  return true; }
- Сызық ақ беттен анық ажыратылады :: {
  const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const x of $$("a, button")) {
    x.focus();
    const st = css(x, "outline-style"), k = 1.05 / (lum(color(x, "outline-color")) + 0.05);
    x.blur();
    if (st === "none") return "Алдымен фокус сызығын қайтар";
    if (k < 3) return `Сызықтың ақ фонмен контрасты ${k.toFixed(1).replace(".", ",")}:1, кемінде 3:1 керек`;
  }
  return true; }
- Фокус жоқ кезде сызық та жоқ :: { document.activeElement.blur(); return $$("a, button").every((x) => css(x, "outline-style") === "none" || parseFloat(css(x, "outline-width")) === 0 || /, 0\)$/.test(css(x, "outline-color"))) || "Сызық әрқашан көрініп тұр. Оны :focus-visible ішіне жаз"; }
- Тінтуір үстінде тұрғанда мәтін анық оқылады :: {
  const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const x of [$("a"), $("button")]) {
    const was = color(x, "background-color");
    await hover(x);
    const bg = color(x, "background-color"), a = lum(bg), b = lum(color(x, "color")), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (bg === was) return `«${text(x)}» үстіне тінтуір апарғанда фон өзгермеді`;
    if (k < 4.5) return `«${text(x)}» үстінде контраст ${k.toFixed(1).replace(".", ",")}:1, кемінде 4,5:1 керек`;
  }
  return true; }
=== hints
- Бірінші ережеге қара: ол бүкіл беттен нені алып тастап тұр? Ал тінтуір ережесінде тек фон ауысады, мәтін ақ күйінде қалады.
- Бірінші ережені өшір. Сосын екі элементке ортақ `:focus-visible` ережесін қос, ал `:hover` ішіне күңгірт мәтін түсін жаз.
- Жаңа ереже мынадай болуы мүмкін: `a:focus-visible, button:focus-visible { outline: 3px solid #b45309; outline-offset: 3px; }`.
=== after
Өз бетіңді тексерудің ең тез жолы: тінтуірді шетке қойып, бетті басынан аяғына дейін `Tab` пен `Enter` арқылы аралап шық.
:::

:::task pool
@ level: 2
@ title: Бассейн кестесі
=== text
Бассейнде күніне үш сеанс бар. Кесте оқуға ыңғайлы болуы үшін жолдарын ретіне қарай безендір. HTML-ге класс қосуға болмайды:

- `<thead>` жолының фоны `#1d4e89`, мәтіні ақ;
- `<tbody>` ішіндегі жұп жолдардың фоны `#e3edf6`, тақ жолдар фонсыз қалсын;
- әр күннің соңғы сеансынан кейін, яғни 3, 6, 9-жолдың астында `2px` тұтас `#1d4e89` сызық тұрсын, басқа жолдарда сызық болмасын;
- әр жолдың бірінші ұяшығы қалың қаріппен шықсын, қалғандары кәдімгідей.

Тексеру кестеге тағы үш жол қосып көреді: өрнек өзі жалғасуы керек.
=== ro index.html
<table>
  <caption>Бос орындар</caption>
  <thead>
    <tr><th scope="col">Күні</th><th scope="col">Уақыты</th><th scope="col">Орын</th></tr>
  </thead>
  <tbody>
    <tr><td>Дүйсенбі</td><td>9:00</td><td>4</td></tr>
    <tr><td>Дүйсенбі</td><td>14:00</td><td>0</td></tr>
    <tr><td>Дүйсенбі</td><td>19:00</td><td>7</td></tr>
    <tr><td>Сәрсенбі</td><td>9:00</td><td>12</td></tr>
    <tr><td>Сәрсенбі</td><td>14:00</td><td>3</td></tr>
    <tr><td>Сәрсенбі</td><td>19:00</td><td>1</td></tr>
    <tr><td>Жұма</td><td>9:00</td><td>9</td></tr>
    <tr><td>Жұма</td><td>14:00</td><td>5</td></tr>
    <tr><td>Жұма</td><td>19:00</td><td>0</td></tr>
  </tbody>
</table>
=== start style.css
table {
  border-collapse: collapse;
}

th, td {
  padding: 8px 14px;
  text-align: start;
}
=== ref style.css
table {
  border-collapse: collapse;
}

th, td {
  padding: 8px 14px;
  text-align: start;
}

thead tr {
  background-color: #1d4e89;
  color: white;
}

tbody tr:nth-child(even) {
  background-color: #e3edf6;
}

tbody tr:nth-child(3n) {
  border-bottom: 2px solid #1d4e89;
}

td:first-child {
  font-weight: bold;
}
=== tests
- Тақырып жолының фоны `#1d4e89`, мәтіні ақ :: { const th = $("thead th"), bg = [th, th.parentElement, $("thead")].map((x) => color(x, "background-color")); return (bg.includes("#1d4e89") && color(th, "color") === "#ffffff") || `Тақырыптың мәтіні қазір ${color(th, "color")}`; }
- Жұп жолдардың фоны `#e3edf6`, тақ жолдар фонсыз, жаңа жолда да солай :: {
  const body = $("tbody"), add = [0, 1, 2].map(() => { const r = body.rows[0].cloneNode(true); body.append(r); return r; });
  const on = (r) => color(r, "background-color") === "#e3edf6" || [...r.cells].every((c) => color(c, "background-color") === "#e3edf6");
  const plain = (r) => [r, ...r.cells].every((x) => css(x, "background-color") === "rgba(0, 0, 0, 0)" || color(x, "background-color") === "#ffffff");
  const bad = [...body.rows].findIndex((r, i) => (i % 2 ? !on(r) : !plain(r)));
  add.forEach((r) => r.remove());
  return bad < 0 || `${bad + 1}-жолдың фоны ${bad % 2 ? "боялмаған" : "артық боялған"}`; }
- 3, 6, 9-жолдың астында ғана `2px` сызық бар, жаңа жолда да солай :: {
  const body = $("tbody"), add = [0, 1, 2].map(() => { const r = body.rows[0].cloneNode(true); body.append(r); return r; });
  const line = (x) => css(x, "border-bottom-style") === "solid" && css(x, "border-bottom-width") === "2px" && color(x, "border-bottom-color") === "#1d4e89";
  const on = (r) => line(r) || [...r.cells].every((c) => line(c));
  const bad = [...body.rows].findIndex((r, i) => on(r) !== (i % 3 === 2));
  add.forEach((r) => r.remove());
  return bad < 0 || `${bad + 1}-жолдың астында ${bad % 3 === 2 ? "2px #1d4e89 сызық жоқ" : "артық сызық тұр"}`; }
- Бірінші ұяшық қалың, қалғандары кәдімгідей :: $$("tbody tr").every((r) => [...r.cells].every((c, i) => css(c, "font-weight") === (i ? "400" : "700"))) || `Бірінші жолдағы ұяшықтардың қалыңдығы: ${[...$("tbody tr").cells].map((c) => css(c, "font-weight")).join(", ")}`
=== hints
- Төрт талап - төрт ереже. Жолды `tr`, ұяшықты `td` арқылы таңдайсың, орнын псевдокласс айтады.
- Жұп орынға `even`, әр үшіншіге `3n` формуласы керек. Бірінші ұяшықтың өз псевдокласы бар.
- `tbody tr:nth-child(3n) { border-bottom: 2px solid #1d4e89; }` және `td:first-child { font-weight: bold; }`.
=== after
Алтыншы жолға екі ереже қатар тиді: ол әрі жұп, әрі үшінші. Қасиеттері бөлек болғандықтан таласпайды, фон да, сызық та шығады.
:::

:::task cleanup
@ level: 2
@ title: Үш күйлі батырма
=== text
Сенбілікке шақыратын беттің батырмасын өзің безендір. Түстер - өз таңдауың, талаптары мынадай:

- қалыпты күйде: фоны бар, мәтінімен контрасты кемінде 4,5:1, бұрышы кемінде `6px`, биіктігі кемінде 44 пиксель;
- `:hover`: фоны өзгереді, контрасты 4,5:1-ден төмендемейді;
- `:active`: фоны алдыңғы екеуінен де бөлек;
- `:focus-visible`: кемінде `3px` тұтас `outline` сызығы;
- батырма басылып тұрғанда `:active` көрінісі жеңуі керек.
=== ro index.html
<h1>Өзен жағасын тазалау</h1>
<p>Жексенбі, 10:00. Қолғап пен қапты өзіміз береміз.</p>
<button type="button" class="join">Мен де барамын</button>
=== start style.css
.join {
  font: inherit;
}
=== ref style.css
.join {
  font: inherit;
  padding: 14px 22px;
  border: 0;
  border-radius: 10px;
  background-color: #0b6e4f;
  color: white;
}

.join:hover {
  background-color: #095a41;
}

.join:active {
  background-color: #053626;
}

.join:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 3px;
}
=== tests
- Қалыпты күйде мәтін анық, бұрышы дөңгелек, биіктігі жеткілікті :: {
  const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const x = $(".join"), a = lum(color(x, "background-color")), b = lum(color(x, "color")), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  if (k < 4.5) return `Контраст қазір ${k.toFixed(1).replace(".", ",")}:1`;
  if (parseFloat(css(x, "border-top-left-radius")) < 6) return `Бұрыштың радиусы қазір ${css(x, "border-top-left-radius")}`;
  return rect(x).height >= 43.9 || `Биіктігі қазір ${Math.round(rect(x).height)} пиксель, ішкі шегіністі үлкейт`; }
- Тінтуір апарғанда фон өзгереді, мәтін оқылады :: {
  const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const x = $(".join"), was = color(x, "background-color");
  await hover(x);
  const bg = color(x, "background-color"), a = lum(bg), b = lum(color(x, "color")), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  if (bg === was) return "Тінтуір апарғанда фон өзгермеді";
  return k >= 4.5 || `Тінтуір үстінде тұрғанда контраст ${k.toFixed(1).replace(".", ",")}:1`; }
- Пернетақтамен жеткенде `3px` сызық шығады :: {
  const x = $(".join");
  x.focus();
  const st = css(x, "outline-style"), w = parseFloat(css(x, "outline-width"));
  x.blur();
  if (st === "none") return "Фокус түскенде батырманың айналасында сызық жоқ";
  return (st === "solid" && w >= 3) || `Фокус кезіндегі сызық тұтас әрі кемінде 3px болуы керек, қазір ${st}, ${w} пиксель`; }
- Басып тұрғанда фон үшінші түске ауысады :: {
  const x = $(".join"), st = document.createElement("style");
  st.textContent = src("style.css").replace(/:active\b/g, ".sim-active").replace(/:hover\b/g, ".sim-hover");
  document.head.append(st);
  x.style.transition = "none";
  const bg = (c) => { x.className = `join ${c}`; return color(x, "background-color"); };
  const calm = bg(""), over = bg("sim-hover"), down = bg("sim-hover sim-active");
  x.className = "join";
  x.style.transition = "";
  st.remove();
  if (down === over) return "Басып тұрғанда фон :hover кезіндегідей қалады. :active ережесі бар ма, ол :hover ережесінен төмен тұр ма?";
  return down !== calm || "Басып тұрғандағы фон қалыпты күйдегімен бірдей"; }
=== hints
- Алдымен батырманың қалыпты күйін бітір: шегініс, бұрыш, фон, мәтін. Сосын үш күйдің әрқайсысына бір-бір ереже қос.
- Күйлерге бір реңкті қолдан: `:hover` сәл күңгірт, `:active` одан да күңгірт. Ретін сақта: алдымен `:hover`, кейін `:active`.
- `.join:hover { background-color: #095a41; }`, одан кейін `.join:active { background-color: #053626; }`.
=== after
Күйлердің түсі бір реңктен шықса, батырма «басқа нәрсеге айналғандай» емес, басылғандай көрінеді.
:::

:::task robots
@ level: 2
@ title: Міндетті өрістің жұлдызшасы
=== text
Робот жарысына тіркелу формасында қай өріс міндетті екені көрінбейді. HTML-ге тимей, стильмен белгіле:

- `required` атрибуты бар өрістің `<label>` мәтінінен кейін `::after` арқылы `#b42318` түсті `*` шықсын;
- міндетті емес өрісте жұлдызша болмасын;
- қай өріс толтырылып жатса (фокус соның ішінде), сол өрістің бүкіл `.field` жолының фоны `#fff3c4` болсын.

Тексеру бір өріске `required` қосып, екіншісінен алып көреді: жұлдызша соған ілесуі керек.
=== ro index.html
<h1>Робот жарысына тіркелу</h1>
<form>
  <p class="field">
    <label for="team">Команда атауы</label> <input id="team" name="team" required>
  </p>
  <p class="field">
    <label for="place">Қала не ауыл</label> <input id="place" name="place">
  </p>
  <p class="field">
    <label for="mail">Пошта</label> <input id="mail" name="mail" type="email" required>
  </p>
  <p class="field">
    <label for="robot">Роботтың аты</label> <input id="robot" name="robot">
  </p>
  <button type="submit">Жіберу</button>
</form>
=== start style.css
.field {
  margin: 0 0 8px;
  padding: 10px 12px;
}
=== ref style.css
.field {
  margin: 0 0 8px;
  padding: 10px 12px;
}

.field:has(:required) label::after {
  content: " *";
  color: #b42318;
}

.field:has(:focus) {
  background-color: #fff3c4;
}
=== tests
- Міндетті екі өрісте `#b42318` түсті жұлдызша бар :: {
  for (const id of ["team", "mail"]) {
    const s = getComputedStyle($(`label[for="${id}"]`), "::after");
    if (!s.content.includes("*")) return `«${text($(`label[for="${id}"]`))}» белгісінде жұлдызша жоқ`;
    if (s.color !== "rgb(180, 35, 24)") return `Жұлдызшаның түсі қазір ${s.color}`;
  }
  return true; }
- Міндетті емес өрістерде жұлдызша жоқ :: ["place", "robot"].every((id) => !getComputedStyle($(`label[for="${id}"]`), "::after").content.includes("*")) || "Жұлдызша барлық өріске қосылып кетті. Шартты :has() ішіне жаз"
- Жұлдызша `required` атрибутына ілеседі :: {
  const star = (id) => getComputedStyle($(`label[for="${id}"]`), "::after").content.includes("*");
  $("#place").required = true; $("#team").required = false;
  const ok = star("place") && !star("team");
  $("#place").required = false; $("#team").required = true;
  return ok || "Жұлдызша өрістің ретіне не id мәніне байланған. Ол :required күйіне қарауы керек"; }
- Фокус түскен өрістің жолы ғана боялады :: {
  const f = $$(".field");
  const on = () => f.map((x) => color(x, "background-color") === "#fff3c4");
  $("#place").focus();
  const a = on();
  $("#place").blur();
  const b = on();
  return (eq(a, [false, true, false, false]) && !b.includes(true)) || (a[1] ? "Фокус жоқ кезде де жол боялып тұр" : "Өріске фокус түскенде .field фоны өзгермеді"); }
=== hints
- Екі талапта да шарт өрісте, ал өзгеретіні - сыртындағы не қасындағы элемент. Ішіне қарап таңдайтын селектор қайсы еді?
- `.field:has(:required)` міндетті өрісі бар жолды табады. Сосын бос орын қойып, соның ішіндегі `label::after` дегенге көшесің.
- `.field:has(:required) label::after { content: " *"; color: #b42318; }`. Екінші ереженің селекторы - `.field:has(:focus)`.
=== after
Стиль HTML-дегі атрибутқа қарап тұр, сондықтан өріс міндетті болуын қойса, жұлдызша өзі жоғалады. Беттің басына «* - міндетті өріс» деп бір жол жазып қойған да дұрыс.
:::

:::task defence
@ level: 3
@ title: Жоба қорғауға дайындық
=== text
Аружан ғылыми жобасын қорғауға дайындалып жүр. Тізім JavaScript қолданбай-ақ жұмыс істеуі керек: белгі қойылса, көрініс өзі өзгереді. HTML дайын, `style.css` жаз:

- әр `.item` жолының ішкі шегінісі, фоны және кемінде `8px` дөңгелек бұрышы бар, жолдардың арасы дәл `8px`;
- белгіленген жолдың фоны ауысады, мәтіні сызылады (`line-through`);
- белгіленген жолдың соңында `::after` арқылы «дайын» деген сөз шығады, белгіленбегенінде болмайды;
- `.ready` абзацы жасырын тұрады (`display: none`), төрт ұяшықтың төртеуі де белгіленгенде ғана көрінеді;
- ұяшыққа пернетақтамен жеткенде бүкіл `.item` айналасында кемінде `2px` тұтас `outline` сызығы шығады.
=== ro index.html
<main class="list">
  <h1>Жоба қорғау</h1>
  <p class="item"><label><input type="checkbox"> Слайдтар дайын</label></p>
  <p class="item"><label><input type="checkbox"> Сөзімді жаттадым</label></p>
  <p class="item"><label><input type="checkbox"> Макет жиналды</label></p>
  <p class="item"><label><input type="checkbox"> Сұрақтарға жауап ойластырдым</label></p>
  <p class="ready">Бәрі дайын, сахнаға шығуға болады!</p>
</main>
=== start style.css
.item {
  background-color: #eef1f5;
}

.ready {
  display: none;
}
=== ref style.css
.item {
  margin: 0 0 8px;
  padding: 12px 16px;
  border-radius: 10px;
  background-color: #eef1f5;
}

.item:has(:checked) {
  background-color: #cfeeda;
}

.item:has(:checked) label {
  text-decoration: line-through;
}

.item:has(:checked)::after {
  content: "дайын";
  margin-left: 8px;
  font-weight: bold;
}

.item:has(:focus-visible) {
  outline: 2px solid #1d4e89;
}

.ready {
  display: none;
}

.list:not(:has(input:not(:checked))) .ready {
  display: block;
}
=== tests
- Жолдың шегінісі, фоны, бұрышы бар, арасы `8px` :: {
  const l = $$(".item"), x = l[0];
  if (parseFloat(css(x, "padding-left")) < 4 || parseFloat(css(x, "padding-top")) < 4) return "Жолдың ішкі шегінісі жоқ не тым аз";
  if (css(x, "background-color") === "rgba(0, 0, 0, 0)") return "Жолдың фоны жоқ";
  if (parseFloat(css(x, "border-top-left-radius")) < 8) return `Бұрыштың радиусы қазір ${css(x, "border-top-left-radius")}`;
  for (let i = 1; i < l.length; i++) { const d = rect(l[i]).top - rect(l[i - 1]).bottom; if (!near(d, 8, 0.6)) return `Жолдардың арасы ${Math.round(d)} пиксель`; }
  return true; }
- Белгіленген жолдың фоны ауысып, мәтіні сызылады :: {
  const l = $$(".item"), b = l.map((x) => x.querySelector("input")), was = color(l[1], "background-color");
  await check(b[1], true);
  const bg = color(l[1], "background-color"), other = color(l[0], "background-color");
  const line = [l[1], l[1].querySelector("label")].some((x) => css(x, "text-decoration-line").includes("line-through"));
  await check(b[1], false);
  if (bg === was) return "Белгі қойылғанда жолдың фоны өзгермеді";
  if (other !== was) return "Белгіленбеген жол да боялып кетті";
  return line || "Белгіленген жолдың мәтіні сызылмаған"; }
- «дайын» сөзі тек белгіленген жолда шығады :: {
  const l = $$(".item"), b = l.map((x) => x.querySelector("input"));
  const word = (x) => [x, x.querySelector("label")].some((e) => getComputedStyle(e, "::after").content.includes("дайын"));
  const before = l.some(word);
  await check(b[2], true);
  const on = l.map(word);
  await check(b[2], false);
  return (!before && eq(on, [false, false, true, false])) || (before ? "Белгі қойылмай тұрып та «дайын» сөзі шығып тұр" : "Үшінші жол белгіленгенде «дайын» сөзі сол жолда ғана шығуы керек"); }
- `.ready` төртеуі де белгіленгенде ғана көрінеді :: {
  const b = $$(".item input");
  const see = () => css($(".ready"), "display") !== "none";
  if (see()) return "Ештеңе белгіленбегенде .ready жасырын болуы керек";
  for (let skip = 0; skip < 4; skip++) {
    for (let i = 0; i < 4; i++) await check(b[i], i !== skip);
    if (see()) return `${skip + 1}-жол белгіленбей тұр, ал .ready шығып кетті`;
  }
  for (const x of b) await check(x, true);
  const four = see();
  for (const x of b) await check(x, false);
  return four || "Төртеуі де белгіленді, бірақ .ready көрінбейді"; }
- Фокус түскенде жолдың айналасында сызық шығады :: {
  const l = $$(".item"), b = l[0].querySelector("input");
  b.focus();
  const st = css(l[0], "outline-style"), w = parseFloat(css(l[0], "outline-width")), second = css(l[1], "outline-style");
  b.blur();
  if (st !== "solid" || w < 2) return "Ұяшыққа фокус түскенде .item айналасында 2px тұтас сызық болуы керек";
  return second === "none" || "Сызық фокус жоқ жолда да тұр"; }
=== hints
- Бес талаптың үшеуінде бір бастама бар: `.item:has(:checked)`. Алдымен соны жазып, фон мен сызықты тексер.
- Соңғы шартты керісінше айтып көр: «ішінде белгіленбеген ұяшығы жоқ тізім». «Жоқ» дегенді `:not()`, «ішінде» дегенді `:has()` береді.
- `.list:not(:has(input:not(:checked))) .ready { display: block; }`. Ортадағы `input` сөзін түсірме: онсыз тақырып та «белгіленбеген» болып саналады.
=== after
Бетте бір жол JavaScript жоқ, бәрін күйге қарайтын селекторлар шешті. Бірақ белгі сақталмайды: бетті жаңартсаң, жоғалады. Оны сақтап қоюды JavaScript кезеңінде үйренесің.
:::

:::quiz
1. `.card { background-color: linear-gradient(90deg, navy, teal); }` жазылды, ал карточка фонсыз шықты. Себебі қайсысы?
a) `90deg` бағыты бұл жерде жарамайды
b) Градиентке кемінде үш түс керек
c) Градиент - сурет, оны `background` қабылдайды !
d) Карточкаға ені мен биіктігі берілмеген
> `background-color` түстен басқаны түсінбейді, сондықтан жазба тасталды. Бағыт та, екі түс те дұрыс, ал өлшемді карточка мазмұнынан алады.

2. Ақ мәтін `linear-gradient(90deg, #1b2a4e, #ffd166)` үстінде тұр. Контрастты қалай тексеру керек?
a) Екі шетіндегі түстің әрқайсысымен бөлек !
b) Екі түстің орташасымен бір рет
c) Тек бірінші, басты түспен
d) Градиент үстінде тексерудің қажеті жоқ
> Сол шетінде ақ мәтін анық, оң шетіндегі сарының үстінде оқылмайды. Орташа түс бұл мәселені жасырып қояды.

3. Ені 200, биіктігі 100 пиксель қорапқа `border-radius: 50%` берілді. Қандай пішін шығады?
a) Диаметрі 100 пиксель шеңбер
b) Екі ұшы жартылай шеңбер жолақ
c) Бұрышы сәл дөңгелек тік төртбұрыш
d) Ені биіктігінен екі есе үлкен сопақша !
> Пайыз әр бағытта бөлек есептеледі: көлденеңінен 100, тігінен 50 пиксель. Шеңбер шығуы үшін қорап шаршы болуы керек, ал ұшы жартылай шеңбер жолақты `999px` береді.

4. Дүкен тауардың бағасын тек `:hover` кезінде көрсетеді. Телефоннан кірген сатып алушыға не болады?
a) Баға бірден, өздігінен көрініп тұрады
b) Бағаны көрмей қалуы мүмкін, себебі тінтуір жоқ !
c) Браузер `:hover` орнына `:focus-visible` қолданады
d) Бет ашылмай, қате туралы хабар шығады
> Саусақта «үстінде тұру» күйі жоқ. Кей телефон басқаннан кейін `:hover` көрінісін қосады, бірақ оған сенуге болмайды: маңызды мазмұн әрқашан көрініп тұруы керек.

5. Тапсырыс беруші батырманың фокус сызығын ұнатпады. Қай шешім дұрыс?
a) `:focus-visible` ішінде дизайнға сай өз сызығын жазу !
b) `outline: none` қойып, батырманы үлкейту
c) `outline: none` қойып, `:hover` түсін ашықтау
d) Сызықтың түсін беттің фонымен бірдей қылу
> Пернетақтамен жүрген адамға фокус көрінуі керек, ал оның түрін сен шешесің. `:hover` оған көмектеспейді, фонмен бірдей сызық - жоқ сызық.

6. Тізімде сегіз жол бар. `li:nth-child(3n)` қайсысын таңдайды?
a) 1, 4 және 7-жолды
b) 3 және 6-жолды !
c) Алғашқы үш жолды
d) Тек 3-жолды
> `n` орнына 1 мен 2 қойсаң, 3 пен 6 шығады, 9-жол жоқ. 1, 4, 7 үшін `3n+1` керек, ал тек үшіншісі үшін `nth-child(3)`.

7. Мәтін өрісіне `input::after { content: "*"; }` жазылды, бірақ жұлдызша шықпады. Неге?
a) `content` мәнін тырнақшасыз жазу керек еді
b) Псевдоэлемент бір қос нүктемен жазылады
c) `<input>` ішіне мазмұн салынбайды, оның `::after` бөлігі жоқ !
d) `::after` тек `:hover` не `:focus` күйімен бірге істейді
> Псевдоэлемент элементтің ішіне қосылады, ал `<input>` мен `<img>` іші жоқ элементтер. Жұлдызшаны қасындағы `<label>` тегіне қосасың.

8. `.card:has(img)` селекторы нені таңдайды?
a) Карточканың ішіндегі суретті
b) Суреттен кейін тұрған карточканы
c) Ішінде суреті жоқ карточканы
d) Ішінде суреті бар карточканың өзін !
> Стиль `:has()` алдында тұрған элементке тиеді, жақшаның іші - шарт қана. Суреттің өзі керек болса, `.card img` деп жазылады.
:::
