---
stage: html
title: Форма
lead: Тіркелу де, іздеу де, билет алу да форма арқылы жүреді. Осы сабақта телефоннан да ыңғайлы толтырылатын форма құрасың, ал бос қалған не қате толған өрісті браузердің өзіне тексертесің.
time: 65
goals:
- Белгісі, өрісі және батырмасы бар форма құру
- Сұралатын мәліметке сай өріс түрін таңдау
- Форма серверге қандай жұптар жіберетінін айту
- Толтыру ережесін атрибутпен беріп, браузерге тексерту
terms:
- форма | form | Өрістер мен жіберу батырмасын біріктіретін, адам толтыратын бөлік.
- өріс | form control | Адам жауабын теретін не таңдайтын орын, мысалы `<input>`.
- өріс белгісі | label | Не жазу керегін айтатын мәтін. Оны басқанда меңзер керек орынға түседі.
- таңдау батырмасы | radio button | Дөңгелек белгі: бір топтағы нұсқалардың біреуін ғана алуға болады.
- құсбелгі | checkbox | Шаршы белгі: әр нұсқаны басқаларына қарамай қосуға не алып тастауға болады.
- сервер | server | Сайт тұрған компьютер. Жіберілген деректі қабылдап, жауап қайтарады.
- тексеру | validation | Жауап ережеге сай ма, соны жіберуден бұрын қарау.
- автотолтыру | autofill | Браузер есінде сақтаған аты-жөні, поштасы сияқты мәліметті өзі ұсынуы.
recap:
- `<form>` өрістер мен батырманы біріктіреді, `<button type="submit">` басылғанда жауаптарды жібереді.
- Әр өрістің `<label>` белгісі болады. Белгідегі `for` мәні өрістегі `id` мәнімен бірдей, не өріс белгінің ішінде тұрады.
- `type` өрістің көрінісін, телефондағы пернетақтаны және тексеруді анықтайды.
- Бір топтың таңдау батырмаларында `name` бірдей, `value` әртүрлі. Топты `<fieldset>` пен `<legend>` түсіндіреді.
- Серверге `name=мән` жұптары кетеді. `name` жоқ өріс жіберілмейді, қойылмаған құсбелгі де жіберілмейді.
- `required`, `min`, `max`, `step`, `pattern` ережелерін браузер жіберуден бұрын тексереді. Бос өрісті тек `required` ұстайды.
- Браузердің тексеруі адамға көмек. Серверді ол қорғамайды.
---
## Толтырылатын бет {#form}

Осыған дейінгі беттерді адам тек оқыды. Енді бет адамнан мәлімет алсын: төменде шахмат турниріне тіркелу формасы тұр.

:::live first
@ height: 230
@ note: Ештеңе жазбай «Тіркелу» батырмасын бас. Сосын екі өрістегі `required` сөзін өшіріп, қайта іске қос та, тағы басып көр.
=== index.html
<h1>Шахмат турниріне тіркелу</h1>
<form>
  <p>
    <label for="aty">Аты-жөнің</label>
    <input type="text" id="aty" name="aty" required>
  </p>
  <p>
    <label for="synyp">Сыныбың</label>
    <input type="number" id="synyp" name="synyp" min="5" max="11" required>
  </p>
  <button type="submit">Тіркелу</button>
</form>
:::

Бос форма жіберілмеді, толмаған өрісті браузер өзі көрсетті. Хабары браузердің өз тілінде шығады, сондықтан ол сенде орысша не ағылшынша болуы мүмкін. Енді кодты бөлшектеп қарайық:

- `<form>` - **форма** (form). Ол өрістер мен батырманы біріктіреді: батырма басылғанда браузер осы элементке тиесілі жауаптарды жинап жібереді.
- `<input>` - адам жауап беретін **өріс** (form control). Жабатын тегі жоқ, қандай өріс екенін `type` атрибуты айтады.
- `<label>` - **өріс белгісі** (label), яғни не жазу керегін айтатын мәтін.
- `<button type="submit">` - форманы жіберетін батырма.

Белгідегі `for` мәні өрістегі `id` мәнімен бірдей. Осы сәйкестік екеуін байланыстырады: «Аты-жөнің» деген сөздің өзін бассаң да, меңзер өріске түседі. Телефонда саусаққа кең орын пайда болады, ал экран оқу құралы өріске жеткенде белгіні дауыстап айтады.

:::predict link
@ q: Қай жазуды бассаң, меңзер өз өрісіне түседі?
=== index.html
<form>
  <p><label for="tel">Телефоның</label> <input type="tel" name="tel"></p>
  <p><label for="posta">Поштаң</label> <input type="email" id="posta" name="email"></p>
</form>
=== options
* «Телефоның» да, «Поштаң» да
* «Телефоның» ғана
*! «Поштаң» ғана
* Екеуі де емес
=== why
`for` мәні өрістің `id` мәнімен салыстырылады, `name` есепке алынбайды. Бірінші өрісте `id` жоқ, сондықтан оның белгісі ешқайда апармайды. Нәтижедегі екі жазуды да басып тексер.
:::

Екеуін байланыстырудың тағы бір жолы бар: өрісті белгінің ішіне сал. Онда `for` да, `id` де керек болмайды:

```html
<label>Қалаң <input type="text" name="qala"></label>
```

:::warn
Белгінің орнына `placeholder` қою. `placeholder="Аты-жөнің"` - бос өрістің ішінде солғын тұратын үлгі жазу. Бірінші әріпті тергенде-ақ ол жоғалады, адам не сұралғанын көре алмай қалады. Сұрақ `<label>` ішінде тұрсын, ал `placeholder` тек үлгі көрсетсін: `placeholder="Мысалы, 8А"`.
:::

## Сұраққа сай өріс {#types}

`type` үш нәрсені шешеді: өріс қалай көрінеді, телефонда қандай пернетақта ашылады, браузер нені қате деп санайды.

:::live types
@ height: 330
@ note: Пошта өрісіне `@` белгісінсіз бір сөз жазып, батырманы бас. Сосын поштаны өшіріп, «Неше адам» өрісіне 9 жазып көр. Соңында `type="date"` дегенді `type="text"` қыл: күнтізбе жоғалады.
=== index.html
<h1>Мұз айдынынан уақыт алу</h1>
<form>
  <p><label for="posta">Поштаң</label> <input type="email" id="posta" name="posta"></p>
  <p><label for="tel">Телефоның</label> <input type="tel" id="tel" name="tel"></p>
  <p><label for="kun">Қай күні</label> <input type="date" id="kun" name="kun"></p>
  <p><label for="uaqyt">Сағат нешеде</label> <input type="time" id="uaqyt" name="uaqyt"></p>
  <p>
    <label for="san">Неше адам</label>
    <input type="number" id="san" name="san" min="1" max="6">
  </p>
  <button type="submit">Уақыт алу</button>
</form>
:::

| Не сұрайсың | `type` | Не береді |
|---|---|---|
| аты-жөні, қысқа жауап | `text` | кәдімгі бір жолдық өріс |
| электрондық пошта | `email` | телефон пернетақтасында `@` тұрады; `@` жоқ жауап өтпейді |
| телефон нөмірі | `tel` | сан терілетін пернетақта; нөмірдің дұрыстығын тексермейді |
| мөлшер, жас, сан | `number` | тек сан; `min` мен `max` шегін қоюға болады |
| күн, уақыт | `date`, `time` | күнтізбе мен сағат |
| құпиясөз | `password` | терілген таңбалар жасырылады |

Телефон нөмірі цифрдан тұрады, бірақ ол мөлшер емес. Нөмірді ешкім қосып-азайтпайды, оның ішінде `+`, жақша мен бос орын болады, ал `number` өрісі ондай жазуды қабылдамайды. Абонент нөмірі, пошта индексі, кіру коды да мөлшер емес, оларға `text` дұрыс. Телефонда бірден сан пернетақтасы ашылсын десең, қасына `inputmode="numeric"` қосасың.

