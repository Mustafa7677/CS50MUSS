---
stage: html
title: Жоба: ауыл мерекесінің беті
lead: Алты қадамда ауыл мерекесінің толық бетін құрасың: бағдарламасы, уақыт кестесі, алаңның сызбасы және тіркелу формасы болады. Соңында бетті тексеріп, өз компьютеріңе сақтайсың.
time: 120
goals:
- Берілген мәліметті бөлімдерге бөліп, әр бөлігіне сай тег таңдау
- Толық бетті бос қаңқадан бастап қадамдап құру
- Валидатор хабарын оқып, белгілеу қатесін табу
- Беттен жеке мәліметті алып тастап, оны өз компьютеріңде ашу
terms:
- валидатор | validator | Беттің кодын HTML ережесімен салыстырып, әр қатені жол нөмірімен көрсететін тексеруші.
- жеке мәлімет | personal data | Адамды табуға болатын дерек: телефоны, мекенжайы, сыныбы, суреті.
- жариялау | publishing | Бетті интернетке шығару. Содан кейін оны кез келген адам аша алады.
- бастапқы код | source code | Беттің браузерге келген мәтіні, түсініктемелерімен бірге.
recap:
- Алдымен жоспар: қонақтың әр сұрағы бір бөлім болады, ал тегті жауаптың түрі таңдатады.
- Бет қадаммен өседі. Бір бөлік қосылған сайын оны іске қосып, көзбен де, тексерумен де қарайсың.
- Валидатор қатені жол нөмірімен көрсетеді. Біріншісін түзетіп, қайта тексер: қалғанының біразы өзі жоғалады.
- Валидатор мағынаны тексермейді. Сілтеменің қайда апаратынын, `alt` мәтінінің дұрысын өзің қарайсың.
- Жарияланған бетті де, оның бастапқы кодын да кез келген адам оқиды. Жеке нөмір, мекенжай мен құпиясөз ол жерге жазылмайды.
- `index.html` пен суреттер бір бумада тұрады. Бетті басқаға бүкіл бумасымен бересің.
---
## Нені құрастырамыз {#result}

Қайнар ауылы жазда өз күнін тойлайды, ұйымдастырушыларға бет керек. Қонақ одан не болатынын біледі, уақытын табады, сайысқа тіркеледі. Төменде көрші Талды ауылының шағынырақ беті тұр, сенікі осыдан екі есе үлкен болады.

:::live alma
@ height: 320
@ note: Мәзірдегі екі сілтемені бас, форманы бос күйінде жіберіп көр. Сосын кестеге «16:00, Алма бәліш» деген жол қос.
=== index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Алма жинау күні - Талды ауылы</title>
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>
  <header>
    <h1>Алма жинау күні</h1>
    <p>Талды ауылы, <time datetime="2027-09-18">2027 жылғы 18 қыркүйек</time></p>
    <nav>
      <a href="#keste">Қашан</a>
      <a href="#kelu">Келемін</a>
    </nav>
  </header>
  <main id="mazmun">
    <section id="keste">
      <h2>Қашан не болады</h2>
      <table>
        <thead>
          <tr><th scope="col">Уақыты</th><th scope="col">Жұмыс</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">9:00</th><td>Алма теру</td></tr>
          <tr><th scope="row">13:00</th><td>Қайнатпа дайындау</td></tr>
        </tbody>
      </table>
    </section>
    <section id="kelu">
      <h2>Келемін</h2>
      <form>
        <p>
          <label for="san">Неше адамсыңдар?</label>
          <input type="number" id="san" name="san" min="1" max="8" required>
        </p>
        <button type="submit">Жіберу</button>
      </form>
    </section>
  </main>
  <footer>
    <p>Сұрақтар: <a href="mailto:alma@example.com">alma@example.com</a></p>
  </footer>
</body>
</html>
:::

Мұнда жаңа тег жоқ, бәрін алдыңғы алты сабақта көрдің. Жаңасы - көлемі. Жүз жол кодты бір отырыста жазсаң, қатенің қай жерден шыққанын таппай қаласың. Сондықтан бет алты қадаммен өседі, әр қадамның өз тексеруі бар:

1. [Қаңқа](#t-qanqa): беттің басы, мәзірі, төрт бос бөлім және соңы.
2. [Үш сайыс](#t-saiystar): мақалалар мен қосымша кеңес.
3. [Уақыт кестесі](#t-uaqyt): тақырыпшалары бар кесте.
4. [Алаңның сызбасы](#t-karta): сурет, оның сипаттамасы мен түсіндірмесі.
5. [Тіркелу](#t-forma): ережесі бар форма.
6. [Соңғы тексеру](#t-tekseru): бүлінген бетті жөндеу.

Әр қадамның бастапқы кодында алдыңғы қадамның үлгісі тұр. Өз нұсқаңмен жалғастырғың келсе, оның кодын көшіріп, келесі қадамның редакторына қой.

## Алдымен жоспар {#plan}

Код жазбас бұрын бетке кім кіретінін ойла. Қонақ телефонын алып, бірнеше сұраққа жауап іздейді. Әр сұрақ беттің бір бөлігіне айналады, ал тегті жауаптың түрі таңдатады.

| Қонақтың сұрағы | Жауабы неден тұрады | Тег |
|---|---|---|
| Не болады? | бөлек оқуға болатын үш хабарландыру | `<article>` |
| Қашан, қай жерде? | әр жолында уақыт, атау, орын | `<table>` |
| Сахна қай жақта? | сызба мен оның түсіндірмесі | `<figure>`, `<img>` |
| Қалай қатысамын? | адамның өз жауаптары | `<form>` |
| Өзіммен не алайын? | қысқа қосымша тізім | `<aside>`, `<ul>` |
| Кімнен сұраймын? | байланыс | `<footer>` |

Осы кестені қағазға сызсаң, беттің мәзірі де дайын болады: әр ірі бөлімге бір сілтеме.

:::warn
Бәрін жазып болып, бетті соңында бір-ақ ашу. Бір жабылмаған тег қалған жүз жолды бұзып тұрса, қайсысы екенін табу қиын. Бір бөлік қостың ба, іске қос, көзбен қара, содан кейін келесісіне көш. Осылай істесең, қате әрқашан соңғы жазған он жолдың ішінде болады.
:::

## Браузер үндемейді, валидатор айтады {#check}

Браузер қатені өзі жамап, бетті бәрібір көрсететінін білесің. Мына бетте үш қате бар, ал нәтижесі дұрыс сияқты.

:::live silent
@ broken: yes
@ height: 240
@ note: «Дастарқан» сілтемесін бас: бет орнынан қозғалмайды. Екінші бөлімнің `id` мәнін түзетіп, қайта бас. Қалған екі қатені төмендегі кестені оқыған соң ізде.
=== index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <title>Қымыз күні</title>
</head>
<body>
  <h1>Қымыз күні</h1>
  <nav>
    <a href="#oiyn">Ойындар</a>
    <a href="#dastarqan">Дастарқан</a>
  </nav>
  <section id="oiyn">
    <h2>Ойындар</h3>
    <p>Асық ату, арқан тарту, күрес.</p>
  </section>
  <section id="oiyn">
    <h2>Дастарқан</h2>
    <img src="kese.svg" width="120" height="80">
    <p>Бауырсақ пен қымыз тегін.</p>
  </section>
</body>
</html>
=== kese.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80">
  <path d="M20 20 H100 Q96 64 60 64 Q24 64 20 20 Z" fill="#1f4e79"/>
  <ellipse cx="60" cy="20" rx="40" ry="9" fill="#f7f3e8"/>
  <rect x="44" y="64" width="32" height="6" fill="#1f4e79"/>
</svg>
:::

Мұндай қатені **валидатор** (validator) табады. Ол кодты HTML ережесімен салыстырып шығады. W3C ұйымының тегін валидаторы - [Nu Html Checker](https://validator.w3.org/nu/). «Check by» тізімінен «text input» таңдап, беттің кодын түгел қой да, «Check» батырмасын бас. Хабарлары ағылшынша, бірақ жиі шығатыны аз:

| Хабар | Мағынасы |
|---|---|
| `Duplicate ID “oiyn”.` | бір `id` екі жерде тұр |
| `An “img” element must have an “alt” attribute…` | сурет сипатталмаған |
| `End tag “h3” seen, but there were open elements.` | жабатын тег ашқанына сай емес |
| `Unclosed element “article”.` | `<article>` жабылмаған |

Хабарларды жоғарыдан бастап оқы. Біріншісін түзет те, қайта тексер: бір жабылмаған тег артынан бірнеше хабар ертіп келеді. Жол нөмірі валидатор қатені байқаған жерді көрсетеді, себебі сәл жоғарыда болуы мүмкін.

:::predict hash
@ height: 160
@ q: «Сызба» сілтемесін бассаң, не болады?
=== index.html
<h1>Ауыл күні</h1>
<nav><a href="#Syzba">Сызба</a></nav>
<h2 id="keste">Кесте</h2>
<p>10:00 - ашылуы, 11:00 - арқан тарту, 13:00 - дастарқан.</p>
<h2 id="syzba">Сызба</h2>
<p>Сахна жоғарыда, ойын алаңы ортада.</p>
=== options
* Бет сызбаға түседі, бас әріптің айырмасы жоқ
*! Ештеңе болмайды, `Syzba` мен `syzba` - екі бөлек атау
* Бет ең бірінші бөлімге түседі
* Браузер «Бет табылмады» деген хабар шығарады
=== why
`id` мәні әріптеп салыстырылады, бас әріп пен кіші әріп екі бөлек таңба. Валидатор мұндай сілтемені қате демейді: жазылуы ережеге сай, тек апаратын жері жоқ.
:::

Валидатор ережені ғана біледі. `alt="IMG_2041"` те, бос жерге апаратын сілтеме де ол үшін дұрыс. Қалғанын өзің тексересің:

- мәзірдің әр сілтемесін бас;
- бетті тінтуірсіз, `Tab` пен `Enter` арқылы аралап шық;
- форманы бос күйінде, сосын дұрыс толтырып жіберіп көр;
- тек тақырыптарды оқы: беттің не туралы екені түсінікті ме;
- кодты басынан аяғына дейін қарап, артық мәлімет қалмағанын тексер.

## Бетке не жазылмайды {#privacy}

Бетті **жариялау** (publishing) деген - оны бүкіл әлемге ашу. Көршің де, бөтен адам да, іздеу жүйесі де оқиды. Кейін өшірсең де, біреудің компьютерінде не іздеу жүйесінде көшірмесі қалуы мүмкін.

Сондықтан бетке **жеке мәлімет** (personal data), яғни адамды табуға болатын дерек шығарылмайды. Заңда ол «дербес деректер» деп аталады.

| Жазылмайды | Орнына |
|---|---|
| өз телефоның мен үй мекенжайың | ұйымның ортақ поштасы |
| баланың аты-жөні мен сыныбы қатар тұрған тізім | «7-сыныптар командасы» |
| ата-анасы рұқсат бермеген баланың суреті | алаңның не заттардың суреті |
| құпиясөз, кіру коды | ештеңе, олар бетке мүлде керек емес |

Түсініктемеге жасыру да көмектеспейді. `Ctrl + U` басқан адам беттің **бастапқы кодын** (source code) түсініктемелерімен бірге көреді.

:::note
Телефонмен түсірген фотоның файлында түсірілген жердің координатасы сақталуы мүмкін. Үйіңнің алдында түскен суретті сол күйі бетке қойсаң, мекенжайыңды да жариялап жібересің. Телефонның камера баптауынан орынды сақтауды өшіріп қой.
:::

## Өз компьютеріңде {#own}

Бет шынымен сенікі болуы үшін оны өз файлыңа сақта. Сонда оны ашуға интернет те, осы сайт та керек болмайды.

:::do
1. `menin-betim` бумасының қасынан `mereke` деген жаңа бума құрып, оны VS Code ішінде аш.
2. `index.html` деген файл құр да, алтыншы қадамдағы дайын кодыңды түгел көшіріп қой. `Ctrl + S` арқылы сақта.
3. Қасына `alan.svg` файлын құр. Оның коды тапсырмадағы екінші қойындыда тұр.
4. `index.html` файлын екі рет бас. Сызба шықпаса, файлдың атауын кодтағы `src` мәнімен әріптеп салыстыр.
5. Терезені тарылтып, бет телефон енінде қалай тұратынын қара. Кодты валидаторға салып тексер.
6. Форманы толтырып жіберсең, «файл табылмады» деген бет ашылады. Бұл қалыпты: деректі қабылдайтын сервер әлі жоқ.
:::

:::predict sent
@ q: Досыңа `index.html` файлын ғана жібердің, `alan.svg` өзіңде қалды. Ол сызбаның орнынан не көреді?
=== index.html
<h1>Алаңның сызбасы</h1>
<img src="alan.svg" width="300" height="60" alt="Жоғарыда сахна, ортада ойын алаңы">
<p>Қақпа Бұлақ көшесінен ашылады.</p>
=== options
* Сызбаның өзін, ол HTML файлдың ішінде сақталған
* Ештеңе жазылмаған бос орынды
*! «Жоғарыда сахна, ортада ойын алаңы» деген мәтінді
* Беттің орнына қате туралы хабарды
=== why
HTML файлда суреттің өзі емес, оған апаратын жол ғана бар. Файл табылмаса, браузер `alt` мәтінін шығарады. Сондықтан бетті басқаға бүкіл бумасымен бер: буманы zip файлына жинасаң, бәрі бір файл болып кетеді.
:::

## Алты қадамнан кейін {#more}

Бет дайын болған соң, оны өзің ойлаған бөлікпен толықтыр. Бастайтын бес ой:

- Былтырғы мерекенің екінші беті `galereya.html`: төрт сурет, әрқайсысының `alt` мәтіні мен түсіндірмесі бар. Екі бет [бір-біріне сілтеме береді](week-1.html#paths).
- «Жиі қойылатын сұрақтар» бөлімі, [сипаттама тізімімен](week-1.html#lists) жазылған.
- Көмекшілерге арналған екінші форма: қай жұмысты алады, сағат нешеде келе алады.
- Субтитрі бар қысқа шақыру видеосы.
- Өз ауылыңның, сыныбыңның не үйірмеңнің мерекесі. Мәтінін де, бөлімдерін де өзің шеш.

Қазір бет қарапайым көрінеді. Келесі кезеңде [CSS](week-7.html) дәл осы белгілеуге түс, қаріп пен орналасу береді. Бөліктер дұрыс белгіленсе, HTML кодын қайта жазудың керегі болмайды.

:::task qanqa
@ level: 2
@ title: 1-қадам: беттің қаңқасы
=== text
Қайнар ауылының күні 2027 жылғы 12 маусымда, сенбіде, мектеп стадионында өтеді. Алдымен беттің қаңқасын құр, бөлімдердің іші кейінгі қадамдарда толады.

1. `<title>`: мерекенің аты мен күні. `<meta name="description">`: бетте не бар екені, 50-160 таңба.
2. `<body>` ішінде бірінші болып «Мазмұнға өту» сілтемесі (`<a>`) тұрады, ол `<main id="mazmun">` аймағына апарады.
3. `<header>`: «Қайнар ауылының күні» деген `<h1>`, күні мен орны жазылған абзац, төрт сілтемелік `<nav>`. Күнді `<time datetime="2027-06-12">` тегімен белгіле.
4. `<main>`: төмендегі төрт бөлім (`<section>`), әрқайсысының `<h2>` тақырыбы бар. Мәзірдің әр сілтемесі өз бөліміне апарады.
5. `<footer>`: хат жазатын сілтеме, пошта `mereke@example.com`.

| Бөлімнің `id` мәні | Тақырыбы |
|---|---|
| `bagdarlama` | Бағдарлама |
| `keste` | Уақыт кестесі |
| `syzba` | Алаңның сызбасы |
| `tirkelu` | Қатысуға тіркелу |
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
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
    </section>
  </main>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== tests
- Бетте атау мен 50-160 таңбалық сипаттама бар :: { const t = document.title; if (!/қайнар/i.test(t) || !/12/.test(t)) return `Қойындыда «${t}» деп тұр: мерекенің аты мен күні керек`; const d = $('meta[name="description"]')?.content.trim() ?? ""; return (d.length >= 50 && d.length <= 160) || `Сипаттама ${d.length} таңба, 50-160 болуы керек`; }
- «Мазмұнға өту» бірінші тұр және `<main>` аймағына апарады :: { const a = $("body a"); if (!a || text(a) !== "Мазмұнға өту" || a.closest("header, main, nav")) return "Беттегі ең бірінші сілтеме «Мазмұнға өту» болуы керек, ол <header> тегінен бұрын тұрады"; return ($$("main").length === 1 && a.getAttribute("href") === "#mazmun" && $("main").id === "mazmun") || "Сілтеменің href мәні мен <main> тегінің id мәнін салыстыр: екеуі де mazmun"; }
- Беттің басында атауы мен күні тұр :: { if ($$("h1").length !== 1 || text($("header h1") ?? document.createElement("i")) !== "Қайнар ауылының күні") return "<header> ішінде «Қайнар ауылының күні» деген жалғыз <h1> керек"; return $("header time")?.getAttribute("datetime") === "2027-06-12" || "<header> ішінде datetime мәні 2027-06-12 болатын <time> керек"; }
- Негізгі мазмұнда төрт бөлім бар :: { const want = [["bagdarlama", "Бағдарлама"], ["keste", "Уақыт кестесі"], ["syzba", "Алаңның сызбасы"], ["tirkelu", "Қатысуға тіркелу"]]; for (const [id, t] of want) { const s = document.getElementById(id); if (!s?.matches("main section")) return `<main> ішінде id="${id}" болатын <section> жоқ`; if (!s.querySelector("h2") || text(s.querySelector("h2")) !== t) return `id="${id}" бөлімінің <h2> тақырыбы «${t}» болуы керек`; } return $$("section section").length === 0 || "Бір бөлім екіншісінің ішінде тұр: </section> тегі жетіспейді"; }
- Мәзірдің төрт сілтемесі төрт бөлімге апарады :: { const h = $$("header nav a").map((a) => a.getAttribute("href")); return eq([...h].sort(), ["#bagdarlama", "#keste", "#syzba", "#tirkelu"]) || `Мәзір сілтемелерінің href мәндері қазір: ${h.join(", ") || "сілтеме жоқ"}`; }
- Беттің соңында хат жазатын сілтеме бар :: $$("footer a").some((a) => a.getAttribute("href") === "mailto:mereke@example.com") || "<footer> ішінде mereke@example.com поштасына хат ашатын сілтеме керек: href мәні mailto: деп басталады"
=== hints
- Талдының бетін аш: қаңқасы дәл осындай, тек бөлімдері екеу. Алдымен ірі аймақтарды қойып шық, ішін содан кейін толтыр.
- `<body>` ішіндегі рет мынадай: сілтеме, `<header>`, `<main>`, `<footer>`. Төрт `<section>` тегінің бәрі `<main>` ішінде тұрады.
- Бір бөлім мынадай: `<section id="keste"><h2>Уақыт кестесі</h2></section>`. Оған апаратын сілтеме: `<a href="#keste">Кесте</a>`.
=== after
Бет әзірге бос сияқты, бірақ оның қаңқасы дайын: қай аймақ қайда екенін браузер де, экран оқу құралы да біледі. Келесі қадамдар осы төрт бөлімнің ішін ғана толтырады.
:::

:::task saiystar
@ level: 1
@ title: 2-қадам: үш сайыс және бір кеңес
=== text
«Бағдарлама» бөліміне үш сайысты қос. Әрқайсысы - бөлек `<article>`: `<h3>` тақырыбы мен бір абзацы (`<p>`) бар.

| Сайыс | Мәтіні |
|---|---|
| Арқан тарту | Командада сегіз адам. Қолғапсыз арқанға жібермейміз. |
| Домбырашылар сайысы | Бір күй не бір ән, бес минуттан аспайды. |
| Тоғызқұмалақ | Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз. |

«Қолғапсыз арқанға жібермейміз» - маңызды ескерту, оны `<strong>` тегімен белгіле.

`</main>` мен `<footer>` арасына `<aside>` қос: «Өзіңмен ала кел» деген `<h2>` тақырыбы және үш тармақты тізімі бар. Тармақтары: су, бас киім, отыратын төсеніш.
=== start index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
    </section>
  </main>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h3>Арқан тарту</h3>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      </article>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== tests
- «Бағдарлама» бөлімінде үш мақала тұр :: { const a = $$("#bagdarlama article"); if (a.length !== 3) return `Мақала саны: ${a.length}, үшеу болуы керек`; return !$("article article") || "Бір мақала екіншісінің ішінде тұр: </article> тегі жетіспейді"; }
- Әр сайыстың өз `<h3>` тақырыбы бар :: { const got = $$("#bagdarlama article h3").map(text); const no = ["Арқан тарту", "Домбырашылар сайысы", "Тоғызқұмалақ"].find((x) => !got.includes(x)); return !no || `«${no}» деген <h3> жоқ, қазір: ${got.join(", ") || "тақырып жоқ"}`; }
- Сипаттамасы өз мақаласында :: { const bad = [["Арқан тарту", "сегіз адам"], ["Домбырашылар сайысы", "бес минут"], ["Тоғызқұмалақ", "құмалақ беріледі"]].find(([h, s]) => !$$("#bagdarlama article").some((a) => a.querySelector("h3") && text(a.querySelector("h3")) === h && [...a.querySelectorAll("p")].some((p) => text(p).includes(s)))); return !bad || `«${bad[0]}» мақаласында өз абзацы жоқ`; }
- Ескерту `<strong>` ішінде :: $$("#bagdarlama strong").some((x) => /қолғапсыз/i.test(text(x))) || "Қолғап туралы сөйлем маңызды ескерту болып белгіленбеген"
- Кеңес `<main>` тегінен кейін, `<aside>` ішінде тұр :: { const a = $("aside"); if (!a) return "<aside> жоқ"; if (a.closest("main, footer")) return "<aside> мен <main> қатар тұрады, бірі екіншісінің ішінде емес"; if (!(a.compareDocumentPosition($("main")) & 2) || !(a.compareDocumentPosition($("footer")) & 4)) return "<aside> </main> мен <footer> арасында тұруы керек"; if (!a.querySelector("h2") || !/ала кел/i.test(text(a.querySelector("h2")))) return "Кеңестің «Өзіңмен ала кел» деген <h2> тақырыбы керек"; return a.querySelectorAll("li").length === 3 || `Тізімде ${a.querySelectorAll("li").length} тармақ бар, үшеу болуы керек`; }
- Беттің қаңқасы бұзылмаған :: { const h = $$("*").filter((x) => /^H[1-6]$/.test(x.tagName)); const lv = h.map((x) => +x.tagName[1]); if (lv.filter((x) => x === 1).length !== 1) return "Бетте бір ғана <h1> болуы керек"; const i = lv.findIndex((x, k) => k > 0 && x > lv[k - 1] + 1); if (i > 0) return `«${text(h[i])}» тақырыбы деңгей аттап кеткен`; const ids = $$("*").map((x) => x.id).filter(Boolean); const two = ids.find((x, k) => ids.indexOf(x) !== k); if (two) return `id="${two}" екі рет тұр`; if (["bagdarlama", "keste", "syzba", "tirkelu"].some((x) => !document.getElementById(x)?.matches("main section"))) return "Төрт бөлімнің бәрі өз id мәнімен <main> ішінде қалуы керек"; const no = $$("header nav a").find((a) => !document.getElementById((a.getAttribute("href") ?? "").slice(1))); if (no) return `Мәзірдегі «${text(no)}» сілтемесі апаратын id жоқ`; return ($$("header nav a").length >= 4 && $$("main").length === 1 && $$("footer").length === 1) || "Мәзірдің төрт сілтемесі, бір <main> және бір <footer> қалуы керек"; }
=== hints
- Бір мақаланы толық жазып, іске қосып қара. Дұрыс болса, оны екі рет көшіріп, сөздерін ауыстыр.
- Мақалалар `<h2>Бағдарлама</h2>` жолынан кейін, `</section>` тегінен бұрын тұрады. Ескерту сөйлемі абзацтың ішінде қалады, тек `<strong>` тегімен қоршалады.
- Кеңестің басы мынадай: `<aside><h2>Өзіңмен ала кел</h2><ul><li>Су</li>`. Қалған екі тармағын қосып, тегтерді кері ретпен жап.
=== after
Әр сайысты бөлек алып, ауылдың чатына жіберсең де түсінікті: `<article>` дәл осындай бөлікке керек. Тақырыптары `<h3>`, себебі олар «Бағдарлама» деген `<h2>` ішінде тұр.
:::

:::task uaqyt
@ level: 2
@ title: 3-қадам: уақыт кестесі
=== text
«Уақыт кестесі» бөліміне осы деректен кесте (`<table>`) құр:

| Уақыты | Не болады | Қай жерде |
|---|---|---|
| 10:00 | Ашылу салтанаты | Сахна |
| 11:00 | Арқан тарту | Ойын алаңы |
| 11:00 | Тоғызқұмалақ | Сахна |
| 13:00 | Дастарқан | Дәм қатары |
| 15:00 | Домбырашылар сайысы | Сахна |
| 17:00 | Марапаттау | Сахна |

- Кестенің атауы `<caption>` ішінде: «12 маусымның кестесі».
- Бағандардың аты `<thead>` ішінде, әрқайсысы `<th scope="col">`. Қалған алты жол (`<tr>`) `<tbody>` ішінде.
- Уақыт - өз жолының тақырыпшасы: `<th scope="row">`.
- Сағат 11:00-де екі ойын қатар жүреді. Бұл уақыт бір рет жазылып, бір ұяшық екі жолды қамтиды (`rowspan`).
=== start index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h3>Арқан тарту</h3>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      </article>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h3>Арқан тарту</h3>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      </article>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
      <table>
        <caption>12 маусымның кестесі</caption>
        <thead>
          <tr>
            <th scope="col">Уақыты</th>
            <th scope="col">Не болады</th>
            <th scope="col">Қай жерде</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">10:00</th>
            <td>Ашылу салтанаты</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row" rowspan="2">11:00</th>
            <td>Арқан тарту</td>
            <td>Ойын алаңы</td>
          </tr>
          <tr>
            <td>Тоғызқұмалақ</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">13:00</th>
            <td>Дастарқан</td>
            <td>Дәм қатары</td>
          </tr>
          <tr>
            <th scope="row">15:00</th>
            <td>Домбырашылар сайысы</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">17:00</th>
            <td>Марапаттау</td>
            <td>Сахна</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== tests
- Бөлімде атауы бар кесте тұр :: { const t = $("#keste table"); if (!t) return 'id="keste" бөлімінде <table> жоқ'; return (!!t.caption && text(t.caption).length > 3) || "Кестенің атауын <caption> тегімен жаз, ол <table> ішінде бірінші тұрады"; }
- Бағандардың аты `<thead>` ішінде, `scope="col"` мәнімен :: { const h = $$("#keste thead th"); if (!eq(h.map(text), ["Уақыты", "Не болады", "Қай жерде"])) return `<thead> ішіндегі <th> ұяшықтары қазір: ${h.map(text).join(", ") || "жоқ"}`; return h.every((x) => x.getAttribute("scope") === "col") || 'Үш баған атауының бәріне scope="col" керек'; }
- Барлық мәлімет өз жолы мен бағанында :: { const want = [["10:00", "Ашылу салтанаты", "Сахна"], ["11:00", "Арқан тарту", "Ойын алаңы"], ["11:00", "Тоғызқұмалақ", "Сахна"], ["13:00", "Дастарқан", "Дәм қатары"], ["15:00", "Домбырашылар сайысы", "Сахна"], ["17:00", "Марапаттау", "Сахна"]]; const g = []; $$("#keste tbody tr").forEach((r, y) => { let x = 0; g[y] ??= []; for (const c of r.cells) { while (g[y][x] !== undefined) x++; for (let i = 0; i < c.rowSpan; i++) for (let j = 0; j < c.colSpan; j++) (g[y + i] ??= [])[x + j] = text(c); x += c.colSpan; } }); if (g.length !== 6) return `<tbody> ішінде ${g.length} жол бар, алтау болуы керек`; const k = want.findIndex((w, i) => !eq([...g[i]], w)); return k < 0 || `${k + 1}-жолда қазір: ${[...g[k]].join(" | ")}. Керегі: ${want[k].join(" | ")}`; }
- Уақыт - жолдың тақырыпшасы :: { const h = $$("#keste tbody th"); if (h.length !== 5) return `<tbody> ішінде ${h.length} тақырыпша бар: бес уақыттың әрқайсысы <th> болуы керек`; return h.every((x) => x.getAttribute("scope") === "row") || 'Уақыт ұяшықтарына scope="row" керек'; }
- 11:00 бір рет жазылып, екі жолды қамтиды :: { const c = $$("#keste tbody tr > *").filter((x) => text(x) === "11:00"); if (c.length !== 1) return `11:00 кестеде ${c.length} рет тұр, бір рет болуы керек`; return c[0].rowSpan === 2 || 'Ұяшық екі жолды қамтуы үшін rowspan="2" керек'; }
- Беттің қаңқасы бұзылмаған :: { const h = $$("*").filter((x) => /^H[1-6]$/.test(x.tagName)); const lv = h.map((x) => +x.tagName[1]); if (lv.filter((x) => x === 1).length !== 1) return "Бетте бір ғана <h1> болуы керек"; const i = lv.findIndex((x, k) => k > 0 && x > lv[k - 1] + 1); if (i > 0) return `«${text(h[i])}» тақырыбы деңгей аттап кеткен`; const ids = $$("*").map((x) => x.id).filter(Boolean); const two = ids.find((x, k) => ids.indexOf(x) !== k); if (two) return `id="${two}" екі рет тұр`; if (["bagdarlama", "keste", "syzba", "tirkelu"].some((x) => !document.getElementById(x)?.matches("main section"))) return "Төрт бөлімнің бәрі өз id мәнімен <main> ішінде қалуы керек"; const no = $$("header nav a").find((a) => !document.getElementById((a.getAttribute("href") ?? "").slice(1))); if (no) return `Мәзірдегі «${text(no)}» сілтемесі апаратын id жоқ`; return ($$("header nav a").length >= 4 && $$("main").length === 1 && $$("footer").length === 1) || "Мәзірдің төрт сілтемесі, бір <main> және бір <footer> қалуы керек"; }
=== hints
- Алдымен алты жолды толық жаз, 11:00-ді екі рет қайтала. Дұрыс шыққан соң ғана қайталанған ұяшықты біріктір.
- `rowspan="2"` бірінші «11:00» ұяшығына жазылады. Келесі жолда уақыт ұяшығы болмайды, онда екі `<td>` қана қалады.
- Біріккен екі жол: `<tr><th scope="row" rowspan="2">11:00</th><td>Арқан тарту</td><td>Ойын алаңы</td></tr>`, одан кейін `<tr><td>Тоғызқұмалақ</td><td>Сахна</td></tr>`.
=== after
Екі ойынның уақыты бір ұяшықта тұрғаны жай үнемдеу емес: қонақ олардың қатар жүретінін бірден көреді. Екеуіне бірдей қатыса алмайтыны тіркелу формасында да ескеріледі.
:::

:::task karta
@ level: 1
@ title: 4-қадам: алаңның сызбасы
=== text
«Алаңның сызбасы» бөліміне дайын `alan.svg` суретін қос. Оның қандай екенін көру үшін алдымен `<img>` тегін жазып, іске қос.

- `<figure>` ішінде `<img>` тұрады: файлы `alan.svg`, ені (`width`) 300, биіктігі (`height`) 180.
- `alt` сызбаны көрмейтін адамға жол көрсетсін: сахна, ойын алаңы, дәм қатары және алғашқы көмек қай жақта екенін айт.
- `<figcaption>` сызбада жоқ мәліметті береді: қақпа Бұлақ көшесінен ашылады.
=== start index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h3>Арқан тарту</h3>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      </article>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
      <table>
        <caption>12 маусымның кестесі</caption>
        <thead>
          <tr>
            <th scope="col">Уақыты</th>
            <th scope="col">Не болады</th>
            <th scope="col">Қай жерде</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">10:00</th>
            <td>Ашылу салтанаты</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row" rowspan="2">11:00</th>
            <td>Арқан тарту</td>
            <td>Ойын алаңы</td>
          </tr>
          <tr>
            <td>Тоғызқұмалақ</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">13:00</th>
            <td>Дастарқан</td>
            <td>Дәм қатары</td>
          </tr>
          <tr>
            <th scope="row">15:00</th>
            <td>Домбырашылар сайысы</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">17:00</th>
            <td>Марапаттау</td>
            <td>Сахна</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h3>Арқан тарту</h3>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      </article>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
      <table>
        <caption>12 маусымның кестесі</caption>
        <thead>
          <tr>
            <th scope="col">Уақыты</th>
            <th scope="col">Не болады</th>
            <th scope="col">Қай жерде</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">10:00</th>
            <td>Ашылу салтанаты</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row" rowspan="2">11:00</th>
            <td>Арқан тарту</td>
            <td>Ойын алаңы</td>
          </tr>
          <tr>
            <td>Тоғызқұмалақ</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">13:00</th>
            <td>Дастарқан</td>
            <td>Дәм қатары</td>
          </tr>
          <tr>
            <th scope="row">15:00</th>
            <td>Домбырашылар сайысы</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">17:00</th>
            <td>Марапаттау</td>
            <td>Сахна</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
      <figure>
        <img src="alan.svg" width="300" height="180"
          alt="Жоғарыда сахна, ортада ойын алаңы, оң жақта дәм қатары, төменде алғашқы көмек">
        <figcaption>Қақпа Бұлақ көшесінен ашылады, кіру тегін.</figcaption>
      </figure>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== ro alan.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"
  font-family="sans-serif" font-size="18" text-anchor="middle">
  <rect width="400" height="240" fill="#e6f0d8"/>
  <rect x="95" y="12" width="150" height="42" rx="6" fill="#9b2226"/>
  <text x="170" y="39" fill="#ffffff">Сахна</text>
  <ellipse cx="170" cy="122" rx="125" ry="50" fill="#a7c957"/>
  <text x="170" y="128">Ойын алаңы</text>
  <rect x="335" y="40" width="46" height="160" rx="6" fill="#f2cc8f"/>
  <text transform="rotate(90 358 120)" x="358" y="126">Дәм қатары</text>
  <rect x="80" y="188" width="180" height="40" rx="6" fill="#ffffff" stroke="#c1121f"/>
  <path d="M94 208 H110 M102 200 V216" stroke="#c1121f" stroke-width="5"/>
  <text x="185" y="214">Алғашқы көмек</text>
</svg>
=== tests
- Сызба `<figure>` ішінде тұр және ашылады :: { const i = $("#syzba figure img"); if (!i) return 'id="syzba" бөлімінде <figure> мен оның ішінде <img> керек'; const s = i.getAttribute("src") ?? ""; return s.endsWith("alan.svg") || i.naturalWidth > 0 || `src мәні қазір «${s}», ал файлдың аты alan.svg`; }
- Суретке алдын ала орын берілген :: { const i = $("#syzba img"); const w = i?.getAttribute("width"), h = i?.getAttribute("height"); return (w === "300" && h === "180") || `Қазір width=${w ?? "жоқ"}, height=${h ?? "жоқ"}. Керегі 300 және 180, px жазылмайды`; }
- Сипаттамада төрт орын да аталған :: { const a = $("#syzba img")?.alt ?? ""; const no = [[/сахна/i, "сахна"], [/ойын/i, "ойын алаңы"], [/дәм/i, "дәм қатары"], [/көмек/i, "алғашқы көмек"]].filter(([r]) => !r.test(a)).map((x) => x[1]); return !no.length || `alt ішінде жоқ: ${no.join(", ")}`; }
- Сипаттама әр орынның қай жақта екенін айтады :: { const a = $("#syzba img")?.alt ?? ""; return (a.match(/жоғар|төмен|орта|оңда|оң жақ|солда|сол жақ|үст|аст|солтүстік|оңтүстік|шығыс|батыс|қас|жанында|арт|алдында/gi) ?? []).length >= 2 || "Орындардың аты бар, бірақ қай жақта екені айтылмаған"; }
- Түсіндірме қақпаның орнын айтады :: { const c = $("#syzba figure figcaption"); if (!c) return "<figure> ішінде <figcaption> жоқ"; return /бұлақ/i.test(text(c)) || "<figcaption> ішінде қақпаның қай көшеден ашылатыны айтылмаған"; }
- Беттің қаңқасы бұзылмаған :: { const h = $$("*").filter((x) => /^H[1-6]$/.test(x.tagName)); const lv = h.map((x) => +x.tagName[1]); if (lv.filter((x) => x === 1).length !== 1) return "Бетте бір ғана <h1> болуы керек"; const i = lv.findIndex((x, k) => k > 0 && x > lv[k - 1] + 1); if (i > 0) return `«${text(h[i])}» тақырыбы деңгей аттап кеткен`; const ids = $$("*").map((x) => x.id).filter(Boolean); const two = ids.find((x, k) => ids.indexOf(x) !== k); if (two) return `id="${two}" екі рет тұр`; if (["bagdarlama", "keste", "syzba", "tirkelu"].some((x) => !document.getElementById(x)?.matches("main section"))) return "Төрт бөлімнің бәрі өз id мәнімен <main> ішінде қалуы керек"; const no = $$("header nav a").find((a) => !document.getElementById((a.getAttribute("href") ?? "").slice(1))); if (no) return `Мәзірдегі «${text(no)}» сілтемесі апаратын id жоқ`; return ($$("header nav a").length >= 4 && $$("main").length === 1 && $$("footer").length === 1) || "Мәзірдің төрт сілтемесі, бір <main> және бір <footer> қалуы керек"; }
=== hints
- «Сурет, дыбыс және видео» сабағындағы сурет пен түсіндірменің құрылымын есіңе түсір: `<figure>` екеуін біріктіреді, `<img>` тегінің төрт атрибуты бар.
- `alt` үшін көзіңді жұмып, досыңа телефонмен жол айтып тұрғандай елестет: «жоғарыда…, ортада…, оң жақта…, төменде…».
- `<img src="alan.svg" width="300" height="180" alt="Жоғарыда сахна, …">`, одан кейін `<figcaption>Қақпа Бұлақ көшесінен ашылады.</figcaption>`.
=== after
`alt` пен түсіндірме бір-бірін қайталамайды: біріншісі суреттің орнына жүреді, екіншісі оны толықтырады. Ені 300 болғандықтан, сызба тар телефонға да сыяды.
:::

:::task forma
@ level: 2
@ title: 5-қадам: тіркелу формасы
=== text
Соңғы бөлімге форма (`<form>`) қос. Дерек `qabyldau` деген мекенжайға кетеді (`action`), ал адрес жолында көрінбейді (`method`).

| Сұрақ | `name` | Ереже |
|---|---|---|
| Атың | `aty` | міндетті |
| Жасың (7-16) | `jas` | сан, 7 мен 16 аралығында, міндетті |
| Ата-анаңның телефоны | `tel` | телефон өрісі, міндетті |
| Қай сайысқа қатысасың? | `saiys` | үш таңдау батырмасы, біреуі міндетті. Мәндері: Арқан тарту - `arqan`, Домбырашылар сайысы - `dombyra`, Тоғызқұмалақ - `qumalaq` |
| Сайыстағы суретімді ауыл бетіне шығаруға болады | `foto` | құсбелгі, мәні `ia`, басында қойылмаған |

- Сайыстар `<fieldset>` ішінде, сұрағы `<legend>` тегінде тұрады. Қалған өрістердің әрқайсысы өз `<label>` белгісіне байланған.
- Соңында «Тіркелу» батырмасы (`<button>`).
- Форманың үстіне бір абзац жаз: ата-ананың телефоны не үшін керек, кейін не болады.
=== start index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h3>Арқан тарту</h3>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      </article>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
      <table>
        <caption>12 маусымның кестесі</caption>
        <thead>
          <tr>
            <th scope="col">Уақыты</th>
            <th scope="col">Не болады</th>
            <th scope="col">Қай жерде</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">10:00</th>
            <td>Ашылу салтанаты</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row" rowspan="2">11:00</th>
            <td>Арқан тарту</td>
            <td>Ойын алаңы</td>
          </tr>
          <tr>
            <td>Тоғызқұмалақ</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">13:00</th>
            <td>Дастарқан</td>
            <td>Дәм қатары</td>
          </tr>
          <tr>
            <th scope="row">15:00</th>
            <td>Домбырашылар сайысы</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">17:00</th>
            <td>Марапаттау</td>
            <td>Сахна</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
      <figure>
        <img src="alan.svg" width="300" height="180"
          alt="Жоғарыда сахна, ортада ойын алаңы, оң жақта дәм қатары, төменде алғашқы көмек">
        <figcaption>Қақпа Бұлақ көшесінен ашылады, кіру тегін.</figcaption>
      </figure>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h3>Арқан тарту</h3>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      </article>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
      <table>
        <caption>12 маусымның кестесі</caption>
        <thead>
          <tr>
            <th scope="col">Уақыты</th>
            <th scope="col">Не болады</th>
            <th scope="col">Қай жерде</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">10:00</th>
            <td>Ашылу салтанаты</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row" rowspan="2">11:00</th>
            <td>Арқан тарту</td>
            <td>Ойын алаңы</td>
          </tr>
          <tr>
            <td>Тоғызқұмалақ</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">13:00</th>
            <td>Дастарқан</td>
            <td>Дәм қатары</td>
          </tr>
          <tr>
            <th scope="row">15:00</th>
            <td>Домбырашылар сайысы</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">17:00</th>
            <td>Марапаттау</td>
            <td>Сахна</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
      <figure>
        <img src="alan.svg" width="300" height="180"
          alt="Жоғарыда сахна, ортада ойын алаңы, оң жақта дәм қатары, төменде алғашқы көмек">
        <figcaption>Қақпа Бұлақ көшесінен ашылады, кіру тегін.</figcaption>
      </figure>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
      <p>Телефон мерекеге дейін хабарласу үшін керек, кейін өшіріледі.</p>
      <form action="qabyldau" method="post">
        <p>
          <label for="aty">Атың</label>
          <input type="text" id="aty" name="aty" required>
        </p>
        <p>
          <label for="jas">Жасың (7-16)</label>
          <input type="number" id="jas" name="jas" min="7" max="16" required>
        </p>
        <p>
          <label for="tel">Ата-анаңның телефоны</label>
          <input type="tel" id="tel" name="tel" required>
        </p>
        <fieldset>
          <legend>Қай сайысқа қатысасың?</legend>
          <label><input type="radio" name="saiys" value="arqan" required> Арқан тарту</label>
          <label><input type="radio" name="saiys" value="dombyra"> Домбырашылар сайысы</label>
          <label><input type="radio" name="saiys" value="qumalaq"> Тоғызқұмалақ</label>
        </fieldset>
        <p>
          <label>
            <input type="checkbox" name="foto" value="ia">
            Сайыстағы суретімді ауыл бетіне шығаруға болады
          </label>
        </p>
        <button type="submit">Тіркелу</button>
      </form>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== ro alan.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"
  font-family="sans-serif" font-size="18" text-anchor="middle">
  <rect width="400" height="240" fill="#e6f0d8"/>
  <rect x="95" y="12" width="150" height="42" rx="6" fill="#9b2226"/>
  <text x="170" y="39" fill="#ffffff">Сахна</text>
  <ellipse cx="170" cy="122" rx="125" ry="50" fill="#a7c957"/>
  <text x="170" y="128">Ойын алаңы</text>
  <rect x="335" y="40" width="46" height="160" rx="6" fill="#f2cc8f"/>
  <text transform="rotate(90 358 120)" x="358" y="126">Дәм қатары</text>
  <rect x="80" y="188" width="180" height="40" rx="6" fill="#ffffff" stroke="#c1121f"/>
  <path d="M94 208 H110 M102 200 V216" stroke="#c1121f" stroke-width="5"/>
  <text x="185" y="214">Алғашқы көмек</text>
</svg>
=== tests
- Форма деректі `qabyldau` мекенжайына жібереді, адрес жолына шығармайды :: { const f = $("#tirkelu form"); if (!f) return 'id="tirkelu" бөлімінде <form> жоқ'; if (f.getAttribute("action") !== "qabyldau") return `action мәні қазір «${f.getAttribute("action") ?? "жоқ"}»`; return f.method === "post" || "Дерек адрес жолында көрініп қалады: method мәнін тексер"; }
- Аты мен телефон міндетті, екеуінің түрі сай :: { const f = $("#tirkelu form"); const a = f?.elements.aty, t = f?.elements.tel; if (a?.type !== "text") return 'name="aty" болатын мәтін өрісі керек'; if (t?.type !== "tel") return 'name="tel" болатын телефон өрісі керек'; const bad = [[a, "Атың"], [t, "Ата-анаңның телефоны"]].find(([x]) => { x.value = ""; return x.checkValidity(); }); return !bad || `«${bad[1]}» бос тұрса да, форма жіберіліп кетеді`; }
- Жасы 7 мен 16 аралығында :: { const f = $("#tirkelu form")?.elements.jas; if (f?.type !== "number") return 'name="jas" болатын сан өрісі керек'; const ok = (v) => { f.value = v; return f.checkValidity(); }; if (!ok("7") || !ok("16")) return "7 мен 16 жас өтуі керек"; const yes = ["", "6", "17"].find(ok); return yes === undefined || (yes ? `${yes} жас өтіп кетті` : "Жасы бос тұрса да, форма жіберіліп кетеді"); }
- Үш сайыстың біреуі міндетті түрде таңдалады :: { const f = $("#tirkelu form"); const r = $$('#tirkelu [name="saiys"]'); if (r.length !== 3 || r.some((x) => x.type !== "radio")) return `name="saiys" болатын үш таңдау батырмасы керек, қазір ${r.length}`; if (r.some((x) => x.checked)) return "Бет ашылғанда ешқайсысы таңдалмай тұрсын"; if (r[0].checkValidity()) return "Сайыс таңдалмаса да, форма жіберіліп кетеді"; const got = []; for (const v of ["arqan", "dombyra", "qumalaq"]) { const x = r.find((q) => q.value === v); if (x) await click(x); got.push(new FormData(f).getAll("saiys").join("+") || "ештеңе"); } return eq(got, ["arqan", "dombyra", "qumalaq"]) || `Үшеуін кезек таңдағанда серверге кететіні: ${got.join(", ")}`; }
- Суретке рұқсатты адам өзі береді :: { const c = $('#tirkelu [name="foto"]'); if (c?.type !== "checkbox") return 'name="foto" болатын құсбелгі керек'; if (c.checked) return "Рұқсат алдын ала қойылып тұр: адам оны өзі белгілеуі керек"; if (c.required) return "Рұқсат бермеген бала да тіркеле алуы керек"; return c.value === "ia" || `Құсбелгінің мәні қазір «${c.value}»`; }
- Әр сұрақтың жазуы өрісіне байланған :: { const lab = (n) => [...($(`#tirkelu [name="${n}"]`)?.labels ?? [])].map(text).join(" "); const bad = [["aty", /ат/i, "Атың"], ["jas", /жас/i, "Жасың"], ["tel", /телефон/i, "Ата-анаңның телефоны"], ["foto", /сурет/i, "Сайыстағы суретімді…"]].find(([n, r]) => !r.test(lab(n))); if (bad) return `«${bad[2]}» белгісі өз өрісіне байланбаған`; const r = $$('#tirkelu [name="saiys"]'); if (!r.length || r.some((x) => !x.labels.length)) return "Сайыс нұсқаларының бәрінде белгі болуы керек"; const l = r[0].closest("fieldset")?.querySelector("legend"); return (!!l && /сайыс/i.test(text(l))) || "Сайыс таңдауы <fieldset> ішінде, сұрағы <legend> тегінде тұруы керек"; }
- «Тіркелу» батырмасы форманы жібереді :: { const b = [...($("#tirkelu form")?.elements ?? [])].find((x) => x.type === "submit"); return (!!b && (text(b) || b.value) === "Тіркелу") || "Форма ішінде «Тіркелу» деген, форманы жіберетін батырма керек"; }
- Телефон не үшін керек екені алдын ала айтылған :: { const p = $$("#tirkelu p").find((x) => !x.closest("form") && /телефон/i.test(text(x))); if (!p) return "Форманың үстінде телефон туралы абзац жоқ"; if (!(p.compareDocumentPosition($("#tirkelu form")) & 4)) return "Түсіндірме форманың астында қалып қойған, ал ол толтырудан бұрын оқылуы керек"; return text(p).split(" ").length >= 5 || "Бір толық сөйлем жаз: не үшін керек, кейін не болады"; }
- Беттің қаңқасы бұзылмаған :: { const h = $$("*").filter((x) => /^H[1-6]$/.test(x.tagName)); const lv = h.map((x) => +x.tagName[1]); if (lv.filter((x) => x === 1).length !== 1) return "Бетте бір ғана <h1> болуы керек"; const i = lv.findIndex((x, k) => k > 0 && x > lv[k - 1] + 1); if (i > 0) return `«${text(h[i])}» тақырыбы деңгей аттап кеткен`; const ids = $$("*").map((x) => x.id).filter(Boolean); const two = ids.find((x, k) => ids.indexOf(x) !== k); if (two) return `id="${two}" екі рет тұр`; if (["bagdarlama", "keste", "syzba", "tirkelu"].some((x) => !document.getElementById(x)?.matches("main section"))) return "Төрт бөлімнің бәрі өз id мәнімен <main> ішінде қалуы керек"; const no = $$("header nav a").find((a) => !document.getElementById((a.getAttribute("href") ?? "").slice(1))); if (no) return `Мәзірдегі «${text(no)}» сілтемесі апаратын id жоқ`; return ($$("header nav a").length >= 4 && $$("main").length === 1 && $$("footer").length === 1) || "Мәзірдің төрт сілтемесі, бір <main> және бір <footer> қалуы керек"; }
=== hints
- Форма сабағындағы бес түрлі өріс осында түгел бар. Бір-бірлеп қос: өріс, белгі, ереже, іске қосып тексеру.
- `method="post"` деректі адрес жолынан жасырады. Үш таңдау батырмасының `name` мәні бір, `value` мәні үш түрлі, `required` біреуіне жазылса жеткілікті.
- Сайыстың бірінші нұсқасы: `<label><input type="radio" name="saiys" value="arqan" required> Арқан тарту</label>`. Телефон: `<label for="tel">Ата-анаңның телефоны</label>`, сосын `<input type="tel" id="tel" name="tel" required>`.
=== after
Бес сұрақтың әрқайсысының себебі бар: жасы топқа бөлуге, телефон хабарласуға керек. Туған күн, мекенжай, құжат нөмірі сұралған жоқ, себебі мерекені өткізуге олардың керегі жоқ.
:::

:::task tekseru
@ level: 3
@ type: fix
@ title: 6-қадам: соңғы тексеру
=== text
Ерлан дайын бетке «кішкене түзету» енгізді. Бет бұрынғыдай сияқты, ал ішінде тоғыз қате бар. Тексеру тізімімен жүріп, бәрін тап:

- әр ашылған тег жабылған, үш сайыс үш бөлек мақалада тұр;
- тақырып деңгейлері аттамайды;
- `id` қайталанбайды, мәзірдің әр сілтемесі өз бөліміне апарады;
- сызба төрт орынды атайтын `alt` мәтінімен сипатталған;
- әр өріс өз белгісіне байланған;
- форма деректі адрес жолына шығармайды;
- форма артық құжат нөмірін сұрамайды;
- бетте де, түсініктемеде де жеке адамның телефоны, мекенжайы мен құпиясөз жоқ. Байланыс үшін пошта қалады.

Дұрыс тұрған бөліктерді өшірме.
=== start index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h4>Арқан тарту</h4>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
      <table>
        <caption>12 маусымның кестесі</caption>
        <thead>
          <tr>
            <th scope="col">Уақыты</th>
            <th scope="col">Не болады</th>
            <th scope="col">Қай жерде</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">10:00</th>
            <td>Ашылу салтанаты</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row" rowspan="2">11:00</th>
            <td>Арқан тарту</td>
            <td>Ойын алаңы</td>
          </tr>
          <tr>
            <td>Тоғызқұмалақ</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">13:00</th>
            <td>Дастарқан</td>
            <td>Дәм қатары</td>
          </tr>
          <tr>
            <th scope="row">15:00</th>
            <td>Домбырашылар сайысы</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">17:00</th>
            <td>Марапаттау</td>
            <td>Сахна</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section id="keste">
      <h2>Алаңның сызбасы</h2>
      <figure>
        <img src="alan.svg" width="300" height="180">
        <figcaption>Қақпа Бұлақ көшесінен ашылады, кіру тегін.</figcaption>
      </figure>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
      <p>Телефон мерекеге дейін хабарласу үшін керек, кейін өшіріледі.</p>
      <form action="qabyldau">
        <p>
          <label for="aty">Атың</label>
          <input type="text" id="aty" name="aty" required>
        </p>
        <p>
          <label for="jasy">Жасың (7-16)</label>
          <input type="number" id="jas" name="jas" min="7" max="16" required>
        </p>
        <p>
          <label for="jsn">ЖСН, 12 цифр</label>
          <input type="text" id="jsn" name="jsn" pattern="[0-9]{12}" required>
        </p>
        <p>
          <label for="tel">Ата-анаңның телефоны</label>
          <input type="tel" id="tel" name="tel" required>
        </p>
        <fieldset>
          <legend>Қай сайысқа қатысасың?</legend>
          <label><input type="radio" name="saiys" value="arqan" required> Арқан тарту</label>
          <label><input type="radio" name="saiys" value="dombyra"> Домбырашылар сайысы</label>
          <label><input type="radio" name="saiys" value="qumalaq"> Тоғызқұмалақ</label>
        </fieldset>
        <p>
          <label>
            <input type="checkbox" name="foto" value="ia">
            Сайыстағы суретімді ауыл бетіне шығаруға болады
          </label>
        </p>
        <button type="submit">Тіркелу</button>
      </form>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <!-- Поштаның құпиясөзі: Qainar-2027 -->
    <p>Телефон: 8 700 000 00 00, Аружан, 7Б сыныбы, Жастар көшесі, 15-үй</p>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қайнар ауылының күні - 2027 жылғы 12 маусым</title>
  <meta name="description"
    content="Арқан тарту, домбыра, тоғызқұмалақ: бағдарлама, уақыт кестесі және тіркелу.">
</head>
<body>
  <a href="#mazmun">Мазмұнға өту</a>

  <header>
    <h1>Қайнар ауылының күні</h1>
    <p><time datetime="2027-06-12">2027 жылғы 12 маусым</time>, сенбі, мектеп стадионы</p>
    <nav>
      <a href="#bagdarlama">Бағдарлама</a>
      <a href="#keste">Кесте</a>
      <a href="#syzba">Сызба</a>
      <a href="#tirkelu">Тіркелу</a>
    </nav>
  </header>

  <main id="mazmun">
    <section id="bagdarlama">
      <h2>Бағдарлама</h2>
      <article>
        <h3>Арқан тарту</h3>
        <p>Командада сегіз адам. <strong>Қолғапсыз арқанға жібермейміз.</strong></p>
      </article>
      <article>
        <h3>Домбырашылар сайысы</h3>
        <p>Бір күй не бір ән, бес минуттан аспайды.</p>
      </article>
      <article>
        <h3>Тоғызқұмалақ</h3>
        <p>Тақта мен құмалақ беріледі. Ережесін білмейтінге басында түсіндіреміз.</p>
      </article>
    </section>

    <section id="keste">
      <h2>Уақыт кестесі</h2>
      <table>
        <caption>12 маусымның кестесі</caption>
        <thead>
          <tr>
            <th scope="col">Уақыты</th>
            <th scope="col">Не болады</th>
            <th scope="col">Қай жерде</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">10:00</th>
            <td>Ашылу салтанаты</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row" rowspan="2">11:00</th>
            <td>Арқан тарту</td>
            <td>Ойын алаңы</td>
          </tr>
          <tr>
            <td>Тоғызқұмалақ</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">13:00</th>
            <td>Дастарқан</td>
            <td>Дәм қатары</td>
          </tr>
          <tr>
            <th scope="row">15:00</th>
            <td>Домбырашылар сайысы</td>
            <td>Сахна</td>
          </tr>
          <tr>
            <th scope="row">17:00</th>
            <td>Марапаттау</td>
            <td>Сахна</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section id="syzba">
      <h2>Алаңның сызбасы</h2>
      <figure>
        <img src="alan.svg" width="300" height="180"
          alt="Жоғарыда сахна, ортада ойын алаңы, оң жақта дәм қатары, төменде алғашқы көмек">
        <figcaption>Қақпа Бұлақ көшесінен ашылады, кіру тегін.</figcaption>
      </figure>
    </section>

    <section id="tirkelu">
      <h2>Қатысуға тіркелу</h2>
      <p>Телефон мерекеге дейін хабарласу үшін керек, кейін өшіріледі.</p>
      <form action="qabyldau" method="post">
        <p>
          <label for="aty">Атың</label>
          <input type="text" id="aty" name="aty" required>
        </p>
        <p>
          <label for="jas">Жасың (7-16)</label>
          <input type="number" id="jas" name="jas" min="7" max="16" required>
        </p>
        <p>
          <label for="tel">Ата-анаңның телефоны</label>
          <input type="tel" id="tel" name="tel" required>
        </p>
        <fieldset>
          <legend>Қай сайысқа қатысасың?</legend>
          <label><input type="radio" name="saiys" value="arqan" required> Арқан тарту</label>
          <label><input type="radio" name="saiys" value="dombyra"> Домбырашылар сайысы</label>
          <label><input type="radio" name="saiys" value="qumalaq"> Тоғызқұмалақ</label>
        </fieldset>
        <p>
          <label>
            <input type="checkbox" name="foto" value="ia">
            Сайыстағы суретімді ауыл бетіне шығаруға болады
          </label>
        </p>
        <button type="submit">Тіркелу</button>
      </form>
    </section>
  </main>

  <aside>
    <h2>Өзіңмен ала кел</h2>
    <ul>
      <li>Су</li>
      <li>Бас киім</li>
      <li>Отыратын төсеніш</li>
    </ul>
  </aside>

  <footer>
    <p>Сұрағың болса, жаз: <a href="mailto:mereke@example.com">mereke@example.com</a></p>
  </footer>
</body>
</html>
=== ro alan.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"
  font-family="sans-serif" font-size="18" text-anchor="middle">
  <rect width="400" height="240" fill="#e6f0d8"/>
  <rect x="95" y="12" width="150" height="42" rx="6" fill="#9b2226"/>
  <text x="170" y="39" fill="#ffffff">Сахна</text>
  <ellipse cx="170" cy="122" rx="125" ry="50" fill="#a7c957"/>
  <text x="170" y="128">Ойын алаңы</text>
  <rect x="335" y="40" width="46" height="160" rx="6" fill="#f2cc8f"/>
  <text transform="rotate(90 358 120)" x="358" y="126">Дәм қатары</text>
  <rect x="80" y="188" width="180" height="40" rx="6" fill="#ffffff" stroke="#c1121f"/>
  <path d="M94 208 H110 M102 200 V216" stroke="#c1121f" stroke-width="5"/>
  <text x="185" y="214">Алғашқы көмек</text>
</svg>
=== tests
- Үш сайыс үш бөлек мақалада :: { const a = $$("#bagdarlama article"); if (a.length !== 3) return `Мақала саны: ${a.length}, үшеу болуы керек`; return !$("article article") || "Бір мақала екіншісінің ішіне кіріп кеткен: қайсысы жабылмаған?"; }
- Тақырып деңгейлері аттамайды :: { const h = $$("*").filter((x) => /^H[1-6]$/.test(x.tagName)); const i = h.findIndex((x, k) => k > 0 && +x.tagName[1] > +h[k - 1].tagName[1] + 1); if (i > 0) return `«${text(h[i])}» - <${h[i].localName}>, ал алдындағы тақырып <${h[i - 1].localName}>`; return $$("#bagdarlama h3").length === 3 || "Үш сайыстың тақырыптары бір деңгейде, <h3> болуы керек"; }
- `id` қайталанбайды :: { const ids = $$("*").map((x) => x.id).filter(Boolean); const two = ids.find((x, k) => ids.indexOf(x) !== k); return !two || `id="${two}" екі рет тұр`; }
- Мәзірдің әр сілтемесі өз бөліміне апарады :: { const want = { "Бағдарлама": "Бағдарлама", "Кесте": "Уақыт кестесі", "Сызба": "Алаңның сызбасы", "Тіркелу": "Қатысуға тіркелу" }; const a = $$("header nav a"); if (a.length !== 4) return `Мәзірде ${a.length} сілтеме қалған, төртеу болуы керек`; const bad = a.find((x) => { const s = document.getElementById((x.getAttribute("href") ?? "").slice(1)); return !s?.querySelector("h2") || text(s.querySelector("h2")) !== want[text(x)]; }); return !bad || `«${text(bad)}» сілтемесі өз бөліміне жетпейді`; }
- Сызба сөзбен сипатталған :: { const i = $("#syzba img") ?? $("figure img"); if (!i) return "Сызба жоғалып кеткен"; const no = [[/сахна/i, "сахна"], [/ойын/i, "ойын алаңы"], [/дәм/i, "дәм қатары"], [/көмек/i, "алғашқы көмек"]].filter(([r]) => !r.test(i.alt)).map((x) => x[1]); return !no.length || (i.alt ? `alt ішінде жоқ: ${no.join(", ")}` : "Суреттің сипаттамасы жоқ"); }
- Әр өріс өз белгісіне байланған :: { const bad = [...$("form").elements].find((x) => x.matches("input") && !x.labels.length); return !bad || `name="${bad.name}" өрісіне ешқандай белгі байланбаған`; }
- Форма деректі адрес жолына шығармайды :: $("form").method === "post" || "Батырма басылса, баланың аты мен телефон нөмірі адрес жолына шығып, браузер тарихында қалады"
- Форма тек керек нәрсені сұрайды :: { const n = [...new Set([...$("form").elements].map((x) => x.name).filter(Boolean))]; const extra = n.find((x) => !["aty", "jas", "tel", "saiys", "foto"].includes(x)); if (extra) return `name="${extra}" өрісі мерекеге не үшін керек?`; const no = ["aty", "jas", "tel", "saiys", "foto"].find((x) => !n.includes(x)); return !no || `Керек өріс өшіп кеткен: name="${no}"`; }
- Беттің соңында тек ортақ пошта қалған :: { const f = $("footer"); if (!f?.querySelector('a[href="mailto:mereke@example.com"]')) return "Ортақ пошта сілтемесі қалуы керек"; return !/\d[\d ()+-]{6,}\d|көшесі|-үй|сынып|аружан/i.test(text(f)) || `Бәріне көрініп тұр: «${text(f)}»`; }
- Түсініктемеде құпия ештеңе жоқ :: { const w = document.createTreeWalker(document, NodeFilter.SHOW_COMMENT); while (w.nextNode()) if (/құпия|пароль|qainar-2027|\d{4}/i.test(w.currentNode.data)) return `Бастапқы кодты ашқан адам мынаны оқиды: «${w.currentNode.data.trim()}»`; return true; }
- Дұрыс бөліктер орнында қалған :: { if ($$("main > section").length !== 4) return `<main> ішінде ${$$("main > section").length} бөлім қалды, төртеу болуы керек`; if ($$("#keste tbody tr").length !== 6) return "Уақыт кестесінің алты жолы қалуы керек"; if ($$('[name="saiys"]').length !== 3) return "Үш сайыс нұсқасы қалуы керек"; return ($$("aside li").length === 3 && !!$("figcaption")) || "Кеңес тізімі мен сызбаның түсіндірмесі қалуы керек"; }
=== hints
- Кодты жоғарыдан төмен қарай тізіммен бірге оқы. Алғашқы екі қате «Бағдарлама» бөлімінде, келесі екеуі сызбада, үшеуі формада, соңғы екеуі `<footer>` ішінде.
- «Арқан тарту» тақырыбының деңгейін, «Домбырашылар сайысы» мақаласының жабатын тегін, `id="keste"` мәнінің неше рет тұрғанын қара. Формада `for` мен `id` жұптарын салыстыр.
- Сызба бөлімінің басы `<section id="syzba">`, форманікі `<form action="qabyldau" method="post">`. ЖСН сұрайтын абзацты түгел өшір, жас өрісінің белгісі `for="jas"` болсын.
=== after
Тоғыз қатенің төртеуін ғана валидатор көрсетеді: жабылмаған мақала, аттаған тақырып, қосарланған `id` және дұрыс байланбаған белгі. Қалған бесеуін адам өзі табады. Енді кодыңды компьютеріңе сақтап, валидаторға салып көр.
:::

:::quiz
1. Мерекеде алты іс-шара бар, әрқайсысының уақыты, атауы және өтетін орны жазылған. Оларды қалай белгілейсің?
a) Алты тармақты `<ul>` тізімімен
b) Алты бөлек `<article>` тегімен
c) Үш бағанды `<table>` кестесімен !
d) `<br>` қойылған бір абзацпен
> Әр іс-шараның бірдей үш қасиеті бар, оларды баған бойынша салыстырып оқу ыңғайлы. Тізімде уақыт пен орын сөйлемнің ішіне кіріп кетеді, керегін табу үшін бәрін оқу керек.

2. Валидатор бірден он екі хабар шығарды. Неден бастайсың?
a) Бірінші хабарын түзетіп, кодты қайта тексеремін !
b) Он екісін бірден түзетіп, соңында бір тексеремін
c) Соңғысынан бастап, жоғары қарай жүремін
d) Бет дұрыс көрінсе, хабарларға қарамаймын
> Бір жабылмаған тегтен кейін валидатор төмендегі дұрыс жолдарды да қате деп санауы мүмкін. Біріншісі түзелсе, біразы өзі жоғалады. Беттің дұрыс көрінуі дәлел емес: браузер қатені үнсіз жамайды.

3. Валидатор бірде-бір қате таппады. Бұдан не шығады?
a) Сілтемелердің бәрі керек жеріне апарады
b) Белгілеу HTML ережесіне сай жазылған !
c) Суреттердің сипаттамасы дұрыс жазылған
d) Бет жариялауға толық дайын болды
> Валидатор кодтың жазылуын ғана тексереді. `alt="IMG_2041"` не бос жерге апаратын сілтеме ол үшін қате емес, сондықтан мазмұнды өзің қарап шығасың.

