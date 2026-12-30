# © 2026 AO17 командасы. All Rights Reserved.
"""«Профиль» (profile.html): кабинеттің жоғарғы бөлімі - барлық жеке және жоба беттеріне бір жерден кіру.

Тізім қолмен жазылады; әр сілтеменің беті бар болуы тексеріледі. Беттегі сандар (статистика, жетістіктер, сертификаттар)
бұрынғыдай assets/js/cabinet.js пен profile.js-тен шығады, бұл блок оларды қайталамайды, тек бөлімдерге апарады.
Баптаулар батырмасы шапкадағы «Аа» панелін ашады (main.js initPrefs), «Пікір қалдыру» - футердегі сол форма (feedback.js).
Мектептер, серіктестер мен инвесторлар беттері екінші қатарда, жабық тізімде.

Осы блокпен бірге info_html() - assets/js/ao-wings-me.js оқитын шағын дерек: форматы бар әр сабақта қай қанаттар бар
(tools/academy/wingkit.py: дауысы дайын емес сабақта «Тыңдау» жоқ, сондықтан оның толық үйі - жеті қанат). «Менің оқуым»
(academy/study.html) да осыны қолданады.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
E = html.escape
if str(ROOT / "tools/academy") not in sys.path:
    sys.path.insert(0, str(ROOT / "tools/academy"))

# Жаңа оқушыға ұсынылатын бірінші сабақ: profile.html-дегі мәтін мен сілтеме осыған сай болуы тексеріледі
FIRST = ("business", "b01")

# (тақырып, [(href, атауы, түсіндірме)]); href "#..." - осы беттегі бөлім, "@prefs"/"@feedback" - батырма
GROUPS = [
    ("Менің жетістіктерім", [
        ("yurt.html", "Менің шаңырағым", "Оқығаның қазақ үйіне айналады"),
        ("#cabinet", "Сандар мен жетістіктер", "Серия, жетістік, рекордтар"),
        ("certificate.html", "Сертификаттар", "Курсты бітірген соң ашылады"),
        ("academy/passport.html", "Дағдылар паспорты", "Дәлелге негізделген деңгейлер"),
    ]),
    ("Оқушы және мұғалім", [
        ("login.html", "Кіру", "Оқушы не мұғалім ретінде"),
        ("student.html", "Оқушы кабинеті", "Мұғалім тапсырмалары мен мерзімдер"),
        ("teacher.html", "Мұғалім беті", "Сынып, тапсырма, журнал"),
        ("auyl.html", "Ауыл режимі", "Интернетсіз сынып: QR тапсырма мен нәтиже"),
    ]),
    ("Баптаулар", [
        ("@prefs", "Түс пен қаріп", "Күндізгі не түнгі режим, қаріп өлшемі"),
        ("#profile-h", "Прогресті көшіру", "Код, QR не файл арқылы"),
    ]),
    ("AO17 туралы", [
        ("about.html", "Жоба туралы", "AO17 не үшін жасалды"),
        ("team.html", "Команда", "Бізді кім жасайды"),
        ("alash.html", "Алаш тұлғалары", "Платформаның атауы кімнен"),
        ("@feedback", "Пікір қалдыру", "Қате не ұсыныс жаз"),
        ("copyright.html", "Авторлық құқық", "Лицензиялар мен рұқсаттар"),
    ]),
]
MORE = [("schools.html", "Мектептерге"), ("partners.html", "Серіктестер мен инвесторларға"),
        ("international.html", "AO17 in English"), ("metrics.html", "Ашық метрикалар")]


def validate():
    errs = []
    for _g, items in GROUPS:
        for href, *_ in items:
            if href[0] not in "#@" and not (ROOT / href).exists():
                errs.append(f"profile_hub: {href} жоқ")
    for href, _ in MORE:
        if not (ROOT / href).exists():
            errs.append(f"profile_hub: {href} жоқ")
    aid, lid = FIRST
    text = (ROOT / "profile.html").read_text(encoding="utf-8")
    start = re.search(r'<div class="me-start".*?</div>', text, re.S)
    name = _lesson_name(aid, lid)
    if not start or f"academy/{aid}/{lid}.html" not in start[0] or f"«{name}»" not in start[0]:
        errs.append(f"profile.html: «Менің академияларым» бірінші сабақты дұрыс көрсетпейді ({aid}/{lid}, «{name}»)")
    if lid not in wings().get(aid, {}):
        errs.append(f"profile_hub: {aid}/{lid} сабағында форматтар жоқ")
    return errs


def _lesson_name(aid, lid):
    import academies as AC
    S = next(S for S in AC.skill_academies() if S.ID == aid)
    return next(L["kk"] for L in S.CC.LESSONS if L["id"] == lid)


def wings():
    """{академия: {сабақ: "rfactsgk"}}: әр сабақта бар форматтар, wingkit.WINGS ретімен."""
    import wingkit as WK
    out = {}
    for aid in WK.ids():
        for lid, w in sorted(WK.load(aid).items()):
            au = WK.audio_of(aid, lid, w)
            out.setdefault(aid, {})[lid] = "".join(x[0] for x in WK.WINGS if x[0] != "a" or au["f"] or au["q"])
    return out


def info_html():
    return f'<script type="application/json" id="me-info">{json.dumps(wings(), separators=(",", ":"))}</script>'


def item(prefix, href, title, note):
    inner = f'<b>{E(title)}</b><span>{E(note)}</span>'
    if href == "@prefs":
        return f'<button type="button" class="ph-item ph-prefs" aria-haspopup="dialog">{inner}</button>'
    if href == "@feedback":
        return f'<a class="ph-item fb-open" href="#">{inner}</a>'
    return f'<a class="ph-item" href="{"" if href[0] == "#" else prefix}{E(href)}">{inner}</a>'


def hub_html(prefix=""):
    errs = validate()
    assert not errs, "\n".join(errs)
    groups = "\n".join(
        f'''      <section class="ph-g" aria-labelledby="ph-g{i}"><h2 id="ph-g{i}">{E(title)}</h2>
        <ul>{"".join(f"<li>{item(prefix, *x)}</li>" for x in items)}</ul>{'<p class="ph-off" id="ph-off" hidden></p>' if title == "Баптаулар" else ""}</section>'''
        for i, (title, items) in enumerate(GROUPS, 1))
    more = "".join(f'<li><a href="{prefix}{E(h)}">{E(t)}</a></li>' for h, t in MORE)
    return f"""<!-- build:profile-hub -->
      {info_html()}
      <nav class="ph" aria-label="Профиль бөлімдері">
{groups}
        <details class="ph-more"><summary>Мектептер, серіктестер, инвесторлар</summary><ul>{more}</ul></details>
      </nav>
      <!-- /build:profile-hub -->"""


if __name__ == "__main__":
    e = validate()
    print("\n".join(e) if e else f"profile_hub: OK, {sum(len(x) for _g, x in GROUPS)} бөлім, {len(MORE)} қосымша бет")
    raise SystemExit(1 if e else 0)
