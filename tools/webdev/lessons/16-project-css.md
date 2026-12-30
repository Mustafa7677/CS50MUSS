---
stage: css
title: Жоба: Наурыз фестивалінің беті
lead: Дайын HTML-ге стильді нөлден бастап өзің жазасың. Алты қадамнан кейін фестиваль беті телефонда да, кең экранда да жинақы тұрады, түнгі режимде күңгірт түске ауысады, ал күн төбенің артынан көтеріліп шығады.
time: 120
goals:
- Бетті телефон нұсқасынан бастап, қадамдап толық безендіру
- Беттің барлық түсін бір палитрада ұстау
- Күндізгі және түнгі режимді бір стиль файлымен беру
- Жабысқақ жолақты, карточка торын және басты бөлікті бір бетте біріктіру
- Дайын бетті әр енде, екі режимде, пернетақтамен және қозғалыссыз тексеру
terms:
- таныстыру беті | landing page | Бір шараны не өнімді түсіндіріп, оқырманды бір қадамға апаратын бет.
- басты бөлік | hero section | Бет ашылғанда бірінші көрінетін жер: не болады, қашан болады және негізгі батырма.
- негізгі әрекет | call to action | Беттің басты батырмасы айтатын қадам, мысалы «Бағдарламаны көру».
- палитра | color palette | Бір жерде аталған, бүкіл бет ортақ қолданатын түстер.
- түнгі режим | dark mode | Беттің фоны күңгірт, мәтіні ашық нұсқасы. Құрылғының баптауына қарай қосылады.
recap:
- Жұмыс телефоннан басталады: негізгі ережелер тар экранға арналады, кең экранға керегі `@media (min-width: …)` ішінде қосылады.
- Түс `:root` ішіндегі палитрада бір рет аталады, қалған ережелер оны `var()` арқылы алады.
- `color-scheme: light dark` мен `light-dark()` бірге бір бетке күндізгі және түнгі режим береді.
- HTML ішіндегі `<svg>` бөліктеріне беттің CSS-і жетеді, ал `<img>` арқылы қосылған суреттің ішіне жетпейді.
- Контраст екі режимде бөлек тексеріледі: күндіз анық мәтін түнгі режимде жоғалып кетуі мүмкін.
- Қозғалыс ең соңында қосылады, онсыз да бет толық жұмыс істейді.
---
## Не құрамыз {#result}

22 наурызда Жиделі саябағында фестиваль өтеді. Мына мысал - оның бетіндегі ең жоғарғы бөліктің шағын нұсқасы.

:::live mini
@ height: 500
@ note: Нәтиженің енін «Телефон» мен «Компьютер» арасында ауыстырып көр. Сосын `:root` ішіндегі `--accent` мәнін `light-dark(#9d2b22, #ff9c8f)` қыл: бір жол өзгерді, ал бетте неше жер ауысты?
=== index.html
<section class="hero">
  <div>
    <p class="date">22 наурыз, 11:00-20:00</p>
    <h1>Көктемді бірге қарсы аламыз</h1>
    <a href="#program">Бағдарламаны көру</a>
  </div>
  <img src="nauryz.svg" alt="Күн астындағы киіз үй" width="400" height="280">
