---
stage: css
title: Flexbox
lead: Мәзірді бір қатарға тізесің, есепті екі команданың дәл ортасына қоясың, карточкалардағы батырмаларды бір деңгейге түсіресің. Бәрі `display: flex` деген бір жолдан басталады.
time: 75
goals:
- Элементтерді қатарға не бағанға тізіп, аралығын тең қою
- Негізгі және қосалқы осьті ажыратып, туралау қасиетін дұрыс таңдау
- Сыймаған элементті келесі жолға түсіру
- Бос орынды элементтерге керек үлеспен бөлу
- Ұзын мәтін бұзған қатарды түзету
terms:
- flex контейнер | flex container | Тікелей балаларын бір бағытпен тізетін элемент, оған `display: flex` беріледі.
- flex элементі | flex item | `display: flex` берілген қораптың тікелей баласы. Немересі оған жатпайды.
- негізгі ось | main axis | Элементтер бірінен соң бірі тізілетін бағыт. Қатарда оңға, бағанда төмен қарайды.
- қосалқы ось | cross axis | Тізілу бағытын тік бұрышпен қиып өтетін бағыт. Қатарда ол жоғарыдан төмен жүреді.
- аралық | gap | Көрші элементтердің арасындағы бос орын. Контейнердің шетіне қосылмайды.
- келесі жолға түсу | wrapping | Сыймаған элементтің тарылмай, жаңа қатардан басталуы.
- өсу үлесі | flex grow factor | Артылған бос орынның қанша бөлігі осы элементке тиетінін айтатын сан.
- бастапқы өлшем | flex basis | Бос орын бөлінгенге дейінгі элементтің ені (бағанда биіктігі). Өсу мен тарылу осыдан басталады.
recap:
- `display: flex` сыртқы элементке жазылады, қатарға оның тікелей балалары тұрады.
- `justify-content` негізгі осьпен, `align-items` қосалқы осьпен туралайды. `flex-direction: column` екі осьтің орнын ауыстырады.
- Бос орын болмаса, `justify-content` ештеңе жылжытпайды.
- Элементтер сыймаса, алдымен тарылады. Келесі жолға түсуі үшін `flex-wrap: wrap` керек.
- `flex: 1` бос орынды алады, `flex: none` өлшемін сақтайды, `flex: 1 1 200px` 200 пиксельден бастап өседі не тарылады.
- Элемент ішіндегі ең ұзын сөзден кіші бола алмайды. Ондай сөзді `overflow-wrap: anywhere` бөледі, ал `min-width: 0` элементке тарылуға рұқсат береді.
- `order` мен `row-reverse` тек көрінетін ретті ауыстырады. `Tab` пернесі мен экран оқу құралы HTML ретімен жүреді.
---
## Бір қасиет - бір қатар {#row}

Кітапхана сайтының жоғарғы жолағына қара. Атауы сол жақта, мәзір ортада, батырма оң жақта, үшеуі бір сызықтың бойында тұр.

:::live bar
@ height: 90
@ note: Бірінші `display: flex` жолын өшіріп, іске қос: жолақ бірнеше қабатқа бөлінеді. Сосын оны қайтарып, `space-between` орнына `center` жаз.
=== index.html
<header class="bar">
  <strong>Оқырман</strong>
  <nav class="menu">
    <a href="#books">Кітап</a>
    <a href="#news">Жаңалық</a>
  </nav>
  <button type="button">Кіру</button>
</header>
=== style.css
.bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 12px;
  background: #f3ead9;
}

.menu {
  display: flex;
  gap: 12px;
}
:::

HTML-де үш бөлік бірінің астына бірі жазылған. Оларды қатарға `display: flex` тізді. Назар аудар: бұл қасиетті үш бөліктің өзіне емес, олар тұрған `<header>` элементіне бердік.

`display: flex` берілген элементті **flex контейнер** (flex container), оның әр тікелей баласын **flex элементі** (flex item) дейді. Мұндағы «тікелей» деген сөз маңызды. Сілтемелер `<nav>` ішінде жатыр, яғни жолақ үшін олар бала емес, немере. Сондықтан `.menu` ережесіне де `display: flex` керек болды.

Тағы үш қасиет мынаны істеді:

- `justify-content: space-between` бос орынды элементтердің арасына бөледі, шеткі екеуі шетке тіреледі;
- `align-items: center` биіктігі әртүрлі элементтердің ортасын бір сызыққа келтіреді;
- `gap: 16px` көршілердің арасына кемінде 16 пиксель **аралық** (gap) қояды. Контейнердің шетіне ештеңе қосылмайды.

:::warn
`display: flex` қасиетін бір деңгей жоғары жазу. Мәзір `<nav>` ішіндегі `<ul>` болса, `<nav>` үшін бір ғана бала бар, ол - `<ul>`. Жалғыз элементті қатарға тізгеннен ештеңе өзгермейді, `<li>` тармақтары баған болып қала береді. Қатарға тұруы керек элементтердің дәл үстіндегі тегті тап: мұнда ол `<ul>`.
:::

## Екі ось {#axes}

Элементтерді төмен қарай да тізуге болады. Бағытын `flex-direction` шешеді: `row` - қатар, `column` - баған. Ештеңе жазбасаң, қатар болады.

Элементтер тізілетін бағыт - **негізгі ось** (main axis). Оны тік бұрышпен қиып өтетін бағыт - **қосалқы ось** (cross axis). Мына екі қорапта негізгі ось жуан қызыл сызықпен, қосалқы ось үзік көк сызықпен белгіленген.

:::live axes
@ height: 230
@ note: `justify-content` мәнін `start`, сосын `space-between` қыл: екі қорапта да сандар қызыл сызықтың бойымен жылжиды. `align-items` мәнін `end` қылсаң, көк сызықтың бойымен жылжиды.
=== index.html
<div class="pair">
  <div class="box row">
    <span>1</span>
    <span>2</span>
    <span>3</span>
  </div>
  <div class="box column">
    <span>1</span>
    <span>2</span>
    <span>3</span>
  </div>
</div>
=== style.css
.box {
  display: flex;
  justify-content: end;
  align-items: center;
  gap: 6px;
  width: 50%;
  height: 200px;
}

