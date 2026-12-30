---
stage: html
title: Сурет, дыбыс және видео
lead: Бетке сурет, дыбыс және субтитрі бар видео қосасың, қарапайым суретті тегтермен өзің саласың. Файл ашылмай қалса да, оқырман көрмесе не естімесе де, бетің түсінікті болып қала береді.
time: 85
goals:
- Суретті бетке қойып, оған пайдалы балама мәтін жазу
- Сурет кешіксе де, мәтіні орнынан секірмейтін бет жасау
- Фотоға, белгішеге және сызбаға сай формат таңдау
- SVG тегтерімен қарапайым сурет салу
- Дыбысқа ойнатқыш, видеоға субтитр қосу
terms:
- балама мәтін | alternative text | Сурет ашылмаса, оның орнына шығатын, экран оқу құралы дауыстап айтатын сөздер.
- беттің секіруі | layout shift | Кешігіп келген сурет төмендегі мәтінді итеріп, оқып отырған жерің жылжып кететін жағдай.
- кейінге қалдырып жүктеу | lazy loading | Сурет файлын оқырман соған жақындағанда ғана алу.
- растрлық сурет | raster image | Түсті нүктелерден құралған кескін, үлкейтсең бұлыңғырланады.
- векторлық сурет | vector image | Пішіндерден құралған кескін, кез келген өлшемде анық шығады.
- мәтіндік нұсқа | transcript | Дыбыс жазбасында не айтылып, не естілетінін түгел жазып шыққан мәтін.
- субтитр | captions | Видеодағы сөзді дәл уақытында экранға шығарып тұратын жазу.
recap:
- `<img>` тегінде `src`, `alt`, `width` және `height` болады. Безендіру үшін ғана тұрған суреттің `alt` мәні бос.
- `width` мен `height` суретке алдын ала орын босатады. Екеуінің қатынасы файлдыкімен бірдей болуы керек.
- Бірден көрінбейтін суретке `loading="lazy"` қойылады.
- Суреттің жазуы `<figure>` ішіндегі `<figcaption>` тегінде тұрады және `alt` мәнін қайталамайды.
- Фотоға JPEG, WebP не AVIF, скриншотқа PNG, белгіше мен сызбаға SVG алынады.
- SVG парағында санау сол жақ жоғарғы бұрыштан басталады, `y` төмен қарай өседі, кейін жазылған пішін үстінде тұрады.
- Дыбыс пен видеоға `controls` керек. Дыбысқа мәтіндік нұсқа, видеоға `<track>` арқылы субтитр қосылады.
---
## Бетке сурет қою {#image}

Төмендегі бет екі файлдан тұрады: `index.html` және `kiiz-ui.svg`. Сурет беттің ішінде сақталмайды, `<img>` тегі оның қай файлда екенін ғана айтады.

:::live yurt
@ note: `width` пен `height` мәнін екі есе кішірейтіп көр: 160 және 100. Сосын `alt` ішіндегі сөздерді өзгерт. Бетте ештеңе өзгерген жоқ, себебін төменнен оқы.
=== index.html
<h1>Жайлаудағы бір күн</h1>
<img src="kiiz-ui.svg" alt="Жасыл шалғында тұрған ақ киіз үй" width="320" height="200">
<p>Таңертең қойды өріске айдап, түске қарай киіз үйге қайттық.</p>
=== kiiz-ui.svg
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="skyblue"/>
  <circle cx="268" cy="42" r="20" fill="gold"/>
  <rect y="145" width="320" height="55" fill="yellowgreen"/>
  <path d="M80 102 Q105 62 160 52 Q215 62 240 102 Z" fill="white"/>
  <ellipse cx="160" cy="53" rx="20" ry="5" fill="saddlebrown"/>
  <rect x="80" y="102" width="160" height="56" fill="linen"/>
  <rect x="80" y="102" width="160" height="9" fill="firebrick"/>
  <rect x="142" y="111" width="36" height="47" fill="peru"/>
</svg>
:::

`<img>` тегінің жабатын жұбы жоқ. `src` ішінде суреттің жолы тұрады, ол сілтемедегі `href` сияқты жазылады. Сурет `suret` бумасында жатса, мәні `suret/kiiz-ui.svg` болар еді. `width` пен `height` - суреттің бетте алатын ені мен биіктігі, өлшемі пиксельмен.

`alt` ішінде **балама мәтін** (alternative text) тұр. Қазір ол көрінбейді, бірақ экран оқу құралы суретке жеткенде дәл осы сөздерді айтады. Ал сурет ашылмай қалса ше?

:::predict nofile
@ q: Суреттің файлы - `kiiz-ui.svg`, ал кодта оның бірінші әрпі бас әріппен жазылған. Бетте не көрінеді?
=== index.html
<h1>Жайлаудағы бір күн</h1>
<img src="Kiiz-ui.svg" alt="Жасыл шалғында тұрған ақ киіз үй">
<p>Таңертең қойды өріске айдадық.</p>
=== kiiz-ui.svg
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="skyblue"/>
  <circle cx="268" cy="42" r="20" fill="gold"/>
  <rect y="145" width="320" height="55" fill="yellowgreen"/>
  <path d="M80 102 Q105 62 160 52 Q215 62 240 102 Z" fill="white"/>
  <ellipse cx="160" cy="53" rx="20" ry="5" fill="saddlebrown"/>
  <rect x="80" y="102" width="160" height="56" fill="linen"/>
  <rect x="80" y="102" width="160" height="9" fill="firebrick"/>
  <rect x="142" y="111" width="36" height="47" fill="peru"/>
</svg>
=== options
* Киіз үйдің суреті: бас әріптің айырмасы жоқ
* Тақырып пен абзацтың арасында бос жер
*! Суреттің орнында «Жасыл шалғында тұрған ақ киіз үй» деген сөздер
* Ештеңе: кодында қатесі бар бет ашылмайды
=== why
Сервер `K` мен `k` әрпін екі бөлек таңба деп санайды, сондықтан файл табылмады. Браузер суреттің орнына `alt` ішіндегі сөздерді шығарды, енді оқырман ол жерде не болуы керек екенін біледі. `alt` болмаса, дәл осы орында сынған суреттің белгісі ғана тұрар еді.
:::

### Балама мәтінге не жазамыз {#alt}

Суретті досыңа телефонмен айтып бергендей жаз: осы бет үшін онда не маңызды? Бір суреттің `alt` мәні оның бетте не үшін тұрғанына байланысты.

| Сурет не үшін тұр | `alt` мәні |
|---|---|
| Жорық туралы жазбадағы фото | `alt="Қарлы асудан түсіп келе жатқан төрт адам"` |
| Басты бетке апаратын сілтеменің ішіндегі логотип | `alt="Мектептің басты беті"` |
| Бөлімдердің арасындағы өрнек | `alt=""` |

Үшінші жолдағы өрнек бетке мағына қоспайды, сондықтан мәні бос. Экран оқу құралы ондай суретті үндемей аттап өтеді. Ал `alt` мүлде жазылмаса, кей құрал файлдың атауын оқып береді, мысалы «IMG_20260314_1.jpg».

:::warn
`alt="сурет"` не `alt="IMG_1042.jpg"` деп жазу. Мұның сурет екенін экран оқу құралы онсыз да айтады, ал файлдың атауы ешкімге ештеңе түсіндірмейді. Не көрініп тұрғанын жаз.
:::

## Суретке орын босату {#size}

Мәтін бірден келеді, сурет кешігеді. Мына бетте біз суретті әдейі екі секундқа кешіктірдік. Ол - `bayau.js` файлының ісі, оның ішін әзірге оқымай-ақ қой.

:::live jump
@ height: 320
@ note: Қайта іске қосып, екі секунд күт: сурет келгенде мәтін төмен секіреді. Енді `<img>` тегіне `width="240" height="150"` қосып, тағы бір рет іске қос.
=== index.html
<h1>Жарқанат</h1>
<img src="jarqanat.svg" alt="Ай жарығында қанатын жайып ұшқан жарқанат">
<p>Жарқанат - нағыз ұша алатын жалғыз сүтқоректі.</p>
<p>Көбі қараңғыда өз даусының жаңғырығын тыңдап, жолын табады.</p>
<script src="bayau.js"></script>
=== jarqanat.svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="150" viewBox="0 0 240 150">
  <rect width="240" height="150" fill="midnightblue"/>
  <circle cx="178" cy="48" r="30" fill="khaki"/>
  <path d="M120 92 Q104 58 60 50 Q34 46 14 66 Q38 66 44 88 Q62 76 74 98 Q92 88 120 118
    Q148 88 166 98 Q178 76 196 88 Q202 66 226 66 Q206 46 180 50 Q136 58 120 92 Z" fill="black"/>
  <path d="M108 84 L104 62 L116 72 H124 L136 62 L132 84 Q120 100 108 84 Z" fill="black"/>
  <circle cx="115" cy="80" r="2.5" fill="white"/>
  <circle cx="125" cy="80" r="2.5" fill="white"/>
</svg>
=== bayau.js
// Баяу интернетті ойнайды: суреттер екі секунд кешігіп келеді
const bos = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/>";
for (const img of document.querySelectorAll("img")) {
  const file = img.getAttribute("src");
  img.setAttribute("src", bos);
  setTimeout(() => img.setAttribute("src", file), 2000);
}
:::

Файл келмей тұрғанда браузер суретке қанша орын керегін білмейді, сондықтан мәтінді жоғары қояды. Сурет келгенде бәрі төмен жылжиды. Оқырман дәл сол сәтте сілтемені басқалы тұрса, саусағы басқа жерге тиеді. Мұны **беттің секіруі** (layout shift) дейді. Тегте екі сан жазылса, орын алдын ала босатылады, мәтін қозғалмайды.

Сандарды файлдың өз өлшеміне қарап ал. Файлдың ені 1600, биіктігі 1000 пиксель болса, `width="320" height="200"` дұрыс: екеуі де бес есе кішірейді.

Беттің төменгі жағындағы суретке `loading="lazy"` атрибутын қос. Сонда браузер оның файлын оқырман соған жақындағанда ғана алады, мұны **кейінге қалдырып жүктеу** (lazy loading) дейді. Бет ашылғанда бірден көрінетін суретке мұны қойма: ол бекер кешігеді.

```html
<img src="suret/kesh.jpg" alt="Күн батқан дала" width="320" height="200" loading="lazy">
```

## Суреттің астындағы жазу {#caption}

Мұражайда заттың қасында шағын жазуы тұрады. Бетте ондай жұпты `<figure>` біріктіреді, жазудың өзі `<figcaption>` ішінде тұрады.

:::live museum-card
@ note: `<figcaption>` жолын `<img>` тегінің алдына көшір: жазу суреттің үстіне шығады, жұп бұзылмайды.
=== index.html
<h1>Аспаптар көрмесі</h1>
<figure>
  <img src="qobyz.svg" alt="Ысқышы көлденең тұрған екі ішекті аспап" width="160" height="240">
  <figcaption>Қылқобыз. Ішегіне де, ысқышына да жылқының қылы тартылады.</figcaption>
</figure>
<p>Көрме жексенбіге дейін ашық.</p>
=== qobyz.svg
<svg xmlns="http://www.w3.org/2000/svg" width="160" height="240" viewBox="0 0 160 240">
  <rect width="160" height="240" fill="cornsilk"/>
  <path d="M74 20 H86 V120 H74 Z" fill="sienna"/>
  <path d="M80 110 Q128 118 116 160 Q112 210 80 222 Q48 210 44 160 Q32 118 80 110 Z" fill="peru"/>
  <ellipse cx="80" cy="190" rx="22" ry="24" fill="wheat"/>
  <path d="M77 22 V205 M83 22 V205" stroke="black"/>
  <path d="M20 90 L140 178" stroke="saddlebrown" stroke-width="4"/>