Күн өрісі адамға оның браузері үйренген түрде көрінеді, мысалы 22.03.2027. Ал форма күнді әрқашан бір түрде жібереді: `2027-03-22`.

## Нұсқаны таңдату {#choice}

Жауаптың нұсқалары алдын ала белгілі болса, адамға тергізбе, таңдат: «Сиыр», «сиыр еті», «Сыйыр» деген үш түрлі жауаптың орнына біреуі келеді.

:::live choice
@ height: 400
@ note: «Сиыр еті» мен «Картоп» нұсқаларын кезек бас, сосын екі қосымшаны да белгіле. Енді бірінші топқа «Асқабақ» деген төртінші нұсқа қос.
=== index.html
<h1>Тұшпара тапсырысы</h1>
<form>
  <fieldset>
    <legend>Ішіне не саламыз?</legend>
    <label><input type="radio" name="ishi" value="siyr" checked> Сиыр еті</label>
    <label><input type="radio" name="ishi" value="tauyq"> Тауық еті</label>
    <label><input type="radio" name="ishi" value="kartop"> Картоп</label>
  </fieldset>
  <fieldset>
    <legend>Қосымша</legend>
    <label><input type="checkbox" name="qosymsha" value="qaimaq"> Қаймақ</label>
    <label><input type="checkbox" name="qosymsha" value="piyaz"> Көк пияз</label>
  </fieldset>
  <p>
    <label for="sany">Нешеуін пісірейік?</label>
    <select id="sany" name="sany">
      <option value="15">15 дана</option>
      <option value="25">25 дана</option>
      <option value="40">40 дана</option>
    </select>
  </p>
  <p>
    <label for="soz">Аспазға айтарың</label><br>
    <textarea id="soz" name="soz" rows="3"></textarea>
  </p>
  <button type="submit">Тапсырыс беру</button>
</form>
:::

Мұнда төрт түрлі өріс бар:

- `type="radio"` - **таңдау батырмасы** (radio button). Нұсқаның біреуі ғана алынады, бәрі көрініп тұрады.
- `type="checkbox"` - **құсбелгі** (checkbox). Бірнешеуін де, ешқайсысын да белгілемеуге болады.
- `<select>` - ашылмалы тізім, әр нұсқасы `<option>` тегінде. Нұсқа көп болса, орын үнемдейді.
- `<textarea>` - бірнеше жолға созылатын еркін жауап. `rows` көрінетін жол санын береді.

Нұсқаның қасындағы жазу адамға арналған, ал серверге `value` мәні кетеді. `checked` сөзі бар нұсқа бет ашылғанда белгіленіп тұрады.

`<fieldset>` бір сұраққа қатысты өрістерді қоршайды, `<legend>` сол сұрақтың өзін жазады. Онсыз экран оқу құралы «Картоп» дейді де, не туралы сұралғанын айтпайды.

:::predict radios
@ q: Футболканың өлшемін таңдайтын үш батырма тұр. Адам қатарынан ең көбі нешеуін белгілей алады?
=== index.html
<fieldset>
  <legend>Футболканың өлшемі</legend>
  <label><input type="radio" name="s" value="S"> S</label>
  <label><input type="radio" name="m" value="M"> M</label>
  <label><input type="radio" name="l" value="L"> L</label>
</fieldset>
=== options
* Біреуін, `radio` әрқашан солай істейді
* Екеуін
*! Үшеуін де
* Ешқайсысын, батырмалар басылмайды
=== why
Браузер таңдау батырмаларын `name` мәніне қарап топтайды. Мұнда үш түрлі `name` тұр, демек үш бөлек топ бар, әр топтан бір-бірден белгіленеді. Үшеуіне де `name="olshem"` жазсаң, біреуі ғана қалады.
:::

## Серверге не кетеді {#send}

Батырма басылғанда браузер әр өрістен бір жұп жасайды: `name` атрибутының мәні және адам берген жауап. Жұптар **серверге** (server) кетеді. Ол - сайт тұрған, сұрауды қабылдап, жауап қайтаратын компьютер.

Осы беттегі мысалдарда сервер жоқ, жазғаның ешқайда кетпейді. Төменде оның рөлін `server.js` деген дайын файл атқарады: келген жұптарды форманың астына шығарып береді. Ол JavaScript-пен жазылған, әзірге оның кодын емес, нәтижесін қара.

:::live send
@ height: 330
@ note: «Жіберу» батырмасын басып, келген жұптарды оқы. Ауыл неге жоқ? Өріске `name="auyl"` қосып, құсбелгіні де қойып, қайта жібер.
=== index.html
<h1>Кітапқа тапсырыс</h1>
<form>
  <p>
    <label for="kitap">Кітап</label>
    <input type="text" id="kitap" name="kitap" value="Абай жолы">
  </p>
  <p>
    <label for="dana">Неше дана</label>
    <input type="number" id="dana" name="dana" value="2">
  </p>
  <p>
    <label for="auyl">Ауылың</label>
    <input type="text" id="auyl" value="Ақсу">
  </p>
  <p><label><input type="checkbox" name="oralsyn" value="ia"> Сыйлыққа орап бер</label></p>
  <button type="submit">Жіберу</button>
</form>
<h2>Серверге келгені</h2>
<pre id="keldi">Әзірге ештеңе жоқ</pre>
=== server.js
// Дайын файл: форманы сервердің орнына қабылдап, жұптарды бетке шығарады
document.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const pairs = [...new FormData(event.target)].map(([name, value]) => `${name}=${value}`);
  document.querySelector("#keldi").textContent = pairs.join("\n");
});
:::

Жұптардың үш ережесі бар:

- `name` жоқ өріс жіберілмейді. Адам оны толтырса да, сервер білмей қалады.
- Қойылмаған құсбелгі туралы ештеңе кетпейді, «жоқ» деген жұп та болмайды.
- Таңдау батырмасы мен құсбелгіде `value` болмаса, серверге `on` деген сөз келеді. Не таңдалғаны белгісіз қалады.

Жұптардың қайда әрі қалай кететінін `<form>` тегінің екі атрибуты айтады:

```html
<form action="izdeu.html" method="get">
```

`action` - мәліметті қабылдайтын бет. `method="get"` жұптарды сол беттің мекенжайына жалғайды, олар адрес жолында көрініп тұрады: `izdeu.html?soz=dombyra&bet=2`. Іздеуге бұл ыңғайлы, ондай сілтемені сақтап, досыңа жібере аласың. Ал аты-жөн, телефон, құпиясөз сияқты мәліметке `method="post"` керек. Ол жұптарды адрес жолына шығармайды, әйтпесе олар браузердің тарихында қалып қояды.

:::warn
`<button>` тегінің `type` атрибутын ұмыту. Форма ішіндегі мұндай батырма өздігінен `submit` болып саналады: «Телефонды жасыр» деген батырманы бассаң да, форма жіберіліп кетеді. Жібермейтін батырмаға `type="button"` жаз. Оған әрекетті кейін JavaScript-пен бересің.
:::

## Браузердің тексеруі {#check}

Сервер бос не мағынасыз жауап алмасын десең, өріске ереже қоясың. Форма жіберілер алдындағы осындай **тексеру** (validation) үшін бірнеше атрибут жеткілікті.

:::live check
@ height: 300
@ note: Жасыңа 12, бойыңа 3, билет нөміріне бес цифр жазып, батырманы бас. Браузер көрсеткен өрісті түзетіп, қайта бас. Сосын `title` мәтінін өзгертіп, хабардың қай жері сенікі екенін көр.
=== index.html
<h1>Бассейнге жазылу</h1>
<form>
  <p>
    <label for="jas">Жасың (10-16)</label>
    <input type="number" id="jas" name="jas" min="10" max="16" required>
  </p>
  <p>
    <label for="boi">Бойың, метр</label>
    <input type="number" id="boi" name="boi" min="1" max="2.2" step="0.01">
  </p>
  <p>
    <label for="bilet">Билет нөмірі (6 цифр)</label>
    <input type="text" id="bilet" name="bilet" pattern="[0-9]{6}" title="Дәл алты цифр" required>
  </p>
  <button type="submit">Жазылу</button>
