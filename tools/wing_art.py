# © 2026 AO17 командасы. All Rights Reserved.
"""Сабақ-фильмнің суреттері: кейіпкерлердің кадрлары мен сахна көріністері (assets/img/wings/*.svg).

    python3 tools/wing_art.py            # қайта салу
    python3 tools/wing_art.py --check    # файлдар генератормен бірдей ме

Кейіпкерлер - комикстегі Қызжібек (n), Төлеген (m, солға қарағаны ml), Бота (b): tools/academy/comic.py функцияларынан. Әр файлда үш кадр қатар тұр:
0 - аузы жабық, 1 - сөйлеп тұр, 2 - көзін жұмған. Фильм (assets/js/ao-wings.js) кадрды background-position арқылы ауыстырады.
Сахналар (bg-*.svg, 1600 × 900) - AO17 үшін түпнұсқа салынған: дала, түн, киіз үй, қала, сынып, зертхана, базар, ғарыш, кеңсе, теңіз.
"""
import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools" / "academy"))
import comic as CM  # noqa: E402

OUT = ROOT / "assets" / "img" / "wings"
W, H = 1600, 900
n = CM._n


def _closed(xs, ey, sc=1.0):
    return "".join(f'<path d="M{n(x - 5 * sc)} {n(ey)} Q{n(x)} {n(ey + 4.5 * sc)} {n(x + 5 * sc)} {n(ey)}" fill="none" stroke="{CM.INK}" stroke-width="2.4" stroke-linecap="round"/>' for x in xs)


def _open(mx, my, wide):
    rx, ry = (6.4, 5.4) if wide else (4.6, 4.8)
    return (f'<ellipse cx="{n(mx)}" cy="{n(my + 2)}" rx="{rx}" ry="{ry}" fill="#8f2e25" stroke="{CM.INK}" stroke-width="2"/>'
            f'<path d="M{n(mx - rx * .55)} {n(my + 4.6)} Q{n(mx)} {n(my + 7.4)} {n(mx + rx * .55)} {n(my + 4.6)}" fill="#e0786b"/>')


def cast(who, mood):
    """Үш кадр: жабық, сөйлеп тұр, көзін жұмған. Кадр 190 × 232."""
    fw, fh = 190, 232
    if who == "b":
        base = CM.bota(mood)
        # Ботаның көзі мен аузы: функцияның ішінде ретімен қосылады, сондықтан мәтіннен дәл бөлікті ауыстырамыз
        eye_happy = f'<path d="M94 27.5 Q98 22.5 102 27.5" fill="none" stroke="{CM.INK}" stroke-width="1.9" stroke-linecap="round"/>'
        blink = f'<path d="M94 27 Q98 30 102 27" fill="none" stroke="{CM.INK}" stroke-width="1.9" stroke-linecap="round"/>'
        mouths = {"happy": f'<path d="M103.5 37 q4.5 5 9 0 z" fill="#8f2e25" stroke="{CM.INK}" stroke-width="1.3"/>',
                  "laugh": f'<path d="M102.5 36.5 q5.5 7 10.5 0 z" fill="#8f2e25" stroke="{CM.INK}" stroke-width="1.3"/>',
                  "wow": f'<ellipse cx="108" cy="38.6" rx="2.6" ry="3.2" fill="#8f2e25" stroke="{CM.INK}" stroke-width="1.2"/>',
                  "think": f'<path d="M104.5 38 h6.5" stroke="{CM.INK}" stroke-width="1.5" stroke-linecap="round"/>',
                  "worried": f'<path d="M104.5 38 h6.5" stroke="{CM.INK}" stroke-width="1.5" stroke-linecap="round"/>',
                  "calm": f'<path d="M104 37 q4 3 8 0" fill="none" stroke="{CM.INK}" stroke-width="1.5" stroke-linecap="round"/>'}
        m0 = mouths[mood]
        talk = f'<ellipse cx="108" cy="38.8" rx="3.6" ry="3.6" fill="#8f2e25" stroke="{CM.INK}" stroke-width="1.3"/>'
        assert m0 in base, (who, mood)
        smile = f'<path d="M104 37 q4 3 8 0" fill="none" stroke="{CM.INK}" stroke-width="1.5" stroke-linecap="round"/>'
        f0 = base.replace(m0, smile if mood in ("happy", "laugh") else m0)
        f1 = base.replace(m0, talk)
        if eye_happy in base:
            f2 = f0
        else:
            r, dy = (5.2, 0) if mood == "wow" else (4.2, -1.6 if mood == "think" else 0)
            eye = f'<circle cx="98" cy="{n(27 + dy)}" r="{r}" fill="#14213d"/><circle cx="99.4" cy="{n(25.5 + dy)}" r="1.5" fill="#fff"/>'
            assert eye in base, (who, mood, "eye")
            f2 = f0.replace(eye, blink)
        frames, k, ox = [f0, f1, f2], 1.66, 88
    else:
        flip = who == "ml"   # солға қараған Төлеген: төсбелгідегі «AO» жазуы айнадағыдай болмас үшін бөлек салынады
        fn, mx, my, xs, ey = (CM.nurai, 15, -104, (-3, 17), -126) if who == "n" else (CM.mustafa, 14, -103, (-2, 17), -124)
        base = fn(mood, mirror=True) if flip else fn(mood)
        m0, e0 = CM._mouth(mood, mx, my), CM._eyes(mood, xs, ey)
        assert m0 in base and e0 in base, (who, mood)
        rest = CM._mouth("calm", mx, my) if mood in ("happy", "laugh") else m0
        f0 = base.replace(m0, rest)
        frames, k, ox = [f0, base.replace(m0, _open(mx, my, mood in ("happy", "laugh", "wow"))), f0.replace(e0, _closed(xs, ey))], 1.03, 82
    sc = f"scale(-{k} {k})" if who == "ml" else f"scale({k})"
    ox = fw - ox if who == "ml" else ox
    g = "".join(f'<svg x="{i * fw}" width="{fw}" height="{fh}" viewBox="0 0 {fw} {fh}"><g transform="translate({ox} {fh}) {sc}">{f}</g></svg>' for i, f in enumerate(frames))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fw * 3} {fh}" width="{fw * 3}" height="{fh}">{g}</svg>\n'