</svg>
:::

`alt` пен жазу бірін-бірі қайталамайды. `alt` суретте не көрініп тұрғанын айтады. Жазу суретке қарап біле алмайтын нәрсені қосады: атын, неден жасалғанын, кім түсіргенін.

Сурет басқа адамдікі болса, авторын осы жерге жаз. Іздеу жүйесінен шыққан суреттің де иесі бар: не рұқсат сұра, не еркін лицензиясы бар суретті ал.

## Қай формат керек {#formats}

Бір киіз үй екі түрлі файлда сақталған. Екеуін де ені 320 пиксель қылып үлкейттік.

:::live zoom
@ note: Бірінші суретке `width="64" height="40"` жазып көр: өз өлшемінде ол анық. Сосын `width="320" height="80"` қыл: пропорциясы бұзылып, киіз үй жаншылып қалады.
=== index.html
<h2>Нүктелерден құралған сурет</h2>
<img alt="Киіз үй, шеттері бұлыңғыр" width="320" height="200" src="data:image/png;base64,
iVBORw0KGgoAAAANSUhEUgAAAEAAAAAoBAMAAAC84OHaAAAAMFBMVEWHzuuazTL68Ob////NhT+yIiL/1wCLRRO00ZOImZji
1TjRenrsx7+84/TfsIKKYkFMnV2EAAAAn0lEQVR42mNgGNSgqwG/fFtaGn4Vy9LSEvDJc6SlpWUQUpCFRXzmTPwmfC8vr8fn
Bl6d1/sOXYCwudKyMHzBawwGUBUduOThKnDK41JxGaHAFps8szESMMCiQBlZgRFeF2B3xWVUBZiu2I0GMBSEogEMBWfAYIuL
izeEhaFACQyeuLj4QVhDS4EgFKArgIkTr6ADDEAKICwMBbjACFEAAAZxfwScNPjXAAAAAElFTkSuQmCC">

<h2>Пішіндерден құралған сурет</h2>
<img alt="Сол киіз үй, шеттері анық" width="320" height="200" src="kiiz-ui.svg">
=== kiiz-ui.svg
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="skyblue"/>
  <circle cx="268" cy="42" r="20" fill="gold"/>
  <rect y="145" width="320" height="55" fill="yellowgreen"/>
  <path d="M80 102 Q105 62 160 52 Q215 62 240 102 Z" fill="white"/>
  <ellipse cx="160" cy="53" rx="20" ry="5" fill="saddlebrown"/>
  <rect x="80" y="102" width="160" height="56" fill="linen"/>
  <rect x="80" y="102" width="160" height="9" fill="firebrick"/>
  <rect x="142" y="111" width="36" height="47" fill="peru"/>
</svg>
:::

Бірінші файлда ені 64, биіктігі 40 нүкте ғана бар. Үлкейткенде жетпейтін нүктелерді браузер шамалап қосады, сондықтан шеттері бұлыңғыр. Мұндай суретті **растрлық сурет** (raster image) дейді, фотоның бәрі осындай. Екінші файлда нүкте жоқ, онда «мына жерде дөңгелек, мына жерде төртбұрыш» деген сипаттама жазылған. Бұл - **векторлық сурет** (vector image), ол әр өлшемге қайта сызылады.

Бірінші суреттің `src` мәніндегі ұзын жазу - PNG файлының өзі, тек әріптер мен сандарға айналдырылған. Құмсалғышқа мәтіндік файл ғана сыятындықтан осылай салдық. Өз сайтыңда бұл жерде файлдың жолы тұрады: `src="kiiz-ui.png"`.

| Формат | Неге қолайлы | Ерекшелігі |
|---|---|---|
| JPEG | фото | барлық құрылғы ашады, мөлдір фоны болмайды |
| PNG | скриншот, мөлдір фоны бар сурет | әр нүктені дәл сақтайды, фотода файлы ауыр |
| WebP | екеуінің де орнына | сапасы сондай, файлы көбіне жеңілірек |
| AVIF | фото | көбіне WebP файлынан да жеңіл, ескі құрылғы ашпауы мүмкін |
| SVG | белгіше, логотип, сызба | үлкейтсе де анық, фотоға жарамайды |

Кейде телефонға бір сурет, кең экранға басқасы керек болады. Ондайда нұсқалар `<picture>` ішіне жиналады. Браузер `<source>` тегтерін жоғарыдан төмен қарайды да, `media` шарты орындалған біріншісін алады. Біреуі де сай келмесе, `<img>` өз файлын көрсетеді. `(min-width: 600px)` шарты беттің ені 600 пиксель не одан кең болғанда орындалады.

:::predict phone
@ w: 360
@ q: Бет телефонда ашылды, ені - 360 пиксель. Алаңның қай сызбасы шығады?
=== index.html
<h1>Алаңның сызбасы</h1>
<picture>
  <source media="(min-width: 600px)" srcset="jatyq.svg">
  <img src="tik.svg" alt="Ортасында шеңбері бар футбол алаңы">
</picture>
=== jatyq.svg
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150" viewBox="0 0 300 150">
  <rect width="300" height="150" fill="forestgreen"/>
  <path d="M150 0 V150" stroke="white" stroke-width="3"/>
  <circle cx="150" cy="75" r="24" fill="none" stroke="white" stroke-width="3"/>
</svg>
=== tik.svg
<svg xmlns="http://www.w3.org/2000/svg" width="150" height="220" viewBox="0 0 150 220">
  <rect width="150" height="220" fill="forestgreen"/>
  <path d="M0 110 H150" stroke="white" stroke-width="3"/>
  <circle cx="75" cy="110" r="24" fill="none" stroke="white" stroke-width="3"/>
</svg>
=== options
* `jatyq.svg`: ол кодта бірінші тұр
*! `tik.svg`: шарт орындалмады, `<img>` өз файлын көрсетеді
* Екеуі бірінің астына бірі
* Ешқайсысы: телефонға сай `<source>` жоқ
=== why
360 саны 600-ден кіші, сондықтан `<source>` өткізіліп, кезек `<img>` тегіне келді. Кең экранда `jatyq.svg` ашылар еді, бірақ бәрібір бір ғана сурет көрінеді. `<img>` тегін жазбай кетуге болмайды: `alt` та, қосалқы файл да сонда тұр.
:::

:::deep бір сурет, бірнеше көлем
Телефонға ені 1600 пиксельдік фото жіберсең, интернет босқа жұмсалады. `srcset` ішінде бір суреттің бірнеше көшірмесін атайсың: `400w` - файлдың ені 400 пиксель дегені. `sizes` суреттің бетте қанша орын алатынын айтады, `100vw` - көру аймағының толық ені. Қай файлды алуды браузер экранға қарап өзі шешеді.

```html
<img src="tau-800.jpg" alt="Қарлы шың" width="800" height="500"
  srcset="tau-400.jpg 400w, tau-800.jpg 800w, tau-1600.jpg 1600w" sizes="100vw">
```

`<picture>` форматты таңдауға да көмектеседі. `type` ішіндегі форматты білмейтін браузер келесі нұсқаға өтеді:

```html
<picture>
  <source type="image/avif" srcset="tau.avif">
  <img src="tau.jpg" alt="Қарлы шың" width="800" height="500">
</picture>
```
:::

## Суретті тегпен салу {#svg}

SVG файлының іші де тегтерден тұрады. Оны бөлек файлға шығармай, тікелей беттің ішіне жазуға болады.

:::live sun
@ note: `<circle>` жолын `</svg>` тегінің дәл алдына көшір: күн таудың алдына шығады. Енді `cy` мәнін 20 қылсаң, ол жоғары көтеріледі.
=== index.html
<h1>Таң атқанда</h1>
<svg viewBox="0 0 200 120" width="300" height="180"
  role="img" aria-label="Екі таудың артынан шығып келе жатқан күн">
  <rect x="0" y="0" width="200" height="120" fill="lightskyblue" />
  <circle cx="120" cy="60" r="25" fill="gold" />
  <path d="M 0 120 L 70 30 L 140 120 Z" fill="slategray" />
  <path d="M 90 120 L 150 65 L 200 120 Z" fill="darkslategray" />
  <line x1="0" y1="117" x2="200" y2="117" stroke="seagreen" stroke-width="6" />
</svg>
:::

`viewBox="0 0 200 120"` сызатын парақты береді: ені 200, биіктігі 120 бірлік. `width` пен `height` сол парақтың бетте қанша орын алатынын айтады, мұнда бәрі бір жарым есе үлкейіп тұр. Санау парақтың сол жақ жоғарғы бұрышынан басталады: `x` оңға, `y` төмен қарай өседі.

| Тег | Не салады | Орны мен өлшемі |
|---|---|---|
| `<rect>` | төртбұрыш | `x`, `y` - сол жақ жоғарғы бұрышы, `width`, `height` |
| `<circle>` | дөңгелек | `cx`, `cy` - ортасы, `r` - радиусы |
| `<line>` | кесінді | `x1`, `y1` - басы, `x2`, `y2` - соңы |
| `<path>` | кез келген пішін | `d`: `M` қаламды апарады, `L` түзу сызады, `Z` басына қайтып жабады |
| `<text>` | сөз | `x`, `y` - бірінші әріптің астыңғы сол жағы |

`fill` пішіннің ішін бояйды, `stroke` сызығын жүргізеді, `stroke-width` сызықтың қалыңдығын береді. Пішіндер кодтағы ретімен салынады, кейінгісі алдыңғысын жауып тұрады.

Беттің ішіндегі `<svg>` тегінде `alt` болмайды. Оның орнына `role="img"` мұның бір сурет екенін, ал `aria-label` онда не барын экран оқу құралына айтады.

:::predict corner
@ q: Сұр шаршының қай жерінде қызыл түс көрінеді?
=== index.html
<svg viewBox="0 0 100 100" width="150" height="150" role="img" aria-label="Қызыл мен сұр">
  <rect x="0" y="0" width="100" height="100" fill="lightgray" />
  <circle cx="0" cy="0" r="50" fill="crimson" />
</svg>
=== options
* Дәл ортасында, толық дөңгелек
* Сол жақ төменгі бұрышында, дөңгелектің төрттен бірі
* Ешқайда: ортасы 0 болса, дөңгелек сызылмайды
*! Сол жақ жоғарғы бұрышында, дөңгелектің төрттен бірі
=== why
`cx` пен `cy` - дөңгелектің ортасы, ал 0 және 0 парақтың сол жақ жоғарғы бұрышын көрсетеді. Дөңгелектің қалған төрттен үші парақтан тыс қалды. Төменгі бұрышта тұруы үшін `cy="100"` керек еді: математикадағыдан бөлек, мұнда `y` төмен қарай өседі.
:::

:::warn
Пішіннің соңындағы `/>` белгісін ұмыту: `<circle cx="50" cy="50" r="20">`. SVG ішінде тег өздігінен жабылмайды, сондықтан келесі пішіндердің бәрі осы дөңгелектің ішінде қалып, бетте көрінбей кетеді.
:::

## Дыбыс пен видео {#av}