</section>
=== style.css
:root {
  color-scheme: light dark;
  --page: light-dark(#f5faf2, #111a15);
  --ink: light-dark(#1c2b21, #e8f1e9);
  --accent: light-dark(#17704a, #74d4a0);
  --on-accent: light-dark(#ffffff, #07291a);
}

body {
  background-color: var(--page);
  color: var(--ink);
}

.date { color: var(--accent); }

a {
  background-color: var(--accent);
  color: var(--on-accent);
}

@media (min-width: 600px) {
  .hero {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    gap: 24px;
  }
}
=== look.css
/* Өлшемдер мен қаріп */
body { margin: 16px; font-family: system-ui, sans-serif; line-height: 1.5; }
.date { font-weight: 600; }
h1 { margin: 0 0 24px; font-size: clamp(1.9rem, 1rem + 4vw, 3rem); line-height: 1.15; }
a { display: inline-block; padding: 11px 22px; border-radius: 999px; text-decoration: none; }
img { display: block; width: 100%; max-width: 420px; height: auto; margin-top: 20px; }
=== nauryz.svg
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280" viewBox="0 0 400 280">
  <g class="sun" stroke="#eba21c" stroke-width="7" stroke-linecap="round">
    <circle cx="312" cy="76" r="28" fill="#eba21c"/>
    <path d="M312 30V16M312 136v-14M266 76h-14M372 76h-14M279 43l-10-10"/>
    <path d="M355 119l-10-10M345 43l10-10M269 119l10-10"/>
  </g>
  <path d="M0 214c70-42 130-42 200-12s130 20 200-16v94H0z" fill="#6aa86f"/>
  <path d="M112 166c16-42 48-62 88-62s72 20 88 62z" fill="#e2cfae"/>
  <path d="M182 106c5-10 31-10 36 0z" fill="#8a5a34"/>
  <path d="M118 166h164l-6 84H124z" fill="#fbf3e2"/>
  <path d="M112 164h176v14H112z" fill="#b8322a"/>
  <path d="M118 171h164" stroke="#fbf3e2" stroke-width="4" stroke-dasharray="8 8"/>
  <path d="M184 190h32v60h-32z" fill="#8a5a34"/>
  <path d="M0 246c90-24 170-10 240-4s110-4 160-14v52H0z" fill="#3f8253"/>
  <path d="M54 262v-20M92 270v-22M330 262v-20" stroke="#24573a" stroke-width="4"/>
  <path d="M44 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
  <path d="M82 232l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#e9a23b"/>
  <path d="M320 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
</svg>
:::

Мұндай бетті **таныстыру беті** (landing page) дейді: ол бір шараны түсіндіріп, оқырманды бір қадамға апарады. Ашылғанда бірінші көрінетін жері - **басты бөлік** (hero section). Онда үш нәрсе тұрады: не болады, қашан болады және бір батырма.

Батырмадағы сөз **негізгі әрекетті** (call to action) дәл айтады. «Бағдарламаны көру» деген жазудан не болатыны түсінікті, ал «Басу» дегеннен түсініксіз.

## Алты қадам {#plan}

HTML дайын: жоғарғы жолақ, суреті бар басты бөлік, алты шара, байланыс. Сен `style.css` файлын ғана жазасың. Әр қадам алдыңғысының үстіне қосылады, ал келесі тапсырма дайын үлгіден басталады, сондықтан бір жерде тұрып қалсаң да, әрі қарай жүре аласың. Өз кодыңмен жалғастырғың келсе, оны көшіріп, келесі қадамның редакторына қой.

| Қадам | Не қосылады | Біткені неден білінеді |
|---|---|---|
| [1. Негіз](#t-base) | палитра, қаріп, мазмұнның ені | 320 пиксельде ештеңе бүйірге шықпайды |
| [2. Жолақ](#t-top) | жабысқақ мәзір, батырма, фокус | `Tab` басқанда фокус сызығы көрінеді |
| [3. Карточкалар](#t-cards) | тор, өрнек, түс | баған санын тордың өзі таңдайды |
| [4. Кең экран](#t-wide) | мәтін мен сурет қатар | 800 пиксельден бастап екі баған |
| [5. Түнгі режим](#t-dark) | палитраның екінші түстері | мәтін екі режимде де анық |
| [6. Қозғалыс](#t-finish) | көтерілетін күн мен карточка | азайту қосылса, бәрі тыныш |

Реті кездейсоқ емес. Алдымен мазмұн оқылатын болады, сосын орнына қойылады, безендіру мен қозғалыс соңында келеді. Уақытың төртінші қадамға ғана жетсе де, қолыңда толық жұмыс істейтін бет қалады.

## Бір палитра, екі режим {#themes}

**Палитра** (color palette) - `:root` ішіндегі айнымалылар. Карточка да, батырма да түсті солардан алады. Түнгі режимге жаңа ереже жазбаймыз, әр айнымалыға екінші түс береміз.

:::live pair
@ height: 430
@ note: `.night` ережесіндегі `dark` орнына `light` жаз: екі карточка бірдей болады. Сосын `--card` жолындағы екі түстің орнын ауыстырып көр: екі карточкада да мәтін жоғалады.
=== index.html
<article class="card day">
  <h2>Асық ату</h2>
  <p>12:00, негізгі алаң</p>
  <label>Топ атауы <input type="text" name="team"></label>
</article>
<article class="card night">
  <h2>Асық ату</h2>
  <p>12:00, негізгі алаң</p>
  <label>Топ атауы <input type="text" name="team"></label>
</article>
=== style.css
:root {
  --card: light-dark(#ffffff, #1b2720);
  --ink: light-dark(#1c2b21, #e8f1e9);
}

.day { color-scheme: light; }
.night { color-scheme: dark; }

.card {
  background-color: var(--card);
  color: var(--ink);
}
=== look.css
body { margin: 16px; background: #a9bcae; font-family: system-ui, sans-serif; }
.card { margin-bottom: 16px; padding: 4px 20px 20px; border-radius: 16px; }
input { max-width: 100%; padding: 8px; font: inherit; }
:::

`light-dark(бірінші, екінші)` екі түстің біреуін береді: күндізгі режимде біріншісін, **түнгі режимде** (dark mode) екіншісін. Қай режим екенін `color-scheme` қасиеті шешеді. Мысалда ол әр карточкаға бөлек берілген, ал нағыз бетте бір жол жетеді:

```css
:root {
  color-scheme: light dark;
  --page: light-dark(#f5faf2, #111a15);
}
```

`light dark` деген жазу «екеуіне де дайынмын» дегенді білдіреді, браузер құрылғының баптауына қарап өзі таңдайды. Сол қасиет форма өрістері мен айналдыру жолағының түсін де ауыстырады: мысалдағы екі өрісті салыстыр.

`light-dark()` функциясын барлық негізгі браузер 2024 жылдың мамырынан бері түсінеді. Ескірек кодта мынадай жазу кездеседі, нәтижесі сондай:

```css
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --page: #111a15;
  }
}
```

:::predict clash
@ q: Бұл бет әрқашан түнгі режимде тұрады, оны `color-scheme: dark` жолы айтып тұр. Карточканың мәтіні қалай көрінеді?
@ height: 130
=== index.html
<p class="card">Арқан тартыс 16:00-де басталады</p>
=== style.css
:root {
  color-scheme: dark;
  --ink: light-dark(#1c2b21, #e8f1e9);
}

.card {
  background-color: white;
  color: var(--ink);
}
=== look.css
body { margin: 16px; font-family: system-ui, sans-serif; }
.card { margin: 0; padding: 20px; border-radius: 12px; font-size: 1.2rem; }
=== options
* Күңгірт фонда ақшыл мәтін, анық оқылады
* Ақ фонда күңгірт мәтін, анық оқылады
*! Ақ фонда ақшыл мәтін, әрең оқылады
* Күңгірт фонда күңгірт мәтін, әрең оқылады
=== why
Мәтін палитрадан ақшыл түсін алды, ал фон `white` деп тікелей жазылған, оны ешкім ауыстырмайды. Фонды да палитрадағы айнымалыға байлау керек.
:::

:::warn
Түстің кодын карточкаға тікелей жазу. Күндіз айырмасы білінбейді, ал түнгі режимде сол карточка жарқырап, мәтіні жоғалып кетеді. Жоба біткенде `style.css` ішінен `#` белгісін іздеп шық: түс кодтары тек `:root` ішінде тұруы керек.
:::

## Қозғалысқа екі құрал {#tools}

Алтыншы қадамда [қозғалыс сабағында](week-15.html) болмаған екі нәрсе керек. Біріншісі - сілтеме басылғанда беттің бөлімге қалай жететіні.

:::live jump
@ height: 240
@ note: «Жол» сілтемесін бас: бет бөлімге секірмей, жылжып барады. Енді `smooth` орнына `auto` жазып, іске қосып, қайта бас.
=== index.html
<nav class="top">
  <a href="#food">Дастарқан</a>
  <a href="#way">Жол</a>
</nav>
<section id="food">
  <h2>Дастарқан</h2>
  <p>Көжені сағат бірден бастап құямыз.</p>
</section>
<section id="way">
  <h2>Қалай жетесің</h2>
  <p>«Саябақ» аялдамасынан үш минут.</p>
</section>
=== style.css
.top {
  position: sticky;
  top: 0;
}

html { scroll-padding-top: 60px; }

@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
}
=== look.css
body { margin: 0; font-family: system-ui, sans-serif; }
.top { display: flex; gap: 20px; padding: 0 16px; background: #17704a; }
.top a { padding: 12px 0; color: white; }
section { min-height: 260px; padding: 0 16px; }
h2 { margin: 0; padding-top: 12px; }
:::

Ұзын беттің жылжуы - үлкен қозғалыс. Сондықтан `scroll-behavior: smooth` жолы `no-preference` ішінде тұр: азайтуды сұраған адамда бет бөлімге бірден түседі. Ал `scroll-padding-top` саған [таныс](week-13.html#scroll), ол тақырыпты жабысқақ жолақтың астынан шығарады.

Екінші құрал суретке қатысты. Фестиваль бетінде күн мен киіз үй HTML ішіне `<svg>` тегімен жазылған. Неге файлмен қоспадық? Болжап көр.

:::predict inside
@ q: Екі суреттегі күннің класы бірдей. `.sun` ережесі қайсысын бояйды?
@ height: 120
=== index.html
<svg viewBox="0 0 120 80" width="120" height="80" role="img" aria-label="Күн, HTML ішінде">
  <circle class="sun" cx="60" cy="40" r="26" fill="#9aa5a0"/>
</svg>
<img src="sun.svg" width="120" height="80" alt="Күн, бөлек файлда">
=== style.css
.sun { fill: orange; }
=== sun.svg
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80">
  <circle class="sun" cx="60" cy="40" r="26" fill="#9aa5a0"/>
</svg>
=== options
* Екеуін де, өйткені класы бірдей
*! Бірінші суреттегіні ғана
* Екінші суреттегіні ғана
* Ешқайсысын, SVG түсін CSS өзгертпейді
=== why
HTML ішіне жазылған `<svg>` бөліктері - беттің кәдімгі элементтері, `fill` қасиеті олардың түсін ауыстырады. Ал `<img>` файлдан дайын суретті салады, оның ішіндегі класты беттің CSS-і көрмейді.
:::

Фестиваль суретінде күннің шеңбері мен сәулелері `<g class="sun">` ішінде тұр. `<g>` (group) бірнеше пішінді бір топқа жинайды, сондықтан `.sun` ережесі оларды бірге қозғайды.

## Тексеру тізімі {#check}

Алтыншы қадамнан кейін бетті мына тізіммен өзің қарап шық. Автоматты тексеру өлшемді көреді, ал көзге жайлы ма, соны сен ғана айта аласың.

- **Ені.** 320, 360, 768, 1280 пиксель: бет бүйірге жылжымайды, мәтін шетке жабыспайды.
- **Үлкейту.** Браузерде бетті 200%-ға ірілет: жазулар бірін-бірі жаппайды.
- **Пернетақта.** Басынан аяғына дейін `Tab` арқылы жүр: фокус әр қадамда көрініп тұрады.
- **Контраст.** Күндізгі және түнгі режимді бөлек қара, екеуінде де ең солғын мәтіннен баста.
- **Қозғалыс.** Азайтуды қосып, бетті қайта аш: мазмұн түгел орнында.
- **Сілтемелер.** Мәзірдегі үш сілтеме өз бөліміне апарады.

:::note
Мәтінін де қарап шық: [HTML жобасындағы ереже](week-6.html#privacy) мұнда да күшінде. Байланысқа ұйымның ортақ поштасы жетеді, ешкімнің телефоны мен мекенжайы жазылмайды.
:::

## Өз компьютеріңде және одан әрі {#home}

:::do
1. HTML жобасындағы `mereke` бумасының қасынан `nauryz` деген бума аш, ішіне `index.html` мен `style.css` файлын құр.
2. Алтыншы қадамдағы екі файлдың дайын кодын соларға көшіріп, сақта.
3. `index.html` файлын браузерде аш. Стиль қосылмаса, екі файл бір бумада ма, `<link>` ішіндегі атау дәл `style.css` пе, соны қара.
4. Chrome не Edge ішінде `F12` бас, сосын `Ctrl + Shift + P` басып, `Show Rendering` жолын таңда. `prefers-color-scheme` мәнін ауыстырып, түнгі режимді қара.
:::

Енді бетті өзіңдікі қыл. Бірнеше идея:

- жеті түсті ауыстырып, мәтінін жаңартып, күзгі жәрмеңкенің не мектеп мерейтойының бетін шығар;
- «Былтыр қалай өтті» бөлімін қос: тор, `aspect-ratio`, `object-fit`;
- командаға тіркелу формасын сал, өрістері түнгі режимде де оқылсын;
- карточкаға контейнер сұрауын қосып, оны тар бүйірлік бағанға да жарайтын қыл.

Бағдарламаны сүзу, орын санын көрсету үшін бетке логика керек. Оны [келесі сабақта](week-17.html), JavaScript-пен бірге бастаймыз.

:::task base
@ level: 1
@ title: 1-қадам: палитра мен негіз
=== text
Палитра `:root` ішінде дайын тұр. Оны бетке қосып, мазмұнның енін шекте.

- `<body>`: сыртқы шегінісі жоқ, фоны `--page`, мәтіні `--ink`, қарпі `system-ui, sans-serif`, жол биіктігі қаріп өлшемінен 1,5-1,7 есе үлкен.
- Сілтемелердің түсі - `--accent`.
- `.wrap`: телефонда екі шетінен де 16 пиксель (`1rem`) орын қалады. Кең экранда мазмұнның ені - 1088 пиксель (`68rem`), өзі ортада тұрады.
- `<h1>` қарпі экранмен бірге өседі: 320 пиксельде 30-36 пиксель, 1280 пиксельде 50-60 пиксель.
=== ro index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Наурыз фестивалі: 22 наурыз, Жиделі саябағы</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="top">
    <div class="wrap bar">
      <a class="logo" href="#hero">Наурыз</a>
      <nav>
        <a href="#program">Бағдарлама</a>
        <a href="#food">Дастарқан</a>
        <a href="#way">Жол</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="wrap hero" id="hero">
      <div>
        <p class="date">22 наурыз, 11:00-20:00</p>
        <h1>Көктемді бірге қарсы аламыз</h1>
        <p>Жиделі саябағында ән, ұлттық ойын, қолөнер және наурыз көже. Кіру тегін.</p>
        <a class="cta" href="#program">Бағдарламаны көру</a>
      </div>
      <svg class="art" viewBox="0 0 400 280" role="img" aria-label="Күн астындағы киіз үй">
        <g class="sun" stroke="#eba21c" stroke-width="7" stroke-linecap="round">
          <circle cx="312" cy="76" r="28" fill="#eba21c"/>
          <path d="M312 30V16M312 136v-14M266 76h-14M372 76h-14M279 43l-10-10"/>
          <path d="M355 119l-10-10M345 43l10-10M269 119l10-10"/>
        </g>
        <path d="M0 214c70-42 130-42 200-12s130 20 200-16v94H0z" fill="#6aa86f"/>
        <path d="M112 166c16-42 48-62 88-62s72 20 88 62z" fill="#e2cfae"/>
        <path d="M182 106c5-10 31-10 36 0z" fill="#8a5a34"/>
        <path d="M118 166h164l-6 84H124z" fill="#fbf3e2"/>
        <path d="M112 164h176v14H112z" fill="#b8322a"/>
        <path d="M118 171h164" stroke="#fbf3e2" stroke-width="4" stroke-dasharray="8 8"/>
        <path d="M184 190h32v60h-32z" fill="#8a5a34"/>
        <path d="M0 246c90-24 170-10 240-4s110-4 160-14v52H0z" fill="#3f8253"/>
        <path d="M54 262v-20M92 270v-22M330 262v-20" stroke="#24573a" stroke-width="4"/>
        <path d="M44 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
        <path d="M82 232l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#e9a23b"/>
        <path d="M320 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
      </svg>
    </section>

    <section class="wrap" id="program">
      <h2>Бағдарлама</h2>
      <div class="cards">
        <article class="card">
          <time>11:00</time>
          <h3>Ашылу концерті</h3>
          <p>Мектеп ансамблі он күй орындайды.</p>
        </article>
        <article class="card">
          <time>12:00</time>
          <h3>Асық ату</h3>
          <p>Үш адамнан команда құр, асықты біз береміз.</p>
        </article>
        <article class="card">
          <time>13:00</time>
          <h3>Наурыз көже</h3>
          <p>Үлкен қазан бәріне жетеді, кесеңді ала кел.</p>
        </article>
        <article class="card">
          <time>14:30</time>
          <h3>Киіз басу</h3>
          <p>Шеберден үйреніп, өз оюыңды жасайсың.</p>
        </article>
        <article class="card">
          <time>16:00</time>
          <h3>Арқан тартыс</h3>
          <p>Сыныптар арасындағы жарыс, жеңгенге тәтті сыйлық.</p>
        </article>
        <article class="card">
          <time>18:30</time>
          <h3>Алтыбақан кеші</h3>
          <p>Әткеншек, ән және би. Жылы киін: кешке салқын.</p>
        </article>
      </div>
    </section>

    <div class="wrap info">
      <section id="food">
        <h2>Дастарқан</h2>
        <p>Көжені 13:00-ден бастап құямыз. Біздің қазандағы жеті дәм:</p>
        <ul>
          <li>су, сүт, ет, тұз</li>
          <li>бидай, тары, қатық</li>
        </ul>
      </section>
      <section id="way">
        <h2>Қалай жетесің</h2>
        <p>12 және 37-автобус, «Саябақ» аялдамасы. Одан негізгі қақпаға дейін үш минут.</p>
        <p>Велосипед қоятын орын қақпаның жанында.</p>
      </section>
    </div>
  </main>

  <footer class="wrap">
    <p>Ұйымдастырушы: 5-мектептің оқушылар кеңесі,
      <a href="mailto:nauryz@mektep.example">nauryz@mektep.example</a></p>
  </footer>
</body>
</html>
=== start style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

/* Қалғанын өзің жаз: body, сілтеме, h1, .wrap */
=== ref style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}
=== tests
- Беттің түстері палитрадан алынған :: {
  const root = document.documentElement, v = { "--page": "#102030", "--ink": "#203040", "--accent": "#304050" };
  for (const k in v) root.style.setProperty(k, v[k]);
  const bad = [["фон", color(document.body, "backgroundColor"), "#102030"], ["мәтін", color($("h1"), "color"), "#203040"], ["сілтеме", color($("footer a"), "color"), "#304050"]].filter((x) => x[1] !== x[2]).map((x) => x[0]);
  for (const k in v) root.style.removeProperty(k);
  return !bad.length || `Палитраға байланбаған: ${bad.join(", ")}. Түсін var() арқылы ал`; }
- Беттің шетінде бос жиек жоқ :: ["marginTop", "marginRight", "marginBottom", "marginLeft"].every((k) => parseFloat(css(document.body, k)) === 0) || "Браузер <body> айналасына 8 пиксель шегініс қояды, оны нөл қыл"
- Қаріп пен жол биіктігі :: {
  const b = document.body, k = parseFloat(css(b, "lineHeight")) / parseFloat(css(b, "fontSize"));
  if (!/system-ui/.test(css(b, "fontFamily"))) return `Беттің қарпі ${css(b, "fontFamily")}, system-ui болуы керек`;
  return (k >= 1.49 && k <= 1.71) || (k ? `Жол биіктігі қаріп өлшемінен ${k.toFixed(2).replace(".", ",")} есе үлкен, 1,5-1,7 керек` : "Жол биіктігі берілмеген: line-height қос"); }
- Телефонда екі шетінен 16 пиксельден қалады @w360 :: {
  const side = (e) => [rect(e).left + parseFloat(css(e, "paddingLeft")), 360 - rect(e).right + parseFloat(css(e, "paddingRight"))];
  const bad = $$(".wrap").map(side).find((x) => !near(x[0], 16, 1) || !near(x[1], 16, 1));
  return !bad || `Сол жағында ${Math.round(bad[0])}, оң жағында ${Math.round(bad[1])} пиксель қалған, екеуі де 16 болуы керек`; }
- Кең экранда мазмұн 1088 пиксель, ортада тұр @w1400 :: {
  const e = $(".hero"), a = rect(e).left + parseFloat(css(e, "paddingLeft")), b = 1400 - rect(e).right + parseFloat(css(e, "paddingRight"));
  const w = Math.round(1400 - a - b);
  if (!near(a, b, 2)) return `Мазмұн ортада емес: сол жағында ${Math.round(a)}, оң жағында ${Math.round(b)} пиксель`;
  return (w <= 1089 && w >= 1050) || `Мазмұнның ені ${w} пиксель, 1088 болуы керек`; }
- Тақырып 320 пиксельде 30-36 пиксель @w320 :: { const f = parseFloat(css($("h1"), "fontSize")); return (f >= 29.9 && f <= 36.1) || `Ені 320 пиксель экранда <h1> қарпі ${f} пиксель`; }
- Тақырып 1280 пиксельде 50-60 пиксель @w1280 :: { const f = parseFloat(css($("h1"), "fontSize")); return (f >= 49.9 && f <= 60.1) || `Ені 1280 пиксель экранда <h1> қарпі ${f} пиксель`; }
- Ең тар экранда бет бүйірге жылжымайды @w320 :: document.documentElement.scrollWidth <= 320 || `Мазмұнның ені ${document.documentElement.scrollWidth} пиксель, экран 320`
=== hints
- Төрт ереже жетеді: `body`, `a`, `h1`, `.wrap`. Түстің кодын қайта жазба, `var()` қолдан.
- Екі шектің арасында өсетін қаріпке `clamp()`, шеті бар енге `min()` лайық. Екеуі де бейімделгіш бет сабағында болды.
- `.wrap { width: min(100% - 2rem, 68rem); margin: 0 auto; }`, ал қаріпке `clamp(2rem, 1.25rem + 3.5vw, 3.5rem)` жарайды.
=== after
Бет әлі безендірілмеген, бірақ кез келген экранда оқылады. Бір `.wrap` ережесі жолақта да, мазмұнда да, төменгі бөлікте де жұмыс істеп тұр.
:::

:::task top
@ level: 2
@ title: 2-қадам: жолақ пен басты бөлік
=== text
Жоғарғы жолақ пен негізгі батырманы жаса. `.logo`, `.date`, `.art` ережелері дайын.

- `.top` бет жылжығанда экранның жоғарғы шетінде қалады. Фоны `--card`, ал `z-index: 1` оны мазмұнның үстінде ұстайды.
- Логотип сол жақта, `<nav>` оң жақта. Сыймаса, `<nav>` келесі жолға түседі: 320 пиксельде бет бүйірге жылжымайды.
- Жолақтағы әр сілтеменің биіктігі кемінде 44 пиксель.
- `.cta`: фоны `--accent`, мәтіні `--on-accent`, биіктігі кемінде 44 пиксель, асты сызылмаған.
- Пернетақтамен барғанда кез келген сілтеменің айналасына қалыңдығы 3 пиксель, `--accent` түсті тұтас сызық шығады.
- Мәзірден бөлімге барғанда оның тақырыбы жолақтың астында қалмайды.
=== ro index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Наурыз фестивалі: 22 наурыз, Жиделі саябағы</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="top">
    <div class="wrap bar">
      <a class="logo" href="#hero">Наурыз</a>
      <nav>
        <a href="#program">Бағдарлама</a>
        <a href="#food">Дастарқан</a>
        <a href="#way">Жол</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="wrap hero" id="hero">
      <div>
        <p class="date">22 наурыз, 11:00-20:00</p>
        <h1>Көктемді бірге қарсы аламыз</h1>
        <p>Жиделі саябағында ән, ұлттық ойын, қолөнер және наурыз көже. Кіру тегін.</p>
        <a class="cta" href="#program">Бағдарламаны көру</a>
      </div>
      <svg class="art" viewBox="0 0 400 280" role="img" aria-label="Күн астындағы киіз үй">
        <g class="sun" stroke="#eba21c" stroke-width="7" stroke-linecap="round">
          <circle cx="312" cy="76" r="28" fill="#eba21c"/>
          <path d="M312 30V16M312 136v-14M266 76h-14M372 76h-14M279 43l-10-10"/>
          <path d="M355 119l-10-10M345 43l10-10M269 119l10-10"/>
        </g>
        <path d="M0 214c70-42 130-42 200-12s130 20 200-16v94H0z" fill="#6aa86f"/>
        <path d="M112 166c16-42 48-62 88-62s72 20 88 62z" fill="#e2cfae"/>
        <path d="M182 106c5-10 31-10 36 0z" fill="#8a5a34"/>
        <path d="M118 166h164l-6 84H124z" fill="#fbf3e2"/>
        <path d="M112 164h176v14H112z" fill="#b8322a"/>
        <path d="M118 171h164" stroke="#fbf3e2" stroke-width="4" stroke-dasharray="8 8"/>
        <path d="M184 190h32v60h-32z" fill="#8a5a34"/>
        <path d="M0 246c90-24 170-10 240-4s110-4 160-14v52H0z" fill="#3f8253"/>
        <path d="M54 262v-20M92 270v-22M330 262v-20" stroke="#24573a" stroke-width="4"/>
        <path d="M44 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
        <path d="M82 232l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#e9a23b"/>
        <path d="M320 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
      </svg>
    </section>

    <section class="wrap" id="program">
      <h2>Бағдарлама</h2>
      <div class="cards">
        <article class="card">
          <time>11:00</time>
          <h3>Ашылу концерті</h3>
          <p>Мектеп ансамблі он күй орындайды.</p>
        </article>
        <article class="card">
          <time>12:00</time>
          <h3>Асық ату</h3>
          <p>Үш адамнан команда құр, асықты біз береміз.</p>
        </article>
        <article class="card">
          <time>13:00</time>
          <h3>Наурыз көже</h3>
          <p>Үлкен қазан бәріне жетеді, кесеңді ала кел.</p>
        </article>
        <article class="card">
          <time>14:30</time>
          <h3>Киіз басу</h3>
          <p>Шеберден үйреніп, өз оюыңды жасайсың.</p>
        </article>
        <article class="card">
          <time>16:00</time>
          <h3>Арқан тартыс</h3>
          <p>Сыныптар арасындағы жарыс, жеңгенге тәтті сыйлық.</p>
        </article>
        <article class="card">
          <time>18:30</time>
          <h3>Алтыбақан кеші</h3>
          <p>Әткеншек, ән және би. Жылы киін: кешке салқын.</p>
        </article>
      </div>
    </section>

    <div class="wrap info">
      <section id="food">
        <h2>Дастарқан</h2>
        <p>Көжені 13:00-ден бастап құямыз. Біздің қазандағы жеті дәм:</p>
        <ul>
          <li>су, сүт, ет, тұз</li>
          <li>бидай, тары, қатық</li>
        </ul>
      </section>
      <section id="way">
        <h2>Қалай жетесің</h2>
        <p>12 және 37-автобус, «Саябақ» аялдамасы. Одан негізгі қақпаға дейін үш минут.</p>
        <p>Велосипед қоятын орын қақпаның жанында.</p>
      </section>
    </div>
  </main>

  <footer class="wrap">
    <p>Ұйымдастырушы: 5-мектептің оқушылар кеңесі,
      <a href="mailto:nauryz@mektep.example">nauryz@mektep.example</a></p>
  </footer>
</body>
</html>
=== start style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: #4a5d50;
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

/* Қалғанын өзің жаз: .top, .bar, nav, .cta, фокус */
=== ref style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: #4a5d50;
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }
=== tests
- Бет жылжығанда жолақ орнында қалады @w360 :: {
  const gap = rect($(".hero")).top - rect($(".top")).bottom;
  window.scrollTo({ top: 500, behavior: "instant" });
  const y = Math.round(rect($(".top")).top);
  window.scrollTo({ top: 0, behavior: "instant" });
  if (y < 0) return "Бетті төмен айналдырғанда жолақ бірге кетіп қалды: position: sticky мен top: 0 екеуі де керек";
  if (y > 0) return `Жолақ экранның шетінен ${y} пиксель төмен тұр, 0 болуы керек`;
  return gap >= -1 || "Жолақ басты бөлікті жауып тұр: ол өз орнын сақтасын, position мәні sticky болсын"; }
- Жолақтың фоны бар, мазмұннан жоғары тұр :: {
  const t = $(".top"), root = document.documentElement;
  root.style.setProperty("--card", "#102030");
  const c = color(t, "backgroundColor");
  root.style.removeProperty("--card");
  if (c !== "#102030") return "Жолақтың фоны --card айнымалысынан алынуы керек";
  return parseInt(css(t, "zIndex")) >= 1 || "Келесі қадамдағы карточкалар жолақтың үстіне шығып кетпеуі үшін z-index: 1 керек"; }
- Логотип сол жақта, мәзір оң жақта @w800 :: {
  const l = rect($(".logo")), n = rect($("nav")), a = rect($$("nav a")[2]);
  if (l.bottom <= n.top || n.bottom <= l.top) return "Кең экранда логотип пен мәзір бір қатарда тұрсын";
  return (near(l.left, 16, 2) && near(a.right, 784, 2)) || `Логотип сол шеттен ${Math.round(l.left)}, мәзірдің соңы оң шеттен ${Math.round(800 - a.right)} пиксельде: екеуі де 16 болуы керек`; }
- Ең тар экранда ештеңе шықпайды @w320 :: document.documentElement.scrollWidth <= 320 || `Мазмұнның ені ${document.documentElement.scrollWidth} пиксель. Жолаққа flex-wrap қос`
- Басу аумағы жеткілікті @w360 :: { const bad = [...$$(".bar a"), $(".cta")].find((a) => rect(a).height < 44); return !bad || `«${text(bad)}» сілтемесінің биіктігі ${Math.round(rect(bad).height)} пиксель, кемінде 44 керек`; }
- Негізгі батырма палитрадан боялған :: {
  const root = document.documentElement, c = $(".cta");
  root.style.setProperty("--accent", "#102030"); root.style.setProperty("--on-accent", "#e0d0c0");
  const bg = color(c, "backgroundColor"), ink = color(c, "color");
  root.style.removeProperty("--accent"); root.style.removeProperty("--on-accent");
  if (bg !== "#102030") return ".cta фоны --accent айнымалысынан алынуы керек";
  if (ink !== "#e0d0c0") return ".cta мәтіні --on-accent айнымалысынан алынуы керек";
  return !/underline/.test(css(c, "textDecorationLine")) || ".cta асты әлі сызылып тұр"; }
- Фокус әр сілтемеде көрінеді :: {
  for (const a of [$(".logo"), $("nav a"), $(".cta"), $("footer a")]) {
    await focus(a);
    if (css(a, "outlineStyle") !== "solid" || !near(parseFloat(css(a, "outlineWidth")), 3, 0.1)) return `«${text(a)}» сілтемесіне Tab арқылы келгенде 3 пиксель тұтас сызық шықпады`;
    if (color(a, "outlineColor") !== color($("footer a"), "color")) return "Фокус сызығының түсі --accent болуы керек";
  }
  return true; }
- Бөлімге барғанда тақырып көрініп тұр @w360 :: {
  $("#program").scrollIntoView({ block: "start", behavior: "instant" });
  const h = rect($("#program h2")).top, b = rect($(".top")).bottom;
  window.scrollTo({ top: 0, behavior: "instant" });
  return h >= b - 1 || `Тақырыптың ${Math.round(b - h)} пикселі жолақтың астында қалды: html үшін scroll-padding-top мәнін үлкейт`; }
=== hints
- Жолақтан баста: `.top` жабысады, `.bar` екі бөлікті екі шетке итереді. Содан кейін сілтемелердің биіктігі, батырма, фокус.
- `.bar` пен `nav` үшін `display: flex; flex-wrap: wrap;`, `.bar` үшін тағы `justify-content: space-between`. Сілтемені блок қылып, `padding` берсең, биіктігі өседі.
- Соңғы екі талап: `a:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }` және `html { scroll-padding-top: 6rem; }`.
=== after
Пернетақтамен жүретін адам, телефон ұстаған адам, тінтуірі бар адам - үшеуі де осы жолақты пайдалана алады. Үлгіде `scroll-padding-top` мәні жолақтың биіктігінен екі есе үлкен, себебі тар экранда мәзір екі қатарға бөлінеді.
:::

:::task cards
@ level: 2
@ title: 3-қадам: бағдарлама карточкалары
=== text
Алты шараны карточкаға сал. Баған санын тордың өзіне таңдатсаң, медиа сұрау керек болмайды.

- `.cards`: 320 пиксельде бір баған, 700 пиксельде екі, 1280 пиксельде үш баған. Аралығы 16 пиксель.
- `.card`: фоны `--card`, бұрышының радиусы кемінде 8 пиксель, мәтіннен шетіне дейін кемінде 16 пиксель.
- Әр карточканың жоғарғы шетінде `::before` арқылы салынған өрнек бар: биіктігі 8 пиксель, ені карточкамен бірдей, түсі `--accent`. Үзік не тұтас болатынын өзің шеш.
- `<time>` қалың, түсі `--accent`, карточкадағы `<p>` түсі `--soft`.
=== ro index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Наурыз фестивалі: 22 наурыз, Жиделі саябағы</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="top">
    <div class="wrap bar">
      <a class="logo" href="#hero">Наурыз</a>
      <nav>
        <a href="#program">Бағдарлама</a>
        <a href="#food">Дастарқан</a>
        <a href="#way">Жол</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="wrap hero" id="hero">
      <div>
        <p class="date">22 наурыз, 11:00-20:00</p>
        <h1>Көктемді бірге қарсы аламыз</h1>
        <p>Жиделі саябағында ән, ұлттық ойын, қолөнер және наурыз көже. Кіру тегін.</p>
        <a class="cta" href="#program">Бағдарламаны көру</a>
      </div>
      <svg class="art" viewBox="0 0 400 280" role="img" aria-label="Күн астындағы киіз үй">
        <g class="sun" stroke="#eba21c" stroke-width="7" stroke-linecap="round">
          <circle cx="312" cy="76" r="28" fill="#eba21c"/>
          <path d="M312 30V16M312 136v-14M266 76h-14M372 76h-14M279 43l-10-10"/>
          <path d="M355 119l-10-10M345 43l10-10M269 119l10-10"/>
        </g>
        <path d="M0 214c70-42 130-42 200-12s130 20 200-16v94H0z" fill="#6aa86f"/>
        <path d="M112 166c16-42 48-62 88-62s72 20 88 62z" fill="#e2cfae"/>
        <path d="M182 106c5-10 31-10 36 0z" fill="#8a5a34"/>
        <path d="M118 166h164l-6 84H124z" fill="#fbf3e2"/>
        <path d="M112 164h176v14H112z" fill="#b8322a"/>
        <path d="M118 171h164" stroke="#fbf3e2" stroke-width="4" stroke-dasharray="8 8"/>
        <path d="M184 190h32v60h-32z" fill="#8a5a34"/>
        <path d="M0 246c90-24 170-10 240-4s110-4 160-14v52H0z" fill="#3f8253"/>
        <path d="M54 262v-20M92 270v-22M330 262v-20" stroke="#24573a" stroke-width="4"/>
        <path d="M44 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
        <path d="M82 232l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#e9a23b"/>
        <path d="M320 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
      </svg>
    </section>

    <section class="wrap" id="program">
      <h2>Бағдарлама</h2>
      <div class="cards">
        <article class="card">
          <time>11:00</time>
          <h3>Ашылу концерті</h3>
          <p>Мектеп ансамблі он күй орындайды.</p>
        </article>
        <article class="card">
          <time>12:00</time>
          <h3>Асық ату</h3>
          <p>Үш адамнан команда құр, асықты біз береміз.</p>
        </article>
        <article class="card">
          <time>13:00</time>
          <h3>Наурыз көже</h3>
          <p>Үлкен қазан бәріне жетеді, кесеңді ала кел.</p>
        </article>
        <article class="card">
          <time>14:30</time>
          <h3>Киіз басу</h3>
          <p>Шеберден үйреніп, өз оюыңды жасайсың.</p>
        </article>
        <article class="card">
          <time>16:00</time>
          <h3>Арқан тартыс</h3>
          <p>Сыныптар арасындағы жарыс, жеңгенге тәтті сыйлық.</p>
        </article>
        <article class="card">
          <time>18:30</time>
          <h3>Алтыбақан кеші</h3>
          <p>Әткеншек, ән және би. Жылы киін: кешке салқын.</p>
        </article>
      </div>
    </section>

    <div class="wrap info">
      <section id="food">
        <h2>Дастарқан</h2>
        <p>Көжені 13:00-ден бастап құямыз. Біздің қазандағы жеті дәм:</p>
        <ul>
          <li>су, сүт, ет, тұз</li>
          <li>бидай, тары, қатық</li>
        </ul>
      </section>
      <section id="way">
        <h2>Қалай жетесің</h2>
        <p>12 және 37-автобус, «Саябақ» аялдамасы. Одан негізгі қақпаға дейін үш минут.</p>
        <p>Велосипед қоятын орын қақпаның жанында.</p>
      </section>
    </div>
  </main>

  <footer class="wrap">
    <p>Ұйымдастырушы: 5-мектептің оқушылар кеңесі,
      <a href="mailto:nauryz@mektep.example">nauryz@mektep.example</a></p>
  </footer>
</body>
</html>
=== start style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: #4a5d50;
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }

/* 3. Бағдарлама карточкалары */
=== ref style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: #4a5d50;
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }

/* 3. Бағдарлама карточкалары */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}

.card {
  position: relative;
  overflow: hidden;
  padding: 1.75rem 1.25rem 1.25rem;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: var(--card);
}

.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 8px;
  background-image: linear-gradient(90deg, var(--accent) 16px, transparent 16px);
  background-size: 24px 8px;
}

.card h3, .card p { margin: 0.25rem 0 0; }
.card p { color: var(--soft); }

.card time {
  color: var(--accent);
  font-weight: 700;
}
=== tests
- Телефонда бір баған, ештеңе шықпайды @w320 :: {
  const n = new Set($$(".card").map((x) => Math.round(rect(x).left))).size, w = document.documentElement.scrollWidth;
  if (w > 320) return `Мазмұнның ені ${w} пиксель: minmax() ішіндегі ең кіші ен тар экраннан үлкен`;
  return n === 1 || `Ені 320 пиксель экранда ${n} баған тұр, біреу болуы керек`; }
- 700 пиксельде екі баған @w700 :: { const n = new Set($$(".card").map((x) => Math.round(rect(x).left))).size; return n === 2 || `Ені 700 пиксель экранда ${n} баған тұр, екеу болуы керек`; }
- 1280 пиксельде үш баған @w1280 :: { const n = new Set($$(".card").map((x) => Math.round(rect(x).left))).size; return n === 3 || `Ені 1280 пиксель экранда ${n} баған тұр, үшеу болуы керек`; }
- Аралығы 16 пиксель @w1280 :: {
  const r = $$(".card").map(rect), x = r[1].left - r[0].right, y = r[3].top - r[0].bottom;
  return (near(x, 16, 1) && near(y, 16, 1)) || `Карточкалардың арасы көлденеңінен ${Math.round(x)}, тігінен ${Math.round(y)} пиксель, 16 болуы керек`; }
- Карточканың фоны, бұрышы, ішкі шегінісі :: {
  const c = $(".card"), root = document.documentElement;
  root.style.setProperty("--card", "#102030");
  const bg = color(c, "backgroundColor");
  root.style.removeProperty("--card");
  if (bg !== "#102030") return "Карточканың фоны --card айнымалысынан алынуы керек";
  if (parseFloat(css(c, "borderTopLeftRadius")) < 8) return `Бұрышының радиусы ${css(c, "borderTopLeftRadius")}, кемінде 8px керек`;
  const a = rect(c), p = rect($(".card p")), t = rect($(".card time"));
  const d = Math.min(p.left - a.left, a.right - p.right, a.bottom - p.bottom, t.top - a.top);
  return d >= 15.5 || `Мәтін карточканың шетінен ${Math.round(d)} пиксельде тұр, кемінде 16 керек`; }
- Жоғарғы шетінде өрнек бар :: {
  const c = $(".card"), g = (k) => css(c, k, "::before");
  if (/^(none|normal)$/.test(g("content"))) return "::before шықпай тұр: оған content: \"\" керек";
  const more = g("boxSizing") === "border-box" ? 0 : parseFloat(g("borderTopWidth")) + parseFloat(g("borderBottomWidth"));
  const h = parseFloat(g("height")) + more, w = parseFloat(g("width"));
  if (!near(h, 8, 0.5)) return `Өрнектің биіктігі ${h} пиксель, 8 болуы керек`;
  if (!near(w, c.clientWidth, 4)) return `Өрнектің ені ${Math.round(w)} пиксель, ал карточканыкі ${c.clientWidth}. Абсолют өрнек карточкадан өлшенуі үшін .card ішінде position: relative тұруы керек`;
  return !/absolute/.test(g("position")) || Math.abs(parseFloat(g("top"))) <= 1 || "Өрнек карточканың жоғарғы шетінде тұрсын"; }
- Өрнек пен уақыттың түсі палитрадан :: {
  const look = () => ["backgroundImage", "backgroundColor", "borderTopColor"].map((k) => css($(".card"), k, "::before")).join(" ");
  const root = document.documentElement, was = look();
  root.style.setProperty("--accent", "#102030"); root.style.setProperty("--soft", "#304050");
  const now = look(), t = color($(".card time"), "color"), p = color($(".card p"), "color");
  root.style.removeProperty("--accent"); root.style.removeProperty("--soft");
  if (was === now) return "Өрнектің түсі --accent айнымалысынан алынуы керек";
  if (t !== "#102030") return "<time> түсі --accent айнымалысынан алынуы керек";
  if (p !== "#304050") return "Карточкадағы <p> түсі --soft айнымалысынан алынуы керек";
  return parseInt(css($(".card time"), "fontWeight")) >= 600 || "<time> қалың болуы керек"; }
=== hints
- Алдымен торды, сосын бір карточканы бітір. Өрнек карточканың ішінде тұратын абсолют орналасқан бөлік, сондықтан `.card` үшін `position: relative` керек.
- `minmax(17rem, 1fr)` 320 пиксельге сыяды: `17rem` - 272 пиксель. Ал оқырман қаріпті ірілетсе, `rem` бірге өсіп, баған экраннан шығады, `min(100%, 17rem)` осыдан сақтайды. Өрнек дөңгелек бұрыштан шығып тұрмауы үшін `overflow: hidden` қос.
- Тор: `grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));`. Өрнек: `content: ""; position: absolute; top: 0; left: 0; width: 100%; height: 8px;` және фон.
=== after
Бір жол екі-үш медиа сұраудың орнын басты. Жетінші шара қосылса да, тор оны өзі орналастырады.
:::

:::task wide
@ level: 2
@ title: 4-қадам: кең экран
=== text
Телефон нұсқасы дайын. Енді 800 пиксельден бастап бос орынды пайдалан, ал одан тар экранда ештеңе өзгермесін.

- `.hero`: мәтін сол жақта, сурет оң жақта, екеуінің ортасы бір деңгейде.
- `.info`: «Дастарқан» мен «Қалай жетесің» қатар тұрады, ендері бірдей.
- Екі жерде де бағандардың арасы кемінде 24 пиксель.
=== ro index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Наурыз фестивалі: 22 наурыз, Жиделі саябағы</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="top">
    <div class="wrap bar">
      <a class="logo" href="#hero">Наурыз</a>
      <nav>
        <a href="#program">Бағдарлама</a>
        <a href="#food">Дастарқан</a>
        <a href="#way">Жол</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="wrap hero" id="hero">
      <div>
        <p class="date">22 наурыз, 11:00-20:00</p>
        <h1>Көктемді бірге қарсы аламыз</h1>
        <p>Жиделі саябағында ән, ұлттық ойын, қолөнер және наурыз көже. Кіру тегін.</p>
        <a class="cta" href="#program">Бағдарламаны көру</a>
      </div>
      <svg class="art" viewBox="0 0 400 280" role="img" aria-label="Күн астындағы киіз үй">
        <g class="sun" stroke="#eba21c" stroke-width="7" stroke-linecap="round">
          <circle cx="312" cy="76" r="28" fill="#eba21c"/>
          <path d="M312 30V16M312 136v-14M266 76h-14M372 76h-14M279 43l-10-10"/>
          <path d="M355 119l-10-10M345 43l10-10M269 119l10-10"/>
        </g>
        <path d="M0 214c70-42 130-42 200-12s130 20 200-16v94H0z" fill="#6aa86f"/>
        <path d="M112 166c16-42 48-62 88-62s72 20 88 62z" fill="#e2cfae"/>
        <path d="M182 106c5-10 31-10 36 0z" fill="#8a5a34"/>
        <path d="M118 166h164l-6 84H124z" fill="#fbf3e2"/>
        <path d="M112 164h176v14H112z" fill="#b8322a"/>
        <path d="M118 171h164" stroke="#fbf3e2" stroke-width="4" stroke-dasharray="8 8"/>
        <path d="M184 190h32v60h-32z" fill="#8a5a34"/>
        <path d="M0 246c90-24 170-10 240-4s110-4 160-14v52H0z" fill="#3f8253"/>
        <path d="M54 262v-20M92 270v-22M330 262v-20" stroke="#24573a" stroke-width="4"/>
        <path d="M44 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
        <path d="M82 232l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#e9a23b"/>
        <path d="M320 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
      </svg>
    </section>

    <section class="wrap" id="program">
      <h2>Бағдарлама</h2>
      <div class="cards">
        <article class="card">
          <time>11:00</time>
          <h3>Ашылу концерті</h3>
          <p>Мектеп ансамблі он күй орындайды.</p>
        </article>
        <article class="card">
          <time>12:00</time>
          <h3>Асық ату</h3>
          <p>Үш адамнан команда құр, асықты біз береміз.</p>
        </article>
        <article class="card">
          <time>13:00</time>
          <h3>Наурыз көже</h3>
          <p>Үлкен қазан бәріне жетеді, кесеңді ала кел.</p>
        </article>
        <article class="card">
          <time>14:30</time>
          <h3>Киіз басу</h3>
          <p>Шеберден үйреніп, өз оюыңды жасайсың.</p>
        </article>
        <article class="card">
          <time>16:00</time>
          <h3>Арқан тартыс</h3>
          <p>Сыныптар арасындағы жарыс, жеңгенге тәтті сыйлық.</p>
        </article>
        <article class="card">
          <time>18:30</time>
          <h3>Алтыбақан кеші</h3>
          <p>Әткеншек, ән және би. Жылы киін: кешке салқын.</p>
        </article>
      </div>
    </section>

    <div class="wrap info">
      <section id="food">
        <h2>Дастарқан</h2>
        <p>Көжені 13:00-ден бастап құямыз. Біздің қазандағы жеті дәм:</p>
        <ul>
          <li>су, сүт, ет, тұз</li>
          <li>бидай, тары, қатық</li>
        </ul>
      </section>
      <section id="way">
        <h2>Қалай жетесің</h2>
        <p>12 және 37-автобус, «Саябақ» аялдамасы. Одан негізгі қақпаға дейін үш минут.</p>
        <p>Велосипед қоятын орын қақпаның жанында.</p>
      </section>
    </div>
  </main>

  <footer class="wrap">
    <p>Ұйымдастырушы: 5-мектептің оқушылар кеңесі,
      <a href="mailto:nauryz@mektep.example">nauryz@mektep.example</a></p>
  </footer>
</body>
</html>
=== start style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: #4a5d50;
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }

/* 3. Бағдарлама карточкалары */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}

.card {
  position: relative;
  overflow: hidden;
  padding: 1.75rem 1.25rem 1.25rem;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: var(--card);
}

.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 8px;
  background-image: linear-gradient(90deg, var(--accent) 16px, transparent 16px);
  background-size: 24px 8px;
}

.card h3, .card p { margin: 0.25rem 0 0; }
.card p { color: var(--soft); }

.card time {
  color: var(--accent);
  font-weight: 700;
}

/* 4. Кең экран */
=== ref style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: #4a5d50;
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }

/* 3. Бағдарлама карточкалары */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}

.card {
  position: relative;
  overflow: hidden;
  padding: 1.75rem 1.25rem 1.25rem;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: var(--card);
}

.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 8px;
  background-image: linear-gradient(90deg, var(--accent) 16px, transparent 16px);
  background-size: 24px 8px;
}

.card h3, .card p { margin: 0.25rem 0 0; }
.card p { color: var(--soft); }

.card time {
  color: var(--accent);
  font-weight: 700;
}

/* 4. Кең экран */
@media (min-width: 800px) {
  .hero, .info {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.5rem;
  }

  .hero {
    align-items: center;
    padding: 2rem 0;
  }
}
=== tests
- 799 пиксельде бәрі бұрынғыдай бір баған @w799 :: {
  if (rect($(".art")).top < rect($(".cta")).bottom - 1) return "Тар экранда сурет мәтіннің астында қалуы керек";
  return rect($("#way")).top >= rect($("#food")).bottom - 1 || "Тар экранда «Қалай жетесің» бөлімі «Дастарқанның» астында қалуы керек"; }
- 800 пиксельден бастап мәтін мен сурет қатар @w800 :: {
  const t = rect($(".hero h1")), a = rect($(".art"));
  if (a.left < t.right - 1) return "Сурет мәтіннің оң жағында тұруы керек";
  return document.documentElement.scrollWidth <= 800 || `Мазмұнның ені ${document.documentElement.scrollWidth} пиксель болып кетті`; }
- Мәтін мен суреттің ортасы бір деңгейде @w800 :: {
  const t = rect($(".hero > div")), a = rect($(".art")), d = Math.abs((t.top + t.bottom) / 2 - (a.top + a.bottom) / 2);
  return d <= 14 || `Екеуінің ортасы ${Math.round(d)} пиксельге ауытқып тұр: тік бағытта туралау керек`; }
- Екі бөлім қатар, ені бірдей @w800 :: {
  const f = rect($("#food")), w = rect($("#way"));
  if (!near(f.top, w.top, 2) || w.left < f.right) return "«Дастарқан» мен «Қалай жетесің» бір қатарда тұруы керек";
  return near(f.width, w.width, 2) || `Ендері ${Math.round(f.width)} және ${Math.round(w.width)} пиксель, тең болуы керек`; }
- Бағандардың арасы кемінде 24 пиксель @w800 :: {
  const x = rect($("#way")).left - rect($("#food")).right, y = rect($(".art")).left - rect($(".hero > div")).right;
  return (x >= 23.5 && y >= 23.5) || `Арасы .info ішінде ${Math.round(x)}, .hero ішінде ${Math.round(y)} пиксель`; }
- Карточкалар орнында @w1280 :: { const n = new Set($$(".card").map((x) => Math.round(rect(x).left))).size; return n === 3 || `Карточкалар ${n} баған болып кетті, үшеу қалуы керек`; }
=== hints
- Бір медиа сұрау жетеді. Ішінде `.hero` мен `.info` үшін не өзгереді?
- Екеуіне де бірдей тор керек: екі тең баған және аралық. Туралау тек `.hero` үшін қосылады.
- `@media (min-width: 800px) { .hero, .info { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5rem; } .hero { align-items: center; } }`.
=== after
Кең экранға он шақты жол ғана жетті, қалғанының бәрі телефон нұсқасынан келді. Осы жерден бастап бетті көрсетуге болады: әрі қарай ыңғай мен сән қосылады.
:::

:::task dark
@ level: 3
@ title: 5-қадам: түнгі режим
=== text
Құрылғысында түнгі режим қосулы адамға беттің күңгірт нұсқасын көрсет. Карточка, жолақ, батырма ережелеріне тиіспе, палитраны ғана толықтыр. Түнгі түстерді өзің таңда.

- Күндізгі режимде бәрі бұрынғы түсінде қалады.
- Түнгі режимде беттің фоны күңгірт, мәтіні ашық, карточканың фоны беттің фонынан өзгеше.
- `color-scheme` қойылған: айналдыру жолағы да, кейін қосылатын форма өрістері де бірге ауысады.
- Екі режимде де контраст кемінде 4,5:1. Мәтін, `.date` және сілтеме беттің фонымен, мәзір жолақтың фонымен, карточканың уақыты мен абзацы карточканың фонымен, `.cta` мәтіні өз фонымен салыстырылады.

Бір ережеде палитраға қосылмай қалған түс бар. Оны да тауып түзет.
=== ro index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Наурыз фестивалі: 22 наурыз, Жиделі саябағы</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="top">
    <div class="wrap bar">
      <a class="logo" href="#hero">Наурыз</a>
      <nav>
        <a href="#program">Бағдарлама</a>
        <a href="#food">Дастарқан</a>
        <a href="#way">Жол</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="wrap hero" id="hero">
      <div>
        <p class="date">22 наурыз, 11:00-20:00</p>
        <h1>Көктемді бірге қарсы аламыз</h1>
        <p>Жиделі саябағында ән, ұлттық ойын, қолөнер және наурыз көже. Кіру тегін.</p>
        <a class="cta" href="#program">Бағдарламаны көру</a>
      </div>
      <svg class="art" viewBox="0 0 400 280" role="img" aria-label="Күн астындағы киіз үй">
        <g class="sun" stroke="#eba21c" stroke-width="7" stroke-linecap="round">
          <circle cx="312" cy="76" r="28" fill="#eba21c"/>
          <path d="M312 30V16M312 136v-14M266 76h-14M372 76h-14M279 43l-10-10"/>
          <path d="M355 119l-10-10M345 43l10-10M269 119l10-10"/>
        </g>
        <path d="M0 214c70-42 130-42 200-12s130 20 200-16v94H0z" fill="#6aa86f"/>
        <path d="M112 166c16-42 48-62 88-62s72 20 88 62z" fill="#e2cfae"/>
        <path d="M182 106c5-10 31-10 36 0z" fill="#8a5a34"/>
        <path d="M118 166h164l-6 84H124z" fill="#fbf3e2"/>
        <path d="M112 164h176v14H112z" fill="#b8322a"/>
        <path d="M118 171h164" stroke="#fbf3e2" stroke-width="4" stroke-dasharray="8 8"/>
        <path d="M184 190h32v60h-32z" fill="#8a5a34"/>
        <path d="M0 246c90-24 170-10 240-4s110-4 160-14v52H0z" fill="#3f8253"/>
        <path d="M54 262v-20M92 270v-22M330 262v-20" stroke="#24573a" stroke-width="4"/>
        <path d="M44 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
        <path d="M82 232l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#e9a23b"/>
        <path d="M320 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
      </svg>
    </section>

    <section class="wrap" id="program">
      <h2>Бағдарлама</h2>
      <div class="cards">
        <article class="card">
          <time>11:00</time>
          <h3>Ашылу концерті</h3>
          <p>Мектеп ансамблі он күй орындайды.</p>
        </article>
        <article class="card">
          <time>12:00</time>
          <h3>Асық ату</h3>
          <p>Үш адамнан команда құр, асықты біз береміз.</p>
        </article>
        <article class="card">
          <time>13:00</time>
          <h3>Наурыз көже</h3>
          <p>Үлкен қазан бәріне жетеді, кесеңді ала кел.</p>
        </article>
        <article class="card">
          <time>14:30</time>
          <h3>Киіз басу</h3>
          <p>Шеберден үйреніп, өз оюыңды жасайсың.</p>
        </article>
        <article class="card">
          <time>16:00</time>
          <h3>Арқан тартыс</h3>
          <p>Сыныптар арасындағы жарыс, жеңгенге тәтті сыйлық.</p>
        </article>
        <article class="card">
          <time>18:30</time>
          <h3>Алтыбақан кеші</h3>
          <p>Әткеншек, ән және би. Жылы киін: кешке салқын.</p>
        </article>
      </div>
    </section>

    <div class="wrap info">
      <section id="food">
        <h2>Дастарқан</h2>
        <p>Көжені 13:00-ден бастап құямыз. Біздің қазандағы жеті дәм:</p>
        <ul>
          <li>су, сүт, ет, тұз</li>
          <li>бидай, тары, қатық</li>
        </ul>
      </section>
      <section id="way">
        <h2>Қалай жетесің</h2>
        <p>12 және 37-автобус, «Саябақ» аялдамасы. Одан негізгі қақпаға дейін үш минут.</p>
        <p>Велосипед қоятын орын қақпаның жанында.</p>
      </section>
    </div>
  </main>

  <footer class="wrap">
    <p>Ұйымдастырушы: 5-мектептің оқушылар кеңесі,
      <a href="mailto:nauryz@mektep.example">nauryz@mektep.example</a></p>
  </footer>
</body>
</html>
=== start style.css
/* 1. Палитра мен негіз */
:root {
  --page: #f5faf2;
  --card: #ffffff;
  --line: #cddccd;
  --ink: #1c2b21;
  --soft: #4a5d50;
  --accent: #17704a;
  --on-accent: #ffffff;
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: #4a5d50;
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }

/* 3. Бағдарлама карточкалары */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}

.card {
  position: relative;
  overflow: hidden;
  padding: 1.75rem 1.25rem 1.25rem;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: var(--card);
}

.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 8px;
  background-image: linear-gradient(90deg, var(--accent) 16px, transparent 16px);
  background-size: 24px 8px;
}

.card h3, .card p { margin: 0.25rem 0 0; }
.card p { color: var(--soft); }

.card time {
  color: var(--accent);
  font-weight: 700;
}

/* 4. Кең экран */
@media (min-width: 800px) {
  .hero, .info {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.5rem;
  }

  .hero {
    align-items: center;
    padding: 2rem 0;
  }
}
=== ref style.css
/* 1. Палитра мен негіз */
:root {
  color-scheme: light dark;
  --page: light-dark(#f5faf2, #111a15);
  --card: light-dark(#ffffff, #1b2720);
  --line: light-dark(#cddccd, #35483c);
  --ink: light-dark(#1c2b21, #e8f1e9);
  --soft: light-dark(#4a5d50, #a9bcae);
  --accent: light-dark(#17704a, #74d4a0);
  --on-accent: light-dark(#ffffff, #07291a);
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: var(--soft);
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }

/* 3. Бағдарлама карточкалары */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}

.card {
  position: relative;
  overflow: hidden;
  padding: 1.75rem 1.25rem 1.25rem;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: var(--card);
}

.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 8px;
  background-image: linear-gradient(90deg, var(--accent) 16px, transparent 16px);
  background-size: 24px 8px;
}

.card h3, .card p { margin: 0.25rem 0 0; }
.card p { color: var(--soft); }

.card time {
  color: var(--accent);
  font-weight: 700;
}

/* 4. Кең экран */
@media (min-width: 800px) {
  .hero, .info {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.5rem;
  }

  .hero {
    align-items: center;
    padding: 2rem 0;
  }
}
=== tests
- Күндізгі түстер бұрынғыдай :: {
  await scheme("light");
  const bad = [["беттің фоны", color(document.body, "backgroundColor"), "#f5faf2"], ["мәтін", color($("h1"), "color"), "#1c2b21"], ["карточканың фоны", color($(".card"), "backgroundColor"), "#ffffff"], ["сілтеме", color($("footer a"), "color"), "#17704a"], [".date", color($(".date"), "color"), "#4a5d50"]].find((x) => x[1] !== x[2]);
  return !bad || `Күндізгі режимде ${bad[0]} ${bad[1]} болып кетті, бұрын ${bad[2]} еді`; }
- Түнгі режимде фон күңгірт :: {
  const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  await scheme("dark");
  const p = color(document.body, "backgroundColor"), c = color($(".card"), "backgroundColor");
  if (lum(p) > 0.1) return `Түнгі режимде беттің фоны ${p}: әлі ашық`;
  if (lum(c) > 0.2) return `Түнгі режимде карточканың фоны ${c}: әлі ашық`;
  return p !== c || "Карточканың фоны беттің фонымен бірдей: шеті білінбей кетеді"; }
- Браузер екі режимді де біледі :: { await scheme("dark"); return css(document.documentElement, "colorScheme").includes("dark") || ":root ішінде color-scheme: light dark жоқ"; }
- Екі режимде де мәтін анық оқылады :: {
  const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bad = [];
  for (const s of ["light", "dark"]) {
    await scheme(s);
    const page = color(document.body, "backgroundColor"), card = color($(".card"), "backgroundColor"), top = color($(".top"), "backgroundColor");
    for (const [name, el, bg] of [["мәтін", "h1", page], [".date", ".date", page], ["сілтеме", "footer a", page], ["мәзір", "nav a", top], ["карточканың уақыты", ".card time", card], ["карточканың абзацы", ".card p", card], [".cta", ".cta", color($(".cta"), "backgroundColor")]]) {
      const x = lum(color($(el), "color")), y = lum(bg), k = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      if (k < 4.5) bad.push(`${name} ${k.toFixed(1).replace(".", ",")}:1 (${s === "dark" ? "түнгі" : "күндізгі"})`);
    }
  }
  return !bad.length || `Контрасты жетпейді: ${bad.join("; ")}`; }
- Түс кодтары тек палитрада :: {
  const rest = src("style.css").replace(/(:root|html)\s*\{[^}]*\}/g, "").match(/#[0-9a-f]{3,8}\b/gi);
  return !rest || `Палитрадан тыс тұрған түс: ${rest[0]}. Оның орнына var() жаз`; }
=== hints
- `:root` ішіне `color-scheme: light dark;` қос, сосын әр айнымалының мәнін `light-dark(күндізгі, түнгі)` түріне келтір. Күндізгі түс - қазір тұрғаны.
- Түнгі режимде `--accent` ашық реңкке ауысады, сондықтан `--on-accent` күңгірт болуы керек. Палитраға қосылмаған түсті табу үшін `:root` ережесінен төмен қарай `#` белгісін ізде.
- Мысалы: `--page: light-dark(#f5faf2, #111a15);`, `--accent: light-dark(#17704a, #74d4a0);`. Ал `.date` ішіне `color: var(--soft);` жаз.
=== after
Жеті айнымалы мен бір тікелей түстен басқа ештеңе өзгерген жоқ, ал бүкіл бет түнгі режимге ауысты. Палитраны бірінші қадамда жинағанымыздың пайдасы осы.
:::

:::task finish
@ level: 3
@ title: 6-қадам: қозғалыс және соңғы тексеру
=== text
Бетке аздап жан бітір, бірақ тыныштықты сұраған адамға кедергі қылма.

- `.card` пен `.cta` тінтуір тигенде 2-8 пиксель көтеріледі, `.cta` пернетақта фокусында да көтеріледі. Екеуі де 0,15-0,4 секундта барып, дәл солай қайтады.
- `.sun` - суреттегі күннің тобы. Бет ашылғанда ол `@keyframes` арқылы төбенің артынан көтеріледі: кемінде 60 пиксель төменнен, 1-5 секундта, бір-ақ рет, соңында өз орнында қалады.
- Мәзірдегі сілтеме басылса, бет бөлімге секірмей, жылжып барады.
- Қозғалысты азайту қосылса, үшеуі де өшеді: ауысу жоқ, күн бірден орнында, бет бірден жетеді.

Алдыңғы қадамдардың бәрі бұрынғыдай жұмыс істеп тұрсын.
=== ro index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Наурыз фестивалі: 22 наурыз, Жиделі саябағы</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="top">
    <div class="wrap bar">
      <a class="logo" href="#hero">Наурыз</a>
      <nav>
        <a href="#program">Бағдарлама</a>
        <a href="#food">Дастарқан</a>
        <a href="#way">Жол</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="wrap hero" id="hero">
      <div>
        <p class="date">22 наурыз, 11:00-20:00</p>
        <h1>Көктемді бірге қарсы аламыз</h1>
        <p>Жиделі саябағында ән, ұлттық ойын, қолөнер және наурыз көже. Кіру тегін.</p>
        <a class="cta" href="#program">Бағдарламаны көру</a>
      </div>
      <svg class="art" viewBox="0 0 400 280" role="img" aria-label="Күн астындағы киіз үй">
        <g class="sun" stroke="#eba21c" stroke-width="7" stroke-linecap="round">
          <circle cx="312" cy="76" r="28" fill="#eba21c"/>
          <path d="M312 30V16M312 136v-14M266 76h-14M372 76h-14M279 43l-10-10"/>
          <path d="M355 119l-10-10M345 43l10-10M269 119l10-10"/>
        </g>
        <path d="M0 214c70-42 130-42 200-12s130 20 200-16v94H0z" fill="#6aa86f"/>
        <path d="M112 166c16-42 48-62 88-62s72 20 88 62z" fill="#e2cfae"/>
        <path d="M182 106c5-10 31-10 36 0z" fill="#8a5a34"/>
        <path d="M118 166h164l-6 84H124z" fill="#fbf3e2"/>
        <path d="M112 164h176v14H112z" fill="#b8322a"/>
        <path d="M118 171h164" stroke="#fbf3e2" stroke-width="4" stroke-dasharray="8 8"/>
        <path d="M184 190h32v60h-32z" fill="#8a5a34"/>
        <path d="M0 246c90-24 170-10 240-4s110-4 160-14v52H0z" fill="#3f8253"/>
        <path d="M54 262v-20M92 270v-22M330 262v-20" stroke="#24573a" stroke-width="4"/>
        <path d="M44 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
        <path d="M82 232l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#e9a23b"/>
        <path d="M320 226l5 6 5-8 5 8 5-6c3 11-1 20-10 20s-13-9-10-20z" fill="#cf3a2c"/>
      </svg>
    </section>

    <section class="wrap" id="program">
      <h2>Бағдарлама</h2>
      <div class="cards">
        <article class="card">
          <time>11:00</time>
          <h3>Ашылу концерті</h3>
          <p>Мектеп ансамблі он күй орындайды.</p>
        </article>
        <article class="card">
          <time>12:00</time>
          <h3>Асық ату</h3>
          <p>Үш адамнан команда құр, асықты біз береміз.</p>
        </article>
        <article class="card">
          <time>13:00</time>
          <h3>Наурыз көже</h3>
          <p>Үлкен қазан бәріне жетеді, кесеңді ала кел.</p>
        </article>
        <article class="card">
          <time>14:30</time>
          <h3>Киіз басу</h3>
          <p>Шеберден үйреніп, өз оюыңды жасайсың.</p>
        </article>
        <article class="card">
          <time>16:00</time>
          <h3>Арқан тартыс</h3>
          <p>Сыныптар арасындағы жарыс, жеңгенге тәтті сыйлық.</p>
        </article>
        <article class="card">
          <time>18:30</time>
          <h3>Алтыбақан кеші</h3>
          <p>Әткеншек, ән және би. Жылы киін: кешке салқын.</p>
        </article>
      </div>
    </section>

    <div class="wrap info">
      <section id="food">
        <h2>Дастарқан</h2>
        <p>Көжені 13:00-ден бастап құямыз. Біздің қазандағы жеті дәм:</p>
        <ul>
          <li>су, сүт, ет, тұз</li>
          <li>бидай, тары, қатық</li>
        </ul>
      </section>
      <section id="way">
        <h2>Қалай жетесің</h2>
        <p>12 және 37-автобус, «Саябақ» аялдамасы. Одан негізгі қақпаға дейін үш минут.</p>
        <p>Велосипед қоятын орын қақпаның жанында.</p>
      </section>
    </div>
  </main>

  <footer class="wrap">
    <p>Ұйымдастырушы: 5-мектептің оқушылар кеңесі,
      <a href="mailto:nauryz@mektep.example">nauryz@mektep.example</a></p>
  </footer>
</body>
</html>
=== start style.css
/* 1. Палитра мен негіз */
:root {
  color-scheme: light dark;
  --page: light-dark(#f5faf2, #111a15);
  --card: light-dark(#ffffff, #1b2720);
  --line: light-dark(#cddccd, #35483c);
  --ink: light-dark(#1c2b21, #e8f1e9);
  --soft: light-dark(#4a5d50, #a9bcae);
  --accent: light-dark(#17704a, #74d4a0);
  --on-accent: light-dark(#ffffff, #07291a);
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: var(--soft);
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }

/* 3. Бағдарлама карточкалары */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}

.card {
  position: relative;
  overflow: hidden;
  padding: 1.75rem 1.25rem 1.25rem;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: var(--card);
}

.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 8px;
  background-image: linear-gradient(90deg, var(--accent) 16px, transparent 16px);
  background-size: 24px 8px;
}

.card h3, .card p { margin: 0.25rem 0 0; }
.card p { color: var(--soft); }

.card time {
  color: var(--accent);
  font-weight: 700;
}

/* 4. Кең экран */
@media (min-width: 800px) {
  .hero, .info {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.5rem;
  }

  .hero {
    align-items: center;
    padding: 2rem 0;
  }
}

/* 6. Қозғалыс */
=== ref style.css
/* 1. Палитра мен негіз */
:root {
  color-scheme: light dark;
  --page: light-dark(#f5faf2, #111a15);
  --card: light-dark(#ffffff, #1b2720);
  --line: light-dark(#cddccd, #35483c);
  --ink: light-dark(#1c2b21, #e8f1e9);
  --soft: light-dark(#4a5d50, #a9bcae);
  --accent: light-dark(#17704a, #74d4a0);
  --on-accent: light-dark(#ffffff, #07291a);
}

* { box-sizing: border-box; }

h1, h2, h3 { line-height: 1.2; }
h2 { margin: 2.5rem 0 1rem; }

body {
  margin: 0;
  background-color: var(--page);
  color: var(--ink);
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

a { color: var(--accent); }

h1 { font-size: clamp(2rem, 1.25rem + 3.5vw, 3.5rem); }

.wrap {
  width: min(100% - 2rem, 68rem);
  margin: 0 auto;
}

/* 2. Жоғарғы жолақ пен басты бөлік */
.logo { font-weight: 800; }

.date {
  color: var(--soft);
  font-weight: 600;
}

.art {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 1rem auto 0;
}

.top {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--line);
  background-color: var(--card);
}

.bar, nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;
}

.bar { justify-content: space-between; }

.bar a {
  display: block;
  padding: 10px 0;
}

.cta {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 999px;
  background-color: var(--accent);
  color: var(--on-accent);
  font-weight: 700;
}

.bar a, .cta { text-decoration: none; }

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 3px;
}

html { scroll-padding-top: 6rem; }

/* 3. Бағдарлама карточкалары */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}

.card {
  position: relative;
  overflow: hidden;
  padding: 1.75rem 1.25rem 1.25rem;
  border: 1px solid var(--line);
  border-radius: 16px;
  background-color: var(--card);
}

.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 8px;
  background-image: linear-gradient(90deg, var(--accent) 16px, transparent 16px);
  background-size: 24px 8px;
}

.card h3, .card p { margin: 0.25rem 0 0; }
.card p { color: var(--soft); }

.card time {
  color: var(--accent);
  font-weight: 700;
}

/* 4. Кең экран */
@media (min-width: 800px) {
  .hero, .info {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.5rem;
  }

  .hero {
    align-items: center;
    padding: 2rem 0;
  }
}

/* 6. Қозғалыс */
.card, .cta { transition: translate 0.2s ease-out, box-shadow 0.2s ease-out; }

.card:hover, .cta:hover, .cta:focus-visible {
  translate: 0 -4px;
  box-shadow: 0 8px 20px rgb(0 0 0 / 20%);
}

.sun { animation: rise 2.5s ease-out; }

@keyframes rise {
  from { translate: 0 150px; }
}

@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
}

@media (prefers-reduced-motion: reduce) {
  .card, .cta { transition: none; }
  .sun { animation: none; }
}
=== tests
- Карточка мен батырма көтеріледі :: {
  for (const s of [".card", ".cta"]) {
    const e = $(s), y = rect(e).top;
    await hover(e);
    const d = Math.round(y - rect(e).top);
    if (d < 2 || d > 8) return `Тінтуір тигенде ${s} ${d} пиксель көтерілді, 2-8 аралығында болсын`;
  }
  return true; }
- Батырма пернетақта фокусында да көтеріледі :: { const e = $(".cta"), y = rect(e).top; await focus(e); const d = Math.round(y - rect(e).top); return (d >= 2 && d <= 8) || `Tab арқылы келгенде .cta ${d} пиксель көтерілді`; }
- Екеуі де біртіндеп барып, біртіндеп қайтады :: {
  for (const s of [".card", ".cta"]) {
    const e = $(s), p = css(e, "transitionProperty").split(", "), d = css(e, "transitionDuration").split(", ").map(parseFloat), i = p.findLastIndex((x) => /^(all|translate|transform)$/.test(x));
    const t = i < 0 ? 0 : d[i % d.length];
    if (!t) return `Қалыпты күйдегі ${s} үшін көтерілудің transition мәні жоқ`;
    if (t < 0.149 || t > 0.401) return `${s} ${String(t).replace(".", ",")} секундта көтеріледі, 0,15-0,4 аралығында болсын`;
  }
  return true; }
- Күн төбенің артынан бір рет көтеріледі @w1280 :: {
  const s = $(".sun"), a = s.getAnimations()[0];
  if (!a) return ".sun тобында анимация жоқ";
  const t = a.effect.getTiming(), all = t.delay + t.duration * t.iterations;
  if (t.iterations !== 1) return "Күн бір-ақ рет көтерілсін";
  if (t.duration < 1000 || all > 5001) return `Күн ${String(all / 1000).replace(".", ",")} секунд қозғалады, 1-5 аралығында болсын`;
  a.pause(); a.currentTime = t.delay + 1;
  const from = rect(s).top;
  a.finish();
  const to = rect(s).top;
  a.cancel();
  const home = rect(s).top;
  if (from - to < 59) return `Күн ${Math.round(from - to)} пиксель ғана көтерілді, кемінде 60 керек`;
  return near(to, home, 1) || "Анимация біткенде күн өз орнында болуы керек"; }
- Сілтеме басылғанда бет жылжып барады :: { await motion("no-preference"); return css(document.documentElement, "scrollBehavior") === "smooth" || "<html> үшін scroll-behavior: smooth керек"; }
- Азайту қосылса, бәрі тыныш :: {
  await motion("reduce");
  const n = document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime > 100).length;
  if (n) return "Азайту қосылып тұрса да, күн қозғалып жатыр";
  if (css(document.documentElement, "scrollBehavior") === "smooth") return "Азайту қосылса, бет бірден жылжуы керек: scroll-behavior шартын тексер";
  const s = [".card", ".cta"].find((x) => Math.max(...css($(x), "transitionDuration").split(", ").map(parseFloat)) > 0.01);
  return !s || `Азайту қосылса да, ${s} біртіндеп ауысады`; }
- Ең тар экранда бәрі орнында @w320 :: { const w = document.documentElement.scrollWidth, n = new Set($$(".card").map((x) => Math.round(rect(x).left))).size; return (w <= 320 && n === 1) || `Мазмұнның ені ${w} пиксель, карточкалар ${n} баған: алдыңғы қадамдағы бірдеңе бұзылды`; }
- Түнгі режим де орнында :: { await scheme("dark"); return parseInt(color(document.body, "backgroundColor").slice(1, 3), 16) < 90 || "Түнгі режим жоғалып кетті: палитраны қалпына келтір"; }
=== hints
- Алдымен `.card` пен `.cta` үшін `transition` мен `:hover` жаз, сосын күнге `@keyframes`, соңында екі медиа сұрау қос.
- SVG ішіндегі топ та кәдімгі элемент сияқты: `.sun { animation: … }` жұмыс істейді. Соңғы орны өзінің қалыпты орны болғандықтан, `from` кадры ғана жетеді.
- `@keyframes rise { from { translate: 0 150px; } }`. `scroll-behavior: smooth` жолын `no-preference` ішіне, ал `transition: none` мен `animation: none` жолдарын `reduce` ішіне сал.
=== after
Бет дайын: бір HTML, бір стиль, екі режим, кез келген ен. Енді жоғарыдағы тексеру тізімімен өзің қарап шық та, бетті компьютеріңде ашып, бір идеяңды қос.
:::

:::quiz
1. Құрылғыда түнгі режим қосулы. Абзацтың мәтіні қандай түсті болады?
```css
:root {
  color-scheme: light dark;
  --ink: light-dark(#222222, #eeeeee);
}

p { color: var(--ink); }
```
a) `#222222`, өйткені ол тізімде бірінші тұр
b) `#eeeeee`, өйткені екінші түс түнгі режимдікі !
c) Екеуінің орташасы, сұр түс
d) Қара, өйткені `@media` жазылмаған
> `color-scheme: light dark` таңдауды құрылғыға береді, ал `light-dark()` түнгі режимде екінші түсті қайтарады. Бөлек `@media` блогы мұнда керек емес.

2. Күндіз бәрі дұрыс, ал түнгі режимде бір карточканың мәтіні көрінбейді. Неден бастап іздейсің?
a) Карточканың фоны палитрадан емес, тікелей жазылған ба !
b) Карточканың ені телефонға сыя ма
c) Мәтінінің қарпі жүктеліп болды ма
d) HTML-де тақырыптардың реті дұрыс па
> Палитрадан тыс жазылған ақ фон түнгі режимде ауыспайды, ал мәтін ақшыл түске өтеді, екеуі қосылып кетеді. Қалған үшеуі күндіз де білінер еді.

3. Мәзірден «Дастарқан» дегенді бассаң, бөлімнің тақырыбы жабысқақ жолақтың астында қалады. Қай жазу түзетеді?
a) `.top { z-index: 10; }`
b) `.top { margin-bottom: 80px; }`
c) `section { overflow: hidden; }`
d) `html { scroll-padding-top: 80px; }` !
> `scroll-padding-top` бөлімге жеткенде үстінен орын қалдырады. `z-index` жолақты одан да жоғары шығарады, тақырып бәрібір жасырын қалады.

4. Тордың ені 260 пиксель, бағаны `minmax(280px, 1fr)` деп жазылған. Карточка қандай болады?
a) 260 пиксельге дейін тарылады
b) Екі бағанға бөлінеді
c) 280 пиксель болып, тордан шығып тұрады !
d) Мүлде көрінбей қалады
> `minmax()` баған енін ең кіші мәннен түсірмейді, сондықтан 20 пиксель сыртқа шығады. `min(100%, 280px)` жазсаң, баған 260 пиксельге сыяды.