# ======================================================================== сахналар
def _grad(i, stops, x1=0, y1=0, x2=0, y2=1):
    return f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">' + "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a is not None else "") + "/>" for o, c, a in [(s + (None,))[:3] for s in stops]) + "</linearGradient>"


def _rad(i, stops, cx=.5, cy=.5, r=.5):
    return f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">' + "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops) + "</radialGradient>"


def _ridge(rnd, y, amp, step, jag=.5):
    """Тау жотасының сызығы: нүктелер тізімі."""
    pts, x, up = [], -40, True
    while x < W + step:
        pts.append((x, y - (amp * (.55 + rnd.random() * .45) if up else amp * rnd.random() * jag)))
        x += step * (.6 + rnd.random() * .7)
        up = not up
    return pts


def _poly(pts, bottom, fill, extra=""):
    return f'<path d="M{n(pts[0][0])} {bottom}' + "".join(f"L{n(x)} {n(y)}" for x, y in pts) + f'L{n(pts[-1][0])} {bottom}Z" fill="{fill}"{extra}/>'


def _snow(pts, amp, fill="#fff", op=.9):
    o = []
    for i in range(1, len(pts) - 1):
        (x0, y0), (x, y), (x1, y1) = pts[i - 1], pts[i], pts[i + 1]
        if y < y0 and y < y1 and min(y0, y1) - y > amp * .45:
            t = .3
            a, b = (x + (x0 - x) * t, y + (y0 - y) * t), (x + (x1 - x) * t, y + (y1 - y) * t)
            o.append(f'<path d="M{n(x)} {n(y)}L{n(a[0])} {n(a[1])}L{n(x + (a[0] - x) * .45)} {n(a[1] - 6)}L{n(x)} {n(a[1] + 14)}L{n(x + (b[0] - x) * .5)} {n(b[1] - 8)}L{n(b[0])} {n(b[1])}Z" fill="{fill}" opacity="{op}"/>')
    return "".join(o)


def _hill(y, a, b, fill):
    return f'<path d="M0 {y}C{W * .22:.0f} {y - a} {W * .4:.0f} {y + b} {W * .6:.0f} {y - b * .4:.0f}S{W * .88:.0f} {y - a} {W} {y - a * .3:.0f}V{H}H0Z" fill="{fill}"/>'


def _yurt(x, y, s, glow=False):
    door = '<rect x="-15" y="-44" width="30" height="44" rx="3" fill="#ffd36b"/><rect x="-15" y="-44" width="30" height="44" rx="3" fill="none" stroke="#7a3b1c" stroke-width="5"/>' if glow else \
        '<rect x="-15" y="-44" width="30" height="44" rx="3" fill="#8e3b2a" stroke="#6b2a1e" stroke-width="4"/><path d="M-6 -30l6 -7 6 7-6 7z" fill="#f2b705"/>'
    felt, shade = ("#cdbfa6", "#a99a7f") if glow else ("#f4ecdb", "#dccfb6")
    return (f'<g transform="translate({x} {y}) scale({s})"><path d="M-92 0V-58Q-92 -64 -86 -66C-50 -112 -28 -122 0 -122S50 -112 86 -66Q92 -64 92 -58V0Z" fill="{felt}"/>'
            f'<path d="M30 0V-116C52 -108 66 -92 86 -66Q92 -64 92 -58V0Z" fill="{shade}" opacity=".7"/>'
            f'<path d="M-92 -56H92V-40H-92Z" fill="#a63a2e"/><path d="' + "".join(f"M{q} -48l7 -6 7 6-7 6z" for q in range(-88, 80, 24)) + '" fill="#f2b705"/>'
            f'<path d="M-16 -121Q0 -134 16 -121" fill="none" stroke="#7a4a24" stroke-width="6" stroke-linecap="round"/><path d="M-60 -92L-86 -62M60 -92L86 -62M-26 -115L-40 -60M26 -115L40 -60" stroke="#b9a27c" stroke-width="3"/>{door}</g>')