Дыбысқа `<audio>`, видеоға `<video>` тегі керек. Екеуі де файлдың өзін ойнатады, саған тек баптауларын айту қалады.

:::live string
@ note: Дыбысын тыңда. Сосын `controls` сөзін өшіріп көр: ойнатқыш та, дыбысты қосатын батырма да жоғалады.
=== index.html
<h1>Домбыраны күйге келтіру</h1>
<p>Үстіңгі ішек мына дыбыспен бірдей шығуы керек:</p>
<audio controls src="data:audio/mpeg;base64,
/+MYxAAMaALiIUEAAIWwAuP8ufUCAYP+UOeJz5cP8EAQBAEDPhiD5/KAhy/g+H/Lv6wff//wxygY//iAEHdCfBPnfJ/fvh+
z/+MYxAkO+bMAAYIoAOC1Fvhnov4tq2g7VtR+rb6mqHMurYlm7Y1paTueQpvcuR1uKxe1blSdq3Lp9LhH+tyv13iYl2l4fQ
YB/+MYxAgN8bNLGcc4Aqf0SPABAib+poBB36HAcAaR/wMJCMRNfzQcf2joPHf80FQ7/is3/Rf+OkPV////oXLdH26ypSP/Y
6Bv/+MYxAsPabcGWGvOwjVX9QRf9alhiC5pf1BRFBRv04+3/6Blf9ADW/xOMf7g5GW/x7/joI/Z6//R6vv9P/nvQjUBQAAL
Rf+d/+MYxAgPIgrFuGgaYCtRsCBDW39YsOO4Cu/9g5QQg8zMaDL1gtP+5kHG/+RSN/yI//Lv/MB4/8yb/nPo+7/q//66cGE
es0d4/+MYxAYOGbMCWGqOqiP/c4BuQ/zAAKKH9Qm4E8n/UJ4al1EpPQA5/2YRwBy/4nDv9gaHP/jb/iYmn3e3/3f9dSuhQo
hQBlfU/+MYxAgPQbbBuU1QAGSBfBOwyIfrNwHUpvrNwI8LYaN+ZgaReJAwMmQ6g6/8hBT/qI4amf1AdJf80Wf+UE75L//oF
tJwLSQp/+MYxAYOuWawAY1oAIhykqRIrk0dEsgnvWBKTtQxCPl51DSCwM2OUAvLTk4SyW1Me+dLNjms9qXrbQ1PnKaZ793S
VFIIilmk/+MYxAYMCMpEAckAAEiRR/iqhjS0fKUpeMZbFCKUMCILClDiIVCqYVAKTKiklZO+WPSoKhoqCtVMQU1FMy4xMDB
VVVVVVVVV"></audio>
<p>Жазбада үстіңгі ішек бір рет қағылады: жуан «ре» дыбысы.</p>
:::

`controls` ойнату батырмасын, уақыт жолағын және дыбыс деңгейін қосады. `src` ішінде тағы да файлдың өзі тұр, нағыз сайтта ол `src="re.mp3"` болады. Соңғы абзац - жазбаның **мәтіндік нұсқасы** (transcript). Ол естімейтін адамға да, құлаққабын үйде ұмытқан адамға да керек.

Видеода дәл сол қызметті **субтитр** (captions) атқарады. Ол бөлек файлға жазылады, пішімінің атауы - WebVTT.

:::live dawn
@ note: Видеоны қосып, экранның астыңғы жағындағы жазуды қара. Сосын `tang.vtt` ішіндегі бір сөйлемді өзгертіп, қайта қос.
=== index.html
<h1>Жайлаудағы таң</h1>
<video controls width="320" height="180">
  <source type="video/webm" src="data:video/webm;base64,
GkXfo49CgoR3ZWJtQoeBBEKFgQIYU4BnQ1sVSalmlirXsYMPQkBEiYRFu4AATYCBYVdBgWEWVK5rm66Z14EBc8WBAYOBAYaF
Vl9WUDnghrCBoLqBWhxTu2uOu4yzgQC3h/eBAfGCAE4fQ7Z1QwfngQCjQWCBAACAgkmDQgAJ8AWWFjgkHBi+AADwfp3GHxbz
Id4A3yPIaAAAeSH//7gY/jw8yAuGd0V7k4eM0FPfKlsQU1+z4YbU50quqErJnCpINYMsAGaA/kiQ5duV9tKHQW139+D563i4
lPzaGVhqSZgXu8/C0AOAdObv6NzddXs9T1/ozVHXSXA4XYWet9v/RnwOIPGlS/22GorvbzM98ocF+X+TlLOrSUEkqUV4CAwE
cnCtxlAK58huifeXtw2WNS5+2zms9Ob2RUfoP/oXJcbXctQQx134Pb2aKnmcQcAdt9+vW/iPyT4UGPSj9ipFHWIp8vsTxjiO
VhZqmzfVyUGJaCRNFPY/r344DCoI/0yrrpAkV44GlXIa7/ECNP3QnGG4K7UFJAlYh79c6kuxLbu6WDJO+rTzVZjqBQyibdO8
GWqB/diTWMKIziZhqxN/IZ2b+LJrV1X94P2XODZG85KwjhYAo/eBB9AAhgBAkpxMVgAAA3AAAHzqY/08AXJnlTt2W7Gur1BT
EBx+crwC7RPHe7OK3a6rgffB2sAx/4vewONpmLbFjY5V0aytgcYG9qwvZD1lDWHGc5A//4gn/mpR6xI9IzIPzZldSBv+hyFe
P///EE//+rPASSVIAKOtgQu4AIYAQJKcIFTgAANgAAAMUBDaas8fiF4/vUKY2HRGM9bfQ+W8GC5KgUcAo0CbgQ+gAIYAQJKc
QFYAAANwAAB9pIf0aPGboMBmhf8FdumY3MK3us2sKYkdO7BY/Jfzz8k6QMm6p5qjuDJCAroi3UldG3qP55S8EaRuaZg+Z33j
o9M/7qD6bwauCsiQ1pHrZ1fUMmI1tIeF/9b5UXDsNSpSwiVRqS0DM+3d7KWq5W75BgJORwV6pVP/5Q+jajwAC8qUudbwrLCM
twCj2YETiACGAECSnEBToAADYAAAc6Tx5kkv+Ltc0NM2dJ8isWSN3Kc9JfLUlsFhddANFb7Wa+0vU9F4K3xbM9TsyMOvRs0s
nY2Y3AGwz3DRfLQFBtchAfFbVaJA">
  <track kind="captions" src="tang.vtt" srclang="kk" label="Қазақша" default>
</video>
=== tang.vtt
WEBVTT

00:00.000 --> 00:02.000
Түн. Ауыл ұйықтап жатыр.

00:02.000 --> 00:04.000
Көкжиектен күн көрінді.

00:04.000 --> 00:06.000
Таң атты, қойды өріске шығаратын уақыт.
:::

`<source>` видеоның файлы мен форматын айтады. Бірнешеуін қатар жазсаң, браузер ойната алатын біріншісін алады. `<track>` субтитр файлын қосады: `srclang` - тілі, `label` - ойнатқыштың тізімінде көрінетін атауы, `default` болса, жазу бірден қосылып тұрады.

Субтитр файлы `WEBVTT` сөзінен басталады, әр жазудың алдында бос жол бар. Бірінші жолы - басталатын және бітетін уақыты: `00:02.000` дегені екінші секунд. Нүктеден кейін әрқашан үш цифр тұрады. Адам сөйлейтін видеода айтылған сөз жазылады, ал маңызды дыбыс тік жақшаға алынады: `[есік қағылды]`.

| Атрибут | Не істейді |
|---|---|
| `poster="tang.jpg"` | видео басталғанша осы сурет тұрады |
| `muted` | дыбысын өшіріп бастайды |
| `loop` | бітсе, қайта басынан қосады |
| `autoplay` | бет ашылғанда өзі қосылады |

:::warn
Дыбысы бар видеоға `autoplay` қою. Браузерлер мұны әдетте бұғаттайды, қосылып кетсе, экран оқу құралын тыңдап отырған адамға бетті естуге кедергі жасайды. Дыбысты оқырман өзі қосатын болсын.
:::

:::do
1. Телефонмен бөлмеңдегі бір затты түсір: кітап, гүл, аспап. Адамның бетін, мектептің атауын, үйдің нөмірін кадрға алма.
2. Фотоны компьютерге көшіріп, атауын қысқа латын сөзіне өзгерт, мысалы `gul.jpg`. Файл `.heic` болып келсе, JPEG қылып сақта: оны көп браузер ашпайды.
3. Көлемін қара. 1 МБ-тан ауыр болса, сурет өңдейтін бағдарламада енін 1200 пиксельге дейін кішірейт.
4. `menin-betim` бумасында `suret` деген бума ашып, файлды соған сал. `index.html` ішіне `<img>` қос: жолы, `alt`, `width`, `height` төртеуі де болсын.
:::

:::note
Телефон фотоның ішіне оның түсірілген жерін жазып қоюы мүмкін. Үйде түсірген фотоны интернетке салмас бұрын сол белгіні өшір не суреттің скриншотын ал.
:::

:::task cat
@ level: 1
@ title: Мысық жоғалды
=== text
Дананың мысығы жоғалып кетті. Хабарландыруға оның суретін қос:

- суреті `<img>` тегімен қойылады, файлы - `mysyq.svg`, ол `index.html` қасында тұр;
- орны - `<h1>` тақырыбынан кейін бірден, бірінші абзацтың алдында;
- `width` пен `height` мәні - 240;
- `alt` мысықты көрмеген адамға сипаттайды: ішінде «мысық» деген сөз бен оның түсі бар.
=== start index.html
<h1>Мысық жоғалды</h1>
<p>Аты - Мияу. Сенбі күні кешке саябақ жаққа кетіп, оралмады.</p>
<p>Көрсең, мектептің кезекшісіне айт.</p>
=== ro mysyq.svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <rect width="240" height="240" fill="lightyellow"/>
  <path d="M50 240 Q55 160 120 155 Q185 160 190 240 Z" fill="darkorange"/>
  <ellipse cx="120" cy="215" rx="28" ry="38" fill="white"/>
  <path d="M58 30 L95 62 L145 62 L182 30 L186 118 Q120 190 54 118 Z" fill="darkorange"/>
  <circle cx="95" cy="102" r="9"/>
  <circle cx="145" cy="102" r="9"/>
  <path d="M110 122 L130 122 L120 134 Z" fill="pink"/>
  <path d="M30 116 L84 124 M30 142 L84 134 M210 116 L156 124 M210 142 L156 134" stroke="black"/>
</svg>
=== ref index.html
<h1>Мысық жоғалды</h1>
<img src="mysyq.svg" alt="Жирен мысық, кеудесі ақ" width="240" height="240">
<p>Аты - Мияу. Сенбі күні кешке саябақ жаққа кетіп, оралмады.</p>
<p>Көрсең, мектептің кезекшісіне айт.</p>
=== tests
- Бетте мысықтың суреті көрініп тұр :: {
  const all = $$("img"), i = all[0];
  if (!i) return "Бетте <img> тегі жоқ";
  if (all.length > 1) return `Бетте ${all.length} сурет тұр, біреуі жеткілікті`;
  return i.naturalWidth > 0 || `src мәні қазір: ${i.getAttribute("src") || "жоқ"}. Файлдың атауы - mysyq.svg`;
  }