</form>
:::

| Атрибут | Ережесі |
|---|---|
| `required` | өріс бос қалмайды |
| `min`, `max` | санның, күннің не уақыттың шегі |
| `step` | санның қадамы; жазылмаса, бүтін сан ғана өтеді |
| `minlength`, `maxlength` | таңба саны |
| `pattern` | жауап үлгіге басынан аяғына дейін сай келеді |

`pattern="[0-9]{6}"` үлгісінде `[0-9]` - бір цифр, `{6}` - алты рет. Бес цифр да, жеті цифр да өтпейді. Қате шықса, браузер өз сөзіне `title` мәтінін қосып айтады. Бірақ адам ережені қателескенге дейін білсін: оны белгінің өзіне де жазып қой.

:::predict stop
@ q: Бет ашылған бойда, ештеңе өзгертпей «Жіберу» батырмасын басасың. Браузер қай өрісте тоқтайды?
=== index.html
<form>
  <p><label for="aty">Атың</label> <input type="text" id="aty" name="aty" value="Әлия" required></p>
  <p><label for="jas">Жасың</label> <input type="number" id="jas" name="jas" min="12"></p>
  <p><label for="em">Поштаң</label> <input type="email" id="em" name="em" value="aliya.mektep"></p>
  <button type="submit">Жіберу</button>
</form>
=== options
* «Атың» өрісінде
* «Жасың» өрісінде
*! «Поштаң» өрісінде
* Ешқайсысында, форма жіберіледі
=== why
Атың толтырылған. Жасың бос, бірақ `min` бос өріске қарамайды: бос қалдыруға тыйым салатын тек `required`. Ал поштада жазу бар, оның ішінде `@` жоқ, сондықтан браузер сол жерде тоқтайды.
:::

:::warn
Браузер тексерді деп, серверге кез келген жауапты қабылдата беру. `required` сөзін `F12` арқылы ашылатын құралмен кім болса да өшіре алады. Браузердегі тексеру адал адамға көмектеседі, ал сервер келген деректі өзі қайта тексеруі керек.
:::

:::deep неге аты-жөнге `pattern` қойылмайды
«Тек әріп болсын» деп аты-жөнге `pattern="[А-Я][а-я]+"` жазған сайттар бар. Мұндай өріс Дана мен Тимурды қабылдайды, ал Әлия мен Жәнібекті өткізбейді: `[А-Я]` мен `[а-я]` ішінде «Ә, І, Ң, Ғ, Ү, Ұ, Қ, Ө, Һ» әріптері жоқ. Қос есім мен сызықша да өтпей қалады.

Адамның өз атын қалай жазатынын сен шешпейсің. Аты-жөнге `required` жеткілікті, ал үлгіні пішімі анық нәрсеге ғана қой: билет нөміріне, кодқа, индекске.
:::

Соңғы көмекші атрибут - `autocomplete`. Ол өрісте не сұралғанын браузерге айтады, сонда **автотолтыру** (autofill) іске қосылады: сақталған аты-жөн, пошта не телефон бір басқанда орнына түседі.

```html
<input type="text" id="aty" name="aty" autocomplete="name">
<input type="email" id="posta" name="posta" autocomplete="email">
<input type="tel" id="tel" name="tel" autocomplete="tel">
```

:::note
Әр өріске «бұл маған не үшін керек?» деген сұрақ қой. Турнирге тіркелуге үйінің мекенжайы да, құжатының нөмірі де керек емес. Аз сұраған форма тез толтырылады, ал мәлімет біреудің қолына түсіп кетсе, зияны да аз болады.
:::

:::do
1. `menin-betim` бумасында `pikir.html` деген бет жаса. Ішінде екі өрісі мен жіберу батырмасы бар форма болсын: «Атың» және «Сайтымның несі ұнады?».
2. Бетті браузерде ашып, ойдан шығарған жауап жаз да, батырманы бас.
3. Адрес жолына қара: `pikir.html` сөзінен кейін `?` белгісі мен екі жұп пайда болды. Қазақ әріптері `%D3%99` сияқты таңбаларға айналып көрінуі мүмкін.
4. Бір өрістің `name` атрибутын өшір, бетті қайта ашып, тағы жібер. Қай жұп жоғалды? Соңында атрибутты қайтар.
:::

:::task library
@ level: 1
@ title: Кітапханаға жазылу
=== text
Ауыл кітапханасы оқырмандарды бет арқылы тіркегісі келеді. Форманы аяқта: ішінде екі өріс пен бір батырма болсын.

| Белгісі | Өрістің түрі | `name` мәні |
|---|---|---|
| Аты-жөнің | `text` | `aty` |
| Туған күнің | `date` | `tugan` |

Белгіні басқанда меңзер өз өрісіне түсетін болсын. Соңына форманы жіберетін «Жазылу» батырмасын (`<button>`) қой.
=== start index.html
<h1>Кітапханаға жазылу</h1>
<form>
  <p>
    <label for="aty">Аты-жөнің</label>
  </p>
</form>
=== ref index.html
<h1>Кітапханаға жазылу</h1>
<form>
  <p>
    <label for="aty">Аты-жөнің</label>
    <input type="text" id="aty" name="aty">
  </p>
  <p>
    <label for="tugan">Туған күнің</label>
    <input type="date" id="tugan" name="tugan">
  </p>
  <button type="submit">Жазылу</button>
</form>
=== tests
- Форманың ішінде `aty` атты мәтін өрісі бар :: { const f = $('form [name="aty"]'); return (!!f && f.type === "text") || '<form> ішінде name="aty" және type="text" болатын <input> керек'; }
- `tugan` өрісінде күн күнтізбеден таңдалады :: { const f = $('form [name="tugan"]'); return (!!f && f.type === "date") || '<form> ішінде name="tugan" және type="date" болатын <input> керек'; }
- Белгіні басқанда меңзер өз өрісіне түседі :: { const bad = [["aty", "Аты-жөнің"], ["tugan", "Туған күнің"]].filter(([n, s]) => ![...($(`[name="${n}"]`)?.labels ?? [])].some((l) => text(l).includes(s))); return !bad.length || `«${bad[0][1]}» белгісі өз өрісіне байланбаған: for мен id мәндерін салыстыр`; }
- «Жазылу» батырмасы форманы жібереді :: { const b = [...$("form").elements].find((x) => x.type === "submit"); return (!!b && (text(b) || b.value) === "Жазылу") || "<form> ішінде «Жазылу» деген, форманы жіберетін батырма керек"; }
=== hints
- Бірінші мысалдағы екі өрістің құрылымы дәл осындай: белгі, сосын өріс.
- Белгідегі `for` мәнін өрістің `id` мәніне қайтала. Екінші өріс үшін бүкіл `<p>` бөлігін көшіріп, мәндерін ауыстыр.
- Бірінші өріс мынадай: `<input type="text" id="aty" name="aty">`. Батырма `</form>` тегінен бұрын тұрады.
=== after
`id` белгіні өріспен байланыстырады, `name` жауаптың серверге қандай атпен баратынын айтады. Мәндері көбіне бірдей болады, бірақ атқаратын жұмысы бөлек.
:::

:::task bus
@ level: 1
@ title: Автобус билеті
=== text
Автовокзалдың формасы дайын, бірақ бәрі `type="text"`. Сондықтан күннің орнына «ертең», санның орнына «екеу» деп те жіберуге болады. Әр өріске сұраққа сай түр таңда:

- шығатын күн күнтізбеден алынады;
- билет саны - сан, 1-ден 5-ке дейін;
- нөмірді тергенде телефонда сан пернетақтасы ашылады;
- поштада `@` болмаса, форма жіберілмейді.

Белгілер мен `name` мәндері өзгермейді.
=== start index.html
<h1>Автобус билеті</h1>
<form>
  <p><label for="kun">Шығатын күнің</label> <input type="text" id="kun" name="kun"></p>
  <p><label for="san">Билет саны</label> <input type="text" id="san" name="san"></p>
  <p><label for="tel">Телефон нөмірің</label> <input type="text" id="tel" name="tel"></p>
  <p><label for="posta">Билет баратын пошта</label> <input type="text" id="posta" name="posta"></p>
  <button type="submit">Билет алу</button>
