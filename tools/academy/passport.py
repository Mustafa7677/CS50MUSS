# © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
"""AO17 «Дағдылар паспорты» (academy/passport.html): оқушының тексерілген дағдылары және әр деңгейдің дәлелі.

Бет жария (tools/gate.py ACADEMY_PUBLIC): жабық мазмұн жоқ, тек сабақ атаулары мен сілтемелері.
Есептеу браузерде: assets/js/ao-passport.js (ережелер сонда, тест: tests/academy/passport.test.js).
"""
import json


def passport_html(lessons, page):
    cs = {L["id"]: [L["title"], f'{L["moduleId"]}/{L["slug"]}.html'] for L in lessons}
    data = json.dumps({"cs": cs}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    body = f"""  <main class="content ac-home st-home pp" id="main" data-passport>
    <header class="lab-hero pp-noprint"><p class="lab-kicker">AO17 · <a href="study.html">Менің оқуым</a></p><h1>Дағдылар паспорты</h1>
      <p>Сіз шынымен не істей аласыз: жеті дағды, әрқайсысының деңгейі және оны растайтын дәлел. Дәлел - автоматты тексерілген нәтиже: сабақтың тексеру тапсырмасы, лекция тесті, зертхана, жаттығу, емтихан.</p>
      <p class="lab-honest">Паспорт осы браузердегі прогрестен есептеледі (тіркелу қажет емес; жабық платформаға кірген болсаңыз, академиялардағы басқа құрылғыдағы нәтиже де қосылады). Бұл - AO17-нің өз бағалауы, ресми сертификат немесе емтихан бағасы емес. «Оқыдым» деген белгі көрсетіледі, бірақ деңгейге ұпай бермейді.</p></header>
    <section class="ac-sec pp-noprint" id="pp-own-tools"><h2>Бөлісу және басып шығару</h2>
      <p class="lab-row"><label class="pp-name-l">Паспорттағы атыңыз (міндетті емес) <input type="text" id="pp-name" maxlength="60" autocomplete="name" placeholder="Аты-жөні"></label></p>
      <p class="lab-row"><button type="button" class="btn gold" id="pp-print">Басып шығару / PDF</button>
      <button type="button" class="btn secondary" id="pp-share">Бөлісу сілтемесі</button></p>
      <p class="lab-row" id="pp-link-row" hidden><label class="pp-name-l">Сілтеме <input type="text" id="pp-link" readonly></label></p>
      <p id="pp-msg" class="ac-note" role="status"></p></section>
    <div id="pp-own">
      <section class="ac-sec pp-sheet" aria-labelledby="pp-sheet-h">
        <div class="pp-head"><p class="pp-org">AO17</p><h2 id="pp-sheet-h">Дағдылар паспорты</h2>
          <p class="pp-who"><b id="pp-print-name">AO17 оқушысы</b> · <span id="pp-date"></span></p></div>
        <div id="pp-summary"></div>
        <div id="pp-thin"></div>
        <div class="pp-grid" id="pp-skills"><p>Жүктелуде...</p></div>
        <p class="pp-foot">Деңгей оқушының браузеріндегі прогрестен есептелді; AO17 серверінде тексерілмеген. Ережесі: mustafa7677.github.io/CS50MUSS/academy/passport.html</p>
      </section>
      <section class="ac-sec pp-noprint" id="pp-rules"><h2>Деңгей қалай есептеледі</h2>
        <ul class="st-list">
          <li>Әр тексерілген дәлел ұпай береді: курстың қорытынды емтиханы не AO17 CS сынағы (кемінде 70%) - 8; CS Universe сабағы меңгерілді - 3; зертханадағы дағды меңгерілді - 3; академия сабағы аяқталды - 2; лекция тесті (кемінде 70%) - 2; тренажерде дағды «үйренуде» (кемінде 3 әрекет, дәлдік 60%-дан жоғары) - 1; толық дұрыс шешілген жаттығу - 1.</li>
          <li>Деңгейлер: 1 · Бастама - 1 ұпайдан; 2 · Негіз - 10 ұпайдан; 3 · Сенімді - 30 ұпайдан; 4 · Терең - 70 ұпайдан және сол дағды бойынша емтиханнан өту.</li>
          <li>Ұпай бермейді, бірақ көрсетіледі: «оқылды» белгісі, тапсырманың чек-тізімі (оқушы өзі белгілейді), өту шегіне жетпеген әрекеттер.</li>
          <li>Барлық дағды бойынша тексерілген дәлел 10-нан аз болса, паспорт «дерек аз» деп ескертеді.</li>
        </ul></section>
    </div>
    <section class="ac-sec" id="pp-shared" hidden></section>
  </main>
  <script type="application/json" id="passport-data">{data}</script>"""
    return "academy/passport.html", page(
        "academy/passport.html", "Дағдылар паспорты",
        "AO17 дағдылар паспорты: алгоритмдік ойлау, бағдарламалау, математика, AI, ағылшын тілі, технология және кәсіби дағдылар деңгейі, әрқайсысы тексерілген дәлелмен. Басып шығаруға және сілтемемен бөлісуге болады.",
        body, scripts=("assets/js/ao-tutor.js", "assets/js/ao-catalog.js", "assets/js/ao-acad.js", "assets/js/ao-passport.js"),
        styles=("assets/css/passport.css",))