- Сурет тақырып пен бірінші абзацтың арасында тұр :: {
  const i = $("img"), next = $("h1") && $("h1").nextElementSibling;
  if (!i) return "Бетте <img> тегі жоқ";
  return !!(next && next.contains(i)) && $$("p").filter((p) => !p.contains(i)).length === 2 || "<img> тегін </h1> тегінен кейін бірден, екі абзацтың алдына қой";
  }
- Ені мен биіктігі 240 :: {
  const i = $("img"), w = i ? i.getAttribute("width") : null, h = i ? i.getAttribute("height") : null;
  return (w === "240" && h === "240") || `Қазір width: ${w || "жоқ"}, height: ${h || "жоқ"}. Мәні - жалаң сан`;
  }
- Балама мәтін мысықты сипаттайды :: {
  const i = $("img"), alt = i ? (i.getAttribute("alt") || "").trim() : "";
  if (!alt) return "alt мәні жоқ не бос";
  if (!/мысық|мысығ/i.test(alt)) return `alt ішінде «мысық» деген сөз жоқ: «${alt}»`;
  return /сары|жирен|қызыл|қызғылт|тарғыл|апельсин|алтын|сарғыш/i.test(alt) || `alt ішінде мысықтың түсі жоқ: «${alt}». Ол сары ма, жирен бе, өзің таңда`;
  }
=== hints
- Киіз үйдің бетін еске түсір: суретке төрт атрибут керек болған.
- `<h1>…</h1>` жолынан кейін жаңа жол ашып, `<img>` тегін жаз. Оның жабатын жұбы жоқ.
- Қаңқасы мынадай: `<img src="mysyq.svg" alt="…" width="240" height="240">`. Енді `alt` ішін өз сөзіңмен толтыр.
=== after
Суреті ашылмай қалса да, хабарландыру жұмысын істейді: оқыған адам жирен мысықты іздейді. Файлдың атауын әдейі бұзып, сынап көр.
:::

:::task light
@ level: 1
@ title: Бағдаршамның екі шамы
=== text
Жол ережесі туралы бетте бағдаршамның қорабы мен қызыл шамы дайын. Парақтың ені 100, биіктігі 240 бірлік. Астына тағы екі `<circle>` қос: ортасында сары (`gold`), төменде жасыл (`limegreen`).

- үш шамның радиусы бірдей;
- орталары бір тік сызықтың бойында;
- көршілес екі шамның орталарының арасы - 70 бірлік.
=== start index.html
<h1>Жолдан қашан өтеміз</h1>
<svg viewBox="0 0 100 240" width="150" height="360" role="img" aria-label="Бағдаршам">
  <rect x="5" y="5" width="90" height="230" fill="darkslategray" />
  <circle cx="50" cy="50" r="28" fill="crimson" />
</svg>
=== ref index.html
<h1>Жолдан қашан өтеміз</h1>
<svg viewBox="0 0 100 240" width="150" height="360" role="img" aria-label="Бағдаршам">
  <rect x="5" y="5" width="90" height="230" fill="darkslategray" />
  <circle cx="50" cy="50" r="28" fill="crimson" />
  <circle cx="50" cy="120" r="28" fill="gold" />
  <circle cx="50" cy="190" r="28" fill="limegreen" />
</svg>
=== tests
- Парақта үш шам бар :: {
  if ($$("circle circle").length) return "Бір <circle> екіншісінің ішінде қалып қойды: әр пішіннің соңында /> тұруы керек";
  const n = $$("svg > circle").length;
  return n === 3 || `<svg> ішіндегі <circle> саны: ${n}, үшеу болуы керек`;
  }
- Шамдардың радиусы бірдей, орталары бір тік сызықта :: {
  const all = $$("svg > circle"), bad = all.find((c) => c.cx.baseVal.value !== 50 || c.r.baseVal.value !== 28);
  return !bad && all.length === 3 || (bad ? `Бір шамда cx="${bad.getAttribute("cx") || ""}", r="${bad.getAttribute("r") || ""}" тұр, қызыл шамда cx="50", r="28"` : "Алдымен үш шамды да сал");
  }
- Орталарының арасы 70 бірлік :: {
  const y = $$("svg > circle").map((c) => c.cy.baseVal.value).sort((a, b) => a - b);
  return eq(y, [50, 120, 190]) || `cy мәндері қазір: ${y.join(", ")}. Әр келесісі алдыңғысынан 70-ке үлкен болуы керек`;
  }
- Жоғарыдан төмен: қызыл, сары, жасыл :: {
  const rgb = (c) => (getComputedStyle(c).fill.match(/\d+/g) || []).map(Number);
  const c = [...$$("svg > circle")].sort((a, b) => a.cy.baseVal.value - b.cy.baseVal.value).map(rgb);
  if (c.length !== 3) return "Алдымен үш шамды да сал";
  const [r, y, g] = c;
  if (!(r[0] > 150 && r[1] < 110)) return "Ең жоғарғы шам қызыл болып қалуы керек";
  if (!(y[0] > 180 && y[1] > 140 && y[2] < 130)) return "Ортадағы шам сары емес: fill мәнін тексер";
  return g[1] > g[0] + 40 && g[1] > g[2] + 40 || "Төменгі шам жасыл емес: fill мәнін тексер";
  }
- Шамдар қораптың алдында тұр :: {
  const box = $("svg > rect");
  return !!box && $$("svg > circle").every((c) => box.compareDocumentPosition(c) & 4) || "Кейін жазылған пішін үстінде тұрады: шамдар <rect> жолынан кейін жазылуы керек";
  }
=== hints
- Қызыл шамның жолын көшіріп алып, қай атрибуты өзгеруі керек екенін ойлан.
- `cx` пен `r` сол күйі қалады. Төмен түсу үшін `cy` үлкейеді: 50-ге 70 қос.
- Сары шам: `<circle cx="50" cy="120" r="28" fill="gold" />`. Жасыл шам одан тағы 70 бірлік төмен.
=== after
Үш шамның кодында екі ғана атрибут өзгереді: `cy` мен `fill`. SVG сызбаларының көбі осылай құралады: бір пішінді көшіріп, орнын ауыстырасың.
:::

:::task gallery
@ level: 2
@ title: Мұражайдың үш заты
=== text
Мектеп мұражайы үш затын бетке шығарды. Жазулары суреттен бөлек абзацта тұр, ал `alt` мүлде жоқ. Әр суретке мынаны істе:

- суретін (`<img>`) және жазуын бір `<figure>` ішіне ал. Жазуы енді `<p>` емес, `<figcaption>` тегінде тұрады, сөздері өзгермейді;
- `alt` ішіне суретте не көрініп тұрғанын кемінде екі сөзбен жаз, астындағы жазуды қайталама;
- екінші мен үшінші суретке `loading="lazy"` қос. Біріншісіне қоспа: ол бет ашылғанда бірден көрінеді.
=== start index.html
<h1>Мектеп мұражайы</h1>

<img src="suret/besik.svg" width="240" height="160">
<p>Бесік. 1950 жылдары қолдан жасалған.</p>

<img src="suret/torsyq.svg" width="200" height="200">
<p>Торсық. Алыс жолға осымен қымыз алып шыққан.</p>

<img src="suret/qobyz.svg" width="160" height="240">
<p>Қылқобыз. Ішегі жылқының қылынан жасалған.</p>
=== ro suret/besik.svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160">
  <rect width="240" height="160" fill="cornsilk"/>
  <path d="M30 128 Q60 148 90 128" fill="none" stroke="saddlebrown" stroke-width="8"/>
  <path d="M150 128 Q180 148 210 128" fill="none" stroke="saddlebrown" stroke-width="8"/>
  <rect x="50" y="88" width="140" height="26" rx="8" fill="firebrick"/>
  <path d="M60 128 V52 Q60 30 82 30 M180 128 V52 Q180 30 158 30" fill="none" stroke="peru"
    stroke-width="8"/>
  <path d="M78 30 H162" stroke="peru" stroke-width="8"/>
</svg>
=== ro suret/torsyq.svg
<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" fill="cornsilk"/>
  <path d="M90 40 H110 V66 Q168 70 166 118 Q160 176 100 178 Q40 176 34 118 Q32 70 90 66 Z"
    fill="sienna"/>
  <rect x="86" y="28" width="28" height="14" fill="saddlebrown"/>
  <path d="M100 92 Q128 118 100 146 Q72 118 100 92 Z" fill="none" stroke="wheat"
    stroke-width="5"/>
</svg>
=== ro suret/qobyz.svg
<svg xmlns="http://www.w3.org/2000/svg" width="160" height="240" viewBox="0 0 160 240">
  <rect width="160" height="240" fill="cornsilk"/>
  <path d="M74 20 H86 V120 H74 Z" fill="sienna"/>
  <path d="M80 110 Q128 118 116 160 Q112 210 80 222 Q48 210 44 160 Q32 118 80 110 Z" fill="peru"/>
  <ellipse cx="80" cy="190" rx="22" ry="24" fill="wheat"/>
  <path d="M77 22 V205 M83 22 V205" stroke="black"/>
  <path d="M20 90 L140 178" stroke="saddlebrown" stroke-width="4"/>
</svg>
=== ref index.html
<h1>Мектеп мұражайы</h1>

<figure>
  <img src="suret/besik.svg" alt="Ағаш доғасы бар, қызыл көрпелі бесік" width="240" height="160">
  <figcaption>Бесік. 1950 жылдары қолдан жасалған.</figcaption>
</figure>

<figure>
  <img src="suret/torsyq.svg" alt="Мойны жіңішке, бүйірі дөңгелек қоңыр ыдыс"
    width="200" height="200" loading="lazy">
  <figcaption>Торсық. Алыс жолға осымен қымыз алып шыққан.</figcaption>
</figure>

<figure>
  <img src="suret/qobyz.svg" alt="Ысқышы көлденең тұрған екі ішекті аспап"
    width="160" height="240" loading="lazy">
  <figcaption>Қылқобыз. Ішегі жылқының қылынан жасалған.</figcaption>
</figure>
=== tests
- Үш `<figure>` бар, әрқайсысында бір сурет пен бір жазу :: {
  const f = $$("figure");
  if (f.length !== 3) return `<figure> саны: ${f.length}, үшеу болуы керек`;
  const i = f.findIndex((x) => x.querySelectorAll("img").length !== 1 || x.querySelectorAll("figcaption").length !== 1);
  return i < 0 || `${i + 1}-ші <figure> ішінде сурет саны ${f[i].querySelectorAll("img").length}, жазу саны ${f[i].querySelectorAll("figcaption").length}`;
  }
