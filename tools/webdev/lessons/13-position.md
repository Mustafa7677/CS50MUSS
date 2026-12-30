---
stage: css
title: Орналастыру және қабаттар
lead: Сурет бұрышындағы белгі, айналдырғанда қозғалмайтын тақырып, батырмадағы хабар саны. Мұндай элементтер кәдімгі қатарға сыймайды. Олардың қайда тұратынын да, қайсысы үстінде болатынын да осы сабақта өзің шешесің.
time: 80
goals:
- Белгіні карточканың керек бұрышына қою
- Абсолют элемент қай қораптан өлшенетінін алдын ала айту
- Айналдырғанда тақырыпты жоғарғы шетке жабыстыру
- Экранға бекітілген жолақ мазмұнды жаппайтындай орын қалдыру
- Қабаттардың ретін басқару және мәзір неге астында қалғанын табу
terms:
- қалыпты ағын | normal flow | Элементтердің HTML ретімен бірінен соң бірі тұратын әдеттегі тәртібі.
- қатысты орналасу | relative positioning | Элемент өз орнынан жылжиды, ал сол орын бос сақталады.
- абсолют орналасу | absolute positioning | Элемент көршілерінің арасынан шығады, орны жабылады, шеттері тірек қораптан өлшенеді.
- тірек қорап | containing block | Абсолют элементтің `top`, `right`, `bottom`, `left` мәндері шетінен саналатын сыртқы элемент.
- жабысқақ орналасу | sticky positioning | Элемент бөлімімен бірге жылжиды да, көрсетілген шекке жеткенде тоқтайды.
- бекітілген орналасу | fixed positioning | Элемент экранның шетінен өлшенеді, бет жылжыса да орнында қалады.
- қабаттасу контексі | stacking context | Элемент пен оның ішіндегілерден құралған топ. Іштегі `z-index` сандары одан сыртқа шықпайды.
recap:
- `position: relative` элементті өз орнынан жылжытады, орны сақталады. Көбіне ол ішіндегі абсолют элементке тірек болу үшін жазылады.
- `position: absolute` элементті ағыннан шығарады. Ол `position` берілген ең жақын сыртқы элементтен өлшенеді, ондайы жоқ болса, беттің басынан.
- `inset: 0` - төрт шеттен бірдей 0. Өлшемі бар элементке `margin: auto` қоссаң, ол дәл ортада тұрады.
- `sticky` элементке `top` сияқты шек пен фон керек. Ол өзі тұрған элементтің шегінен шықпайды.
- `fixed` экранға байланады да, мазмұнды жабады. Сондықтан бетте оған орын қалдырылады.
- `z-index` сандары бір қабаттасу контексінің ішінде ғана салыстырылады. 999 да өз тобынан жоғары шықпайды.
- Беттің жобасын `position` емес, Flexbox пен Grid жинайды.
---
## Суреттің үстіндегі белгі {#badge}

Соқпақ туралы карточкаға қара. «Жаңа» белгісі суреттің үстінде, бұрышта тұр. HTML-де ол - суреттен кейін жазылған кәдімгі `<span>`.

:::live badge
@ height: 250
@ note: `right: 10px` орнына `left: 10px`, сосын `top: 10px` орнына `bottom: 10px` жаз. Белгі неге суреттің емес, бүкіл карточканың түбіне барды?
=== index.html
<article class="card">
  <img src="jota.svg" alt="Күн батқандағы тау жотасы" width="320" height="200">
  <span class="badge">Жаңа</span>
  <h3>Киіз үй соқпағы</h3>
  <p>6 км, екі сағаттық жол</p>
</article>
=== style.css
.card {
  position: relative;
  width: 260px;
}