.row { flex-direction: row; }
.column { flex-direction: column; }
=== look.css
/* Осьтердің сызығы мен түстер */
.pair { display: flex; gap: 20px; }
.box { background: #faf6ee; }
.row { border-top: 6px solid #9b2335; border-left: 4px dashed #1f5f8b; }
.column { border-left: 6px solid #9b2335; border-top: 4px dashed #1f5f8b; }
.box span { padding: 8px 12px; background: #f0dcae; font-weight: 700; }
:::

Екі қораптың `justify-content` пен `align-items` мәндері бірдей, ал нәтижесі екі түрлі. Себебі бұл қасиеттер «оң» мен «төменді» білмейді, олар тек осьті біледі.

| Қасиет | Қай осьпен жылжытады | Жиі керек мәндері |
|---|---|---|
| `justify-content` | негізгі | `start`, `center`, `end`, `space-between`, `space-evenly` |
| `align-items` | қосалқы | `stretch`, `start`, `center`, `end` |

`align-items` жазылмаса, `stretch` жұмыс істейді: элементтер қосалқы осьтің бойымен созылады. Қатардағы карточкалардың биіктігі өздігінен теңесетіні содан. Бір элементті ғана басқаша туралау керек болса, соның өзіне `align-self` беріледі.

`justify-content` мәндерін қатар қойып салыстыр. Бес жолдың элементтері бірдей, айырмасы - бос орынның қайда кеткені.

:::live spread
@ height: 300
@ note: `.line` ережесіне `gap: 30px` қос. Қай жолдарда аралық өзгерді, қайсысында бұрынғыдай қалды?
=== index.html
<p>start</p>
<div class="line start"><span>1</span><span>2</span><span>3</span></div>
<p>center</p>
<div class="line center"><span>1</span><span>2</span><span>3</span></div>
<p>end</p>
<div class="line end"><span>1</span><span>2</span><span>3</span></div>
<p>space-between</p>
<div class="line between"><span>1</span><span>2</span><span>3</span></div>
<p>space-evenly</p>
<div class="line evenly"><span>1</span><span>2</span><span>3</span></div>
=== style.css
.line { display: flex; }

.start { justify-content: start; }
.center { justify-content: center; }
.end { justify-content: end; }
.between { justify-content: space-between; }
.evenly { justify-content: space-evenly; }
=== look.css
p { margin: 10px 0 2px; }
.line { background: #faf6ee; }
.line span { padding: 4px 12px; border: 1px solid #b08d57; background: #f0dcae; }
:::

:::note
Басқа біреудің кодында `flex-start` пен `flex-end` жиі кездеседі. Кәдімгі қатар мен бағанда олар `start` пен `end` сияқты жұмыс істейді.
:::

Енді осьтерді түсінгеніңді тексер.

:::predict stuck
@ q: Баған үшін `justify-content: center` жазылды. Сандар қай жерде тұрады?
=== index.html
<div class="box">
  <span>1</span>
  <span>2</span>
  <span>3</span>
</div>
=== style.css
.box {
  display: flex;
  flex-direction: column;
  justify-content: center;
  border: 3px dashed #1f5f8b;
}
=== options
* Бірінің астында бірі, енінен алғанда дәл ортада
*! Бірінің астында бірі, сол жақ шетте
* Бір қатарда, дәл ортада
* Бір қатарда, сол жақ шетте
=== why
Бағанның негізгі осі тік, сондықтан `justify-content` сандарды жоғары-төмен жылжытуы керек. Бірақ қораптың биіктігі берілмеген, ол үш санның биіктігіне дәл тең. Бос орын жоқ, жылжитын жер де жоқ. Енінен ортаға қою үшін `align-items: center` керек.
:::

## Қатарға сыймаса {#wrap}

Экран тар болса, элементтер қатарға сыймай қалады. Flexbox мұндайда бірінші не істейтінін болжап көр.

:::predict narrow
@ q: Қатардың ені 300 пиксель, ал үш қораптың әрқайсысына `width: 150px` берілген. Олар қалай тұрады?
=== index.html
<div class="row">
  <span>1</span>
  <span>2</span>
  <span>3</span>
</div>
=== style.css
.row {
  display: flex;
  width: 300px;
  background: #e4d3ab;
}

.row span {
  box-sizing: border-box;
  width: 150px;
  border: 2px solid #1f5f8b;
}
=== options
* Екеуі бір қатарда, үшіншісі келесі жолда
* Үшеуі 150 пиксельден, үшіншісі қатардан шығып тұрады
*! Үшеуі де 100 пиксельге дейін тарылып, бір қатарға сыяды
* Алғашқы екеуі 150 пиксельден, үшіншісінің ені 0
=== why
Барлығына 450 пиксель керек, ал бары 300. Flexbox жетпей тұрған 150 пиксельді үшеуінен бірдей алып тастайды. Ол алдымен қатарды бүтін сақтауға тырысады, келесі жолға өздігінен түсірмейді.
:::

Мәзірдің екі сөзі үшін бұл дұрыс, ал ұзын тізім үшін ыңғайсыз. **Келесі жолға түсу** (wrapping) үшін контейнердің рұқсаты керек, оны `flex-wrap: wrap` береді.

:::live tags
@ height: 170
@ note: `flex-wrap: wrap` жолын өшіріп, іске қос. Сосын қайтарып, `gap: 8px` орнына `gap: 24px 8px` жаз: бірінші сан - қатарлардың арасы, екіншісі - қатардағы көршілердің арасы.
=== index.html
<h3>Жанрлар</h3>
<ul class="tags">
  <li>Ертегі</li>
  <li>Тарих</li>
  <li>Фантастика</li>
  <li>Комикс</li>
  <li>Өлең</li>
  <li>Детектив</li>
  <li>Саяхат</li>
</ul>
=== style.css
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tags li {
  padding: 6px 12px;
  border: 1px solid #b08d57;
  border-radius: 99px;
}
:::

Енді әр элемент өз енін сақтайды да, сыймағаны жаңа қатардан басталады. `list-style: none` тізімнің нүктелерін алып тастайды, ал `padding: 0` нүктеге арналған сол жақ шегіністі жояды.

Аралықты `margin` арқылы қойсаң, қатардың соңғы элементінде де артық орын қалар еді. `gap` тек көршілердің арасына түседі, сондықтан элемент қай қатарға ауысса да, шеті тегіс тұрады.

## Бос орынды кім алады {#grow}

Іздеу жолағында батырма өз сөзіндей ғана орын алады, ал қалған орынның бәрі өріске керек. Мұны бір қасиет шешеді.

:::live grow
@ height: 80
@ note: Батырмаға да `flex: 1` бер: бос орын екіге бөлінеді. Сосын өрістің мәнін `flex: 3` қылып, айырмасын көр.
=== index.html
<form class="search">
  <label for="q">Кітап</label>
  <input id="q" type="search">
  <button type="button">Іздеу</button>
</form>
=== style.css
.search {
  display: flex;
  align-items: center;
  gap: 8px;
}

.search input {
  flex: 1;
}
:::

`flex: 1` элементке бос орыннан бір үлес береді. Үлес алған элемент жалғыз болса, бос орын түгел соныкі. Екеу болса, сандарына қарай бөліседі: `flex: 3` пен `flex: 1` қатар тұрса, біріншісіне төрт үлестің үшеуі тиеді.

Бұл сан - **өсу үлесі** (flex grow factor). Толық жазғанда `flex` үш мән қабылдайды: өсу үлесі, тарылу үлесі және **бастапқы өлшем** (flex basis).

| Жазылуы | Элемент қалай жүреді | Қай жерде керек |
|---|---|---|
| жазылмаса | өспейді, бірақ орын жетпесе тарылады | мәзір, белгілер |
| `flex: 1` | бос орынды бөлісіп өседі | іздеу өрісі, тең бағандар |
| `flex: none` | өспейді де, тарылмайды да | белгіше, дөңгелек сурет |
| `flex: 1 1 200px` | 200 пиксельден бастап, өседі не тарылады | карточка қатары |

Тарылудың шегі бар: элемент өзінің ең ұзын сөзінен кіші бола алмайды. Файлдың аты бос орынсыз жазылса, осы шек қатарды бұзады.

:::live long
@ height: 110
@ note: Батырма жақтаудан шығып тұр. `.name` ережесіне `overflow-wrap: anywhere;` жолын қос. Сосын оны өшіріп, орнына `min-width: 0; overflow: hidden; text-overflow: ellipsis;` жазып көр.
=== index.html
<p class="file">
  <span class="name">tarih_baiandama_songy_nusqa_2.pdf</span>
  <button type="button">Жүктеу</button>
</p>
=== style.css
.file {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 260px;
  padding: 8px;
  border: 2px dashed #9b2335;
}

.name {
  flex: 1;
}
:::

:::warn
`flex: 1` жаздым, енді элемент керегінше тарыла береді деп ойлау. Бұл шекті алып тастаудың екі жолы бар:

- `overflow-wrap: anywhere` ұзын сөзді кез келген жерінен бөледі, мәтін түгел көрінеді;
- `min-width: 0` элементке сөзінен де кіші болуға рұқсат береді. Сонда артығын `overflow: hidden` кесіп, `text-overflow: ellipsis` кесілген жерге көп нүкте қояды.
:::

## Күнде керек үлгілер {#patterns}

Үйірме карточкаларының мәтіні әртүрлі, ал батырмалары бір деңгейде тұр. Мұнда контейнердің ішінде контейнер бар: сыртқысы карточкаларды қатарға тізеді, ал әр карточканың өзі - баған.

:::live cards
@ height: 250
@ note: `margin-top: auto` жолын өшір: батырмалар мәтіннің соңына жабысады. Сосын `120px` орнына `300px` жазып, карточкалардың қалай бөлінгенін көр.
=== index.html
<div class="cards">
  <article class="card">
    <h3>Шахмат</h3>
    <p>Дүйсенбі, 15:00.</p>
    <button type="button">Жазылу</button>
  </article>
  <article class="card">
    <h3>Садақ ату</h3>
    <p>Сенбі, 10:00. Бірінші сабаққа ата-анаңның рұқсатымен кел.</p>
    <button type="button">Жазылу</button>
  </article>
</div>
=== style.css
.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.card {
  display: flex;
  flex-direction: column;
  flex: 1 1 120px;
  padding: 12px;
  border: 1px solid #d9c9a8;
  border-radius: 10px;
}

.card h3 { margin: 0; }
.card button { margin-top: auto; }
:::

Карточкалардың биіктігін `stretch` теңестірді, сондықтан қысқа мәтіннің астында бос орын қалды. Flex контейнерде `auto` мәні бар `margin` сол бос орынды түгел өзіне алады. `margin-top: auto` батырманы түпке итереді, ал қатарда `margin-left: auto` элементті оң жақ шетке итерер еді.

Осы сабақтың қасиеттерінен төрт дайын үлгі шығады:

| Не керек | Не жазасың |
|---|---|
| Екі шетке тарату | `justify-content: space-between` |
| Дәл ортаға қою | контейнерге биіктік, `justify-content: center` және `align-items: center` |
| Өздігінен бөлінетін карточкалар | `flex-wrap: wrap`, карточкаға `flex: 1 1 200px` |
| Батырманы түпке түсіру | карточка - баған, батырмаға `margin-top: auto` |

Flexbox-та элементтің орнын HTML-ге тимей-ақ ауыстыратын `order` қасиеті де бар. Саны кіші элемент алда тұрады, жазылмаса сан 0 болады. Бірақ оның бір қақпаны бар.

:::predict tab
@ q: Экранда сілтемелер «Үйге, Себет, Іздеу» ретімен тұр. `Tab` пернесін баса берсең, фокус қай ретпен жүреді?
=== index.html
<nav class="menu">
  <a class="search" href="#s">Іздеу</a>
  <a class="cart" href="#c">Себет</a>
  <a class="home" href="#h">Үйге</a>
</nav>
=== style.css
.menu {
  display: flex;
  gap: 16px;
}

.cart { order: 1; }
.search { order: 2; }
=== options
* Үйге, Себет, Іздеу
*! Іздеу, Себет, Үйге
* Себет, Іздеу, Үйге
* Фокус тек бірінші сілтемеге барады
=== why
Фокус HTML-дегі ретпен жүреді, ал `order` тек көрінісін ауыстырды. Пернетақтамен жүрген адам үшін фокус экранда артқа секіріп жүргендей болады. Рет маңызды болса, HTML-дің өзін ауыстыр. `flex-direction: row-reverse` жазсаң да, осы қиындық шығады.
:::

:::do
1. Chrome не Edge браузерінде кез келген сайтты ашып, `F12` бас та, Elements бөліміне өт.
2. `display: flex` берілген тегтің жанында `flex` деген белгіше тұрады. Соны бассаң, браузер контейнердің шегін, элементтерін және бос орындарын беттің үстіне сызып береді.
3. Styles бөлімінде `display: flex` жанындағы белгішені бас. Туралау мәндерін жазбай-ақ, суретінен таңдап көруге болады.
:::

:::task menu
@ level: 1
@ title: Қуыршақ театрының мәзірі
=== text
Театр сайтының мәзірі баған болып тұр. `style.css` файлындағы `.menu` ережесін толықтыр:

- төрт тармақ бір қатарда, HTML-дегі ретімен тұрады;
- көрші тармақтардың арасы 20 пиксель;
- тізімнің нүктелері жоқ, бірінші тармақ мәзірдің сол жақ шетінен басталады.
=== start style.css
.menu {
  margin: 0;
}
=== ref style.css
.menu {
  display: flex;
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}
=== ro index.html
<nav aria-label="Негізгі мәзір">
  <ul class="menu">
    <li><a href="#plays">Спектакль</a></li>
    <li><a href="#tickets">Билет</a></li>
    <li><a href="#masters">Шеберлер</a></li>
    <li><a href="#contact">Байланыс</a></li>
  </ul>
</nav>
=== tests
- Төрт тармақ бір қатарда тұр :: const y = $$(".menu li").map((x) => rect(x).top); return y.every((t) => near(t, y[0])) || "Тармақтар әлі әр деңгейде тұр. display: flex қасиетін олар тікелей тұрған элементке жаз"
- Реті HTML-дегідей :: const x = $$(".menu li").map((e) => rect(e).left); return x.every((v, i) => i === 0 || v > x[i - 1]) || "Солдан оңға қарай реті Спектакль, Билет, Шеберлер, Байланыс болуы керек"
- Көршілердің арасы 20 пиксель :: const r = $$(".menu li").map((e) => rect(e)); if (r[1].left < r[0].left + 5) return "Алдымен тармақтарды бір қатарға тұрғыз"; const g = r.slice(1).map((b, i) => Math.round(b.left - r[i].right)); return g.every((v) => near(v, 20)) || `Аралықтар қазір ${g.join(", ")} пиксель`
- Тізімнің нүктелері жоқ :: $$(".menu li").every((e) => css(e, "listStyleType") === "none" || css(e, "display") !== "list-item") || "Нүктені алып тастайтын қасиет - list-style"
- Бірінші тармақ сол жақ шеттен басталады :: near(rect($(".menu li")).left, rect($(".menu")).left) || `Сол жақта ${Math.round(rect($(".menu li")).left - rect($(".menu")).left)} пиксель бос орын бар. Тізімнің padding мәнін тексер`
=== hints
- Қатарға тұруы керек төрт элемент - `<li>`. Олар тікелей қай тегтің ішінде?
- Контейнер де, аралық та, нүкте де бір ережеде, `.menu` ішінде шешіледі. Жанрлар мысалындағы `.tags` ережесін қара.
- Ереженің ішіне `display: flex;`, `gap: 20px;`, `padding: 0;` және `list-style: none;` жаз.
=== after
Төрт жолдың әрқайсысы бір мәселені шешті. `list-style: none` пен `padding: 0` бөлек жұмыс істейді: нүктені алып тастағанмен, оған қалдырылған орын сақталады.
:::

:::task ticket
@ level: 1
@ title: Автобус билеті
=== text
Билеттің бағасы бағыттың астында тұр, ал ол оң жақта болуы керек. `.ticket` ережесін толықтыр:

- бағыт туралы бөлік билеттің сол жағында, `.price` оң жағында тұрады. Билеттің `padding` мәні сақталады, екеуі соның шегіне тіреледі;
- екеуінің ортасы бір деңгейде;
- экран тарылса да, арасында кемінде 16 пиксель қалады.
=== start style.css
.ticket {
  padding: 16px;
  border: 2px solid #1f5f8b;
  border-radius: 12px;
}

.ticket h2 { margin: 0 0 6px; }
.ticket p { margin: 0; }
.price { font-size: 26px; }
=== ref style.css
.ticket {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border: 2px solid #1f5f8b;
  border-radius: 12px;
}

.ticket h2 { margin: 0 0 6px; }
.ticket p { margin: 0; }
.price { font-size: 26px; }
=== ro index.html
<article class="ticket">
  <div class="trip">
    <h2>Тараз - Шымкент</h2>
    <p>Шығуы 08:40, төртінші платформа, орын 12</p>
  </div>
  <strong class="price">3&nbsp;200&nbsp;₸</strong>
</article>
=== tests
- Бағасы бағыттың оң жағында @w900 :: rect($(".price")).left >= rect($(".trip")).right || "Екі бөлік әлі қатар тұрған жоқ"
- Екеуі екі шетке тірелген @w900 :: const t = rect($(".ticket")), a = rect($(".trip")).left - t.left, b = t.right - rect($(".price")).right; return (near(a, 18, 1.5) && near(b, 18, 1.5)) || `Сол жақта ${Math.round(a)}, оң жақта ${Math.round(b)} пиксель қалды. Екеуі де 18 болуы керек: 2 пиксель жиек пен 16 пиксель шегініс`
- Орталары бір деңгейде @w900 :: const at = (e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return (b.top + b.bottom) / 2; }; const d = Math.round(at($(".price")) - at($(".trip"))); return near(d, 0, 2) || `Бағаның ортасы бағыттың ортасынан ${Math.abs(d)} пиксель ${d < 0 ? "жоғары" : "төмен"} тұр. Бұл - қосалқы осьтің ісі`
- Телефонда да қатар тұр, арасы кемінде 16 пиксель @w360 :: const a = rect($(".trip")), b = rect($(".price")); if (b.top >= a.bottom - 1) return "Телефонда да бағасы бағыттың оң жағында тұруы керек"; return b.left - a.right >= 15 || `Арасында ${Math.round(b.left - a.right)} пиксель қалды`
- Телефонда ештеңе билеттен шықпайды @w360 :: (rect($(".price")).right <= rect($(".ticket")).right - 17 && rect($(".ticket")).right <= 361) || "Бағасы билеттің жиегінен шығып тұр"
=== hints
- Билеттің екі баласы бар: `.trip` пен `.price`. Екеуі бір қатарға тұруы керек.
- Екі шетке тарататын - `justify-content`, биіктігінен ортаға келтіретін - `align-items`. Ең аз аралықты `gap` сақтайды.
- `.ticket` ішіне төрт жол қос: `display: flex;`, `justify-content: space-between;`, `align-items: center;`, `gap: 16px;`.
=== after
Кең экранда `gap` байқалмайды, `space-between` одан көп орын қалдырады. Тар экранда бос орын бітеді, сол кезде `gap` мәтін мен бағаны жабыстырмай ұстап тұрады.
:::

:::task slots
@ level: 2
@ title: Дәрігерге жазылу
=== text
Емхана бетінде ертеңгі бос уақыттар батырма болып тұр, бірақ олар бір-біріне жабысқан. `.slots` ережесін толықтыр:

- батырмалар қатарға тізіледі, сыймағаны келесі қатарға түседі;
- қатардағы көршілердің арасы 8 пиксель, қатарлардың арасы 14 пиксель;
- әр батырма өз ені 84 пиксельді сақтайды, созылмайды да, тарылмайды да;
- телефонда (ені 360 пиксель) ештеңе экраннан шықпайды, ал кең экранда (1000 пиксель) он батырма бір қатарға сыяды.
=== start style.css
.slots {
  margin: 0;
}

.slots button {
  box-sizing: border-box;
  width: 84px;
  height: 44px;
  border: 1px solid #1f6f5c;
  border-radius: 8px;
  color: #14503f;
  background: #e3f3ee;
}
=== ref style.css
.slots {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 8px;
  margin: 0;
}

.slots button {
  box-sizing: border-box;
  width: 84px;
  height: 44px;
  border: 1px solid #1f6f5c;
  border-radius: 8px;
  color: #14503f;
  background: #e3f3ee;
}
=== ro index.html
<h2>Көз дәрігері, сейсенбі</h2>
<div class="slots">
  <button type="button">09:00</button>
  <button type="button">09:20</button>
  <button type="button">09:40</button>
  <button type="button">10:20</button>
  <button type="button">11:00</button>
  <button type="button">11:40</button>
  <button type="button">14:00</button>
  <button type="button">14:20</button>
  <button type="button">15:00</button>
  <button type="button">15:40</button>
</div>
=== tests
- Кең экранда он батырма бір қатарда @w1000 :: const y = $$(".slots button").map((e) => rect(e).top); return y.every((t) => near(t, y[0])) || "1000 пиксель экранда бәрі бір қатарға сыяды"
- Қатардағы көршілердің арасы 8 пиксель @w1000 :: const r = $$(".slots button").map((e) => rect(e)); const g = r.slice(1).map((b, i) => Math.round(b.left - r[i].right)); return g.every((v) => near(v, 8)) || `Аралықтар қазір ${g.join(", ")} пиксель`
- Батырмалардың ені өзгермеген @w360 :: const w = $$(".slots button").map((e) => Math.round(rect(e).width)); return w.every((v) => near(v, 84)) || `Бірінші батырманың ені ${w[0]} пиксель. Орын жетпегенде тарылмай, келесі қатарға түсуі керек`
- Телефонда бірнеше қатар бар, ештеңе экраннан шықпайды @w360 :: const r = $$(".slots button").map((e) => rect(e)), n = new Set(r.map((x) => Math.round(x.top))).size; if (r.some((x) => x.right > 361)) return "Батырмалардың бірі экранның оң жақ шетінен шығып кетті"; return n >= 3 || `Қазір ${n} қатар бар, 360 пиксельге бір қатарда үш батырма ғана сыяды`
- Телефонда қатарлардың арасы 14 пиксель @w360 :: const r = $$(".slots button").map((e) => rect(e)); const b = r.find((x) => x.top > r[0].bottom - 1); if (!b) return "Екінші қатар әлі жоқ"; return near(b.top - r[0].bottom, 14) || `Екі қатардың арасы ${Math.round(b.top - r[0].bottom)} пиксель`
=== hints
- Flexbox сыймаған элементті алдымен тарылтады. Келесі қатарға түсіретін қасиет бөлек жазылады.
- `gap` екі сан қабылдайды: біріншісі қатарлардың арасына, екіншісі қатардағы көршілердің арасына барады.
- `.slots` ішіне `display: flex;`, `flex-wrap: wrap;` және `gap: 14px 8px;` қос.
=== after
Батырма саны ертең жиырма болса да, код өзгермейді. Қатарлардың арасын кеңірек қалдырғанның да мәні бар: саусақ көрші қатардағы уақытты байқамай басып кетпейді.
:::

:::task diary
@ level: 2
@ type: fix
@ title: Апта бағанда қалып қойды
=== text
Жүгіру күнделігінде бес күн тақырыптың астында бір қатарда тұруы керек еді. Ал қазір күндер баған болып, тақырыптың оң жағында қалған. Қате `style.css` файлында, HTML-ге тиме.

Дұрысталған бетте:

- тақырып үстінде, бес күн оның астында бір қатарда тұрады;
- күндердің ені бірдей, арасы 8 пиксель;
- қатар `.diary` бөлігінің бүкіл енін алады, екі шетінде тек 16 пиксельдік `padding` қалады.
=== start style.css
.diary {
  display: flex;
  gap: 8px;
  padding: 16px;
  background: #dcebf4;
}

.days {
  margin: 0;
  padding: 0;
  list-style: none;
}

.days li {
  flex: 1;
  padding: 12px 0;
  text-align: center;
  background: #fff;
}
=== ref style.css
.diary {
  padding: 16px;
  background: #dcebf4;
}

.days {
  display: flex;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.days li {
  flex: 1;
  padding: 12px 0;
  text-align: center;
  background: #fff;
}
=== ro index.html
<section class="diary">
  <h2>Осы аптада жүгіргенім</h2>
  <ol class="days">
    <li>Дс<br>2 км</li>
    <li>Сс<br>0 км</li>
    <li>Ср<br>3 км</li>
    <li>Бс<br>3 км</li>
    <li>Жм<br>5 км</li>
  </ol>
</section>
=== tests
- Бес күн бір қатарда @w360 :: const y = $$(".days li").map((e) => rect(e).top); return y.every((t) => near(t, y[0])) || "Күндердің дәл үстіндегі тег қайсы? display: flex соған керек"
- Тақырып күндердің үстінде @w900 :: rect($("h2")).bottom <= rect($(".days")).top + 1 || "Тақырып күндермен бір қатарда тұр. .diary әлі flex контейнер болып қалған жоқ па?"
- Күндердің ені бірдей @w900 :: const w = $$(".days li").map((e) => Math.round(rect(e).width)); return w.every((v) => near(v, w[0])) || `Ендері қазір ${w.join(", ")} пиксель`
- Көршілердің арасы 8 пиксель @w900 :: const r = $$(".days li").map((e) => rect(e)); if (r[1].left < r[0].left + 5) return "Күндер әлі баған болып тұр"; const g = r.slice(1).map((b, i) => Math.round(b.left - r[i].right)); return g.every((v) => near(v, 8)) || `Аралықтар қазір ${g.join(", ")} пиксель`
- Қатар бүкіл енін алады @w900 :: const f = rect($(".diary")), d = $$(".days li"); return (near(rect(d[0]).left - f.left, 16, 1.5) && near(f.right - rect(d[4]).right, 16, 1.5)) || "Бірінші күн сол жақ, соңғысы оң жақ шегініске тірелуі керек"
=== hints
- `.diary` элементінің тікелей балалары қайсы? Қазір қатарға солар тұр.
- Оның балалары екеу: тақырып пен тізім. Ал қатарға тұруы керек элементтер тізімнің ішінде.
- `display: flex;` пен `gap: 8px;` жолдарын `.diary` ережесінен алып, `.days` ережесіне көшір.
=== after
`flex: 1` бастапқы кодта да дұрыс тұрған, бірақ жұмыс істемеген: ол тек flex контейнердің тікелей баласына әсер етеді. Қасиет «істемей» тұрса, алдымен элементтің қай тегтің ішінде тұрғанына қара.
:::

:::task debate
@ level: 2
@ title: Есеп дәл ортада
=== text
Дебат турнирінде команда атауларының ұзындығы әртүрлі, сондықтан есеп әр жолда басқа жерде тұр. `style.css` файлын толықтыр:

- әр кездесуде `.home`, `.score` және `.guest` бір қатарда тұрады;
- есептің ортасы жолақтың дәл ортасына келеді, атаулардың ұзындығы әсер етпейді;
- атаулар есепке жақын тұрады: `.home` мәтіні оң жаққа, `.guest` мәтіні сол жаққа тураланады;
- есеп пен атаулардың арасы 12 пиксель.
=== start style.css
.round {
  margin: 0 0 8px;
  padding: 12px;
  background: #eef1e2;
}
=== ref style.css
.round {
  display: flex;
  gap: 12px;
  margin: 0 0 8px;
  padding: 12px;
  background: #eef1e2;
}

.home,
.guest {
  flex: 1;
}

.home {
  text-align: right;
}
=== ro index.html
<h2>Жартылай финал</h2>
<p class="round">
  <span class="home">Ойтолғау</span>
  <strong class="score">3:2</strong>
  <span class="guest">Сөз сарасы</span>
</p>
<p class="round">
  <span class="home">Он екінші мектеп</span>
  <strong class="score">1:4</strong>
  <span class="guest">Дәлел</span>
</p>
=== tests
- Әр кездесу бір қатарда @w360 :: $$(".round").every((m) => near(rect($(".home", m)).top, rect($(".guest", m)).top, 2) && rect($(".home", m)).right <= rect($(".score", m)).left && rect($(".score", m)).right <= rect($(".guest", m)).left) || "Солдан оңға қарай бірінші команда, есеп, екінші команда тұруы керек"
- Кең экранда есеп дәл ортада @w900 :: const d = $$(".round").map((m) => { const a = rect(m), b = rect($(".score", m)); return Math.round((b.left + b.right) / 2 - (a.left + a.right) / 2); }); return d.every((v) => near(v, 0, 1.5)) || `Есеп ортадан ${d.map(Math.abs).join(" және ")} пиксель ауытқып тұр`
- Телефонда да есеп дәл ортада @w360 :: $$(".round").every((m) => { const a = rect(m), b = rect($(".score", m)); return near((b.left + b.right) / 2, (a.left + a.right) / 2, 1.5); }) || "360 пиксель экранда есеп ортадан ауытқып кетті"
- Есеп пен атаулардың арасы 12 пиксель @w900 :: const g = $$(".round").map((m) => [rect($(".score", m)).left - rect($(".home", m)).right, rect($(".guest", m)).left - rect($(".score", m)).right].map(Math.round)); return g.flat().every((v) => near(v, 12, 1.5)) || `Бірінші жолда сол жақта ${g[0][0]}, оң жақта ${g[0][1]} пиксель`
- Атаулар есепке қарай тураланған @w900 :: const at = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }; return $$(".round").every((m) => near(rect($(".score", m)).left - at($(".home", m)).right, 12, 1.5) && near(at($(".guest", m)).left - rect($(".score", m)).right, 12, 1.5)) || "Атаулардың мәтіні есептің жанында емес. text-align есіңде ме?"
=== hints
- `space-between` мұнда көмектеспейді: ол бос орынды теңестіреді, ал атаулардың ені бәрібір екі түрлі қалады.
- Есептің екі жағындағы бөліктің ені тең болса, есеп өздігінен ортаға түседі. Екі атауға бос орынның бірдей үлесін бер.
- `.round` - контейнер, аралығы `12px`. `.home` мен `.guest` ережелеріне `flex: 1;`, оған қоса `.home` ережесіне `text-align: right;` жаз.
=== after
Есепті ортаға итерген жоқсың, оның екі жағын тең қылдың. Команда атауы қаншалық ұзарса да, есеп орнынан қозғалмайды.
:::

:::task chat
@ level: 3
@ type: fix
@ title: Сопақ белгіше
=== text
Сынып чатында екі ақау бар. Телефонда дөңгелек белгіше сопақ болып қалады, ал ұзын сілтемесі бар хабар экраннан шығып кетеді. `style.css` файлын түзет.

Ені 360 пиксель экранда:

- екі `.avatar` та дәл 48×48 пиксель;
- хабардың мәтіні `.message` ішінен шықпайды, сілтеме түгел оқылады, ешқай жері кесілмейді;
- белгіше мен мәтіннің арасы 12 пиксель болып қалады.
=== start style.css
.message {
  display: flex;
  gap: 12px;
  margin: 0 0 12px;
  padding: 12px;
  background: #f3ead9;
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  line-height: 48px;
  text-align: center;
  color: #fff;
  background: #1f5f8b;
}
=== ref style.css
.message {
  display: flex;
  gap: 12px;
  margin: 0 0 12px;
  padding: 12px;
  background: #f3ead9;
}

.avatar {
  flex: none;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  line-height: 48px;
  text-align: center;
  color: #fff;
  background: #1f5f8b;
}

.text {
  overflow-wrap: anywhere;
}
=== ro index.html
<h2>8 «А» сыныбы</h2>
<div class="message">
  <span class="avatar" aria-hidden="true">А</span>
  <span class="text">Ертең жорыққа шығамыз. Жылы киім, су және түскі тамақ алыңдар.</span>
</div>
<div class="message">
  <span class="avatar" aria-hidden="true">Е</span>
  <span class="text">Маршрут: auyl.example/karta/kok_tobe_arqyly_bulaqqa_deiingi_eski_jol</span>
</div>
=== tests
- Белгішелер дөңгелек, 48×48 пиксель @w360 :: const s = $$(".avatar").map((e) => `${Math.round(rect(e).width)}×${Math.round(rect(e).height)}`); return s.every((v) => v === "48×48") || `Өлшемдері қазір ${s.join(" және ")}. Орын жетпегенде Flexbox кімді тарылтып жатыр?`
- Мәтін хабардың ішінде қалады @w360 :: $$(".message").every((m) => rect($(".text", m)).right <= rect(m).right - 11 && rect(m).right <= 361) || "Екінші хабардың мәтіні жақтаудан шығып тұр"
- Сілтеме түгел оқылады @w360 :: $$(".text").every((e) => e.scrollWidth <= e.clientWidth + 1 || css(e, "display") === "inline") && !$$(".text, .message").some((e) => /hidden|clip/.test(css(e, "overflowX"))) || "Сілтеменің бір бөлігі кесіліп қалды. Оны кесуге емес, бөлуге рұқсат бер"
- Белгіше мен мәтіннің арасы 12 пиксель @w360 :: $$(".message").every((m) => near(rect($(".text", m)).left - rect($(".avatar", m)).right, 12, 1.5)) || "Аралықты .message ережесіндегі gap беріп тұр, ол өзгермеуі керек"
- Кең экранда белгіше мен мәтін қатар тұр @w900 :: $$(".message").every((m) => near(rect($(".avatar", m)).width, 48) && rect($(".text", m)).left > rect($(".avatar", m)).right && rect($(".text", m)).top < rect($(".avatar", m)).bottom) || "Мәтін белгішенің оң жағында тұруы керек"
=== hints
- Екі ақаудың себебі екі бөлек. Белгішенің ені 48 пиксель деп жазылған, бірақ Flexbox орын жетпесе, оны да тарылтады.
- `flex` кестесіне қара: өспейтін де, тарылмайтын да мән қайсы? Ал сілтеме бос орынсыз жазылған бір ұзын сөз, оны бөлуге рұқсат керек.
- `.avatar` ережесіне `flex: none;` қос. Мәтінге жаңа ереже жаз: `.text { overflow-wrap: anywhere; }`.
=== after
`width` flex элементі үшін өтініш қана, бұйрық емес. Белгіше, сурет және батырма сияқты өлшемі өзгермеуі керек бөліктерге `flex: none` беріп үйрен.
:::

:::task craft
@ level: 3
@ title: Қолөнер дүкені
=== text
Дүкен сөресіндегі үш бұйымның сипаттамасы әртүрлі ұзын. `style.css` файлын толықтыр. HTML дайын, оны өзгертудің керегі жоқ.

Кең экранда (900 пиксель):

- үш `.card` бір қатарда, ендері де, биіктіктері де бірдей, арасы 16 пиксель;
- `.buy` бөлігі әр карточканың түбінде, карточканың ішкі шегінісіне (`padding`) тіреліп тұрады;
- `.buy` ішінде бағасы сол жақ, батырма оң жақ шетте, орталары бір деңгейде.

Телефонда (360 пиксель) карточкалар бірінің астына бірі түседі, әрқайсысы `.shop` бөлігінің бүкіл енін алады, арасы сол 16 пиксель.
=== start style.css
.card {
  padding: 16px;
  border: 1px solid #d9c9a8;
  border-radius: 12px;
}

.card h3 { margin: 0; }
.buy button { padding: 10px 14px; }
=== ref style.css
.shop {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.card {
  display: flex;
  flex-direction: column;
  flex: 1 1 220px;
  padding: 16px;
  border: 1px solid #d9c9a8;
  border-radius: 12px;
}

.card h3 { margin: 0; }

.buy {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto;
}

.buy button { padding: 10px 14px; }
=== ro index.html
<h2>Ауыл шеберлері</h2>
<div class="shop">
  <article class="card">
    <h3>Киіз қоржын</h3>
    <p>Кітап пен дәптерге лайық.</p>
    <div class="buy">
      <strong>6&nbsp;500&nbsp;₸</strong>
      <button type="button">Себетке</button>
    </div>
  </article>
  <article class="card">
    <h3>Ағаш ожау</h3>
    <p>Қайыңнан қолмен ойылған. Суға салып қоймай, бірден жуып кептірген дұрыс.</p>
    <div class="buy">
      <strong>3&nbsp;200&nbsp;₸</strong>
      <button type="button">Себетке</button>
    </div>
  </article>
  <article class="card">
    <h3>Құрақ көрпеше</h3>
    <p>Жүннен толтырылған, өлшемі 60 × 180 см. Әр көрпешенің өрнегі өзгеше.</p>
    <div class="buy">
      <strong>18&nbsp;000&nbsp;₸</strong>
      <button type="button">Себетке</button>
    </div>
  </article>
</div>
=== tests
- Үш карточка бір қатарда, арасы 16 пиксель @w900 :: const r = $$(".card").map((e) => rect(e)); return (r.every((x) => near(x.top, r[0].top)) && near(r[1].left - r[0].right, 16, 1.5) && near(r[2].left - r[1].right, 16, 1.5)) || "Карточкалар қатар тұрып, арасында 16 пиксель болуы керек"
- Ендері де, биіктіктері де бірдей @w900 :: const r = $$(".card").map((e) => rect(e)); return r.every((x) => near(x.width, r[0].width, 1.5) && near(x.height, r[0].height, 1.5)) || `Өлшемдері: ${r.map((x) => `${Math.round(x.width)}×${Math.round(x.height)}`).join(", ")}`
- Бағасы мен батырмасы карточканың түбінде @w900 :: const d = $$(".card").map((c) => Math.round(rect(c).bottom - rect($(".buy", c)).bottom)); return d.every((v) => near(v, 17, 1.5)) || `.buy астында ${d.join(", ")} пиксель қалды. Үшеуінде де 17 болуы керек: 1 пиксель жиек пен 16 пиксель шегініс`
- Бағасы сол жақта, батырма оң жақта @w900 :: $$(".buy").every((b) => near(rect($("strong", b)).left, rect(b).left, 1.5) && near(rect($("button", b)).right, rect(b).right, 1.5) && rect(b).width > rect(b.parentElement).width - 40) || "Екеуі .buy бөлігінің екі шетіне тірелуі керек"
- Бағасы мен батырманың ортасы бір деңгейде @w900 :: const at = (e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return (b.top + b.bottom) / 2; }; return $$(".buy").every((b) => near(at($("strong", b)), at($("button", b)), 2)) || "Бағасы батырмадан жоғары не төмен тұр"
- Телефонда бір қатарда бір карточка @w360 :: const r = $$(".card").map((e) => rect(e)), s = rect($(".shop")); return (near(r[1].top - r[0].bottom, 16, 1.5) && near(r[2].top - r[1].bottom, 16, 1.5) && r.every((x) => near(x.left, s.left, 1.5) && near(x.right, s.right, 1.5))) || "360 пиксель экранда карточкалар бірінің астына бірі түсіп, бүкіл енін алуы керек"
=== hints
- Мұнда үш контейнер бар, бірінің ішінде бірі: `.shop` карточкаларды, `.card` өз бөліктерін, `.buy` бағасы мен батырмасын орналастырады. Бір-бірлеп жаз.
- Карточка бүкіл қатарға бөлінуі үшін оған өсу үлесі мен бастапқы өлшем керек: үшеуі 900 пиксельге сыйсын, ал екеуі 360 пиксельге сыймасын. `.buy` бөлігін түпке `margin` итереді.
- `.shop` ішіне `flex-wrap: wrap;`, карточкаға `flex: 1 1 220px;` мен `flex-direction: column;`, `.buy` ережесіне `margin-top: auto;` мен `justify-content: space-between;` керек.
=== after
Экранның енін еш жерде тексерген жоқсың. Карточка кемінде 220 пиксель сұрайды, қанша карточка сыятынын Flexbox өзі шешеді.
:::

:::task footer
@ level: 3
@ title: Төменгі жолақ төменде тұрсын
=== text
Ауыл клубының бетінде мәтін аз, сондықтан төменгі жолақ экранның ортасында қалып қойды. `style.css` файлын толықтыр:

- мазмұн аз болса, `<footer>` экранның төменгі шетіне дәл тіреледі, артық айналдыру жолағы пайда болмайды;
- мазмұн экраннан ұзын болса, `<footer>` мазмұннан кейін тұрады, оның үстін жаппайды;
- `<header>` ішінде клубтың аты сол жақта, `<nav>` оң жақта, бір қатарда тұрады;
- `<nav>` ішіндегі сілтемелердің арасы 16 пиксель.

Экранның биіктігін `100vh` деп жазады: `vh` - экран биіктігінің жүзден бір бөлігі.
=== start style.css
body {
  margin: 0;
}

header,
main,
footer {
  padding: 16px;
}

header { background: #f3ead9; }

footer {
  color: #fff;
  background: #7c1d2e;
}
=== ref style.css
body {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  margin: 0;
}

header,
main,
footer {
  padding: 16px;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f3ead9;
}

nav {
  display: flex;
  gap: 16px;
}

main {
  flex: 1;
}

footer {
  color: #fff;
  background: #7c1d2e;
}
=== ro index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ауыл клубы</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header>
    <strong>Ауыл клубы</strong>
    <nav aria-label="Негізгі мәзір">
      <a href="#film">Кино</a>
      <a href="#dance">Би</a>
    </nav>
  </header>
  <main>
    <h1>Осы аптада</h1>
    <p id="film">Жұма, 19:00. Кино кеші.</p>
    <p id="dance">Сенбі, 17:00. Домбыра үйірмесінің концерті.</p>
  </main>
  <footer>Орталық көше, 4-үй</footer>
</body>
</html>
=== tests
- Төменгі жолақ экранның шетіне тірелген @w900 :: near(rect($("footer")).bottom, innerHeight, 1.5) || `Жолақтың төменгі шеті ${Math.round(rect($("footer")).bottom)} деңгейінде, ал экранның биіктігі ${innerHeight} пиксель`
- Артық айналдыру жолағы жоқ @w900 :: document.documentElement.scrollHeight <= innerHeight + 1 || `Бет экраннан ${document.documentElement.scrollHeight - innerHeight} пиксель ұзын. Биіктік пен шегіністер бірге экраннан асып тұр`
- Мазмұн ұзарса, жолақ одан кейін тұрады @w360 :: const p = document.createElement("div"); p.style.cssText = "height: 1500px; flex: none"; $("main").append(p); const f = rect($("footer")), c = rect(p); p.remove(); return (f.top >= c.bottom - 1 && f.height > 30) || "Мазмұнды 1500 пиксельге ұзартып көрдім, төменгі жолақ оның үстіне түсіп қалды"
- Клубтың аты сол жақта, мәзір оң жақта @w360 :: const h = rect($("header")), a = rect($("header strong")), b = rect($("nav")), l = $$("nav a"); const m = (r) => (r.top + r.bottom) / 2; return (near(a.left - h.left, 16, 1.5) && near(h.right - rect(l[1]).right, 16, 1.5) && near(m(a), m(b), 4)) || "Екеуі <header> ішінде бір қатарда, екі шетте тұруы керек"
- Сілтемелердің арасы 16 пиксель @w900 :: const l = $$("nav a"); const g = rect(l[1]).left - rect(l[0]).right; return near(g, 16, 1.5) || `Арасы қазір ${Math.round(g)} пиксель`
=== hints
- `<body>` элементінің үш баласы бар: `<header>`, `<main>`, `<footer>`. Олар тік бағытта тізіледі, ал артық биіктікті біреуі алуы керек.
- Бүкіл бетті баған қыл да, оған ең аз биіктік бер. `height` емес, `min-height` жаз: мазмұн көп болса, бет ұзара алады.
- `body` ережесіне `display: flex;`, `flex-direction: column;`, `min-height: 100vh;` қос. Бос орынды `main { flex: 1; }` алады.
=== after
Төменгі жолақты өзің жылжытқан жоқсың: `<main>` бос биіктікті толтырды да, жолақ шетке барды. Телефонда браузердің мекенжай жолағы ашылып-жабылып тұрады, сондықтан онда `100dvh` дәлірек: ол дәл сол сәтте көрініп тұрған биіктікті алады.
:::

:::quiz
1. Мәзір былай жазылған. Төрт тармақ бір қатарға тұруы үшін `display: flex` қай элементке беріледі?

```html
<nav>
  <ul>
    <li><a href="#a">Басты бет</a></li>
    <li><a href="#b">Кесте</a></li>
    <li><a href="#c">Сурет</a></li>
    <li><a href="#d">Байланыс</a></li>
  </ul>
</nav>
```

a) `<nav>` элементіне
b) `<ul>` элементіне !
c) әр `<li>` элементіне
d) әр `<a>` элементіне
> Қатарға `<li>` элементтері тұруы керек, ал олар тікелей `<ul>` ішінде. `<nav>` элементіне берсең, оның жалғыз баласы бар. `<li>` элементіне берсең, оның ішіндегі жалғыз сілтеме ғана flex элементі болады.

2. Контейнерге `display: flex; flex-direction: column; align-items: center;` жазылды. Элементтер қалай тұрады?
a) Бір қатарда, контейнердің дәл ортасында
b) Бірінің астында бірі, контейнердің түбінде
c) Бірінің астында бірі, контейнердің енінен ортада !
d) Бірінің астында бірі, биіктігінен ортада
> Бағанның негізгі осі тік, ал `align-items` қосалқы осьпен, яғни көлденең бағытта жылжытады. Биіктігінен ортаға қоятын - `justify-content`, оған бос биіктік те керек.