</form>
=== ref index.html
<h1>Автобус билеті</h1>
<form>
  <p><label for="kun">Шығатын күнің</label> <input type="date" id="kun" name="kun"></p>
  <p>
    <label for="san">Билет саны</label>
    <input type="number" id="san" name="san" min="1" max="5">
  </p>
  <p><label for="tel">Телефон нөмірің</label> <input type="tel" id="tel" name="tel"></p>
  <p><label for="posta">Билет баратын пошта</label> <input type="email" id="posta" name="posta"></p>
  <button type="submit">Билет алу</button>
</form>
=== tests
- Шығатын күн күнтізбеден алынады :: $('[name="kun"]')?.type === "date" || "Күн өрісі әлі мәтін күйінде тұр не жоғалып кеткен"
- Билет саны - 1-ден 5-ке дейінгі сан :: { const f = $('[name="san"]'); if (f?.type !== "number") return "Билет саны үшін сан қабылдайтын түр керек"; const ok = (v) => { f.value = v; return f.checkValidity(); }; return (ok("1") && ok("5") && !ok("0") && !ok("6")) || "1 мен 5 өтуі керек, 0 мен 6 өтпеуі керек: екі шегін де қой"; }
- Телефон нөмірі үшін сан пернетақтасы ашылады :: $('[name="tel"]')?.type === "tel" || "Телефон нөмірінің өз түрі бар, кестеден қара"
- `@` белгісі жоқ пошта өтпейді :: { const f = $('[name="posta"]'); f.value = "dana.mektep"; const bad = f.checkValidity(); f.value = "dana@mektep.kz"; return (!bad && f.checkValidity()) || "«dana.mektep» өтпеуі, ал «dana@mektep.kz» өтуі керек"; }
- Төрт белгі де өз өрісінде қалған :: ["kun", "san", "tel", "posta"].every((n) => $(`[name="${n}"]`)?.labels.length === 1) || "Белгінің бірі өрісінен ажырап қалды: for мен id мәндерін қайтар"
=== hints
- Екінші бөлімдегі кестені қара: сол жақта сұрақ, ортасында керек `type` тұр.
- Төрт өрістің тек `type` мәні ауысады. Билет санына тағы екі атрибут керек.
- Шекті мынадай жұп береді: `min="1" max="5"`.
=== after
Бір де бір шарт жазбадың, ал форма қате жауаптың көбін өзі ұстайтын болды. Дұрыс `type` таңдау - форманы жақсартудың ең арзан жолы.
:::

:::task shirt
@ level: 2
@ type: fix
@ title: Үш өлшем қатар таңдалып тұр
=== text
Санжар волейбол командасына футболка тапсырмақ, бірақ формасы дұрыс жұмыс істемейді. Достары үш шағым айтты:

1. «Арқадағы нөмір» деген жазуды басқанда меңзер өріске түспейді.
2. S, M, L өлшемдерінің үшеуін де қатар белгілеуге болады. Серверге `olshem` деген атпен бір ғана мән кетуі керек: `S`, `M` не `L`.
3. «Тапсырыс беру» батырмасын басқанда ештеңе болмайды.

Әр шағымның себебін тауып түзет. Беттегі сөздерді өзгертпе.
=== start index.html
<h1>Команда футболкасы</h1>
<form>
  <p>
    <label for="nomir">Арқадағы нөмір</label>
    <input type="number" id="nomer" name="nomir" min="1" max="99">
  </p>
  <fieldset>
    <legend>Өлшемі</legend>
    <label><input type="radio" name="s" value="S"> S</label>
    <label><input type="radio" name="m" value="M"> M</label>
    <label><input type="radio" name="l" value="L"> L</label>
  </fieldset>
  <button type="button">Тапсырыс беру</button>
</form>
=== ref index.html
<h1>Команда футболкасы</h1>
<form>
  <p>
    <label for="nomir">Арқадағы нөмір</label>
    <input type="number" id="nomir" name="nomir" min="1" max="99">
  </p>
  <fieldset>
    <legend>Өлшемі</legend>
    <label><input type="radio" name="olshem" value="S"> S</label>
    <label><input type="radio" name="olshem" value="M"> M</label>
    <label><input type="radio" name="olshem" value="L"> L</label>
  </fieldset>
  <button type="submit">Тапсырыс беру</button>
</form>
=== tests
- «Арқадағы нөмір» жазуы өз өрісіне апарады :: { const l = $$("label").find((x) => text(x).includes("Арқадағы нөмір")); return (!!l?.control && l.control.name === "nomir") || "Белгідегі for пен өрістегі id мәнін әріптеп салыстыр"; }
- Өлшемнің біреуі ғана белгіленіп тұрады :: { const r = $$('[type="radio"]'); if (r.length !== 3) return `Үш таңдау батырмасы болуы керек, қазір ${r.length}`; for (const x of r) await click(x); const n = r.filter((x) => x.checked).length; return n === 1 || `Үшеуін кезек басқанда ${n} белгі қалды, біреу қалуы керек`; }
- Серверге `olshem` атымен таңдалған өлшем кетеді :: { const got = []; for (const v of ["S", "M", "L"]) { const x = $$('[type="radio"]').find((q) => q.value === v); if (!x) return `value="${v}" болатын нұсқа жоғалып кеткен`; await click(x); got.push(new FormData($("form")).getAll("olshem").join("+") || "ештеңе"); } return eq(got, ["S", "M", "L"]) || `S, M, L белгіленгенде серверге кететіні: ${got.join(", ")}`; }
- Батырма форманы жібереді :: $("form button")?.type === "submit" || "Батырманың type атрибуты форманы жіберуге тыйым салып тұр"
=== hints
- Үш шағымның үш себебі бар, әрқайсысы бір атрибутта отыр. Қай элемент туралы екенін анықта да, соның атрибуттарын ғана қара.
- Таңдау батырмаларын браузер `name` мәніне қарап топтайды. Белгі `id` арқылы байланады. Батырманың қызметін `type` шешеді.
- Өлшем нұсқаларының үшеуінде де `name="olshem"` тұруы керек, `value` мәндері сол күйі қалады.
=== after
Үш қатенің біреуі де бетте көрінбейді, тек басып көргенде білінеді. Сондықтан форма жасасаң, көзбен қарап қана қоймай, өзің толтырып тексер.
:::

:::task shop
@ level: 2
@ title: Дүкеннен үйге жеткізу
=== text
Ауыл дүкені азық-түлікті үйге жеткізеді. Дайын екі өрістен кейін, батырманың алдына үш өріс қос:

| Белгісі | Қандай өріс | `name` | Серверге кететін мән |
|---|---|---|---|
| Көшең | `<select>` тізімі: «Абай», «Бейбітшілік», «Достық» | `koshe` | `abai`, `beibit`, `dostyq` |
| Жеткізушіге сөзің | бірнеше жолдық өріс | `soz` | адамның жазғаны |
| Есікті қақпа, қоңырау шал | құсбелгі, басында қойылмаған | `qonyrau` | `ia` |

Әр белгі өз өрісіне байланған болсын.
=== start index.html
<h1>Үйге жеткізу</h1>
<form>
  <p><label for="aty">Аты-жөнің</label> <input type="text" id="aty" name="aty"></p>
  <p><label for="tel">Телефоның</label> <input type="tel" id="tel" name="tel"></p>

  <button type="submit">Тапсырыс беру</button>