- Әр жазу өз суретінің қасында, сөздері өзгермеген :: {
  const want = { "suret/besik.svg": "Бесік. 1950 жылдары қолдан жасалған.", "suret/torsyq.svg": "Торсық. Алыс жолға осымен қымыз алып шыққан.", "suret/qobyz.svg": "Қылқобыз. Ішегі жылқының қылынан жасалған." };
  for (const [file, say] of Object.entries(want)) {
    const i = $$("figure img").find((x) => (x.getAttribute("src") || "").replace(/^\.\//, "") === file);
    if (!i) return `<figure> ішінде ${file} суреті жоқ`;
    const c = i.closest("figure").querySelector("figcaption");
    if (!c || text(c) !== say) return `${file} қасында «${say}» деген жазу тұруы керек, қазір: «${c ? text(c) : "жоқ"}»`;
  }
  return true;
  }
- Жазулар `<p>` ішінде қалмаған :: { const p = $$("p").find((x) => /^(Бесік|Торсық|Қылқобыз)\./.test(text(x))); return !p || `«${text(p).slice(0, 20)}…» әлі <p> ішінде тұр`; }
- Әр суреттің `alt` мәні бар, жазуын қайталамайды :: {
  const all = $$("img"), seen = [];
  for (const i of all) {
    const f = i.getAttribute("src") || "", a = (i.getAttribute("alt") || "").replace(/\s+/g, " ").trim(), c = i.closest("figure") && i.closest("figure").querySelector("figcaption");
    if (!a) return `${f}: alt мәні жоқ не бос`;
    if (a.split(" ").length < 2 || /\.(svg|png|jpe?g)$/i.test(a)) return `${f}: alt="${a}" суретті сипаттамайды`;
    if (c && (text(c).includes(a) || a.includes(text(c)))) return `${f}: alt жазуды қайталап тұр. Онда не көрінеді?`;
    if (seen.includes(a)) return `Екі суреттің alt мәні бірдей: «${a}»`;
    seen.push(a);
  }
  return all.length === 3 || `Сурет саны: ${all.length}, үшеу болуы керек`;
  }
- `loading="lazy"` екінші мен үшінші суретте ғана :: {
  const l = $$("img").map((i) => (i.getAttribute("loading") || "").toLowerCase() === "lazy");
  if (l[0]) return "Бірінші сурет бірден көрінеді, оны кейінге қалдырма";
  return (l.length === 3 && l[1] && l[2]) || "Екінші мен үшінші суретке loading=\"lazy\" қос";
  }
- Суреттердің өлшемі сақталған :: eq($$("img").map((i) => `${i.getAttribute("width")} × ${i.getAttribute("height")}`), ["240 × 160", "200 × 200", "160 × 240"]) || "width пен height мәндерін өзгертпе, оларсыз бет секіреді"
=== hints
- Аспаптар көрмесіндегі мысалды аш. Үш суретке де сондай үш бөлік керек: `<figure>`, `<img>`, `<figcaption>`.
- Бір суреттен баста: `<img>` алдына `<figure>`, жазудан кейін `</figure>` қой да, `<p>` пен `</p>` тегтерін `<figcaption>` пен `</figcaption>` қыл.
- Бірінші сурет үшін `alt="Ағаш доғасы бар бесік"` жарайды. Қалған екеуін `ro` файлдағы суретке қарап өзің сипатта, сосын `loading="lazy"` қос.
=== after
Суретке қарай алмайтын адам `alt` пен жазуды қатар естиді. Екеуі бір сөзді қайталаса, ол бір сөйлемді екі рет тыңдар еді.
:::

:::task club
@ level: 2
@ type: fix
@ title: Көрінбейтін суреттер
=== text
Футбол үйірмесінің бетінде үш суреттің біреуі де ашылмай тұр. Файлдар дұрыс орнында:

```text
index.html
suret/
  alan.svg     ені 300, биіктігі 150
  forma.svg    ені 160, биіктігі 160
  kubok.svg    ені 120, биіктігі 180
```

Үш `<img>` тегінің қателерін тап та, түзет. Соңында үш сурет те көрінеді, `width` пен `height` файлдың пропорциясын сақтайды, `alt` ішінде суретте не барын айтатын сөз тұрады. Файлдардың атауына тиме.
=== start index.html
<h1>Футбол үйірмесі</h1>

<h2>Алаңымыз</h2>
<img src="C:\Users\Dauren\Desktop\alan.svg" alt="alan.svg" width="300" height="150">

<h2>Формамыз</h2>
<img scr="suret/forma.svg" width="160" height="160">

<h2>Былтырғы кубок</h2>
<img src="suret/Kubok.svg" alt="Екі құлағы бар алтын түсті кубок" width="180" height="120">
=== ro suret/alan.svg
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150" viewBox="0 0 300 150">
  <rect width="300" height="150" fill="forestgreen"/>
  <path d="M10 10 H290 V140 H10 Z M150 10 V140" fill="none" stroke="white" stroke-width="3"/>
  <circle cx="150" cy="75" r="24" fill="none" stroke="white" stroke-width="3"/>
  <path d="M10 40 H50 V110 H10 M290 40 H250 V110 H290" fill="none" stroke="white"
    stroke-width="3"/>
</svg>
=== ro suret/forma.svg
<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <rect width="160" height="160" fill="whitesmoke"/>
  <path d="M55 20 L15 45 L28 72 L45 62 V145 H115 V62 L132 72 L145 45 L105 20 Q80 42 55 20 Z"
    fill="royalblue"/>
  <path d="M68 78 L84 66 V122" fill="none" stroke="white" stroke-width="10"/>
</svg>
=== ro suret/kubok.svg
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="180" viewBox="0 0 120 180">
  <rect width="120" height="180" fill="whitesmoke"/>
  <path d="M32 40 Q4 40 12 66 Q18 88 40 88 M88 40 Q116 40 108 66 Q102 88 80 88" fill="none"
    stroke="goldenrod" stroke-width="7"/>
  <path d="M30 28 H90 V70 Q88 104 66 110 V138 H84 V154 H36 V138 H54 V110 Q32 104 30 70 Z"
    fill="gold"/>
</svg>
=== ref index.html
<h1>Футбол үйірмесі</h1>

<h2>Алаңымыз</h2>
<img src="suret/alan.svg" alt="Футбол алаңының сызбасы" width="300" height="150">

<h2>Формамыз</h2>
<img src="suret/forma.svg" alt="1 нөмірлі көк жейде" width="160" height="160">

<h2>Былтырғы кубок</h2>
<img src="suret/kubok.svg" alt="Екі құлағы бар алтын түсті кубок" width="120" height="180">
=== tests
- Алаңның суреті ашылды :: {
  const i = $$("img")[0], s = i ? i.getAttribute("src") : null;
  if (s && /^[a-z]:|^file:/i.test(s)) return `${s} - бір ғана компьютердегі жол. Сайт ашқан адамда ондай бума жоқ`;
  return !!(i && i.naturalWidth === 300) || `Бірінші суреттің src мәні қазір: ${s || "жоқ"}`;
  }
- Форманың суреті ашылды :: {
  const i = $$("img")[1], s = i ? i.getAttribute("src") : null;
  if (i && i.hasAttribute("scr")) return "scr деген атрибут жоқ, браузер оны елемейді. Әріптердің ретіне қара";
  return !!(i && i.naturalWidth === 160) || `Екінші суреттің src мәні қазір: ${s || "жоқ"}`;
  }
- Кубоктың суреті ашылды :: {
  const i = $$("img")[2], s = i ? i.getAttribute("src") || "" : "";
  if (s !== "suret/kubok.svg" && s.toLowerCase() === "suret/kubok.svg") return `${s} мен suret/kubok.svg - сервер үшін екі бөлек файл`;
  return !!(i && i.naturalWidth === 120) || `Үшінші суреттің src мәні қазір: ${s || "жоқ"}`;
  }
- Үш суреттің де пропорциясы сақталған :: {
  const size = [[300, 150], [160, 160], [120, 180]], all = $$("img");
  for (const [k, [w, h]] of size.entries()) {
    const i = all[k], a = i ? parseFloat(i.getAttribute("width")) : 0, b = i ? parseFloat(i.getAttribute("height")) : 0;
    if (!a || !b) return `${k + 1}-суретте width пен height мәнінің екеуі де болуы керек`;
    if (Math.abs(a / b - w / h) > 0.03) return `${k + 1}-сурет: файлда ені ${w}, биіктігі ${h}, ал бетте ені ${a}, биіктігі ${b}`;
  }
  return true;
  }
- Әр суреттің `alt` мәні не көрініп тұрғанын айтады :: {
  for (const [k, i] of $$("img").entries()) {
    const a = (i.getAttribute("alt") || "").trim();
    if (!a) return `${k + 1}-суретте alt жоқ не бос`;
    if (/\.(svg|png|jpe?g)$/i.test(a) || /^(сурет|фото)$/i.test(a) || a.length < 4) return `${k + 1}-сурет: alt="${a}" суретте не барын айтпайды`;
  }
  return $$("img").length === 3 || `Бетте ${$$("img").length} сурет тұр, үшеу болуы керек`;
  }
=== hints
- Үш суретті бөлек-бөлек қара. Бірінде жол дұрыс емес, екіншісінде атрибуттың атауы, үшіншісінде бір әріп пен екі сан.
- `C:\Users` деп басталатын жол Дәуреннің компьютерінде ғана бар. Жол `index.html` тұрған жерден басталуы керек: алдымен бума, сосын файл.
- Бірінші сурет: `src="suret/alan.svg"`. Екіншісінде `scr` емес, `src`. Үшіншісінде атауы кіші әріппен, ені 120, биіктігі 180.
=== after
`scr` қатесі туралы браузер ештеңе айтпайды: белгісіз атрибутты ол үндемей өткізеді. Сурет көрінбесе, алдымен `src` сөзінің өзін, сосын жолды әріптеп тексер.
:::

:::task sound
@ level: 2
@ type: fix
@ title: Тоқтамайтын дыбыс
=== text
Домбыра үйірмесінің бетінде `<audio>` тегі дұрыс бапталмаған. Кей құрылғыда дыбыс өзі қосылып, тоқтамай қайталана береді, кейбірінде мүлде шықпайды, ал бетте бірде-бір батырма жоқ. Бетті түзет:

- дыбыс өзінен-өзі қосылмайды және қайталанбайды;
- оқырман оны ойнатқыштан өзі қосып, тоқтата алады;
- `<audio>` тегінен кейін `<details>` тұрады, ол бастапқыда жабық. `<summary>` мәтіні - «Жазбада не бар», ішінде - беттің соңғы абзацы.
=== start index.html
<h1>Домбыра үйірмесі</h1>
<p>Сабаққа дейін үстіңгі ішекті мына дыбысқа келтіріп қой:</p>
<audio autoplay loop src="data:audio/mpeg;base64,
/+MYxAAMaALiIUEAAIWwAuP8ufUCAYP+UOeJz5cP8EAQBAEDPhiD5/KAhy/g+H/Lv6wff//wxygY//iAEHdCfBPnfJ/fvh+
z/+MYxAkO+bMAAYIoAOC1Fvhnov4tq2g7VtR+rb6mqHMurYlm7Y1paTueQpvcuR1uKxe1blSdq3Lp9LhH+tyv13iYl2l4fQ
YB/+MYxAgN8bNLGcc4Aqf0SPABAib+poBB36HAcAaR/wMJCMRNfzQcf2joPHf80FQ7/is3/Rf+OkPV////oXLdH26ypSP/Y
6Bv/+MYxAsPabcGWGvOwjVX9QRf9alhiC5pf1BRFBRv04+3/6Blf9ADW/xOMf7g5GW/x7/joI/Z6//R6vv9P/nvQjUBQAAL
Rf+d/+MYxAgPIgrFuGgaYCtRsCBDW39YsOO4Cu/9g5QQg8zMaDL1gtP+5kHG/+RSN/yI//Lv/MB4/8yb/nPo+7/q//66cGE
es0d4/+MYxAYOGbMCWGqOqiP/c4BuQ/zAAKKH9Qm4E8n/UJ4al1EpPQA5/2YRwBy/4nDv9gaHP/jb/iYmn3e3/3f9dSuhQo
hQBlfU/+MYxAgPQbbBuU1QAGSBfBOwyIfrNwHUpvrNwI8LYaN+ZgaReJAwMmQ6g6/8hBT/qI4amf1AdJf80Wf+UE75L//oF
tJwLSQp/+MYxAYOuWawAY1oAIhykqRIrk0dEsgnvWBKTtQxCPl51DSCwM2OUAvLTk4SyW1Me+dLNjms9qXrbQ1PnKaZ793S
VFIIilmk/+MYxAYMCMpEAckAAEiRR/iqhjS0fKUpeMZbFCKUMCILClDiIVCqYVAKTKiklZO+WPSoKhoqCtVMQU1FMy4xMDB
VVVVVVVVV"></audio>
<p>Үстіңгі ішек бір рет қағылады: жуан «ре» дыбысы, жарты секундқа созылады.</p>
=== ref index.html
<h1>Домбыра үйірмесі</h1>
<p>Сабаққа дейін үстіңгі ішекті мына дыбысқа келтіріп қой:</p>
<audio controls src="data:audio/mpeg;base64,
/+MYxAAMaALiIUEAAIWwAuP8ufUCAYP+UOeJz5cP8EAQBAEDPhiD5/KAhy/g+H/Lv6wff//wxygY//iAEHdCfBPnfJ/fvh+
z/+MYxAkO+bMAAYIoAOC1Fvhnov4tq2g7VtR+rb6mqHMurYlm7Y1paTueQpvcuR1uKxe1blSdq3Lp9LhH+tyv13iYl2l4fQ
YB/+MYxAgN8bNLGcc4Aqf0SPABAib+poBB36HAcAaR/wMJCMRNfzQcf2joPHf80FQ7/is3/Rf+OkPV////oXLdH26ypSP/Y
6Bv/+MYxAsPabcGWGvOwjVX9QRf9alhiC5pf1BRFBRv04+3/6Blf9ADW/xOMf7g5GW/x7/joI/Z6//R6vv9P/nvQjUBQAAL
Rf+d/+MYxAgPIgrFuGgaYCtRsCBDW39YsOO4Cu/9g5QQg8zMaDL1gtP+5kHG/+RSN/yI//Lv/MB4/8yb/nPo+7/q//66cGE
es0d4/+MYxAYOGbMCWGqOqiP/c4BuQ/zAAKKH9Qm4E8n/UJ4al1EpPQA5/2YRwBy/4nDv9gaHP/jb/iYmn3e3/3f9dSuhQo
hQBlfU/+MYxAgPQbbBuU1QAGSBfBOwyIfrNwHUpvrNwI8LYaN+ZgaReJAwMmQ6g6/8hBT/qI4amf1AdJf80Wf+UE75L//oF
tJwLSQp/+MYxAYOuWawAY1oAIhykqRIrk0dEsgnvWBKTtQxCPl51DSCwM2OUAvLTk4SyW1Me+dLNjms9qXrbQ1PnKaZ793S
VFIIilmk/+MYxAYMCMpEAckAAEiRR/iqhjS0fKUpeMZbFCKUMCILClDiIVCqYVAKTKiklZO+WPSoKhoqCtVMQU1FMy4xMDB
VVVVVVVVV"></audio>
<details>
  <summary>Жазбада не бар</summary>
  <p>Үстіңгі ішек бір рет қағылады: жуан «ре» дыбысы, жарты секундқа созылады.</p>
</details>
=== tests
- Дыбыс өзі қосылмайды, қайталанбайды :: {
  const a = $("audio");
  if (!a) return "Бетте <audio> тегі жоқ";
  if (a.autoplay) return "autoplay әлі тұр: дыбыс бет ашылғанда өзі қосылады";
  return !a.loop || "loop әлі тұр: дыбыс біткен соң қайта басталады";
  }
- Ойнатқыш көрініп тұр :: { const a = $("audio"); return !!(a && a.controls && rect(a).height > 20) || "Ойнату батырмасын қосатын атрибут жоқ"; }
- Дыбыс файлы бұзылмаған :: {
  const a = $("audio");
  if (!a) return "Бетте <audio> тегі жоқ";
  for (let k = 0; k < 20 && !(a.duration > 0); k++) await wait(50);
  return a.duration > 0.3 || "Дыбыс ашылмайды: src ішіндегі ұзын жазуды өзгертпе";
  }
- Дыбыстан кейін жабық `<details>` тұр :: {
  const a = $("audio"), d = $("details");
  if (!d) return "Бетте <details> тегі жоқ";
  if (!a || !(a.compareDocumentPosition(d) & 4) || a.contains(d)) return "<details> тегі </audio> тегінен кейін тұруы керек";
  return !d.open || "<details> бастапқыда жабық болуы керек: open атрибутын өшір";
  }
- Басатын жазуы - «Жазбада не бар» :: { const s = $("details > summary"); return !!s && text(s) === "Жазбада не бар" || `<summary> мәтіні қазір: «${s ? text(s) : "жоқ"}»`; }
- Сипаттамасы `<details>` ішінде, сыртында қайталанбайды :: {
  const say = "Үстіңгі ішек бір рет қағылады: жуан «ре» дыбысы, жарты секундқа созылады.", d = $("details"), all = text(document.body);
  if (!d || !(d.textContent || "").replace(/\s+/g, " ").includes(say)) return "Соңғы абзацты <details> ішіне, </summary> тегінен кейін көшір";
  return document.body.textContent.replace(/\s+/g, " ").split(say).length === 2 || "Абзац екі жерде тұр: сыртындағысын өшір";
  }
=== hints
- `<audio>` тегінде мәні жоқ екі атрибут тұр. Олардың не істейтінін сабақтағы кестеден қара.
- Екеуін өшіріп, орнына ойнатқышты көрсететін атрибутты жаз. `<details>` пен `<summary>` тегін бірінші сабақта қолдандың.
- `<audio controls src="…">` жолынан кейін `<details><summary>Жазбада не бар</summary>…</details>` тұрады, соңғы абзац `</summary>` тегінен кейін келеді.
=== after
`autoplay`, `loop`, `controls` - мәні жоқ атрибуттар: жазылса, қосулы, жазылмаса, өшірулі. Сондықтан `loop="false"` деп жазу ештеңені өшірмейді, атрибуттың өзін алып тастау керек.
:::

:::task pea
@ level: 2
@ title: Бұршақ қалай өседі
=== text
Мадина терезе алдындағы бұршақтың өсуін екі ай бойы түсіріп, алты секундтық видео жасады. Дыбысы жоқ, сондықтан қай аптада не болғанын субтитр айтуы керек. Жазбалары `osu.vtt` файлында жай мәтін болып тұр.

1. `osu.vtt` файлын WebVTT пішіміне келтір. Үш жазудың сөздері сақталады, әрқайсысы өз екі секундында көрінеді.
2. `<video>` ішіне осы файлды қосатын `<track>` жаз: түрі (`kind`) - `captions`, тілі (`srclang`) - `kk`, атауы (`label`) - «Қазақша». Субтитр бірден қосылып тұруы керек.
=== start index.html
<h1>Бұршақтың екі айы</h1>
<video controls width="320" height="180">
  <source type="video/webm" src="data:video/webm;base64,
GkXfo49CgoR3ZWJtQoeBBEKFgQIYU4BnQgQVSalmlirXsYMPQkBEiYRFu4AATYCBYVdBgWEWVK5rm66Z14EBc8WBAYOBAYaF
Vl9WUDnghrCBoLqBWhxTu2uOu4yzgQC3h/eBAfGCAE4fQ7Z1QbDngQCjQJWBAACAgkmDQgAJ8AWWKDgkHBjQAAAwYAAAfZ2b
//6Ihnl8rb7yuwYAv/+2XeJQ/i2I7XsHne8xC1fFJ8b7fq4aw8SscIHeZVvR1z05o4V0P32ZNFLDALP8qJ+u+ImZtiyoI/Wz
NZVoj78ULAzFOcVkMEYIyOhfiokGm0F7T0c1S6wrQOAU/2mkRc1WPGytRIcEQsF4AKPFgQfQAIYAQJKcpFcAAAMAAABdYVRL
cyaTkAmYPf988tV8yAa2cEaZzyQEQRt/uM3Ti5b/flV183q0eGSN7xdbPqly39QAo8aBC7gAhgBAkpyUVgAAAyAAAHo71u2f
xQcOXcFnes8eh33OygsEYuG9XFi1Tzild0KMSta0rcT/2seXJaMSt6sWteknpXAso0CDgQ+gAIYAQJKspFcAAANwAAB6j9Vt
BEMjkCNzbG7O98hh//i2NzY1KjO3TlwikCxrlpnRKaiNVh8HkP2jYROh4k7k6wTFlb/4NRhTTFLOo3F///xewPP3Ls0SIA8x
Pn5evANsGQxSYJdxKco4b8JJxYMoF5lqT9OTMRkVFunlKq9Savg=">
</video>
=== start osu.vtt
0-ден 2-ші секундқа дейін: 1-апта. Тұқымды топыраққа салдым
2-ден 4-ші секундқа дейін: 2-апта. Өскін шықты
4-тен 6-шы секундқа дейін: 8-апта. Гүлдей бастады
=== ref index.html
<h1>Бұршақтың екі айы</h1>
<video controls width="320" height="180">
  <source type="video/webm" src="data:video/webm;base64,
GkXfo49CgoR3ZWJtQoeBBEKFgQIYU4BnQgQVSalmlirXsYMPQkBEiYRFu4AATYCBYVdBgWEWVK5rm66Z14EBc8WBAYOBAYaF
Vl9WUDnghrCBoLqBWhxTu2uOu4yzgQC3h/eBAfGCAE4fQ7Z1QbDngQCjQJWBAACAgkmDQgAJ8AWWKDgkHBjQAAAwYAAAfZ2b
//6Ihnl8rb7yuwYAv/+2XeJQ/i2I7XsHne8xC1fFJ8b7fq4aw8SscIHeZVvR1z05o4V0P32ZNFLDALP8qJ+u+ImZtiyoI/Wz
NZVoj78ULAzFOcVkMEYIyOhfiokGm0F7T0c1S6wrQOAU/2mkRc1WPGytRIcEQsF4AKPFgQfQAIYAQJKcpFcAAAMAAABdYVRL
cyaTkAmYPf988tV8yAa2cEaZzyQEQRt/uM3Ti5b/flV183q0eGSN7xdbPqly39QAo8aBC7gAhgBAkpyUVgAAAyAAAHo71u2f
xQcOXcFnes8eh33OygsEYuG9XFi1Tzild0KMSta0rcT/2seXJaMSt6sWteknpXAso0CDgQ+gAIYAQJKspFcAAANwAAB6j9Vt
BEMjkCNzbG7O98hh//i2NzY1KjO3TlwikCxrlpnRKaiNVh8HkP2jYROh4k7k6wTFlb/4NRhTTFLOo3F///xewPP3Ls0SIA8x
Pn5evANsGQxSYJdxKco4b8JJxYMoF5lqT9OTMRkVFunlKq9Savg=">
  <track kind="captions" src="osu.vtt" srclang="kk" label="Қазақша" default>
</video>
=== ref osu.vtt
WEBVTT

00:00.000 --> 00:02.000
1-апта. Тұқымды топыраққа салдым

00:02.000 --> 00:04.000
2-апта. Өскін шықты

00:04.000 --> 00:06.000
8-апта. Гүлдей бастады
=== tests
- `<video>` ішінде `osu.vtt` файлын қосатын `<track>` бар :: {
  const t = $("video track");
  if (!t) return "<video> мен </video> арасында <track> тегі жоқ";
  const s = (t.getAttribute("src") || "").replace(/^\.\//, "");
  return s === "osu.vtt" || `<track> тегінің src мәні қазір: ${s || "жоқ"}`;
  }
- Субтитрдің түрі, тілі мен атауы жазылған :: {
  const t = $("video track");
  if (!t) return "Алдымен <track> тегін қос";
  const g = (k) => (t.getAttribute(k) || "").trim();
  if (g("kind").toLowerCase() !== "captions") return `kind мәні қазір: ${g("kind") || "жоқ"}. Керегі: captions`;
  if (g("srclang").toLowerCase() !== "kk") return `srclang мәні қазір: ${g("srclang") || "жоқ"}. Қазақ тілінің белгісі - kk`;
  return g("label") === "Қазақша" || `label мәні қазір: ${g("label") || "жоқ"}`;
  }
- Субтитр бірден қосылып тұр :: { const t = $("video track"); return !!(t && t.default) || "<track> тегіне мәні жоқ бір атрибут жетіспейді: ол жазуды бастапқыдан қосады"; }
- `osu.vtt` дұрыс оқылады, ішінде үш жазу бар :: {
  if (!/^\uFEFF?WEBVTT(\s|$)/.test(src("osu.vtt"))) return "osu.vtt файлының ең бірінші жолы - WEBVTT деген сөз";
  const t = $("video track");
  if (!t) return "Алдымен <track> тегін қос";
  if (t.track.mode === "disabled") t.track.mode = "hidden";
  for (let k = 0; k < 40 && t.readyState < 2; k++) await wait(50);
  const n = t.track.cues ? t.track.cues.length : 0;
  return n === 3 || `Браузер ${n} жазу оқыды. Әр жазудың алдында бос жол, уақытында «-->» белгісі, нүктеден кейін үш цифр болуы керек`;
  }
- Жазулардың уақыты дұрыс :: {
  const t = $("video track");
  if (!t) return "Алдымен <track> тегін қос";
  if (t.track.mode === "disabled") t.track.mode = "hidden";
  for (let k = 0; k < 40 && t.readyState < 2; k++) await wait(50);
  const got = [...(t.track.cues || [])].map((c) => `${c.startTime}-${c.endTime}`).join(", ");
  return got === "0-2, 2-4, 4-6" || `Жазулар қазір мына секундтарда көрінеді: ${got || "жазу жоқ"}. Керегі: 0-2, 2-4, 4-6`;
  }
- Жазулардың сөздері сақталған :: {
  const t = $("video track");
  if (!t) return "Алдымен <track> тегін қос";
  if (t.track.mode === "disabled") t.track.mode = "hidden";
  for (let k = 0; k < 40 && t.readyState < 2; k++) await wait(50);
  const got = [...(t.track.cues || [])].map((c) => c.text.replace(/\s+/g, " ").trim());
  return eq(got, ["1-апта. Тұқымды топыраққа салдым", "2-апта. Өскін шықты", "8-апта. Гүлдей бастады"]) || `Жазулар қазір: ${got.join(" / ") || "жоқ"}`;
  }
=== hints
- Жайлаудағы таң туралы мысалды аш. Ондағы `tang.vtt` пен `<track>` жолы - дайын үлгі.
- `osu.vtt` ішінде бірінші жол `WEBVTT`, сосын бос жол. Әр жазу екі жолдан тұрады: уақыты және сөзі.
- Бірінші жазу: `00:00.000 --> 00:02.000`, астында «1-апта. Тұқымды топыраққа салдым». `<track>` тегі `<source>` тегінен кейін тұрады, соңында `default` бар.
=== after
Видеоны қосып көр: сурет пен жазу бірге ауысады. Ағылшынша нұсқа керек болса, екінші `.vtt` файлын жасап, тағы бір `<track>` қосасың, оқырман тілді ойнатқыштан таңдайды.
:::

:::task icon
@ level: 3
@ title: Өз белгішең
=== text
Сүйікті ісіңе не үйірмеңе белгіше сал: ракета, балық, үй, ағаш, не салсаң да болады. Талабы мынадай:

- `<svg>` парағы - `viewBox="0 0 100 100"`, бетте `width` те, `height` та 200;
- `role="img"` және не салынғанын айтатын `aria-label` бар;
- кемінде бес пішін бар, олар кемінде үш түрлі тегпен салынған, біреуі - `<path>`;
- кемінде үш түрлі түс қолданылған;
- ешбір пішін парақтың шетінен шықпайды.
=== start index.html
<h1>Менің белгішем</h1>
<svg viewBox="0 0 100 100" width="200" height="200">

</svg>
=== ref index.html
<h1>Менің белгішем</h1>
<svg viewBox="0 0 100 100" width="200" height="200" role="img" aria-label="Ұшып бара жатқан ракета">
  <rect x="38" y="30" width="24" height="40" fill="silver" />
  <path d="M 38 30 L 50 8 L 62 30 Z" fill="crimson" />
  <path d="M 38 56 L 24 74 L 38 70 Z" fill="crimson" />
  <path d="M 62 56 L 76 74 L 62 70 Z" fill="crimson" />
  <circle cx="50" cy="42" r="6" fill="deepskyblue" />
  <path d="M 42 70 L 50 92 L 58 70 Z" fill="orange" />
</svg>
=== tests
- Парақтың өлшемі дұрыс :: {
  const s = $("svg");
  if (!s) return "Бетте <svg> тегі жоқ";
  const v = (s.getAttribute("viewBox") || "").trim().split(/[\s,]+/).join(" ");
  if (v !== "0 0 100 100") return `viewBox мәні қазір: ${v || "жоқ"}`;
  return (s.getAttribute("width") === "200" && s.getAttribute("height") === "200") || `Қазір width: ${s.getAttribute("width") || "жоқ"}, height: ${s.getAttribute("height") || "жоқ"}`;
  }
- Экран оқу құралына түсінікті :: {
  const s = $("svg"), a = s ? (s.getAttribute("aria-label") || "").trim() : "";
  if (!s || s.getAttribute("role") !== "img") return "<svg> тегінде role=\"img\" жоқ";
  if (!a) return "aria-label жоқ не бос";
  return (a.length > 2 && !/^(сурет|белгіше|svg|менің белгішем)$/i.test(a)) || `aria-label="${a}" не салынғанын айтпайды`;
  }
- Кемінде бес пішін көрініп тұр :: {
  const kind = ["rect", "circle", "line", "path", "text", "ellipse", "polygon", "polyline"], all = $$("svg *").filter((x) => kind.includes(x.localName));
  const lost = all.find((x) => kind.includes(x.parentNode.localName));
  if (lost) return `<${lost.localName}> басқа пішіннің ішінде қалып қойды: <${lost.parentNode.localName}> тегінің соңында /> жоқ`;
  const n = all.filter((x) => { const b = x.getBBox(); return b.width > 0 || b.height > 0; }).length;
  return n >= 5 || `Көрінетін пішін саны: ${n}`;
  }
- Кемінде үш түрлі тег бар, біреуі `<path>` :: {
  const kind = ["rect", "circle", "line", "path", "text", "ellipse", "polygon", "polyline"], used = [...new Set($$("svg *").map((x) => x.localName).filter((x) => kind.includes(x)))];
  if (!used.includes("path")) return "Әзірге бірде-бір <path> жоқ";
  return used.length >= 3 || `Қолданылған тегтер: ${used.join(", ")}`;
  }
- Кемінде үш түрлі түс бар :: {
  const kind = ["rect", "circle", "line", "path", "text", "ellipse", "polygon", "polyline"], set = new Set();
  for (const x of $$("svg *").filter((e) => kind.includes(e.localName))) {
    const s = getComputedStyle(x);
    if (x.localName !== "line" && s.fill !== "none") set.add(s.fill);
    if (s.stroke !== "none") set.add(s.stroke);
  }
  return set.size >= 3 || `Түс саны: ${set.size}. fill жазылмаған пішін қара болып шығады`;
  }
- Бәрі парақтың ішінде :: {
  const kind = ["rect", "circle", "line", "path", "text", "ellipse", "polygon", "polyline"], s = $("svg"), box = rect(s), all = $$("svg *").filter((x) => kind.includes(x.localName));
  const out = all.find((x) => { const r = x.getBoundingClientRect(); return r.left < box.left - 3 || r.top < box.top - 3 || r.right > box.right + 3 || r.bottom > box.bottom + 3; });
  return !out && all.length > 0 || (out ? `${all.indexOf(out) + 1}-пішін (<${out.localName}>) парақтан шығып тұр: координаттар 0 мен 100 арасында болуы керек` : "Парақ әлі бос");
  }
=== hints
- Алдымен дәптерге шаршы сызып, шеттеріне 0 мен 100 деп жаз. Суретіңді сонда жобалап, әр пішіннің ортасы не бұрышы қай санға түскенін белгіле.
- Үлкен бөліктен баста: `<rect>` не `<circle>`. Үстіне ұсақтарын қос, үшбұрышты `<path>` арқылы салуға болады.
- Үшбұрыш мынадай: `<path d="M 38 30 L 50 8 L 62 30 Z" fill="crimson" />`. Бірінші нүкте - `M`, қалған екеуі - `L`, соңында `Z`. `<svg>` тегіне `role` мен `aria-label` қосуды ұмытпа.
=== after
`width` пен `height` мәнін 20 қылып, сосын 600 қылып көр. Сурет әр өлшемде анық, ал бар болғаны бірнеше жол код. Сондықтан сайттардағы белгішелердің көбі осылай жасалады.
:::

:::task birds
@ level: 3
@ title: Қыстағы құстарға көмек
=== text
Сынып қыста құстарға жем береді, соның бетін жаса. Қаңқасы мен екі суреті дайын:

| Файл | Онда не бар | Ені, биіктігі |
|---|---|---|
| `jemsalgysh.svg` | бұтаққа ілінген жемсалғыш, ішінде құс | 240, 200 |
| `izder.svg` | құстың іздері, екі бөлімнің арасын безендіреді | 300, 40 |

Бетте мыналар болады, сөздерін өзің таңдайсың:

- бос емес `<title>`, бір `<h1>`, кемінде екі `<h2>`;
- `jemsalgysh.svg` - `<figure>` ішінде, қасында `<figcaption>` жазуы бар;
- `izder.svg` - бірінші мен екінші `<h2>` арасында, `<figure>` ішінде емес;
- екі `<img>` тегінде де `alt`, `width`, `height` бар, пропорция сақталған. Қайсысы мағына береді, қайсысы безендіру ғана, соны ескер;
- жемсалғыш жасаудың кемінде үш қадамы `<ol>` тізімінде;
- `<h1>` тақырыбынан кейінгі бірінші абзацта (`<p>`) беттің ішіндегі бөлімге түсіретін сілтеме (`<a>`) бар.
=== start index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title></title>
</head>
<body>

</body>
</html>
=== ro jemsalgysh.svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="200" viewBox="0 0 240 200">
  <rect width="240" height="200" fill="aliceblue"/>
  <path d="M0 24 H240" stroke="saddlebrown" stroke-width="10"/>
  <path d="M120 24 V60" stroke="dimgray" stroke-width="3"/>
  <path d="M50 100 L120 56 L190 100 Z" fill="firebrick"/>
  <path d="M66 100 V150 M174 100 V150" stroke="peru" stroke-width="8"/>
  <rect x="52" y="148" width="136" height="16" fill="peru"/>
  <ellipse cx="140" cy="146" rx="30" ry="6" fill="goldenrod"/>
  <path d="M78 134 Q92 108 112 126 L124 122 L114 136 Q100 154 84 144 L66 150 Z" fill="slategray"/>
  <circle cx="106" cy="126" r="2"/>
</svg>
=== ro izder.svg
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="40" viewBox="0 0 300 40">
  <path d="M20 26 H48 M20 26 L42 12 M20 26 L42 38 M20 26 H10" stroke="gray" stroke-width="3"/>
  <path d="M110 14 H138 M110 14 L132 2 M110 14 L132 28 M110 14 H100" stroke="gray"
    stroke-width="3"/>
  <path d="M200 26 H228 M200 26 L222 12 M200 26 L222 38 M200 26 H190" stroke="gray"
    stroke-width="3"/>
</svg>
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Құстарға қысқы жем</title>
</head>
<body>
  <h1>Құстарға қысқы жем</h1>
  <p>Қар қалың түскенде құсқа жем табу қиын. <a href="#jasau">Жемсалғышты өзің жаса</a>.</p>

  <h2>Не береміз</h2>
  <figure>
    <img src="jemsalgysh.svg" alt="Шатыры қызыл жемсалғыш, ішінде сұр құс жем жеп тұр"
      width="240" height="200">
    <figcaption>Мектеп ауласындағы бірінші жемсалғыш.</figcaption>
  </figure>
  <ul>
    <li>тұзсыз күнбағыс дәні</li>
    <li>тары</li>
  </ul>

  <img src="izder.svg" alt="" width="300" height="40">

  <h2 id="jasau">Жемсалғыш жасау</h2>
  <ol>
    <li>Сүт қорабын жуып, кептір.</li>
    <li>Екі бүйірінен терезе кес.</li>
    <li>Түбіне жем сеуіп, бұтаққа іл.</li>
  </ol>
</body>
</html>
=== tests
- Беттің атауы, бір `<h1>` және кемінде екі `<h2>` бар :: {
  if (!document.title.trim()) return "<title> бос тұр";
  if ($$("h1").length !== 1 || !text($("h1"))) return `Мәтіні бар бір <h1> керек, қазір саны: ${$$("h1").length}`;
  const n = $$("h2").filter((h) => text(h)).length;
  return n >= 2 || `Мәтіні бар <h2> саны: ${n}`;
  }
- Жемсалғыштың суреті `<figure>` ішінде, жазуы бар :: {
  const i = $$("img").find((x) => /(^|\/)jemsalgysh\.svg$/.test(x.getAttribute("src") || ""));
  if (!i) return "Бетте jemsalgysh.svg суреті жоқ";
  const f = i.closest("figure"), c = f ? f.querySelector("figcaption") : null;
  if (!f) return "Жемсалғыштың суреті <figure> ішінде тұруы керек";
  return !!(c && text(c)) || "<figure> ішінде мәтіні бар <figcaption> жоқ";
  }
- Жемсалғышты көрмеген адам `alt` арқылы түсінеді :: {
  const i = $$("img").find((x) => /(^|\/)jemsalgysh\.svg$/.test(x.getAttribute("src") || "")), a = i ? (i.getAttribute("alt") || "").replace(/\s+/g, " ").trim() : "";
  if (!i) return "Бетте jemsalgysh.svg суреті жоқ";
  if (a.split(" ").length < 2 || /\.svg$/i.test(a)) return a ? `alt="${a}" тым қысқа: суретте не көрініп тұр?` : "Бұл сурет мағына береді, alt мәні бос болмайды";
  const c = i.closest("figure") && i.closest("figure").querySelector("figcaption");
  return !c || text(c) !== a || "alt пен жазу бірдей: alt не көрініп тұрғанын айтсын";
  }
- Іздер - безендіру, экран оқу құралы оны аттап өтеді :: {
  const i = $$("img").find((x) => /(^|\/)izder\.svg$/.test(x.getAttribute("src") || ""));
  if (!i) return "Бетте izder.svg суреті жоқ";
  if (!i.hasAttribute("alt")) return "alt мүлде жазылмаған: кей құрал файлдың атауын оқып береді";
  return i.getAttribute("alt").trim() === "" || `alt="${i.getAttribute("alt")}": бұл сурет мағына қоспайды, мәні бос болуы керек`;
  }
- Іздер бірінші мен екінші бөлімнің арасында тұр :: {
  const i = $$("img").find((x) => /(^|\/)izder\.svg$/.test(x.getAttribute("src") || "")), [a, b] = $$("h2");
  if (!i || !b) return "Алдымен екі <h2> бөлімін жазып, арасына izder.svg суретін қой";
  if (i.closest("figure")) return "izder.svg <figure> ішінде тұрмауы керек";
  return !!((a.compareDocumentPosition(i) & 4) && (i.compareDocumentPosition(b) & 4)) || "izder.svg бірінші <h2> тегінен кейін, екіншісінің алдында тұруы керек";
  }
- Екі сурет те ашылды, пропорциясы сақталған :: {
  for (const [f, w, h] of [["jemsalgysh.svg", 240, 200], ["izder.svg", 300, 40]]) {
    const i = $$("img").find((x) => (x.getAttribute("src") || "").split("/").pop() === f);
    if (!i) return `Бетте ${f} суреті жоқ`;
    i.loading = "eager";
    for (let k = 0; k < 20 && !i.complete; k++) await wait(50);
    if (!i.naturalWidth) return `${f} ашылмады, src мәні: ${i.getAttribute("src")}`;
    const a = parseFloat(i.getAttribute("width")), b = parseFloat(i.getAttribute("height"));
    if (!a || !b) return `${f}: width пен height мәнінің екеуі де керек`;
    if (Math.abs(a / b - w / h) > 0.04 * w / h) return `${f}: файлда ені ${w}, биіктігі ${h}, ал бетте ені ${a}, биіктігі ${b}`;
  }
  return true;
  }
- Кемінде үш қадамы бар `<ol>` тізімі бар :: {
  const n = Math.max(0, ...$$("ol").map((o) => [...o.children].filter((x) => x.localName === "li" && text(x)).length));
  return n >= 3 || `<ol> ішіндегі қадам саны: ${n}`;
  }
- Бірінші абзацтағы сілтеме бөлімге түсіреді :: {
  const p = $$("p").find((x) => $("h1") && ($("h1").compareDocumentPosition(x) & 4)), a = p ? p.querySelector("a[href]") : null;
  if (!p) return "<h1> тақырыбынан кейін абзац жоқ";
  if (!a || !text(a)) return "Бірінші абзацта мәтіні бар сілтеме жоқ";
  const h = a.getAttribute("href");
  if (h[0] !== "#" || h.length < 2) return `href="${h}": бет ішіне түсіретін мән # белгісінен басталады, одан кейін id тұрады`;
  return !!document.getElementById(decodeURIComponent(h.slice(1))) || `Бетте id="${h.slice(1)}" деген элемент жоқ`;
  }
=== hints
- Алдымен суретсіз бетті құр: `<title>`, `<h1>`, абзац, екі `<h2>` және `<ol>`. Сосын суреттерді қос, соңында сілтемені.
- Екі суретке бір сұрақ қой: оны өшірсе, оқырман бірдеңе жоғалта ма? Жоғалтпаса, `alt=""`. Сілтеме үшін екінші `<h2>` тегіне `id` бер.
- Іздер: `<img src="izder.svg" alt="" width="300" height="40">`. Сілтеме: `<a href="#jasau">…</a>`, ал тақырып - `<h2 id="jasau">…</h2>`.
=== after
Екі суреттің кодында айырма аз, ал мағынасы екі бөлек: бірі оқылады, бірі аттап өтіледі. Мұндай шешімді әр сурет үшін өзің қабылдайсың, браузер оны білмейді.
:::

:::quiz
1. Мақаланың екі бөлігінің арасында гүл өрнегі тұр, ол мағына қоспайды. `alt` қалай жазылады?
a) `alt="Гүл өрнегі"`
b) `alt=""` !
c) `alt` мүлде жазылмайды
d) `alt="ornek.svg"`
> Бос мән экран оқу құралына «мұны аттап өт» дегенді білдіреді. `alt` мүлде болмаса, кей құрал файлдың атауын оқып береді.