3. Ені 400 пиксель қатарда аралығы жоқ үш элемент бар. Біріншісінде `flex: 2`, қалған екеуінде `flex: 1`. Біріншісінің ені қанша болады?
a) 100 пиксель
b) 133 пиксель
c) 267 пиксель
d) 200 пиксель !
> Барлығы 2 + 1 + 1 = 4 үлес, бір үлесі 100 пиксель, біріншісіне екі үлес тиеді. 133 болар еді, егер үшеуінің саны бірдей болса.

4. Ені 360 пиксель контейнерге `display: flex` қана жазылған. Ішінде төрт элемент бар, әрқайсысында `flex: none; width: 120px;`. Не болады?
a) Төртіншісі келесі қатарға түседі
b) Төртеуі де 90 пиксельге дейін тарылады
c) Төртіншісі контейнерден шығып тұрады !
d) Контейнер 480 пиксельге дейін кеңейеді
> `flex: none` тарылуға рұқсат бермейді, ал `flex-wrap: wrap` жазылмаған, сондықтан жаңа қатар да ашылмайды. Элементтерге 480 пиксель керек, артығы сыртқа шығады. `flex: none` болмаса, b нұсқасы дұрыс болар еді.

5. Бес элементтің арасына `gap: 10px` қойылды, бәрі бір қатарға сыйды. Аралықтар барлығы қанша орын алады?
a) 40 пиксель !
b) 50 пиксель
c) 60 пиксель
d) 100 пиксель
> Бес элементтің арасында төрт аралық бар. `gap` шеткі элементтердің сыртына ештеңе қоспайды. 100 болар еді, егер әр элементке `margin: 0 10px` берсек.

