# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
"""Дағды академияларының кино-скролы: «Академия бес тарауда» (қозғалтқыш - assets/js/reel.js, стиль - assets/css/reel.css).

Бетті жылжытқанда оң жақтағы тараулар экранның ортасынан өтеді, сол жақтағы сахна сол тарауға ауысады.
Әр академияның өз сахнасы бар (SCENES), тараулар бірдей құрылымды:
    1-4 тарау - академия маршрутының төрт кезеңі (S.CC.STAGES: атауы, сипаттамасы, сабақтары);
    5-тарау  - академияның қорытынды пакеті (S.PACK_TITLE, S.PACK_LEAD).
Сондықтан мәтін академияның өз деректерінен алынады: кезең не сабақ өзгерсе, кино-скрол да өзгереді.

Сахна - бір SVG (viewBox 0 0 400 412). Бөлшектері:
    data-on="k"   - k-тараудан бастап көрінеді (жиналады);
    data-in="k"   - тек k-тарауда көрінеді;
    class="r-draw"  - pathLength=1, бүкіл фильмнің прогресімен (--p) сызылады.
Әлемдік нарықтың глобусы мен Ғылыми зерттеудің 24 нүктесі - reel.js-тегі HOOK функциялары.
"""
import html
import math
import random

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
N = 5            # тарау саны
W, H = 400, 412  # сахнаның өлшемі


def _g(inner, on=None, inn=None, cls=""):
    a = f' data-on="{on}"' if on else ""
    b = f' data-in="{inn}"' if inn else ""
    c = f' class="{cls}"' if cls else ""
    return f"<g{c}{a}{b}>{inner}</g>"


def _t(x, y, s, size=12, cls="r-tx", anchor="middle"):
    return f'<text class="{cls}" x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}">{s}</text>'


# ---------------------------------------------------------------- Мансап: жолдағы бес белес, әр тарауда өз бейнесі
def scene_career():
    P = [(52, 362), (128, 326), (204, 304), (278, 262), (350, 206)]
    d = "M24 378 L52 362 Q92 338 128 326 Q168 312 204 304 Q248 294 278 262 Q312 224 350 206 L380 192"
    s = f'<path class="r-ln r-faint" d="{d}"/><path class="r-ac r-draw" d="{d}" pathLength="1"/>'
    for k, (x, y) in enumerate(P, 1):
        s += f'<circle class="r-ln" cx="{x}" cy="{y}" r="8"/>' + _t(x, y + 26, k, 11, "r-tx r-dim")
        s += _g(f'<circle class="r-af" cx="{x}" cy="{y}" r="8"/><circle class="r-ac" cx="{x}" cy="{y}" r="14" stroke-opacity=".45"/>', on=k)
    # 1 бағыт: компас
    c = '<circle class="r-ln" cx="200" cy="140" r="66"/><circle class="r-ln r-faint" cx="200" cy="140" r="52"/>'
    c += "".join(f'<path class="r-ln" d="M{200 + 66 * math.cos(a):.1f} {140 + 66 * math.sin(a):.1f}L{200 + 56 * math.cos(a):.1f} {140 + 56 * math.sin(a):.1f}"/>'
                 for a in [i * math.pi / 4 for i in range(8)])
    c += '<path class="r-af" d="M200 140L246 94L212 152Z"/><path class="r-lf" d="M200 140L154 186L188 128Z"/><circle class="r-tf" cx="200" cy="140" r="5"/>'
    c += _t(200, 64, "С", 13) + _t(282, 145, "Ш", 13) + _t(118, 145, "Б", 13) + _t(200, 226, "О", 13)
    s += _g(c, inn=1, cls="r-rv")
    # 2 портфолио: жайылған үш жоба
    cards = ""
    for i, a in enumerate((-14, 0, 14)):
        hl = i == 2
        cards += (f'<g transform="rotate({a} 200 230)"><rect class="{"r-card r-hl" if hl else "r-card"}" x="152" y="72" width="96" height="128" rx="8"/>'
                  f'<rect class="{"r-af" if hl else "r-lf"}" x="162" y="82" width="76" height="44" rx="4"/>'
                  f'<path class="r-ln" d="M162 140H230M162 154H218M162 168H224"/></g>')
    s += _g(cards, inn=2, cls="r-rv")
    # 3 өтінім: түйіндеме және хат
    a = ('<rect class="r-card" x="104" y="56" width="112" height="152" rx="6"/><circle class="r-ln" cx="136" cy="90" r="16"/>'
         '<path class="r-ln" d="M160 84H202M160 98H192M118 128H202M118 142H196M118 156H202M118 170H184M118 184H198"/>'
         '<rect class="r-card r-hl" x="226" y="112" width="104" height="70" rx="6"/><path class="r-ac" d="M226 116L278 154L330 116"/>'
         '<circle class="r-af" cx="278" cy="154" r="9"/>')
    s += _g(a, inn=3, cls="r-rv")
    # 4 сұхбат: екі сөйлем
    b = ('<path class="r-card" d="M86 64H210Q222 64 222 76V122Q222 134 210 134H122L100 154L104 134H86Q74 134 74 122V76Q74 64 86 64Z"/>'
         '<path class="r-ln" d="M92 90H200M92 106H186"/>'
         '<path class="r-card r-hl" d="M190 150H314Q326 150 326 162V208Q326 220 314 220H296L300 240L278 220H190Q178 220 178 208V162Q178 150 190 150Z"/>'
         '<path class="r-ac" d="M196 176H304M196 192H284"/>')
    s += _g(b, inn=4, cls="r-rv")
    # 5 пакет: дайын папка
    f = ('<path class="r-card r-hl" d="M110 96H170L186 112H290Q300 112 300 122V214Q300 224 290 224H110Q100 224 100 214V106Q100 96 110 96Z"/>'
         '<path class="r-ln" d="M100 132H300"/><circle class="r-af" cx="200" cy="176" r="30"/><path class="r-ink" d="M186 176L196 186L216 164"/>')
    s += _g(f, inn=5, cls="r-rv")
    return s