</form>
=== ref index.html
<h1>Үйге жеткізу</h1>
<form>
  <p><label for="aty">Аты-жөнің</label> <input type="text" id="aty" name="aty"></p>
  <p><label for="tel">Телефоның</label> <input type="tel" id="tel" name="tel"></p>
  <p>
    <label for="koshe">Көшең</label>
    <select id="koshe" name="koshe">
      <option value="abai">Абай</option>
      <option value="beibit">Бейбітшілік</option>
      <option value="dostyq">Достық</option>
    </select>
  </p>
  <p>
    <label for="soz">Жеткізушіге сөзің</label><br>
    <textarea id="soz" name="soz" rows="3"></textarea>
  </p>
  <p><label><input type="checkbox" name="qonyrau" value="ia"> Есікті қақпа, қоңырау шал</label></p>
  <button type="submit">Тапсырыс беру</button>
</form>
=== tests
- `koshe` тізімінде үш көше бар :: { const s = $('form select[name="koshe"]'); if (!s) return '<form> ішінде name="koshe" болатын <select> керек'; const o = [...s.options].filter((x) => x.value).map(text); return eq(o, ["Абай", "Бейбітшілік", "Достық"]) || `Тізімде қазір: ${o.join(", ") || "ештеңе жоқ"}`; }
- Таңдалған көшенің мәні жіберіледі :: { const s = $('[name="koshe"]'); const got = [...s.options].filter((x) => x.value).map((x) => { s.value = x.value; return new FormData($("form")).get("koshe"); }); return eq(got, ["abai", "beibit", "dostyq"]) || `Серверге кететіні: ${got.join(", ")}. Мәнді <option> тегінің value атрибуты береді`; }
- `soz` өрісіне бірнеше жол жазуға болады :: $('form [name="soz"]')?.matches("textarea") || 'Бірнеше жолдық өріс <textarea name="soz"> тегімен жазылады'
- Құсбелгі қойылмаса, `qonyrau` кетпейді, қойылса `ia` кетеді :: { const c = $('form [name="qonyrau"]'); if (c?.type !== "checkbox") return 'name="qonyrau" болатын құсбелгі керек'; if (c.checked) return "Бет ашылғанда құсбелгі қойылмай тұруы керек"; const a = new FormData($("form")).get("qonyrau"); await click(c); const b = new FormData($("form")).get("qonyrau"); return (a === null && b === "ia") || `Құсбелгі қойылғанда серверге «${b}» келді, «ia» келуі керек`; }
- Үш белгі де өз өрісіне байланған :: { const bad = [["koshe", "Көшең"], ["soz", "Жеткізушіге сөзің"], ["qonyrau", "қоңырау шал"]].filter(([n, s]) => ![...($(`[name="${n}"]`)?.labels ?? [])].some((l) => text(l).includes(s))); return !bad.length || `«${bad[0][1]}» белгісі өз өрісіне байланбаған`; }
=== hints
- Тұшпара тапсырысында осы үш өрістің үлгісі бар: ашылмалы тізім, бірнеше жолдық мәтін, құсбелгі.
- Тізімнің аты `<select>` тегінде, ал әр нұсқаның серверге кететін мәні `<option>` тегінің `value` атрибутында тұрады.
- Бірінші нұсқа мынадай: `<option value="abai">Абай</option>`. Құсбелгі белгінің ішінде: `<label><input type="checkbox" name="qonyrau" value="ia"> Есікті қақпа, қоңырау шал</label>`.
=== after
Адам «Бейбітшілік» деген сөзді көреді, сервер `beibit` алады. Көшенің аты бетте өзгерсе де, серверге келетін мән сол күйі қалады.
:::

:::task run
@ level: 2
@ title: Кросс ережелері
=== text
«Көктем кросы» формасы кез келген жауапты өткізіп жібереді. Өрістерге атрибутпен ереже қос:

- аты-жөні мен жасы бос қалса, форма жіберілмейді;
- жасы 12 мен 17 аралығында, екі шегі де өтеді;
- қашықтық 1-ден 10 километрге дейін, жарты километрлік қадаммен: 2,5 өтеді, ал 2,3 өтпейді;
- кеуде нөмірі - дәл үш цифр, мысалы 042. Нөмірі жоқ адам өрісті бос қалдыра алады;
- кеуде нөмірі қате болса, хабарда «Үш цифр» деген түсіндірме шығады.
=== start index.html
<h1>Көктем кросы</h1>
<form>
  <p><label for="aty">Аты-жөнің</label> <input type="text" id="aty" name="aty"></p>
  <p><label for="jas">Жасың</label> <input type="number" id="jas" name="jas"></p>
  <p><label for="km">Қашықтық, км</label> <input type="number" id="km" name="km"></p>
  <p><label for="nomir">Кеуде нөмірің</label> <input type="text" id="nomir" name="nomir"></p>
  <button type="submit">Тіркелу</button>
</form>
=== ref index.html
<h1>Көктем кросы</h1>
<form>
  <p>
    <label for="aty">Аты-жөнің</label>
    <input type="text" id="aty" name="aty" required>
  </p>
  <p>
    <label for="jas">Жасың</label>
    <input type="number" id="jas" name="jas" min="12" max="17" required>
  </p>
  <p>
    <label for="km">Қашықтық, км</label>
    <input type="number" id="km" name="km" min="1" max="10" step="0.5">
  </p>
  <p>
    <label for="nomir">Кеуде нөмірің</label>
    <input type="text" id="nomir" name="nomir" pattern="[0-9]{3}" title="Үш цифр">
  </p>
  <button type="submit">Тіркелу</button>
</form>
=== tests
- Аты-жөні мен жасы бос қалса, форма тоқтайды :: { const bad = [["aty", "Аты-жөнің"], ["jas", "Жасың"]].filter(([n]) => { const f = $(`[name="${n}"]`); f.value = ""; return f.checkValidity(); }); return !bad.length || `«${bad[0][1]}» бос тұрса да өтіп кетеді`; }
- Жасы 12 мен 17 аралығында :: { const f = $('[name="jas"]'); const ok = (v) => { f.value = v; return f.checkValidity(); }; const no = ["12", "17"].find((v) => !ok(v)); if (no) return `${no} жас өтпей қалды, ал өтуі керек`; const yes = ["11", "18"].find(ok); return !yes || `${yes} жас өтіп кетті, ал өтпеуі керек`; }
- Қашықтық 1-10 км, жарты километрлік қадаммен :: { const f = $('[name="km"]'); const ok = (v) => { f.value = v; return f.checkValidity(); }; const no = ["1", "2.5", "10"].find((v) => !ok(v)); if (no) return `${no.replace(".", ",")} км өтпей қалды, ал өтуі керек`; const yes = ["0.5", "2.3", "10.5"].find(ok); return !yes || `${yes.replace(".", ",")} км өтіп кетті, ал өтпеуі керек`; }
- Кеуде нөмірі дәл үш цифр :: { const f = $('[name="nomir"]'); const ok = (v) => { f.value = v; return f.checkValidity(); }; if (!ok("042")) return "042 өтпей қалды, ал өтуі керек"; const yes = ["42", "0421", "4а2"].find(ok); return !yes || `«${yes}» өтіп кетті, ал өтпеуі керек`; }
- Кеуде нөмірін бос қалдыруға болады :: { const f = $('[name="nomir"]'); f.value = ""; return f.checkValidity() || "Нөмірі жоқ адам тіркеле алмай тұр: бұл өріс міндетті емес"; }
- Нөмірдің ережесі `title` ішінде жазылған :: /үш цифр/i.test($('[name="nomir"]').title) || "Кеуде нөмірінің өрісіне title атрибутын қосып, «Үш цифр» деп жаз"
=== hints
- Әр шартты бес атрибуттың бірі береді: `required`, `min`, `max`, `step`, `pattern`. Алдымен қай шартқа қайсысы сай екенін белгіле.
- Санның қадамы `step`, ал таңбалардың үлгісі `pattern` арқылы беріледі. Бассейнге жазылу мысалында екеуі де бар.
- Қашықтыққа `min="1" max="10" step="0.5"`, нөмірге `pattern="[0-9]{3}" title="Үш цифр"` керек. Нөмірге `required` қойма.
=== after
Кеуде нөміріне `number` жарамас еді: 042 мен 42 - бір сан, бірақ екі бөлек нөмір. Ал `pattern` бос өріске тиіспейді, сондықтан нөмірі жоқ адам да тіркеле алады.
:::

