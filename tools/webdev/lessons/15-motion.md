---
stage: css
title: Қозғалыс
lead: Батырма жауап беріп сәл көтеріледі, автобус жолмен жүріп өтеді, хабарлама жиектен сырғып шығады. Осы сабақта CSS-пен қозғалыс жасайсың және оны керек емес адамға тыныштап қоясың.
time: 75
goals:
- Бір күйден екіншісіне `transition` арқылы біртіндеп өту
- Элементті көршілеріне тигізбей жылжыту, үлкейту және бұру
- Өздігінен жүретін анимацияны `@keyframes` арқылы құру
- Қозғалысты азайтуды сұраған адамға тыныш нұсқаны беру
- Қай қасиетті қозғалту браузерге жеңіл екенін айыру
terms:
- өту | transition | Қасиеттің бұрынғы мәннен жаңасына бірден емес, белгілі уақыт ішінде жетуі.
- түрлендіру | transform | Элементтің беттегі орнына тимей, тек суретін жылжыту, үлкейту не бұру.
- жылдамдық қисығы | easing function | Қозғалыстың қай тұсы баяу, қай тұсы тез жүретінін айтатын мән.
- кілт кадр | keyframe | Қозғалыстың белгілі бір сәтіндегі көрінісі: басы, ортасы не соңы.
- анимация | animation | Кадрлар бойынша өздігінен жүретін, қайталана алатын қозғалыс.
- кідіріс | delay | Қозғалыс басталғанша күтетін уақыт.
- қозғалысты азайту | reduced motion | Құрылғының баптауындағы өтініш: бет мүмкіндігінше тыныш болсын.
recap:
- `transition` негізгі ережеге жазылады. Сонда көрініс барғанда да, қайтқанда да біртіндеп өзгереді.
- `translate`, `scale`, `rotate` элементтің суретін ғана өзгертеді, көршілері орнынан қозғалмайды.
- Жауап пен пайда болуға `ease-out`, тоқтамайтын біркелкі қозғалысқа `linear` лайық. Батырма мен мәзірге 0,15-0,3 секунд жетеді.
- `@keyframes` кадрларды сипаттайды, `animation` оларды элементке қосады. Соңғы кадр қалсын десең, `forwards` жаз.
- Көрінбейтін бөлікке `opacity: 0` жетпейді, қасына `visibility: hidden` керек.
- `prefers-reduced-motion: reduce` кезінде қозғалыс тоқтайды, ал мазмұн түгел көрініп тұрады.
- Браузерге `translate`, `scale`, `rotate`, `opacity` жеңіл, ал `width`, `margin`, `top` бүкіл орналасуды қайта есептетеді.
---
## Бірден емес, біртіндеп {#smooth}

Батырманың үстіне тінтуірді апар, телефонда саусағыңмен бас. Автобусқа ешкім тимейді, ол өзі жүріп тұр.

:::live ride
@ height: 250
@ note: Екі жердегі `0.25s` орнына `2s` жаз: батырманың қалай көтерілетіні анық көрінеді. Сосын автобусты екі есе шапшаң жүргіз.
=== index.html
<h1>12-автобус</h1>
<div class="road">
  <div class="lane"><img src="bus.svg" alt="" width="110" height="60"></div>
</div>
<button type="button">Билет алу</button>
=== style.css
button {
  background-color: #b91c1c;
  transition: background-color 0.25s, translate 0.25s;
}

button:hover, button:focus-visible {
  background-color: #7f1d1d;
  translate: 0 -4px;
}

/* .lane жолдың өзімен бірдей ұзын: 100% - жолдың бүкіл ені */
.lane { animation: ride 7s linear infinite; }

@keyframes ride {
  from { translate: -110px; }
  to { translate: 100%; }
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }

.road {
  overflow: hidden;
  margin-bottom: 20px;
  padding-top: 20px;
  border-bottom: 6px solid #64748b;
  background: #e0f2fe;
}

img { display: block; }

button {
  padding: 13px 24px;
  border: 0;
  border-radius: 10px;
  color: white;
  font: inherit;
}
=== bus.svg
<svg xmlns="http://www.w3.org/2000/svg" width="110" height="60" viewBox="0 0 110 60">
  <rect x="2" y="6" width="106" height="44" rx="9" fill="#d9480f"/>
  <path d="M12 15h18v15H12zM35 15h18v15H35zM58 15h18v15H58zM82 15h20v24H82z" fill="#e3f2fd"/>
  <circle cx="28" cy="50" r="9" fill="#1f2937"/>
  <circle cx="82" cy="50" r="9" fill="#1f2937"/>
</svg>
:::

Батырманың екі күйі бар: қалыпты және тінтуір тиген. Біз осы екеуін ғана жаздық, ал аралықтағы кадрларды браузер өзі салды. Қасиеттің жаңа мәнге бірден емес, белгілі уақыт ішінде жетуін **өту** (transition) дейді.

`transition` ішінде қай қасиет қанша уақытта өтетіні жазылады, бірнеше қасиет үтірмен бөлінеді. Толық жазуда төрт бөлігі бар:

```css
button { transition: translate 0.25s ease-out 0.1s; }
```

| Бөлігі | Мұнда | Нені шешеді |
|---|---|---|
| қасиет | `translate` | не өзгергенде біртіндеп жүреді |
| ұзақтығы | `0.25s` | қанша созылады, `250ms` деп те жазылады |
| жылдамдық қисығы | `ease-out` | қай тұсында тез, қай тұсында баяу |
| кідіріс | `0.1s` | қанша күтіп барып басталады |

Алғашқы екеуі жеткілікті. Қасиеттің орнына `all` жазуға да болады, бірақ онда кейін қосқан кез келген өзгерісің өзінен өзі қозғала бастайды. Керегін атап жазған дұрыс.

Келесі мысалда шамды жалауша басқарады: `:checked` деген селектор жалауша қойылып тұрған өрісті таңдайды.

:::predict lamp
@ q: Жалаушаны қойдық, сосын алып тастадық. Шам қалай жанып, қалай өшеді?
@ height: 170
=== index.html
<div class="room">
  <label><input type="checkbox"> Шам</label>
  <div class="lamp"></div>