# ---------------------------------------------------------------- Бизнес мектебі: Lean Canvas тарау сайын толады
def scene_business():
    blocks = [("Мәселе", 40, 40, 64, 160, 1), ("Клиент", 296, 40, 64, 160, 1), ("Құндылық", 168, 40, 64, 160, 2),
              ("Шығын", 40, 200, 160, 60, 2), ("Табыс", 200, 200, 160, 60, 2), ("Шешім", 104, 40, 64, 80, 3),
              ("Метрика", 104, 120, 64, 80, 3), ("Басымдық", 232, 40, 64, 80, 4), ("Арна", 232, 120, 64, 80, 4)]
    s = ""
    for name, x, y, w, h, k in blocks:
        s += _g(f'<rect class="r-fillk" x="{x}" y="{y}" width="{w}" height="{h}"/>', on=k)
        s += f'<rect class="r-ln" x="{x}" y="{y}" width="{w}" height="{h}"/>' + _t(x + w / 2, y + 16, name, 9.5, "r-tx r-dim")
    s += '<rect class="r-ln" x="40" y="40" width="320" height="220" stroke-width="2.5"/>'
    # тараудың бейнесі - кенептің астында
    s += _g('<path class="r-ln" d="M184 360Q184 372 192 372H208Q216 372 216 360"/><path class="r-ln" d="M190 380H210M193 388H207"/>'
            '<path class="r-card r-hl" d="M200 290C176 290 164 308 164 324C164 340 176 348 184 356H216C224 348 236 340 236 324C236 308 224 290 200 290Z"/>'
            '<path class="r-ac" d="M192 346V332Q192 320 200 320Q208 320 208 332V346"/>', inn=1, cls="r-rv")
    s += _g('<path class="r-card r-hl" d="M150 316L200 296H250V346L200 366L150 346Z"/><circle class="r-ln" cx="232" cy="314" r="6"/>'
            '<path class="r-ac" d="M176 322H220M176 336H208"/>', inn=2, cls="r-rv")
    s += _g('<path class="r-card" d="M200 292L246 314L200 336L154 314Z"/><path class="r-card" d="M154 314V354L200 376V336Z"/>'
            '<path class="r-card r-hl" d="M246 314V354L200 376V336Z"/>', inn=3, cls="r-rv")
    s += _g('<path class="r-ln" d="M130 386H280M130 386V294"/><path class="r-ac" d="M140 372L172 352L200 360L232 328L270 304"/>'
            '<path class="r-ac" d="M256 302L270 304L266 318"/>', inn=4, cls="r-rv")
    s += _g('<path class="r-card r-hl" d="M200 286C222 304 230 330 224 360H176C170 330 178 304 200 286Z"/><circle class="r-ln" cx="200" cy="320" r="10"/>'
            '<path class="r-card" d="M176 344L160 368L176 366Z"/><path class="r-card" d="M224 344L240 368L224 366Z"/>'
            '<path class="r-ac" d="M190 368L200 394L210 368"/>', inn=5, cls="r-rv")
    return s