:::task meter
@ level: 2
@ title: Су есептегіштің көрсеткіші
=== text
Ауыл тұрғындары су есептегішінің көрсеткішін айына бір рет бет арқылы жібереді. Форманы өзің құрастыр, әр сұраққа қай өріс лайық екенін өзің шеш:

| Белгісі | `name` | Ереже |
|---|---|---|
| Абонент нөмірі | `abonent` | дәл 8 цифр, 0-ден басталуы мүмкін |
| Көрсеткіш, текше метр | `metr` | 0 не одан үлкен бүтін сан |
| Өлшенген күн | `kun` | күнтізбеден алынады |
| Су түрі | `su` | «Суық» не «Ыстық», біреуі ғана; серверге `suyq` не `ystyq` кетеді |

Төрт сұрақтың да жауабы міндетті, бет ашылғанда су түрі таңдалмай тұрады. Әр сұрақтың жазуы өз өрісіне байланған болсын. Таңдау батырмаларын алсаң, «Су түрі» деген сұрақ `<legend>` ішінде тұрады. Соңында «Жіберу» деген батырма (`<button>`) болсын.
=== start index.html
<h1>Су есептегіштің көрсеткіші</h1>
<form>

</form>
=== ref index.html
<h1>Су есептегіштің көрсеткіші</h1>
<form>
  <p>
    <label for="abonent">Абонент нөмірі (8 цифр)</label>
    <input type="text" id="abonent" name="abonent" pattern="[0-9]{8}" title="Сегіз цифр" required>
  </p>
  <p>
    <label for="metr">Көрсеткіш, текше метр</label>
    <input type="number" id="metr" name="metr" min="0" required>
  </p>
  <p>
    <label for="kun">Өлшенген күн</label>
    <input type="date" id="kun" name="kun" required>
  </p>
  <fieldset>
    <legend>Су түрі</legend>
    <label><input type="radio" name="su" value="suyq" required> Суық</label>
    <label><input type="radio" name="su" value="ystyq"> Ыстық</label>
  </fieldset>
  <button type="submit">Жіберу</button>
</form>
=== tests
- Абонент нөмірі дәл 8 цифр, басындағы нөл сақталады :: { const f = $('form [name="abonent"]'); if (!f) return 'name="abonent" болатын өріс жоқ'; const ok = (v) => { f.value = v; return f.value === v && f.checkValidity(); }; if (!ok("00412705")) return "00412705 нөмірі өтпей қалды"; const yes = ["", "412705", "004127055", "0041270а"].find(ok); return yes === undefined || `«${yes}» деген нөмір өтіп кетті`; }
- Көрсеткіш - 0 не одан үлкен бүтін сан :: { const f = $('form [name="metr"]'); if (f?.type !== "number") return 'name="metr" болатын сан өрісі керек'; const ok = (v) => { f.value = v; return f.checkValidity(); }; if (!ok("0") || !ok("1286")) return "0 мен 1286 өтуі керек"; const yes = ["", "-3", "12.5"].find(ok); return yes === undefined || `«${yes.replace(".", ",")}» өтіп кетті, ал өтпеуі керек`; }
- Өлшенген күн күнтізбеден алынады және міндетті :: { const f = $('form [name="kun"]'); if (f?.type !== "date") return 'name="kun" болатын күн өрісі керек'; f.value = ""; return !f.checkValidity() || "Күн бос тұрса да, форма жіберіліп кетеді"; }
- Су түрі басында таңдалмаған әрі міндетті :: { const c = $$('form [name="su"]'); if (!c.length) return 'name="su" болатын таңдау жоқ'; const v = new FormData($("form")).get("su"); if (v) return `Бет ашылғанда-ақ «${v}» таңдалып тұр`; return c.some((x) => !x.checkValidity()) || "Су түрі таңдалмаса да, форма жіберіліп кетеді"; }
- Су түрінің біреуі ғана, `suyq` не `ystyq` болып кетеді :: { const c = $$('form [name="su"]'); const got = []; for (const v of ["suyq", "ystyq"]) { if (c[0]?.matches("select")) c[0].value = v; else { const x = c.find((q) => q.value === v); if (x) await click(x); } got.push(new FormData($("form")).getAll("su").join("+") || "ештеңе"); } return eq(got, ["suyq", "ystyq"]) || `Екі нұсқаны кезек таңдағанда серверге кететіні: ${got.join(", ")}`; }
- Төрт сұрақтың да жазуы өрісіне байланған :: { const bad = [["abonent", "Абонент нөмірі"], ["metr", "Көрсеткіш"], ["kun", "Өлшенген күн"]].filter(([n, s]) => ![...($(`[name="${n}"]`)?.labels ?? [])].some((l) => text(l).includes(s))); if (bad.length) return `«${bad[0][1]}» белгісі өз өрісіне байланбаған`; const c = $$('[name="su"]'); const t = c[0]?.type === "radio" ? c[0].closest("fieldset")?.querySelector("legend") : c[0]?.labels[0]; return (!!t && text(t).includes("Су түрі") && (c[0].type !== "radio" || c.every((x) => x.labels.length > 0))) || "«Су түрі» деген сұрақ таңдау нұсқаларына байланбаған"; }
- «Жіберу» батырмасы форманы жібереді :: { const b = [...$("form").elements].find((x) => x.type === "submit"); return (!!b && (text(b) || b.value) === "Жіберу") || "<form> ішінде «Жіберу» деген, форманы жіберетін батырма керек"; }
=== hints
- Әр жолдың ережесін оқып, өзіңе сұрақ қой: бұл мөлшер ме, әлде цифрдан тұратын белгі ме? Нұсқалары белгілі ме?
- Абонент нөмірі - мөлшер емес, оған `text` пен `pattern` керек. Су түріне `<fieldset>` ішіндегі екі таңдау батырмасы не бос бірінші нұсқасы бар `<select>` жарайды.
- Таңдау батырмаларының бірі мынадай: `<label><input type="radio" name="su" value="suyq" required> Суық</label>`. Топтың біріне жазылған `required` бүкіл топқа жүреді.
=== after
Абонент нөмірі мен көрсеткіш екеуі де цифрдан тұрады, бірақ біреуі белгі, екіншісі мөлшер. Өрістің түрін таңбасына емес, мағынасына қарап таңдадың.
:::

:::task vet
@ level: 3
@ type: fix
@ title: Серверге жарты дерек келеді
=== text
Мадина мал дәрігеріне жазылу бетін жасады. Күн туралы сұрақты ол ең соңында қосқан. Әлия форманы түгел толтырып жіберді, ал серверге үш жұп қана келді:

```text
iesi=Әлия
mal=Сиыр
egilgen=on
```

Дәрігерге мынадай бес жұп керек:

```text
iesi=Әлия
mal=siyr
belgi=Екі күннен бері жем жемейді
kun=2027-04-05
egilgen=ia
```

Төрт қатені тауып түзет. Беттегі сөздерді, өрістердің түрі мен `id` мәндерін өзгертпе. Қалған екі малдың мәні - `qoi` мен `jylqy`.
=== start index.html
<h1>Мал дәрігеріне жазылу</h1>
<form>
  <p><label for="iesi">Иесі</label> <input type="text" id="iesi" name="iesi"></p>
  <p>
    <label for="mal">Қандай мал?</label>
    <select id="mal" name="mal">
      <option name="siyr">Сиыр</option>
      <option name="qoi">Қой</option>
      <option name="jylqy">Жылқы</option>
    </select>
  </p>
  <p>
    <label for="belgi">Не байқадың?</label><br>
    <textarea id="belgi" rows="3"></textarea>
  </p>
  <p>
    <label>
      <input type="checkbox" id="egilgen" name="egilgen"> Биыл екпе салынған
    </label>
  </p>
  <button type="submit">Жазылу</button>
</form>
<p>
  <label for="kun">Дәрігер қай күні келсін?</label>
  <input type="date" id="kun" name="kun">
