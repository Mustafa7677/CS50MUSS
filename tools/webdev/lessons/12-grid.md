---
stage: css
title: CSS Grid
lead: Flexbox элементтерді бір бағытта тізеді, ал Grid баған мен қатарды бірге белгілейді. Үлкен тақтайшаға төрт ұяшық бересің, баған санын браузерге есептетесің, беттің жобасын кодтың ішіне сурет сияқты саласың.
time: 80
goals:
- Тордың бағандарын белгілеп, олардың енін алдын ала есептеу
- Элементті сызықтың нөмірі арқылы керек жерге қою
- Баған санын контейнердің еніне қарай өздігінен өзгерту
- Беттің бөліктерін аймақтар картасымен орналастыру
- Flexbox пен Grid-тің қайсысы лайық екенін негіздеп таңдау
terms:
- тор | grid | `display: grid` берілген элемент. Оның тікелей балалары бағандар мен қатарларға орналасады.
- тор ұяшығы | grid cell | Бір баған мен бір қатар қиылысқан орын.
- үлес | fraction unit | `fr` өлшемі. Белгілі бағандар мен аралықтар алынған соң, қалған орынды сан бойынша бөледі.
- тор сызығы | grid line | Баған мен қатардың нөмірленген шегі. Үш бағанның төрт шегі бар.
- автоматты орналасу | auto-placement | Орны көрсетілмеген элементтердің HTML ретімен бос орындарға тұруы.
- автоматты қатар | implicit row | Кодта жазылмаған, элементтер сыймағанда браузердің өзі қосатын қатар.
- тор аймағы | grid area | Атауы бар тіктөртбұрыш, оған бір не бірнеше ұяшық кіреді.
recap:
- `display: grid` сыртқы элементке жазылады, бағандарды `grid-template-columns` белгілейді. Қатарды жазбасаң, браузер өзі қосады.
- `fr` - қалған орынның үлесі. Алдымен пиксель, `auto` және `gap` шегеріледі, сосын ғана бөлінеді.
- Нөмір бағанды емес, сызықты білдіреді. `1 / 3` екі бағанды, `1 / -1` бүкіл қатарды, `span 2` қай жерде болса да екеуін алады.
- `repeat(auto-fit, minmax(200px, 1fr))` баған санын контейнердің еніне қарай өзі есептейді.
- `1fr` ішіндегі ең ұзын сөзден тарылмайды. Бағандар тең болуы керек болса, `minmax(0, 1fr)` жаз.
- `grid-template-areas` картасының әр жолында атау саны тең болуы керек. Әйтпесе карта түгел жарамсыз.
- Бір бағытта тізу үшін Flexbox, баған мен қатарды бірге туралау үшін Grid ыңғайлы.
---
## Тақтаны торға салу {#board}

Велосипед қосымшасының бетіне қара. Бір тақтайша төрт орын алып тұр, қалған бесеуі оның жанынан өз орнын тапқан. Орналасуға небәрі бес жол код кетті: үшеуі `.board`, екеуі `.big` ережесінде.

:::live board
@ height: 240
@ note: `repeat(3, 1fr)` ішіндегі 3 санын 4, сосын 2 қыл. HTML өзгерген жоқ, ал тақтайшалар жаңа бағандарға өздері қоныстанады.
=== index.html
<section class="board">
  <p class="big"><strong>24 км</strong> бүгінгі жол</p>
  <p><strong>1:35</strong> уақыты</p>
  <p><strong>310 м</strong> өрлеу</p>
  <p><strong>15</strong> км/сағ</p>
  <p><strong>2</strong> аялдама</p>
  <p><strong>−4°</strong> ауа</p>
