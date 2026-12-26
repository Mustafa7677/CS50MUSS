# © 2026 AO17 командасы. All Rights Reserved.
"""«Профиль» (profile.html): кабинеттің жоғарғы бөлімі - барлық жеке және жоба беттеріне бір жерден кіру.

Тізім қолмен жазылады; әр сілтеменің беті бар болуы тексеріледі. Беттегі сандар (статистика, жетістіктер, сертификаттар)
бұрынғыдай assets/js/cabinet.js пен profile.js-тен шығады, бұл блок оларды қайталамайды, тек бөлімдерге апарады.
Баптаулар батырмасы шапкадағы «Аа» панелін ашады (main.js initPrefs), «Пікір қалдыру» - футердегі сол форма (feedback.js).
Мектептер, серіктестер мен инвесторлар беттері екінші қатарда, жабық тізімде.
"""
import html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
E = html.escape

# (тақырып, [(href, атауы, түсіндірме)]); href "#..." - осы беттегі бөлім, "@prefs"/"@feedback" - батырма
GROUPS = [
    ("Менің жетістіктерім", [
        ("yurt.html", "Менің шаңырағым", "Оқығаның қазақ үйіне айналады"),
        ("#cabinet", "Статистика мен жетістіктер", "Деңгей, серия, рекордтар"),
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
        ("#profile-h", "Прогресті көшіру", "QR арқылы басқа құрылғыға"),
    ]),
    ("AO17 туралы", [
        ("about.html", "Жоба туралы", "AO17 не үшін жасалды"),
        ("team.html", "Команда", "Бізді кім жасайды"),
        ("alash.html", "Алаш тұлғалары", "Платформаның атауы кімнен"),
        ("@feedback", "Пікір қалдыру", "Қате не ұсыныс жазыңыз"),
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
    return errs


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
      <nav class="ph" aria-label="Профиль бөлімдері">
{groups}
        <details class="ph-more"><summary>Мектептер, серіктестер, инвесторлар</summary><ul>{more}</ul></details>
      </nav>
      <!-- /build:profile-hub -->"""


if __name__ == "__main__":
    e = validate()
    print("\n".join(e) if e else f"profile_hub: OK, {sum(len(x) for _g, x in GROUPS)} бөлім, {len(MORE)} қосымша бет")
    raise SystemExit(1 if e else 0)