4. Ауыл мерекесінің бетіне байланыс керек. Қайсысын жазған дұрыс?
a) Тіркеуге көмектесетін оқушының телефонын
b) Ұйымдастырушының үй мекенжайын
c) Сынып жетекшісінің аты мен жеке нөмірін
d) Мерекеге арнап ашылған ортақ поштаны !
> Ортақ пошта ешкімнің үйі мен телефонын көрсетпейді, мерекеден кейін оны жауып тастауға да болады. Жеке нөмір бетте бір күн тұрса да, көшірмесі тарап кетуі мүмкін.

5. Телефонға түсірген фотоны өңдемей, сол күйі өз бетіңе қойдың. Суреттен басқа не жариялануы мүмкін?
a) Телефоныңдағы қалған суреттер
b) Түсірілген жердің координатасы !
c) Телефоныңды ашатын құпиясөз
d) Ештеңе, файлда сурет қана бар
> Камера фотоның файлына түсірілген орны мен уақытын қосып жазуы мүмкін. Баптаудан орынды сақтау өшірілсе, координата жазылмайды.

6. Тоғызқұмалақ сайысына тіркелу формасында қай сұрақ артық?
a) Атың
b) Жасың
c) Туған күнің мен ЖСН-ің !
d) Ата-анаңның телефоны
> Жасы қатысушыларды топқа бөлуге, телефон хабарласуға керек. ЖСН сайысты өткізуге көмектеспейді, ал бөгде адамның қолына түссе, зияны үлкен. Керегі жоқ мәліметті сұрамаған дұрыс.

7. Бетте `id="keste"` екі бөлімде тұр. Мәзірдегі `#keste` сілтемесін басқан адам қайда түседі?
a) Екі бөлімнің қайсысы жақын болса, соған
b) Соңғысына, себебі ол алдыңғысын алмастырады
c) Ешқайда, браузер қате туралы хабар береді
d) Әрқашан біріншісіне, екіншісіне жете алмайды !
> Браузер кодта бірінші кездескен `id` мәнін алады, екіншісін үндемей елемейді. Сондықтан қосарланған `id` бетті бұзбайды, бірақ бір бөлім мәзірден жоғалып қалады.

8. Телефон нөміріңді бетке жазып, бір аптадан кейін өшірдің. Қай тұжырым дұрыс?
a) Нөмірдің көшірмесі біреуде қалуы мүмкін !
b) Нөмір бұдан былай ешкімде сақталмайды
c) Нөмірді бұдан былай тек сен көресің
d) Нөмірді браузерлер өздері өшіріп тастайды
> Бет ашық тұрған уақытта оны кім болса да сақтап алуы мүмкін еді: оқырман да, іздеу жүйесі де. Өшіру жаңа келушілерден ғана жасырады, сондықтан мұндай мәлімет басынан жазылмайды.
:::