def _stars(rnd, k, y1):
    return "".join(f'<circle cx="{rnd.randrange(W)}" cy="{rnd.randrange(int(y1))}" r="{rnd.choice((1.2, 1.6, 2.2, 3))}" fill="#fff" opacity="{rnd.choice((.45, .7, .95))}"/>' for _ in range(k))


def _wrap(defs, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" preserveAspectRatio="xMidYMax slice"><defs>{defs}</defs>{body}</svg>\n'


def bg_steppe():
    r = random.Random(17)
    far, mid = _ridge(r, 470, 210, 150), _ridge(r, 540, 150, 120)
    d = _grad("s", [(0, "#3f9fc4"), (.55, "#a9dbe4"), (1, "#f6e7c3")]) + _rad("u", [(0, "#fff6d5", 1), (.25, "#ffe08a", .9), (1, "#ffe08a", 0)]) + _grad("g", [(0, "#c9b86a"), (1, "#7e9a45")]) + _grad("h", [(0, "#a8b257"), (1, "#5d7f38")])
    b = f'<rect width="{W}" height="{H}" fill="url(#s)"/><circle cx="1240" cy="190" r="230" fill="url(#u)"/><circle cx="1240" cy="190" r="58" fill="#fff3c4"/>'
    b += "".join(f'<path d="M{x} {y}q30 -34 74 -22 26 -30 66 -8 44 -6 48 30Z" fill="#fff" opacity=".75"/>' for x, y in ((180, 190), (620, 120), (930, 230)))
    b += _poly(far, 700, "#7fa6bd") + _snow(far, 210) + _poly(mid, 720, "#5f8a94") + _snow(mid, 150, op=.7)
    b += _hill(640, 46, 34, "#d6c37c") + _yurt(330, 690, 1.05) + _yurt(560, 668, .72) + _yurt(1180, 672, .8)
    b += _hill(720, 40, 40, "url(#g)") + '<path d="M690 150q26 -22 50 0 24 -22 50 0-24 -8 -50 12-26 -20 -50 -12z" fill="#33475a"/>' + _hill(800, 34, 30, "url(#h)")
    b += "".join(f'<path d="M{x} {y}q-3 -26 -14 -40M{x} {y}q0 -30 2 -48M{x} {y}q5 -24 16 -36" stroke="#4c6b2d" stroke-width="4" fill="none" stroke-linecap="round"/>' for x, y in ((90, 880), (420, 870), (760, 886), (1130, 872), (1490, 884)))
    return _wrap(d, b)


def bg_night():
    r = random.Random(7)
    far, mid = _ridge(r, 520, 200, 150), _ridge(r, 600, 130, 120)
    d = _grad("s", [(0, "#0a1030"), (.6, "#1d2a63"), (1, "#5b3f78")]) + _rad("m", [(0, "#fff7dc", .55), (1, "#fff7dc", 0)]) + _rad("f", [(0, "#ffb347", .85), (1, "#ff8a3c", 0)])
    b = f'<rect width="{W}" height="{H}" fill="url(#s)"/>' + _stars(r, 150, 560)
    b += '<path d="M-60 420C300 250 520 330 860 160S1400 -40 1700 -60V60C1400 90 1180 200 900 300S340 420 -60 560Z" fill="#8fa4ff" opacity=".1"/>'
    b += '<circle cx="1270" cy="180" r="190" fill="url(#m)"/><path d="M1310 108A82 82 0 1 0 1346 226 66 66 0 1 1 1310 108Z" fill="#fff3cf"/>'
    b += _poly(far, 760, "#26335f") + _snow(far, 200, "#aab6e8", .5) + _poly(mid, 780, "#1a2348") + _hill(720, 40, 30, "#141b38")
    b += '<circle cx="800" cy="770" r="210" fill="url(#f)"/>' + _yurt(430, 770, 1.1, True) + _yurt(1130, 760, .9, True)
    b += '<g transform="translate(800 800)"><path d="M-46 0L46 -14M-46 -14L46 0" stroke="#4a2c1a" stroke-width="12" stroke-linecap="round"/><path d="M0 -92C26 -58 34 -44 26 -22 20 -8 -20 -8 -26 -22 -36 -46 -8 -52 0 -92Z" fill="#ff8a3c"/><path d="M2 -58C14 -38 16 -30 10 -18 6 -12 -8 -12 -12 -20 -16 -34 0 -36 2 -58Z" fill="#ffd36b"/></g>'
    b += _hill(840, 26, 24, "#0c1126")
    return _wrap(d, b)


def bg_yurt():
    d = _grad("w", [(0, "#c98f4e"), (1, "#e9c78d")]) + _rad("l", [(0, "#fff4cf", .95), (.5, "#ffe9b0", .35), (1, "#ffe9b0", 0)]) + _grad("f", [(0, "#8e2f26"), (1, "#611c17")])
    b = f'<rect width="{W}" height="{H}" fill="url(#w)"/>'
    b += '<g stroke="#8a4f22" stroke-width="9" stroke-linecap="round" opacity=".85">' + "".join(f'<path d="M{n(800 + math.cos(a) * 150)} {n(-20 + math.sin(a) * 70)}L{n(800 + math.cos(a) * 1300)} {n(-20 + math.sin(a) * 640)}"/>' for a in [math.pi * (i + .5) / 23 for i in range(23)]) + "</g>"
    b += '<ellipse cx="800" cy="-16" rx="190" ry="96" fill="#fff6da"/><g fill="none" stroke="#7a3f1a" stroke-width="14"><ellipse cx="800" cy="-16" rx="190" ry="96"/><path d="M640 -60Q800 30 960 -60M690 -60Q800 90 910 -60" stroke-width="8"/></g>'
    b += '<path d="M640 40L960 40L1240 760H360Z" fill="#fff1c2" opacity=".2"/><circle cx="800" cy="120" r="520" fill="url(#l)" opacity=".6"/>'
    b += f'<g stroke="#9a5c2b" stroke-width="8" opacity=".9">' + "".join(f'<path d="M{x} 690L{x + 92} 440M{x + 92} 690L{x} 440"/>' for x in range(-60, W + 60, 92)) + "</g>"
    b += f'<rect y="420" width="{W}" height="26" fill="#7a3f1a"/><rect y="372" width="{W}" height="50" fill="#a63a2e"/><path d="' + "".join(f"M{x} 397l22 -18 22 18-22 18z" for x in range(10, W, 88)) + '" fill="#f2b705"/><path d="' + "".join(f"M{x} 397l10 -8 10 8-10 8z" for x in range(66, W, 88)) + '" fill="#fff3d6"/>'
    for x, c in ((120, "#0a6b78"), (1240, "#7a2a52")):   # сандық пен жүк
        b += f'<g transform="translate({x} 560)"><rect width="250" height="130" rx="10" fill="#6d3517"/><rect x="12" y="12" width="226" height="106" rx="6" fill="{c}"/><path d="M125 26l34 39-34 39-34-39z" fill="#f2b705"/><path d="M125 44l18 21-18 21-18-21z" fill="{c}"/><rect x="8" y="-34" width="234" height="34" rx="14" fill="#c9553f"/><rect x="18" y="-64" width="214" height="32" rx="14" fill="#e0a33c"/><rect x="28" y="-92" width="194" height="30" rx="14" fill="#2f7d6b"/></g>'
    b += f'<path d="M0 690H{W}V{H}H0Z" fill="url(#f)"/><path d="' + "".join(f"M{x} 790c0 -46 60 -46 60 0 0 30 -36 30 -36 8 0 -14 16 -14 16 -2M{x + 120} 790c0 -46 -60 -46 -60 0 0 30 36 30 36 8 0 -14 -16 -14 -16 -2" for x in range(20, W, 160)) + '" fill="none" stroke="#f2b705" stroke-width="8" stroke-linecap="round" opacity=".8"/><rect y="690" width="1600" height="16" fill="#f2b705" opacity=".85"/><rect y="862" width="1600" height="12" fill="#f2b705" opacity=".6"/>'
    return _wrap(d, b)


def bg_city():
    r = random.Random(5)
    d = _grad("s", [(0, "#1d2f63"), (.45, "#a2577c"), (.8, "#f3a469"), (1, "#ffd99b")]) + _grad("r", [(0, "#3a4a80"), (1, "#1c2648")])
    b = f'<rect width="{W}" height="{H}" fill="url(#s)"/><circle cx="800" cy="640" r="120" fill="#ffe7a8" opacity=".9"/>' + _stars(r, 40, 260)
    b += _poly(_ridge(r, 560, 120, 160), 760, "#6b4c7d", ' opacity=".75"')

    def tower(x, w, h, c, lit):
        wn = "".join(f'<rect x="{x + 10 + i * 20}" y="{700 - h + 18 + j * 26}" width="10" height="14" rx="1.5" fill="{r.choice(lit)}"/>' for i in range(int((w - 14) // 20)) for j in range(int((h - 30) // 26)) if r.random() < .62)
        return f'<rect x="{x}" y="{700 - h}" width="{w}" height="{h + 30}" rx="4" fill="{c}"/>{wn}'
    x = -10
    while x < W:
        w = r.randrange(70, 130)
        b += tower(x, w, r.randrange(120, 260), "#4b4676", ("#ffd98a", "#ffc46b"))
        x += w + r.randrange(4, 26)
    b += '<path d="M1010 720V300Q1010 240 1080 206Q1150 240 1150 300V720Z" fill="#2f3a6e"/>' + "".join(f'<path d="M1022 {y}H1138" stroke="#8fb7e8" stroke-width="6" opacity=".5"/>' for y in range(310, 700, 26))
    b += '<path d="M520 720L560 250L600 720Z" fill="#26305c"/><circle cx="560" cy="240" r="46" fill="#ffcf5c"/><path d="M500 300Q560 200 620 300" fill="none" stroke="#e8edf9" stroke-width="10" stroke-linecap="round"/><path d="M512 330Q560 250 608 330" fill="none" stroke="#c9d3ee" stroke-width="7" stroke-linecap="round"/>'
    x = -20
    while x < W:
        w = r.randrange(90, 170)
        b += tower(x, w, r.randrange(60, 170), "#232c55", ("#ffe3a1", "#9fd0ff", "#ffc46b"))
        x += w + r.randrange(16, 60)
    b += f'<rect y="716" width="{W}" height="190" fill="url(#r)"/><path d="M0 800H{W}" stroke="#ffd98a" stroke-width="7" stroke-dasharray="70 50" opacity=".7"/>' + "".join(f'<path d="M{x} 716V610q0 -18 22 -18h20" fill="none" stroke="#141b38" stroke-width="8"/><circle cx="{x + 46}" cy="598" r="11" fill="#ffe9b0"/>' for x in range(90, W, 280))
    return _wrap(d, b)


def bg_class():
    r = random.Random(3)
    far = _ridge(r, 330, 90, 60)
    d = _grad("w", [(0, "#f1e6d0"), (1, "#e2d2b2")]) + _grad("s", [(0, "#8fcbe0"), (1, "#eaf3ea")]) + _grad("f", [(0, "#b98a57"), (1, "#8a5f35")]) + '<clipPath id="c"><rect x="90" y="110" width="330" height="330" rx="8"/></clipPath>'
    b = f'<rect width="{W}" height="{H}" fill="url(#w)"/><rect y="560" width="{W}" height="120" fill="#cdb98f"/>'
    b += f'<g clip-path="url(#c)"><rect x="90" y="110" width="330" height="330" fill="url(#s)"/>{_poly(far, 460, "#7ba3b4")}{_snow(far, 90)}<path d="M80 400Q240 340 440 396V460H80Z" fill="#a9b56a"/></g><rect x="90" y="110" width="330" height="330" rx="8" fill="none" stroke="#7a5230" stroke-width="18"/><path d="M255 110V440M90 275H420" stroke="#7a5230" stroke-width="12"/>'
    b += '<rect x="520" y="90" width="720" height="380" rx="12" fill="#6d4524"/><rect x="540" y="110" width="680" height="340" rx="6" fill="#23564a"/><g stroke="#dfeee6" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"><path d="M590 180h190M590 220h130M590 260h160"/><circle cx="1050" cy="230" r="62"/><path d="M1050 168v124M988 230h124M880 400q60 -90 120 0t120 0"/></g><rect x="700" y="456" width="140" height="12" rx="4" fill="#f4ecdb"/>'
    b += '<g transform="translate(1330 180)"><rect width="190" height="260" rx="6" fill="#8a5a2b"/>' + "".join(f'<rect x="{14 + i * 22}" y="{24 + j * 84}" width="17" height="60" rx="2" fill="{r.choice(("#a63a2e", "#2f5bea", "#2f7d6b", "#f2b705", "#7a2a52"))}"/>' for j in range(3) for i in range(7)) + "</g>"
    b += f'<rect y="680" width="{W}" height="{H - 680}" fill="url(#f)"/>' + "".join(f'<path d="M{x} 680L{x + (x - 800) * .5:.0f} {H}" stroke="#6d4524" stroke-width="4" opacity=".5"/>' for x in range(0, W + 1, 160))
    for x in (180, 640, 1100):
        b += f'<g transform="translate({x} 640)"><rect width="320" height="26" rx="8" fill="#d9a55f"/><path d="M26 26V170M294 26V170" stroke="#6d4524" stroke-width="16"/><rect x="40" y="-22" width="90" height="22" rx="3" fill="#2f5bea"/><rect x="52" y="-40" width="74" height="18" rx="3" fill="#a63a2e"/></g>'
    return _wrap(d, b)


def bg_lab():
    r = random.Random(11)
    d = _grad("w", [(0, "#0c1a2e"), (1, "#16304a")]) + _rad("g", [(0, "#38d6e8", .35), (1, "#38d6e8", 0)]) + _grad("f", [(0, "#0e2237"), (1, "#081320")])
    b = f'<rect width="{W}" height="{H}" fill="url(#w)"/><g stroke="#1d3c58" stroke-width="2">' + "".join(f'<path d="M{x} 0V640"/>' for x in range(0, W, 80)) + "".join(f'<path d="M0 {y}H{W}"/>' for y in range(0, 640, 80)) + "</g>"
    b += '<circle cx="800" cy="300" r="420" fill="url(#g)"/>'
    for x in (60, 1290):   # сервер тіректері
        b += f'<g transform="translate({x} 130)"><rect width="250" height="500" rx="12" fill="#1a2c42" stroke="#2f4d6b" stroke-width="6"/>' + "".join(f'<rect x="20" y="{22 + j * 58}" width="210" height="42" rx="6" fill="#0d1c2d"/><circle cx="42" cy="{43 + j * 58}" r="6" fill="{r.choice(("#4ade80", "#4ade80", "#f2b705", "#38d6e8"))}"/><path d="M66 {43 + j * 58}h{r.randrange(50, 140)}" stroke="#3a5f80" stroke-width="8" stroke-linecap="round"/>' for j in range(8)) + "</g>"
    b += '<rect x="420" y="110" width="760" height="400" rx="18" fill="#0a1523" stroke="#2f4d6b" stroke-width="10"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M480 420L600 330 700 370 830 240 950 290 1110 170" stroke="#38d6e8" stroke-width="8"/><path d="M480 450L620 420 760 430 900 380 1110 350" stroke="#f2b705" stroke-width="6" opacity=".8"/></g><g stroke="#17324c" stroke-width="3"><path d="M470 210H1130M470 290H1130M470 370H1130"/></g><path d="M760 510h80l16 90h-112z" fill="#22384f"/>'
    b += f'<rect y="640" width="{W}" height="{H - 640}" fill="url(#f)"/><rect y="600" width="{W}" height="54" fill="#28425c"/><rect y="600" width="{W}" height="10" fill="#3f6485"/>'
    b += '<g transform="translate(500 600)"><path d="M0 0L24 -90H46L70 0Z" fill="#8fe3c0" opacity=".85"/><rect x="18" y="-104" width="34" height="16" rx="4" fill="#d6f5e8"/></g><g transform="translate(1000 600)"><circle cx="40" cy="-44" r="40" fill="#f59fc4" opacity=".8"/><rect x="28" y="-116" width="24" height="42" fill="#f7c9dc"/></g>'
    return _wrap(d, b)


def bg_market():
    r = random.Random(23)
    d = _grad("s", [(0, "#6db9d3"), (1, "#fbe9c6")]) + _grad("f", [(0, "#d9b98a"), (1, "#a37c4c")])
    b = f'<rect width="{W}" height="{H}" fill="url(#s)"/>' + _poly(_ridge(r, 420, 130, 140), 640, "#8db2bd")
    for i, (x, c) in enumerate(((40, "#c0392b"), (430, "#0a6b78"), (820, "#d98e04"), (1210, "#7a2a52"))):
        stripes = "".join(f'<path d="M{k * 58} 0h58l-6 96q-23 26 -46 0z" fill="{c if k % 2 else "#fff7e6"}"/>' for k in range(6))
        goods = "".join(f'<circle cx="{36 + k * 34}" cy="{250 - (k % 2) * 14}" r="20" fill="{r.choice(("#e25c3d", "#f2b705", "#7fb241", "#c96a9a", "#e8a24c"))}"/>' for k in range(9))
        b += f'<g transform="translate({x} 300)"><rect x="10" y="20" width="328" height="350" fill="#7a4a24" opacity=".32"/><path d="M18 60V380M330 60V380" stroke="#6d3f1d" stroke-width="16"/><g transform="translate(0 0)">{stripes}</g>{goods}<rect x="0" y="262" width="348" height="122" rx="8" fill="#9b6230"/><path d="' + "".join(f"M{q} 322l22 -20 22 20-22 20z" for q in range(20, 310, 66)) + '" fill="#f2d28a"/></g>'
    b += f'<rect y="676" width="{W}" height="{H - 676}" fill="url(#f)"/>' + "".join(f'<ellipse cx="{r.randrange(W)}" cy="{r.randrange(710, 890)}" rx="{r.randrange(24, 60)}" ry="{r.randrange(7, 14)}" fill="#8f6a3e" opacity=".35"/>' for _ in range(26))
    b += '<path d="M0 250Q200 320 400 250T800 250T1200 250T1600 250" fill="none" stroke="#5b3a1e" stroke-width="5"/>' + "".join(f'<path d="M{x} {266 + 18 * math.sin(x / 400 * math.pi) ** 2:.0f}l18 34 18 -34z" fill="{c}"/>' for x, c in zip(range(30, W, 78), ("#c0392b", "#f2b705", "#0a6b78", "#d98e04") * 6))
    return _wrap(d, b)


def bg_space():
    r = random.Random(42)
    d = _rad("n", [(0, "#4c3bb0", .9), (.6, "#2a1f6b", .5), (1, "#0a0a24", 0)]) + _rad("p", [(0, "#ffd98a", 1), (.7, "#e08a3c", 1), (1, "#9c4b1f", 1)], .35, .35, .7) + _rad("q", [(0, "#7de0ee", 1), (1, "#0a5d80", 1)], .35, .3, .8)
    b = f'<rect width="{W}" height="{H}" fill="#090a22"/><circle cx="1080" cy="300" r="620" fill="url(#n)"/><circle cx="300" cy="720" r="460" fill="url(#n)" opacity=".6"/>' + _stars(r, 260, H)
    b += '<g fill="none" stroke="#8fa4ff" stroke-width="3" opacity=".4"><ellipse cx="800" cy="450" rx="700" ry="230" transform="rotate(-14 800 450)"/><ellipse cx="800" cy="450" rx="520" ry="170" transform="rotate(-14 800 450)"/><ellipse cx="800" cy="450" rx="900" ry="310" transform="rotate(-14 800 450)"/></g>'
    b += '<circle cx="1290" cy="190" r="92" fill="url(#p)"/><path d="M1150 236C1210 280 1400 190 1430 130" fill="none" stroke="#ffe7b8" stroke-width="14" stroke-linecap="round" opacity=".85"/><circle cx="220" cy="230" r="54" fill="url(#q)"/><circle cx="420" cy="640" r="20" fill="#c4b5fd"/>'
    b += f'<path d="M-40 {H}Q800 690 1640 {H}Z" fill="#1b2a6b"/><path d="M-40 {H + 6}Q800 716 1640 {H + 6}Z" fill="#101a48"/>'
    return _wrap(d, b)


def bg_office():
    r = random.Random(31)
    d = _grad("w", [(0, "#e8eef2"), (1, "#cfdbe2")]) + _grad("s", [(0, "#7fc1de"), (1, "#f2f0dd")]) + _grad("f", [(0, "#7c6a58"), (1, "#54463a")]) + '<clipPath id="c"><rect x="500" y="80" width="620" height="400"/></clipPath>'
    b = f'<rect width="{W}" height="{H}" fill="url(#w)"/><g clip-path="url(#c)"><rect x="500" y="80" width="620" height="400" fill="url(#s)"/>'
    x = 490
    while x < 1130:
        w, h = r.randrange(50, 100), r.randrange(90, 260)
        b += f'<rect x="{x}" y="{480 - h}" width="{w}" height="{h}" fill="{r.choice(("#8aa5b8", "#6f8da3", "#a3b8c6"))}"/>' + "".join(f'<rect x="{x + 9 + i * 18}" y="{494 - h + j * 24}" width="9" height="12" fill="#eaf4fb" opacity=".8"/>' for i in range(int((w - 10) // 18)) for j in range(int((h - 20) // 24)))
        x += w + 6
    b += '</g><rect x="500" y="80" width="620" height="400" fill="none" stroke="#4c5f6e" stroke-width="16"/><path d="M706 80V480M914 80V480" stroke="#4c5f6e" stroke-width="10"/>'
    b += '<g transform="translate(110 120)"><rect width="290" height="220" rx="10" fill="#fff" stroke="#9fb2bf" stroke-width="8"/>' + "".join(f'<rect x="{36 + i * 48}" y="{190 - h}" width="30" height="{h}" rx="3" fill="{c}"/>' for i, (h, c) in enumerate(((50, "#9bc8d8"), (82, "#6fb0c6"), (70, "#9bc8d8"), (118, "#2f8aa6"), (146, "#f2b705")))) + "</g>"
    b += '<g transform="translate(1230 130)">' + "".join(f'<rect x="{(i % 3) * 92}" y="{(i // 3) * 92}" width="78" height="78" rx="4" fill="{c}" transform="rotate({t} {(i % 3) * 92 + 39} {(i // 3) * 92 + 39})"/>' for i, (c, t) in enumerate((("#ffe08a", -3), ("#a8e0d0", 2), ("#f7b8c8", -2), ("#b8d4f7", 3), ("#ffe08a", 2), ("#f7cfa0", -3), ("#a8e0d0", -2), ("#f7b8c8", 3), ("#ffe08a", -1)))) + "</g>"
    b += f'<rect y="680" width="{W}" height="{H - 680}" fill="url(#f)"/><rect x="180" y="610" width="1240" height="34" rx="10" fill="#b98350"/><path d="M240 644V860M1360 644V860" stroke="#7a5230" stroke-width="26"/>'
    b += '<g transform="translate(690 610)"><rect x="0" y="-150" width="230" height="142" rx="10" fill="#22303c"/><rect x="12" y="-138" width="206" height="118" rx="4" fill="#8fd3e6"/><path d="M-26 -8H256L240 0H-10Z" fill="#33444f"/></g><g transform="translate(300 610)"><path d="M0 0h70l-10 -56H10Z" fill="#c9553f"/><path d="M35 -56C20 -120 -10 -120 -16 -150M35 -56C36 -130 40 -150 34 -186M35 -56C50 -110 76 -120 92 -146" stroke="#3f8a4a" stroke-width="12" fill="none" stroke-linecap="round"/></g><g transform="translate(1190 610)"><rect width="66" height="58" y="-58" rx="8" fill="#fff"/><path d="M66 -46q26 0 26 18t-26 18" fill="none" stroke="#fff" stroke-width="9"/></g>'
    return _wrap(d, b)


def bg_sea():
    """Бурабай көлі тәрізді су жағасы: толқын, дыбыс, экология тақырыптарына."""
    r = random.Random(13)
    far = _ridge(r, 380, 170, 120)
    d = _grad("s", [(0, "#4aa8cf"), (1, "#fdf0cf")]) + _grad("v", [(0, "#4fb3c4"), (1, "#0b5a78")])
    b = f'<rect width="{W}" height="{H}" fill="url(#s)"/><circle cx="360" cy="170" r="54" fill="#fff3c4"/>' + _poly(far, 560, "#6f97a6") + _snow(far, 170, op=.6)
    b += '<path d="M0 520Q160 470 330 520T640 516V600H0Z" fill="#3f6d4d"/><path d="M980 524Q1160 470 1330 512T1600 500V600H980Z" fill="#3f6d4d"/>'
    b += "".join(f'<g transform="translate({x} {y}) scale({s})"><path d="M0 0V-40" stroke="#5b3a1e" stroke-width="10"/><path d="M0 -170L44 -90H22L56 -30H-56L-22 -90H-44Z" fill="#2c5a3f"/></g>' for x, y, s in ((60, 560, 1), (170, 545, .8), (270, 556, .9), (1300, 545, .85), (1420, 556, 1.05), (1540, 548, .9)))
    b += f'<rect y="560" width="{W}" height="{H - 560}" fill="url(#v)"/>'
    for j in range(7):
        y, a, k = 600 + j * 44, 10 + j * 2, 150 + j * 20
        b += f'<path d="M-{k} {y}' + "".join(f"q{k / 2} -{a} {k} 0t{k} 0" for _ in range(int(W / k / 2) + 2)) + f'" fill="none" stroke="#d6f4f5" stroke-width="{3 + j * .8:.1f}" opacity="{.28 + j * .05:.2f}"/>'
    b += '<path d="M700 470q20 -120 70 -150 60 40 50 150 50 30 40 90H660q0 -60 40 -90z" fill="#8a949c"/><path d="M770 320q60 40 50 150 50 30 40 90h-60q10 -140 -30 -240z" fill="#6d767e"/>'
    return _wrap(d, b)


BGS = {"steppe": bg_steppe, "night": bg_night, "yurt": bg_yurt, "city": bg_city, "class": bg_class, "lab": bg_lab, "market": bg_market, "space": bg_space, "office": bg_office, "sea": bg_sea}
MOODS = ("calm", "happy", "think", "wow", "worried", "laugh")


def files():
    out = {f"{w}-{m}.svg": cast(w, m) for w in ("n", "m", "ml", "b") for m in MOODS}
    out.update({f"bg-{k}.svg": f() for k, f in BGS.items()})
    return out


def main():
    check, bad = "--check" in sys.argv, []
    OUT.mkdir(parents=True, exist_ok=True)
    for name, svg in files().items():
        p = OUT / name
        if check:
            if not p.exists() or p.read_text(encoding="utf-8") != svg:
                bad.append(name)
        else:
            p.write_text(svg, encoding="utf-8")
    if bad:
        print("Ескірген суреттер:", ", ".join(bad), "- python3 tools/wing_art.py")
        return 1
    print(f"assets/img/wings: {len(files())} сурет " + ("генератормен бірдей" if check else "салынды"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