5. Телефон нұсқасы дайын. Кең экранның стилін қалай қосасың?
a) Бөлек HTML жазып, адамды соған жіберемін
b) `min-width` шартының ішіне өзгеретін қасиеттерді ғана жазамын !
c) Бүкіл ережелерді `min-width` ішіне қайта көшіремін
d) Телефон ережелерін `max-width` ішіне жинаймын
> Негізгі ережелер кең экранда да күшінде, сондықтан айырмасын ғана жазу жетеді. Бәрін көшірсең, әр өзгерісті екі жерде жасайсың.

6. `scroll-behavior: smooth` неге `prefers-reduced-motion: no-preference` ішінде тұр?
a) Телефонда ол жұмыс істемейді
b) Әйтпесе сілтемелер ашылмай қалады
c) Сонда бет тезірек жүктеледі
d) Азайтуды сұраған адамға бет бірден жетсін деп !
> Ұзын беттің жылжуы да үлкен қозғалыс, ол кей адамның басын айналдырады. Сілтеме екі жағдайда да жұмыс істейді, тек жылжу тәсілі бөлек.

7. Күнді бір рет көтермей, тоқтаусыз айналдырғың келді. Бетке тағы не қосу керек?
a) Қозғалысты тоқтататын батырма не жалауша !
b) Күнге `z-index` мәні
c) Суреттің екінші, қозғалмайтын көшірмесі
d) Анимацияны әр бес секунд сайын қайта бастау
> Мазмұнның қасында бес секундтан ұзақ қозғалатын нәрсені адам тоқтата алуы керек. Қайта бастау қозғалысты тоқтатпайды, қайта көзге түсіре береді.

8. Сурет `<img src="nauryz.svg">` деп қосылған. `.sun` ережесі күнді қозғамайды. Неге?
a) `<img>` үшін `display: block` жазылмаған
b) `.sun` селекторының айқындылығы жетпейді
c) Беттің CSS-і `<img>` файлының ішіне жетпейді !
d) SVG пішіндеріне анимация беруге болмайды
> `<img>` файлды дайын сурет қылып салады, ішіндегі класс бетке көрінбейді. Селекторды күшейту де көмектеспейді: таңдайтын элемент бетте жоқ. SVG кодын HTML ішіне жазсаң, сол ереже бірден жұмыс істейді.
:::
