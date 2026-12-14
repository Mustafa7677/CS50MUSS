# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 8D университетінің (SE және IS курстары) ортақ бөлігі: академия бетінің қосымша блоктары және мазмұнды тексеру.

Курстың спецификациясы - uni_se.py, uni_is.py; мазмұны - uni_se_content.py, uni_is_content.py; студия - assets/js/uni8d.js
және курстың өз файлы (uni8d-se.js, uni8d-is.js). 8D мұнда - оқудың сегіз өлшемі: оқиға, болжам, 3D көру, рөлдік диалог,
формула, код, бейімделетін есептер, түсіндіру мен аралықты қайталау.
"""
import html
import json
import re

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
BAD = ("<script", "<iframe", "<img", "Ұстаз", "INSIDE TECH")


def extra_html(CC, pre, honest, deeper):
    rows = "".join(f"<tr><th scope=\"row\">{E(d)}</th><td>{E(n)}</td><td>{E(t)}</td></tr>" for d, n, t in CC.DIMS)
    titles = json.dumps({L["id"]: L["kk"] for L in CC.LESSONS}, ensure_ascii=False).replace("</", "<\\/")
    links = ", ".join(f'<a href="{pre}{h}">{E(t)}</a>' for h, t in deeper)
    return f"""      <section class="acx-more w8-what" id="what8d" aria-labelledby="h-what8d"><h2 id="h-what8d">Университеттік 8D курс деген не?</h2>
        <p class="acx-gi">Әр сабақ екі бөліктен тұрады. Біріншісі - терең дәріс: ұғым, кодпен талдау, жиі қателер және шешімі жасырын есептер жинағы,
        CS50-дегідей. Екіншісі - 8D студиясы: сол ұғымды сегіз түрлі жолмен ұстайсың, ал 3D сахнаны өзің айналдырып, модельді жүгірткімен басқарасың.</p>
        <div class="w8-tw"><table class="mk-tab w8-dims"><caption>Әр сабақтың сегіз өлшемі</caption><thead><tr><th scope="col">Өлшем</th><th scope="col">Атауы</th><th scope="col">Не береді</th></tr></thead><tbody>{rows}</tbody></table></div>
      </section>
      <section class="acx-more" id="map8d" aria-labelledby="h-map8d"><h2 id="h-map8d">Сенің 8D картаң</h2>
        <p class="acx-gi">Әр сабақтың сегіз бұрышы: орындалған өлшем жанады. Сабақты басып, қалғанын жалғастыр.</p>
        <div class="mk-app" data-tool="map8d"><p class="mk-nojs">Карта JavaScript қосулы болғанда көрінеді.</p></div>
      </section>
      <section class="acx-more" id="review" aria-labelledby="h-review"><h2 id="h-review">8D жады: бүгінгі қайталау</h2>
        <p class="acx-gi">Сабақтың 8D өлшемінде түсіндірме жазсаң, ұғым осында түседі. Дұрыс жауап картаны келесі қорапқа көшіреді: қайталау арасы 1, 3, 7, 14, 30 күнге дейін өседі.
        Қате жауап картаны бірінші қорапқа қайтарады. Есептің сандары әр жолы жаңа.</p>
        <div class="mk-app" data-tool="review"><p class="mk-nojs">Қайталау JavaScript қосулы болғанда жұмыс істейді.</p></div>
      </section>
      <section class="acx-more w8-honest" aria-labelledby="h-honest"><h2 id="h-honest">Адал шекара</h2>
        <p class="acx-gi">{E(honest)} 3D сахна - оқу моделі, ол браузердің өзінде сызылады, сыртқы кітапхана жүктемейді. Жазбаларың тек осы құрылғыда сақталады,
        ешқайда жіберілмейді. Курс университеттің ресми бағдарламасын алмастырмайды, бірақ оның өзегін тереңдетіп береді.</p>
        <p class="acx-gi">Тақырыпты тереңдету: {links}.</p></section>
  <script type="application/json" id="u8-titles">{titles}</script>"""


def validate(name, CC, TOOLS, SA, SPEC):
    errs = SA.validate(SPEC)
    if set(CC.STUDIO) != set(TOOLS):
        errs.append(f"{name}: 8D студиясының дерегі әр құралға керек")
    for t, d in CC.STUDIO.items():
        miss = [k for k in ("story", "predict", "goal", "see", "role", "real", "teach", "terms") if not d.get(k)]
        if miss:
            errs.append(f"{name} {t}: өрістер жоқ {miss}")
            continue
        p, r = d["predict"], d["role"]
        if not (0 <= p["ok"] < len(p["opts"])) or len(p["opts"]) < 3 or not p["why"]:
            errs.append(f"{name} {t}: болжам қате")
        if not r.get("who") or not r.get("say") or len(r["opts"]) < 3 or not (0 <= r["ok"] < len(r["opts"])) or len(r.get("fb", [])) != len(r["opts"]):
            errs.append(f"{name} {t}: рөлдік диалог қате (кемінде 3 жауап, әрқайсысына кері байланыс)")
        if len(d["terms"]) < 4 or any(len(x) < 2 for x in d["terms"]):
            errs.append(f"{name} {t}: 8D-да кемінде 4 термин керек")
        if any(x in d["story"] for x in BAD) or d["story"].count("<p>") != d["story"].count("</p>"):
            errs.append(f"{name} {t}: оқиғаның HTML-і тексеруден өтпеді")
    oks = [d["role"]["ok"] for d in CC.STUDIO.values()] + [d["predict"]["ok"] for d in CC.STUDIO.values()]
    if len(set(oks)) < 2:
        errs.append(f"{name}: дұрыс жауаптың орны әрқашан бірдей болмауы керек")
    if len(CC.DIMS) != 8:
        errs.append(f"{name}: сегіз өлшем керек")
    for L in CC.LESSONS:
        allh = "".join(b for _, b in L["body"])
        if "<pre" not in allh:
            errs.append(f"{name} {L['id']}: терең дәрісте кемінде бір код блогы керек")
        if allh.count("<details>") < 3 or allh.count("<details>") != allh.count("</details>"):
            errs.append(f"{name} {L['id']}: есептер жинағында шешімі жасырын кемінде 3 есеп керек")
        if not any(h == "Жиі қателер" for h, _ in L["body"]):
            errs.append(f"{name} {L['id']}: «Жиі қателер» бөлімі керек")
        if re.search(r"<pre><code[^>]*>[^<]*<(?!/code>)", allh):
            errs.append(f"{name} {L['id']}: код блогында экрандалмаған < бар")
    return errs