# ---------------------------------------------------------------- Әлемдік нарық: глобус айналады, Қазақстаннан тарау сайын жаңа бағытқа доға
ENDS = [(84, 168), (96, 292), (318, 300), (334, 160), (206, 372)]


def scene_global():
    cx, cy, R = 200, 206, 150
    s = f'<circle class="r-globe" cx="{cx}" cy="{cy}" r="{R}"/>'
    for lat in (-60, -30, 0, 30, 60):
        y, hw = cy - R * math.sin(math.radians(lat)), R * math.cos(math.radians(lat))
        s += f'<path class="r-ln r-faint" d="M{cx - hw:.1f} {y:.1f}H{cx + hw:.1f}"/>'
    for i in range(6):
        rx = R * abs(math.sin(math.radians(i * 30 + 15)))
        s += f'<ellipse class="r-ln r-faint reel-mer" cx="{cx}" cy="{cy}" rx="{rx:.1f}" ry="{R}"/>'
    s += f'<circle class="r-ac" cx="{cx}" cy="{cy}" r="{R}" stroke-width="2.5"/>'
    for k, (x, y) in enumerate(ENDS, 1):
        s += _g(f'<circle class="r-af" cx="{x}" cy="{y}" r="6"/><circle class="r-ac r-pulse" cx="{x}" cy="{y}" r="14"/>', inn=k)
        s += _g(f'<circle class="r-tf" cx="{x}" cy="{y}" r="3.5"/>', on=k + 1 if k < N else None) if k < N else ""
    s += '<path class="r-ac reel-arc" d="M272 94Q178 40 84 168" pathLength="1"/>'
    s += '<g class="reel-plane" transform="translate(272 94)"><path class="r-tf" d="M10 0L-6 -6L-3 0L-6 6Z"/></g>'
    s += '<g class="reel-kz" transform="translate(272 94)"><circle class="r-af" r="7"/><circle class="r-ac" r="13" stroke-opacity=".5"/>' + _t(0, -20, "KZ", 12, "r-tx") + "</g>"
    return s