2. Интернет баяу. Суретке жазылған `width` пен `height` не береді?
a) Файлды кішірейтіп, тезірек жеткізеді
b) Суретті тек сондай экранда көрсетеді
c) Орнын алдын ала босатып, мәтінді секіртпейді !
d) Ұсақ суреттің сапасын көтереді
> Браузер суреттің қатынасын файл келмей тұрып біледі. Ал файлдың көлемі өзгермейді: 4 МБ фото `width="100"` болса да, 4 МБ болып жүктеледі.

3. Бет - `blog/tau.html`, сурет - `suret/tau.jpg`. Екі бума қатар тұр. `src` мәні қандай?
a) `suret/tau.jpg`
b) `blog/suret/tau.jpg`
c) `C:\sait\suret\tau.jpg`
d) `../suret/tau.jpg` !
> Жол беттің өз бумасынан басталады, сондықтан алдымен `blog` ішінен шығу керек. `C:\` деп басталған жол сенің компьютеріңде ғана бар.

4. Логотип телефонда да, кең экранда да, қабырғадағы үлкен афишада да анық шығуы керек. Қай формат ыңғайлы?
a) SVG !
b) PNG
c) JPEG
d) WebP
> SVG пішіндерден тұрады, әр өлшемге қайта сызылады. Қалған үшеуінде нүктенің саны шектеулі, үлкейткенде шеттері бұлыңғырланады.

5. Суреттің астында «Торсық, былғарыдан тігілген» деген жазу тұр. Оның `alt` мәні қайсысы?
a) `alt=""`, өйткені астында жазуы бар
b) `alt="Торсық, былғарыдан тігілген"`
c) `alt="torsyq.svg деген сурет"`
d) `alt="Мойны жіңішке қоңыр ыдыс"` !
> `alt` не көрініп тұрғанын айтады, жазу соған жаңа мәлімет қосады. Мәні бос болса, көрмейтін адам суреттің бар екенін де білмейді.

6. `<circle cx="50" cy="20" r="10" />` дөңгелегін төменірек түсіргің келеді. Не өзгертесің?
a) `cy` мәнін кішірейтемін
b) `cy` мәнін үлкейтемін !
c) `cx` мәнін үлкейтемін
d) `r` мәнін үлкейтемін
> SVG парағында `y` жоғарыдан төмен қарай өседі. Математикадағы осьпен шатастырсаң, дөңгелек жоғары кетіп қалады.

7. `<track>` тегі дұрыс, файлы да табылды, бірақ видео қосылғанда жазу көрінбейді, оны ойнатқыштан қолмен қосуға тура келеді. Не жетіспейді?
a) `default` атрибуты !
b) `autoplay` атрибуты
c) `controls` атрибуты
d) `muted` атрибуты
> `default` болса, браузер осы жазуды бірден қосады. `controls` болмаса, ойнатқыштың өзі көрінбес еді, ал ол бар.

8. Дыбысы бар видеоға `autoplay` қойдың. Қазіргі браузерде көбіне не болады?
a) Видео дыбысымен бірден қосылады
b) Бет ашылмайды, қате шығады
c) Видео қосылмай, адамның басуын күтеді !
d) Видео үнсіз ойнап, дыбысы кейін шығады
> Браузерлер күтпеген дыбысты бұғаттайды. Өзі қосылуы керек қысқа видеоға `muted` жазылады, бірақ онда маңызды сөз айтылмауы керек.
:::