6. Карточкалар бір қатарда, биіктіктері тең. Әр карточка - `flex-direction: column` берілген контейнер. Батырмаларды түпке түсіріп, мәтінді жоғарыда қалдыру керек. Не жазасың?
a) Карточкаға `justify-content: end`
b) Батырмаға `margin-top: auto` !
c) Батырмаға `align-self: end`
d) Карточкалар қатарына `align-items: end`
> `margin-top: auto` батырманың үстіндегі бос орынды алады, мәтін орнында қалады. `justify-content: end` мәтінді де батырмамен бірге төмен түсіреді, ал `align-self: end` батырманы оң жаққа жылжытады, себебі бағанның қосалқы осі көлденең.

7. Дизайнер «Себет» сілтемесін мәзірдің басына шығаруды сұрады. Пернетақтамен жүретін адамға да ыңғайлы жолы қайсы?
a) `.cart { order: -1; }` жазу
b) Мәзірге `flex-direction: row-reverse` беру
c) Сілтемеге `margin-right: auto` беру
d) HTML-де сілтемені бірінші орынға қою !
> Фокус пен экран оқу құралы HTML ретімен жүреді. `order` мен `row-reverse` көрінісін ғана ауыстырады, сондықтан көзге көрінген рет пен `Tab` реті екі бөлек болып қалады.

8. Қатарда `flex: 1` берілген мәтін мен батырма тұр. Мәтіннің ішінде 40 таңбалық бос орынсыз сілтеме болса, батырма экраннан шығып кетеді. Себебі неде?
a) Элемент өзінің ең ұзын сөзінен тар бола алмайды !
b) `flex: 1` элементтің тарылуына тыйым салады
c) `gap` мәні ұзын сөзге қарай өседі
d) Батырмаға `flex: none` берілген
> Flex элементінің ең кіші ені - ішіндегі бөлінбейтін мазмұнның ені. `flex: 1` тарылуға тыйым салмайды, бірақ бұл шектен асыра алмайды. Сөзді `overflow-wrap: anywhere` бөледі.
:::