# ---------------------------------------------------------------- Дизайн: экран тарау сайын жиналады
def scene_design():
    s = '<rect class="r-card" x="125" y="28" width="150" height="356" rx="22"/><rect class="r-ln r-faint" x="135" y="44" width="130" height="324" rx="12"/>'
    s += '<path class="r-ln" d="M184 36H216"/>'
    # 1 негіз: палитра, қаріп, ою
    pal = "".join(f'<circle class="{"r-af" if i == 2 else "r-lf"}" cx="{153 + i * 23}" cy="96" r="9" fill-opacity="{1 if i == 2 else .25 + i * .15}"/>' for i in range(5))
    s += _g(pal + _t(200, 182, "Аа", 64, "r-tx r-serif") + '<path class="r-ac" d="M168 236C160 216 184 208 188 222C190 232 178 234 178 226M232 236C240 216 216 208 212 222C210 232 222 234 222 226M188 222L200 246L212 222"/>',
            inn=1, cls="r-rv")
    # 2 құрылым: тор және блоктар (қалады)
    s += _g("".join(f'<rect class="r-lf" x="{141 + i * 32}" y="50" width="24" height="312" fill-opacity=".09"/>' for i in range(4)), inn=2)
    s += _g('<rect class="r-lf" x="145" y="56" width="110" height="18" rx="4" fill-opacity=".35"/><rect class="r-card" x="145" y="84" width="110" height="70" rx="6"/>'
            '<path class="r-ln" d="M152 146L178 116L196 134L212 120L248 146"/><path class="r-ln" d="M145 172H255M145 186H240M145 200H250M145 214H220"/>'
            '<rect class="r-ln" x="160" y="300" width="80" height="30" rx="15"/>', on=2)
    # 3 пайдаланушы: адам, жол, түрту
    s += _g('<circle class="r-ln" cx="70" cy="150" r="20"/><path class="r-ln" d="M38 214Q38 178 70 178Q102 178 102 214"/>'
            '<circle class="r-ln" cx="320" cy="96" r="10"/><circle class="r-ln" cx="350" cy="170" r="10"/><circle class="r-af" cx="320" cy="244" r="10"/>'
            '<path class="r-ac" d="M324 106L346 160M346 180L324 234"/><circle class="r-ac r-pulse" cx="200" cy="315" r="20"/>'
            '<path class="r-tf" d="M206 318L206 346L212 340L218 352L224 349L218 337L226 336Z"/>', inn=3, cls="r-rv")
    # 4 сынау: жылу картасы және тексеру тізімі
    heat = "".join(f'<circle class="r-af" cx="{x}" cy="{y}" r="{r}" fill-opacity="{o}"/>' for x, y, r, o in
                   ((200, 315, 34, .14), (200, 315, 22, .22), (200, 315, 11, .4), (190, 65, 20, .14), (190, 65, 9, .3), (175, 120, 16, .12)))
    checks = "".join(f'<rect class="r-ln" x="34" y="{110 + i * 34}" width="16" height="16" rx="3"/><path class="r-ac" d="M37 {118 + i * 34}L42 {123 + i * 34}L48 {113 + i * 34}"/>'
                     f'<path class="r-ln" d="M60 {118 + i * 34}H{100 - i * 8}"/>' for i in range(3))
    s += _g(heat + checks, inn=4, cls="r-rv")
    # 5 жүйе: токендер мен компоненттер (қалады), батырма боялады
    s += _g('<rect class="r-af" x="160" y="300" width="80" height="30" rx="15"/>' + _t(200, 320, "Бастау", 11, "r-tx r-ink-t"), on=5)
    s += _g("".join(f'<rect class="{"r-af" if i == 1 else "r-lf"}" x="34" y="{96 + i * 44}" width="64" height="32" rx="6" fill-opacity="{1 if i == 1 else .3}"/>' for i in range(4))
            + '<rect class="r-ln" x="300" y="92" width="76" height="28" rx="14"/><rect class="r-af" x="300" y="136" width="44" height="24" rx="12"/><circle class="r-tf" cx="332" cy="148" r="8"/>'
            '<rect class="r-card" x="300" y="178" width="76" height="70" rx="8"/><path class="r-ln" d="M310 222H364M310 234H350"/>', inn=5, cls="r-rv")
    return s


# ---------------------------------------------------------------- Ғылыми зерттеу: 24 нүкте тарау сайын жаңа пішінге көшеді
def _question():
    """«?» белгісі 24 нүктеден: доға (16), ортаға иілу (3), сабау (4), нүкте (1)."""
    pts = []
    for i in range(16):   # доға: сол жақтан, жоғарыдан өтіп, оң жақтың астына
        a = math.radians(205 - i * 15.6)
        pts.append((200 + 62 * math.cos(a), 148 - 62 * math.sin(a)))
    pts += [(238, 196), (222, 210), (208, 226)]
    pts += [(200, 244), (200, 264), (200, 284), (200, 304)]
    pts += [(200, 346)]
    assert len(pts) == 24
    return pts