</div>
=== style.css
.lamp { background-color: #475569; }

.room:has(:checked) .lamp {
  background-color: #facc15;
  transition: background-color 1s;
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
label { display: inline-block; padding: 10px 0; }
.lamp { width: 90px; height: 90px; border-radius: 50%; }
=== options
* Баяу жанады, баяу өшеді
* Бірден жанады, бірден өшеді
*! Баяу жанады, бірден өшеді
* Бірден жанады, баяу өшеді
=== why
Браузер жаңа күйдің `transition` мәніне қарайды. Жалауша қойылғанда ол бар, сондықтан шам баяу жанады. Жалауша алынса, бүкіл ереже күшін жояды, онымен бірге `transition` та кетеді.
:::

:::warn
`transition` жолын `:hover` ішіне жазу. Тінтуір келгенде бәрі әдемі, кеткенде көрініс бірден секіріп қайтады. `transition` негізгі ережеде тұрсын, `:hover` ішінде тек жаңа мәндер қалсын.
:::

## Көршілерге тимей {#transform}

Батырма көтерілгенде жанындағы ештеңе қозғалған жоқ. Мына мысалда үзік сызық әр шаршының беттегі нағыз орнын көрсетіп тұр.

:::live moves
@ height: 150
@ note: `20px -12px` орнына `50% 0` жаз: пайыз элементтің өз енінен есептеледі. Сосын `.turn` ережесіне `scale: 1.4` қос.
=== index.html
<div class="row">
  <div class="home"><p class="move">жылжу</p></div>
  <div class="home"><p class="grow">үлкею</p></div>
  <div class="home"><p class="turn">бұрылу</p></div>
</div>
=== style.css
.move { translate: 20px -12px; }
.grow { scale: 1.25; }
.turn { rotate: 12deg; }
=== look.css
.row {
  display: flex;
  gap: 28px;
  padding: 24px 8px;
  font-family: system-ui, sans-serif;
}

.home { position: relative; }

.home::after {
  content: "";
  position: absolute;
  inset: 0;
  border: 2px dashed #1e293b;
}

.home p {
  width: 80px;
  margin: 0;
  background: #5eead4;
  color: #134e4a;
  line-height: 80px;
  text-align: center;
}
:::

Браузер алдымен бәрін орнына қойып алады, содан кейін ғана дайын суретті жылжытады, үлкейтеді не бұрады. Мұны **түрлендіру** (transform) дейді.

| Қасиет | Мысал | Нәтижесі |
|---|---|---|
| `translate` | `0 -12px` | 12 пиксель жоғары: екінші сан төмен қарай өседі |
| `scale` | `1.25` | төрттен біріне үлкен, `1` - өз өлшемі |
| `rotate` | `12deg` | сағат тілімен 12 градус, кері қарай `-12deg` |
| `transform-origin` | `left` | үлкею мен бұрылу қай нүктеден басталады, жазылмаса - ортасынан |

Басқа біреудің кодында үшеуі бір қасиетке жиналып тұруы мүмкін: `transform: translate(0, -12px) rotate(12deg)`. Екі жазу да дұрыс. Бөлек қасиеттердің артығы - `:hover` ішінде біреуін өзгертсең, қалғандары сақталады.

:::predict layout
@ q: Қатардағы ортаңғы шаршы екі есе үлкейді. Көршілері не істейді?
@ height: 170
=== index.html
<div class="row">
  <span>1</span>
  <span class="big">2</span>
  <span>3</span>
</div>
=== style.css
.big { scale: 2; }
=== look.css
.row { display: flex; gap: 12px; padding: 44px 16px; }

span {
  width: 64px;
  background: #fcd34d;
  font: 700 20px/64px system-ui, sans-serif;
  text-align: center;
}

.big { background: rgb(15 118 110 / 0.75); color: white; }
=== options
* Екі жаққа ығысып, орын береді
*! Орнында қалады, үлкен шаршы оларды жауып тұрады
* Сыймай, келесі жолға түседі
* Өздері кішірейіп, қатарға сыяды
=== why
Орналасу `scale` қосылғанға дейін есептеліп қойған: үш шаршының орны 64 пиксельден. Үлкейген сурет көршілерінің үстіне шығады, ал олардан орын сұрамайды. Орын керек болса, `width` пен `height` өзгереді.
:::

Дәл осы себептен `translate` браузерге де жеңіл. Екі жылжуды қатар салыстыр.

:::live cheap
@ height: 210
@ note: Жалаушаны қой. Сол жақта астындағы мәтін де төмен сырғиды, оң жақта қорап қана жылжып, мәтінді жауып қалады.
=== index.html
<div class="demo">
  <label><input type="checkbox"> Төмен түсіру</label>
  <div class="cols">
    <div><p class="box push">margin-top</p><p>Астындағы мәтін</p></div>
    <div><p class="box move">translate</p><p>Астындағы мәтін</p></div>
  </div>
</div>
=== style.css
.box { transition: margin-top 0.6s, translate 0.6s; }

.demo:has(:checked) .push { margin-top: 44px; }
.demo:has(:checked) .move { translate: 0 44px; }
=== look.css
.demo { min-height: 190px; font-family: system-ui, sans-serif; }
label { display: inline-block; padding: 12px 0; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.cols p { margin: 0; }
.cols .box { margin-bottom: 8px; padding: 12px; background: #115e59; color: white; }
:::

`margin-top` өзгергенде браузер әр кадрда элементтердің орнын қайта есептейді. Экран секундына әдетте 60 рет жаңарады, бір кадрға 16 миллисекундтай ғана тиеді. Әлсіз телефон осыған үлгермесе, қозғалыс үзіліп көрінеді.

| Не қозғалады | Әр кадрдағы жұмыс |
|---|---|
| `translate`, `scale`, `rotate`, `opacity` | дайын суреттерді қайта қабаттастыру |
| `color`, `background-color`, `box-shadow` | элементті қайта бояу |
| `width`, `height`, `margin`, `top`, `font-size` | орналасуды қайта есептеп, сосын қайта бояу |

## Жылдамдық қисығы {#easing}

Ұзақтығы бірдей қозғалыстар да көзге әртүрлі көрінеді. Жарысты бастап көр.

:::live race
@ height: 290
@ note: Жалаушаны қой, сосын алып таста. Соңғы жолдағы `ease-out` орнына `cubic-bezier(0.3, 1.6, 0.6, 1)` жаз: дөңгелек мәреден сәл асып барып қайтады.
=== index.html
<div class="race">
  <label><input type="checkbox"> Старт</label>
  <p>linear</p><div class="run linear"></div>
  <p>ease</p><div class="run ease"></div>
  <p>ease-in</p><div class="run in"></div>
  <p>ease-out</p><div class="run out"></div>
</div>
=== style.css
.run { transition: translate 2s; }
.race:has(:checked) .run { translate: calc(100% - 28px); }

.linear { transition-timing-function: linear; }
.ease { transition-timing-function: ease; }
.in { transition-timing-function: ease-in; }
.out { transition-timing-function: ease-out; }
=== look.css
.race {
  overflow: hidden;
  max-width: 380px;
  padding-right: 48px;
  background: linear-gradient(#334155, #334155) right 48px top / 2px 100% no-repeat;
  font-family: system-ui, sans-serif;
}

label { display: inline-block; padding: 12px 0; }
p { margin: 4px 0; }

.run::before {
  content: "";
  display: block;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #be123c;
}
:::

Төртеуі бірге басталып, бірге бітті: бәріне 2 секунд берілген. Айырмасы жылдамдықтың қалай бөлінгенінде, оны **жылдамдық қисығы** (easing function) шешеді.

| Мәні | Қозғалысы | Қайда лайық |
|---|---|---|
| `ease-out` | тез басталып, баяу тоқтайды | батырманың жауабы, шығатын хабарлама |
| `ease-in` | баяу басталып, үдей түседі | экраннан кететін бөлік |
| `ease-in-out` | екі шеті баяу, ортасы тез | әрі-бері тербелу |
| `linear` | біркелкі | айналатын белгі, тоқтамайтын автобус |

Ештеңе жазбасаң, `ease` алынады: ол `ease-in-out` сияқты, бірақ тезірек басталады. Батырма мен мәзірге 0,15-0,3 секунд жетеді. Одан ұзақ болса, адам беттің жауабын күтіп қалады.

## Кадрлармен сипаттау {#keyframes}

Өту басталуы үшін күй ауысуы керек: тінтуір тиеді, жалауша қойылады. Ал өздігінен басталып, қайталанатын қозғалысты `@keyframes` сипаттайды.

:::live dots
@ height: 110
@ note: `-10px` орнына `-24px` жаз. Сосын екі `animation-delay` жолын өшір: толқын неге жоғалды?
=== index.html
<p>Бос орын ізделіп жатыр</p>
<div class="wait"><span></span><span></span><span></span></div>
=== style.css
.wait span { animation: jump 0.9s ease-in-out infinite; }
.wait span:nth-child(2) { animation-delay: 0.15s; }
.wait span:nth-child(3) { animation-delay: 0.3s; }

@keyframes jump {
  0%, 60%, 100% { translate: 0; }
  30% { translate: 0 -10px; }
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.wait { display: flex; gap: 8px; padding-top: 24px; }
.wait span { width: 16px; height: 16px; border-radius: 50%; background: #6d28d9; }
:::

`@keyframes` ішіндегі пайыз бір айналымның қай сәті екенін, жақшасы сол сәттегі көріністі айтады. Бұл - **кілт кадр** (keyframe), олардың арасын браузер өзі толтырады. `from` мен `to` деген `0%` бен `100%`-дың басқаша жазылуы.

Кадрларды элементке `animation` қасиеті қосады, атауы екі жерде бірдей болуы керек. Үш нүктенің **анимациясы** (animation) ортақ, тек **кідірісі** (delay) бөлек, сондықтан олар кезекпен секіреді. Бір жолда екі уақыт тұрса, біріншісі - ұзақтығы, екіншісі - кідірісі.

| Қасиет | Мәні | Нені шешеді |
|---|---|---|
| `animation-iteration-count` | `3`, `infinite` | неше рет қайталанады |
| `animation-direction` | `alternate` | әр екінші айналым кері жүреді |
| `animation-fill-mode` | `forwards`, `both` | қозғалыс жүрмей тұрғанда қай кадр көрінеді |
| `animation-play-state` | `paused` | сол сәтте тоқтатып қояды |

:::predict end
@ q: Автобус бір секундта 200 пиксель оңға жүрді. Енді қайда тұрады?
@ height: 150
=== index.html
<div class="bus">12</div>
<p>Аялдама осы жерде</p>
=== style.css
.bus { animation: go 1s; }

@keyframes go {
  to { translate: 200px; }
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.bus { width: 80px; border-radius: 8px; background: #d9480f; color: white; line-height: 44px; }
.bus { text-align: center; }
p { margin: 8px 0 0 200px; border-left: 3px solid #334155; padding-left: 8px; }
=== options
*! Басында: бұрынғы орнына секіріп қайтады
* Аялдамада: соңғы кадрда қалады
* Ортада: жолдың жартысында тоқтайды
* Тоқтамайды: қайта-қайта жүре береді
=== why
Анимация біткен соң кадрлары күшін жояды да, элементтің өз стилі қайта көрінеді. Соңғы кадрда қалсын десең, `animation: go 1s forwards` деп жаз. Ал `both` бұған қоса кідіріс кезінде бірінші кадрды ұстап тұрады.
:::

## Жасырын тұрған бөлік {#hidden}

Мәзір, хабарлама, қосымша мәтін ашылғанша көрінбейді. `display: none` мен `display: block` арасында аралық мән жоқ, сондықтан олар бірден ауысады. Біртіндеп ашылсын десең, екі қасиетті жұптап жаз.

:::live rule
@ height: 140
@ note: Екі `visibility` жолын өшіріп, жалаушадан кейін `Tab` пернесін бас: фокус көрінбейтін сілтемеге түседі.
=== index.html
<div class="ticket">
  <label><input type="checkbox"> Ережесін көрсету</label>
  <p class="rule">Билет 60 минут жарамды. <a href="#all">Толығырақ</a></p>
</div>
=== style.css
.rule {
  opacity: 0;
  visibility: hidden;
  translate: 0 -12px;
  transition: opacity 0.3s, visibility 0.3s, translate 0.3s;
}

.ticket:has(:checked) .rule {
  opacity: 1;
  visibility: visible;
  translate: 0;
}
=== look.css
.ticket { font-family: system-ui, sans-serif; }
label { display: inline-block; padding: 12px 0; }
.rule { margin: 0; padding: 16px; border-radius: 10px; background: #fef3c7; }
:::

`opacity: 0` элементті мөлдір ғана қылады, ол әлі орнында: сілтемесі басылады, `Tab` оған тоқтайды, экран оқу құралы оны оқиды. `visibility: hidden` осының бәрін өшіреді.

Оны `transition` ішіне қосқанымыздың да себебі бар. Жасырынғанда `visibility` уақыттың ең соңында ауысады, сондықтан мәтін әуелі баяу өшіп үлгереді.

## Қозғалысты азайту {#calm}

Бірінші мысалдағы автобус тоқтамай жүреді де, оқып отырған адамның назарын бөле береді. Ал кей адамның экрандағы қозғалыстан басы айналып, жүрегі айниды. Міне, сол автобустың түзетілген нұсқасы.

:::live calm
@ height: 170
@ note: Жалаушаны қой: автобус тұрған жерінде тоқтайды. Сосын `reduce` орнына `no-preference` жазып, құрылғысында азайту қосылған адам не көретінін қара.
=== index.html
<div class="page">
  <div class="road">
    <div class="lane"><img src="bus.svg" alt="" width="110" height="60"></div>
  </div>
  <label><input type="checkbox"> Қозғалысты тоқтату</label>
</div>
=== style.css
.lane { animation: ride 7s linear infinite; }

.page:has(:checked) .lane { animation-play-state: paused; }

@media (prefers-reduced-motion: reduce) {
  .lane { animation: none; }
}

@keyframes ride {
  from { translate: -110px; }
  to { translate: 100%; }
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.road { overflow: hidden; padding-top: 20px; background: #e0f2fe; }
.road { border-bottom: 6px solid #64748b; }
img { display: block; }
label { display: inline-block; padding: 12px 0; }
=== bus.svg
<svg xmlns="http://www.w3.org/2000/svg" width="110" height="60" viewBox="0 0 110 60">
  <rect x="2" y="6" width="106" height="44" rx="9" fill="#d9480f"/>
  <path d="M12 15h18v15H12zM35 15h18v15H35zM58 15h18v15H58zM82 15h20v24H82z" fill="#e3f2fd"/>
  <circle cx="28" cy="50" r="9" fill="#1f2937"/>
  <circle cx="82" cy="50" r="9" fill="#1f2937"/>
</svg>
:::

Телефон мен компьютердің баптауында қозғалысты өшіретін ауыстырғыш бар. Адам оны қосса, `prefers-reduced-motion: reduce` шарты орындалады. Бұл - **қозғалысты азайту** (reduced motion) өтініші. Азайту беттің жансыз болуы емес:

- ұшатын, айналатын, үлкейетін нәрсе тоқтайды не бірден соңғы күйінде көрінеді;
- түстің ауысуы сияқты тыныш өзгеріс қала береді;
- мәтін, сурет, батырма түгел сақталады.

Қолжетімділік нұсқаулығының (WCAG) тағы екі талабы бар. Мазмұнмен қатар бес секундтан ұзақ өздігінен қозғалатын нәрсені тоқтататын жол болсын, бізде ол - жалауша. Ал ештеңе бір секундта үш реттен көп жарқылдамасын: ондай жарқыл ұстама тудыруы мүмкін.

:::do
1. Бетіңді Chrome не Edge браузерінде ашып, `F12` бас.
2. `Ctrl + Shift + P` басып, `rendering` деп тер де, `Show Rendering` жолын таңда.
3. `prefers-reduced-motion` тізімінен `reduce` мәнін қой. Бетте не тоқтады? Көрінбей қалған нәрсе жоқ па?
:::

:::task ticket
@ level: 1
@ title: Жауап беретін батырма
=== text
Мектеп театрының бетінде «Орын алу» батырмасы тұр. Ол тінтуірге де, пернетақтаға да жауап берсін.

- Тінтуір тигенде және `:focus-visible` күйінде батырма `translate` арқылы 4 пиксель жоғары көтеріледі, фоны `#1e40af` болады.
- Көтерілу де, түстің ауысуы да 0,15-0,4 секунд созылады. Тінтуір кеткенде батырма дәл солай біртіндеп қайтады.
=== ro index.html
<h1>«Алдар көсе» спектаклі</h1>
<p>Жұма, 18:00, акт залы</p>
<button type="button">Орын алу</button>
=== start style.css
button {
  background-color: #2563eb;
}

/* Тінтуір тиген және фокус түскен күйі */
=== ro look.css
body { margin: 24px; font-family: system-ui, sans-serif; }

button {
  padding: 13px 24px;
  border: 0;
  border-radius: 10px;
  color: white;
  font: inherit;
}
=== ref style.css
button {
  background-color: #2563eb;
  transition: background-color 0.2s, translate 0.2s;
}

/* Тінтуір тиген және фокус түскен күйі */
button:hover, button:focus-visible {
  background-color: #1e40af;
  translate: 0 -4px;
}
=== tests
- Тінтуір тигенде 4 пиксель көтеріледі :: { const b = $("button"), y = rect(b).top; await hover(b); const d = Math.round(y - rect(b).top); return d === 4 || (d < 0 ? "Батырма төмен түсіп кетті: translate қасиетінің екінші саны теріс болсын" : `Батырма ${d} пиксель көтерілді, 4 болуы керек`); }
- Тінтуір тигенде фоны ауысады :: { await hover($("button")); const c = color($("button"), "backgroundColor"); return c === "#1e40af" || `Тінтуір тигенде фоны ${c}, #1e40af болуы керек`; }
- Пернетақтамен келгенде де солай :: { const b = $("button"), y = rect(b).top; await focus(b); const d = Math.round(y - rect(b).top), c = color(b, "backgroundColor"); return (d === 4 && c === "#1e40af") || "Батырмаға Tab арқылы келгенде де көтеріліп, түсі ауысуы керек: :focus-visible селекторын да қос"; }
- Көтерілу біртіндеп жүреді, қайтқанда да :: { const b = $("button"), p = css(b, "transitionProperty").split(", "), d = css(b, "transitionDuration").split(", ").map(parseFloat), i = p.findLastIndex((x) => /^(all|translate|transform)$/.test(x)); if (i < 0 || !d[i % d.length]) return "Қалыпты күйдегі батырманың transition қасиетінде translate жоқ"; const t = d[i % d.length]; return (t >= 0.15 && t <= 0.4) || `Көтерілу ${String(t).replace(".", ",")} секунд созылады, 0,15-0,4 аралығында болсын`; }
- Түсі біртіндеп ауысады, қайтқанда да :: { const b = $("button"), p = css(b, "transitionProperty").split(", "), d = css(b, "transitionDuration").split(", ").map(parseFloat), i = p.findLastIndex((x) => /^(all|background|background-color)$/.test(x)); if (i < 0 || !d[i % d.length]) return "Қалыпты күйдегі батырманың transition қасиетінде фонның түсі жоқ"; const t = d[i % d.length]; return (t >= 0.15 && t <= 0.4) || `Түс ${String(t).replace(".", ",")} секундта ауысады, 0,15-0,4 аралығында болсын`; }
=== hints
- Екі ереже керек: біреуі қалыпты күйге, екіншісі тінтуір тиген күйге. Қайтқанда да баяу болуы үшін `transition` қайсысында тұруы керек?
- Екінші ереженің селекторы: `button:hover, button:focus-visible`. Жоғары көтерілу үшін `translate` қасиетінің екінші саны теріс болады.
- Негізгі ережеге `transition: background-color 0.2s, translate 0.2s;`, екіншісіне `translate: 0 -4px;` қос.
=== after
Екі қасиет `transition` ішінде үтірмен бөлінді, әрқайсысының өз уақыты бар. Фокус селекторын ұмытпаған жақсы: `Tab` арқылы жүретін адам да батырманың жауабын көреді.
:::

:::task spinner
@ level: 1
@ title: Айналатын сақина
=== text
Сурет жүктелгенше беттің ортасында сақина тұрады. Сақинаның өзі дайын, енді оны айналдыр.

- Толық бір айналымы 1 секундқа созылады.
- Жылдамдығы біркелкі: басында да, соңында да баяуламайды.
- Айналу тоқтамайды.
=== ro index.html
<div class="spinner"></div>
<p>Сурет жүктеліп жатыр</p>
=== start style.css
.spinner {

}

/* Айналымның кадрлары */
=== ro look.css
body { margin: 32px; font-family: system-ui, sans-serif; text-align: center; }

.spinner {
  width: 56px;
  height: 56px;
  margin: 0 auto;
  border: 7px solid #cbd5e1;
  border-top-color: #0f766e;
  border-radius: 50%;
}
=== ref style.css
.spinner {
  animation: spin 1s linear infinite;
}

/* Айналымның кадрлары */
@keyframes spin {
  to { rotate: 360deg; }
}
=== tests
- Сақинада анимация бар :: $(".spinner").getAnimations().length > 0 || "Сақина қозғалмай тұр: animation қасиеті мен @keyframes атауын салыстыр"
- Бір айналымы 1 секунд :: { const a = $(".spinner").getAnimations()[0]; if (!a) return "Анимация әлі жоқ"; const d = a.effect.getTiming().duration; return near(d, 1000, 1) || `Бір айналым ${String(d / 1000).replace(".", ",")} секунд, 1 болуы керек`; }
- Толық бұрылады, жылдамдығы біркелкі :: { const s = $(".spinner"), a = s.getAnimations()[0]; if (!a) return "Анимация әлі жоқ"; const turn = (t) => { a.pause(); a.currentTime = t; const c = getComputedStyle(s), m = (/matrix\(([^)]+)/.exec(c.transform) || ["", "1, 0"])[1].split(",").map(Number); return (((parseFloat(c.rotate) || 0) + Math.atan2(m[1], m[0]) * 180 / Math.PI) % 360 + 360) % 360; }; const q = [250, 500, 750].map((t) => Math.round(turn(t))); const ok = (x, y) => near(x, y, 2); return (ok(q[0], 90) && ok(q[1], 180) && ok(q[2], 270)) || (ok(q[0], 270) && ok(q[1], 180) && ok(q[2], 90)) || `Айналымның ширегінде сақина ${q[0]}°, жартысында ${q[1]}° бұрылып тұр. Біркелкі толық айналымда 90° және 180° болады`; }
- Айналу тоқтамайды, кері қайтпайды :: { const a = $(".spinner").getAnimations()[0]; if (!a) return "Анимация әлі жоқ"; const t = a.effect.getTiming(); if (t.iterations !== Infinity) return `Сақина ${t.iterations} рет айналып тоқтайды`; return !/alternate/.test(t.direction) || "alternate сақинаны әр екінші айналымда кері бұрады"; }
=== hints
- Екі бөлік керек: `@keyframes` кадрларды сипаттайды, `.spinner` ішіндегі `animation` оларды іске қосады.
- Бастапқы кадрды жазбауға болады, браузер элементтің қазіргі күйін алады. Соңғы кадрда `rotate: 360deg` тұрсын.
- `animation: spin 1s linear infinite;` мен `@keyframes spin { to { rotate: 360deg; } }`.
=== after
`linear` жазылмаса, `ease` алынып, сақина әр айналымда бір баяулап, бір үдер еді. 360° пен 0° бірдей көрінеді, сондықтан айналымдардың жігі білінбейді.
:::

:::task shake
@ level: 2
@ type: fix
@ title: Секіріп кететін карточкалар
=== text
Асхана мәзірінде тінтуір тиген тағам үлкейеді, бірақ екі ақауы бар: көрші карточкалар мен астындағы жазу орнынан ығысады, ал тінтуір кеткенде бәрі бірден секіріп қайтады. Түзет.

- Тінтуір тиген карточка бұрынғыдан 5%-ға үлкейсін, ал көршілері мен астындағы абзац қозғалмасын.
- Үлкеюі де, қайтуы да 0,3 секундқа созылсын.
=== ro index.html
<div class="menu">
  <article class="dish"><h2>Сорпа</h2><p>650 теңге</p></article>
  <article class="dish"><h2>Палау</h2><p>900 теңге</p></article>
  <article class="dish"><h2>Манты</h2><p>850 теңге</p></article>
</div>
<p class="info">Асхана 11:00-ден 15:00-ге дейін ашық.</p>
=== start style.css
.dish {
  padding: 12px 16px;
}

.dish:hover {
  padding: 16px 20px;
  transition: padding 0.3s;
}
=== ro look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.menu { display: flex; flex-wrap: wrap; gap: 12px; align-items: start; }
.dish { border-radius: 12px; background: #ffedd5; }
h2, p { margin: 0; }
h2 { font-size: 1.1rem; }
.info { margin-top: 20px; }
=== ref style.css
.dish {
  padding: 12px 16px;
  transition: scale 0.3s;
}

.dish:hover {
  scale: 1.05;
}
=== tests
- Тінтуір тиген карточка 5%-ға үлкейеді @w700 :: { const d = $$(".dish")[1], a = rect(d).width; await hover(d); const k = rect(d).width / a; return near(k, 1.05, 0.006) || `Карточка ${Math.round(k * 100)}% болды, 105% болуы керек`; }
- Көршілері орнында тұр @w700 :: { const [a, b, c] = $$(".dish"), x = [rect(a).left, rect(c).left].map(Math.round); await hover(b); const y = [rect(a).left, rect(c).left].map(Math.round); return eq(x, y) || `Оң жақтағы карточка ${Math.abs(y[1] - x[1])} пиксель ығысып кетті`; }
- Астындағы абзац орнында тұр @w700 :: { const p = $(".info"), y = Math.round(rect(p).top); await hover($$(".dish")[0]); const z = Math.round(rect(p).top); return y === z || `Абзац ${Math.abs(z - y)} пиксель жылжыды`; }
- Қайтуы да 0,3 секундқа созылады @w700 :: { const d = $(".dish"), p = css(d, "transitionProperty").split(", "), s = css(d, "transitionDuration").split(", ").map(parseFloat), i = p.findLastIndex((x) => /^(all|scale|transform)$/.test(x)); const t = i < 0 ? 0 : s[i % s.length]; if (!t) return "Қалыпты күйдегі карточкада scale үшін transition жоқ, сондықтан ол бірден қайтады"; return near(t, 0.3, 0.001) || `Ауысу ${String(t).replace(".", ",")} секундқа созылады, 0,3 болуы керек`; }
=== hints
- Карточка не себепті көршісін итереді? `padding` өскен сайын оның беттегі орны да үлкейеді.
- Орнын сақтап, суретін ғана үлкейтетін қасиет бар. 5% қосылса, бұрынғы өлшемнің 1,05 бөлігі шығады.
- `.dish` ішіне `transition: scale 0.3s;`, ал `.dish:hover` ішіне `scale: 1.05;` жаз, екі `padding` жолының біреуі ғана қалсын.
=== after
Екі түзету екі бөлек сұраққа жауап берді: нені қозғалтамыз және ол қай ережеде тұрады. Карточканың көлеңкесі не түсі де ауысса, сол `transition` тізіміне қосылады.
:::

:::task bars
@ level: 2
@ title: Өсетін жолақтар
=== text
Сынып демалыста қайда баратынын дауысқа салды. Нәтижесі дайын, бірақ жолақтар бірден шығып тұр. Бет ашылғанда олар кезекпен өссін.

- Әр жолақ сол жақ шетінен бастап нөлден толық ұзындығына дейін өседі, бұған 0,4-1 секунд кетеді.
- Екінші жолақ біріншіден, үшінші екіншіден кемінде 0,1 секунд кеш басталады.
- Кезегін күтіп тұрған жолақ көрінбейді, өсіп болғаны толық қалпында қалады.
- `width` қозғалмасын, `scale` қолдан.
=== ro index.html
<h1>Сынып қайда барады?</h1>
<ul class="poll">
  <li>Тау: 14 дауыс <span class="bar" style="width: 56%"></span></li>
  <li>Мұражай: 7 дауыс <span class="bar" style="width: 28%"></span></li>
  <li>Кино: 4 дауыс <span class="bar" style="width: 16%"></span></li>
</ul>
=== start style.css
.bar {

}
=== ro look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.poll { padding: 0; list-style: none; }
.poll li { margin-bottom: 16px; }
.bar { display: block; height: 20px; margin-top: 6px; border-radius: 4px; background: #0f766e; }
=== ref style.css
.bar {
  transform-origin: left;
  animation: grow 0.6s ease-out both;
}

.poll li:nth-child(2) .bar { animation-delay: 0.15s; }
.poll li:nth-child(3) .bar { animation-delay: 0.3s; }

@keyframes grow {
  from { scale: 0 1; }
}
=== tests
- Үш жолақ та 0,4-1 секунд қозғалады :: { const d = $$(".bar").map((b) => b.getAnimations()[0]); if (d.some((a) => !a)) return "Кемінде бір жолақта анимация жоқ"; const bad = d.map((a) => a.effect.getTiming().duration / 1000).find((t) => !(t >= 0.4 && t <= 1)); return bad === undefined || `Бір жолақ ${String(bad).replace(".", ",")} секунд өседі, 0,4-1 аралығында болсын`; }
- `width` қозғалмайды :: { const a = $(".bar").getAnimations()[0]; if (!a) return "Анимация әлі жоқ"; return !a.effect.getKeyframes().some((k) => "width" in k || "maxWidth" in k) || "Кадрларда width тұр. Оның орнына scale қолдан"; }
- Нөлден толық ұзындығына дейін өседі :: { for (const b of $$(".bar")) { const a = b.getAnimations()[0]; if (!a) return "Анимация әлі жоқ"; const t = a.effect.getTiming(); a.pause(); a.currentTime = t.delay + 1; const x = rect(b).width; a.currentTime = t.delay + t.duration / 2; const y = rect(b).width; a.currentTime = t.delay + t.duration - 1; const z = rect(b).width; const full = b.offsetWidth; if (x > full * 0.1) return `Өсудің басында жолақ ${Math.round(x)} пиксель, нөлге жақын болуы керек`; if (!(y > x && y < z && near(z, full, full * 0.03))) return `Соңында жолақ ${Math.round(z)} пиксель, ал толық ұзындығы ${full}`; } return true; }
- Сол жақ шеті орнынан қозғалмайды :: { const b = $(".bar"), a = b.getAnimations()[0]; if (!a) return "Анимация әлі жоқ"; const t = a.effect.getTiming(), x = b.parentElement.getBoundingClientRect().left; a.pause(); a.currentTime = t.delay + t.duration / 3; const d = Math.round(rect(b).left - x); return Math.abs(d) <= 1 || `Жолақтың сол жақ шеті ${d} пиксель ішке кіріп тұр: ол ортасынан өсіп жатыр`; }
- Жолақтар кезекпен басталады :: { const d = $$(".bar").map((b) => b.getAnimations()[0]).map((a) => (a ? a.effect.getTiming().delay : 0)); return (d[1] - d[0] >= 99.9 && d[2] - d[1] >= 99.9) || `Кідірістері ${d.map((x) => String(x / 1000).replace(".", ",")).join("; ")} секунд: келесісі кемінде 0,1 секунд кеш басталсын`; }
- Күтіп тұрған жолақ көрінбейді, соңында толық қалады :: { const b = $$(".bar")[2], a = b.getAnimations()[0]; if (!a) return "Анимация әлі жоқ"; const t = a.effect.getTiming(); a.pause(); a.currentTime = Math.max(0, t.delay / 2); if (t.delay > 0 && rect(b).width > 1 && css(b, "opacity") !== "0") return "Үшінші жолақ кезегі келмей тұрып толық көрініп тұр: animation-fill-mode керек"; if (t.iterations === Infinity) return "Жолақ бір-ақ рет өсуі керек"; a.finish(); return near(rect(b).width, b.offsetWidth, 1) || "Анимация біткен соң жолақ толық ұзындығында қалмады"; }
=== hints
- Бір кадр жеткілікті: `from`. Соңғы күйін жазбасаң, жолақтың өз көрінісі алынады. Бірақ `scale` ортасынан үлкейетінін ұмытпа.
- Енін ғана нөл қылу үшін `scale` екі сан алады: `scale: 0 1`. Кезек `li:nth-child(…)` пен `animation-delay` арқылы шығады, ал күту кезінде бірінші кадрды `both` ұстап тұрады.
- `.bar { transform-origin: left; animation: grow 0.6s ease-out both; }`, сосын екінші және үшінші жолаққа `0.15s` пен `0.3s` кідіріс бер.
=== after
`both` болмаса, екінші жолақ әуелі толық көрініп, сосын кенет жоғалып, қайта өсер еді. Санды жолақтың ұзындығымен қатар мәтінмен де жазып қойғаны дұрыс: анимацияны көрмеген адам да нәтижені біледі.
:::

:::task quiet
@ level: 2
@ title: Тыныш нұсқа
=== text
Қысқы жәрмеңкенің бетінде жұлдызша тоқтамай тербеледі, ұсыныстар астынан көтеріліп шығады. Қозғалысты азайтуды сұраған адамға бөлек нұсқа жаз.

Азайту қосылғанда:

- бетте бірде-бір анимация жүрмейді;
- екі ұсыныс та бірден өз орнында, толық көрініп тұрады.

Азайту қосылмаса, бәрі бұрынғыдай қозғалады.
=== ro index.html
<h1><span class="star"></span> Қысқы жәрмеңке</h1>
<div class="deals">
  <article class="deal"><h2>Киіз қалпақ</h2><p>4500 теңге</p></article>
  <article class="deal"><h2>Ағаш шана</h2><p>9000 теңге</p></article>
</div>
=== start style.css
.star { animation: swing 1.2s ease-in-out infinite alternate; }

.deal {
  opacity: 0;
  translate: 0 40px;
  animation: rise 0.6s ease-out forwards;
}

.deal:nth-child(2) { animation-delay: 0.2s; }

@keyframes swing {
  from { rotate: -20deg; }
  to { rotate: 20deg; }
}

@keyframes rise {
  to { opacity: 1; translate: 0; }
}

/* Қозғалысты азайтуды сұраған адамға */
=== ro look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.deals { display: flex; flex-wrap: wrap; gap: 12px; }
.deal { padding: 4px 20px; border-radius: 12px; background: #e0e7ff; }

.star {
  display: inline-block;
  width: 26px;
  height: 26px;
  background: #ca8a04;
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
}
=== ref style.css
.star { animation: swing 1.2s ease-in-out infinite alternate; }

.deal {
  opacity: 0;
  translate: 0 40px;
  animation: rise 0.6s ease-out forwards;
}

.deal:nth-child(2) { animation-delay: 0.2s; }

@keyframes swing {
  from { rotate: -20deg; }
  to { rotate: 20deg; }
}

@keyframes rise {
  to { opacity: 1; translate: 0; }
}

/* Қозғалысты азайтуды сұраған адамға */
@media (prefers-reduced-motion: reduce) {
  .star, .deal { animation: none; }

  .deal {
    opacity: 1;
    translate: 0;
  }
}
=== tests
- Азайту қосылса, ештеңе қозғалмайды :: { await motion("reduce"); const n = document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime > 100).length; return n === 0 || `Азайту қосылып тұрса да, ${n} анимация жүріп жатыр`; }
- Азайту қосылса, екі ұсыныс та көрініп тұр :: { await motion("reduce"); document.getAnimations().forEach((a) => { if (a.effect.getComputedTiming().endTime <= 100) a.finish(); }); const bad = $$(".deal").find((d) => parseFloat(css(d, "opacity")) < 0.99); return !bad || `«${text(bad.querySelector("h2"))}» ұсынысының opacity мәні ${css(bad, "opacity")}: анимация өшкен соң оны көрсететін ештеңе қалмады`; }
- Азайту қосылса, ұсыныстар өз орнында :: { const box = rect($(".deals")).top; await motion("reduce"); document.getAnimations().forEach((a) => { if (a.effect.getComputedTiming().endTime <= 100) a.finish(); }); const d = Math.round(rect($(".deal")).top - box); return Math.abs(d) <= 1 || `Ұсыныс өз орнынан ${d} пиксель төмен тұр`; }
- Әдеттегі адамға жұлдызша тербеле береді :: { await motion("no-preference"); const a = $(".star").getAnimations()[0]; return (!!a && a.effect.getTiming().iterations === Infinity) || "Азайту сұралмаса, жұлдызша бұрынғыдай тербелуі керек"; }
- Әдеттегі адамға ұсыныстар көтеріліп шығады :: { await motion("no-preference"); return $$(".deal").every((d) => { const a = d.getAnimations()[0]; return a && a.effect.getTiming().duration === 600; }) || "Азайту сұралмаса, ұсыныстар бұрынғыдай 0,6 секундта шығуы керек"; }
=== hints
- Файлдың соңына `@media (prefers-reduced-motion: reduce)` блогын қос. Ішінде анимацияны өшіретін мән қайсысы?
- `animation: none` жазған соң бетті қара: ұсыныстар қайда кетті? Негізгі ережеде `opacity: 0` тұр, оны 1-ге жеткізетін анимация енді жоқ.
- Блок ішінде екі ереже болсын: `.star, .deal { animation: none; }` және `.deal { opacity: 1; translate: 0; }`.
=== after
Анимацияны өшіргенде мазмұн да бірге жоғалып кете жаздады. Мұндай қатені жөндеуден гөрі болдырмаған оңай: негізгі ережеде дайын көрініс тұрсын, ал жасырын бастапқы күй `from` кадрына жазылсын.
:::

:::task notice
@ level: 2
@ title: Сырғып шығатын хабарлама
=== text
Асхананың экранында жалауша қойылса, төменнен хабарлама сырғып шығуы керек. Оның орны дайын: `look.css` оны төменгі оң жақ бұрышқа қойған.

Жалауша қойылмай тұрғанда:

- `.notice` толығымен экранның төменгі шетінен тысқары тұрады;
- `visibility` мәні `hidden`, яғни ішіндегі сілтемеге `Tab` түспейді.

Жалауша қойылғанда ол өз орнына шығып, көрінеді. Шығуы да, кетуі де 0,2-0,5 секундта біртіндеп жүреді.
=== ro index.html
<h1>Асхана</h1>
<label><input type="checkbox" id="ready"> 17-тапсырыс дайын</label>
<div class="notice">
  3-терезеге кел. <a href="#map">Қай жерде?</a>
</div>
=== start style.css
.notice {

}

body:has(#ready:checked) .notice {

}
=== ro look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
label { display: inline-block; padding: 12px 0; }

.notice {
  position: fixed;
  right: 16px;
  bottom: 16px;
  padding: 16px 20px;
  border-radius: 12px;
  background: #14532d;
  color: white;
}

.notice a { color: #bbf7d0; }
=== ref style.css
.notice {
  visibility: hidden;
  translate: 0 200%;
  transition: translate 0.3s ease-out, visibility 0.3s;
}

body:has(#ready:checked) .notice {
  visibility: visible;
  translate: 0;
}
=== tests
- Әуелі экраннан тысқары тұрады :: { if (css($(".notice"), "display") === "none") return "display: none біртіндеп ауыспайды: хабарламаны translate пен visibility арқылы жасыр"; const y = Math.round(innerHeight - rect($(".notice")).top); return y <= 0 || `Хабарламаның ${y} пикселі әлі экранда көрініп тұр: төменірек түсір`; }
- Жасырын кезде сілтемесіне `Tab` түспейді :: css($(".notice"), "visibility") === "hidden" || "Экраннан тыс тұрса да, сілтеме Tab тізімінде қалды: visibility керек"
- Жалауша қойылса, өз орнына шығады :: { await check($("#ready"), true); const d = Math.round(innerHeight - rect($(".notice")).bottom); if (css($(".notice"), "visibility") !== "visible") return "Жалауша қойылды, бірақ visibility әлі hidden"; return near(d, 16, 1) || `Хабарлама төменгі шеттен ${d} пиксельде тұр, 16 болуы керек`; }
- Жалауша алынса, қайта жасырынады :: { await check($("#ready"), true); await check($("#ready"), false); return (rect($(".notice")).top >= innerHeight && css($(".notice"), "visibility") === "hidden") || "Жалауша алынған соң хабарлама қайта жасырынуы керек"; }
- Екі бағытта да біртіндеп жүреді :: { const go = () => { const n = $(".notice"), p = css(n, "transitionProperty").split(", "), d = css(n, "transitionDuration").split(", ").map(parseFloat); return [/^(all|translate|transform)$/, /^(all|visibility)$/].map((r) => { const i = p.findLastIndex((x) => r.test(x)); return i < 0 ? 0 : d[i % d.length]; }); }; const a = go(); await check($("#ready"), true); const b = go(); if (!a[0] || !b[0]) return "translate екі бағытта да біртіндеп өзгеруі керек: transition негізгі ережеде тұр ма?"; if (!a[1]) return "visibility transition тізімінде жоқ: хабарлама кеткенде бірден жоғалып қалады"; return [a[0], b[0]].every((t) => t >= 0.2 && t <= 0.5) || `Қозғалыс ${String(a[0]).replace(".", ",")} секунд, 0,2-0,5 аралығында болсын`; }
=== hints
- Негізгі ереже - жасырын күй, екіншісі - ашық күй. Экранның түбіне түсіру үшін `translate` қасиетінің екінші санын оң қыл.
- `translate` ішіндегі пайыз хабарламаның өз биіктігінен алынады. Төменгі шеттен 16 пиксель жоғары тұрғандықтан, `100%` аздық етеді.
- Негізгі ереже: `visibility: hidden; translate: 0 200%; transition: translate 0.3s ease-out, visibility 0.3s;`. Ашық күйінде екі қасиет те қалыпты мәніне қайтады.
=== after
`visibility` кеткенде қозғалыстың соңында ғана ауысады, сондықтан хабарлама көзден сырғып барып жоғалады. `translate` ішіндегі пайыз хабарламаның мәтіні ұзарса да жарай береді.
:::

:::task drawer
@ level: 3
@ title: Жиектен шығатын мәзір
=== text
Жорық клубының бетіне телефонға арналған мәзір керек. HTML дайын, «Мәзір» деген жалауша жоғарғы жолақта тұр. Жолақтың биіктігі - 56 пиксель.

Тар экранда:

- `.panel` экранға бекітілген, сол жақ шетте тұрады, ені 280 пиксельден аспайды, жоғарғы жолақтың астынан басталады;
- жабық кезде толығымен сол жақ шеттің ар жағында, `visibility` мәні `hidden`;
- жалауша қойылса, өз орнына сырғып шығады. Екі бағытта да 0,2-0,4 секунд.

Ені 700 пиксельден бастап:

- `.panel` кәдімгі жолақ сияқты тұрады: сілтемелері бір қатарда, жалаушасыз-ақ көрініп тұр, мәтінді жаппайды;
- `.switch` көрінбейді.

Қозғалысты азайту қосылса, мәзір бірден ашылып, бірден жабылады.
=== ro index.html
<header class="top">
  <strong>Жорық клубы</strong>
  <label class="switch"><input type="checkbox" id="menu"> Мәзір</label>
</header>
<nav class="panel">
  <a href="#trips">Жорықтар</a>
  <a href="#list">Не алу керек</a>
  <a href="#lead">Жетекшілер</a>
</nav>
<main>
  <h1>Сенбідегі жорық</h1>
  <p>Кездесу орны - мектеп қақпасы, 8:00. Су мен жеңіл тамақ ал.</p>
</main>
=== start style.css
/* Телефондағы жабық мәзір */
.panel {

}

/* Ашық мәзір */


/* Кең экран */


/* Қозғалысты азайту */
=== ro look.css
body { margin: 0; font-family: system-ui, sans-serif; }

.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 56px;
  padding: 0 16px;
  background: #14532d;
  color: white;
}

.switch { padding: 12px 0; }
.panel { box-sizing: border-box; padding: 8px 16px; background: #dcfce7; }
.panel a { display: block; padding: 13px 0; color: #14532d; }
main { padding: 0 16px; }
=== ref style.css
/* Телефондағы жабық мәзір */
.panel {
  position: fixed;
  top: 56px;
  bottom: 0;
  left: 0;
  width: 240px;
  visibility: hidden;
  translate: -100%;
  transition: translate 0.3s ease-out, visibility 0.3s;
}

/* Ашық мәзір */
body:has(#menu:checked) .panel {
  visibility: visible;
  translate: 0;
}

/* Кең экран */
@media (min-width: 700px) {
  .switch { display: none; }

  .panel {
    position: static;
    display: flex;
    gap: 24px;
    width: auto;
    visibility: visible;
    translate: 0;
  }
}

/* Қозғалысты азайту */
@media (prefers-reduced-motion: reduce) {
  .panel { transition: none; }
}
=== tests
- Жабық мәзір экраннан тысқары, жасырын @w360 :: { const r = rect($(".panel")); if (r.right > 0) return `Жабық мәзірдің ${Math.round(r.right)} пикселі экранда көрініп тұр`; return css($(".panel"), "visibility") === "hidden" || "Жабық мәзірдің сілтемелеріне Tab әлі түседі: visibility керек"; }
- Жалауша қойылса, сол жақ шетке шығады @w360 :: { await check($("#menu"), true); const p = $(".panel"), r = rect(p); if (css(p, "visibility") !== "visible") return "Мәзір әлі жасырын тұр"; if (css(p, "position") !== "fixed") return "Мәзір экранға бекітілсін: position мәні fixed болуы керек"; if (Math.abs(r.left) > 1) return `Мәзір сол жақ шеттен ${Math.round(r.left)} пиксельде тұр`; if (r.width > 280.5) return `Мәзірдің ені ${Math.round(r.width)} пиксель, 280-нен аспасын`; return (r.top >= 55 && r.top <= 57) || `Мәзір ${Math.round(r.top)} пиксельден басталады, жолақтың астынан, 56-дан басталуы керек`; }
- Екі бағытта да 0,2-0,4 секунд сырғиды @w360 :: { const go = () => { const n = $(".panel"), p = css(n, "transitionProperty").split(", "), d = css(n, "transitionDuration").split(", ").map(parseFloat); return [/^(all|translate|transform)$/, /^(all|visibility)$/].map((r) => { const i = p.findLastIndex((x) => r.test(x)); return i < 0 ? 0 : d[i % d.length]; }); }; const a = go(); await check($("#menu"), true); const b = go(); if (![a[0], b[0]].every((t) => t >= 0.2 && t <= 0.4)) return `Ашылуы ${String(b[0]).replace(".", ",")}, жабылуы ${String(a[0]).replace(".", ",")} секунд: екеуі де 0,2-0,4 аралығында болсын`; return a[1] > 0 || "visibility transition тізімінде жоқ: мәзір жабылғанда бірден жоғалып қалады"; }
- Бет бүйірге жылжымайды @w360 :: { const a = document.documentElement.scrollWidth; await check($("#menu"), true); const b = document.documentElement.scrollWidth; return (a <= 360 && b <= 360) || `Мазмұнның ені ${Math.max(a, b)} пиксель болып кетті`; }
- Кең экранда мәзір ашық, бір қатарда @w900 :: { const p = $(".panel"), r = $$(".panel a").map(rect); if (css(p, "visibility") !== "visible" || rect(p).right <= 0) return "Кең экранда мәзір жалаушасыз көрініп тұруы керек"; if (!(near(r[0].top, r[1].top, 2) && near(r[1].top, r[2].top, 2) && r[0].right <= r[1].left + 1)) return "Сілтемелер бір қатарда тұруы керек"; return rect(p).bottom <= rect($("main")).top + 1 || "Мәзір мәтінді жауып тұр: кең экранда position мәнін қалпына келтір"; }
- Кең экранда жалауша көрінбейді @w900 :: !visible($(".switch")) || "Кең экранда .switch керек емес, оны жасыр"
- Қозғалысты азайту қосылса, мәзір бірден ашылады @w360 :: { await motion("reduce"); const s = Math.max(...css($(".panel"), "transitionDuration").split(", ").map(parseFloat)); if (s > 0.01) return `Азайту қосылса да, ауысу ${String(s).replace(".", ",")} секундқа созылады`; await check($("#menu"), true); return (Math.abs(rect($(".panel")).left) <= 1 && css($(".panel"), "visibility") === "visible") || "Азайту қосылғанда да мәзір ашылуы керек"; }
=== hints
- Алдымен қозғалыссыз ашық мәзірді орнат: `position: fixed`, `top: 56px`, `bottom: 0`, `left: 0`, `width: 240px`. Содан кейін жабық күйін жаз.
- Жабық күйі: `translate: -100%` мен `visibility: hidden`. Ашық күйінің селекторы - `body:has(#menu:checked) .panel`. Кең экранда осы қасиеттердің бәрін қалпына келтіру керек: `position: static`, `visibility: visible`, `translate: 0`.
- Екі `@media` блогы файлдың соңында тұрсын: `(min-width: 700px)` ішінде `.panel { display: flex; … }`, ал `(prefers-reduced-motion: reduce)` ішінде `.panel { transition: none; }`.
=== after
Бір элемент экранға бекітілген панельден кәдімгі жолаққа айналды. Азайту қосылғанда мәзір жұмыс істей береді, тек сырғымайды: қозғалыс - көмекші, ал мазмұн онсыз да жетуі керек.
:::

:::task snow
@ level: 3
@ title: Ауа райының белгісі
=== text
Болжам бетіндегі сурет дайын: бұлт пен үш қар ұшқыны. Оларды өзіңше қозғалт. Уақыты мен жолын өзің таңдайсың, бірақ мына шарттар сақталсын:

- `.cloud` тоқтамай, әрі-бері жүзеді. Екі шеткі орнының арасы кемінде 20 пиксель, бір бағытқа жүруі кемінде 2 секунд, ешбір жерде секірмейді.
- Әр `.flake` тоқтамай, жоғарыдан төмен кемінде 60 пиксель түседі.
- Үш ұшқын бір мезгілде түспейді: кідірісі не ұзақтығы бөлек.
- Кадрларда `translate`, `scale`, `rotate`, `transform`, `opacity` қана қозғалады.
- Қозғалысты азайту қосылса, бәрі тоқтайды, ал бұлт пен ұшқындар аспанда көрініп тұрады.
=== ro index.html
<section class="weather">
  <div class="sky">
    <div class="cloud"></div>
    <span class="flake"></span>
    <span class="flake"></span>
    <span class="flake"></span>
  </div>
  <p>Бүгін −7°, жапалақтап қар жауады</p>
</section>
=== start style.css
/* Бұлт */


/* Қар */


/* Кадрлар */


/* Қозғалысты азайту */
=== ro look.css
.weather { max-width: 340px; font-family: system-ui, sans-serif; }

.sky {
  position: relative;
  overflow: hidden;
  height: 190px;
  border-radius: 16px;
  background: linear-gradient(#1e3a5f, #5b7fa6);
}

.cloud {
  position: absolute;
  top: 44px;
  left: 80px;
  width: 150px;
  height: 40px;
  border-radius: 40px;
  background: #f1f5f9;
}

.cloud::before {
  content: "";
  position: absolute;
  bottom: 12px;
  left: 38px;
  width: 64px;
  height: 56px;
  border-radius: 50%;
  background: #f1f5f9;
}

.flake {
  position: absolute;
  top: 90px;
  left: 100px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: white;
}

.flake:nth-child(3) { left: 150px; }
.flake:nth-child(4) { left: 200px; }
=== ref style.css
/* Бұлт */
.cloud { animation: drift 4s ease-in-out infinite alternate; }

/* Қар */
.flake { animation: fall 3s linear infinite; }
.flake:nth-child(3) { animation-delay: -1s; }
.flake:nth-child(4) { animation-delay: -2s; }

/* Кадрлар */
@keyframes drift {
  from { translate: -24px; }
  to { translate: 24px; }
}

@keyframes fall {
  80% { opacity: 1; }
  to { translate: 14px 95px; opacity: 0; }
}

/* Қозғалысты азайту */
@media (prefers-reduced-motion: reduce) {
  .cloud, .flake { animation: none; }
}
=== tests
- Бұлт әрі-бері баяу жүзеді :: { const c = $(".cloud"), a = c.getAnimations()[0]; if (!a) return "Бұлтта анимация жоқ"; const t = a.effect.getTiming(); if (t.iterations !== Infinity) return "Бұлт тоқтап қалады: анимация шексіз қайталансын"; const alt = /alternate/.test(t.direction), P = t.duration * (alt ? 2 : 1); const z = t.delay < 0 ? t.delay + P * Math.ceil(-t.delay/P) : t.delay; a.pause(); const at = (x) => { a.currentTime = z + x; return rect(c).left; }; const xs = Array.from({ length: 41 }, (_, i) => at((P * i) / 40 - (i === 40 ? 1 : 0))); const d = Math.max(...xs) - Math.min(...xs); if (d < 19.5) return `Бұлт ${Math.round(d)} пиксель ғана жылжиды, кемінде 20 керек`; if (P / 2 < 1999) return `Бұлт бір бағытқа ${String(P / 2000).replace(".", ",")} секунд жүреді, кемінде 2 болсын`; return Math.abs(xs[40] - xs[0]) <= 3 || "Бұлт айналым біткенде кері секіреді: alternate қос не соңғы кадрды біріншісіне теңе"; }
- Үш ұшқын да тоқтамай жауады :: { for (const f of $$(".flake")) { const a = f.getAnimations()[0]; if (!a) return "Кемінде бір ұшқында анимация жоқ"; const t = a.effect.getTiming(); if (t.iterations !== Infinity) return "Ұшқын бір рет түсіп тоқтайды: анимация шексіз қайталансын"; const P = t.duration * 2, z = t.delay < 0 ? t.delay + P * Math.ceil(-t.delay/P) : t.delay; a.pause(); const at = (x) => { a.currentTime = z + x; return rect(f).top; }; const down = /reverse/.test(t.direction) ? at(1) - at(t.duration - 1) : at(t.duration - 1) - at(1); if (Math.abs(down) < 59) return `Ұшқын ${Math.round(Math.abs(down))} пиксель ғана түседі, кемінде 60 керек`; if (at(t.duration * 0.6) < at(t.duration * 0.2)) return "Ұшқын төменнен жоғары ұшып барады"; } return true; }
- Ұшқындар бір мезгілде түспейді :: { const k = $$(".flake").map((f) => f.getAnimations()[0]).map((a) => (a ? a.effect.getTiming().delay + "/" + a.effect.getTiming().duration : "")); return new Set(k).size === 3 || "Үш ұшқынның уақыты бірдей: әрқайсысына бөлек кідіріс не ұзақтық бер"; }
- Кадрларда тек жеңіл қасиеттер :: { const all = document.getAnimations(); if (!all.length) return "Анимация әлі жоқ"; const ok = ["offset", "computedOffset", "easing", "composite", "translate", "scale", "rotate", "transform", "opacity"]; const bad = all.flatMap((a) => a.effect.getKeyframes()).flatMap(Object.keys).find((k) => !ok.includes(k)); return !bad || `Кадрларда ${bad} тұр: оның орнына translate, scale, rotate не opacity қолдан`; }
- Азайту қосылса, бәрі тоқтайды :: { await motion("reduce"); const n = document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime > 100).length; return n === 0 || `Азайту қосылып тұрса да, ${n} анимация жүріп жатыр`; }
- Азайту қосылғанда бәрі көрініп тұр :: { await motion("reduce"); if (document.getAnimations().some((a) => a.effect.getComputedTiming().endTime > 100)) return "Алдымен анимацияларды тоқтат"; const s = rect($(".sky")); const bad = [$(".cloud"), ...$$(".flake")].find((e) => { const r = rect(e); return parseFloat(css(e, "opacity")) < 0.5 || r.width < 2 || r.bottom <= s.top || r.top >= s.bottom || r.right <= s.left || r.left >= s.right; }); return !bad || `.${bad.className} көрінбей қалды: қозғалыссыз күйінде ол аспанда тұруы керек`; }
=== hints
- Екі бөлек `@keyframes` керек. Бұлтқа барып-қайту, ұшқынға жоғарыдан төмен түсу мен қайта басынан бастау лайық.
- Бұлтқа `animation: drift 4s ease-in-out infinite alternate;` жарайды. Ұшқындардың кідірісін теріс қылсаң (`-1s`), олар күтпей, жолдың ортасынан бастап түсе береді.
- Ұшқынның кадры: `to { translate: 14px 95px; opacity: 0; }`. Соңында азайту блогы: `.cloud, .flake { animation: none; }`.
=== after
Негізгі ережеде дайын сурет тұр, ал кадрлар оған тек қозғалыс қосады, сондықтан азайту блогына бір жол жетті. Нағыз бетте мұндай белгінің қасына тоқтататын батырма да керек: ол бес секундтан ұзақ қозғалады.
:::

:::quiz
1. Тінтуір келгенде карточканың түсі баяу, кеткенде бірден ауысады. Нені түзетесің?
a) `transition` жолын негізгі ережеге көшіремін !
b) `:hover` ішіндегі уақытты ұзартамын
c) Ережеге `animation-direction: alternate` қосамын
d) `:hover` орнына `:active` жазамын
> Тінтуір кеткенде `:hover` ережесі түгел күшін жояды, ішіндегі `transition` та бірге кетеді. Уақытты ұзартсаң, келгендегі қозғалыс қана баяулайды.

2. Тінтуір тиген карточка үлкейгенде көршілері ығысып кетеді. Қай жазу оларды орнында қалдырады?
a) `width: 110%`
b) `padding: 24px`
c) `scale: 1.1` !
d) `font-size: 1.1em`
> `scale` дайын суретті ғана үлкейтеді, беттегі орын бұрынғыша қалады. Қалған үшеуі қораптың өлшемін өзгертеді, сондықтан қатар қайта орналасады.

3. Хабарлама `animation: rise 0.5s` арқылы көтеріліп шықты да, бірден бастапқы орнына секіріп түсті. Не жетіспейді?
a) `infinite`
b) `linear`
c) `alternate`
d) `forwards` !
> Анимация біткен соң кадрлар күшін жояды, ал `forwards` соңғысын ұстап қалады. `infinite` қозғалысты қайталай береді, хабарлама бәрібір секіреді.

4. Үш нүкте кезекпен емес, бірге секіріп тұр. Толқын шығуы үшін не істейсің?
a) Әр нүктеге бөлек `@keyframes` жазамын
b) Әр нүктеге бөлек `animation-delay` беремін !
c) Үшеуіне ортақ `animation-delay` беремін
d) Бәріне `ease-in-out` қисығын қоямын
> Қозғалысы бірдей, тек басталатын сәті бөлек болуы керек. Ортақ кідіріс үшеуін де бірдей кешіктіреді, олар бәрібір бірге секіреді.

5. Жүктелу сақинасына `animation: spin 1s infinite` жазылды, қисығы көрсетілмеген. Ол қалай айналады?
a) Тұрақты жылдамдықпен, үзіліссіз
b) Бір айналып, сол жерде тоқтайды
c) Әр екінші айналымда кері бұрылады
d) Әр айналымда бір үдеп, бір баяулайды !
> Қисық жазылмаса, `ease` алынады, ал ол әр айналымда басынан басталады. Біркелкі айналу үшін `linear` керек.

