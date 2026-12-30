# © 2026 AO17 командасы. All Rights Reserved.
"""Академия фильмдерінің жинағы (kit): фильмі жоқ әр академияға өз фильмі.

Әр фильм - бес сахна: 1) ашылу бейнесі, 2) пәннің басты идеясы, 3) академияның өз құралы не тәсілі, 4) маршрут
(академияның өз дерегінен: кезең, сабақ, тест саны), 5) финал (академияға кіру). Сахнаның сызбасы мен мәтіні
tools/film_tech.py, tools/film_skill.py, tools/film_pro.py, tools/academy/film_more.py ішінде, бұл файл оларды film/src/academy-kit.html үлгісіне
жинайды. Қозғалыс деректі: әр SVG элементі data-a атрибутында өз әрекетін жазады (film/src/kit.js).

Тізілім (FILMS) жеңіл: академия беттері (tools/academy_build.py) фильмнің атауы мен ұзақтығын осыдан алады.
Жинау: python3 tools/make_film.py (академия фильмдерімен бірге).
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = 1.6                      # көрші сахналардың қабаттасуы (film/src/engine.js)
DUR = (7.5, 8, 8.5, 8.5, 9)  # әдепкі ұзақтық: 41,5 - 4 × 1,6 = 35,1 секунд

# (академия, топ, фильмнің атауы, тілі). Топ: tech - технология, skill - дағды, pro - кәсіби IT, exam - емтихан,
# future - болашақ академиялары, market - нарық, eightd - 8D академиялары.
FILMS = [
    ("ai", "tech", "Мысалдан ережеге", "kk"),
    ("software", "tech", "Сұраныстан шешімге", "kk"),
    ("security", "tech", "Шифрдан қалқанға", "kk"),
    ("data", "tech", "Кесте сөйлейді", "kk"),
    ("cloud", "tech", "Керуен жолы", "kk"),
    ("gamedev", "tech", "Секундына алпыс рет", "kk"),
    ("engineering", "tech", "Датчиктен моторға", "kk"),
    ("career", "skill", "Жолың болсын", "kk"),
    ("business", "skill", "Идеядан іске", "kk"),
    ("global", "skill", "Әлем ояу", "kk"),
    ("design", "skill", "Оюдан интерфейске", "kk"),
    ("research", "skill", "Сұрақтан дәлелге", "kk"),
    ("finance", "skill", "Қыстың қамы", "kk"),
    ("ailit", "skill", "Сенбе, тексер", "kk"),
    ("automation", "pro", "Тар жерді тап", "kk"),
    ("mobile", "pro", "Тізбек үзілмесін", "kk"),
    ("qa", "pro", "Шекарадан ізде", "kk"),
    ("examlab", "exam", "Екі емтиханның айырмасы", "kk"),
    ("codeexam", "exam", "Think Like the Machine", "en"),
    ("session", "exam", "Соңғы түнге қалдырма", "kk"),
    ("world", "future", "Шешім сенікі", "kk"),
    ("agi", "future", "Тұмандағы еңіс", "kk"),
    ("robotics", "future", "Өз орнын іздеген робот", "kk"),
    ("quantum", "future", "Тыңдаған із қалдырады", "kk"),
    ("future", "future", "Айдынның жиырма жылы", "kk"),
    ("trading", "market", "Алдымен тәуекел", "kk"),
    ("stocks", "market", "Наубайхананың бір үзімі", "kk"),
    ("waves", "eightd", "Соғу тынғанша", "kk"),
    ("se", "eightd", "Жиырма қадам", "kk"),
    ("is", "eightd", "Дүйсенбі таңғы кезек", "kk"),
]
BY_ID = {f[0]: f for f in FILMS}
GROUP_KK = {"tech": "Технология академиялары", "skill": "Дағды академиялары", "pro": "Кәсіби IT академиялары", "exam": "Емтихан академиялары",
            "future": "Болашақ академиялары", "market": "Нарық академиялары", "eightd": "8D академиялары"}


# Афишадағы кадр (tools/make_film_stills.py): әр фильмнің ең көрнекі сахнасы.
STILL = {"ai": 0, "software": 1, "security": 0, "data": 1, "cloud": 2, "gamedev": 2, "engineering": 1,
         "career": 0, "business": 1, "global": 0, "design": 1, "research": 1, "finance": 1,
         "automation": 1, "mobile": 1, "qa": 1, "examlab": 1, "codeexam": 1,
         "ailit": 2, "session": 0, "world": 1, "agi": 0, "robotics": 2, "quantum": 0, "future": 1, "trading": 2, "stocks": 0, "waves": 0, "se": 2, "is": 0}
POSTERS_BEGIN, POSTERS_END = "<!-- academy-films:begin (tools/film_kit.py) -->", "<!-- academy-films:end -->"


def page_of(aid):
    return f"academy/{aid}/index.html"


def seconds(dur=DUR):
    return round(sum(dur) - T * (len(dur) - 1))


def link_html(aid, pre, dur=DUR):
    """Академия бетіндегі фильм сілтемесі (a.ac-film): атауы мен ұзақтығы."""
    _, _, title, lang = BY_ID[aid]
    n = seconds(dur)
    if lang == "en":
        return f'<p><a class="ac-film" href="{pre}film/{aid}/">Film: “{html.escape(title)}”, {n} seconds</a></p>'
    return f'<p><a class="ac-film" href="{pre}film/{aid}/">Фильм: «{html.escape(title)}», {n} секунд</a></p>'


# ---------------------------------------------------------------- SVG көмекшілері (сахна файлдары қолданады)
def esc(s):
    return html.escape(str(s), quote=True)


def _a(a, extra):
    return (f' data-a="{a}"' if a else "") + (extra or "")


def T_(x, y, s, cls="k-t", anchor="start", a=None, extra=""):
    an = "" if anchor == "start" else f' text-anchor="{anchor}"'
    return f'<text class="{cls}" x="{x:g}" y="{y:g}"{an}{_a(a, extra)}>{esc(s)}</text>'


def TL(x, y, lines, cls="k-t", lh=32, anchor="start", a=None, extra=""):
    """Бірнеше жолды мәтін: бір <text>, әр жол <tspan>."""
    an = "" if anchor == "start" else f' text-anchor="{anchor}"'
    sp = "".join(f'<tspan x="{x:g}" dy="{0 if i == 0 else lh}">{esc(s)}</tspan>' for i, s in enumerate(lines))
    return f'<text class="{cls}" x="{x:g}" y="{y:g}"{an}{_a(a, extra)}>{sp}</text>'


def R(x, y, w, h, cls="k-box", rx=10, a=None, extra=""):
    return f'<rect class="{cls}" x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{rx:g}"{_a(a, extra)}/>'


def C(cx, cy, r, cls="k-dot", a=None, extra=""):
    return f'<circle class="{cls}" cx="{cx:g}" cy="{cy:g}" r="{r:g}"{_a(a, extra)}/>'


def P(d, cls="k-ln", a=None, extra=""):
    return f'<path class="{cls}" d="{d}"{_a(a, extra)}/>'


def L(x1, y1, x2, y2, cls="k-ln", a=None, extra=""):
    return f'<line class="{cls}" x1="{x1:g}" y1="{y1:g}" x2="{x2:g}" y2="{y2:g}"{_a(a, extra)}/>'


def G(inner, a=None, cls=None, tr=None, extra=""):
    c = f' class="{cls}"' if cls else ""
    t = f' transform="{tr}"' if tr else ""
    return f'<g{c}{t}{_a(a, extra)}>{inner}</g>'


def arrow(x1, y1, x2, y2, cls="k-ln", a=None, head=12):
    """Тілсызық: сызық және ұшы (бір path, сондықтан draw әрекеті бүтін сызады)."""
    import math
    ang = math.atan2(y2 - y1, x2 - x1)
    hx1, hy1 = x2 - head * math.cos(ang - .45), y2 - head * math.sin(ang - .45)
    hx2, hy2 = x2 - head * math.cos(ang + .45), y2 - head * math.sin(ang + .45)
    return P(f"M{x1:g} {y1:g}L{x2:g} {y2:g}M{hx1:.1f} {hy1:.1f}L{x2:g} {y2:g}L{hx2:.1f} {hy2:.1f}", cls, a)


def wrap(s, n):
    """Мәтінді n таңбадан аспайтын жолдарға бөледі (сөз бойынша)."""
    out, cur = [], ""
    for w in s.split():
        if cur and len(cur) + 1 + len(w) > n:
            out.append(cur)
            cur = w
        else:
            cur = f"{cur} {w}".strip()
    return out + ([cur] if cur else [])


def glow(gid, color, a1=.9):
    return f'<radialGradient id="{gid}"><stop offset="0" stop-color="{color}" stop-opacity="{a1}"/><stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient>'


FOCUS = " data-focus"


# ---------------------------------------------------------------- маршрут сахнасы (академияның өз дерегінен)
def route_art(stops, style="road", goal=None):
    """stops: [(атауы, түсініктеме)], 3-5 аялдама. goal: соңғы ту (атауы, түсініктеме) - академияның нәтижесі.
    road - иректелген жол, жолаушы нүкте аялдамалардан өтеді; steps - көтерілген баспалдақ."""
    n = len(stops) + (1 if goal else 0)
    out = []
    if style == "steps":
        w = 860 / n
        for i, (name, sub) in enumerate(stops + ([goal] if goal else [])):
            x, h = 70 + i * w, 120 + i * (300 / max(1, n - 1))
            y = 500 - h
            last = i == n - 1
            t0 = .08 + i * (.62 / n)
            out.append(R(x, y, w - 14, h, "k-box", 6, a=f"grow {t0:.2f} {t0 + .14:.2f} .02; lit {t0 + .1:.2f}", extra=' style="transform-origin:50% 100%"'))
            ls = wrap(name, 13 if w < 200 else 16)
            out.append(TL(x + 16, y + 40, ls, "k-tb" if not last else "k-ta", 32, a=f"in {t0 + .08:.2f} {t0 + .18:.2f}", extra=FOCUS if last else ""))
            out.append(TL(x + 16, y + 44 + 32 * len(ls), wrap(sub, 17 if w < 200 else 21), "k-ts", 24, a=f"in {t0 + .12:.2f} {t0 + .22:.2f}"))
        return "".join(out)
    # road: аялдамалар солдан оңға көтеріледі, жол олардың арасынан тегіс өтеді
    pts = []
    for i in range(n):
        x = 90 + i * (820 / max(1, n - 1))
        y = 450 - i * (220 / max(1, n - 1)) + (30 if i % 2 else -10) * (0 if i in (0, n - 1) else 1)
        pts.append((x, y))
    d = f"M{pts[0][0] - 60:g} {pts[0][1] + 40:g} C{pts[0][0] - 20:g} {pts[0][1] + 10:g} {pts[0][0] - 30:g} {pts[0][1]:g} {pts[0][0]:g} {pts[0][1]:g}"
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dx = (x1 - x0) * .45
        d += f" C{x0 + dx:.1f} {y0:g} {x1 - dx:.1f} {y1:g} {x1:g} {y1:g}"
    out.append(P(d, "k-thin", extra=' style="stroke-width:26;stroke:rgb(232 220 194 / .06)"'))
    out.append(P(d, "k-dash", a="draw .02 .7", extra=' id="k-road"'))
    for i, (x, y) in enumerate(pts):
        name, sub = (stops + ([goal] if goal else []))[i]
        last = bool(goal) and i == n - 1
        t0 = .1 + i * (.6 / max(1, n - 1)) * .95
        if last:   # нәтиже: ту
            out.append(P(f"M{x:g} {y:g}V{y - 92:g}", "k-ln", a=f"draw {t0:.2f} {t0 + .08:.2f}"))
            out.append(P(f"M{x:g} {y - 92:g}h58l-14 18l14 18h-58z", "k-gbox", a=f"in {t0 + .06:.2f} {t0 + .14:.2f}; grow {t0 + .06:.2f} {t0 + .16:.2f} .2", extra=' style="transform-origin:0 50%"'))
        out.append(C(x, y, 30, "k-halo", a=f"in {t0:.2f} {t0 + .1:.2f}"))
        out.append(C(x, y, 11, "k-dot", a=f"lit {t0:.2f}", extra=FOCUS if i == n - 1 else ""))
        ls, ss = wrap(name, 15), wrap(sub, 22)
        if last or i % 2 == 0:   # мәтін нүктенің (не тудың) үстінде: соңғы жолы нүктеден 36 px жоғары
            bottom = (y - 124) if last else (y - 36)
            s0 = bottom - 23 * (len(ss) - 1)
            n0 = s0 - 28 - 30 * (len(ls) - 1)
        else:                     # астында
            n0 = y + 54
            s0 = n0 + 30 * (len(ls) - 1) + 28
        anchor = "start" if i == 0 else ("end" if i == n - 1 and not last else ("start" if last else "middle"))
        ax = x - 24 if i == 0 else (x + 34 if (i == n - 1 and not last) else (x - 4 if last else x))
        if last:
            anchor, ax = "end", x + 58
        out.append(TL(ax, n0, ls, "k-tb" if not last else "k-ta", 30, anchor, a=f"in {t0:.2f} {t0 + .1:.2f}"))
        out.append(TL(ax, s0, ss, "k-ts", 23, anchor, a=f"in {t0 + .04:.2f} {t0 + .14:.2f}"))
    out.append(C(0, 0, 9, "k-gold", a="along .02 .78 k-road", extra=' style="filter:drop-shadow(0 0 8px #f6e2b0)"'))
    return "".join(out)


# ---------------------------------------------------------------- түстер
def _hex(c):
    c = c.lstrip("#")
    return [int(c[i:i + 2], 16) for i in (0, 2, 4)]


def mix(c1, c2, k):
    """c1-дің k үлесі + c2-нің (1 - k) үлесі."""
    a, b = _hex(c1), _hex(c2)
    return "#" + "".join(f"{round(x * k + y * (1 - k)):02x}" for x, y in zip(a, b))


# ---------------------------------------------------------------- жинау
I18N = {
    "kk": {"go": "Академияға кіру", "more": "Басқа фильмдер:", "home_film": "«Шақыру»", "stage": "фильмі", "src_fin": "AO17 академиясы"},
    "en": {"go": "Enter the academy", "more": "Other films:", "home_film": "The Call (1917)", "stage": "film", "src_fin": "An AO17 academy"},
}
ENGINE_EN = {"play": "Play", "pause": "Pause", "sndOn": "Sound: on", "sndOff": "Sound: off", "stillHint": "Change chapters with the timeline or the ← → keys"}
SHORT = {   # «Басқа фильмдер» тізіміндегі қысқа атау
    "ai": "Жасанды интеллект", "software": "Бағдарламалық инженерия", "security": "Киберқауіпсіздік", "data": "Деректер", "cloud": "Бұлт және DevOps",
    "gamedev": "Ойын әзірлеу", "engineering": "Инженерия", "career": "Мансап", "business": "Бизнес мектебі", "global": "Әлемдік нарық",
    "design": "Дизайн", "research": "Ғылыми зерттеу", "finance": "Қаржылық сауаттылық", "automation": "AI және автоматтандыру",
    "mobile": "Мобильді қосымша", "qa": "QA және тест", "examlab": "Exam Lab", "codeexam": "Code Exam",
    "ailit": "ЖИ сауаттылығы", "session": "Сессия", "world": "World Simulator", "agi": "AI Research", "robotics": "Робототехника",
    "quantum": "Кванттық есептеу", "future": "Future Systems", "trading": "Трейдинг", "stocks": "Акциялар", "waves": "Толқын мен дыбыс",
    "se": "8D университеті: SE", "is": "8D университеті: IS", "math": "Математика",
    "cs": "CS Universe", "ielts": "IELTS", "sat": "Digital SAT", "code": "Бағдарламалау",
}


def _more(aid, lang):
    """Финалдағы «Басқа фильмдер»: өз тобындағы келесі үшеуі және «Шақыру»."""
    if aid == "examlab":
        others = ["codeexam", "cs", "sat"]
    elif aid == "codeexam":
        others = ["examlab", "code", "cs"]
    elif aid == "session":
        others = ["examlab", "math", "code"]
    else:
        grp = [f[0] for f in FILMS if f[1] == BY_ID[aid][1]]
        k = grp.index(aid)
        others = [grp[(k + j) % len(grp)] for j in range(1, min(4, len(grp)))]
        if len(others) < 3:
            others += [o for o in {"market": ["finance", "business"], "eightd": ["engineering"]}.get(BY_ID[aid][1], ["ai", "career"]) if o not in others][:3 - len(others)]
    L_ = I18N[lang]
    names = {"code": "Programming", "cs": "CS Universe", "examlab": "Exam Lab"} if lang == "en" else {}
    links = " ".join(f'<a href="../{o}/">{esc(names.get(o, SHORT[o]))}</a>' for o in others)   # бос орын: тар экранда жол сілтемелер арасында бөлінеді
    return f'<p class="more">{L_["more"]} {links} <a href="../">{L_["home_film"]}</a></p>'


def prose(s):
    """Мәтін: «500 000» сияқты сан жолдың соңында екіге бөлінбейді (бос орны үзілмейді)."""
    return esc(re.sub(r"(?<=\d) (?=\d{3}(?!\d))", "\u00a0", str(s)))


def scene_html(i, sc, last, colors, lang):
    a1, a2 = colors
    if i == 0:
        bg1, bg2 = mix(a2, "#21170e", .16), "#0a0705"
    else:
        bg1, bg2 = mix(a2, "#0b0806", (.24, .2, .28)[(i - 1) % 3]), mix(a2, "#050403", .06)
    if last:
        return (f'  <section class="sc fin" id="f{i}" data-title="{esc(sc["title"])}" data-src="{esc(sc["src"])}" data-cam="1.05 1 0 0 0 0" style="--fin-bg:{mix(a2, "#0b0806", .36)}">\n'
                f'    <div class="cam">\n      <div class="lyr emb" data-depth="0.2" aria-hidden="true"><svg viewBox="0 0 600 600">{sc["emblem"]}</svg></div>\n'
                f'      <div class="lyr hd" data-depth="0.8">\n        <p class="kicker">{esc(sc["kicker"])}</p>\n'
                f'        <h1 class="h-l{" lg" if len(sc["name"]) > 26 else ""}">{esc(sc["name"])}</h1>\n        <p class="lead">{prose(sc["lead"])}</p>\n'
                f'        <nav class="cta" aria-label="{"Next" if lang == "en" else "Әрі қарай"}"><a class="go" href="{sc["go"]}">{I18N[lang]["go"]}</a><a href="{sc["second"][1]}">{esc(sc["second"][0])}</a></nav>\n'
                f'        {sc["more"]}\n      </div>\n    </div>\n  </section>\n')
    assert "data-focus" in sc["art"], f'{sc["title"]}: сахнада data-focus жоқ (келесі сахна осы нүктеден ашылады)'
    kick = f'<p class="kicker">{esc(sc["kicker"])}</p>' if sc.get("kicker") else ""
    return (f'  <section class="sc lay-{sc.get("lay", "r")}" id="f{i}" data-title="{esc(sc["title"])}" data-src="{esc(sc["src"])}" data-cam="{sc.get("cam", "1 1.06 0 0 0 0")}" style="--bg1:{bg1};--bg2:{bg2}">\n'
            f'    <div class="cam">\n      <div class="lyr art svgw" data-depth="0.5"><svg viewBox="0 0 1000 560" aria-hidden="true">{sc["art"]}</svg></div>\n'
            f'      <div class="lyr txt" data-depth="1">{kick}<h2 class="h-m">{prose(sc["h"])}</h2><p class="lead">{prose(sc["lead"])}</p></div>\n'
            f'    </div>\n  </section>\n')


# Барлық kit фильміне ортақ қосымша (film/src/kit.css үстіне). Тақырыптың соңғы сөзі жалғыз қалмайды; аласа экранда (көлденең
# телефон, 200% масштаб) мәтін «Өткізу» мен шкаланың арасына сыяды, маршрут та сызба мен мәтін қатар тұратын түрге көшеді.
FIT_CSS = """
.h-m, .h-l { text-wrap: balance; }
.txt .lead, .fin .lead { text-wrap: pretty; }
@media (max-height: 500px) and (orientation: landscape) {
  html .art, html .lay-c .art { left: 68%; top: 44%; width: min(56vw, 104vh); }
  html .lay-l .art { left: 32%; }
  html .txt, html .lay-c .txt { left: max(18px, 3%); bottom: 96px; width: 35%; --cx: 0px; text-align: left; }
  html .lay-l .txt { left: auto; right: max(18px, 3%); }
  .txt .h-m { font-size: clamp(19px, 2.8vw, 25px); }
  .txt .lead, .fin .hd .lead { font-size: 14px; line-height: 1.42; margin-top: 8px; }
  .txt .kicker { font-size: 13px; margin: 0 0 6px; }
  .cap { min-height: 0; }
  .hint { top: 26px; }
  .fin .hd { top: 41%; }
  .fin .hd .h-l, .fin .hd .h-l.lg { font-size: clamp(24px, 4vw, 34px); }
  .fin .hd .kicker { margin: 0 0 6px; }
  .cta { margin-top: 14px; }
  .more { margin-top: 10px; }
}
"""
# JavaScript жоқ болса: сахналар бірінен кейін бірі тұратын кәдімгі бет, сызбасы дайын күйінде, академияға сілтеме ашық.
NOSCRIPT = """<noscript><style>
html, body { height: auto; overflow: visible; }
body { touch-action: auto; }
#ui, .hint, .skipb, #dust, #grain, #flash, .letterbox, .fin .emb, .art [data-a*="out "], .art [data-a*="along"] { display: none !important; }
.top { position: static; padding-bottom: 14px; }
#stage { position: static; overflow: visible; contain: none; }
.sc { position: static; visibility: visible; contain: none; padding: 36px 5vw; }
html .cam, html .sc .lyr { position: static; width: auto; max-width: 760px; margin: 0 auto; translate: none; text-align: left; }
html .sc .art { margin-bottom: 22px; }
html .fin .hd { text-align: center; }
</style></noscript>
"""


def build(film, chrome_top, chrome_ui, home):
    """film: tools/film_*.py-дағы сипаттама. home: басты беттің академиялары {href: (атау, ағылшынша атау, --a, --a2)}."""
    import make_academy_posters as MAP
    aid, grp, title, lang = BY_ID[film["id"]]
    if page_of(aid) in home:
        name, en, a1, a2 = home[page_of(aid)]
    else:   # басты бетте карточкасы жоқ академия (Exam Lab): атауы мен түсі сипаттамада
        name = film.get("name") or film["kk"]
        en, (a1, a2) = film.get("en", name), film["colors"]
    name = film.get("name") or (en if lang == "en" else name)   # басты беттің карточкасында атау мен ағылшынша жол кейде орын ауыстырады
    dur = film.get("dur", DUR)
    scenes = film["scenes"]
    assert len(scenes) == 4, f"{aid}: төрт сахна және финал керек"
    fin = dict(film["fin"], title=film["fin"].get("title", name), src=f'{I18N[lang]["src_fin"]} · {film["fin"]["src"]}',
               kicker=f"AO17 · {title}", name=name, go=f"../../{page_of(aid)}", emblem=MAP.EMBLEM[aid](), more=_more(aid, lang))
    body = "".join(scene_html(i, s, False, (a1, a2), lang) for i, s in enumerate(scenes)) + scene_html(4, fin, True, (a1, a2), lang)
    src = (ROOT / "film/src/academy-kit.html").read_text(encoding="utf8")
    base = (ROOT / "film/src/base.css").read_text(encoding="utf8") + (ROOT / "film/src/academy.css").read_text(encoding="utf8")
    cfg = {"lang": lang, "dur": list(dur), "drone": film.get("drone", [55, 82.4, 110])}
    cfg["i18n"] = ENGINE_EN if lang == "en" else {"stillHint": "Тарауды шкаладан не ← → пернелерімен ауыстыр"}   # сайт оқушымен «сен» деп сөйлеседі
    stage_label = f"{title}: {name} {I18N[lang]['stage']}" if lang == "en" else f"«{title}»: {name} фильмі"
    rep = {
        "{{LANG}}": lang, "{{TITLE}}": esc(f"{title}: {name} - AO17"), "{{DESC}}": esc(film["desc"]), "{{STAGE_LABEL}}": esc(stage_label),
        "/*{{BASE}}*/": base, "/*{{KIT_CSS}}*/": (ROOT / "film/src/kit.css").read_text(encoding="utf8"),
        "/*{{FILM_CSS}}*/": f":root {{ --ac: {a1}; --ac2: {a2}; }}\n" + film.get("css", "") + FIT_CSS,
        "<!--{{CHROME_TOP}}-->": chrome_top(lang), "<!--{{SCENES}}-->": body, "<!--{{CHROME_UI}}-->": chrome_ui(lang),
        "{{CFG}}": json.dumps(cfg, ensure_ascii=False).replace("<", "\\u003c"),
        "/*{{ENGINE}}*/": (ROOT / "film/src/engine.js").read_text(encoding="utf8"), "/*{{KIT}}*/": (ROOT / "film/src/kit.js").read_text(encoding="utf8"),
    }
    for k, v in rep.items():
        assert k in src, f"{aid}: үлгіде {k} жоқ"
        src = src.replace(k, v)
    assert "{{" not in src, f"{aid}: толтырылмаған орын қалды"
    src = src.replace("</head>", NOSCRIPT + "</head>", 1)
    assert len(re.findall(r'class="sc[ "]', src)) == 5
    out = ROOT / "film" / aid / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(src, encoding="utf8")
    print(f"film/{aid}/index.html: {len(src.encode()) / 1024:.0f} КБ")


def films(check=True):
    """Барлық сипаттама: {академия: фильм}. check - тізілімдегі әр академияның фильмі бар ма."""
    sys.path.insert(0, str(ROOT / "tools"))
    sys.path.insert(0, str(ROOT / "tools/academy"))
    import film_tech
    import film_skill
    import film_pro
    import film_more   # tools/academy/film_more.py
    out = {}
    for m in (film_tech, film_skill, film_pro, film_more):
        for f in m.FILMS():
            assert f["id"] in BY_ID, f'{f["id"]}: тізілімде (FILMS) жоқ'
            out[f["id"]] = f
    missing = [f[0] for f in FILMS if f[0] not in out]
    assert not (check and missing), f"фильмнің сипаттамасы жоқ: {missing}"
    return out


def _name(film, home):
    """Финалдағы атау: басты беттің карточкасынан (build() сияқты), карточкасы жоқ академияда - сипаттамадан."""
    aid, _, _, lang = BY_ID[film["id"]]
    if page_of(aid) in home:
        name, en = home[page_of(aid)][:2]
    else:
        name = film.get("name") or film["kk"]
        en = film.get("en", name)
    return film.get("name") or (en if lang == "en" else name)


def posters_html(names):
    """Афишаның (posters.html) академия фильмдері: топ-топ бойынша карточка, кадры assets/img/posters/films/<id>.jpg."""
    out = [POSTERS_BEGIN, '      <p class="ps-note" id="films-academies">Фильмі бар академиялар: әр фильм 35 секунд, бес сахна - пәннің басты идеясы, академияның өз құралы, '
                          'оқу маршруты және академияға кіру. Сандар сол академияның сабақтары мен зертханаларынан алынған.</p>']
    for g, gname in GROUP_KK.items():
        items = []
        for aid, grp, title, lang in FILMS:
            if grp != g:
                continue
            b = f'<b lang="en">«{esc(title)}»</b>' if lang == "en" else f"<b>«{esc(title)}»</b>"
            note = f"{esc(names[aid])}, ағылшынша, {seconds()} секунд" if lang == "en" else f"{esc(names[aid])}, {seconds()} секунд"
            items.append(f'        <li><a href="film/{aid}/"><span class="ps-fimg"><img src="assets/img/posters/films/{aid}.jpg" alt="" width="640" height="360" loading="lazy"></span>{b}</a><span>{note}</span></li>')
        out.append(f'      <h3 id="films-{g}">{esc(gname)}</h3>\n      <ul class="ps-films">\n' + "\n".join(items) + "\n      </ul>")
    out.append(POSTERS_END)
    return "\n".join(out)


def update_posters(names):
    """posters.html-дағы белгілер арасын қайта жазады (белгілер болмаса - «Фильмдер» тізімінен кейін қояды)."""
    p = ROOT / "posters.html"
    t = p.read_text(encoding="utf8")
    block = posters_html(names)
    if POSTERS_BEGIN in t:
        t = re.sub(re.escape(POSTERS_BEGIN) + r".*?" + re.escape(POSTERS_END), lambda _: block, t, flags=re.S)
    else:
        anchor = "\n\n<!-- ao17cs:begin"
        assert t.count(anchor) == 1, "posters.html: «Фильмдер» тізімінің соңы табылмады"
        t = t.replace(anchor, "\n" + block + anchor)
    p.write_text(t, encoding="utf8")
    print("posters.html: академия фильмдерінің карточкалары")


def build_all(chrome_top, chrome_ui, home_groups, only=None):
    home = {href: (name, en, a, a2) for _, cs in home_groups for href, name, en, a, a2 in cs}
    fs = films(check=not only)
    for aid, f in fs.items():
        if only and aid not in only:
            continue
        build(f, chrome_top, chrome_ui, home)
    if not only:
        update_posters({aid: _name(f, home) for aid, f in fs.items()})