def _research_layouts():
    rng = random.Random(7)
    L1 = _question()
    L2 = [(95 + i * 42, 112 + j * 52) for j in range(4) for i in range(6)]
    L3 = []
    for i in range(24):
        x = 92 + i * 10.6
        L3.append((x, 312 - .78 * (x - 92) + rng.uniform(-30, 30)))
    heights, L4 = (4, 7, 8, 5), []
    for b, h in enumerate(heights):
        L4 += [(126 + b * 50, 330 - j * 24) for j in range(h)]
    L5 = [(140 + i * 24, 150 + j * 44) for j in range(4) for i in range(6)]
    return [L1, L2, L3, L4, L5]


def scene_research():
    Ls = _research_layouts()
    assert all(len(L) == 24 for L in Ls)
    s = _g(_t(200, 384, "Сұрақтан басталады", 12, "r-tx r-dim"), inn=1)
    s += _g(_t(116, 92, "A", 14) + _t(284, 92, "B", 14) + '<path class="r-ln r-faint" d="M200 92V284"/>' + _t(200, 330, "n = 24", 13, "r-tx r-dim"), inn=2)
    s += _g('<path class="r-ln" d="M76 334H352M76 334V80"/><path class="r-ac r-dash" d="M88 322L344 112"/>' + _t(352, 352, "x", 12, "r-tx r-dim") + _t(64, 84, "y", 12, "r-tx r-dim"), inn=3)
    s += _g('<path class="r-ln" d="M96 346H332"/>' + "".join(_t(126 + b * 50, 366, "ABCD"[b], 12, "r-tx r-dim") for b in range(4)), inn=4)
    s += _g('<rect class="r-card" x="112" y="64" width="176" height="300" rx="8"/><rect class="r-lf" x="128" y="84" width="112" height="14" rx="3" fill-opacity=".5"/>'
            '<circle class="r-af" cx="262" cy="330" r="16"/><path class="r-ink" d="M254 330L260 336L270 324"/>', inn=5)
    for i in range(24):
        xy = ";".join(f"{x:.0f},{y:.0f}" for x, y in (L[i] for L in Ls))
        x5, y5 = Ls[4][i]
        s += f'<circle class="reel-dot{" r-hl" if i % 3 == 0 else ""}" r="6" data-xy="{xy}" style="transform: translate({x5:.0f}px, {y5:.0f}px)"/>'
    return s


# ---------------------------------------------------------------- Қаржылық сауаттылық: тиын бағаналары тарау сайын өседі
def _arc(cx, cy, r, a0, a1):
    """Шеңбердің доғасы: a0-ден a1-ге дейін (градус, 0 - жоғары, сағат тілімен)."""
    p0 = (cx + r * math.sin(math.radians(a0)), cy - r * math.cos(math.radians(a0)))
    p1 = (cx + r * math.sin(math.radians(a1)), cy - r * math.cos(math.radians(a1)))
    return f"M{p0[0]:.1f} {p0[1]:.1f}A{r} {r} 0 {1 if a1 - a0 > 180 else 0} 1 {p1[0]:.1f} {p1[1]:.1f}"