.badge {
  position: absolute;
  top: 10px;
  right: 10px;
}
=== look.css
.card img { display: block; width: 100%; height: auto; border-radius: 12px; }
.card h3 { margin: 8px 0 0; }
.card p { margin: 4px 0 0; }
.badge { padding: 4px 12px; border-radius: 99px; color: #fff; background: #9b2335; }
=== jota.svg
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="#f6c9a0"/>
  <circle cx="236" cy="70" r="24" fill="#fff1d6"/>
  <path d="M0 130 70 62l48 50 58-68 74 80 70-40v116H0z" fill="#8a7ca8"/>
  <path d="m176 44-20 24 12 6 10-8 14 10 6-8z" fill="#fff"/>
  <path d="m0 158 88-54 72 46 72-34 88 40v44H0z" fill="#5b5d8a"/>
  <path d="M0 178q130-30 320 0v22H0z" fill="#2f4858"/>
  <path d="M58 178v-14q18-18 36 0v14z" fill="#f3ead9"/>
  <path d="M72 178v-12h8v12z" fill="#9b2335"/>
</svg>
:::

Әдетте браузер элементтерді HTML ретімен бірінен соң бірін қояды да, бір-бірінің үстіне шығармайды. Бұл - **қалыпты ағын** (normal flow). Сол ретпен белгі суреттің астында тұруы керек еді.

`position: absolute` оны ағыннан шығарды, ал `top` мен `right` карточканың жоғарғы және оң жақ шетінен 10 пиксельге қойды. Сурет те, тақырып та қозғалған жоқ: олар үшін белгі енді жоқ сияқты.

`position` қасиетінің бес мәні бар. Қалғандарын бір-бірлеп көреміз.

| Мәні | Элемент қайда тұрады | Ағындағы орны сақтала ма |
|---|---|---|
| `static` | өз орнында, ештеңе жазылмаса, осы | иә |
| `relative` | өз орнынан жылжиды | иә |
| `absolute` | тірек қораптың шетінен өлшенеді | жоқ |
| `sticky` | өз орнында, айналдырғанда шекке жабысады | иә |
| `fixed` | экранның шетінен өлшенеді | жоқ |

## Орны сақтала ма {#places}

Алдымен болжап көр: үш қораптың ортаншысына ғана қасиет берілген.

:::predict keep
@ q: Екінші қорап төмен және оңға жылжиды. Үшінші қорап қайда тұрады?
=== index.html
<p>1</p>
<p class="moved">2</p>
<p>3</p>
=== style.css
.moved {
  position: relative;
  top: 30px;
  left: 50px;
}
=== look.css
p { width: 160px; margin: 0 0 6px; padding: 10px; background: #f0dcae; }
.moved { color: #fff; background: #1f5f8b; }
=== options
* Ол да 30 пиксель төмен түседі
* Жоғары көтеріліп, екіншінің орнын алады
* Екінші қораптың сол жағына көтеріледі
*! Өз орнында қалады, екінші қорап оның бір бөлігін жабады
=== why
`relative` элементтің өзін ғана жылжытады. Оның ағындағы орны бос қалады, көршілері ештеңе сезбейді. `top` орнына `margin-top: 30px` жазсаң, үшінші қорап та төмен түсер еді.
:::

Мұндай жылжытуды **қатысты орналасу** (relative positioning) дейді. `absolute` мәні беретін **абсолют орналасу** (absolute positioning) басқаша жұмыс істейді. Екеуін қатар қойып көр, үзік сызық - әр санның ағындағы орны.

:::live places
@ height: 180
@ note: `.abs` ережесіндегі `absolute` сөзін `relative` қыл: жұқа сызыққа айналған орын қайта ашылады.
=== index.html
<div class="pair">
  <section>
    <h4>relative</h4>
    <div class="slot"><p>1</p></div>
    <div class="slot"><p class="rel">2</p></div>
    <div class="slot"><p>3</p></div>
  </section>
  <section>
    <h4>absolute</h4>
    <div class="slot"><p>1</p></div>
    <div class="slot"><p class="abs">2</p></div>
    <div class="slot"><p>3</p></div>
  </section>
</div>
=== style.css
section { position: relative; }

.rel {
  position: relative;
  top: 14px;
  left: 26px;
}

.abs {
  position: absolute;
  top: 14px;
  left: 26px;
}
=== look.css
.pair { display: flex; gap: 24px; }
section { flex: 1; }
h4 { margin: 0 0 8px; }
.slot { margin-bottom: 8px; border: 2px dashed #7a8594; }
.slot p { box-sizing: border-box; width: 80px; margin: 0; padding: 8px; background: #f0dcae; }
.slot .rel, .slot .abs { color: #fff; background: #1f5f8b; }
:::

Екі көк қорапқа бірдей `top: 14px; left: 26px` берілген. Сол жақтағысы өз орнынан жылжыды, орны бос тұр. Оң жақтағысының орны жабылып, жұқа сызыққа айналды, 3 саны жоғары көтерілді. Оның 14 пикселі өз орнынан емес, бөлімнің жоғарғы шетінен саналды.

## Неден өлшенеді {#absolute}

Абсолют элемент өзіне **тірек қорап** (containing block) іздейді. Браузер сыртқы элементтерді ішінен бастап бірінен соң бірін тексереді де, `position` мәні `static` емес біріншісіне тоқтайды. Ондайы болмаса, элемент беттің басынан өлшенеді.

Мына екі карточканың екеуінде де белгі бар. Бірақ біреуі ғана көрінеді, ол да карточкадан тыс жерде.

:::live lost
@ height: 170
@ note: «Жеңіл» белгісі қайда екенін ойла, сосын `.card` ережесіне `position: relative;` жолын қос: екі белгі де өз карточкасына оралады.
=== index.html
<h3>Апталық соқпақтар</h3>
<div class="cards">
  <article class="card">
    <span class="badge">Жеңіл</span>
    <p>Өзен жағасы</p>
  </article>
  <article class="card">
    <span class="badge">Қиын</span>
    <p>Қарлы асу</p>
  </article>
</div>
=== style.css
.badge {
  position: absolute;
  top: 8px;
  right: 8px;
}

.card {
  padding: 40px 12px 8px;
  background: #e3ecdf;
}
=== look.css
.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.badge { padding: 2px 10px; border-radius: 99px; color: #fff; background: #9b2335; }
:::

:::warn
Белгіге `position: absolute` жазып, карточкаға `position: relative` жазуды ұмыту. Белгілердің бәрі беттің бір бұрышына жиналып, бірінің астында бірі қалады. `relative` алған карточка ешқайда жылжымайды, ол тек тірек болады.
:::

Төрт шетті бір жолмен беруге де болады. `inset: 0` - `top`, `right`, `bottom`, `left` төртеуі де 0 деген сөз. Ені мен биіктігі берілген элементке `margin: auto` қоссаң, айналасындағы бос орын теңесіп, ол дәл ортаға түседі.

:::live cover
@ height: 220
@ note: `.time` ережесіндегі `right` пен `bottom` жолдарының орнына `inset: auto 0 0 0;` жаз. `auto` - «бұл шетті есепке алма» деген сөз: жазу төменгі шетке жайылды.
=== index.html
<div class="cover">
  <img src="jota.svg" alt="Бейненің мұқабасы: тау жотасы" width="320" height="200">
  <button class="play" type="button" aria-label="Бейнені ойнату">▶</button>
  <span class="time">4:25</span>
</div>
=== style.css
.cover {
  position: relative;
  width: 290px;
}

.play {
  position: absolute;
  inset: 0;
  width: 60px;
  height: 60px;
  margin: auto;
}

.time {
  position: absolute;
  right: 8px;
  bottom: 8px;
}
=== look.css
.cover img { display: block; width: 100%; height: auto; }
.play { border: 0; border-radius: 50%; font-size: 22px; background: #fff; }
.time { padding: 2px 8px; color: #fff; background: #1d2733; }
=== jota.svg
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="#a9c7dd"/>
  <circle cx="236" cy="64" r="24" fill="#fff1d6"/>
  <path d="M0 130 70 62l48 50 58-68 74 80 70-40v116H0z" fill="#6f8aa5"/>
  <path d="m176 44-20 24 12 6 10-8 14 10 6-8z" fill="#fff"/>
  <path d="m0 158 88-54 72 46 72-34 88 40v44H0z" fill="#4a6b57"/>
  <path d="M0 178q130-30 320 0v22H0z" fill="#2f4a3c"/>
</svg>
:::

Мән теріс те бола алады: `top: -12px` элементті тірек қораптың жоғарғы шетінен 12 пиксель сыртқа шығарады.

Пайызбен де жазуға болады: `left: 25%` - қорап енінің төрттен бірі. Бірақ бұл нүктеге элементтің ортасы емес, сол жақ шеті келеді. Ені 44 пиксель белгінің ортасы керек болса, оны енінің жартысына кері шегіндіресің: `margin-left: -22px`.

## Айналдырғанда орнында {#scroll}

Ұзын тізімде қай бөлімде тұрғаның көрініп тұрса, ыңғайлы. Мына тізімді айналдырып көр.

:::live sticky
@ height: 230
@ note: Әріп өз бөлімі біткенше жоғарыда тұрады. Енді `top: 0;` жолын өшіріп, қайта айналдыр.
=== index.html
<div class="box">
  <section><h4>А</h4><p>Айша</p><p>Алуа</p><p>Аружан</p></section>
  <section><h4>Д</h4><p>Дана</p><p>Дәурен</p></section>
  <section><h4>Е</h4><p>Ерлан</p></section>
  <section><h4>Ж</h4><p>Жанель</p></section>
  <section><h4>М</h4><p>Мадина</p></section>
  <section><h4>С</h4><p>Санжар</p></section>
  <section><h4>Т</h4><p>Тимур</p></section>
</div>
=== style.css
.box {
  height: 200px;
  overflow: auto;
}

.box h4 {
  position: sticky;
  top: 0;
  background: #1f5f8b;
}
=== look.css
.box { border: 2px solid #1f5f8b; }
.box h4 { margin: 0; padding: 4px 12px; color: #fff; }
.box p { margin: 0; padding: 10px 12px; }
:::

`position: sticky` - **жабысқақ орналасу** (sticky positioning). Тақырып тізіммен бірге жылжиды, `top: 0` шегіне жеткенде тоқтайды, ал бөлімі біткенде онымен бірге кетеді: ол өзі тұрған элементтің шегінен шықпайды.

Екі шарты бар. `top` сияқты шек жазылмаса, элемент жабыспайды. Фоны болмаса, астынан өткен мәтін көрініп тұрады.

:::predict parent
@ q: Тақырып енді бөлек қораптың ішінде тұр, ол үзік сызықпен көрсетілген. Тізімді айналдырсаң, тақырып қайда болады?
@ height: 190
=== index.html
<div class="box">
  <div class="head"><h4>Шахмат үйірмесі</h4></div>
  <p>Айша</p>
  <p>Ерлан</p>
  <p>Дана</p>
  <p>Нұрлан</p>
  <p>Әлия</p>
  <p>Тимур</p>
</div>
=== style.css
.box {
  height: 160px;
  overflow: auto;
}

.head h4 {
  position: sticky;
  top: 0;
}
=== look.css
.box { border: 2px solid #1f5f8b; }
.head { border: 2px dashed #9b2335; }
.head h4 { margin: 0; padding: 4px 12px; color: #fff; background: #1f5f8b; }
.box p { margin: 0; padding: 10px 12px; }
=== options
* Тізімнің жоғарғы шетінде тұрып қалады
*! Аттармен бірге жоғары кетіп қалады
* Орнында тұрады, бірақ аттар оның үстінен өтеді
=== why
Жабысқақ элемент өзі тұрған элементтің ішінде ғана жүреді. Ал `.head` қорабының биіктігі тақырыптың өзіндей, оның ішінде жылжитын жер жоқ. `position: sticky; top: 0;` жолдарын `.head` элементінің өзіне берсең, ол тұрып қалады: ол тікелей ұзын тізімнің ішінде.
:::

Ал `fixed` мәні элементті экранның өзіне байлайды, өзі тұрған элемент те оны ұстай алмайды.

:::live fixed
@ height: 220
@ note: Бетті айналдыр, жолақ қозғалмайды. Сосын `padding-bottom` жолын өшіріп, ең төменге түс: соңғы тауар қайда?
=== index.html
<h3>Себет</h3>
<ul>
  <li>Дәптер, 48 бет</li>
  <li>Қалам, көк</li>
  <li>Сызғыш, 30 см</li>
  <li>Өшіргіш</li>
  <li>Бояу, 12 түс</li>
  <li>Қайшы</li>
  <li>Желім</li>
  <li>Соңғы тауар: күнделік</li>
</ul>
<div class="pay">
  <strong>4 850 ₸</strong>
  <button type="button">Рәсімдеу</button>
</div>
=== style.css
body {
  padding-bottom: 60px;
}

.pay {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
}
=== look.css
li { padding: 6px 0; }
.pay { display: flex; justify-content: space-between; align-items: center; }
.pay { padding: 12px 16px; color: #fff; background: #2f5d46; }
:::

`position: fixed` - **бекітілген орналасу** (fixed positioning). Элемент экранның шетінен өлшенеді, бет қанша жылжыса да, орнында тұрады. Бірақ ағында оның орны жоқ, сондықтан мазмұнның үстін жабады. Соңғы тауар көрінуі үшін `body` төменінде жолақтың биіктігінен сәл көбірек орын қалдырдық: `padding-bottom: 60px`.

:::warn
Жоғарғы жолақтың астында қалған тақырып. Беттің басында жабысқақ не бекітілген жолақ тұрса, `#route` сияқты сілтеме бөлімді экранның ең шетіне апарады да, бөлімнің атауы жолақтың астына кіріп кетеді.

Мұны бір жол шешеді: `html { scroll-padding-top: 64px; }`. Енді браузер бөлімге айналдырғанда жоғарыдан 64 пиксель орын қалдырады.
:::

## Қайсысы үстінде {#layers}

Екі элемент бір жерге түссе, біреуі үстінде тұруы керек. `position` берілген элемент берілмегенінің үстінде тұрады. Екеуіне де берілсе, HTML-де кейін жазылғаны үстінде. Осы ретті `z-index` өзгертеді: саны үлкені жоғары.

:::live stack
@ height: 210
@ note: Үш `z-index` жолын түгел өшір: енді HTML-де кейін жазылғаны үстінде. Сосын `.a` ережесіне ғана `z-index: 10;` қайтар.
=== index.html
<div class="stack">
  <p class="a">А: z-index 1</p>
  <p class="b">Б: z-index 3</p>
  <p class="c">В: z-index 2</p>
</div>
=== style.css
.stack p { position: absolute; }

.a { top: 0; left: 0; z-index: 1; }
.b { top: 45px; left: 65px; z-index: 3; }
.c { top: 90px; left: 130px; z-index: 2; }
=== look.css
.stack { position: relative; height: 190px; }
.stack p { display: flex; box-sizing: border-box; width: 150px; height: 95px; margin: 0; }
.stack p { padding: 10px; border-radius: 10px; color: #fff; }
.a { background: #1f5f8b; }
.b { background: #9b2335; }
.c { align-items: end; justify-content: end; background: #2f5d46; }
:::

`z-index` кез келген элементке әсер ете бермейді. Элементте `position` болуы керек, не ол flex контейнердің не тордың баласы болуы керек. Қалғандарына жазылған сан ештеңе өзгертпейді.

Енді бір қызық жағдай: саны үлкен элемент кішісінің астында қалуы мүмкін бе?

:::predict trapped
@ q: Кеңестің саны 999, суреттің саны 2. Екеуі қабаттасқан жерде қайсысы көрінеді?
=== index.html
<div class="menu">
  Мәзір
  <div class="tip">Кеңес, z-index: 999</div>
</div>
<div class="photo">Сурет, z-index: 2</div>
=== style.css
.menu { position: relative; z-index: 1; }
.tip { position: absolute; z-index: 999; }
.photo { position: relative; z-index: 2; }
=== look.css
.menu { width: 90px; padding: 10px; background: #f0dcae; }
.tip { top: 28px; left: 40px; width: 170px; padding: 12px; color: #fff; background: #9b2335; }
.photo { margin-top: 14px; padding: 30px 12px; color: #fff; background: #1f5f8b; }
=== options
* Кеңес, өйткені 999 саны 2-ден үлкен
* Кеңес, өйткені ол абсолют элемент
*! Сурет, өйткені кеңес саны 1 мәзірдің ішінде тұр
* Сурет, өйткені кеңестің саны тым үлкен
=== why
999 саны тек мәзірдің ішінде салыстырылады. Сырттан қарағанда екі-ақ элемент бар: саны 1 мәзір және саны 2 сурет. Кеңес мәзірмен бірге суреттің астында қалды.
:::

`z-index` алған элемент ішіндегілермен бірге жеке топ құрайды. Мұны **қабаттасу контексі** (stacking context) дейді. Іштегі сандар тек өзара салыстырылады, ал сыртта бүкіл топ бір ғана санмен тұрады. Үстелде үйілген кітаптар сияқты: астыңғы кітаптың 999-беті де үстіңгі кітаптан жоғары шықпайды.

Ондай топты `z-index` қана емес, `fixed`, `sticky` және 1-ден кіші `opacity` де құрайды.

:::warn
Мәзір басқа элементтің астында қалса, оның санын 9999 қыла салу. Кедергі - сан емес, топ. Мәзірді қоршаған сыртқы элементтерді бірінен соң бірін тексер де, `z-index` берілгенін тап. Өзгеретін сан - сонікі.
:::

:::deep Қабат санамай ашылатын терезе
Браузерде бәрінің үстінде тұратын бөлек қабат бар. Элементке `popover` атрибутын берсең, ол әдетте көрінбейді, ал батырма басылғанда сол қабатқа шығады:

```html
<button popovertarget="help">Көмек</button>
<div id="help" popover>Сұрағың болса, 102-кабинетке кел.</div>
```

Оған `z-index` керек емес, ешбір топ оны жауып қалмайды. `Esc` пернесі не сырттағы басу оны өзі жабады.
:::

## Қай тәсіл қашан {#choose}

| Не керек | Не жазасың |
|---|---|
| сурет бұрышына белгі, батырмаға сан | сыртқысына `relative`, белгінің өзіне `absolute` |
| айналдырғанда көрініп тұратын тақырып | `sticky`, `top: 0` және фон |
| экран түбіндегі жолақ не батырма | `fixed` және бетте сонша бос орын |
| қатар, бағандар, ортаға қою | `position` емес, Flexbox не Grid |

Абсолют элемент көршілерін көрмейді. Беттің бөліктерін онымен тізсең, мәтін екі жолға созылғанда олар бірін-бірі жабады. Сондықтан жобаны Flexbox пен Grid жинайды, ал `position` солардың үстіне шығатын ұсақ бөліктерге керек.

Кейде бәрі дұрыс жазылса да, істемейді. Онда сыртқы элементтердің `overflow` қасиетін қара:

- `overflow: hidden` қораптың шетінен шығып тұрған белгіні кесіп тастайды;
- сыртқы элементтердің бірінде `overflow: hidden` не `auto` тұрса, `sticky` бетке емес, сол қорапқа жабысады. Бетті айналдырғанда тақырып кетіп қалады.

:::task discount
@ level: 1
@ title: Кесенің жеңілдігі
=== text
Қыш ыдыстар дүкенінде «−30%» жазуы сурет пен тақырыптың арасында тұр. Оны суреттің үстіне шығар:

- `.sale` карточканың сол жақ жоғарғы бұрышында, екі шеттен де 12 пиксель қашық;
- одан босаған орын жабылып, `<h3>` суреттің дәл астына көтеріледі;
- карточка беттің басқа жеріне ауысса, белгі онымен бірге көшеді.
=== start style.css
.product {
  width: 240px;
}

.sale {
  padding: 4px 10px;
  border-radius: 6px;
  color: #fff;
  background: #9b2335;
}
=== ref style.css
.product {
  position: relative;
  width: 240px;
}

.sale {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: 6px;
  color: #fff;
  background: #9b2335;
}
=== ro look.css
.product img { display: block; border-radius: 12px; }
.product h3 { margin: 8px 0 0; }
.product p { margin: 4px 0 0; }
=== ro index.html
<h2>Қыш ыдыстар</h2>
<article class="product">
  <img src="kese.svg" alt="Көк өрнегі бар ақ кесе" width="240" height="180">
  <span class="sale">−30%</span>
  <h3>Кесе</h3>
  <p>1 400 ₸</p>
</article>
=== ro kese.svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" viewBox="0 0 240 180">
  <rect width="240" height="180" fill="#e3ecdf"/>
  <ellipse cx="120" cy="150" rx="62" ry="8" fill="#c6d3c0"/>
  <path d="M52 60h136q-4 66-46 76H98q-42-10-46-76z" fill="#fff"/>
  <path d="M98 136h44v12H98z" fill="#f3ead9"/>
  <path d="M60 88q10-16 20 0t20 0 20 0 20 0 20 0 20 0" fill="none" stroke="#1f5f8b"
    stroke-width="5"/>
</svg>
=== tests
- Белгі бұрыштан 12 пиксель қашық :: const a = rect($(".product")), b = rect($(".sale")), x = Math.round(b.left - a.left), y = Math.round(b.top - a.top); return (near(x, 12) && near(y, 12)) || `Қазір сол жақ шеттен ${x}, жоғарғы шеттен ${y} пиксель`
- Белгі суреттің үстінде көрініп тұр :: const b = rect($(".sale")); return document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2) === $(".sale") || "Белгінің ортасында басқа элемент көрінеді"
- Белгінің өлшемі сақталған :: const b = rect($(".sale")); return (b.width < 90 && b.height < 50) || `Белгі ${Math.round(b.width)}×${Math.round(b.height)} пиксельге созылып кетті`
- Тақырып суреттің дәл астында :: const g = Math.round(rect($("h3")).top - rect($("img")).bottom); return near(g, 8, 2) || `Сурет пен тақырыптың арасында ${g} пиксель бар, 8 болуы керек. Белгінің ағындағы орны сақталып тұрған жоқ па?`
- Карточка ауысса, белгі бірге көшеді :: $(".product").style.margin = "90px 0 0 50px"; const a = rect($(".product")), b = rect($(".sale")); return (near(b.left - a.left, 12) && near(b.top - a.top, 12)) || "Карточканы жылжытып көрдім, ал белгі оған ермеді. Оның тірегі карточка болуы керек"
=== hints
- Белгінің ағындағы орны жабылуы керек. `position` қасиетінің қай мәні элементті ағыннан шығарады?
- `.sale` белгісіне `position: absolute` пен екі шет керек. Ал оның тірегі кім болады?
- `.product` ережесіне `position: relative;`, `.sale` ережесіне `position: absolute; top: 12px; left: 12px;` қос.
=== after
Карточкаға жазылған `position: relative` көзге ештеңе өзгертпейді, бірақ онсыз 12 пиксель карточкадан емес, беттің басынан саналар еді.
:::

:::task bell
@ level: 1
@ title: Оқылмаған үш хабар
=== text
Хабар саны батырманың ішінде, сөздің жанында тұр. Оны қосымшалардағыдай бұрышқа шығар:

- `.count` дөңгелегінің ортасы батырманың оң жақ жоғарғы бұрышына дәл келеді;
- дөңгелек 24×24 пиксель болып қалады;
- батырма қысқарып, «Хабарлар» сөзіне ғана лайық болады.
=== start style.css
.bell {
  padding: 12px 16px;
  border: 0;
  border-radius: 8px;
  font: inherit;
  color: #fff;
  background: #1f5f8b;
}

.count {
  display: inline-block;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 14px;
  line-height: 24px;
  text-align: center;
  background: #9b2335;
}
=== ref style.css
.bell {
  position: relative;
  padding: 12px 16px;
  border: 0;
  border-radius: 8px;
  font: inherit;
  color: #fff;
  background: #1f5f8b;
}

.count {
  position: absolute;
  top: -12px;
  right: -12px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 14px;
  line-height: 24px;
  text-align: center;
  background: #9b2335;
}
=== ro index.html
<h2>Сынып сайты</h2>
<button type="button" class="bell">Хабарлар <span class="count">3</span></button>
=== tests
- Дөңгелектің ортасы батырманың бұрышында :: const a = rect($(".bell")), b = rect($(".count")), x = Math.round((b.left + b.right) / 2 - a.right), y = Math.round((b.top + b.bottom) / 2 - a.top); return (near(x, 0, 1.5) && near(y, 0, 1.5)) || `Дөңгелектің ортасы бұрыштан көлденеңінен ${Math.abs(x)}, тігінен ${Math.abs(y)} пиксель қашық`
- Дөңгелек 24×24 пиксель :: const b = rect($(".count")); return (near(b.width, 24) && near(b.height, 24)) || `Қазір ${Math.round(b.width)}×${Math.round(b.height)} пиксель`
- Батырма сөзге лайық қысқарды :: const r = document.createRange(); r.selectNode($(".bell").firstChild); const w = r.getBoundingClientRect().width + 32; return rect($(".bell")).width < w + 8 || `Батырманың ені ${Math.round(rect($(".bell")).width)} пиксель, ішінде дөңгелекке орын қалып тұр`
- Батырма ауысса, дөңгелек бірге көшеді :: $(".bell").style.margin = "60px 0 0 40px"; const a = rect($(".bell")), b = rect($(".count")); return near((b.left + b.right) / 2, a.right, 1.5) || "Батырманы жылжытып көрдім, дөңгелек орнында қалды"
=== hints
- `top: 0; right: 0` жазсаң, дөңгелектің бұрышы батырманың бұрышына келеді. Ал саған ортасы керек.
- Шет мәндері теріс те бола алады: `top: -5px` элементті тірек қораптан 5 пиксель жоғары шығарады. Мұнда дөңгелектің жартысы шығуы керек.
- `.bell` ережесіне `position: relative;`, `.count` ережесіне `position: absolute; top: -12px; right: -12px;` қос.
=== after
−12 саны ойдан алынған жоқ: ол - 24 пиксель дөңгелектің жартысы. Дөңгелекті 40 пиксельге үлкейтсең, екі шетін де −20 қыласың.
:::

:::task flowers
@ level: 2
@ type: fix
@ title: Үш белгі, бір бұрыш
=== text
Көшет дүкенінде әр гүлдің қанша қалғаны өз карточкасының бұрышында жазылып тұруы керек. Ал бетте бір ғана белгі көрінеді, ол да бүкіл қатардың шетінде. Қате `style.css` файлында:

- әр `.tag` өз карточкасында, оң жақ және төменгі шеттен 8 пиксель қашық;
- карточкалардың орны мен ені өзгермейді;
- HTML-ге тиме.
=== start style.css
.flowers {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.flower {
  padding: 4px 12px 48px;
  border-radius: 12px;
  background: #f3ead9;
}

.tag {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 4px 10px;
  border-radius: 6px;
  color: #fff;
  background: #2f5d46;
}
=== ref style.css
.flowers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.flower {
  position: relative;
  padding: 4px 12px 48px;
  border-radius: 12px;
  background: #f3ead9;
}

.tag {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 4px 10px;
  border-radius: 6px;
  color: #fff;
  background: #2f5d46;
}
=== ro index.html
<div class="flowers">
  <article class="flower"><h3>Қалампыр</h3><span class="tag">12 дана</span></article>
  <article class="flower"><h3>Қызғалдақ</h3><span class="tag">3 дана</span></article>
  <article class="flower"><h3>Лаванда</h3><span class="tag">Бітті</span></article>
</div>
=== tests
- Әр белгі өз карточкасының бұрышында @w900 :: { const bad = $$(".flower").find((f) => { const a = rect(f), b = rect($(".tag", f)); return !near(a.right - b.right, 8, 1.5) || !near(a.bottom - b.bottom, 8, 1.5); }); return !bad || `«${text($("h3", bad))}» карточкасының белгісі өз бұрышында емес`; }
- Телефонда да солай @w360 :: { const bad = $$(".flower").find((f) => { const a = rect(f), b = rect($(".tag", f)); return !near(a.right - b.right, 8, 1.5) || !near(a.bottom - b.bottom, 8, 1.5); }); return !bad || `360 пиксель экранда «${text($("h3", bad))}» белгісі өз бұрышында емес`; }
- Үш белгі де көрінеді @w900 :: { const bad = $$(".tag").find((t) => { const b = rect(t); return document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2) !== t; }); return !bad || `«${text(bad)}» белгісін басқа элемент жауып тұр`; }
- Карточкалар бұрынғыдай бір қатарда, ені тең @w900 :: const r = $$(".flower").map((e) => rect(e)); return (r.every((x) => near(x.top, r[0].top) && near(x.width, r[0].width)) && near(r[1].left - r[0].right, 12)) || "Карточкалар орнынан ауысып кетті"
=== hints
- Белгілер 8 пиксельді бір жерден санап тұр. Олардың тірегі қай элемент болып тұр?
- Белгіні қоршаған элементтерді ішінен бастап тексер: `.flower` ережесінде `position` бар ма? Ал одан сыртқысында ше?
- `position: relative;` жолын `.flowers` ережесінен `.flower` ережесіне көшір.
=== after
Тірек қорап бар еді, бірақ бір деңгей сыртта. Белгі «қашып кетсе», алдымен неден өлшеніп тұрғанын тап: DevTools ішінде оның сыртқы элементтерін бірінен соң бірін басып, `position` мәнін қара.
:::

:::task caption
@ level: 2
@ title: Фотокөрменің жазуы
=== text
Фотокөрмеде суреттің атауы оның астында, бөлек жолда тұр. Атауды суреттің үстіне көшір:

- `figcaption` суреттің төменгі шетіне тіреледі, сол жақ шетінен оң жақ шетіне дейін жетеді;
- `<figure>` биіктігі суреттің биіктігіне тең, астында бос орын қалмайды;
- жазу ақ түсті, артында қараңғы фон не қараңғыға ауысатын градиент бар: сонда ол кез келген суретте оқылады.
=== start style.css
.photo {
  max-width: 480px;
  margin: 0;
}

.photo img {
  display: block;
  width: 100%;
  height: auto;
}

.photo figcaption {
  padding: 12px;
}
=== ref style.css
.photo {
  position: relative;
  max-width: 480px;
  margin: 0;
}

.photo img {
  display: block;
  width: 100%;
  height: auto;
}

.photo figcaption {
  position: absolute;
  inset: auto 0 0 0;
  padding: 40px 12px 12px;
  color: #fff;
  background: linear-gradient(transparent, rgb(0 0 0 / 80%));
}
=== ro index.html
<figure class="photo">
  <img src="dala.svg" alt="Сары дала, көкжиекте жалғыз ағаш" width="480" height="300">
  <figcaption>«Жалғыз ағаш». Түсірген Дәурен, 9-сынып</figcaption>
</figure>
=== ro dala.svg
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
  <rect width="480" height="300" fill="#cfe3ee"/>
  <circle cx="96" cy="76" r="30" fill="#fff6dd"/>
  <path d="M0 170q240-34 480 0v130H0z" fill="#e2c36b"/>
  <path d="M0 214q200 30 480-8v94H0z" fill="#d1aa4c"/>
  <path d="M342 182v-50h8v50z" fill="#6b4423"/>
  <circle cx="346" cy="112" r="34" fill="#5f8a4e"/>
</svg>
=== tests
- Жазу суреттің төменгі шетінде, бүкіл енінде @w360 :: const i = rect($(".photo img")), c = rect($("figcaption")); if (!near(c.bottom, i.bottom, 1.5)) return `Жазудың төменгі шеті сурет шетінен ${Math.round(Math.abs(c.bottom - i.bottom))} пиксель ауытқыды`; return (near(c.left, i.left, 1.5) && near(c.right, i.right, 1.5) && c.height < i.height) || "Жазу сол жақ шеттен оң жақ шетке дейін жетпей тұр"
- Кең экранда да солай @w900 :: const i = rect($(".photo img")), c = rect($("figcaption")); return (near(c.bottom, i.bottom, 1.5) && near(c.left, i.left, 1.5) && near(c.right, i.right, 1.5)) || "900 пиксель экранда жазу суреттің шеттерінен ауытқыды"
- Суреттің астында бос орын жоқ @w900 :: const g = Math.round(rect($("figure")).bottom - rect($(".photo img")).bottom); return near(g, 0, 1.5) || `figure суреттен ${g} пиксель биік`
- Жазу суреттің алдында, ақ түсті @w900 :: { const c = $("figcaption"), b = rect(c), n = color(c, "color").slice(1, 7).match(/../g).map((x) => parseInt(x, 16)); if (document.elementFromPoint((b.left + b.right) / 2, b.bottom - 6) !== c) return "Жазу суреттің астында қалған"; return n.every((v) => v > 230) || "Жазудың түсі ақ емес"; }
- Жазудың артында қараңғы фон бар @w900 :: { const c = $("figcaption"), t = css(c, "backgroundImage") + css(c, "backgroundColor"); const all = [...t.matchAll(/rgba?\(([^)]+)\)/g)].map((m) => m[1].split(/[ ,/]+/).map(Number)); return all.some(([r, g, b, a = 1]) => r + g + b < 260 && a > 0.4) || "Ақ жазудың артындағы түс жеткілікті қараңғы емес: ашық суретте ол оқылмайды"; }
=== hints
- Жазу ағыннан шығып, `<figure>` шетінен өлшенуі керек. Екі элементтің қайсысына не жазасың?
- Төменгі, оң және сол жақ шетті 0 қылсаң, элемент төменгі жолаққа жайылады. Жоғарғысын бермейсің, `inset` ішінде ол `auto` болады.
- `.photo` үшін `position: relative;`, жазуға `position: absolute; inset: auto 0 0 0; color: #fff; background: linear-gradient(transparent, rgb(0 0 0 / 80%));`.
=== after
Градиент сурет пен жазуды жұмсақ қосып тұр, бірақ оның басты ісі әдемілік емес. Ертең осы жерге ақ қарлы сурет қойылса да, жазу оқылады.
:::

:::task results
@ level: 2
@ title: Жүзу жарысының кестесі
=== text
Жарыс нәтижесі ұзын, төмен түскенде қай баған не екені ұмытылады. Кестені жинақы қыл:

- `.scroll` биіктігі 220 пиксель, сыймаған қатарлар соның ішінде айналады;
- айналдырғанда баған атаулары (`th`) қораптың жоғарғы шетінде қалады;
- олардың фоны бар, астынан өткен сандар көрінбейді;
- кестенің басында бірінші спортшы атаулардың астында жасырынып қалмайды.
=== start style.css
.scroll {
  border: 1px solid #7a8594;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 8px;
  text-align: left;
}
=== ref style.css
.scroll {
  height: 220px;
  overflow: auto;
  border: 1px solid #7a8594;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 8px;
  text-align: left;
}

th {
  position: sticky;
  top: 0;
  background: #dcebf4;
}
=== ro index.html
<h2 id="swim">50 метр, еркін әдіс</h2>
<div class="scroll" tabindex="0" role="region" aria-labelledby="swim">
  <table>
    <thead>
      <tr><th scope="col">Орны</th><th scope="col">Аты</th><th scope="col">Уақыты</th></tr>
    </thead>
    <tbody>
      <tr><td>1</td><td>Айша</td><td>33,1</td></tr>
      <tr><td>2</td><td>Санжар</td><td>33,8</td></tr>
      <tr><td>3</td><td>Мадина</td><td>34,0</td></tr>
      <tr><td>4</td><td>Тимур</td><td>34,6</td></tr>
      <tr><td>5</td><td>Әлия</td><td>35,2</td></tr>
      <tr><td>6</td><td>Нұрлан</td><td>35,9</td></tr>
      <tr><td>7</td><td>Дана</td><td>36,3</td></tr>
      <tr><td>8</td><td>Ерлан</td><td>37,0</td></tr>
      <tr><td>9</td><td>Алуа</td><td>37,4</td></tr>
      <tr><td>10</td><td>Жанель</td><td>38,8</td></tr>
      <tr><td>11</td><td>Дәурен</td><td>39,5</td></tr>
      <tr><td>12</td><td>Аружан</td><td>40,1</td></tr>
    </tbody>
  </table>
</div>
=== tests
- Қораптың биіктігі 220 пиксель, ішінде айналады @w360 :: const b = $(".scroll"), h = Math.round(rect(b).height); if (!near(h, 220, 3)) return `Қораптың биіктігі қазір ${h} пиксель`; return (b.scrollHeight > b.clientHeight + 100 && /auto|scroll/.test(css(b, "overflowY"))) || "Сыймаған қатарларды айналдыратын overflow керек"
- Айналдырғанда атаулар жоғарыда қалады @w360 :: const b = $(".scroll"); b.scrollTop = 160; const d = Math.round(rect($("th")).top - rect(b).top); return near(d, 1, 2) || `160 пиксель айналдырып көрдім: атаулар қораптың шетінен ${Math.abs(d)} пиксель ${d < 0 ? "жоғары кетіп қалды" : "төмен тұр"}`
- Астынан сандар көрінбейді @w360 :: { $(".scroll").scrollTop = 160; const h = $$("th")[1], r = rect(h), hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (!hit || !hit.closest("thead")) return "Атаулардың орнында кестенің басқа ұяшығы көрінеді"; return [h, h.parentElement, h.closest("thead")].some((e) => /^#.{6}$/.test(color(e, "backgroundColor"))) || "Атаулардың фоны мөлдір, астындағы сандар көрініп тұр"; }
- Бірінші спортшы жасырынбаған @w360 :: $(".scroll").scrollTop = 0; return rect($("tbody tr")).top >= rect($("th")).bottom - 1.5 || "Кестенің басында бірінші қатар атаулардың астына кіріп кеткен"
=== hints
- Екі бөлек іс бар: қорап өз ішінде айналуы керек, ал атаулар сол қораптың шетіне жабысуы керек.
- Биіктік пен `overflow: auto` қорапқа жазылады. Атауларға `sticky` лайық, ал оның жұмыс істеуіне қандай шек керек еді?
- `.scroll` ережесіне `height: 220px; overflow: auto;` қос, сосын `th { position: sticky; top: 0; background: #dcebf4; }` жаз.
=== after
`fixed` мұнда жарамас еді: ол қорапқа емес, экранға байланады. HTML-дегі `tabindex="0"` қорапты пернетақтамен де айналдыруға мүмкіндік береді: `Tab` басып кіресің де, бағыт пернелерімен жүресің.
:::

:::task pins
@ level: 2
@ title: Ауыл картасындағы белгілер
=== text
Ауыл картасына үш белгі қой. Орындары картаның ені мен биіктігіне қарай пайызбен берілген:

- `.school` - солдан 25%, жоғарыдан 30%;
- `.shop` - солдан 62%, жоғарыдан 24%;
- `.stop` - солдан 71%, жоғарыдан 62%.

Белгінің шеті емес, дәл **ортасы** сол нүктеде тұрады. Өлшемі 44×44 пиксель болып қалады. Карта 360 пиксель экранға тарылса да, 900 пиксель экранда кеңейсе де, белгілер өз нүктесінен ауытқымайды.
=== start style.css
.map {
  max-width: 640px;
}

.map img {
  display: block;
  width: 100%;
  height: auto;
}

.pin {
  display: block;
  box-sizing: border-box;
  width: 44px;
  height: 44px;
  border: 3px solid #fff;
  border-radius: 50%;
  line-height: 38px;
  text-align: center;
  color: #fff;
  background: #9b2335;
}
=== ref style.css
.map {
  position: relative;
  max-width: 640px;
}

.map img {
  display: block;
  width: 100%;
  height: auto;
}

.pin {
  position: absolute;
  display: block;
  box-sizing: border-box;
  width: 44px;
  height: 44px;
  margin: -22px 0 0 -22px;
  border: 3px solid #fff;
  border-radius: 50%;
  line-height: 38px;
  text-align: center;
  color: #fff;
  background: #9b2335;
}

.school { left: 25%; top: 30%; }
.shop { left: 62%; top: 24%; }
.stop { left: 71%; top: 62%; }
=== ro index.html
<h2>Ауылымыздың картасы</h2>
<div class="map">
  <img src="auyl.svg" alt="Көшелері мен өзені бар ауылдың картасы" width="320" height="240">
  <a class="pin school" href="#school" aria-label="Мектеп">М</a>
  <a class="pin shop" href="#shop" aria-label="Дүкен">Д</a>
  <a class="pin stop" href="#stop" aria-label="Аялдама">А</a>
</div>
=== ro auyl.svg
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">
  <rect width="320" height="240" fill="#dfe9cf"/>
  <path d="M-10 196q90-46 170 0t180-20" fill="none" stroke="#8fbfd9" stroke-width="18"/>
  <path d="M0 100h320M116 0v240M226 100v140" fill="none" stroke="#fff" stroke-width="10"/>
  <path d="M20 30h26v18H20zM62 58h24v18H62zM140 22h30v20h-30zM186 56h26v18h-26z" fill="#c9b08a"/>
  <path d="M256 24h28v20h-28zM34 122h26v18H34zM144 124h30v20h-30z" fill="#c9b08a"/>
</svg>
=== tests
- Телефонда үш белгі өз нүктесінде @w360 :: { const m = rect($(".map img")), at = { school: [25, 30], shop: [62, 24], stop: [71, 62] }; for (const k in at) { const r = rect($("." + k)), x = ((r.left + r.right) / 2 - m.left) / m.width * 100, y = ((r.top + r.bottom) / 2 - m.top) / m.height * 100; if (!near(x, at[k][0], 0.8) || !near(y, at[k][1], 0.8)) return `.${k} ортасы қазір солдан ${Math.round(x)}%, жоғарыдан ${Math.round(y)}%`; } return true; }
- Кең экранда да өз нүктесінде @w900 :: { const m = rect($(".map img")), at = { school: [25, 30], shop: [62, 24], stop: [71, 62] }; for (const k in at) { const r = rect($("." + k)), x = ((r.left + r.right) / 2 - m.left) / m.width * 100, y = ((r.top + r.bottom) / 2 - m.top) / m.height * 100; if (!near(x, at[k][0], 0.8) || !near(y, at[k][1], 0.8)) return `900 пиксель экранда .${k} ортасы солдан ${Math.round(x)}%, жоғарыдан ${Math.round(y)}%`; } return true; }
- Белгінің өлшемі 44×44 пиксель @w360 :: const bad = $$(".pin").find((p) => !near(rect(p).width, 44) || !near(rect(p).height, 44)); return !bad || `«${text(bad)}» белгісі ${Math.round(rect(bad).width)}×${Math.round(rect(bad).height)} пиксель`
- Картаның астында бос орын қалмаған @w360 :: const g = Math.round(rect($(".map")).bottom - rect($(".map img")).bottom); return near(g, 0, 1.5) || `Белгілердің ағындағы орны сақталған: картаның астында ${g} пиксель бар`
=== hints
- Карта - тірек, белгі - абсолют элемент. Пайыз картаның енінен (`left`) және биіктігінен (`top`) саналады.
- Осыған дейін белгінің бұрышы нүктеге келеді. Ортасын келтіру үшін оны өлшемінің жартысына солға және жоғары шегіндір.
- `.pin` ережесіне `position: absolute; margin: -22px 0 0 -22px;`, сосын `.school { left: 25%; top: 30%; }` және қалған екеуі.
=== after
Пайызбен берілген нүкте карта кеңейсе де, тарылса да, сол жерінде қалады. Ал 22 пиксель шегініс өзгермейді, өйткені белгінің өз өлшемі өзгермейді.
:::

:::task menu
@ level: 3
@ type: fix
@ title: Суреттің астында қалған мәзір
=== text
Жолбасшы сайтында «Бөлімдер» мәзірі ашық тұр, бірақ тармақтары суреттің астында қалған. `.list` ережесінде `z-index: 100` бар, ол да көмектеспеді. `style.css` файлын түзет:

- мәзірдің үш тармағы да суреттің үстінде түгел көрінеді;
- бетті айналдырғанда `.top` жолағы экранның жоғарғы шетінде қалады, ал сурет оның астынан өтеді;
- «Күзгі Алатау» жазуы суреттің сол жақ төменгі бұрышында қалады;
- мәзір батырманың дәл астында ашылады, HTML өзгермейді.
=== start style.css
.top {
  position: sticky;
  top: 0;
  z-index: 1;
}

.more {
  position: relative;
}

.list {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 100;
}

.hero {
  position: relative;
  z-index: 2;
}

.hero h1 {
  position: absolute;
  bottom: 12px;
  left: 12px;
}
=== ref style.css
.top {
  position: sticky;
  top: 0;
  z-index: 3;
}

.more {
  position: relative;
}

.list {
  position: absolute;
  top: 100%;
  right: 0;
}

.hero {
  position: relative;
}

.hero h1 {
  position: absolute;
  bottom: 12px;
  left: 12px;
}
=== ro look.css
body { margin: 0; }
.top { display: flex; justify-content: space-between; align-items: center; }
.top { padding: 8px 12px; border-bottom: 1px solid #c9d2dc; background: #fff; }
.more button { padding: 10px 14px; font: inherit; }
.list { width: 130px; margin: 0; padding: 4px 0; list-style: none; }
.list { border: 1px solid #7a8594; background: #fff; }
.list a { display: block; padding: 10px 12px; }
.hero img { display: block; width: 100%; height: auto; }
.hero h1 { margin: 0; font-size: 24px; color: #fff; }
.text { padding: 12px; }
=== ro index.html
<header class="top">
  <strong>Жолбасшы</strong>
  <nav class="more">
    <button type="button" aria-expanded="true">Бөлімдер</button>
    <ul class="list">
      <li><a href="#tau">Тау</a></li>
      <li><a href="#kol">Көл</a></li>
      <li><a href="#ungir">Үңгір</a></li>
    </ul>
  </nav>
</header>
<div class="hero">
  <img src="alatau.svg" alt="Күзгі тау мен сарғайған баурай" width="400" height="240">
  <h1>Күзгі Алатау</h1>
</div>
<p class="text">Қыркүйектің соңы - жорыққа қолайлы мезгіл: күн ыстық емес, шыбын-шіркей азаяды.</p>
<p class="text">Таңғы салқынға жылы киім ал, ал су кемінде бір жарым литр болсын.</p>
=== ro alatau.svg
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">
  <rect width="400" height="240" fill="#bcd6e6"/>
  <path d="m0 150 90-86 60 56 84-92 96 106 70-54v160H0z" fill="#7d8fa3"/>
  <path d="m234 28-26 28 16 8 12-10 16 12 10-10z" fill="#fff"/>
  <path d="m0 190 120-60 100 52 90-40 90 44v54H0z" fill="#c98a3b"/>
  <path d="M0 214q180-34 400 0v26H0z" fill="#5c4a2a"/>
</svg>
=== tests
- Мәзірдің үш тармағы да көрінеді @w360 :: { const bad = $$(".list a").find((a) => { const r = rect(a), hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !hit || !hit.closest(".list"); }); return !bad || `«${text(bad)}» тармағын басқа элемент жауып тұр`; }
- Мәзір батырманың астында, суретпен қабаттасады @w360 :: const l = rect($(".list")), b = rect($(".more button")), h = rect($(".hero")); return (near(l.top, b.bottom, 3) && near(l.right, b.right, 2) && l.bottom > h.top + 40) || "Мәзір орнынан ауысып кетті. Ол батырманың дәл астында ашылуы керек"
- Жолақ жоғарыда қалады, сурет астынан өтеді @w360 :: { document.body.style.paddingBottom = "1500px"; window.scrollTo(0, 110); const t = rect($(".top")), s = rect($(".top strong")), hit = document.elementFromPoint((s.left + s.right) / 2, (s.top + s.bottom) / 2); if (!near(t.top, 0)) return `110 пиксель айналдырып көрдім: жолақ ${Math.round(t.top)} пиксельге жылжыды`; return (hit && hit.closest(".top") !== null) || "Айналдырғанда сурет жолақтың үстіне шығып кетті"; }
- Атау суреттің бұрышында көрініп тұр @w360 :: { const h = rect($(".hero h1")), i = rect($(".hero img")), hit = document.elementFromPoint((h.left + h.right) / 2, (h.top + h.bottom) / 2); return (near(h.left - i.left, 12, 1.5) && near(i.bottom - h.bottom, 12, 1.5) && hit === $(".hero h1")) || "Күзгі Алатау жазуы суреттің сол жақ төменгі бұрышында, оның үстінде тұруы керек"; }
=== hints
- `.list` саны 100, суреттікі 2. Сонда да мәзір астында. Демек, 100 саны суретпен мүлде салыстырылып жатқан жоқ.
- `.list` қай топтың ішінде? Сыртқы элементтерін бірінен соң бірін тексер де, `z-index` берілгенін тап. Суретпен сол сан салыстырылады.
- Екі жол бар: `.top` санын суреттікінен үлкен қыл, мысалы `z-index: 3;`, не `.hero` ережесінен `z-index` жолын алып таста.
=== after
Мәзірдің 100 саны керек болмай қалды: ол өз тобында жалғыз. Үлкен бетте сандарды ойдан қоймай, қабаттарды бір жерге айнымалы қылып жазған ыңғайлы: `--layer-top: 10`, `--layer-dialog: 20`.
:::

:::task guide
@ level: 3
@ title: Ұзын беттің төрт көмекшісі
=== text
Үңгірге сапар туралы бет ұзын. HTML дайын, `style.css` файлында оны оқуға ыңғайлы қыл:

- `.top` жолағы айналдырғанда экранның жоғарғы шетінде қалады, мәтін оның астынан өтеді;
- мәзірдегі сілтеме бөлімге апарғанда, бөлімнің атауы жолақтың астында қалмайды;
- `.up` сілтемесі экранның оң жақ төменгі бұрышында, екі шеттен де 16 пиксель қашық тұрады, бет жылжыса да қозғалмайды;
- `.skip` сілтемесі әдетте экранда көрінбейді, ал `Tab` басып фокус келгенде жоғарыда, бәрінің үстінде шығады.
=== start style.css
body {
  margin: 0;
  font-family: system-ui, sans-serif;
}

.top {
  display: flex;
  gap: 16px;
  padding: 16px;
  background: #123a56;
}

.top a {
  color: #fff;
}

.skip {
  display: inline-block;
  padding: 12px 16px;
  color: #123a56;
  background: #f3c98b;
}

.up {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  color: #fff;
  background: #9b2335;
}

main {
  max-width: 640px;
  padding: 0 16px 80px;
}
=== ref style.css
html {
  scroll-padding-top: 64px;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  gap: 16px;
  padding: 16px;
  background: #123a56;
}

.top a {
  color: #fff;
}

.skip {
  position: fixed;
  top: -100px;
  left: 8px;
  z-index: 2;
  display: inline-block;
  padding: 12px 16px;
  color: #123a56;
  background: #f3c98b;
}

.skip:focus {
  top: 8px;
}

.up {
  position: fixed;
  right: 16px;
  bottom: 16px;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  color: #fff;
  background: #9b2335;
}

main {
  max-width: 640px;
  padding: 0 16px 80px;
}
=== ro index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Үңгірге сапар</title>
  <link rel="stylesheet" href="style.css">
</head>
<body id="start">
  <a class="skip" href="#main">Мазмұнға өту</a>
  <header class="top">
    <a href="#prep">Дайындық</a>
    <a href="#road">Жол</a>
    <a href="#rules">Ереже</a>
  </header>
  <main id="main">
    <h1>Үңгірге сапар</h1>
    <section id="prep">
      <h2>Дайындық</h2>
      <p>Үңгірдің ішінде жазда да салқын. Жылы күртеше мен табаны сырғымайтын аяқ киім ал.</p>
      <p>Әр адамда өз қолшамы болсын, қосалқы батареясын да ұмытпа.</p>
      <p>Телефон заряды түгел болса да, оны шам ретінде есептеме.</p>
      <p>Су мен жеңіл тамақты ортақ сөмкеге емес, әркім өзіне салады.</p>
    </section>
    <section id="road">
      <h2>Жол</h2>
      <p>Автобус мектеп алдынан таңғы жетіде шығады, жол екі сағатқа созылады.</p>
      <p>Соңғы екі километр - жаяу. Соқпақ белгіленген, бірақ жаңбырдан кейін батпақ болады.</p>
      <p>Кіреберісте бәріміз жиналып, санымызды түгендейміз.</p>
      <p>Қайтар жол дәл сондай, кешкі алтыда мектепте боламыз.</p>
    </section>
    <section id="rules">
      <h2>Ереже</h2>
      <p>Топтан бөлінбе, жетекшінің алдына шықпа.</p>
      <p>Сталактиттерді ұстама: қолдың майы олардың өсуіне кедергі жасайды.</p>
      <p>Қоқысыңды өзіңмен бірге алып қайт.</p>
      <p>Шаршасаң, ұялмай айт, топ бірге демалады.</p>
    </section>
  </main>
  <a class="up" href="#start" aria-label="Беттің басына">↑</a>
</body>
</html>
=== tests
- Жолақ айналдырғанда жоғарыда қалады @w360 :: { document.body.style.paddingBottom = "1500px"; window.scrollTo(0, 300); const t = rect($(".top")), hit = document.elementFromPoint(300, 10); if (!near(t.top, 0)) return `300 пиксель айналдырып көрдім: жолақ ${Math.round(t.top)} пиксельге жылжыды`; return (hit && hit.closest(".top") !== null) || "Мәтін жолақтың үстінен өтіп жатыр"; }
- Бөлімнің атауы жолақтың астында қалмайды @w360 :: { document.body.style.paddingBottom = "1500px"; for (const id of ["prep", "road", "rules"]) { $("#" + id).scrollIntoView({ behavior: "instant" }); const h = rect($(`#${id} h2`)).top, t = rect($(".top")).bottom; if (h < t - 1) return `«${text($(`#${id} h2`))}» атауының ${Math.round(t - h)} пикселі жолақтың астында қалды`; } return rect($("#road")).top > -400; }
- Жоғары апаратын сілтеме бұрышта, айналдырса да орнында @w360 :: { document.body.style.paddingBottom = "1500px"; const W = document.documentElement.clientWidth; for (const y of [0, 500]) { window.scrollTo(0, y); const r = rect($(".up")), x = Math.round(W - r.right), b = Math.round(innerHeight - r.bottom); if (!near(x, 16, 1.5) || !near(b, 16, 1.5)) return y ? "500 пиксель айналдырып көрдім: сілтеме орнында қалмады" : b < 0 ? "Сілтеме экранда көрінбейді, ол беттің соңында қалып қойды" : `Сілтеме оң жақ шеттен ${x}, төменгі шеттен ${b} пиксель қашық`; } return near(rect($(".up")).width, 48) || "Сілтеменің ені 48 пиксель болып қалуы керек"; }
- Өткізу сілтемесі әдетте көрінбейді @w360 :: { const s = $(".skip"), r = rect(s); if (css(s, "display") === "none" || css(s, "visibility") === "hidden") return "display: none мен visibility: hidden сілтемені пернетақтадан да жасырады, оған фокус келмейді"; return r.bottom <= 0 || r.right <= 0 || r.width <= 1 || css(s, "opacity") === "0" || css(s, "clipPath") !== "none" || "Сілтеме әлі экранда тұр"; }
- Фокус келгенде бәрінің үстінде шығады @w360 :: { const s = $(".skip"); s.focus(); await wait(300); const r = rect(s), hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.width < 40) return "Фокус келді, бірақ сілтеме экранға шықпады. :focus ережесі керек"; return hit === s || "Сілтеме шықты, бірақ оны жолақ жауып тұр"; }
=== hints
- Төрт талап, төрт бөлек шешім: біріне `sticky`, біріне `fixed`, біріне айналдыру кезінде қалатын орын, соңғысына екі күй керек.
- Бөлім атауы үшін `html` тегіне `scroll-padding-top` бер, мәні жолақтың биіктігінен кем болмасын. `.skip` экранның сыртына теріс `top` арқылы шығады, фокуста қайтады.
- `.top { position: sticky; top: 0; z-index: 1; }`, `.up { position: fixed; right: 16px; bottom: 16px; }`, `.skip { position: fixed; top: -100px; z-index: 2; }`, `.skip:focus { top: 8px; }`.
=== after
Төртеуі бірге беттің кімге керек екенін көрсетеді: тінтуірмен жүретін адамға, телефондағы саусаққа, пернетақтаға. `.skip` сілтемесін көпшілік ешқашан көрмейді, ал пернетақтамен жүретін адам әр бетте бүкіл мәзірді басып шықпайды.
:::

:::quiz
1. Белгіге `position: absolute; top: 0; right: 0` жазылған, ал сыртқы элементтерінің ешқайсысында `position` жоқ. Белгі қайда тұрады?
a) Өзі тұрған элементтің оң жақ бұрышында
b) Өз орнында, ештеңе өзгермейді
c) Беттің басында, оң жақ шетте !
d) Көрінбейді, өйткені тірегі жоқ
> Тірек табылмаса, элемент беттің басынан өлшенеді. Өзі тұрған элемент өздігінен тірек болмайды, оған `position: relative` керек.
2. Карточкаға `position: relative` ғана жазылды, `top` пен `left` жоқ. Не өзгереді?
a) Карточка ағыннан шығып, көршісін жабады
b) Көзге ештеңе өзгермейді, бірақ ішіндегі абсолют элементтерге тірек болады !
c) Карточка беттің басына көшеді
d) Карточканың ішіндегі мәтін ортаға тураланады
> Шеті берілмесе, `relative` ештеңе жылжытпайды. Ағыннан шығаратын - `absolute` пен `fixed`.
3. Екі элементке `position` берілді де, көршілері жылжып, олардың орнын бірден иемденді. Қай мәндер осылай істейді?
a) `relative` және `sticky`
b) `static` және `relative`
c) `sticky` және `fixed`
d) `absolute` және `fixed` !
> Осы екеуі ғана элементті ағыннан шығарады. `relative` пен `sticky` элементтің орнын сақтайды, сондықтан көршілері қозғалмайды.
4. Тақырыпқа `position: sticky` мен фон берілді, бірақ айналдырғанда ол бетпен бірге кетіп қалады. Алдымен нені тексересің?
a) `top` мәні жазылған ба !
b) `z-index` жеткілікті үлкен бе
c) Ені `100%` берілген бе
d) Тақырып `<header>` ішінде ме
> Шек көрсетілмесе, жабысатын жер жоқ. `z-index` қабаттың ретіне ғана қатысты, ал тегтің атауы мүлде әсер етпейді.
5. Кәдімгі абзацқа `z-index: 50` жазылды, басқа қасиеті жоқ. Ол көрші суреттің үстіне шыға ма?
a) Иә, 50 кез келген берілмеген саннан үлкен
b) Иә, бірақ сурет HTML-де бұрын жазылса ғана
c) Жоқ, өйткені 100-ден кіші сан есепке алынбайды
d) Жоқ, `z-index` мұндай абзацқа әсер етпейді !
> `z-index` үшін элементтің `position` мәні `static` болмауы керек, не ол flex контейнердің не тордың баласы болуы керек. Санның үлкендігі мұны өзгертпейді.
6. Мәзірдің `z-index` саны 9999, бірақ ол терезенің астында қалды. Терезенің саны 5. Ең ықтимал себебі қандай?
a) Браузер 1000-нан үлкен санды қабылдамайды
b) Мәзір `z-index` саны 5-тен кіші элементтің ішінде тұр !
c) Терезе HTML-де мәзірден кейін жазылған
d) Мәзірге `position: absolute` берілген
> Іштегі сан өз қабаттасу контексінің сыртына шықпайды, тереземен сыртқы элементтің саны салыстырылады. HTML реті сандар тең болғанда ғана шешеді.
7. Экранның түбінде биіктігі 64 пиксель бекітілген жолақ бар. Беттің соңғы жолы оның астында қалып қойды. Не істеу керек?
a) `body` тегіне `padding-bottom: 64px` беру !
b) Жолаққа `z-index: -1` жазу
c) Соңғы абзацқа `position: relative` беру
d) Жолақтың биіктігін `height: auto` қылу
> Бекітілген элемент ағында орын алмайды, сондықтан орынды бетке өзің қосасың. Теріс `z-index` жолақты мазмұнның астына жіберіп, батырмасын бастырмай қоюы мүмкін.
8. Үш карточканы қатар қою керек, мәтіндерінің ұзындығы әртүрлі. Неге `position: absolute` мен `left: 0`, `left: 220px`, `left: 440px` жарамайды?
a) Абсолют элементке ен беруге болмайды
b) `left` үш рет қайталанса, соңғысы ғана орындалады
c) Контейнердің биіктігі нөл болып, келесі бөлік карточкалардың астына кіріп кетеді !
d) Абсолют элементтер телефонда көрсетілмейді
> Ағыннан шыққан балалар контейнердің биіктігіне қосылмайды, экран тарылса, келесі жолға да түспейді. Grid пен Flexbox екеуін де өзі шешеді.
:::