</section>
=== style.css
.board {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.big {
  grid-column: span 2;
  grid-row: span 2;
}
=== look.css
.board { font-family: system-ui, sans-serif; }
.board { font-size: 14px; }
.board p { margin: 0; padding: 12px 8px; border-radius: 10px; background: #e3ecdf; }
.board strong { display: block; font-size: 18px; }
.board .big { color: #fff; background: #2f5d46; }
.board .big strong { font-size: 44px; }
:::

`display: grid` берілген элемент - **тор** (grid). Flexbox-тағыдай, қасиет сыртқы элементке жазылады, ал орналасатын - оның тікелей балалары.

`grid-template-columns` бағандарды тізіп береді. `repeat(3, 1fr)` - `1fr 1fr 1fr` жазбасының қысқасы, яғни ені бірдей үш баған. Баған мен қатар қиылысқан әр орын - **тор ұяшығы** (grid cell). `span 2` - «екеуін ал» деген сөз: үлкен тақтайша екі баған мен екі қатарды алып, төрт ұяшыққа жайылды.

Қатарлар туралы ештеңе жазбадық. Орны көрсетілмеген элементтер HTML ретімен бос ұяшықтарға тұрады, бұл - **автоматты орналасу** (auto-placement). Орын бітсе, браузер астына **автоматты қатар** (implicit row) қосады.

:::do
Chrome не Edge браузерінде `F12` басып, Elements тақтасынан `display: grid` берілген тегті тап. Жанындағы `grid` белгісін бассаң, беттің үстіне тордың сызықтары нөмірімен бірге түседі.
:::

## Бағанның енін не шешеді {#columns}

Мына төрт тордың айырмасы бір ғана жолда: әрқайсысының үстінде сол жол жазылған.

:::live widths
@ height: 280
@ note: `.c` ережесінде `90px` орнына `40px` жаз: босаған орынды екі `1fr` тең бөліп алады. Сосын `.d` торындағы «үш» орнына «үшінші баған» деп жазып көр.
=== index.html
<p>1fr 1fr 1fr</p>
<div class="grid a"><span>бір</span><span>екі</span><span>үш</span></div>
<p>1fr 2fr 1fr</p>
<div class="grid b"><span>бір</span><span>екі</span><span>үш</span></div>
<p>90px 1fr 1fr</p>
<div class="grid c"><span>бір</span><span>екі</span><span>үш</span></div>
<p>auto 1fr auto</p>
<div class="grid d"><span>бір</span><span>екі</span><span>үш</span></div>
=== style.css
.grid { display: grid; gap: 6px; }

.a { grid-template-columns: 1fr 1fr 1fr; }
.b { grid-template-columns: 1fr 2fr 1fr; }
.c { grid-template-columns: 90px 1fr 1fr; }
.d { grid-template-columns: auto 1fr auto; }
=== look.css
p { margin: 12px 0 2px; }
.grid span { padding: 6px 10px; border: 1px solid #b08d57; background: #f0dcae; }
:::

`fr` - **үлес** (fraction unit), яғни қалған орынның бір бөлігі. Браузер алдымен белгілі өлшемдерді шегереді: пиксельмен берілген бағандарды, мазмұнына қарай өлшенетін `auto` бағандарын, барлық аралықты. Содан кейін қалғанын `fr` сандарына қарай бөледі.

```text
бір үлес = (тордың ені - белгілі бағандар - аралықтар) / барлық үлестің саны
```

Пайыздан айырмасы осы. Үш бағанға `33.3%` берсең, олар тордың енін түгел алып қояды, ал екі аралыққа орын қалмайды: соңғы баған тордан шығып кетеді. `fr` аралықты өзі есепке алады.

:::predict share
@ q: Тордың ені 300 пиксель. Соңғы бағанның ені қанша?
=== index.html
<div class="grid">
  <span>1</span>
  <span>2</span>
  <span>3</span>
</div>
<div class="ruler"></div>
<p>Сызғыштың бір бөлігі - 20 пиксель.</p>
=== style.css
.grid {
  display: grid;
  grid-template-columns: 60px 1fr 2fr;
  gap: 15px;
  width: 300px;
}
=== look.css
.grid span { padding: 8px 0; text-align: center; background: #f0dcae; }
.ruler {
  width: 302px;
  height: 14px;
  background: repeating-linear-gradient(to right, #9b2335 0 2px, transparent 2px 20px);
}
p { margin: 6px 0; font-size: 14px; }
=== options
* 70 пиксель
*! 140 пиксель
* 160 пиксель
* 200 пиксель
=== why
300 − 60 − 15 − 15 = 210 пиксель қалады. Үлес саны 1 + 2 = 3, бір үлесі 70 пиксель, соңғы бағанға екеуі тиеді. Аралықты ұмытсаң, 160 шығады, `60px` бағанын да ұмытсаң, 200 шығады.
:::

Есеп дұрыс болса да, бағандар кейде тең шықпайды. Мына екі бағанның жазылуы бірдей, `1fr 1fr`.

:::live trap
@ height: 110
@ note: `1fr 1fr` орнына `minmax(0, 1fr) minmax(0, 1fr)` жаз: бағандар теңеседі, бірақ ұзын сөз көршісінің үстіне шығады. Енді `.pair p` ережесіне `overflow-wrap: anywhere;` қос.
=== index.html
<div class="pair">
  <p>Қанағаттандырылмағандықтарыңыздан</p>
  <p>Тау</p>
</div>
=== style.css
.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.pair p {
  margin: 0;
  padding: 10px;
  background: #f0dcae;
}
:::

`minmax()` бағанның екі шегін береді: ең кішісі мен ең үлкені. Жай `1fr` - `minmax(auto, 1fr)` деген сөз, яғни ең кіші шегін мазмұнның өзі қояды. Ұзын сөзі бар баған сондықтан көршісінің орнын алып қойды. `minmax(0, 1fr)` ол шекті алып тастайды.

## Сызықтың нөмірі {#lines}

Элементті керек жерге өзің де қоя аласың. Ол үшін бағандардың шеті нөмірленген. Мына мысалда әр **тор сызығы** (grid line) қызыл, нөмірі үстінде жазылған, ал элементтердің ішінде олардың `grid-column` мәні тұр.

:::live lines
@ height: 230
@ note: `.d` ережесіндегі `2 / 4` орнына `3 / 4`, сосын `span 2` жаз. Іске қоспай тұрып, элемент қай сызықтан басталатынын айт.
=== index.html
<div class="numbers"><b>1</b><b>2</b><b>3</b><b>4</b></div>
<div class="grid">
  <p class="a">1 / 3</p>
  <p class="b">3 / 4</p>
  <p class="c">1 / -1</p>
  <p class="d">2 / 4</p>
</div>
=== style.css
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.a { grid-column: 1 / 3; }
.b { grid-column: 3 / 4; }
.c { grid-column: 1 / -1; }
.d { grid-column: 2 / 4; }
=== look.css
/* Нөмірлер де торда тұр: төртінші бағанның ені 0 */
.numbers { display: grid; grid-template-columns: repeat(3, 1fr) 12px; color: #9b2335; }
.grid {
  margin-right: 12px;
  border-right: 2px solid #9b2335;
  background: linear-gradient(to right, #9b2335 2px, transparent 2px) 0 0 / calc(100% / 3) 100%;
}
.grid p { margin: 0 0 8px 2px; padding: 8px; background: #f0dcae; }
.grid .a, .grid .c { margin-right: 2px; }
:::

Үш бағанның төрт сызығы бар. `grid-column: 1 / 3` - «бірінші сызықтан үшінші сызыққа дейін», яғни екі баған. Соңынан да санауға болады: `-1` - соңғы сызық, сондықтан `1 / -1` баған саны қанша болса да, бүкіл қатарды алады.

Басталатын жері маңызды болмаса, `span 2` жаз, оны браузер өзі табады. `grid-row` дәл осылай қатарлармен жұмыс істейді.

:::warn
`grid-column: 1 / 2` екі бағанды алады деп ойлау. Бірінші мен екінші сызықтың арасында бір ғана баған бар.

Тағы бір қақпан - `grid-row: 1 / -1`. Мұндағы `-1` өзің `grid-template-rows` арқылы белгілеген қатарларды ғана көреді. Қатарларды браузер қосып берсе, элемент бірінші қатардан аспайды.
:::

:::predict hole
@ q: Торда үш баған бар. А мен Б екі бағаннан алады, В біреуін ғана. В қай жерге тұрады?
=== index.html
<div class="grid">
  <p class="wide">А</p>
  <p class="wide">Б</p>
  <p>В</p>
</div>
=== style.css
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.wide { grid-column: span 2; }
=== look.css
.grid { border: 2px dashed #9b2335; }
.grid p { margin: 0; padding: 10px; background: #f0dcae; }
=== options
* Бірінші қатардың соңында бос қалған ұяшыққа
* Үшінші қатардың басына
*! Екінші қатарға, Б-ның оң жағына
* Екінші қатардың басына, Б-ның алдына
=== why
А-дан кейін бір ұяшық қалды, Б оған сыймай, екінші қатарға түсті. Автоматты орналасу тек алға жүреді, артына қайтып бос жерді толтырмайды, сондықтан В Б-дан кейін тұрады. `grid-auto-flow: dense` жазсаң, В бос ұяшыққа көшер еді, бірақ онда көрінетін рет HTML ретінен ауытқиды.
:::

## Баған санын браузер есептесін {#fit}

Телефонда бір баған, компьютерде төрт баған болсын десең, санын қолмен жазудың қажеті жоқ. Мына екі тордың ережесі бірдей, тек екіншісі тар жерде тұр.

:::live fit
@ height: 260
@ note: `80px` орнына `140px`, сосын `50px` жаз. Екі тордың баған саны әр жолы қалай өзгергенін сана.
=== index.html
<div class="cards">
  <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
</div>
<div class="cards narrow">
  <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
</div>
=== style.css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
  gap: 8px;
}

.narrow { width: 65%; }
=== look.css
.cards { box-sizing: border-box; margin-bottom: 16px; padding: 8px; border: 2px dashed #1f5f8b; }
.cards span { padding: 12px 8px; background: #dcebf4; }
:::

`minmax(80px, 1fr)` әр бағанға екі шек қояды: 80 пиксельден тар болмайды, артық орын болса, өз үлесін алады. `auto-fit` браузерге «осындай бағанның қаншасы сыйса, соншасын жаса» дейді. Экранның ені өзгерсе, есеп қайта жүреді.

:::warn
Ең кіші мәнді тым үлкен қою. `minmax(400px, 1fr)` бағаны 400 пиксельден тарылмайды, ал телефон экраны 360 пиксель шамасында, сондықтан бет көлденең жылжып кетеді. Ең кіші мән сен ескеретін ең тар экраннан кіші болсын.
:::

:::deep auto-fit пен auto-fill айырмасы
Екеуі баған санын бірдей есептейді. Айырмасы элемент аз болғанда шығады.

Ені 1000 пиксель торда `minmax(200px, 1fr)` жазылып, ішінде екі-ақ карточка болсын. `auto-fit` бос бағандарды жинап тастайды, екі карточка бүкіл енді бөліп алады. `auto-fill` бос бағандарды орнында қалдырады, карточкалар созылмай, сол жақта тұрады.
:::

## Беттің картасы {#areas}

Беттің бөліктерін сызық санамай-ақ орналастыруға болады. `grid-template-areas` ішінде беттің жобасы сурет сияқты көрініп тұр.

:::live page
@ height: 260
@ note: Екінші жолды `"main menu"` қылып, бағандарды `1fr 100px` деп жаз: мәзір оң жаққа көшеді. HTML-ге тиген жоқсың.
=== index.html
<div class="page">
  <header>Тау радиосы</header>
  <nav>Мәзір</nav>
  <main>Қазір эфирде: таңғы жаңалық</main>
  <footer>Байланыс</footer>
</div>
=== style.css
.page {
  display: grid;
  grid-template-columns: 100px 1fr;
  grid-template-areas:
    "head head"
    "menu main"
    "foot foot";
  gap: 8px;
}

header { grid-area: head; }
nav { grid-area: menu; }
main { grid-area: main; }
footer { grid-area: foot; }
=== look.css
.page > * { padding: 12px; background: #f3ead9; }
.page main { min-height: 90px; }
.page header, .page footer { color: #fff; background: #1f5f8b; }
:::

Тырнақшадағы әр жол - бір қатар, әр сөз - бір ұяшық. Қатар тұрған бірдей сөздер бірігіп, бір **тор аймағы** (grid area) болады, сондықтан `head` екі бағанға жайылды. Элемент өз аймағын `grid-area` арқылы табады, атауды мұнда тырнақшасыз жазасың. Бос қалуы керек ұяшықтың орнына нүкте қойылады.

Атауларды өзің ойлап табасың. Бірақ картаның қатаң ережесі бар, оны бұзса не болатынын көр.

:::live broken
@ height: 150
@ note: Төрт бөліктің үшеуі көрінбейді. Екінші жолға жетпей тұрған `menu` атауын қос: `"menu main"`. Бәрі орнына келеді.
=== index.html
<div class="page">
  <header>Тау радиосы</header>
  <nav>Мәзір</nav>
  <main>Қазір эфирде: таңғы жаңалық</main>
  <footer>Байланыс</footer>
</div>
=== style.css
.page {
  display: grid;
  grid-template-columns: 100px 1fr;
  grid-template-areas:
    "head head"
    "main"
    "foot foot";
  gap: 8px;
}

header { grid-area: head; }
nav { grid-area: menu; }
main { grid-area: main; }
footer { grid-area: foot; }
=== look.css
.page > * { padding: 12px; background: #f3ead9; }
.page header, .page footer { color: #fff; background: #1f5f8b; }
:::

:::warn
Картаның бір жолында атауды кем жазу. Әр жолда атау саны бірдей, ал әр аймақ тіктөртбұрыш болуы керек. Біреуі сақталмаса, браузер картаны түгел тастайды, бөліктердің бәрі шеттегі бір ұяшыққа үйіліп, бірінің астында бірі қалады.

Мұндайда Styles тақтасын аш: жарамсыз жол сызылып, жанында ескерту белгісі тұрады.
:::

## Flexbox пе, Grid пе {#choose}

Бес карточканы екі тәсілмен де қатарға бөлуге болады. Нәтижесінің айырмасы соңғы қатардан көрінеді.

:::predict last
@ q: Екі контейнерде де бір қатарға үш карточка сыяды. Екінші қатардағы екі карточка қандай болады?
=== index.html
<p>Flexbox</p>
<div class="flex">
  <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
</div>
<p>Grid</p>
<div class="grid">
  <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
</div>
=== style.css
.flex {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.flex span { flex: 1 1 90px; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
  gap: 8px;
}
=== look.css
.flex, .grid { width: 300px; }
span { padding: 10px 0; text-align: center; background: #f0dcae; }
.grid span { background: #dcebf4; }
p { margin: 8px 0 4px; }
=== options
*! Flexbox-та кеңейеді, Grid-те жоғарғылармен бірдей
* Екеуінде де кеңейіп, қатарды толтырады
* Grid-те кеңейеді, Flexbox-та жоғарғылармен бірдей
* Екеуінде де жоғарғылармен бірдей болып қалады
=== why
Flexbox әр қатардың бос орнын бөлек бөледі: екінші қатарда екі-ақ элемент бар, сондықтан олар кеңейді. Тордың бағаны барлық қатарға ортақ, төртінші карточка біріншісінің дәл астында, сол енде тұрады.
:::

Таңдағанда өзіңе бір сұрақ қой: көрші қатардағы элементтер бір бағанның бойында тұруы керек пе? Керек болса, Grid, керек емес болса, Flexbox.

| Не жасайсың | Ыңғайлысы | Себебі |
|---|---|---|
| мәзір, белгілер, батырмалар қатары | Flexbox | бір бағыт, енін мазмұны шешеді |
| карточка ішін жоғарыдан төмен жинау | Flexbox | батырманы түпке итеру керек |
| бірдей карточкалар | Grid | соңғы қатар да бағаннан шықпайды |
| форманың атаулары мен өрістері | Grid | атауларға ортақ баған керек |
| беттің жалпы жобасы | Grid | баған мен қатар бірге белгіленеді |

Олар бірге жүреді: бет - тор, ал оның ішіндегі мәзір - flex контейнер. Жалғыз элементті дәл ортаға қоюға Grid-тің екі жолы жетеді:

```css
.empty {
  display: grid;
  place-items: center;
  min-height: 200px;
}
```

:::note
Тор да `order` сияқты көрінетін орынды ғана ауыстырады, `Tab` пернесі HTML ретімен жүреді. Маңызды бөлікті HTML-де де алға қой. Ал баға, балл, уақыт сияқты мәліметтің орны - `<table>`: торға салынған санның қай бағанға жататынын экран оқу құралы айта алмайды.
:::

:::deep Іштегі тор сырттағының сызығын алса
Үш карточканың әрқайсысында тақырып, мәтін және батырма бар. Тақырыптың бірі екі жолға созылса, көршілерінің мәтіні де төмен түссін десең, карточкаға `subgrid` керек:

```css
.card {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
}
```

Карточка сыртқы тордың үш қатарын алады, ал оның тақырыбы, мәтіні мен батырмасы сол қатарларға отырады. Енді барлық карточканың тақырыбы бір қатарда, батырмасы бір қатарда тұрады.
:::

:::task keys
@ level: 1
@ title: Калькулятордың батырмалары
=== text
Калькулятордың он бес батырмасы қазір бір-біріне жабысып тұр. `style.css` файлын толықтыр:

- батырмалар HTML ретімен төрт бағанға тұрады, бағандардың ені бірдей;
- көршілердің арасы екі бағытта да 8 пиксель;
- `zero` класы бар батырма екі бағанды алады, сонда соңғы қатарда бос орын қалмайды.
=== start style.css
.keys {
  max-width: 320px;
}

.keys button {
  height: 56px;
  border: 0;
  border-radius: 10px;
  font-size: 22px;
  color: #1d2733;
  background: #e6eaf0;
}

.keys .sign {
  background: #f3c98b;
}
=== ref style.css
.keys {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  max-width: 320px;
}

.keys button {
  height: 56px;
  border: 0;
  border-radius: 10px;
  font-size: 22px;
  color: #1d2733;
  background: #e6eaf0;
}

.keys .sign {
  background: #f3c98b;
}

.keys .zero {
  grid-column: span 2;
}
=== ro index.html
<div class="keys">
  <button type="button">7</button>
  <button type="button">8</button>
  <button type="button">9</button>
  <button type="button" class="sign">÷</button>
  <button type="button">4</button>
  <button type="button">5</button>
  <button type="button">6</button>
  <button type="button" class="sign">×</button>
  <button type="button">1</button>
  <button type="button">2</button>
  <button type="button">3</button>
  <button type="button" class="sign">−</button>
  <button type="button" class="zero">0</button>
  <button type="button">,</button>
  <button type="button" class="sign">=</button>
</div>
=== tests
- Бірінші қатарда төрт батырма бар :: const b = $$(".keys button"); const row = b.filter((e) => near(rect(e).top, rect(b[0]).top)).map(text).join(" "); return row === "7 8 9 ÷" || `Бірінші қатарда қазір мыналар тұр: ${row}`
- Барлығы төрт қатар шықты :: const n = new Set($$(".keys button").map((e) => Math.round(rect(e).top))).size; return n === 4 || `Қазір ${n} қатар бар`
- Бағандардың ені бірдей :: const w = $$(".keys button").slice(0, 12).map((e) => Math.round(rect(e).width)); return (w[0] > 40 && w.every((v) => near(v, w[0]))) || `Бірінші қатардың ендері ${w.slice(0, 4).join(", ")} пиксель`
- Көршілердің арасы екі бағытта да 8 пиксель :: const r = $$(".keys button").map((e) => rect(e)); if (r[4].top < r[0].bottom - 1) return "Алдымен батырмаларды төрт бағанға тұрғыз"; const x = Math.round(r[1].left - r[0].right), y = Math.round(r[4].top - r[0].bottom); return (near(x, 8) && near(y, 8)) || `Көлденең аралық ${x}, тік аралық ${y} пиксель`
- Нөл екі бағанды алады :: const b = $$(".keys button"), z = rect($(".zero")); return (near(z.left, rect(b[8]).left) && near(z.right, rect(b[9]).right)) || "Нөл сол жақта 1 санының шетінен басталып, оң жақта 2 санының шетінде бітуі керек"
=== hints
- Контейнер - `.keys`. Оған бағандар мен аралықты белгілейтін екі қасиет керек, ал тордың өзін үшіншісі қосады.
- Төрт тең бағанды `repeat()` қысқа жазады. Нөлге бөлек ереже ашып, тақтадағы `.big` ережесін есіңе түсір.
- `.keys` ішіне `display: grid;`, `grid-template-columns: repeat(4, 1fr);`, `gap: 8px;` жаз. Нөл үшін: `.zero { grid-column: span 2; }`.
=== after
Батырманың енін ешқайда жазбадың. Тордың ені 320 пиксельден төмен түссе, бағандар бірге тарылады, ал нөл бәрібір екі бағанның шетіне дәл келеді.
:::

:::task month
@ level: 1
@ title: Қыркүйек сейсенбіден басталды
=== text
2026 жылғы қыркүйектің күнтізбесін торға сал. Апта күндері `.names`, сандар `.days` ішінде, екеуі екі бөлек контейнер.

- екеуінде де ені бірдей жеті баған бар, сандар өз апта күнінің дәл астында тұрады;
- көршілердің арасы екі бағытта да 4 пиксель;
- 1 қыркүйек - сейсенбі, сондықтан ол «Сс» астынан басталады, қалған күндер одан кейін ретімен жүреді.
=== start style.css
.names {
  margin-bottom: 4px;
  font-weight: 700;
  text-align: center;
}

.days {
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: center;
}

.days li {
  padding: 8px 0;
  background: #e3ecdf;
}
=== ref style.css
.names,
.days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.names {
  margin-bottom: 4px;
  font-weight: 700;
  text-align: center;
}

.days {
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: center;
}

.days li {
  padding: 8px 0;
  background: #e3ecdf;
}

.days li:first-child {
  grid-column: 2;
}
=== ro index.html
<h2>Қыркүйек, 2026</h2>
<div class="names">
  <span>Дс</span><span>Сс</span><span>Ср</span><span>Бс</span>
  <span>Жм</span><span>Сб</span><span>Жс</span>
</div>
<ol class="days">
  <li>1</li><li>2</li><li>3</li><li>4</li><li>5</li><li>6</li>
  <li>7</li><li>8</li><li>9</li><li>10</li><li>11</li><li>12</li>
  <li>13</li><li>14</li><li>15</li><li>16</li><li>17</li><li>18</li>
  <li>19</li><li>20</li><li>21</li><li>22</li><li>23</li><li>24</li>
  <li>25</li><li>26</li><li>27</li><li>28</li><li>29</li><li>30</li>
</ol>
=== tests
- Апта күндері бір қатарда, ендері бірдей @w360 :: const r = $$(".names span").map((e) => rect(e)); if (!r.every((x) => near(x.top, r[0].top))) return "Жеті апта күні бір қатарда тұруы керек"; return r.every((x) => near(x.width, r[0].width) && x.width > 30) || `Ендері қазір ${r.map((x) => Math.round(x.width)).join(", ")} пиксель`
- 1 қыркүйек сейсенбінің астында @w360 :: const a = rect($(".days li")), b = rect($$(".names span")[1]); return (near(a.left, b.left) && near(a.width, b.width)) || "Бірінші күннің ұяшығы «Сс» бағанымен дәл келуі керек"
- 7 қыркүйек - дүйсенбі, жаңа аптаның басы @w360 :: const d = $$(".days li").map((e) => rect(e)), n = $$(".names span").map((e) => rect(e)); if (near(d[6].top, d[0].top)) return "7 саны әлі бірінші қатарда тұр"; return (near(d[6].left, n[0].left) && near(d[5].left, n[6].left)) || "6 саны «Жс» астында, 7 саны келесі қатарда «Дс» астында тұруы керек"
- 30 қыркүйек сәрсенбіге дәл келді @w360 :: const d = $$(".days li").map((e) => rect(e)), n = new Set(d.map((x) => Math.round(x.top))).size; if (n !== 5) return `Күнтізбеде қазір ${n} қатар бар, бесеу болуы керек`; return near(d[29].left, rect($$(".names span")[2]).left) || "Соңғы күн «Ср» астында емес"
- Көршілердің арасы 4 пиксель @w360 :: const d = $$(".days li").map((e) => rect(e)); const low = d.find((x) => x.top > d[0].bottom - 1); if (!low || d[1].left < d[0].right - 1) return "Алдымен күндерді жеті бағанға тұрғыз"; const x = Math.round(d[1].left - d[0].right), y = Math.round(low.top - d[0].bottom); return (near(x, 4) && near(y, 4)) || `Көлденең аралық ${x}, тік аралық ${y} пиксель`
=== hints
- Екі контейнерге бірдей баған керек. Селекторларды үтірмен қосып, бір ереже жазуға болады.
- Жеті тең баған: `repeat(7, 1fr)`. Одан кейін бірінші `<li>` қай бағаннан басталуы керегін ойла, қалғандары оның артынан өзі жүреді.
- `.names, .days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }`, сосын `.days li:first-child { grid-column: 2; }`.
=== after
Отыз күннің біреуіне ғана орын көрсеттің, қалған жиырма тоғызын автоматты орналасу тізіп шықты. Қазан айы үшін бір ғана сан өзгереді: 2026 жылғы 1 қазан бейсенбіге келеді.
:::

:::task seats
@ level: 2
@ title: Ұшақтағы өту жолы
=== text
Онлайн тіркелу бетінде ұшақтың үш қатары бар. Салонды сызып шық:

- әр қатарда алты орын: `1A`-`1F`, астында `2A`-`2F`, оның астында `3A`-`3F`;
- C мен D орындарының арасында өту жолы бар, ені 40 пиксель;
- қалған көршілердің арасы 4 пиксель, қатарлардың арасы 8 пиксель;
- орынның өлшемі 40×40 пиксель болып қалады.

HTML-ге тиме. Салонға төртінші қатар қосылса да, CSS өзгермейтін болсын.
=== start style.css
.cabin {
  margin: 0;
}

.seat {
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid #1f5f8b;
  border-radius: 8px 8px 4px 4px;
  color: #123a56;
  background: #dcebf4;
}
=== ref style.css
.cabin {
  display: grid;
  grid-template-columns: repeat(3, 40px) 32px repeat(3, 40px);
  gap: 8px 4px;
  margin: 0;
}

.seat {
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid #1f5f8b;
  border-radius: 8px 8px 4px 4px;
  color: #123a56;
  background: #dcebf4;
}

.seat:nth-child(6n + 4) {
  grid-column: 5;
}
=== ro index.html
<h2>Орныңды таңда</h2>
<div class="cabin">
  <button type="button" class="seat">1A</button>
  <button type="button" class="seat">1B</button>
  <button type="button" class="seat">1C</button>
  <button type="button" class="seat">1D</button>
  <button type="button" class="seat">1E</button>
  <button type="button" class="seat">1F</button>
  <button type="button" class="seat">2A</button>
  <button type="button" class="seat">2B</button>
  <button type="button" class="seat">2C</button>
  <button type="button" class="seat">2D</button>
  <button type="button" class="seat">2E</button>
  <button type="button" class="seat">2F</button>
  <button type="button" class="seat">3A</button>
  <button type="button" class="seat">3B</button>
  <button type="button" class="seat">3C</button>
  <button type="button" class="seat">3D</button>
  <button type="button" class="seat">3E</button>
  <button type="button" class="seat">3F</button>
</div>
=== tests
- Әр қатарда алты орын, ретімен @w360 :: { const s = $$(".seat"), rows = {}; s.forEach((e) => { const t = Math.round(rect(e).top); (rows[t] ??= []).push(e); }); const all = Object.keys(rows).map(Number).sort((a, b) => a - b).map((t) => rows[t].sort((a, b) => rect(a).left - rect(b).left).map(text).join(" ")); return (all.length === 3 && all[0] === "1A 1B 1C 1D 1E 1F" && all[2] === "3A 3B 3C 3D 3E 3F") || `Бірінші қатарда қазір мыналар тұр: ${all[0]}`; }
- Өту жолының ені 40 пиксель @w360 :: const s = $$(".seat").map((e) => rect(e)); if (!near(s[2].top, s[3].top)) return "1C мен 1D бір қатарда тұруы керек"; const g = [0, 6, 12].map((i) => Math.round(s[i + 3].left - s[i + 2].right)); return g.every((v) => near(v, 40)) || `C мен D арасы қатар бойынша ${g.join(", ")} пиксель`
- Қалған көршілердің арасы 4 пиксель @w360 :: const s = $$(".seat").map((e) => rect(e)); const g = [0, 1, 3, 4].map((i) => Math.round(s[i + 1].left - s[i].right)); return g.every((v) => near(v, 4)) || `Бірінші қатардың аралықтары ${g.join(", ")} пиксель`
- Қатарлардың арасы 8 пиксель @w360 :: const s = $$(".seat").map((e) => rect(e)); if (s[6].top < s[0].bottom - 1) return "2A орны жаңа қатардан басталуы керек"; return near(s[6].top - s[0].bottom, 8) || `Арасы қазір ${Math.round(s[6].top - s[0].bottom)} пиксель`
- Орынның өлшемі сақталған, салон экранға сыяды @w360 :: const s = $$(".seat").map((e) => rect(e)); if (s.some((x) => x.right > 361)) return "Орындардың бірі экраннан шығып кетті"; return s.every((x) => near(x.width, 40) && near(x.height, 40)) || "Әр орын 40×40 пиксель болуы керек"
- Төртінші қатар қосылса да жұмыс істейді @w360 :: for (const c of "ABCDEF") { const b = $(".seat").cloneNode(true); b.textContent = "4" + c; $(".cabin").append(b); } const s = $$(".seat").slice(18).map((e) => rect(e)); return (s.every((x) => near(x.top, s[0].top)) && near(s[3].left - s[2].right, 40)) || "Алты орын қосып көрдім: олар өз қатарына өту жолымен тұрмады"
=== hints
- Өту жолы да баған бола алады, ішінде ештеңе тұрмаса болғаны. Сонда тордың неше бағаны бар?
- Жеті баған: үш орын, бос жол, тағы үш орын. Көршілерге дейінгі екі аралық та жолдың еніне қосылатынын ұмытпа: 4 + ? + 4 = 40.
- `repeat(3, 40px) 32px repeat(3, 40px)` жаз. Әр қатардың төртінші орны жолды аттап өтуі керек: `.seat:nth-child(6n + 4) { grid-column: 5; }`.
=== after
Бос бағанды аттап өтетін бір ғана орын бар, ол - D. E мен F оның артынан өздігінен тұрды. `6n + 4` әр алты орынның төртіншісін табады, сондықтан ұшақта отыз қатар болса да, осы ереже жетеді.
:::

:::task puppies
@ level: 2
@ type: fix
@ title: Үй іздеген күшіктер
=== text
Жануарлар панасының бетінде карточкаларға қатаң ен берілген: телефонда олар экраннан шығып кетеді, ал кең экранда оң жақта бос орын қалады. `.pets` ережесін түзет:

- ені 360 пиксель экранда бір баған, 600 пиксельде екі баған, 900 пиксельде үш баған болады;
- карточкалар қатарды шетінен шетіне дейін толтырады, арасы 16 пиксель;
- барлық карточканың ені бірдей, толмай қалған соңғы қатарда да.

Экранның енін тексеретін код керек емес, бір жол жетеді.
=== start style.css
.pets {
  display: grid;
  grid-template-columns: 240px 240px 240px;
  gap: 16px;
}

.pet {
  padding: 16px;
  border-radius: 12px;
  background: #f3ead9;
}

.pet h3 {
  margin: 0 0 6px;
}

.pet p {
  margin: 0;
}
=== ref style.css
.pets {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.pet {
  padding: 16px;
  border-radius: 12px;
  background: #f3ead9;
}

.pet h3 {
  margin: 0 0 6px;
}

.pet p {
  margin: 0;
}
=== ro index.html
<h2>Үй іздеген күшіктер</h2>
<div class="pets">
  <article class="pet"><h3>Ақтөс</h3><p>4 айлық, балаларға үйір.</p></article>
  <article class="pet"><h3>Мойнақ</h3><p>7 айлық, жүгіргенді ұнатады.</p></article>
  <article class="pet"><h3>Тобық</h3><p>3 айлық, екпелері салынған.</p></article>
  <article class="pet"><h3>Бөрібасар</h3><p>1 жаста, ауласы бар үйге лайық.</p></article>
  <article class="pet"><h3>Күлшек</h3><p>5 айлық, мысықпен тату.</p></article>
</div>
=== tests
- Телефонда бір баған, ештеңе экраннан шықпайды @w360 :: const r = $$(".pet").map((e) => rect(e)), box = rect($(".pets")); if (r.some((x) => x.right > 361)) return "Карточка экранның оң жақ шетінен шығып тұр"; return r.every((x) => near(x.left, box.left) && near(x.right, box.right)) || "Әр карточка бүкіл енін алып, бірінің астына бірі тұруы керек"
- 600 пиксельде екі баған @w600 :: const r = $$(".pet").map((e) => rect(e)), n = r.filter((x) => near(x.top, r[0].top)).length; return n === 2 || `Бірінші қатарда қазір ${n} карточка тұр`
- 900 пиксельде үш баған @w900 :: const r = $$(".pet").map((e) => rect(e)), n = r.filter((x) => near(x.top, r[0].top)).length; return n === 3 || `Бірінші қатарда қазір ${n} карточка тұр`
- Қатар шетінен шетіне дейін толған @w900 :: const r = $$(".pet").map((e) => rect(e)), box = rect($(".pets")); return (near(r[0].left, box.left) && near(r[2].right, box.right)) || `Оң жақта ${Math.round(box.right - r[2].right)} пиксель бос орын қалды`
- Арасы екі бағытта да 16 пиксель @w900 :: const r = $$(".pet").map((e) => rect(e)); if (r[3].top < r[0].bottom - 1) return "900 пиксель экранда төртінші карточка екінші қатарда тұруы керек"; const x = Math.round(r[1].left - r[0].right), y = Math.round(r[3].top - r[0].bottom); return (near(x, 16, 1.5) && near(y, 16, 1.5)) || `Көлденең аралық ${x}, тік аралық ${y} пиксель`
- Соңғы қатардағылардың ені де сондай @w900 :: const w = $$(".pet").map((e) => Math.round(rect(e).width)); return w.every((v) => near(v, w[0], 1.5)) || `Ендері қазір ${w.join(", ")} пиксель`
=== hints
- `240px 240px 240px` бағанның санын да, енін де қатырып тастаған. Екеуін де браузерге тапсыр.
- «Қаншасы сыйса, соншасы» деген сөзді `repeat()` ішіне жазуға болады, ал бағанға ең кіші ен мен өсу рұқсатын `minmax()` береді.
- Бір жолды ауыстыр: `grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));`.
=== after
Бұл жол медиа сұрауды қажет етпейді, оны [бейімделгіш бет сабағында](week-14.html) үйренесің. Ондағы шарт экранға қарайды, ал `auto-fit` тордың өз еніне қарайды: карточкалар тар бүйір бағанда тұрса да, дұрыс бөлінеді.
:::

:::task signup
@ level: 2
@ title: Форманың екі бағаны
=== text
Көшет отырғызуға жазылу формасында атаулар мен өрістер шашылып тұр. Оларды екі бағанға жина:

- атаулар бірінші бағанда, өрістер екінші бағанда, әр атау өз өрісімен бір қатарда;
- бірінші баған ең ұзын атаудың еніндей, қалған орынның бәрін өрістер алады;
- бағандардың арасы 12 пиксель, қатарлардың арасы 10 пиксель;
- атаудың ортасы өз өрісінің ортасымен бір деңгейде тұрады;
- тақырып екі бағанға жайылады, ал батырма өрістердің астында, өрістермен бір сызықтан басталады және созылмайды.
=== start style.css
.signup {
  max-width: 560px;
}

.signup h2 {
  margin: 0;
}

.signup input {
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  font: inherit;
}

.signup button {
  padding: 10px 20px;
  font: inherit;
}
=== ref style.css
.signup {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px 12px;
  align-items: center;
  max-width: 560px;
}

.signup h2 {
  grid-column: 1 / -1;
  margin: 0;
}

.signup input {
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  font: inherit;
}

.signup button {
  grid-column: 2;
  justify-self: start;
  padding: 10px 20px;
  font: inherit;
}
=== ro index.html
<form class="signup">
  <h2>Көшет отырғызу күні</h2>
  <label for="name">Аты-жөнің</label>
  <input id="name" name="name" autocomplete="name">
  <label for="phone">Телефон</label>
  <input id="phone" name="phone" type="tel" autocomplete="tel">
  <label for="count">Неше көшет әкелесің</label>
  <input id="count" name="count" type="number" min="1" max="10">
  <button type="button">Жазылу</button>
</form>
=== tests
- Әр атау өз өрісімен бір қатарда @w360 :: { const l = $$(".signup label"), f = $$(".signup input"); const bad = l.find((e, i) => rect(e).right > rect(f[i]).left + 1 || rect(e).bottom < rect(f[i]).top || rect(e).top > rect(f[i]).bottom); return !bad || `«${text(bad)}» атауы өз өрісінің сол жағында емес`; }
- Өрістер бір сызықтан басталып, шетке дейін жетеді @w360 :: const f = $$(".signup input").map((e) => rect(e)), box = rect($(".signup")); if (!f.every((x) => near(x.left, f[0].left))) return "Үш өрістің сол жақ шеті бір сызықта емес"; return f.every((x) => near(x.right, box.right)) || `Өріс форманың оң жақ шетінен ${Math.round(box.right - f[0].right)} пиксель қашық`
- Бірінші баған ең ұзын атаудай, арасы 12 пиксель @w900 :: const r = document.createRange(); r.selectNodeContents($$(".signup label")[2]); const g = Math.round(rect($("#count")).left - r.getBoundingClientRect().right); return near(g, 12, 1.5) || `«Неше көшет әкелесің» мәтінінен өріске дейін ${g} пиксель`
- Қатарлардың арасы 10 пиксель @w360 :: const f = $$(".signup input").map((e) => rect(e)); const g = [f[1].top - f[0].bottom, f[2].top - f[1].bottom].map(Math.round); return g.every((v) => near(v, 10, 1.5)) || `Өрістердің арасы қазір ${g.join(", ")} пиксель`
- Атау өрістің ортасымен тураланған @w900 :: const at = (e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return (b.top + b.bottom) / 2; }; const d = $$(".signup label").map((e, i) => { const b = rect($$(".signup input")[i]); return Math.round(at(e) - (b.top + b.bottom) / 2); }); return d.every((v) => near(v, 0, 2)) || `Атаудың ортасы өрістің ортасынан ${Math.abs(d[0])} пиксель ауытқып тұр`
- Тақырып пен батырма өз орнында @w900 :: { const h = rect($(".signup h2")), b = rect($(".signup button")), f = $$(".signup input").map((e) => rect(e)); if (h.bottom > f[0].top + 1) return "Тақырып форманың үстінде жеке қатарда тұруы керек"; if (b.top < f[2].bottom) return "Батырма соңғы өрістің астында тұруы керек"; if (!near(b.left, f[0].left)) return "Батырма өрістермен бір сызықтан басталуы керек"; return b.width < 200 || `Батырма ${Math.round(b.width)} пиксельге созылып кетті`; }
=== hints
- Атау мен өріс HTML-де кезектесіп тұр. Екі баған жасасаң, автоматты орналасу оларды жұптап береді. Қалғаны - енін дұрыс таңдау.
- «Мазмұны қанша сұраса, сонша» деген баған - `auto`, «қалғанының бәрі» - `1fr`. Тақырыпқа бүкіл қатар, батырмаға екінші баған керек.
- `.signup` ішіне `display: grid; grid-template-columns: auto 1fr; gap: 10px 12px; align-items: center;` жаз. Тақырыпқа `grid-column: 1 / -1;`, батырмаға `grid-column: 2; justify-self: start;` қос.
=== after
`justify-self` - ұяшықтың ішінде көлденең туралау. Тор элементті ұяшықтың бүкіл еніне созады, `start` оған өз енін қайтарды. Ертең формаға ұзынырақ атау қосылса, бірінші баған өзі кеңейеді.
:::

:::task radio
@ level: 2
@ type: fix
@ title: Картасы бұзылған бет
=== text
Ауыл радиосының беті бұзылып, барлық бөлік бір бұрышқа үйіліп қалды. Қате `style.css` файлында, ол біреу ғана емес. HTML-ге тиме.

Жоба мынадай болуы керек:

- ең жоғарыда `header`, ең төменде `footer`, екеуі де бүкіл енін алады;
- ортасында екі баған: сол жақта `nav`, оның дәл астында `aside`, оң жақта `main`;
- `main` екі қатарды алып, `nav` басталған жерден `aside` біткен жерге дейін созылады;
- сол жақ бағанның ені 110 пиксель, аралықтар 8 пиксель.
=== start style.css
.page {
  display: grid;
  grid-template-columns: 110px 1fr;
  grid-template-areas:
    "head head"
    "menu main"
    "news"
    "foot foot";
  gap: 8px;
}

header { grid-area: head; }
nav { grid-area: menu; }
aside { grid-area: aside; }
main { grid-area: main; }
footer { grid-area: foot; }

.page > * {
  padding: 12px;
  background: #e3ecdf;
}
=== ref style.css
.page {
  display: grid;
  grid-template-columns: 110px 1fr;
  grid-template-areas:
    "head head"
    "menu main"
    "news main"
    "foot foot";
  gap: 8px;
}

header { grid-area: head; }
nav { grid-area: menu; }
aside { grid-area: news; }
main { grid-area: main; }
footer { grid-area: foot; }

.page > * {
  padding: 12px;
  background: #e3ecdf;
}
=== ro index.html
<div class="page">
  <header>Қаратау FM</header>
  <nav><a href="#live">Эфир</a><br><a href="#songs">Әндер</a></nav>
  <main>
    <h1>Бүгінгі эфир</h1>
    <p>08:00. Таңғы жаңалық</p>
    <p>12:00. Тыңдарман сұраған ән</p>
    <p>18:00. Ауыл мектебінен репортаж</p>
  </main>
  <aside>Ертең 10:00-де тікелей эфир</aside>
  <footer>Редакция: Орталық көше, 7</footer>
</div>
=== tests
- Жоғарғы жолақ ең үстінде, бүкіл енін алады @w360 :: const h = rect($("header")), p = rect($(".page")); if (!(near(h.top, p.top) && near(h.left, p.left) && near(h.right, p.right))) return "header әлі өз орнында емес. Картаның әр жолындағы атауларды санап шық"; return ["nav", "main", "aside", "footer"].every((s) => rect($(s)).top >= h.bottom - 1) || "Басқа бөліктер header астында тұруы керек"
- Мәзір сол жақта, хабар оның дәл астында @w360 :: const n = rect($("nav")), a = rect($("aside")), p = rect($(".page")); if (!(near(n.left, p.left) && near(n.width, 110))) return `nav ені ${Math.round(n.width)} пиксель, ал сол жақ баған 110 пиксель болуы керек`; return (near(a.left, n.left) && near(a.width, 110) && near(a.top - n.bottom, 8, 1.5)) || "aside өз аймағын тапқан жоқ. Картадағы атау мен grid-area мәнін салыстыр"
- Негізгі бөлік оң жақта, екі қатарды алып тұр @w360 :: const m = rect($("main")), n = rect($("nav")), a = rect($("aside")), p = rect($(".page")); if (!(near(m.left - n.right, 8, 1.5) && near(m.right, p.right))) return "main екінші бағанда емес"; return (near(m.top, n.top) && near(m.bottom, a.bottom)) || "main мәзірмен бірге басталып, aside бөлігімен бірге бітуі керек"
- Төменгі жолақ ең астында, бүкіл енін алады @w360 :: const f = rect($("footer")), p = rect($(".page")), m = rect($("main")); return (near(f.left, p.left) && near(f.right, p.right) && near(f.top - m.bottom, 8, 1.5) && near(f.bottom, p.bottom)) || "footer соңғы қатарды түгел алуы керек"
- Кең экранда да сол жоба сақталады @w900 :: const n = rect($("nav")), m = rect($("main")), a = rect($("aside")); return (near(n.width, 110) && near(m.top, n.top) && near(m.bottom, a.bottom) && m.width > 600) || "900 пиксель экранда main қалған енін түгел алуы керек"
=== hints
- Бәрі бір бұрышқа үйілсе, браузер картаны түгел тастаған. Картаның төрт жолындағы атауларды сана.
- Үшінші жолда бір ғана атау бар. `main` екі қатарға созылуы керек болса, екінші атау қандай болады? Содан кейін әр `grid-area` мәнін картадан ізде.
- Үшінші жол `"news main"` болады, ал `aside` ережесі - `grid-area: news;`.
=== after
Екі қате екі түрлі көрінді. Картадағы олқылық бүкіл бетті бұзды, ал картада жоқ атау бір ғана бөлікті шетке лақтырды. Бәрі үйілсе, картаға қара, біреуі ғана адасса, соның `grid-area` мәніне қара.
:::

:::task gym
@ level: 3
@ title: Спорт залының бір күні
=== text
Спорт кешенінің кестесінде әр жаттығу өзі созылатын сағаттарды алып тұруы керек. Қазір бәрі бірінің астында бірі тұр. `.day` торын белгілеп, төрт жаттығуды орнына қой.

Тор:

- бірінші баған (сағаттар) 56 пиксель, екі зал қалған орынды тең бөледі, бағандардың арасы 8 пиксель;
- бірінші қатар (атаулар) 32 пиксель, одан кейін 10:00-ден 15:00-ге дейін басталатын алты сағат, әрқайсысы 44 пиксель, қатарлардың арасында бос орын жоқ.

Жаттығулар:

- `wrestling`: үлкен зал, 10:00-12:00;
- `futsal`: үлкен зал, 13:00-16:00;
- `tennis`: кіші зал, 11:00-14:00;
- `yoga`: кіші зал, 15:00-16:00.

Жаттығу басталу сағатының сызығынан аяқталу сағатының сызығына дейін жетеді, ені өз залының бағанына тең.
=== start style.css
.hour {
  grid-column: 1;
}
=== ref style.css
.day {
  display: grid;
  grid-template-columns: 56px 1fr 1fr;
  grid-template-rows: 32px repeat(6, 44px);
  gap: 0 8px;
}

.hour {
  grid-column: 1;
}

.wrestling { grid-column: 2; grid-row: 2 / 4; }
.futsal { grid-column: 2; grid-row: 5 / 8; }
.tennis { grid-column: 3; grid-row: 3 / 6; }
.yoga { grid-column: 3; grid-row: 7 / 8; }
=== ro look.css
.day { font-family: system-ui, sans-serif; font-size: 14px; }
.day > * { box-sizing: border-box; margin: 0; }
.hour { border-top: 1px solid #9aa5b1; }
.event { padding: 6px 8px; border-radius: 8px; color: #fff; background: #1f5f8b; }
.tennis, .yoga { background: #2f5d46; }
=== ro index.html
<section class="day">
  <strong>Сағат</strong>
  <strong class="big">Үлкен зал</strong>
  <strong class="small">Кіші зал</strong>
  <p class="hour">10:00</p>
  <p class="hour">11:00</p>
  <p class="hour">12:00</p>
  <p class="hour">13:00</p>
  <p class="hour">14:00</p>
  <p class="hour">15:00</p>
  <p class="event wrestling">Күрес</p>
  <p class="event futsal">Футзал</p>
  <p class="event tennis">Теннис</p>
  <p class="event yoga">Йога</p>
</section>
=== tests
- Үш баған: 56 пиксель және екі тең зал @w360 :: { const h = rect($(".hour")), a = rect($(".big")), b = rect($(".small")); if (!near(a.top, b.top) || b.left < a.right) return "Екі залдың атауы бірінші қатарда қатар тұруы керек"; if (!near(h.width, 56)) return `Сағаттар бағанының ені ${Math.round(h.width)} пиксель`; return (near(a.left - h.right, 8, 1.5) && near(b.left - a.right, 8, 1.5) && near(a.width, b.width, 1.5)) || `Залдардың ені ${Math.round(a.width)} және ${Math.round(b.width)} пиксель, арасы ${Math.round(b.left - a.right)} пиксель`; }
- Әр сағат 44 пиксель, ретімен @w360 :: const t = $$(".hour").map((e) => rect(e)), top = rect($(".day")).top; if (!near(t[0].top - top, 32)) return `10:00 белгісі ${Math.round(t[0].top - top)} пиксельден басталады, 32 болуы керек`; return t.every((x, i) => near(x.top - t[0].top, 44 * i) && near(x.height, 44)) || "Сағат белгілерінің биіктігі 44 пиксельден болып, бірінің астында бірі тұруы керек"
- Күрес 10:00-12:00, үлкен залда @w360 :: { const e = rect($(".wrestling")), z = rect($(".big")), h = $$(".hour").map((x) => rect(x)); if (!near(e.left, z.left) || !near(e.right, z.right)) return "Күрес үлкен залдың бағанында емес"; return (near(e.top, h[0].top) && near(e.bottom, h[2].top)) || "Күрес 10:00 сызығынан басталып, 12:00 сызығында бітуі керек"; }
- Футзал 13:00-16:00, үлкен залда @w360 :: { const e = rect($(".futsal")), z = rect($(".big")), h = $$(".hour").map((x) => rect(x)); if (!near(e.left, z.left) || !near(e.right, z.right)) return "Футзал үлкен залдың бағанында емес"; return (near(e.top, h[3].top) && near(e.bottom, h[5].bottom)) || "Футзал 13:00 сызығынан басталып, 16:00-де, яғни кестенің түбінде бітуі керек"; }
- Теннис 11:00-14:00, кіші залда @w360 :: { const e = rect($(".tennis")), z = rect($(".small")), h = $$(".hour").map((x) => rect(x)); if (!near(e.left, z.left) || !near(e.right, z.right)) return "Теннис кіші залдың бағанында емес"; return (near(e.top, h[1].top) && near(e.bottom, h[4].top)) || "Теннис 11:00 сызығынан басталып, 14:00 сызығында бітуі керек"; }
- Йога 15:00-16:00, кіші залда @w360 :: { const e = rect($(".yoga")), z = rect($(".small")), h = $$(".hour").map((x) => rect(x)); if (!near(e.left, z.left) || !near(e.right, z.right)) return "Йога кіші залдың бағанында емес"; return (near(e.top, h[5].top) && near(e.bottom, h[5].bottom)) || "Йога соңғы сағатты ғана алуы керек"; }
=== hints
- Алдымен тордың өзін құр: үш баған мен жеті қатар. Қатарлар `grid-template-rows` арқылы бағандар сияқты жазылады.
- Қағазға тік сызық салып, қатар сызықтарын нөмірле: 1 - атаулардың үсті, 2 - 10:00, 3 - 11:00. Сонда 16:00 қай нөмірге келеді?
- Қатарлар: `grid-template-rows: 32px repeat(6, 44px);`. Күрес: `.wrestling { grid-column: 2; grid-row: 2 / 4; }`. Қалған үшеуін осылай жаз, 16:00 - сегізінші сызық.
=== after
Сызықтың нөмірі сағаттан 8-ге кем екенін байқадың ба: 10:00 - екінші, 16:00 - сегізінші. Осы бір ережені кейін JavaScript-пен жазсаң, кез келген кестені деректен салып шыға аласың.
:::

:::task kumalaq
@ level: 3
@ title: Тоғызқұмалақ тақтасы
=== text
Тоғызқұмалақ тақтасында екі ойыншының тоғыз-тоғыздан отауы бар, ортасында екі қазан тұрады. HTML дайын: алдымен бірінші ойыншының отаулары, сосын екі қазан, соңында екінші ойыншының отаулары. Тақтаны сал:

- бірінші қатарда тоғыз `.otau`, екінші қатарда екі `.qazan`, үшінші қатарда қалған тоғыз `.otau`;
- отаулардың ені бірдей, екі қазан өз қатарын тең екіге бөледі;
- барлық аралық 4 пиксель, қатарлар тақтаның ішкі енін шетінен шетіне дейін толтырады;
- 360 пиксель экранда да, 900 пиксель экранда да осылай тұрады.
=== start style.css
.board {
  padding: 8px;
  border-radius: 12px;
  background: #6b4423;
}

.otau,
.qazan {
  display: block;
  padding: 16px 0;
  border-radius: 8px;
  text-align: center;
  background: #f0dcae;
}

.qazan {
  background: #d9b36c;
}
=== ref style.css
.board {
  display: grid;
  grid-template-columns: repeat(18, 1fr);
  gap: 4px;
  padding: 8px;
  border-radius: 12px;
  background: #6b4423;
}

.otau,
.qazan {
  display: block;
  padding: 16px 0;
  border-radius: 8px;
  text-align: center;
  background: #f0dcae;
}

.otau {
  grid-column: span 2;
}

.qazan {
  grid-column: span 9;
  background: #d9b36c;
}
=== ro index.html
<div class="board">
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="qazan">0</span>
  <span class="qazan">0</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
  <span class="otau">9</span>
</div>
=== tests
- Үш қатар: тоғыз отау, екі қазан, тоғыз отау @w360 :: { const all = $$(".board > *"), rows = []; all.forEach((e) => { const t = Math.round(rect(e).top); const r = rows.find((x) => near(x.t, t)); r ? r.n.push(e.className) : rows.push({ t, n: [e.className] }); }); const n = rows.map((r) => r.n.length); return (eq(n, [9, 2, 9]) && rows[1].n.every((c) => c.includes("qazan"))) || `Қазір қатарларда ${n.slice(0, 6).join(", ")} элементтен тұр, ал 9, 2, 9 болуы керек`; }
- Отаулардың ені бірдей @w360 :: const w = $$(".otau").map((e) => rect(e).width); return (w[0] > 20 && w[0] < 60 && w.every((v) => near(v, w[0], 1.2))) || `Бірінші отаудың ені ${Math.round(w[0])}, соңғысының ені ${Math.round(w[17])} пиксель`
- Екі қазан қатарды тең бөледі @w360 :: const q = $$(".qazan").map((e) => rect(e)); if (!near(q[0].top, q[1].top)) return "Екі қазан бір қатарда тұруы керек"; return near(q[0].width, q[1].width, 1.2) || `Қазандардың ені ${Math.round(q[0].width)} және ${Math.round(q[1].width)} пиксель`
- Қатарлар шетінен шетіне дейін толған @w360 :: const o = $$(".otau").map((e) => rect(e)), q = $$(".qazan").map((e) => rect(e)), b = rect($(".board")); return ([o[0].left, q[0].left, o[9].left].every((v) => near(v - b.left, 8, 1.5)) && [o[8].right, q[1].right, o[17].right].every((v) => near(b.right - v, 8, 1.5))) || "Үш қатардың да сол жақ пен оң жақ шеті тақтаның 8 пиксельдік шегінісіне тірелуі керек"
- Барлық аралық 4 пиксель @w360 :: const o = $$(".otau").map((e) => rect(e)), q = $$(".qazan").map((e) => rect(e)); if (!near(o[0].top, o[1].top) || q[0].top < o[0].bottom) return "Алдымен үш қатарды жина"; const g = [o[1].left - o[0].right, q[1].left - q[0].right, q[0].top - o[0].bottom, o[9].top - q[0].bottom]; return g.every((v) => near(v, 4, 1.2)) || `Аралықтар қазір ${g.map(Math.round).join(", ")} пиксель`
- Кең экранда да үш қатар сақталады @w900 :: const o = $$(".otau").map((e) => rect(e)), q = $$(".qazan").map((e) => rect(e)), b = rect($(".board")); return (near(o[0].top, o[8].top) && near(q[0].top, q[1].top) && near(o[9].top, o[17].top) && q[0].top > o[0].top && near(b.right - o[8].right, 8, 1.5) && near(q[0].width, q[1].width, 1.2)) || "900 пиксель экранда қатарлар бұзылды"
=== hints
- Бір қатарда тоғыз бөлік, келесісінде екеу. Екеуіне де ортақ тор керек, сондықтан баған саны тоғызға да, екіге де бөлінуі тиіс.
- Ондай ең кіші сан - 18. Сонда бір отау неше баған, бір қазан неше баған алады?
- `.board` ішіне `display: grid; grid-template-columns: repeat(18, 1fr); gap: 4px;`, отауға `grid-column: span 2;`, қазанға `grid-column: span 9;`.
=== after
18 - 9 бен 2 сандарының ең кіші ортақ еселігі, математика сабағындағы тақырып осында керек болды. Тордың бағаны көзге көрінетін бөлікпен бірдей болуы міндетті емес. Дизайнерлер 12 бағанды торды сондықтан жиі алады: 12 саны 2-ге, 3-ке, 4-ке және 6-ға бөлінеді.
:::

:::quiz
1. Тордың ені 540 пиксель, `gap: 20px`, бағандары `100px 1fr 1fr`. Екінші бағанның ені қанша?
a) 180 пиксель
b) 200 пиксель !
c) 220 пиксель
d) 270 пиксель
> 540 − 100 − 20 − 20 = 400, оны екі үлес тең бөледі. 220 шығады, егер екі аралықты ұмытсаң, 270 шығады, егер `100px` бағанын да есептен шығарсаң.
2. Торда төрт баған бар. Элемент соңғы екі бағанды алуы керек. Қайсысы дұрыс?
a) `grid-column: 3 / 5` !
b) `grid-column: 3 / 4`
c) `grid-column: 2 / 4`
d) `grid-column: 4 / -1`
> Үшінші баған үшінші сызықтан басталады, төртінші баған бесінші сызықта бітеді. `3 / 4` бағандардың нөмірі сияқты көрінгенімен, бір ғана бағанды береді.
3. Үш баған белгіленген, ал қатарлар туралы ештеңе жазылмаған. Ішінде жеті элемент бар. Не болады?
a) Жетеуі бір қатарға тұрып, бағандар тарылады
b) Алғашқы үшеуі ғана көрінеді
c) Тағы төрт баған қосылады
d) Үш қатар шығады, соңғысында бір элемент !
> Белгіленген баған саны өзгермейді, сыймаған элемент үшін браузер қатар қосады: 3 + 3 + 1. Мәзірдегі сияқты бір қатарға тарылу - Flexbox-тың мінезі.
4. `repeat(auto-fit, minmax(200px, 1fr))`, аралығы 20 пиксель, тордың ені 660 пиксель. Карточка он екі. Неше баған шығады?
a) 2
b) 4
c) 3 !
d) 12
> Үш бағанға 200 + 20 + 200 + 20 + 200 = 640 пиксель жетеді, төртіншісіне тағы 220 керек, ал қалғаны 20. Карточканың саны баған санына әсер етпейді, артығы келесі қатарға түседі.
5. Мына карталардың қайсысы жарамды?
```css
/* 1 */ grid-template-areas: "head head" "main";
/* 2 */ grid-template-areas: "head main" "main side";
/* 3 */ grid-template-areas: "head head" "main side";
/* 4 */ grid-template-areas: "head side" "main main" "side foot";
```
a) Біріншісі
b) Екіншісі
c) Төртіншісі
d) Үшіншісі !
> Біріншісінің екінші жолында атау кем. Екіншісінде `main` қиғаш тұр, төртіншісінде `side` екіге бөлініп кеткен, ал аймақ бүтін тіктөртбұрыш болуы керек.
6. Екі бағанға `1fr 1fr` берілген, бірақ біріншісінде ұзын сөз тұр, сол баған кеңірек шықты. Екі бағанның енін не теңестіреді?
a) `gap` мәнін 0 қылу
b) `minmax(0, 1fr)` жазу !
c) `auto auto` жазу
d) Екінші бағанға `2fr` беру
> `1fr` мазмұнының ең кіші енінен тарылмайды, `minmax(0, 1fr)` сол шекті алып тастайды. `auto` бағандары керісінше мазмұнға көбірек бағынады, ал `2fr` мәселені басқа сөзбен қайта туғызады.
7. Мәзірде ұзындығы әртүрлі бес сөз бар. Олар бір қатарда, арасы тең, әрқайсысы өз сөзіндей ғана орын алуы керек. Қайсысы ыңғайлы?
a) Flexbox, өйткені бір ғана бағыт бар және енін сөздің өзі шешеді !
b) Grid, өйткені `repeat(5, 1fr)` арасын тең қылады
c) Grid, өйткені мәзірдің бес бағаны бар
d) Flexbox, өйткені Grid-те `gap` жұмыс істемейді
> Мұнда бағандарды бірнеше қатарға ортақ қылудың керегі жоқ. `repeat(5, 1fr)` бағандарды теңестіреді де, қысқа сөздің жанында артық орын қалдырады. `gap` екеуінде де істейді.
8. HTML-де алдымен жарнама, сосын іздеу формасы жазылған. `grid-area` арқылы форма экранда бірінші тұр. `Tab` пернесі алдымен қайда апарады?
a) Формаға, өйткені ол жоғарыда көрінеді
b) Картада бірінші жазылған бөлікке
c) Жарнамадағы сілтемеге !
d) Браузер бөліктерді әліпби ретімен алады
> Фокус көрінетін орынмен емес, HTML ретімен жүреді. Форма маңызды болса, оны HTML-де де жарнаманың алдына қой.
:::
