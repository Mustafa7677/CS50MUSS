---
stage: css
title: Бейімделгіш бет
lead: Телефонда карточкалар бірінің астына бірі тізіледі, ноутбукте қатарға жиналады, ал HTML екеуіне бір. Осы сабақта бетті тар экраннан бастап құрып, кеңейген сайын бейімдейсің, сосын бүйірге шығып тұрған элементті тауып түзетесің.
time: 75
goals:
- Телефонға негізгі стильді, кең экранға қосымшасын медиа сұраумен жазу
- Ауысу нүктесін мазмұнға қарап таңдау
- Қаріп пен енді `clamp()` және `min()` арқылы икемді ету
- Бетті бүйірге жылжытып тұрған элементті тауып түзету
- Карточканы экранға емес, өзі тұрған қорапқа бейімдеу
terms:
- бейімделгіш дизайн | responsive design | Бетті тар экранда да, кең экранда да ыңғайлы тұратын етіп құру.
- медиа сұрау | media query | Шарты бар CSS блогы: ішіндегі ережелер экран сол шартқа сай келгенде ғана күшіне енеді.
- алдымен телефон | mobile first | Негізгі стильді тар экранға арнап жазып, кең экранға керегін кейін қосу тәсілі.
- ауысу нүктесі | breakpoint | Беттің орналасуы өзгеретін экран ені.
- қабырғалар қатынасы | aspect ratio | Қорап енінің биіктігіне қатынасы, мысалы 16/9 не 1/1.
- басу аумағы | touch target | Саусақ тигенде сілтеме не батырма жұмыс істейтін алаң.
- контейнер сұрауы | container query | Экранның емес, элемент тұрған қораптың еніне қарайтын шарт.
recap:
- Негізгі стиль тар экранға жазылады, кең экранға керегі `@media (min-width: …)` ішінде қосылады.
- Медиа сұрау селекторға салмақ қоспайды, сондықтан ол негізгі ережеден төмен тұрады.
- Ауысу нүктесін құрылғы емес, мазмұн айтады. Көрініс қай енде бұзыла бастаса, нүкте сол жерде.
- `min()` екі мәннің кішісін алады, `clamp()` мәнді екі шектің арасында ұстайды.
- Суретке `max-width: 100%` пен `height: auto` бірге жазылады, кең кесте өз қорабының ішінде жылжиды.
- Саусақпен басылатын элементтің биіктігі 44 пиксельден кем болмағаны ыңғайлы.
- `@container` экранға емес, `container-type` берілген сыртқы қораптың еніне қарайды.
---
## Бір HTML, екі көрініс {#two-views}

Төменде бір ғана бет тұр. Нәтиженің енін «Телефон» мен «Компьютер» арасында ауыстырып, карточкалардың орнына қара.

:::live paths
@ height: 500
@ note: `560px` орнына `900px` жазып, «Планшет» енін тексер. Сосын баған санын 3-тен 2-ге түсір.
=== index.html
<h1>Шатқалдағы үш соқпақ</h1>
<div class="paths">
  <article><h2>Сарқырама</h2><p>4 км, оңай</p></article>
  <article><h2>Көл жағасы</h2><p>6 км, орташа</p></article>
  <article><h2>Қарлы жота</h2><p>11 км, қиын</p></article>
</div>
=== style.css
.paths {
  display: grid;
  gap: 12px;
}

@media (min-width: 560px) {
  .paths { grid-template-columns: repeat(3, 1fr); }
}
=== look.css
/* Түс пен қаріп: орналасуға әсері жоқ */
body { margin: 16px; font-family: system-ui, sans-serif; }

article {
  padding: 4px 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #2f6b4f, #1d4d5c);
  color: white;
}
:::

Тар экранда карточкалар бірінің астына бірі тізілді, кеңінде үшеуі қатарға жиналды. HTML өзгерген жоқ, айырманы `@media` блогы жасап тұр. Оны **медиа сұрау** (media query) дейді: жақшада шарт тұрады, ал ішіндегі ережелер шарт орындалғанда ғана күшіне енеді.

`(min-width: 560px)` деген шарт «көру аймағының ені кемінде 560 пиксель» дегенді білдіреді. Терезені созсаң, браузер шартты өзі қайта тексереді, бетті жаңартудың керегі жоқ. Бетті осылай кез келген енге ыңғайлап құруды **бейімделгіш дизайн** (responsive design) дейді.

| Шарт | Қашан орындалады |
|---|---|
| `(min-width: 560px)` | ені 560 пиксель не одан кең |
| `(width >= 560px)` | дәл сол шарт, басқаша жазылуы |
| `(width < 560px)` | ені 560 пиксельден тар |
| `(orientation: landscape)` | экранның ені биіктігінен үлкен |

:::warn
Компьютердің тар терезесінде бәрі дұрыс, ал нағыз телефонда бет ұсақ болып, кең экрандағыдай ашылады. Көбіне `<head>` ішінде `<meta name="viewport" content="width=device-width, initial-scale=1">` жолы ұмытылып қалады. Онсыз телефон өз енін 360 емес, шамамен 980 пиксель деп алады да, кең экранның стилін қолданады.
:::

## Алдымен телефон {#mobile-first}

Негізгі стильді қай экранға жазған дұрыс? Тар экранда блоктар онсыз да бірінің астына бірі түседі, яғни көп нәрсе дайын тұр. Сондықтан `@media` сыртында телефонға керегін жазып, кеңірек экранға керегін блок ішінде қосасың. Бұл тәсілді **алдымен телефон** (mobile first) дейді.

```css
/* Кең экраннан бастадық: телефонға келгенде жазғанымызды бұзамыз */
.menu { display: flex; }
@media (max-width: 559px) {
  .menu { display: block; }
}

/* Телефоннан бастадық: кең экранға керегін ғана қосамыз */
@media (min-width: 560px) {
  .menu { display: flex; }
}
```

Нәтижесі бірдей, бірақ екінші нұсқада ештеңе кері қайтарылмайды. Мына бетте медиа сұрау екеу.

:::live pool
@ height: 450
@ note: Енін үш рет ауыстыр: әр шарт көрініске не қосты? Енді 1100 пиксельден бастап күндерді төрт баған қылатын үшінші блок жаз.
=== index.html
<h1>Бассейн кестесі</h1>
<div class="page">
  <ul class="days">
    <li>Дүйсенбі, 16:00</li>
    <li>Сәрсенбі, 16:00</li>
    <li>Жұма, 18:00</li>
    <li>Сенбі, 10:00</li>
  </ul>
  <aside>Өзіңмен орамал мен қалпақ ала кел.</aside>
</div>
=== style.css
.page, .days {
  display: grid;
  gap: 12px;
}

@media (min-width: 480px) {
  .days { grid-template-columns: 1fr 1fr; }
}