6. Азайту блогына `.card { animation: none; }` жазылды да, карточкалар мүлде көрінбей қалды. Себебі неде?
a) `animation: none` элементті беттен алып тастайды
b) Негізгі ережеде `opacity: 0` тұр, оны анимация ғана өзгертетін !
c) Азайту қосылғанда браузер карточкаларды жасырады
d) Медиа сұрау негізгі ережеден төмен тұр
> `animation: none` тек қозғалысты өшіреді, элементтің өз стилі қалады. Ол стильде карточка мөлдір болса, блокқа `opacity: 1` де керек.

7. Әлсіз телефонда өсетін жолақ үзіліп қозғалады: кадрларда `width` 0-ден 100%-ға дейін өзгереді. Алдымен нені байқап көресің?
a) `width` орнына `scale` қолданамын !
b) Ұзақтығын 5 секундқа созамын
c) `width` қасына `height` қосамын
d) Қисығын `ease-in` деп ауыстырамын
> `width` әр кадрда орналасуды қайта есептетеді, `scale` ондай жұмыс сұрамайды. Ұзақтығы мен қисығы өзгерсе де, бір кадрдағы жұмыс сол күйі қалады.

8. Жабық мәзір `opacity: 0` арқылы ғана жасырылған. Пернетақтамен жүретін адамға не болады?
a) `Tab` мәзірді аттап өтеді
b) Мәзір бірінші `Tab` басылғанда ашылады
c) Фокус көрінбейтін сілтемелерге түсе береді !
d) Бет сол жаққа жылжып кетеді
> Мөлдір элемент орнында қалады, сілтемелері де басылады. Адам фокустың қайда кеткенін көрмейді, сондықтан қасына `visibility: hidden` керек.
:::