def scene_finance():
    xs, coins, base = (80, 140, 200, 260, 320), (1, 2, 3, 5, 8), 372
    s = f'<path class="r-ln r-faint" d="M40 {base + 8}H360"/>'
    tops = []
    for k, (x, n) in enumerate(zip(xs, coins), 1):
        st = "".join(f'<ellipse class="{"r-card r-hl" if j == n - 1 else "r-card"}" cx="{x}" cy="{base - j * 11}" rx="20" ry="6"/>' for j in range(n))
        s += _g(st, on=k) + _t(x, base + 26, k, 11, "r-tx r-dim")
        tops.append((x, base - (n - 1) * 11 - 18))
    d = f"M50 {base - 8} " + " ".join(f"L{x} {y}" for x, y in tops) + f" L352 {tops[-1][1] - 26}"
    s += f'<path class="r-ln r-faint r-dash" d="{d}"/><path class="r-ac r-draw" d="{d}" pathLength="1"/>'
    # 1 бюджет: 50/30/20 сақинасы
    b = (f'<path class="r-ac" d="{_arc(200, 140, 70, 2, 178)}" stroke-width="22"/>'
         f'<path class="r-ln" d="{_arc(200, 140, 70, 182, 286)}" stroke-width="22"/>'
         f'<path class="r-ln r-faint" d="{_arc(200, 140, 70, 290, 358)}" stroke-width="22" stroke-opacity=".9"/>'
         + _t(200, 136, "100%", 18) + _t(200, 156, "кіріс", 11, "r-tx r-dim")
         + _t(300, 132, "50", 14) + _t(108, 214, "30", 14) + _t(118, 72, "20", 14))
    s += _g(b, inn=1, cls="r-rv")
    # 2 жинақ: күрделі пайыз, екі есе
    j = ('<path class="r-card" d="M146 70H254V86Q270 96 270 120V206Q270 222 254 222H146Q130 222 130 206V120Q130 96 146 86Z"/>'
         '<path class="r-fillk" d="M132 150H268V206Q268 220 254 220H146Q132 220 132 206Z"/>'
         '<path class="r-ln" d="M146 70H254"/>'
         + "".join(f'<ellipse class="r-card r-hl" cx="{x}" cy="{y}" rx="16" ry="5"/>' for x, y in ((170, 206), (200, 206), (230, 206), (185, 195), (215, 195), (200, 184)))
         + _t(200, 128, "72 / r", 18, "r-tx r-serif") + '<path class="r-ac" d="M300 190V96M288 108L300 96L312 108"/>' + _t(300, 214, "×2", 14))
    s += _g(j, inn=2, cls="r-rv")
    # 3 несие және қауіпсіздік: қалқан мен төлем кестесі
    c = ('<path class="r-card r-hl" d="M126 70L176 86V128Q176 170 126 194Q76 170 76 128V86Z"/><path class="r-ink" d="M106 132L122 148L148 116"/>'
         + "".join(f'<rect class="{"r-af" if i == 0 else "r-lf"}" x="{206 + i * 22}" y="{210 - h}" width="14" height="{h}" rx="2"/>'
                   for i, h in enumerate((112, 104, 96, 88, 80, 72, 64)))
         + '<path class="r-ln" d="M198 212H366"/>' + _t(282, 232, "төлем азаяды", 11, "r-tx r-dim"))
    s += _g(c, inn=3, cls="r-rv")
    # 4 болашақ: тәуекелдің желпуіші
    f = ('<path class="r-ln" d="M84 214H330M84 214V62"/>'
         '<path class="r-fillk" d="M86 190L320 80L320 176Z"/><path class="r-ln r-faint r-dash" d="M86 190L320 80M86 190L320 176"/>'
         '<path class="r-ac" d="M86 190Q200 156 320 122"/><circle class="r-af" cx="320" cy="122" r="6"/>'
         + _t(338, 84, "90%", 11, "r-tx r-dim", "start") + _t(338, 126, "50%", 11, "r-tx", "start") + _t(338, 180, "10%", 11, "r-tx r-dim", "start"))
    s += _g(f, inn=4, cls="r-rv")
    # 5 жоспар: бір беттік құжат
    q = ('<rect class="r-card r-hl" x="128" y="56" width="144" height="176" rx="8"/><path class="r-ln" d="M146 84H220"/>'
         + "".join(f'<circle class="r-af" cx="154" cy="{118 + i * 34}" r="9"/><path class="r-ink" d="M149 {118 + i * 34}L153 {122 + i * 34}L160 {113 + i * 34}" stroke-width="3"/>'
                   f'<path class="r-ln" d="M172 {118 + i * 34}H{252 - i * 12}"/>' for i in range(3)))
    s += _g(q, inn=5, cls="r-rv")
    return s


