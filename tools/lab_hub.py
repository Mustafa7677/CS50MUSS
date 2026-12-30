# © 2026 AO17 командасы. All Rights Reserved.
"""«Зертхана» беті (lab.html): AO17-нің интерактив құралдары бір орталықта, санаттар бойынша.

Тізім мұнда қолмен жазылады, ал әр құралдың сипаттамасы сол беттің өз <meta name="description"> жолынан алынады
(бет өзгерсе, сипаттама да өзгереді; ойдан қосылған мәтін жоқ). Әр сілтеменің беті бар болуы тексеріледі.
Академия ішіндегі зертханалар өз академиясынан да ашылады: бұл бет тек ортақ кіру нүктесі.
"""
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools/academy"))
import registry as RG   # noqa: E402 - «кіру керек» белгісі: ережесі gate.page_rule, көрінісі каталогтағыдай
E = html.escape

# (санат кілті, атауы, түсі, [(бет, атауы), ...])
LAB = [
    ("d3", "3D және 8D зертханалар", "#7cc4ff", [
        ("academy/3d/index.html", "3D зертханалар"),
        ("academy/waves/index.html", "8D: толқын мен дыбыс"),
        ("academy/se/index.html", "8D: бағдарламалық инженерия"),
        ("academy/is/index.html", "8D: ақпараттық жүйелер"),
    ]),
    ("code", "Код жазу", "#ffd36b", [
        ("playground.html", "Сынақ алаңы: код редакторы"),
        ("robot.html", "Робот полигоны"),
        ("academy/bota.html", "Бота әлемі"),
        ("academy/oyu.html", "Ою студиясы"),
        ("academy/xray.html", "Code X-RAY"),
        ("debug.html", "Қатені тап"),
    ]),
    ("viz", "Визуализация және модельдер", "#5eead4", [
        ("viz.html", "Визуализациялар"),
        ("academy/models.html", "Интерактивті модельдер"),
        ("academy/labs/index.html", "CS Universe зертханалары"),
        ("academy/lab.html", "Логика зертханасы"),
        ("academy/morph.html", "MORPH: математика пішінде"),
        ("academy/journey.html", "Бір басудың саяхаты"),
    ]),
    ("proj", "Детектив, жобалар және есептер", "#f9a8d4", [
        ("detective.html", "SQL детектив"),
        ("flask.html", "Flask зертханасы"),
        ("projects.html", "Жобалар шеберханасы"),
        ("academy/problems.html", "Есептер залы"),
    ]),
    ("sim", "Кәсіби симуляторлар", "#c4b5fd", [
        ("academy/world/index.html", "World Simulator"),
        ("academy/bank/index.html", "Build a Bank"),
        ("academy/examlab/index.html", "University Exam Lab"),
    ]),
    ("games", "Ойындар", "#fdba74", [
        ("games.html", "Ойындар мен детективтер"),
    ]),
]

DESC = re.compile(r'<meta name="description" content="([^"]*)">')


def describe(page):
    """Беттің өз сипаттамасы: бірінші сөйлемі, 150 таңбадан аспайды (сөздің ортасынан кесілмейді)."""
    s = (ROOT / page).read_text(encoding="utf-8")
    m = DESC.search(s)
    d = html.unescape(m.group(1)).strip() if m else ""
    first = re.split(r"(?<=[.!?])\s", d, maxsplit=1)[0]
    if len(first) > 150:
        first = first[:150].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    # «N тест сұрағы» - сол академияның ішкі саны; сайттың жалпы сандарымен (site_stats) шатаспасын, хабта көрсетпейміз
    return re.sub(r",?\s*\d+ тест сұрағы", "", first)


def validate():
    errs, seen = [], set()
    for key, name, _c, items in LAB:
        if not items:
            errs.append(f"lab_hub: «{name}» санаты бос")
        for page, title in items:
            if page in seen:
                errs.append(f"lab_hub: {page} екі рет")
            seen.add(page)
            if not (ROOT / page).exists():
                errs.append(f"lab_hub: бет жоқ: {page}")
            elif not describe(page):
                errs.append(f"lab_hub: {page} бетінде сипаттама жоқ")
    return errs


def hub_html(prefix=""):
    errs = validate()
    assert not errs, "\n".join(errs)
    n = sum(len(items) for *_x, items in LAB)
    chips = "".join(f'<a class="lh-chip" href="#lh-{k}" style="--a:{c}">{E(name)}</a>' for k, name, c, _i in LAB)
    secs = []
    for k, name, c, items in LAB:
        cards = "\n".join(f'''          <a class="lh-card" href="{prefix}{E(page)}" style="--a:{c}">
            <span class="lh-name">{E(title)}</span>
            <span class="lh-desc">{E(describe(page))}</span>{RG.lock_html("acat-lock") if RG.AC.gated(page) else ""}
          </a>''' for page, title in items)
        secs.append(f'''      <section class="lh-sec" id="lh-{k}" aria-labelledby="lh-{k}-h">
        <h2 id="lh-{k}-h" style="--a:{c}">{E(name)} <span class="lh-n">{len(items)}</span></h2>
        <div class="lh-grid">
{cards}
        </div>
      </section>''')
    return f'''<!-- build:lab-hub -->
      <nav class="lh-chips" aria-label="Зертхана санаттары">{chips}</nav>
      <p class="lh-count"><b>{n}</b> құрал, <b>{len(LAB)}</b> санат</p>
{chr(10).join(secs)}
      <!-- /build:lab-hub -->'''


if __name__ == "__main__":
    e = validate()
    print("\n".join(e) or f"lab_hub: OK, {sum(len(i) for *_x, i in LAB)} құрал")