@media (min-width: 860px) {
  .page { grid-template-columns: 3fr 1fr; }
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.days { margin: 0; padding: 0; list-style: none; }
li { padding: 20px 12px; border-radius: 10px; background: #dbeafe; }
aside { padding: 12px; border-left: 4px solid #1d4ed8; }
:::

860 пиксельден кең экранда екі шарт та орындалады. Екінші блок біріншісін алмастырмайды, соның үстіне қосылады: күндер екі баған күйінде қалады, ал ескертпе олардың қасына шығады.

:::predict order
@ w: 700
@ q: Экранның ені 700 пиксель. Карточкалар неше баған болып тұрады?
@ height: 190
=== index.html
<div class="buses">
  <p>12-автобус</p>
  <p>37-автобус</p>
  <p>79-автобус</p>
</div>
=== style.css
@media (min-width: 500px) {
  .buses { grid-template-columns: repeat(3, 1fr); }
}

.buses {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}
=== look.css
p { margin: 0; padding: 16px; background: #fde68a; }
=== options
* Үш баған: 700 саны 500-ден үлкен
*! Бір баған: негізгі ереже төменде тұр
* Екі баған: үшінші карточка сыймайды
* Тор мүлде құрылмайды: ережелер қайшы
=== why
Медиа сұрау ереже қосады, бірақ селектордың салмағын өзгертпейді. Екі жерде де `.buses` тұр, салмағы тең, сондықтан [каскад](week-8.html) бойынша кейін жазылғаны жеңеді. Блокты негізгі ережеден төмен түсірсең, үш баған шығады.
:::

Сондықтан реті тұрақты: алдымен негізгі ереже, төменірек медиа сұраулар, кіші саннан үлкеніне қарай.

## Ауысу нүктесін мазмұн айтады {#points}

Беттің орналасуы өзгеретін ен - **ауысу нүктесі** (breakpoint). Оны телефон моделіне қарап таңдама: модель жыл сайын жаңарады, ал компьютерде терезенің ені кез келген сан бола алады. Бетті ең тар күйінен баяу кеңейт те, көрініс бұзыла бастаған жерді тап. Белгілері мынадай:

- абзацтың жолы 75 таңбадан асып, көз келесі жолды іздеп қалады;
- карточка жалпайып, ішінде бос орын көбейеді;
- бірінің астында бірі тұрған сілтемелер бір қатарға еркін сыяды.

:::do
1. Бетіңді Chrome, Edge не Firefox браузерінде ашып, `F12` бас. Сосын `Ctrl + Shift + M` бассаң, бет телефон жақтауына кіреді.
2. Енін 320 қылып, бетті бүйірге жылжытып көр. Жылжымауы керек.
3. Жақтаудың шетінен ұстап, баяу кеңейт. Көрініс бұзылған жердегі санды жазып ал: ауысу нүктесі - сол.
:::

320 саны кездейсоқ емес. Ені 1280 пиксель экранда бетті 400%-ға үлкейткен адамға да дәл осынша орын қалады. Демек, тар көрініс телефонға ғана емес, ірілетіп оқитын адамға да керек.

## Нүктесіз икемділік: min() және clamp() {#fluid}

Екі нүктенің арасында өлшемдер сол күйі тұрады. Қаріп пен шегініс экранмен бірге баяу өссе, көбіне медиа сұраудың керегі болмайды.

:::live fluid
@ height: 160
@ note: Енін ауыстырып, тақырып пен шеттегі бос орынға қара. `4vw` орнына `8vw` жаз: қаріп жоғарғы шегіне ертерек жетеді.
=== index.html
<main class="wrap">
  <h1>Күзгі жәрмеңке</h1>
  <p>Алма, бал және қолдан тоқылған бұйым сенбіде, сағат 10:00-ден бастап сатылады.</p>
</main>
=== style.css
.wrap {
  width: min(100% - 2rem, 40rem);
  margin: 0 auto;
}

h1 {
  font-size: clamp(2rem, 1rem + 4vw, 3.5rem);
  line-height: 1.1;
}
=== look.css
body {
  margin: 0;
  background: #fdf3e1;
  color: #4a2c0a;
  font-family: system-ui, sans-serif;
}
:::

`min()` екі мәннің кішісін таңдайды. Телефонда `40rem` сыймайды, сондықтан қораптың ені «бүкіл ен, екі шетінен `1rem`-нен кем» болады. Кең экранда `40rem` кішірек, қорап одан әрі созылмайды.

`clamp(ең кіші, қалаған, ең үлкен)` мәнді екі шектің арасында ұстайды. Ортадағы мән экранмен бірге өседі:

| Экран ені | `1rem + 4vw` | Тақырыптың қарпі |
|---|---|---|
| 320 | 28,8 | 32, төменгі шек |
| 600 | 40 | 40 |
| 1280 | 67,2 | 56, жоғарғы шек |

Ортаға `4vw` ғана жазса болмай ма? Бетті үлкейткенде `rem` ірілейді, ал `vw` бұрынғы күйінде қалады. `1rem` қосылғандықтан, мәтін үлкейтіп оқитын адамға да өседі.

:::predict limit
@ w: 700
@ q: Экранның ені 700 пиксель. Қызыл жолақ қай белгіге дейін жетеді?
@ height: 120
=== index.html
<div class="bar"></div>
<div class="mark" style="width: 120px">120</div>
<div class="mark" style="width: 240px">240</div>
<div class="mark" style="width: 350px">350</div>
=== style.css
.bar { width: clamp(120px, 50vw, 240px); }
=== look.css
body { margin: 0; font-family: system-ui, sans-serif; }
.bar { height: 28px; background: #b91c1c; }

.mark {
  box-sizing: border-box;
  padding: 4px 6px;
  border-right: 3px solid #1f2937;
  text-align: right;
}
=== options
* 120, себебі ол бірінші тұр
* 350, себебі 700-дің жартысы сонша
*! 240, себебі жоғарғы шектен аспайды
* 700, себебі `50vw` экранға байланған
=== why
`50vw` - 350 пиксель, бірақ жоғарғы шек 240, сондықтан жолақ сол жерде тоқтайды. Экран 480 пиксельден тар болса, жолақ `50vw`-ға тең болады, ал 240-тан тар экранда 120-дан қысқармайды.
:::

[Grid сабағындағы](week-12.html) `repeat(auto-fit, minmax(…))` да осы топқа жатады: баған санын медиа сұраусыз браузердің өзі таңдайды.

## Сурет, ұзын сөз және саусақ {#content}

Телефонда бет бүйірге жылжып тұрса, бір элемент экраннан кең. Мына беттен соны тап.

:::live wide
@ w: 360
@ note: `style.css` басына `* { outline: 1px solid red; }` деп жаз: шеттен шығып тұрған қорап бірден көрінеді. Сосын `width` орнына `max-width` қой.
=== index.html
<h1>Аула футболы</h1>
<p class="ad">Сенбідегі финалға бәрің келіңдер, жеңген команда кубок алады.</p>
<p>Ойын 11:00-де басталады.</p>
=== style.css
.ad {
  width: 560px;
  padding: 16px;
  background: #dcfce7;
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
:::

Кінәлі көбіне үшеудің бірі: пиксельмен бекітілген ен, үлкен сурет не үзілмейтін ұзын сөз. Әрқайсысының өз емі бар:

```css
img { max-width: 100%; height: auto; }   /* сурет қорабынан аспайды */
p { overflow-wrap: anywhere; }           /* сыймаған ұзын сөз бөлінеді */
.scroll { overflow-x: auto; }            /* кең кесте өз ішінде жылжиды */
```

:::warn
`body { overflow-x: hidden; }` деп жазсаң, бет жылжымай қалады, бірақ мазмұн жөнделмейді: экраннан шығып тұрған бөлік енді мүлде оқылмайды. Себебін тауып түзет.
:::

Келесі мысалда сурет өз орнына толығып тұр, ал сілтеме саусаққа ыңғайлы.

:::live photo
@ height: 350
@ note: `16 / 9` орнына `1 / 1` жаз. Сосын `object-fit` жолын өшір: сурет неге қысылып қалды?
=== index.html
<article>
  <img src="tau.svg" alt="Қарлы шыңдар мен көл" width="800" height="600">
  <h2>Тау көліне сапар</h2>
  <a href="#join">Орын алу</a>
</article>
=== style.css
img {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}

a {
  display: inline-block;
  padding: 13px 24px;
}
=== look.css
article { max-width: 420px; font-family: system-ui, sans-serif; }
img { border-radius: 12px; }
a { border-radius: 10px; background: #1d4ed8; color: white; }
=== tau.svg
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"
  viewBox="0 0 800 600" preserveAspectRatio="none">
  <rect width="800" height="600" fill="#bfe3f5"/>
  <circle cx="640" cy="110" r="48" fill="#ffd166"/>
  <path d="M0 400 190 150 330 330 470 100 800 420V600H0z" fill="#5f7591"/>
  <path d="M190 150 128 232 176 214 204 244 262 243z" fill="#fff"/>
  <path d="M470 100 390 231 438 206 478 246 512 196 572 199z" fill="#fff"/>
  <path d="M0 400h800v60H0z" fill="#4d8f5b"/>
  <path d="M0 450h800v150H0z" fill="#2a7f9e"/>
</svg>
:::

`aspect-ratio` қораптың пішінін береді: ені белгілі болса, биіктігін браузер есептейді. Ен мен биіктіктің осындай байланысын **қабырғалар қатынасы** (aspect ratio) дейді. `object-fit: cover` суретті созбайды, артық шетін қиып толтырады.

Сілтеменің саусақ тиетін бөлігі - **басу аумағы** (touch target). Қолжетімділік нұсқаулығы (WCAG) кемінде 24×24 пиксельді талап етеді, ал саусаққа ыңғайлысы 44 пиксельден басталады. Аумақты `padding` үлкейтеді, қаріпті өсірудің керегі жоқ.

## Экранға емес, қорапқа қарайтын шарт {#container}

Медиа сұрау экранды ғана көреді. Бір карточка беттің кең бөлігінде де, тар бүйірінде де тұрса, экран екеуіне ортақ, ал орны екі түрлі.

:::live cards
@ w: 900
@ note: `320px` орнына `150px` жазсаң, тар бағандағы карточка да жатады. Сосын `container-type` жолын өшіріп көр.
=== index.html
<div class="page">
  <main>
    <article><b>Дала әні</b><span>Концерт, 19:00</span><span>1200 теңге</span></article>
  </main>
  <aside>
    <article><b>Ай сәулесі</b><span>Спектакль, 18:00</span><span>1500 теңге</span></article>
  </aside>
</div>
=== style.css
main, aside { container-type: inline-size; }

article {
  display: grid;
  gap: 6px;
}

@container (min-width: 320px) {
  article { grid-template-columns: 2fr 2fr 1fr; }
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.page { display: grid; gap: 16px; }
article { padding: 16px; border-radius: 12px; background: #ede9fe; }

@media (min-width: 640px) {
  .page { grid-template-columns: 3fr 1fr; }
}
:::

`container-type: inline-size` деген жол «осы қораптың енін өлшеуге болады» дейді. `@container` карточкадан сыртқа қарай жүріп, сондай ең жақын қорапты табады да, шартты соның енімен тексереді. Бұл - **контейнер сұрауы** (container query).

:::predict self
@ w: 700
@ q: Қораптың ені 668 пиксель. Оның фоны қандай түсті болады?
@ height: 120
=== index.html
<div class="box">Кітапхана 9:00-де ашылады</div>
=== style.css
.box {
  container-type: inline-size;
  background: lightgray;
}

@container (min-width: 300px) {
  .box { background: gold; }
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.box { padding: 24px; }
=== options
*! Сұр: қорап өз еніне қарап өзгере алмайды
* Алтын түсті: 668 саны 300-ден үлкен
* Фоны болмайды: екі ереже бірін-бірі жояды
* Жартысы сұр, жартысы алтын түсті
=== why
Контейнер ішіндегілерді ғана өзгертеді, өзін емес. `.box` өзіне емес, сыртқы контейнерге қарайды, ал ондай қорап жоқ. Өзгеретін бөлікті бөлек элементке салып, соның сыртын контейнер қылу керек.
:::

:::deep қашан қайсысы керек
Беттің жалпы сұлбасын медиа сұрау басқарады: бүйірлік баған қашан қасына шығады, мәзір қашан қатарға жиналады. Ал әр жерде қайталанатын бөлікке, мысалы тауар не ойын карточкасына, контейнер сұрауы ыңғайлы: оны қай жерге салсаң да, орнына өзі бейімделеді.

Тағы бір пайдалы шарт бар: `@media (hover: hover)`. Ол тінтуірі не тачпады бар құрылғыда ғана орындалады. Телефонда «үстіне апару» деген жоқ, сондықтан маңызды мәліметті `:hover` артына жасыруға болмайды.
:::

:::task tram
@ level: 1
@ title: Трамвай кестесі
=== text
5-трамвайдың уақыттары телефонда екі баған болып тұр, оған тиіспе. Кеңірек экранға екі медиа сұрау қос:

- ені 600 пиксельден бастап - үш баған;
- ені 1000 пиксельден бастап - алты баған, яғни бәрі бір қатарда.
=== start index.html
<h1>5-трамвай, «Мектеп» аялдамасы</h1>
<ul class="times">
  <li>7:10</li>
  <li>7:25</li>
  <li>7:40</li>
  <li>7:55</li>
  <li>8:10</li>
  <li>8:25</li>
</ul>
=== start style.css
.times {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

/* Медиа сұрауларды осы жолдың астына жаз */
=== ro look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.times { margin: 0; padding: 0; list-style: none; }
li { padding: 14px; border-radius: 8px; background: #fde68a; text-align: center; }
=== ref style.css
.times {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

@media (min-width: 600px) {
  .times { grid-template-columns: repeat(3, 1fr); }
}

@media (min-width: 1000px) {
  .times { grid-template-columns: repeat(6, 1fr); }
}
=== tests
- Телефонда бұрынғыдай екі баған @w360 :: { const n = new Set($$(".times li").map((x) => Math.round(rect(x).left))).size; return n === 2 || `Ені 360 пиксель экранда ${n} баған тұр, екеу болуы керек`; }
- 599 пиксельде әлі екі баған @w599 :: { const n = new Set($$(".times li").map((x) => Math.round(rect(x).left))).size; return n === 2 || `Ені 599 пиксель экранда ${n} баған тұр. Шарт 600-ден басталуы керек`; }
- 600 пиксельден бастап үш баған @w600 :: { const n = new Set($$(".times li").map((x) => Math.round(rect(x).left))).size; return n === 3 || `Ені 600 пиксель экранда ${n} баған тұр, үшеу болуы керек`; }
- 999 пиксельде әлі үш баған @w999 :: { const n = new Set($$(".times li").map((x) => Math.round(rect(x).left))).size; return n === 3 || `Ені 999 пиксель экранда ${n} баған тұр, үшеу болуы керек`; }
- 1000 пиксельден бастап бәрі бір қатарда @w1000 :: { const n = new Set($$(".times li").map((x) => Math.round(rect(x).top))).size; return n === 1 || `Ені 1000 пиксель экранда уақыттар ${n} қатарға бөлініп тұр, біреу болуы керек`; }
=== hints
- Соқпақтар туралы мысалды қара. Онда да бір ереже `@media` ішінде қайта жазылған.
- Екі блок керек, екеуінің ішінде де `.times` үшін `grid-template-columns` қана өзгереді. Кіші саны бар блок жоғары тұрсын.
- Бірінші блок мынадай: `@media (min-width: 600px) { .times { grid-template-columns: repeat(3, 1fr); } }`.
=== after
Медиа сұрауда баған санын ғана жаздың, ал `display: grid` пен `gap` негізгі ережеден келді. Блок ішінде тек өзгеретін қасиет тұрады.
:::

:::task camp
@ level: 1
@ type: fix
@ title: Экранға сыймаған сурет
=== text
Лагерь туралы бет телефонда бүйірге жылжып кетеді: сурет экраннан кең. CSS-ті түзет.

- Тар экранда сурет абзацпен бірдей енге дейін кішірейсін, пішіні созылмасын.
- Кең экранда өз өлшемінен (800×600) үлкеймесін.
=== ro index.html
<h1>Көл жағасындағы лагерь</h1>
<img src="tau.svg" alt="Көл мен қарлы шыңдар" width="800" height="600">
<p>Маусым төрт рет ашылады, әрқайсысы он күн. Шатыр мен ұйықтайтын қапты лагерь береді.</p>
=== start style.css
body {
  margin: 16px;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

img { border-radius: 12px; }
=== ro tau.svg
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"
  viewBox="0 0 800 600" preserveAspectRatio="none">
  <rect width="800" height="600" fill="#bfe3f5"/>
  <circle cx="640" cy="110" r="48" fill="#ffd166"/>
  <path d="M0 400 190 150 330 330 470 100 800 420V600H0z" fill="#5f7591"/>
  <path d="M190 150 128 232 176 214 204 244 262 243z" fill="#fff"/>
  <path d="M470 100 390 231 438 206 478 246 512 196 572 199z" fill="#fff"/>
  <path d="M0 400h800v60H0z" fill="#4d8f5b"/>
  <path d="M0 450h800v150H0z" fill="#2a7f9e"/>
</svg>
=== ref style.css
body {
  margin: 16px;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

img {
  max-width: 100%;
  height: auto;
  border-radius: 12px;
}
=== tests
- Телефонда сурет абзацтан кең емес @w360 :: { const a = rect($("img")).width, b = rect($("p")).width; return a <= b + 1 || `Суреттің ені ${Math.round(a)}, ал абзацтікі ${Math.round(b)} пиксель`; }
- Сурет бүкіл енді толтырады @w360 :: rect($("img")).width >= 320 || `Суреттің ені ${Math.round(rect($("img")).width)} пиксель: абзацпен бірдей болуы керек`
- Пішіні сақталған @w360 :: { const r = rect($("img")); return near(r.width / r.height, 4 / 3, 0.03) || `Ені ${Math.round(r.width)}, биіктігі ${Math.round(r.height)}: сурет созылып кетті. Биіктікті браузерге есептет`; }
- Бет бүйірге жылжымайды @w360 :: document.documentElement.scrollWidth <= 360 || `Мазмұнның ені ${document.documentElement.scrollWidth} пиксель, экран 360`
- Кең экранда сурет өз өлшемінде қалады @w1200 :: { const r = rect($("img")); return (near(r.width, 800, 1) && near(r.height, 600, 1)) || `Суреттің өлшемі ${Math.round(r.width)}×${Math.round(r.height)}, 800×600 болуы керек`; }
=== hints
- HTML-дегі `width` пен `height` суретке нақты өлшем беріп тұр. CSS соларға шек қоя алады.
- Енін `max-width` шектейді. `width: 100%` жазсаң, кең экранда сурет 800-ден асып созылады.
- Екі қасиет бірге керек: `max-width: 100%; height: auto;`.
=== after
`width` пен `height` атрибуттарын өшірудің керегі жоқ. Сурет жүктелмей тұрып-ақ браузер оның пішінін біледі, сондықтан кейін мәтін секірмейді.
:::

:::task menu
@ level: 2
@ title: Кітапхана мәзірі
=== text
Кітапхана бетінің басында атауы мен үш сілтеме тұр. Екі көрініс жаса.

Телефонда:

- сілтемелер бірінің астында бірі тұрады, әрқайсысы `<nav>` енін толық алады;
- әр сілтеменің биіктігі кемінде 44 пиксель.

Ені 720 пиксельден бастап:

- атауы сол жақта, `<nav>` оң жақ шетте, екеуі бір қатарда;
- үш сілтеме де бір қатарда, биіктігі бұрынғыдай кемінде 44 пиксель.
=== start index.html
<header>
  <p class="name">Аудандық кітапхана</p>
  <nav>
    <a href="#new">Жаңа кітаптар</a>
    <a href="#hall">Оқу залы</a>
    <a href="#hours">Жұмыс уақыты</a>
  </nav>
</header>
=== start style.css
/* Алдымен телефонның көрінісі */


/* Сосын кең экранның медиа сұрауы */
=== ro look.css
body { margin: 0; font-family: system-ui, sans-serif; }
header { padding: 8px 16px; background: #1e3a5f; color: white; }
.name { margin: 8px 0; font-weight: 700; }
nav a { color: white; }
=== ref style.css
nav a {
  display: block;
  padding: 12px 0;
}

@media (min-width: 720px) {
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  nav {
    display: flex;
    gap: 24px;
  }
}
=== tests
- Телефонда сілтемелер бірінің астында бірі @w360 :: { const r = $$("nav a").map(rect); return (r[1].top >= r[0].bottom - 1 && r[2].top >= r[1].bottom - 1) || "Сілтемелер әлі қатар тұр"; }
- Телефонда әр сілтеме `<nav>` енін толық алады @w360 :: { const n = rect($("nav")).width, bad = $$("nav a").find((a) => rect(a).width < n - 1); return !bad || `«${text(bad)}» сілтемесінің ені ${Math.round(rect(bad).width)}, ал <nav> ені ${Math.round(n)} пиксель`; }
- Телефонда басу аумағы жеткілікті @w360 :: { const bad = $$("nav a").find((a) => rect(a).height < 44); return !bad || `«${text(bad)}» сілтемесінің биіктігі ${Math.round(rect(bad).height)} пиксель, кемінде 44 керек`; }
- 720 пиксельден бастап сілтемелер бір қатарда @w720 :: { const r = $$("nav a").map(rect); return (near(r[0].top, r[1].top, 2) && near(r[1].top, r[2].top, 2) && r[0].right <= r[1].left + 1 && r[1].right <= r[2].left + 1) || "Үш сілтеме бір қатарда тұруы керек"; }
- Атауы сол жақта, мәзір оң жақ шетте @w900 :: { const a = rect($(".name")), n = rect($("nav")), h = rect($("header")); if (n.left < a.right) return "Мәзір атаудың оң жағында тұруы керек"; if (a.bottom <= n.top || n.bottom <= a.top) return "Атау мен мәзір бір қатарда емес"; return h.right - rect($$("nav a")[2]).right <= 48 || "Мәзір оң жақ шетке тірелуі керек"; }
- Кең экранда да басу аумағы жеткілікті @w900 :: { const bad = $$("nav a").find((a) => rect(a).height < 44); return !bad || `«${text(bad)}» сілтемесінің биіктігі ${Math.round(rect(bad).height)} пиксель, кемінде 44 керек`; }
=== hints
- Алдымен телефонды бітір. Сілтеме - жол ішіндегі элемент, сондықтан ол блок болмайынша енін толтырмайды.
- Биіктікті `padding` береді: мәтін шамамен 20 пиксель, оған үстінен және астынан 12-ден қосылса, 44 шығады. Кең экранда `header` де, `nav` да `display: flex` болады.
- Кең экран бөлігі: `@media (min-width: 720px) { header { display: flex; justify-content: space-between; } nav { display: flex; } }`.
=== after
Телефондағы ұзын сілтеме артық сән емес: бас бармақ экранның кез келген жеріне тигенде жұмыс істейді. Басу аумағын екі көріністе де `padding` ұстап тұр.
:::

:::task forecast
@ level: 2
@ type: fix
@ title: Кең экранға көнбеген болжам
=== text
Дәурен үш күндік ауа райы бетін жазды. 640 пиксельден бастап күндер үш баған болуы керек еді, бірақ кең экранда да бірінің астында бірі тұр. Ал нағыз телефонда бет ұсақ болып ашылады.

Үш қате бар: біреуі HTML-де, екеуі CSS-те. Тауып түзет. Телефонда бір баған болып қалсын.
=== start index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <title>Үш күндік болжам</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Үш күндік болжам</h1>
  <div class="days">
    <section><h2>Жұма</h2><p>−6°, қар</p></section>
    <section><h2>Сенбі</h2><p>−11°, ашық</p></section>
    <section><h2>Жексенбі</h2><p>−3°, бұлтты</p></section>
  </div>
</body>
</html>
=== start style.css
body {
  margin: 16px;
  font-family: system-ui, sans-serif;
}

section {
  padding: 4px 16px;
  border-radius: 12px;
  background: #e0f2fe;
}

@media (min-width: 640) {
  .days { grid-template-columns: repeat(3, 1fr); }
}

.days {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Үш күндік болжам</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Үш күндік болжам</h1>
  <div class="days">
    <section><h2>Жұма</h2><p>−6°, қар</p></section>
    <section><h2>Сенбі</h2><p>−11°, ашық</p></section>
    <section><h2>Жексенбі</h2><p>−3°, бұлтты</p></section>
  </div>
</body>
</html>
=== ref style.css
body {
  margin: 16px;
  font-family: system-ui, sans-serif;
}

section {
  padding: 4px 16px;
  border-radius: 12px;
  background: #e0f2fe;
}

.days {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

@media (min-width: 640px) {
  .days { grid-template-columns: repeat(3, 1fr); }
}
=== tests
- `<head>` ішінде `viewport` жолы бар :: (/<meta\s[^>]*name\s*=\s*["']?viewport/i.test(src("index.html")) && /width\s*=\s*device-width/i.test(src("index.html"))) || "Телефон өз енін дұрыс айтуы үшін <head> ішіне viewport жолы керек: <meta name=…>"
- Телефонда бір баған @w360 :: { const n = new Set($$(".days section").map((x) => Math.round(rect(x).left))).size; return n === 1 || `Ені 360 пиксель экранда ${n} баған тұр, біреу болуы керек`; }
- 639 пиксельде әлі бір баған @w639 :: { const n = new Set($$(".days section").map((x) => Math.round(rect(x).left))).size; return n === 1 || `Ені 639 пиксель экранда ${n} баған тұр: шарт 640-тан басталуы керек`; }
- 640 пиксельден бастап үш баған @w640 :: new Set($$(".days section").map((x) => Math.round(rect(x).left))).size === 3 || "Ені 640 пиксель экранда күндер қатарға жиналған жоқ. Шарттың өлшем бірлігін, сосын ережелердің ретін қара"
- Кең экранда үш күн бір қатарда @w1100 :: { const n = new Set($$(".days section").map((x) => Math.round(rect(x).top))).size; return n === 1 || `Ені 1100 пиксель экранда күндер ${n} қатарға бөлініп тұр`; }
=== hints
- Бірінші қате көрініп тұрған жоқ, ол `<head>` ішінде жетіспейді. Сабақтың басындағы «Жиі қатені» қара.
- `640` деген шарттың өлшем бірлігі бар ма? Оны түзеткен соң да көрініс өзгермесе, екі `.days` ережесінің қайсысы төмен тұрғанына қара.
- Шарт `(min-width: 640px)` болады, ал бүкіл `@media` блогы `.days` үшін жазылған негізгі ереженің астына көшеді.
=== after
Өлшем бірлігі жоқ шартты браузер түсінбейді де, блокты үнсіз өткізіп жібереді. Екі қате қатар тұрғанда біреуін түзету көріністі өзгертпейді, сондықтан дұрыс қадамды кері қайтарып тастау оңай.
:::

:::task poster
@ level: 2
@ title: Медиа сұраусыз афиша
=== text
Күй кешінің афишасы бар. Осы тапсырмада `@media` қолданба, икемділікті `min()` мен `clamp()` берсін.

- `.poster` қорабы: тар экранда екі шетінен `1rem` (16 пиксель) орын қалсын, кең экранда ені `45rem`-нен (720 пиксель) аспасын және ортада тұрсын.
- `.poster` ішіндегі шегініс (`padding`): ең кішісі `1rem`, ең үлкені `3rem`, арасында `5vw`.
- `<h1>` қарпі: ең кішісі `1.75rem` (28 пиксель), ең үлкені `3.5rem` (56 пиксель), арасында `1rem + 3vw`.
=== start index.html
<article class="poster">
  <h1>Домбыра кеші</h1>
  <p>Мектептің он оқушысы алты күй орындайды.</p>
  <p>28 қаңтар, 17:00, акт залы</p>
</article>
=== start style.css
.poster {

}

h1 {
  line-height: 1.1;
}
=== ro look.css
body { margin: 0; font-family: system-ui, sans-serif; }
.poster { box-sizing: border-box; background: #7c2d12; color: #ffedd5; }
=== ref style.css
.poster {
  width: min(100% - 2rem, 45rem);
  margin: 0 auto;
  padding: clamp(1rem, 5vw, 3rem);
}

h1 {
  font-size: clamp(1.75rem, 1rem + 3vw, 3.5rem);
  line-height: 1.1;
}
=== tests
- Телефонда екі шетінен 16 пиксельден қалады @w360 :: { const r = rect($(".poster")); return (near(r.left, 16, 1) && near(r.right, 344, 1)) || `Сол жағында ${Math.round(r.left)}, оң жағында ${Math.round(360 - r.right)} пиксель қалып тұр, екеуі де 16 болуы керек`; }
- Кең экранда ені 720 пиксель, ортада тұр @w1400 :: { const r = rect($(".poster")); return (near(r.width, 720, 1) && near(r.left, 1400 - r.right, 2)) || `Ені ${Math.round(r.width)} пиксель, сол жағында ${Math.round(r.left)}, оң жағында ${Math.round(1400 - r.right)} пиксель бар`; }
- Ішкі шегініс `5vw`-мен өседі @w600 :: near(parseFloat(css($(".poster"), "paddingLeft")), 30, 1) || `Ені 600 пиксель экранда шегініс ${css($(".poster"), "paddingLeft")}, 5vw = 30px болуы керек`
- Ішкі шегіністің шектері 16 және 48 пиксель @w1400 :: near(parseFloat(css($(".poster"), "paddingLeft")), 48, 1) || `Ені 1400 пиксель экранда шегініс ${css($(".poster"), "paddingLeft")}, 48px болуы керек`
- Тақырыптың төменгі шегі 28 пиксель @w320 :: near(parseFloat(css($("h1"), "fontSize")), 28, 0.5) || `Ені 320 пиксель экранда қаріп ${css($("h1"), "fontSize")}, 28px болуы керек`
- Ортаңғы экранда қаріп `1rem + 3vw` @w800 :: near(parseFloat(css($("h1"), "fontSize")), 40, 0.5) || `Ені 800 пиксель экранда қаріп ${css($("h1"), "fontSize")}, 16 + 24 = 40px болуы керек`
- Тақырыптың жоғарғы шегі 56 пиксель @w1400 :: near(parseFloat(css($("h1"), "fontSize")), 56, 0.5) || `Ені 1400 пиксель экранда қаріп ${css($("h1"), "fontSize")}, 56px болуы керек`
- `@media` қолданылмаған :: !uses(/@media/) || "Бұл тапсырма медиа сұраусыз шешіледі"
=== hints
- Үш талаптың үшеуінде де шек бар. Қорапқа бір ғана шек қойылған, оған `min()` жетеді, қалған екеуіне `clamp()` керек.
- `clamp()` ішіндегі рет: ең кіші, қалаған, ең үлкен. `calc()` жазудың керегі жоқ, `1rem + 3vw` деп бірден жазасың. Плюстің екі жағында бос орын тұрсын.
- Қораптың ені: `width: min(100% - 2rem, 45rem);`, ортаға `margin: 0 auto;` қояды.
=== after
Үш жол бүкіл енді қамтыды: 320-да да, 1400-де де афиша жинақы. Медиа сұрау орналасу өзгергенде керек, ал өлшемнің баяу өсуіне `clamp()` жетеді.
:::

:::task match
@ level: 2
@ title: Бір карточка, екі орын
=== text
Сынып волейболының карточкасы беттің негізгі бөлігінде де, бүйіріндегі тар бағанда да тұр. Әр карточка `.slot` қорабының ішінде. Карточка экранға емес, `.slot` еніне қарасын:

- `.slot` ені 400 пиксельден кем болса, қазіргідей: үш жазу бірінің астында бірі;
- 400 пиксель не одан кең болса, үш жазу бір қатарда: бірінші команда, есеп, екінші команда.

Медиа сұрау қоспа, контейнер сұрауын қолдан.
=== start index.html
<div class="page">
  <main>
    <h1>Бүгінгі ойын</h1>
    <div class="slot">
      <article class="match">
        <p>9А сыныбы</p><p class="score">25:21</p><p>10Б сыныбы</p>
      </article>
    </div>
  </main>
  <aside>
    <h2>Кеше</h2>
    <div class="slot">
      <article class="match">
        <p>8В сыныбы</p><p class="score">19:25</p><p>9А сыныбы</p>
      </article>
    </div>
  </aside>
</div>
=== start style.css
/* .slot қорабының еніне қарайтын шартты осы жерге жаз */
=== ro look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.match { padding: 12px 20px; border-radius: 12px; background: #e0e7ff; text-align: center; }
.match p { margin: 4px 0; }
.score { font-size: 2rem; font-weight: 700; }

@media (min-width: 800px) {
  .page { display: grid; grid-template-columns: 3fr 1fr; gap: 24px; }
}
=== ref style.css
.slot { container-type: inline-size; }

@container (min-width: 400px) {
  .match {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
}
=== tests
- Телефонда екі карточка да тік @w360 :: $$(".match").every((m) => { const r = [...m.querySelectorAll("p")].map(rect); return r[1].top >= r[0].bottom - 1 && r[2].top >= r[1].bottom - 1; }) || "Тар экранда жазулар бірінің астында бірі тұруы керек"
- Ені 700 пиксель экранда екеуі де жатық: екі қорап та кең @w700 :: $$(".match").every((m) => { const r = [...m.querySelectorAll("p")].map(rect); return r[0].right <= r[1].left + 1 && r[1].right <= r[2].left + 1; }) || "Мұнда екі .slot та 400 пиксельден кең, сондықтан екі карточка да қатарға жиналуы керек"
- Компьютерде негізгі бөліктегі карточка жатық @w1000 :: { const r = [...$("main .match").querySelectorAll("p")].map(rect); return (r[0].right <= r[1].left + 1 && r[1].right <= r[2].left + 1) || "Негізгі бөлікте команда, есеп, команда бір қатарда тұруы керек"; }
- Компьютерде тар бағандағы карточка тік @w1000 :: { const r = [...$("aside .match").querySelectorAll("p")].map(rect); return (r[1].top >= r[0].bottom - 1 && r[2].top >= r[1].bottom - 1) || "Тар бағандағы карточка тік қалуы керек: оның .slot қорабы 400 пиксельден тар"; }
- Карточка экранға емес, `.slot` еніне қарайды @w1000 :: { const s = $("main .slot"); const row = () => { const r = [...s.querySelectorAll("p")].map(rect); return r[0].right <= r[1].left + 1; }; s.style.width = "390px"; const a = row(); s.style.width = "410px"; const b = row(); s.style.width = ""; return (!a && b) || `Экран өзгермей, .slot ені 390 болғанда карточка ${a ? "жатық" : "тік"}, 410 болғанда ${b ? "жатық" : "тік"}. Тік, сосын жатық болуы керек`; }
=== hints
- Екі нәрсе керек: қай қораптың ені өлшенетінін айту және сол енге шарт жазу.
- `.slot` қорабына `container-type: inline-size` бер. Шарттың ішінде `.match` өзгереді: үш абзацты `display: flex` қатарға жинайды.
- Шарт мынадай басталады: `@container (min-width: 400px) { .match { display: flex; … } }`.
=== after
700 пиксельде екеуі де жатық, 1000 пиксельде біреуі тік: экран кеңейсе де, бүйірлік бағанның орны тарылды. Медиа сұраумен мұны әр орынға бөлек жазуға тура келер еді.
:::

:::task overflow
@ level: 3
@ type: fix
@ title: Бүйірге жылжитын дүкен
=== text
Ауыл дүкенінің беті ені 320 пиксель экранда бүйірге жылжиды. Бірнеше элемент экраннан кең. Бәрін тауып, `style.css` файлын түзет.

Ені 320 пиксель экранда:

- бет бүйірге жылжымайды: `.banner`, поштаның мекенжайы және `.goods` ішіндегі төрт тауар толық көрінеді;
- кесте қысылмайды: ені бұрынғыдай кемінде 520 пиксель, ол `.scroll` қорабының ішінде өзі жылжиды.

Ені 1000 пиксель экранда баннер бұрынғыдай 640 пиксель, төрт тауар бір қатарда қалады.
=== ro index.html
<p class="banner">Қысқы жеңілдік: жүн бұйымға 20%</p>
<p>Тапсырыс: tapsyrys.zhylybulaq.auyldukeni@poshta.example</p>
<div class="scroll">
  <table>
    <tr><th>Тауар</th><th>Бағасы</th><th>Жеңілдікпен</th><th>Қалғаны</th></tr>
    <tr><td>Жүн шұлық</td><td>2500 теңге</td><td>2000 теңге</td><td>14 жұп</td></tr>
    <tr><td>Тоқыма қолғап</td><td>3000 теңге</td><td>2400 теңге</td><td>6 жұп</td></tr>
  </table>
</div>
<div class="goods">
  <article>Жүн шұлық</article>
  <article>Қолғап</article>
  <article>Бөкебай</article>
  <article>Көрпеше</article>
</div>
=== start style.css
.banner {
  width: 640px;
  padding: 20px;
}

table {
  width: 100%;
  min-width: 520px;
}

.goods {
  display: flex;
  gap: 12px;
}

.goods article {
  flex: 1 0 130px;
}
=== ro look.css
* { box-sizing: border-box; }
body { margin: 16px; font-family: system-ui, sans-serif; }
.banner { background: #fee2e2; }
.goods { margin-top: 16px; }
.goods article { padding: 24px 8px; background: #fef3c7; text-align: center; }
table { border-collapse: collapse; }
th, td { padding: 10px; border-bottom: 1px solid #94a3b8; text-align: left; }
=== ref style.css
p { overflow-wrap: anywhere; }

.banner {
  max-width: 640px;
  padding: 20px;
}

.scroll { overflow-x: auto; }

table {
  width: 100%;
  min-width: 520px;
}

.goods {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.goods article {
  flex: 1 0 130px;
}
=== tests
- Бет бүйірге жылжымайды @w320 :: document.documentElement.scrollWidth <= 320 || `Мазмұнның ені ${document.documentElement.scrollWidth} пиксель, ал экран 320. Элементтерге outline қойып, қайсысы шығып тұрғанын тап`
- Баннер экранға сыяды @w320 :: rect($(".banner")).right <= 320 || `Баннердің оң жақ шеті ${Math.round(rect($(".banner")).right)} пиксельде`
- Поштаның мекенжайы толық көрінеді @w320 :: { const r = document.createRange(); r.selectNodeContents($$("p")[1]); const x = Math.round(r.getBoundingClientRect().right); return x <= 320 || `Мекенжай ${x} пиксельге дейін созылып тұр: ұзын сөзді бөлуге рұқсат бер`; }
- Төрт тауар да көрінеді @w320 :: { const bad = $$(".goods article").find((a) => rect(a).right > 320 || rect(a).left < 0); return !bad || `«${text(bad)}» экраннан шығып тұр`; }
- Кесте қысылмаған, өз қорабының ішінде жылжиды @w320 :: { const t = rect($("table")).width, s = $(".scroll"), o = css(s, "overflowX"); if (t < 519) return `Кестенің ені ${Math.round(t)} пиксель, 520-дан кем болмауы керек`; if (rect(s).right > 320) return ".scroll қорабының өзі экраннан кең"; return o === "auto" || o === "scroll" || `.scroll қорабында overflow-x мәні ${o}: кесте жылжымайды`; }
- Кең экранда баннер бұрынғы енінде @w1000 :: near(rect($(".banner")).width, 640, 1) || `Баннердің ені ${Math.round(rect($(".banner")).width)}, 640 болуы керек`
- Кең экранда төрт тауар бір қатарда @w1000 :: { const n = new Set($$(".goods article").map((x) => Math.round(rect(x).top))).size; return n === 1 || `Ені 1000 пиксель экранда тауарлар ${n} қатарға бөлініп тұр`; }
=== hints
- Енін 320 қылып, `style.css` басына уақытша `* { outline: 1px solid red; }` қос. Экраннан шығып тұрған төрт жерді сана.
- Әр себептің емі сабақта бар: бекітілген енге `max-width`, ұзын сөзге `overflow-wrap`, кең кестеге жылжитын қорап, ал flex қатарына келесі жолға түсу рұқсаты керек.
- `.scroll { overflow-x: auto; }`, `.goods` ішіне `flex-wrap: wrap;`, `p { overflow-wrap: anywhere; }` және баннерде `width` орнына `max-width`.
=== after
Бір белгінің төрт себебі болды. Мұндайда біреуін түзеткен соң бет әлі жылжып тұрса, түзетуің қате деген сөз емес: келесісін ізде.
:::

:::task museum
@ level: 3
@ title: Ауыл мұражайының беті
=== text
Мұражайдың HTML-і дайын, ал стилі жоқтың қасы. Бейімделгіш бет құр, тәсілін өзің таңда: медиа сұрау, `clamp()`, `auto-fit` не бәрі бірге.

Кез келген енде:

- 320 пиксельден бастап бет бүйірге жылжымайды;
- `<nav>` ішіндегі сілтемелердің биіктігі кемінде 44 пиксель;
- `.wrap` ені 1100 пиксельден аспайды және ортада тұрады, ал телефонда мазмұнның екі шетінен кемінде 12 пиксель орын қалады.

Телефонда:

- `<main>`, одан кейін `<aside>`: бірінің астында бірі;
- `.items` ішіндегі жәдігерлер бір баған.

Кең экранда:

- 800 пиксельден бастап `<main>` пен `<aside>` қатар тұрады, `<main>` кемінде екі есе кең;
- 1200 пиксельде жәдігерлер кемінде екі баған болады.

`<h1>` қарпі 320 пиксельде 28-34 пиксель, 1200 пиксельде 44-60 пиксель болсын.
=== start index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ауыл мұражайы</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="wrap">
    <nav>
      <a href="#items">Жәдігерлер</a>
      <a href="#hours">Жұмыс уақыты</a>
    </nav>
    <div class="layout">
      <main>
        <h1>Әжемнің сандығы</h1>
        <p>Ауыл тұрғындары әкелген заттардан жиналған көрме.</p>
        <div class="items" id="items">
          <article><h2>Кебеже</h2><p>Тамақ сақтайтын ағаш сандық.</p></article>
          <article><h2>Торсық</h2><p>Жолға қымыз құйып алатын тері ыдыс.</p></article>
          <article><h2>Ұршық</h2><p>Жүннен жіп иіретін құрал.</p></article>
          <article><h2>Күбі</h2><p>Қымыз пісетін биік ыдыс.</p></article>
        </div>
      </main>
      <aside id="hours">
        <h2>Жұмыс уақыты</h2>
        <p>Сейсенбіден сенбіге дейін, 10:00-17:00. Кіру тегін.</p>
      </aside>
    </div>
  </div>
</body>
</html>
=== start style.css
body {
  margin: 0;
  color: #3b2314;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

article, aside {
  padding: 12px 16px;
  border-radius: 12px;
  background: #f6e7d3;
}

/* Орналасуды осы жерден бастап жаз */
=== ref style.css
body {
  margin: 0;
  color: #3b2314;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

article, aside {
  padding: 12px 16px;
  border-radius: 12px;
  background: #f6e7d3;
}

.wrap {
  width: min(100% - 2rem, 1100px);
  margin: 0 auto;
}

nav {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

nav a {
  display: block;
  padding: 12px 0;
  color: #7c2d12;
}

h1 {
  font-size: clamp(1.8rem, 1rem + 3vw, 3.25rem);
  line-height: 1.15;
}

.layout, .items {
  display: grid;
  gap: 16px;
}

@media (min-width: 800px) {
  .layout {
    grid-template-columns: 3fr 1fr;
    align-items: start;
  }

  .items { grid-template-columns: 1fr 1fr; }
}
=== tests
- Ең тар экранда бет бүйірге жылжымайды @w320 :: document.documentElement.scrollWidth <= 320 || `Мазмұнның ені ${document.documentElement.scrollWidth} пиксель, экран 320`
- Телефонда екі шетінен орын қалады @w320 :: { const m = rect($("main")); return (m.left >= 12 && 320 - m.right >= 12) || `Мазмұнның сол жағында ${Math.round(m.left)}, оң жағында ${Math.round(320 - m.right)} пиксель қалған, кемінде 12 керек`; }
- Телефонда `<aside>` негізгі бөліктің астында @w360 :: rect($("aside")).top >= rect($("main")).bottom - 1 || "Тар экранда <aside> <main> астында тұруы керек"
- Телефонда жәдігерлер бір баған @w360 :: { const n = new Set($$(".items article").map((x) => Math.round(rect(x).left))).size; return n === 1 || `Ені 360 пиксель экранда жәдігерлер ${n} баған болып тұр`; }
- Сілтемелердің биіктігі жеткілікті @w360 :: { const bad = $$("nav a").find((a) => rect(a).height < 44); return !bad || `«${text(bad)}» сілтемесінің биіктігі ${Math.round(rect(bad).height)} пиксель, кемінде 44 керек`; }
- 800 пиксельде `<main>` пен `<aside>` қатар, `<main>` екі есе кең @w800 :: { const m = rect($("main")), a = rect($("aside")); if (m.bottom <= a.top || a.bottom <= m.top || (m.right > a.left + 1 && a.right > m.left + 1)) return "<main> пен <aside> қатар тұруы керек"; return m.width >= 2 * a.width - 1 || `<main> ені ${Math.round(m.width)}, <aside> ені ${Math.round(a.width)} пиксель`; }
- Кең экранда жәдігерлер кемінде екі баған @w1200 :: { const n = new Set($$(".items article").map((x) => Math.round(rect(x).left))).size; return n >= 2 || "Ені 1200 пиксель экранда жәдігерлер әлі бір баған"; }
- Кең экранда `.wrap` шектелген, ортада тұр @w1500 :: { const r = rect($(".wrap")); return (r.width <= 1101 && r.width >= 700 && near(r.left, 1500 - r.right, 3)) || `.wrap ені ${Math.round(r.width)}, сол жағында ${Math.round(r.left)}, оң жағында ${Math.round(1500 - r.right)} пиксель`; }
- Кең экранда да сілтемелердің биіктігі жеткілікті @w1200 :: $$("nav a").every((a) => rect(a).height >= 44) || "Кең экранда да сілтеменің биіктігі кемінде 44 пиксель болсын"
- Тақырып 320 пиксельде 28-34 пиксель @w320 :: { const f = parseFloat(css($("h1"), "fontSize")); return (f >= 27.9 && f <= 34.1) || `Ені 320 пиксель экранда <h1> қарпі ${f} пиксель`; }
- Тақырып 1200 пиксельде 44-60 пиксель @w1200 :: { const f = parseFloat(css($("h1"), "fontSize")); return (f >= 43.9 && f <= 60.1) || `Ені 1200 пиксель экранда <h1> қарпі ${f} пиксель`; }
=== hints
- Телефоннан баста: `.wrap`, сілтемелер, қаріп. 320 пиксельде бәрі дұрыс болған соң ғана медиа сұрауға көш.
- `.wrap` пен `<h1>` үшін афиша тапсырмасындағы `min()` мен `clamp()` жарайды. `.layout` пен `.items` - екі бөлек тор.
- 800 пиксельден бастап `.layout { display: grid; grid-template-columns: 3fr 1fr; }` керек. Ал `.items` үшін `repeat(auto-fit, minmax(…, 1fr))` жазсаң, медиа сұраудың керегі болмайды.
=== after
Бір талапты бірнеше жолмен орындауға болады, тексеру де кодтың қалай жазылғанына емес, өлшемге қарады. Енді бетті 320-дан 1500-ге дейін өзің баяу кеңейтіп көр: сан дұрыс болса да, көзге жайсыз жер табылуы мүмкін.
:::

:::quiz
1. Негізгі ережеде карточканың ені 100%. `(min-width: 600px)` ішінде 50%, одан төмен `(min-width: 1000px)` ішінде 25% тұр. Ені 800 пиксель экранда карточка қандай болады?
a) 100%, өйткені негізгі ереже бірінші жазылған
b) 50%, өйткені үлкен шарт әлі орындалмайды !
c) 25%, өйткені соңғы жазылған ереже жеңеді
d) 75%, өйткені екі ереже қосылады
> 800 саны 1000-нан кіші, сондықтан соңғы блок есепке кірмейді. Каскадта соңғысы жеңетіні рас, бірақ ол тек күшіне енген ережелердің арасында.

2. Ені 900 пиксель экранда `.list` қалай орналасады?
```css
@media (min-width: 700px) {
  .list { display: flex; }
}

.list { display: grid; }
```
a) Flex: экран 700-ден кең
b) Flex: шарты бар ереженің салмағы артық
c) Ешқайсысы: қайшы ережелер жойылады
d) Grid: ол ереже төменде тұр !
> Шарт орындалады, бірақ медиа сұрау селекторға салмақ қоспайды. Екі `.list` тең, сондықтан кейін жазылған `grid` жеңеді.

3. Бет компьютердің тар терезесінде дұрыс бейімделеді, ал нағыз телефонда ұсақ болып, кең экрандағыдай ашылады. Алдымен нені қарайсың?
a) `<head>` ішінде `viewport` жолы бар ма !
b) Медиа сұраудың саны жеткілікті ме
c) Суреттердің балама мәтіні толық па
d) Қаріптің өлшемі `rem` арқылы берілген бе
> Тар терезеде бейімделсе, медиа сұраулар дұрыс жазылған. Ал `viewport` жолы жоқ болса, телефон өзін 980 пиксельдей кең деп есептейді.

4. `font-size: clamp(16px, 4vw, 32px)`. Экран ені 1000 пиксель болса, қаріп қанша болады?
a) 16 пиксель
b) 40 пиксель
c) 32 пиксель !
d) 24 пиксель
> `4vw` мұнда 40 пиксель, бірақ `clamp()` оны жоғарғы шекке, 32-ге түсіреді. 40 шығуы үшін жоғарғы шек болмауы керек.

5. Ауысу нүктесін қай жерге қойған дұрыс?
a) Ең көп сатылған телефонның еніне
b) Мазмұн сыймай не бос қала бастаған енге !
c) 320-дан бастап әр 100 пиксель сайын
d) Планшет пен ноутбуктің дәл ортасына
> Нүктенің міндеті - бұзылған көріністі түзеу. Телефон моделіне байласаң, келесі жылы басқа енде бәрібір бұзылады.

6. Кітап карточкасы беттің кең бөлігінде жатық, дәл сол беттің тар бағанында тік тұруы керек. Қайсысы көмектеседі?
a) `@media (max-width: 400px)`
b) `aspect-ratio: 1 / 2`
c) `font-size: clamp(…)`
d) `@container (min-width: 400px)` !
> Екі карточка бір экранда тұр, сондықтан медиа сұрау екеуіне бірдей жауап береді. Ал контейнер сұрауы әрқайсысының өз қорабын өлшейді.

7. HTML-де суреттің `width="1200" height="800"` атрибуттары бар, CSS-те тек `max-width: 100%` жазылған. Ені 360 пиксель телефонда сурет қандай болады?
a) Пішіні сақталып, 360×240 болады
b) Өз өлшемінде қалып, экраннан шығады
c) Ені қысқарып, биіктігі 800 күйінде қалады !
d) Биіктігі 0 болып, көрінбей қалады
> `max-width` енді ғана шектейді, биіктік атрибуттағы 800 болып қала береді, сондықтан сурет созылып кетеді. `height: auto` қосылса ғана 360×240 шығады.

8. Мәтіннің қарпі `font-size: 2vw` деп қана берілген. Бұл кімге кедергі?
a) Бетті үлкейтіп оқитын адамға: мәтін ірілемейді !
b) Экран оқу құралы бар адамға: мәтін дауысталмайды
c) Интернеті баяу адамға: қаріп кеш жүктеледі
d) Ешкімге: `vw` кез келген экранға бейімделеді
> `vw` экранның еніне ғана байлаулы, сондықтан үлкейткіш оған әсер етпейді. Оның үстіне ені 360 пиксель телефонда қаріп 7 пиксельге түсіп кетеді.
:::