SCENES = {"career": scene_career, "business": scene_business, "global": scene_global, "design": scene_design, "research": scene_research,
          "finance": scene_finance}
SVG_ATTRS = {"global": f' data-ends="{";".join(f"{x},{y}" for x, y in ENDS)}"'}


# ---------------------------------------------------------------- бөлім
def chapters(S):
    """Бес тарау: (атауы, мәтін, мета, сілтеме, сілтеменің мәтіні)."""
    out = []
    for sid, name, desc in S.CC.STAGES:
        ls = [L for L in S.CC.LESSONS if L["stage"] == sid]
        no = S.CC.LESSONS.index(ls[0]) + 1
        out.append((name, desc, f"{len(ls)} сабақ · ≈{sum(L['min'] for L in ls)} мин", f"{ls[0]['id']}.html", f"{no}-сабақ: {ls[0]['kk']}"))
    out.append((S.PACK_TITLE, S.PACK_LEAD, f"{len(S.PACK)} тармақ", "#pack", "Пакетті көру"))
    return out


def section_html(S):
    if S.ID not in SCENES:
        return ""
    ch = chapters(S)
    steps = "".join(f'<li class="reel-step"><p class="reel-k">{k}-тарау</p><h3>{E(t)}</h3><p>{E(d)}</p><p class="reel-m">{E(m)}</p>'
                    f'<a href="{h}">{E(lt)}</a></li>' for k, (t, d, m, h, lt) in enumerate(ch, 1))
    return f"""      <section class="reel" id="reel" data-reel="{S.ID}" aria-labelledby="h-reel">
        <h2 id="h-reel">Академия бес тарауда</h2>
        <p class="reel-lead">Төмен жылжыт: әр тарау - маршруттың бір кезеңі, сахна сол кезеңге ауысады. Соңғы тарау - академияның қорытынды пакеті.</p>
        <div class="reel-body">
          <div class="reel-stage" data-ch="0">
            <svg class="reel-svg" viewBox="0 0 {W} {H}"{SVG_ATTRS.get(S.ID, "")} aria-hidden="true" focusable="false">{SCENES[S.ID]()}</svg>
            <p class="reel-cap" aria-hidden="true"><b data-reel-n>1</b> / {N} · <span data-reel-t>{E(ch[0][0])}</span></p>
          </div>
          <ol class="reel-steps">{steps}</ol>
        </div>
      </section>
"""


def validate(S):
    """Сахнада әр тарауға кемінде бір жаңа бөлшек бар (не HOOK бар); тараулар саны 5; сілтемелер сабаққа не пакетке апарады."""
    errs = []
    if S.ID not in SCENES:
        return errs
    svg = SCENES[S.ID]()
    import re
    for k in range(1, N + 1):
        if not (re.search(rf'data-on="{k}"', svg) or re.search(rf'data-in="[^"]*\b{k}\b', svg) or "reel-dot" in svg):
            errs.append(f"reel {S.ID}: {k}-тарауда сахна өзгермейді")
    if re.search(r'data-(?:on|in)="[^"]*\b([6-9]|\d\d)\b', svg):
        errs.append(f"reel {S.ID}: {N}-тараудан асатын бөлшек бар")
    ch = chapters(S)
    if len(ch) != N:
        errs.append(f"reel {S.ID}: {len(ch)} тарау (керегі {N}): кезең саны 4 болуы керек")
    ids = {L["id"] for L in S.CC.LESSONS}
    for t, *_x, h, _lt in ch:
        if h != "#pack" and h[:-5] not in ids:
            errs.append(f"reel {S.ID}: «{t}» сілтемесі {h} сабақ емес")
    return errs