</p>
=== ref index.html
<h1>Мал дәрігеріне жазылу</h1>
<form>
  <p><label for="iesi">Иесі</label> <input type="text" id="iesi" name="iesi"></p>
  <p>
    <label for="mal">Қандай мал?</label>
    <select id="mal" name="mal">
      <option value="siyr">Сиыр</option>
      <option value="qoi">Қой</option>
      <option value="jylqy">Жылқы</option>
    </select>
  </p>
  <p>
    <label for="belgi">Не байқадың?</label><br>
    <textarea id="belgi" name="belgi" rows="3"></textarea>
  </p>
  <p>
    <label>
      <input type="checkbox" id="egilgen" name="egilgen" value="ia"> Биыл екпе салынған
    </label>
  </p>
  <p>
    <label for="kun">Дәрігер қай күні келсін?</label>
    <input type="date" id="kun" name="kun">
  </p>
  <button type="submit">Жазылу</button>
</form>
=== tests
- Мал түрі `siyr`, `qoi`, `jylqy` болып кетеді :: { const s = $("#mal"); const got = [...s.options].map((o) => { s.value = o.value; return new FormData($("form")).get("mal"); }); return eq(got, ["siyr", "qoi", "jylqy"]) || `Үш малды кезек таңдағанда серверге кететіні: ${got.join(", ")}`; }
- Дәрігер малдың белгісін оқи алады :: { const f = $("#belgi"); f.value = "Жөтеледі"; return new FormData($("form")).get("belgi") === "Жөтеледі" || "«Не байқадың?» өрісінің жауабы серверге жетпейді. Жұптың бірінші жартысын қай атрибут береді?"; }
- Күн формамен бірге кетеді :: { const f = $("#kun"); f.value = "2027-04-05"; return new FormData($("form")).get("kun") === "2027-04-05" || "Күн өрісінің жауабы жіберілмейді. Ол қай элементтің ішінде тұр?"; }
- Екпе туралы құсбелгі `ia` деген мән береді :: { const c = $("#egilgen"); if (c.checked) return "Бет ашылғанда құсбелгі қойылмай тұруы керек"; c.checked = true; const v = new FormData($("form")).get("egilgen"); return v === "ia" || `Құсбелгі қойылғанда серверге «${v}» келді`; }
- Белгілер мен батырма орнында :: ["iesi", "mal", "belgi", "kun", "egilgen"].every((i) => $("#" + i)?.labels.length === 1) && $("form button")?.type === "submit" || "Түзету кезінде бір белгі не батырма өз өрісінен ажырап қалған"
=== hints
- Екі тізімді қатар қойып салыстыр: қай жұп мүлде келмеді, қайсысы басқа мәнмен келді? Екеуінің себебі бөлек.
- Келмеген жұпта не `name` жоқ, не өріс форманың сыртында тұр. Мәні басқа жұпта `value` атрибутына қара.
- `<option name="siyr">` дегенді `<option value="siyr">` қыл, `<textarea>` тегіне `name="belgi"` қос, құсбелгіге `value="ia"` жаз, күн туралы `<p>` бөлігін батырманың алдына көшір.
=== after
Адамға бет дұрыс көрінді, себебі атрибуттың қатесі экранға шықпайды. Форманы тексергенде серверге келген жұптарға қара: толмағаны сол жерден бірден білінеді.
:::

:::task qoryq
@ level: 3
@ title: Қорыққа жорық
=== text
Таудағы қорық сыныптарды жорыққа бет арқылы жазбақ. Толық бетті өзің құрастыр, соқпақтардың атауын да, ұзындығын да өзің ойлап тап.

1. Толық қаңқа: `<!DOCTYPE html>`, `lang="kk"`, `utf-8` кодтауы, `viewport` жолы, бос емес `<title>`. Бетте бір ғана `<h1>` болады.
2. Соқпақтар кестесі (`<table>`): `<caption>` атауы, баған тақырыпшалары `<th scope="col">` тегінде, кемінде үш соқпақ, әрқайсысы бір `<tr>` жолында.
3. `<form method="post">` формасы, өрістері `<fieldset>` пен `<legend>` арқылы кемінде екі топқа бөлінген.

Формадағы сұрақтар:

| `name` | Не сұрайды | Ереже |
|---|---|---|
| `synyp` | сынып, мысалы 7А | міндетті |
| `sany` | оқушы саны | міндетті, 5-тен 30-ға дейін |
| `kun` | жорық күні | міндетті, күнтізбеден алынады |
| `soqpaq` | кестедегі соқпақтың бірі | міндетті; нұсқа саны кестедегі соқпақ санымен бірдей |
| `posta` | жауап келетін пошта | міндетті, `@` тексеріледі |

Әр өрістің өз белгісі болсын. Форманы `<button>` батырмасы жібереді.
=== start index.html
=== ref index.html
<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Қорыққа жорық</title>
</head>
<body>
  <h1>Қорыққа жорық</h1>
  <p>Соқпаққа тек жолбасшымен шығады. Сыныпты бір апта бұрын жаздыр.</p>

  <table>
    <caption>Соқпақтар</caption>
    <thead>
      <tr>
        <th scope="col">Атауы</th><th scope="col">Ұзындығы</th><th scope="col">Уақыты</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Сарқырама</td><td>3 км</td><td>1 сағат</td></tr>
      <tr><td>Арша беткейі</td><td>5 км</td><td>2 сағат</td></tr>
      <tr><td>Бүркіт шыңы</td><td>9 км</td><td>4 сағат</td></tr>
    </tbody>
  </table>

  <h2>Жазылу</h2>
  <form action="jazylu" method="post">
    <fieldset>
      <legend>Сынып туралы</legend>
      <p>
        <label for="synyp">Сынып</label>
        <input type="text" id="synyp" name="synyp" placeholder="Мысалы, 7А" required>
      </p>
      <p>
        <label for="sany">Оқушы саны (5-30)</label>
        <input type="number" id="sany" name="sany" min="5" max="30" required>
      </p>
      <p>
        <label for="posta">Жауап келетін пошта</label>
        <input type="email" id="posta" name="posta" autocomplete="email" required>
      </p>
    </fieldset>
    <fieldset>
      <legend>Жорық</legend>
      <p>
        <label for="kun">Жорық күні</label>
        <input type="date" id="kun" name="kun" required>
      </p>
      <p>
        <label for="soqpaq">Қай соқпақ?</label>
        <select id="soqpaq" name="soqpaq" required>
          <option value="">Тізімнен таңда</option>
          <option value="sarqyrama">Сарқырама</option>
          <option value="arsha">Арша беткейі</option>
          <option value="burkit">Бүркіт шыңы</option>
        </select>
      </p>
    </fieldset>
    <button type="submit">Жазылу</button>
  </form>
</body>
</html>
=== tests
- Толық қаңқа, бір `<h1>` және атау бар :: { const s = src("index.html"); if (!/^\s*<!doctype html>/i.test(s)) return "Бет <!DOCTYPE html> жолынан басталуы керек"; if (!document.documentElement.lang.startsWith("kk")) return '<html> тегінде lang="kk" жоқ'; if (!/charset\s*=\s*["']?utf-8/i.test(s)) return "Кодтау жолы жоқ: charset мәні utf-8"; if (!/name\s*=\s*["']?viewport/i.test(s)) return "viewport жолы жоқ: телефонда бет ұсақ болып шығады"; if (!document.title.trim()) return "<title> бос не жоқ"; return $$("h1").length === 1 || `<h1> саны: ${$$("h1").length}, біреу болуы керек`; }
- Кестеде атау, баған тақырыпшалары және кемінде үш соқпақ бар :: { const rows = $$("table tr").filter((r) => r.querySelector("td")).length; if (!$("table caption") || !text($("table caption"))) return "Кестенің атауы (<caption>) жоқ"; if ($$('table th[scope="col"]').length < 2) return 'Баған тақырыпшалары <th scope="col"> тегімен жазылады'; return rows >= 3 || `Кестеде ${rows} соқпақ бар, кемінде үшеу керек`; }
- Форма `post` арқылы кетеді, өрістері екі не одан көп топта :: { const f = $("form"); if (!f) return "Бетте форма жоқ"; if (f.method !== "post") return 'Форма тегінде method="post" жоқ'; const g = $$("form fieldset").filter((x) => x.querySelector("legend") && x.querySelector("input, select")); return g.length >= 2 || `<legend> тақырыпшасы бар топ саны: ${g.length}, кемінде екеу керек`; }
- Бес сұрақтың бәрі формада, белгісімен тұр :: { for (const n of ["synyp", "sany", "kun", "soqpaq", "posta"]) { const c = $$(`form [name="${n}"]`); if (!c.length) return `Формада name="${n}" болатын өріс жоқ`; if (!c.every((x) => x.labels.length)) return `«${n}» өрісінің белгісі (<label>) жоқ`; } return true; }
- Оқушы саны 5-тен 30-ға дейін :: { const f = $('[name="sany"]'); if (f?.type !== "number") return "Оқушы саны - мөлшер, оған сан өрісі керек"; const ok = (v) => { f.value = v; return f.checkValidity(); }; if (!ok("5") || !ok("30")) return "5 пен 30 өтуі керек"; return (!ok("4") && !ok("31")) || "4 не 31 оқушы өтіп кетті"; }
- Күн мен поштаның түрі дұрыс :: ($('[name="kun"]')?.type === "date" && $('[name="posta"]')?.type === "email") || "Күн күнтізбеден алынуы, ал поштаның @ белгісі тексерілуі керек"
- Бос форма жіберілмейді, бес сұрақ та міндетті :: { for (const n of ["synyp", "sany", "kun", "posta"]) { const f = $(`[name="${n}"]`); if (!f) return `name="${n}" болатын өріс жоқ`; f.value = ""; if (f.checkValidity()) return `«${n}» бос тұрса да, форма жіберіледі`; } return $$('[name="soqpaq"]').some((x) => !x.checkValidity()) || "Соқпақ таңдалмаса да, форма жіберіледі"; }
- Формада кестедегі әр соқпаққа бір нұсқа бар :: { const rows = $$("table tr").filter((r) => r.querySelector("td")).length; const c = $$('[name="soqpaq"]'); const v = c[0]?.matches("select") ? [...c[0].options].map((o) => o.value).filter(Boolean) : c.map((x) => x.value); const n = new Set(v).size; return (rows > 0 && n === rows && v.length === rows) || `Кестеде ${rows} соқпақ, ал формада ${n} бөлек нұсқа бар`; }
- Батырма форманы жібереді :: [...($("form")?.elements ?? [])].some((x) => x.type === "submit") || "Форманың ішінде жіберу батырмасы жоқ"
=== hints
- Үш бөлікке бөліп жаз: қаңқа, кесте, форма. Әр бөліктен кейін іске қосып, нәтижеге қара.
- Кестенің құрылымын алдыңғы сабақтан, форманың топтарын «Тұшпара тапсырысы» мысалынан ал. Соқпақты ашылмалы тізіммен де, таңдау батырмаларымен де сұрауға болады.
- Ашылмалы тізімнің бірінші нұсқасы бос болса, `required` жұмыс істейді: `<option value="">Тізімнен таңда</option>`. Одан кейін кестедегі әр соқпаққа бір `<option>` жаз.
=== after
Кестеге төртінші соқпақ қоссаң, оны формаға да қосу керек, ұмытсаң екеуі сәйкес келмей қалады. JavaScript кезеңінде екеуін бір тізімнен шығаруды үйренесің.
:::

:::quiz
1. Өрісте `<label>` жоқ, оның орнына `placeholder="Туған жерің"` тұр. Адам қай сәтте қиналады?
a) Жаза бастағанда, себебі сұрақ жоғалып кетеді !
b) Форманы жібергенде, себебі сұрақ жауаптың орнына кетеді
c) Бет ашылғанда, себебі үлгі жазу экранда көрінбейді
d) Телефоннан кіргенде, себебі пернетақта ашылмайды
> Үлгі жазу тек бос өрісте тұрады. Оны браузер жауап ретінде жібермейді, пернетақтаға да әсері жоқ, бірақ алғашқы әріптен кейін адам не сұралғанын көрмейді.

2. Қай сұраққа `type="number"` лайық?
a) Телефон нөмірі
b) Пошта индексі
c) Үйдегі адам саны !
d) Банк картасының нөмірі
> Адам саны - мөлшер, оны азайтуға не көбейтуге болады. Қалған үшеуі цифрмен жазылғанмен, белгі ғана: ішінде бос орын не басында нөл болуы мүмкін.

3. Адам «Ағылшынша» нұсқасын таңдап, форманы жіберді. Серверге не келеді?
```html
<label><input type="radio" name="til"> Қазақша</label>
<label><input type="radio" name="til"> Ағылшынша</label>
```
a) `til=Ағылшынша`
b) `Ағылшынша=on`
c) `til=2`
d) `til=on` !
> Нұсқаларда `value` жоқ, сондықтан браузер `on` деп жібереді, қайсысы таңдалғаны белгісіз қалады. Белгінің мәтіні адамға арналған, ол серверге кетпейді.

4. Адам мына құсбелгіні қоймай, форманы жіберді. Сервер бұл өріс туралы не біледі?
```html
<label><input type="checkbox" name="hat" value="ia"> Жаңалықты поштама жібер</label>
```
a) `hat=joq` деген жұп келеді
b) Ештеңе келмейді !
c) `hat=` деген бос жұп келеді
d) `hat=ia` деген жұп келеді
> Қойылмаған құсбелгі мүлде жіберілмейді, «жоқ» деген мәнді браузер ойлап таппайды. `ia` тек құсбелгі қойылса кетеді.

5. Форма ашық тұр, адам мына өріске ештеңе жазбай жіберу батырмасын басты. Не болады?
```html
<input type="text" name="kod" pattern="[0-9]{4}">
```
a) Браузер төрт цифр сұрап, форманы тоқтатады
b) Браузер өріске `0000` жазып жібереді
c) Форма жіберіледі, `kod` бос мәнмен кетеді !
d) Форма жіберіледі, бірақ бет қате хабар шығарады
> `pattern` жазылған жауапты ғана тексереді, бос өріске тиіспейді. Өріс бос қалмасын десең, қасына `required` қосылады.

6. Адам аудандағы 20 ауылдың біреуін таңдауы керек. Телефонда қайсысы ыңғайлы?
a) Бір `<select>`, ішінде 20 нұсқа !
b) Жиырма таңдау батырмасы
c) Мәтін өрісі, адам атауын өзі тереді
d) Жиырма құсбелгі
> Нұсқа көп, біреуі керек: ашылмалы тізім бір жол ғана орын алады. Батырмалар экранды толтырады, құсбелгі бірнешеуін алуға жол береді, ал терілген атау әркімде әртүрлі жазылады.

7. Формада аты-жөн мен телефон сұралады. `method="get"` неге жарамайды?
a) `get` кирилл әрпін жібере алмайды
b) `get` мәліметті адрес жолына шығарады, ол тарихта қалады !
c) `get` кезінде `required` тексерілмейді
d) `get` бір өрісті ғана жібереді
> `get` та бірнеше жұпты, кирилл әрпін де жібереді, браузер тексеруі де жүреді. Мәселе - мәлімет адрес жолында көрінеді әрі браузер тарихында сақталады, сондықтан жеке мәліметке `post` қолданылады.

8. Өрісте `required` бар, ал серверге бұл өрістің бос мәні келді. Бұл қалай болды?
a) Мүмкін емес, браузер бос өрісті әрқашан ұстайды
b) `required` атрибуты телефонда жұмыс істемейді
c) Сервер мәнді оқымай, өзі өшіріп тастаған
d) Адам браузердегі кодты өзгертіп жіберген !
> Беттің коды адамның өз компьютерінде тұр, `required` сөзін өшіру қиын емес. Сондықтан сервер келген деректі өзі қайта тексереді.
:::
