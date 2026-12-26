#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 академияларының постер сериясы: 20 академия, бір жүйе.

Жақтау, фон, қаріп (PT Serif) және алтын сызық - курс постерлерінікі (tools/make_posters.py), сондықтан академиялар мен курстар
бір сөреде қатар тұрады. Әр академияда өзгеретіні үшеу ғана: бір бейне (алтын гравюра, SVG), әдістің формуласы және реңі.
Мәтін мен сандар tools/academy/acadmethod.py-дан (сандар академияның өз дерегінен есептеледі).

    python3 tools/make_academy_posters.py            # барлығы
    python3 tools/make_academy_posters.py ai qa      # тек осылар
    python3 tools/make_academy_posters.py --html     # тек posters.html блогы және манифест (сурет салынбайды)
Шығысы:
    assets/img/posters/acad-<id>.jpg        1200×1800
    assets/img/posters/thumb/acad-<id>.jpg  480×720 (академия беті мен афиша)
    assets/img/og/acad-<id>.jpg             1200×630 (бөліскенде)
    docs/academy-posters.json               әр постердің мәтін-хэші: ескірсе, academy_build --check тоқтайды
    posters.html                            «<!-- academies:begin -->» ... «<!-- academies:end -->» блогы
"""
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools/academy"))
import make_posters as MP  # noqa: E402
import acadmethod as M  # noqa: E402

G, GL = MP.G, MP.GL
LT = "#f6e2b0"      # ашық алтын: екпін
DK = "#0b0806"      # фон
MONO = "JetBrains Mono, ui-monospace, Menlo, monospace"
SERIF = "PT Serif, serif"


def txt(x, y, s, size=22, fill=None, anchor="middle", font=SERIF, italic=False, weight=400):
    st = ' font-style="italic"' if italic else ""
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{font}" font-size="{size}" font-weight="{weight}" fill="{fill or G}"{st}>{s}</text>'


def stroke(inner, w=3, color=None):
    return f'<g fill="none" stroke="{color or G}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round">{inner}</g>'


def arrow(x1, y1, x2, y2, color=None, w=2.5):
    a = math.atan2(y2 - y1, x2 - x1)
    h = 12
    p1 = (x2 - h * math.cos(a - .45), y2 - h * math.sin(a - .45))
    p2 = (x2 - h * math.cos(a + .45), y2 - h * math.sin(a + .45))
    return stroke(f'<path d="M{x1} {y1}L{x2} {y2}M{p1[0]:.1f} {p1[1]:.1f}L{x2} {y2}L{p2[0]:.1f} {p2[1]:.1f}"/>', w, color)


# ---------------------------------------------------------------- бейнелер (viewBox 0 0 600 600)
def em_ai():
    """Үш кірісті нейрон: салмақтар, Σ және сигмоида."""
    g = ""
    ys = (150, 300, 450)
    for i, y in enumerate(ys):
        g += stroke(f'<path d="M132 {y}L262 300"/>', 2.5 if i != 1 else 4, LT if i == 1 else G)
        g += f'<circle cx="110" cy="{y}" r="24" fill="{DK}" stroke="{G}" stroke-width="3"/>' + txt(110, y + 8, f"x<tspan font-size='15' dy='5'>{i + 1}</tspan>", 22, LT, italic=True)
        g += txt(190, (y + 300) / 2 - 12 if i != 1 else 286, f"w<tspan font-size='14' dy='5'>{i + 1}</tspan>", 22, G, italic=True)
    g += f'<circle cx="330" cy="300" r="72" fill="{DK}" stroke="{G}" stroke-width="5"/><circle cx="330" cy="300" r="60" fill="none" stroke="{GL}" stroke-width="1.6"/>'
    g += txt(330, 318, "Σ", 58, LT)
    g += stroke('<path d="M402 300H440"/>', 3)
    g += f'<rect x="440" y="210" width="130" height="180" rx="6" fill="{DK}" stroke="{G}" stroke-width="3"/>'
    g += stroke('<path d="M452 370H558M456 216V384" />', 1.4, GL)
    pts = " ".join(f"{456 + k * 1.02:.1f},{370 - 140 / (1 + math.exp(-(k - 50) / 9)):.1f}" for k in range(0, 101, 4))
    g += f'<polyline points="{pts}" fill="none" stroke="{LT}" stroke-width="3.5"/>'
    g += txt(505, 420, "σ(z)", 24, G, italic=True)
    return g + txt(300, 560, "ŷ = σ(w·x + b)", 26, G, font=MONO)


def em_software():
    """Браузер → сервер → дерекқор және 200 OK."""
    g = f'<rect x="40" y="70" width="300" height="210" rx="10" fill="{DK}" stroke="{G}" stroke-width="3.5"/>'
    g += stroke('<path d="M40 108H340"/>', 2.5)
    g += "".join(f'<circle cx="{62 + i * 20}" cy="89" r="5" fill="{GL}"/>' for i in range(3))
    g += stroke('<path d="M70 140H250M70 170H300M70 200H220M70 230H270"/>', 2, GL)
    g += f'<rect x="200" y="215" width="110" height="38" rx="5" fill="{G}"/>' + txt(255, 241, "Жіберу", 18, DK, weight=700)
    for k in range(3):
        y = 300 + k * 66
        g += f'<rect x="390" y="{y}" width="170" height="54" rx="5" fill="{DK}" stroke="{G}" stroke-width="3"/>'
        g += f'<circle cx="412" cy="{y + 27}" r="5" fill="{LT if k == 1 else GL}"/>' + stroke(f'<path d="M430 {y + 27}H540"/>', 1.6, GL)
    g += f'<ellipse cx="150" cy="420" rx="90" ry="22" fill="{DK}" stroke="{G}" stroke-width="3"/>'
    g += stroke('<path d="M60 420V520M240 420V520M60 520A90 22 0 0 0 240 520M60 470A90 22 0 0 0 240 470"/>', 3)
    g += arrow(340, 150, 470, 290, LT, 3) + txt(470, 205, "GET /orders", 20, LT, font=MONO)
    g += arrow(390, 430, 250, 460, G, 2.5) + txt(318, 485, "SQL", 18, G, font=MONO)
    g += arrow(470, 500, 330, 560, G, 2.5)
    return g + txt(470, 580, "200 OK", 26, LT, font=MONO, weight=700)


def em_security():
    """Қалқан, құлып және Цезарь шифры."""
    g = f'<path d="M300 40 L470 100 V250 C470 380 400 460 300 510 C200 460 130 380 130 250 V100 Z" fill="{DK}" stroke="{G}" stroke-width="5"/>'
    g += f'<path d="M300 64 L450 116 V250 C450 368 388 440 300 484 C212 440 150 368 150 250 V116 Z" fill="none" stroke="{GL}" stroke-width="1.8"/>'
    g += stroke('<path d="M250 250 V205 A50 50 0 0 1 350 205 V250"/>', 6)
    g += f'<rect x="225" y="250" width="150" height="120" rx="10" fill="{DK}" stroke="{G}" stroke-width="5"/>'
    g += f'<circle cx="300" cy="298" r="15" fill="{LT}"/><path d="M293 305 L288 345 H312 L307 305 Z" fill="{LT}"/>'
    g += MP.hatch(232, 258, 368, 362, 9)
    g += f'<circle cx="300" cy="298" r="15" fill="{LT}"/><path d="M293 305 L288 345 H312 L307 305 Z" fill="{LT}"/>'
    return g + txt(300, 568, f'VDOHP <tspan fill="{GL}">→ 3 →</tspan> <tspan fill="{LT}">SALEM</tspan>', 30, G, font=MONO, weight=700)


def em_data():
    """Кесте, таңдалған жолдар және индекс ағашы."""
    g = ""
    x0, y0, cw, rh = 40, 130, 66, 46
    for r in range(7):
        for c in range(5):
            hl = r in (3, 5)
            g += f'<rect x="{x0 + c * cw}" y="{y0 + r * rh}" width="{cw}" height="{rh}" fill="{"#2a2012" if hl else DK}" stroke="{LT if hl else (G if r == 0 else GL)}" stroke-width="{2.6 if hl or r == 0 else 1.4}"/>'
    g += MP.hatch(x0, y0, x0 + 5 * cw, y0 + rh, 8)
    for r in range(1, 7):
        g += stroke(f'<path d="M{x0 + 14} {y0 + r * rh + 23}H{x0 + 50}M{x0 + cw + 14} {y0 + r * rh + 23}H{x0 + cw + 44 + (r % 3) * 6}"/>', 2, LT if r in (3, 5) else GL)
    g += txt(205, 100, "SELECT … WHERE", 26, LT, font=MONO)
    nodes = [(490, 170), (430, 290), (550, 290), (400, 410), (460, 410), (520, 410), (580, 410)]
    for i, (x, y) in enumerate(nodes):
        g += f'<rect x="{x - 26}" y="{y - 18}" width="52" height="36" rx="4" fill="{DK}" stroke="{LT if i in (0, 1, 4) else G}" stroke-width="3"/>'
    g += stroke('<path d="M490 188L430 272M490 188L550 272M430 308L400 392M430 308L460 392M550 308L520 392M550 308L580 392"/>', 2.5)
    g += stroke('<path d="M490 188L430 272L460 392"/>', 4, LT)
    g += arrow(460, 430, 380, 300, LT, 3)
    return g + txt(490, 490, "индекс", 26, G, italic=True)


def em_cloud():
    """Бұлт, контейнерлер, көшірмелер және жүрек соғысы."""
    g = f'<path d="M140 210 A70 70 0 0 1 200 110 A95 95 0 0 1 380 90 A80 80 0 0 1 470 170 A55 55 0 0 1 460 270 H150 A60 60 0 0 1 140 210 Z" fill="{DK}" stroke="{G}" stroke-width="5"/>'
    g += txt(305, 210, "CI/CD", 34, LT, font=MONO, weight=700)
    for r in range(2):
        for c in range(3):
            x, y = 110 + c * 140, 300 + r * 100
            g += f'<rect x="{x}" y="{y}" width="110" height="74" rx="4" fill="{DK}" stroke="{LT if (r, c) == (0, 1) else G}" stroke-width="3"/>'
            g += stroke("".join(f'<path d="M{x + 18 + k * 18} {y + 10}V{y + 64}"/>' for k in range(5)), 1.6, GL)
    g += stroke('<path d="M305 270V300"/>', 3)
    pts = "40,540 160,540 190,540 210,490 235,580 255,520 270,540 400,540 420,500 440,570 455,540 560,540"
    return g + f'<polyline points="{pts}" fill="none" stroke="{LT}" stroke-width="3.5" stroke-linejoin="round"/>'


def em_gamedev():
    """Ойын циклі және A* жолы."""
    g = f'<circle cx="300" cy="200" r="140" fill="none" stroke="{GL}" stroke-width="2" stroke-dasharray="6 8"/>'
    labels = ["кіріс", "физика", "логика", "сурет"]
    for i, lab in enumerate(labels):
        a = math.radians(-90 + i * 90)
        x, y = 300 + 140 * math.cos(a), 200 + 140 * math.sin(a)
        g += f'<rect x="{x - 62}" y="{y - 24}" width="124" height="48" rx="24" fill="{DK}" stroke="{G}" stroke-width="3"/>' + txt(x, y + 8, lab, 22, LT if i == 1 else G, italic=True)
        b = math.radians(-90 + i * 90 + 45)
        bx, by, tx, ty = 300 + 140 * math.cos(b), 200 + 140 * math.sin(b), -math.sin(b), math.cos(b)   # сағат тілімен жанама
        g += arrow(round(bx - 16 * tx, 1), round(by - 16 * ty, 1), round(bx + 12 * tx, 1), round(by + 12 * ty, 1), G, 3)
    g += txt(300, 212, "60 FPS", 30, LT, font=MONO, weight=700)
    walls = {(3, 0), (3, 1), (3, 2), (6, 1), (6, 2), (6, 3)}
    x0, y0, s = 60, 390, 60
    for r in range(4):
        for c in range(8):
            g += f'<rect x="{x0 + c * s}" y="{y0 + r * 45}" width="{s}" height="45" fill="{DK}" stroke="{GL}" stroke-width="1.2"/>'
            if (c, r) in walls:
                g += MP.hatch(x0 + c * s, y0 + r * 45, x0 + c * s + s, y0 + r * 45 + 45, 7)
    path = [(0, 0), (1, 0), (2, 0), (2, 1), (2, 2), (2, 3), (3, 3), (4, 3), (5, 3), (5, 2), (5, 1), (5, 0), (6, 0), (7, 0), (7, 1), (7, 2), (7, 3)]
    pts = " ".join(f"{x0 + c * s + s / 2},{y0 + r * 45 + 22.5}" for c, r in path)
    g += f'<polyline points="{pts}" fill="none" stroke="{LT}" stroke-width="4" stroke-linejoin="round"/>'
    return g + f'<circle cx="{x0 + 30}" cy="{y0 + 22.5}" r="9" fill="{LT}"/><rect x="{x0 + 7 * s + 18}" y="{y0 + 3 * 45 + 10}" width="24" height="24" fill="{LT}"/>'


def em_engineering():
    """AND элементі → чип → роботтың қолы."""
    g = stroke('<path d="M30 230H80M30 290H80"/>', 3) + f'<path d="M80 200 V320 H120 A60 60 0 0 0 120 200 Z" fill="{DK}" stroke="{G}" stroke-width="4"/>'
    g += stroke('<path d="M180 260H220"/>', 3) + txt(110, 350, "AND", 20, G, font=MONO)
    g += f'<rect x="220" y="180" width="160" height="160" rx="8" fill="{DK}" stroke="{G}" stroke-width="5"/><rect x="250" y="210" width="100" height="100" fill="none" stroke="{GL}" stroke-width="2"/>'
    g += MP.hatch(254, 214, 346, 306, 8) + txt(300, 270, "CPU", 30, LT, font=MONO, weight=700)
    pins = "".join(f'<path d="M{236 + k * 22} 180V160M{236 + k * 22} 340V360M220 {196 + k * 22}H200M380 {196 + k * 22}H400"/>' for k in range(7))
    g += stroke(pins, 2.5)
    g += stroke('<path d="M400 260H440V440H490V470"/>', 3, GL)
    g += f'<rect x="430" y="470" width="120" height="40" rx="6" fill="{DK}" stroke="{G}" stroke-width="4"/>'
    g += stroke('<path d="M490 470L470 360L540 250"/>', 10) + stroke('<path d="M490 470L470 360L540 250"/>', 4, DK)
    g += f'<circle cx="490" cy="470" r="12" fill="{DK}" stroke="{G}" stroke-width="4"/><circle cx="470" cy="360" r="11" fill="{DK}" stroke="{G}" stroke-width="4"/><circle cx="540" cy="250" r="10" fill="{LT}"/>'
    g += stroke('<path d="M540 250L520 210M540 250L575 222"/>', 5, LT)
    return g + txt(250, 570, "бит → команда → қозғалыс", 26, G, italic=True) + txt(130, 410, "сенсор · ADC · PID", 20, GL, font=MONO)


def em_career():
    """Төрт белесі бар жол және ту."""
    road = "M60 560 C200 540 120 430 260 410 S300 300 420 280 S380 170 520 120"
    g = f'<path d="{road}" fill="none" stroke="{G}" stroke-width="44" stroke-linecap="round" opacity=".22"/>'
    g += f'<path d="{road}" fill="none" stroke="{G}" stroke-width="3" stroke-dasharray="14 12"/>'
    stops = [(110, 548, "дағды"), (260, 410, "README"), (420, 280, "түйіндеме"), (470, 180, "STAR")]
    for i, (x, y, lab) in enumerate(stops):
        g += f'<circle cx="{x}" cy="{y}" r="20" fill="{DK}" stroke="{LT if i == 3 else G}" stroke-width="4"/>' + txt(x, y + 7, str(i + 1), 20, LT, weight=700)
        g += txt(x + 32, y + 8, lab, 22, G, italic=True, anchor="start") if i < 2 else txt(x - 32, y + 8, lab, 22, G, italic=True, anchor="end")
    g += stroke('<path d="M520 120V30"/>', 4) + f'<path d="M520 32 L580 50 L520 70 Z" fill="{LT}"/>'
    return g + txt(470, 108, "оффер", 22, LT, italic=True, anchor="end")


def em_business():
    """Lean Canvas-тың тоғыз ұяшығы және өсу сызығы."""
    x0, y0, w, h = 40, 90, 520, 330
    c = w / 5
    g = f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" fill="{DK}" stroke="{G}" stroke-width="4"/>'
    top = h * 0.7
    g += stroke(f'<path d="M{x0 + c} {y0}V{y0 + top}M{x0 + 2 * c} {y0}V{y0 + top}M{x0 + 3 * c} {y0}V{y0 + top}M{x0 + 4 * c} {y0}V{y0 + top}'
                f'M{x0} {y0 + top}H{x0 + w}M{x0 + w / 2} {y0 + top}V{y0 + h}M{x0 + c} {y0 + top / 2}H{x0 + 2 * c}M{x0 + 3 * c} {y0 + top / 2}H{x0 + 4 * c}"/>', 2.4)
    g += MP.hatch(int(x0 + 2 * c) + 3, y0 + 3, int(x0 + 3 * c) - 3, int(y0 + top) - 3, 8)
    names = [("мәселе", x0 + c / 2, y0 + 40), ("шешім", x0 + 1.5 * c, y0 + 40), ("құндылық", x0 + 2.5 * c, y0 + 40), ("артықшылық", x0 + 3.5 * c, y0 + 40), ("клиент", x0 + 4.5 * c, y0 + 40),
             ("өлшем", x0 + 1.5 * c, y0 + top / 2 + 40), ("арна", x0 + 3.5 * c, y0 + top / 2 + 40), ("шығын", x0 + w / 4, y0 + top + 50), ("табыс", x0 + 3 * w / 4, y0 + top + 50)]
    g += "".join(txt(x, y, n, 17 if len(n) > 8 else 19, LT if n == "құндылық" else G, italic=True) for n, x, y in names)
    pts = "40,560 140,548 220,530 300,520 380,486 460,450 560,380"
    return g + f'<polyline points="{pts}" fill="none" stroke="{LT}" stroke-width="4"/>' + f'<circle cx="560" cy="380" r="8" fill="{LT}"/>' + txt(60, 520, "LTV / CAC", 22, G, font=MONO, anchor="start")


def em_global():
    """Глобус, уақыт белдеулері және қалаларды қосатын доға."""
    g = f'<circle cx="300" cy="300" r="220" fill="{DK}" stroke="{G}" stroke-width="5"/>'
    g += stroke("".join(f'<ellipse cx="300" cy="300" rx="{rx}" ry="220"/>' for rx in (60, 130, 190)), 1.8, GL)
    g += stroke("".join(f'<path d="M{300 - math.sqrt(220 ** 2 - dy ** 2):.1f} {300 + dy}H{300 + math.sqrt(220 ** 2 - dy ** 2):.1f}"/>' for dy in (-150, -75, 0, 75, 150)), 1.8, GL)
    cities = [(150, 240, "UTC−5"), (330, 200, "UTC+1"), (455, 255, "UTC+5")]
    g += f'<path d="M150 240 Q240 110 330 200 Q395 160 455 255" fill="none" stroke="{LT}" stroke-width="3.5" stroke-dasharray="10 8"/>'
    for x, y, lab in cities:
        g += f'<circle cx="{x}" cy="{y}" r="10" fill="{LT}"/>' + txt(x, y + 40, lab, 20, G, font=MONO)
    return g + f'<path d="M392 168 l18 -6 l-6 18 z" fill="{LT}"/>' + txt(300, 575, "09:00 · 14:00 · 21:00", 24, G, font=MONO)


def em_design():
    """Қошқар мүйіз оюы: төрт есе айналу симметриясы, осьтер және тор."""
    horn = "M300 300 C300 230 330 190 372 190 C410 190 428 222 418 250 C410 272 384 278 370 264 C358 252 362 234 378 232"
    motif = f'<path d="{horn}"/><path d="{horn}" transform="translate(600 0) scale(-1 1)"/>'
    g = stroke('<path d="M300 40V560M40 300H560M90 90L510 510M510 90L90 510"/>', 1.4, GL)
    g += f'<g fill="none" stroke-dasharray="4 7" stroke="{GL}" stroke-width="1.2"><rect x="100" y="100" width="400" height="400"/><circle cx="300" cy="300" r="250"/></g>'
    g += f'<g fill="none" stroke="{G}" stroke-width="7" stroke-linecap="round">' + "".join(f'<g transform="rotate({k * 90} 300 300)">{motif}</g>' for k in range(4)) + "</g>"
    g += f'<g fill="none" stroke="{DK}" stroke-width="2.4" stroke-linecap="round">' + "".join(f'<g transform="rotate({k * 90} 300 300)">{motif}</g>' for k in range(4)) + "</g>"
    g += f'<rect x="282" y="282" width="36" height="36" transform="rotate(45 300 300)" fill="{LT}"/>'
    return g + txt(300, 590, "симметрия 4 · контраст 7 : 1", 22, G, font=MONO)


def em_research():
    """Қоңырау қисығы, p-мәннің аймағы, H0 мен H1."""
    base, top, cx, sd = 470, 150, 270, 80
    f = lambda x: base - (base - top) * math.exp(-((x - cx) / sd) ** 2 / 2)  # noqa: E731
    pts = " ".join(f"{x},{f(x):.1f}" for x in range(30, 571, 6))
    tail = " ".join(f"{x},{f(x):.1f}" for x in range(420, 571, 6))
    g = f'<polygon points="420,{base} {tail} 570,{base}" fill="#2a2012"/>'
    g += MP.hatch(420, 380, 570, base, 7)
    g += stroke(f'<path d="M30 {base}H570M{cx} {base}V{top - 10}"/>', 2, GL)
    g += f'<polyline points="{pts}" fill="none" stroke="{G}" stroke-width="4.5"/>'
    g += stroke(f'<path d="M420 {base}V{f(420) - 30:.1f}"/>', 3, LT) + txt(500, 360, "p", 34, LT, italic=True)
    g += txt(cx, 120, "H₀", 30, G, italic=True) + txt(470, 250, "H₁", 30, LT, italic=True)
    g += f'<circle cx="160" cy="230" r="70" fill="none" stroke="{G}" stroke-width="5"/>' + stroke('<path d="M110 280L50 340"/>', 12) + stroke('<path d="M110 280L50 340"/>', 5, DK)
    return g + txt(300, 540, "t = 2.41 · p = 0.019", 24, G, font=MONO)


def em_finance():
    """Күрделі пайыз: өсетін тиын бағаналары, экспонента, теңге белгісі және формула."""
    g = f'<circle cx="130" cy="150" r="86" fill="{DK}" stroke="{G}" stroke-width="5"/><circle cx="130" cy="150" r="70" fill="none" stroke="{GL}" stroke-width="2"/>'
    g += stroke('<path d="M92 112H168M92 136H168M130 136V200"/>', 9, LT)
    base, xs = 470, (250, 320, 390, 460, 530)
    for i, x in enumerate(xs):
        n = round(1.6 ** (i + 1))
        for k in range(n):
            y = base - k * 15
            g += f'<ellipse cx="{x}" cy="{y}" rx="26" ry="8" fill="{DK}" stroke="{LT if k == n - 1 else G}" stroke-width="3"/>'
    pts = " ".join(f"{x:.0f},{base - 15 * (1.6 ** (1 + (x - 250) / 70)) - 22:.1f}" for x in range(230, 551, 10))
    g += stroke(f'<path d="M210 {base + 14}H560"/>', 2.5, GL)
    g += f'<polyline points="{pts}" fill="none" stroke="{LT}" stroke-width="4" stroke-dasharray="10 8"/>'
    g += txt(300, 300, "72 / r", 28, G, italic=True)
    return g + txt(300, 560, "S = P (1 + r)ⁿ", 30, G, font=MONO)


def em_ailit():
    """ЖИ сауаттылығы: бастауыштан 11-сыныпқа дейінгі үш баспалдақ, үстінде нейрон, ортада робот-бет."""
    g = f'<rect x="200" y="120" width="200" height="150" rx="34" fill="{DK}" stroke="{G}" stroke-width="5"/>'
    g += f'<circle cx="255" cy="195" r="18" fill="{LT}"/><circle cx="345" cy="195" r="18" fill="{LT}"/>'
    g += stroke('<path d="M300 120V78M270 240H330"/>', 6, G) + f'<circle cx="300" cy="70" r="12" fill="{DK}" stroke="{LT}" stroke-width="4"/>'
    for i, (x, w) in enumerate(((120, 120), (240, 120), (360, 120))):
        y = 470 - i * 60
        g += f'<rect x="{x}" y="{y}" width="{w}" height="{520 - y}" fill="{DK}" stroke="{LT if i == 2 else G}" stroke-width="3.5"/>'
    g += txt(180, 505, "1-4", 26, G, italic=True) + txt(300, 505, "5-9", 26, G, italic=True) + txt(420, 505, "10-11", 26, LT, italic=True)
    return g + txt(300, 560, "z = w·x + b", 28, G, font=MONO)


def em_automation():
    """Триггер → қадам → шешім → автомат не адам; тісті доңғалақ."""
    g = f'<circle cx="80" cy="140" r="38" fill="{DK}" stroke="{G}" stroke-width="4"/><path d="M84 112 L66 146 H82 L74 170 L96 132 H80 Z" fill="{LT}"/>'
    g += arrow(118, 140, 180, 140)
    g += f'<rect x="180" y="108" width="150" height="64" rx="8" fill="{DK}" stroke="{G}" stroke-width="3.5"/>' + txt(255, 148, "өтінім", 22, G, italic=True)
    g += arrow(255, 172, 255, 230)
    g += f'<path d="M255 230 L335 300 L255 370 L175 300 Z" fill="{DK}" stroke="{LT}" stroke-width="4"/>' + txt(255, 308, "ереже?", 22, LT, italic=True)
    g += arrow(335, 300, 400, 300) + arrow(255, 370, 255, 430)
    g += f'<rect x="400" y="268" width="160" height="64" rx="8" fill="{DK}" stroke="{G}" stroke-width="3.5"/>' + txt(480, 308, "автомат", 22, G, italic=True)
    g += f'<rect x="175" y="430" width="160" height="64" rx="8" fill="{DK}" stroke="{G}" stroke-width="3.5"/>' + txt(255, 470, "адам растайды", 20, G, italic=True)
    teeth = "".join(f'<rect x="473" y="62" width="14" height="22" transform="rotate({k * 45} 480 130)"/>' for k in range(8))
    g += f'<g fill="{G}">{teeth}</g><circle cx="480" cy="130" r="46" fill="{DK}" stroke="{G}" stroke-width="5"/><circle cx="480" cy="130" r="16" fill="none" stroke="{LT}" stroke-width="4"/>'
    return g + txt(300, 570, "SIPOC → тар жер → ROI", 24, G, font=MONO)


def em_mobile():
    """Смартфон, виджеттер ағашы және желі сигналы."""
    g = f'<rect x="170" y="40" width="260" height="520" rx="38" fill="{DK}" stroke="{G}" stroke-width="5"/><rect x="190" y="90" width="220" height="420" rx="6" fill="none" stroke="{GL}" stroke-width="2"/>'
    g += f'<rect x="265" y="58" width="70" height="14" rx="7" fill="{GL}"/><rect x="262" y="530" width="76" height="8" rx="4" fill="{GL}"/>'
    g += f'<rect x="206" y="108" width="188" height="44" rx="4" fill="#2a2012" stroke="{G}" stroke-width="2.5"/>' + txt(300, 137, "Әдет", 22, LT, weight=700)
    for k in range(4):
        y = 172 + k * 62
        g += f'<rect x="206" y="{y}" width="188" height="50" rx="6" fill="none" stroke="{G}" stroke-width="2.5"/><circle cx="230" cy="{y + 25}" r="10" fill="{LT if k < 2 else "none"}" stroke="{LT}" stroke-width="2.5"/>'
        g += stroke(f'<path d="M252 {y + 20}H{360 - k * 12}M252 {y + 32}H{320 - k * 6}"/>', 2, GL)
    g += f'<rect x="246" y="438" width="108" height="46" rx="23" fill="{G}"/>' + txt(300, 468, "+", 30, DK, weight=700)
    g += stroke('<path d="M470 150 A60 60 0 0 1 530 210M470 180 A30 30 0 0 1 500 210"/>', 4, LT) + f'<circle cx="470" cy="210" r="7" fill="{LT}"/>'
    tree = '<path d="M70 300H120M70 300V420M70 360H120M70 420H120"/>'
    return g + stroke(tree, 2.5) + txt(96, 290, "Column", 16, G, font=MONO) + txt(130, 365, "Row", 16, G, font=MONO, anchor="start") + txt(46, 470, "null-safe", 18, GL, font=MONO, anchor="start")


def em_qa():
    """Тест пирамидасы және үлкейткіш астындағы қате."""
    g = ""
    tiers = [(60, 470, 300, 540, "unit"), (110, 395, 250, 465, "API"), (160, 320, 200, 390, "E2E")]
    for x, y, wd, y2, lab in tiers:
        inset = (y2 - y) * 0.35
        g += f'<path d="M{x} {y2} L{x + wd} {y2} L{x + wd - inset} {y} L{x + inset} {y} Z" fill="{DK}" stroke="{G}" stroke-width="3.5"/>'
        g += txt(x + wd / 2, (y + y2) / 2 + 8, lab, 22, LT if lab == "unit" else G, font=MONO)
    g += f'<circle cx="420" cy="230" r="120" fill="{DK}" stroke="{G}" stroke-width="6"/><circle cx="420" cy="230" r="106" fill="none" stroke="{GL}" stroke-width="1.6"/>'
    g += stroke('<path d="M505 315L575 385"/>', 18) + stroke('<path d="M505 315L575 385"/>', 8, DK)
    g += f'<ellipse cx="420" cy="245" rx="34" ry="46" fill="#2a2012" stroke="{LT}" stroke-width="4"/><circle cx="420" cy="188" r="18" fill="#2a2012" stroke="{LT}" stroke-width="4"/>'
    legs = "".join(f'<path d="M{420 + s * 32} {220 + k * 26} L{420 + s * 62} {206 + k * 30}"/>' for s in (-1, 1) for k in range(3))
    g += stroke(legs + '<path d="M410 172 L396 146 M430 172 L444 146 M420 205 V290"/>', 3.5, LT)
    return g + txt(386, 440, "шекара: 17 | 18", 24, G, font=MONO, anchor="start") + txt(180, 300, "мутант ұсталды", 22, G, italic=True)


def em_examlab():
    """Емтихан билеті: нөмір, код жолдары, белгілер және 80% мөрі."""
    g = f'<path d="M110 50 H450 L500 100 V560 H110 Z" fill="{DK}" stroke="{G}" stroke-width="5"/><path d="M450 50 V100 H500" fill="none" stroke="{G}" stroke-width="3"/>'
    g += txt(140, 108, "Билет № 4 0 1 7 2 9", 24, LT, font=MONO, anchor="start")
    g += stroke('<path d="M140 128H470"/>', 1.6, GL)
    lines = ["int s = 0;", "for (int i = 1; i < n; i++)", "    s += a[i] % 3;", "cout << s;"]
    g += "".join(txt(150, 180 + k * 40, ln.replace("<", "&lt;"), 21, G, font=MONO, anchor="start") for k, ln in enumerate(lines))
    for k in range(3):
        y = 370 + k * 52
        g += f'<rect x="150" y="{y}" width="30" height="30" rx="3" fill="none" stroke="{G}" stroke-width="3"/>' + stroke(f'<path d="M190 {y + 15}H{390 - k * 40}"/>', 2, GL)
        if k < 2:
            g += stroke(f'<path d="M156 {y + 15} l8 9 l14 -20"/>', 4, LT)
    g += f'<circle cx="430" cy="470" r="62" fill="none" stroke="{LT}" stroke-width="4" transform="rotate(-12 430 470)"/><circle cx="430" cy="470" r="50" fill="none" stroke="{LT}" stroke-width="1.6"/>'
    return g + f'<g transform="rotate(-12 430 470)">{txt(430, 482, "80%", 34, LT, font=MONO, weight=700)}</g>'


def em_codeexam():
    """Жад қораптары, трасса кестесі және шығыс жолағы (ағылшынша академия)."""
    g = ""
    boxes = [("int", "a", "7"), ("int", "b", "2"), ("double", "d", "3.0")]
    for i, (t, n, v) in enumerate(boxes):
        x = 60 + i * 170
        hl = i == 2
        g += f'<rect x="{x}" y="70" width="140" height="120" rx="6" fill="{DK}" stroke="{LT if hl else G}" stroke-width="{5 if hl else 3.5}"/>'
        g += txt(x + 70, 100, t, 18, GL, font=MONO) + txt(x + 70, 170, v, 40, LT if hl else G, font=MONO, weight=700) + txt(x + 22, 128, n, 22, G, italic=True, anchor="start")
    cols = ["line", "a", "b", "d", "out"]
    rows = [["1", "7", "", "", ""], ["2", "7", "2", "", ""], ["3", "7", "2", "3.0", ""], ["4", "", "", "", "3"]]
    x0, y0, cw, rh = 60, 250, 96, 52
    for c, name in enumerate(cols):
        g += f'<rect x="{x0 + c * cw}" y="{y0}" width="{cw}" height="{rh}" fill="#2a2012" stroke="{G}" stroke-width="2.5"/>' + txt(x0 + c * cw + cw / 2, y0 + 34, name, 20, LT, font=MONO)
    for r, row in enumerate(rows, 1):
        for c, v in enumerate(row):
            g += f'<rect x="{x0 + c * cw}" y="{y0 + r * rh}" width="{cw}" height="{rh}" fill="{DK}" stroke="{GL}" stroke-width="1.6"/>'
            if v:
                g += txt(x0 + c * cw + cw / 2, y0 + r * rh + 34, v, 21, LT if (r, c) == (3, 3) else G, font=MONO)
    return g + f'<rect x="60" y="530" width="480" height="40" rx="4" fill="none" stroke="{G}" stroke-width="2.5"/>' + txt(80, 557, "output ▸ 3", 22, LT, font=MONO, anchor="start")


def em_session():
    """Сессия академиясы: бақылаулардың күнтізбесі (РК1, РК2, сессия), кері санақ және 100 балдық баға."""
    g = f'<rect x="70" y="80" width="300" height="300" rx="14" fill="{DK}" stroke="{G}" stroke-width="5"/><path d="M70 150H370" stroke="{G}" stroke-width="3"/>'
    g += stroke('<path d="M140 55V110M300 55V110"/>', 8)
    g += txt(220, 130, "Желтоқсан", 26, LT)
    marks = {(1, 1): "РК1", (3, 2): "РК2", (4, 4): "★"}
    for r in range(4):
        for c in range(5):
            x, y = 95 + c * 54, 170 + r * 50
            m = marks.get((r, c))
            g += f'<rect x="{x}" y="{y}" width="44" height="38" rx="4" fill="{"#2a2012" if m else DK}" stroke="{LT if m else GL}" stroke-width="{3 if m else 1.4}"/>'
            if m:
                g += txt(x + 22, y + 26, m, 15 if m != "★" else 24, LT, font=MONO, weight=700)
    g += f'<circle cx="440" cy="400" r="110" fill="{DK}" stroke="{G}" stroke-width="6"/><circle cx="440" cy="400" r="96" fill="none" stroke="{GL}" stroke-width="1.6"/>'
    g += stroke('<path d="M440 400V330M440 400L490 430"/>', 7, LT)
    g += txt(440, 470, "5 күн", 22, G, italic=True)
    g += f'<rect x="70" y="460" width="240" height="90" rx="10" fill="{DK}" stroke="{LT}" stroke-width="4"/>'
    return g + txt(190, 520, "92 · A-", 40, LT, font=MONO, weight=700)


def em_trading():
    """Трейдинг академиясы: шамдар графигі, кіру сызығы, стоп (-1R) мен мақсат (+2R) - тәуекелді алдын ала өлшеу."""
    g = stroke("".join(f'<path d="M60 {90 + k * 80}H540"/>' for k in range(6)), 1, "#3a2c18")
    bars = ((90, 300, 360, 280, 380), (150, 350, 320, 300, 370), (210, 320, 380, 310, 400), (270, 375, 330, 315, 390),
            (330, 330, 270, 255, 345), (390, 275, 240, 220, 290), (450, 245, 190, 175, 260), (510, 195, 150, 130, 210))
    for x, o, c, hi, lo in bars:
        up = c < o
        g += stroke(f'<path d="M{x} {hi}V{lo}"/>', 3, LT if up else G)
        g += f'<rect x="{x - 18}" y="{min(o, c)}" width="36" height="{max(abs(o - c), 4)}" rx="2" fill="{LT if up else DK}" stroke="{LT if up else G}" stroke-width="3"/>'
    g += stroke('<path d="M300 330H560"/>', 3, G) + stroke('<path d="M300 410H560" stroke-dasharray="12 9"/>', 3, "#c8663f")
    g += stroke('<path d="M300 170H560" stroke-dasharray="12 9"/>', 3, LT)
    g += txt(565, 175, "+2R", 24, LT, font=MONO, weight=700, anchor="end") + txt(565, 440, "−1R", 24, "#e08a62", font=MONO, weight=700, anchor="end")
    return g + txt(60, 520, "1% тәуекел", 30, G, italic=True, anchor="start")


def em_stocks():
    """Акциялар академиясы: акция куәлігі, 20 компанияның себеті (дөңгелек) және ұзақ мерзімді өсу сызығы."""
    g = f'<rect x="50" y="70" width="320" height="220" rx="10" fill="{DK}" stroke="{G}" stroke-width="5"/><rect x="64" y="84" width="292" height="192" rx="6" fill="none" stroke="{GL}" stroke-width="1.6"/>'
    g += txt(210, 140, "АКЦИЯ", 34, LT, weight=700) + txt(210, 185, "1 / 1 000 000", 26, G, font=MONO) + stroke('<path d="M110 225H310"/>', 2, GL) + txt(210, 258, "иесінің үлесі", 20, G, italic=True)
    cx, cy, r = 440, 250, 110
    for k in range(20):
        a0, a1 = math.radians(k * 18 - 90), math.radians((k + 1) * 18 - 90)
        x0, y0, x1, y1 = cx + r * math.cos(a0), cy + r * math.sin(a0), cx + r * math.cos(a1), cy + r * math.sin(a1)
        g += f'<path d="M{cx} {cy}L{x0:.1f} {y0:.1f}A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}Z" fill="{LT if k == 0 else DK}" stroke="{G}" stroke-width="2"/>'
    g += f'<circle cx="{cx}" cy="{cy}" r="40" fill="{DK}" stroke="{G}" stroke-width="3"/>' + txt(cx, cy + 9, "20", 28, LT, font=MONO, weight=700)
    pts = [(60, 520), (120, 500), (170, 515), (230, 470), (290, 485), (350, 430), (410, 445), (470, 390), (540, 360)]
    g += stroke(f'<path d="M50 560H560"/>', 2.5, GL)
    g += f'<polyline points="{" ".join(f"{x},{y}" for x, y in pts)}" fill="none" stroke="{LT}" stroke-width="5" stroke-linejoin="round"/>'
    return g + txt(540, 340, "10+ жыл", 26, G, italic=True, anchor="end")


def em_sat():
    """Координаталық тор, түзу мен парабола және жауап дөңгелектері."""
    g = stroke("".join(f'<path d="M{60 + k * 48} 60V420"/>' for k in range(11)) + "".join(f'<path d="M60 {60 + k * 45}H540"/>' for k in range(9)), 1, "#3a2c18")
    g += stroke('<path d="M60 240H540M300 60V420"/>', 2.5, GL)
    sy = lambda x: 240 - (x * x - 4) * 22  # noqa: E731  y = x² − 4, бір бірлік: x - 48 px, y - 22 px
    par = " ".join(f"{300 + x * 48:.1f},{sy(x):.1f}" for x in [k / 8 for k in range(-40, 41)] if 60 <= sy(x) <= 420)
    g += f'<polyline points="{par}" fill="none" stroke="{G}" stroke-width="4.5"/>'
    g += stroke('<path d="M108 420L540 132"/>', 3.5, LT)
    g += f'<circle cx="{300 - 96}" cy="240" r="8" fill="{LT}"/><circle cx="{300 + 96}" cy="240" r="8" fill="{LT}"/>'
    g += txt(470, 400, "y = x² − 4", 22, G, font=MONO)
    for i, ch in enumerate("ABCD"):
        x = 150 + i * 100
        filled = ch == "C"
        g += f'<circle cx="{x}" cy="510" r="32" fill="{LT if filled else DK}" stroke="{G}" stroke-width="4"/>' + txt(x, 520, ch, 28, DK if filled else G, weight=700)
    return g


def em_ielts():
    """Сөйлеу көпіршігі, ашық кітап және 1-9 балл шкаласы."""
    g = f'<path d="M50 80 H300 A20 20 0 0 1 320 100 V250 A20 20 0 0 1 300 270 H140 L90 320 L100 270 H70 A20 20 0 0 1 50 250 V100 A20 20 0 0 1 70 80 Z" fill="{DK}" stroke="{G}" stroke-width="4.5"/>'
    g += txt(185, 155, "Well, I'd say…", 24, LT, italic=True) + stroke('<path d="M90 195H280M90 230H230"/>', 2, GL)
    g += f'<path d="M340 270 Q420 240 470 270 Q520 240 560 270 V410 Q520 380 470 410 Q420 380 340 410 Z" fill="{DK}" stroke="{G}" stroke-width="4"/>'
    g += stroke('<path d="M470 270V410"/>', 3) + stroke("".join(f'<path d="M{360} {296 + k * 24}H{450}M{490} {296 + k * 24}H{545}"/>' for k in range(4)), 1.6, GL)
    g += stroke('<path d="M410 120 a40 40 0 0 1 80 0 v40"/>', 5) + f'<rect x="398" y="150" width="24" height="48" rx="8" fill="{G}"/><rect x="478" y="150" width="24" height="48" rx="8" fill="{G}"/>'
    for b in range(1, 10):
        x = 60 + (b - 1) * 60
        hl = b == 7
        g += f'<rect x="{x - 24}" y="{530 - b * 7}" width="48" height="{b * 7 + 10}" fill="{LT if hl else DK}" stroke="{G}" stroke-width="2.5"/>' + txt(x, 568, str(b), 22, LT if hl else G, font=MONO, weight=700 if hl else 400)
    return g + txt(40, 450, "Band", 24, G, italic=True, anchor="start")


def em_world():
    """Глобус, екі валюта және теңгерілген кітап: әлемдік банк симуляторы."""
    g = f'<circle cx="300" cy="250" r="170" fill="{DK}" stroke="{G}" stroke-width="5"/>'
    g += stroke('<ellipse cx="300" cy="250" rx="70" ry="170"/><ellipse cx="300" cy="250" rx="130" ry="170"/><path d="M130 250H470M150 165H450M150 335H450"/>', 2, GL)
    g += f'<circle cx="140" cy="430" r="58" fill="{DK}" stroke="{LT}" stroke-width="4"/>' + txt(140, 448, "₸", 50, LT, weight=700)
    g += f'<circle cx="460" cy="430" r="58" fill="{DK}" stroke="{LT}" stroke-width="4"/>' + txt(460, 448, "$", 50, LT, weight=700)
    g += arrow(205, 418, 392, 418, LT) + arrow(395, 448, 208, 448, G)
    g += f'<rect x="200" y="490" width="200" height="56" rx="6" fill="{DK}" stroke="{G}" stroke-width="3"/>' + stroke('<path d="M300 494V542"/>', 2, GL)
    return g + txt(250, 525, "Дт", 22, G, font=MONO) + txt(350, 525, "Кт", 22, G, font=MONO) + txt(300, 585, "Дт = Кт", 24, G, font=MONO)


def em_agi():
    """Нейрон желісінің үш қабаты және бір нейронға шоғырланған attention доғалары."""
    lay = [(120, [160, 260, 360, 460]), (300, [130, 230, 330, 430, 530]), (480, [210, 310, 410])]
    lines = "".join(f'<path d="M{x1} {y1}L{x2} {y2}"/>' for (x1, ys1), (x2, ys2) in zip(lay, lay[1:]) for y1 in ys1 for y2 in ys2)
    g = stroke(lines, 1.4, GL)
    g += stroke('<path d="M120 160 Q300 40 480 310"/><path d="M120 460 Q300 600 480 310"/>', 3.5, LT)
    for k, (x, ys) in enumerate(lay):
        g += "".join(f'<circle cx="{x}" cy="{y}" r="{26 if k == 1 else 30}" fill="{DK}" stroke="{LT if (x, y) == (480, 310) else G}" stroke-width="4"/>' for y in ys)
    return g + txt(480, 318, "∑", 26, LT, weight=700) + txt(300, 585, "softmax(QKᵀ/√d)·V", 26, G, font=MONO)


def em_robotics():
    """Екі буынды манипулятор, жұмыс аймағының доғасы және тордағы жол."""
    g = stroke('<path d="M60 520 A300 300 0 0 1 400 180"/>', 2, GL) + stroke('<path d="M140 520 A200 200 0 0 1 330 330"/>', 1.6, GL)
    g += f'<rect x="80" y="500" width="160" height="40" rx="6" fill="{DK}" stroke="{G}" stroke-width="4"/>'
    g += stroke('<path d="M160 500 L250 330 L420 300"/>', 16) + stroke('<path d="M160 500 L250 330 L420 300"/>', 8, DK)
    g += "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{DK}" stroke="{LT}" stroke-width="4"/>' for x, y, r in ((160, 500, 22), (250, 330, 18)))
    g += stroke('<path d="M420 300 l26 -22 M420 300 l28 20"/>', 6, LT)
    cells = "".join(f'<rect x="{380 + i * 40}" y="{400 + j * 40}" width="40" height="40"/>' for i in range(5) for j in range(4))
    g += stroke(cells, 1.4, GL) + stroke('<path d="M400 420 H480 V500 H560 V540"/>', 4, LT)
    return g + f'<rect x="460" y="440" width="40" height="40" fill="{G}"/>' + txt(300, 590, "θ₁, θ₂ → (x, y)", 24, G, font=MONO)


def em_quantum():
    """Блох сферасы: осьтер, күй векторы және кет-жазу."""
    g = f'<circle cx="300" cy="280" r="190" fill="{DK}" stroke="{G}" stroke-width="5"/>'
    g += stroke('<ellipse cx="300" cy="280" rx="190" ry="56"/>', 2, GL) + stroke('<path d="M300 80V480M100 280H500"/>', 1.8, GL)
    g += arrow(300, 280, 420, 150, LT, 5) + f'<circle cx="300" cy="280" r="9" fill="{LT}"/>'
    g += stroke('<path d="M420 150 L420 300" stroke-dasharray="8 8"/>', 2, GL)
    g += txt(300, 66, "|0⟩", 30, LT, font=MONO, weight=700) + txt(300, 520, "|1⟩", 30, G, font=MONO, weight=700) + txt(440, 140, "|ψ⟩", 28, LT, font=MONO, anchor="start")
    return g + txt(300, 580, "α|0⟩ + β|1⟩", 28, G, font=MONO)


def em_future():
    """Күн, жел диірмені, қала сұлбасы және орбитадағы спутник."""
    g = stroke('<ellipse cx="300" cy="200" rx="230" ry="70" transform="rotate(-14 300 200)"/>', 2, GL)
    g += f'<circle cx="300" cy="200" r="64" fill="{DK}" stroke="{LT}" stroke-width="5"/>'
    g += stroke("".join(f'<path d="M{300 + 80 * math.cos(k * 0.785):.1f} {200 + 80 * math.sin(k * 0.785):.1f}L{300 + 100 * math.cos(k * 0.785):.1f} {200 + 100 * math.sin(k * 0.785):.1f}"/>' for k in range(8)), 4, LT)
    g += f'<rect x="512" y="118" width="26" height="16" fill="{G}"/>' + stroke('<path d="M500 126H550"/>', 3)
    city = [(70, 400, 50, 140), (130, 360, 60, 180), (200, 420, 44, 120), (250, 330, 56, 210), (320, 390, 50, 150), (380, 350, 64, 190)]
    g += "".join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{DK}" stroke="{G}" stroke-width="3"/>' for x, y, w, h in city)
    g += stroke("".join(f'<path d="M{x + 12} {y + 24 + k * 34}H{x + w - 12}"/>' for x, y, w, _h in city for k in range(3)), 1.6, GL)
    g += stroke('<path d="M490 540V360"/>', 5) + f'<circle cx="490" cy="360" r="8" fill="{LT}"/>'
    g += stroke('<path d="M490 360 L490 280 M490 360 L560 400 M490 360 L420 400"/>', 5, LT)
    return g + stroke('<path d="M40 540H560"/>', 4) + txt(300, 590, "жүйе: кіріс → кері байланыс", 22, G, italic=True)


def em_waves():
    """8D академиясы (толқын мен дыбыс): сегіз бөлікті сегіз бұрыш, ортасында домбыраның ішегіндегі тұрғын толқын."""
    cx, cy, R, r = 300, 270, 230, 150
    g = ""
    for k in range(8):
        a0, a1 = math.radians(-112.5 + k * 45), math.radians(-67.5 + k * 45)
        p = [(cx + R * math.cos(a0), cy + R * math.sin(a0)), (cx + R * math.cos(a1), cy + R * math.sin(a1)),
             (cx + r * math.cos(a1), cy + r * math.sin(a1)), (cx + r * math.cos(a0), cy + r * math.sin(a0))]
        g += f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="{LT if k < 5 else DK}" stroke="{G}" stroke-width="3"/>'
        mx, my = cx + (R + r) / 2 * math.cos(math.radians(-90 + k * 45)), cy + (R + r) / 2 * math.sin(math.radians(-90 + k * 45))
        g += txt(mx, my + 9, f"{k + 1}D", 26, DK if k < 5 else G, font=MONO, weight=700)
    g += f'<circle cx="{cx}" cy="{cy}" r="{r - 12}" fill="{DK}" stroke="{GL}" stroke-width="2"/>'
    up = " ".join(f"{cx - 110 + x:.1f},{cy - 46 * math.sin(3 * math.pi * x / 220):.1f}" for x in range(0, 221, 4))
    dn = " ".join(f"{cx - 110 + x:.1f},{cy + 46 * math.sin(3 * math.pi * x / 220):.1f}" for x in range(0, 221, 4))
    g += f'<polyline points="{up}" fill="none" stroke="{LT}" stroke-width="5"/><polyline points="{dn}" fill="none" stroke="{GL}" stroke-width="2.5"/>'
    g += "".join(f'<circle cx="{cx - 110 + k * 220 / 3:.1f}" cy="{cy}" r="7" fill="{G}"/>' for k in range(4))
    return g + txt(300, 560, "f = n / 2L · √(F / μ)", 26, G, font=MONO)


def em_se():
    """8D университеті, SE: изометриялық куб (3D), ішінде үш алгоритмнің мұнарасы - log n, n, n²."""
    cx, cy = 300, 300
    g = (f'<polygon points="{cx},{cy - 210} {cx + 200},{cy - 95} {cx + 200},{cy + 135} {cx},{cy + 250} {cx - 200},{cy + 135} {cx - 200},{cy - 95}" fill="{DK}" stroke="{G}" stroke-width="4"/>'
         f'<path d="M{cx - 200} {cy - 95}L{cx} {cy + 20}L{cx + 200} {cy - 95}M{cx} {cy + 20}V{cy + 250}" fill="none" stroke="{GL}" stroke-width="2"/>')
    for k, (h, col) in enumerate(((40, GL), (95, G), (170, LT))):
        x = cx - 110 + k * 110
        g += f'<rect x="{x - 30}" y="{cy + 150 - h}" width="60" height="{h}" fill="{col}" stroke="{G}" stroke-width="2"/>'
        g += txt(x, cy + 185, ("log n", "n", "n²")[k], 22, G, font=MONO, weight=700)
    return g + txt(300, 590, "O(log n) < O(n) < O(n²)", 24, G, font=MONO)


def em_is():
    """8D университеті, IS: дерекқордың үш дискісі және B-ағаштың үш деңгейі."""
    g = ""
    for k in range(3):
        y = 120 + k * 70
        g += f'<ellipse cx="190" cy="{y + 60}" rx="110" ry="30" fill="{DK}" stroke="{G}" stroke-width="3"/>'
    g += f'<ellipse cx="190" cy="180" rx="110" ry="30" fill="{LT}" stroke="{G}" stroke-width="3"/>'
    g += f'<path d="M80 180v140M300 180v140" stroke="{G}" stroke-width="3" fill="none"/>'
    nodes = [(450, 150)] + [(370 + 80 * i, 280) for i in range(3)] + [(340 + 40 * i, 410) for i in range(6)]
    for i in range(1, 4):
        g += f'<path d="M450 150L{nodes[i][0]} {nodes[i][1]}" stroke="{GL}" stroke-width="2.5"/>'
    for j in range(4, 10):
        p = nodes[1 + (j - 4) // 2]
        g += f'<path d="M{p[0]} {p[1]}L{nodes[j][0]} {nodes[j][1]}" stroke="{GL}" stroke-width="2"/>'
    g += "".join(f'<rect x="{x - 18}" y="{y - 12}" width="36" height="24" rx="4" fill="{LT if i == 0 else DK}" stroke="{G}" stroke-width="2.5"/>' for i, (x, y) in enumerate(nodes))
    return g + txt(300, 560, "h = ⌈log_m n⌉", 26, G, font=MONO)


EMBLEM = {"ai": em_ai, "software": em_software, "security": em_security, "data": em_data, "cloud": em_cloud, "gamedev": em_gamedev,
          "engineering": em_engineering, "career": em_career, "business": em_business, "global": em_global, "design": em_design,
          "research": em_research, "finance": em_finance, "ailit": em_ailit, "automation": em_automation, "mobile": em_mobile, "qa": em_qa, "examlab": em_examlab,
          "codeexam": em_codeexam, "session": em_session, "trading": em_trading, "stocks": em_stocks, "sat": em_sat, "ielts": em_ielts,
          "world": em_world, "agi": em_agi, "robotics": em_robotics, "quantum": em_quantum, "future": em_future, "waves": em_waves, "se": em_se, "is": em_is}

# ---------------------------------------------------------------- бет
EXTRA = """
.v .em { left: 210px; top: 236px; width: 780px; height: 780px; }
.v .ttl { top: 1072px; gap: 22px; }
.v .tag { font-size: 36px; max-width: 900px; }
.v .foot { bottom: 84px; gap: 26px; }
.meth { font: italic 400 24px/1.3 "PT Serif"; color: #e6c47c; }
.h .meth { font-size: 20px; }
"""
WORDS = {"kk": ("AO17 академиясы", "Әдіс", "Ана тілінде · Тегін · Браузерде"), "en": ("An AO17 academy", "Method", "Taught in English · Free · In the browser")}


def fsize(title):
    n = len(title)
    return 150 if n <= 9 else 122 if n <= 14 else 100 if n <= 19 else 86 if n <= 24 else 80


def page(a, fx, kind):
    pre, meth_w, bill2 = WORDS[a.get("lang", "kk")]
    f = M.FAMILIES[a["fam"]]
    nums = " · ".join((f"<b>{n:,} {lab}</b>" if i == 0 else f"{n:,} {lab}").replace(",", " ") for i, (n, lab) in enumerate(fx))
    meth = f'{meth_w}: {f["name"]}'
    em = f'<div class="em"><svg viewBox="0 0 600 600" aria-hidden="true">{EMBLEM[a["id"]]()}</svg></div>'
    if kind == "v":
        body = f'''<div class="p v" style="--c:{a["c"]}"><div class="frame"></div>
<div class="top"><span class="pre">{pre}</span><span class="code">{a["code"]}</span></div>{em}
<div class="ttl"><h1 style="--fs:{fsize(a["title"])}px">{a["title"]}</h1><div class="rule"></div><p class="tag">{a["formula"]}</p></div>
<div class="foot"><p class="meth">{meth}</p><p class="bill">{nums}<br>{bill2}</p><div class="logo">{MP.logo()}</div></div></div>'''
        w, h = 1200, 1800
    else:
        n = len(a["title"])
        body = f'''<div class="p h" style="--c:{a["c"]}"><div class="frame"></div>{em}
<div class="side"><span class="pre">{pre} · {a["code"]}</span><h1 style="--fs:{76 if n <= 10 else 62 if n <= 17 else 52}px">{a["title"]}</h1><p class="tag">{a["formula"]}</p><p class="meth">{meth}</p><p class="bill">{nums}</p><div class="logo">{MP.logo()}</div></div></div>'''
        w, h = 1200, 630
    css = (MP.CSS + EXTRA).replace("FONTS", (ROOT / "assets/fonts/fonts.css").as_uri()).replace("WPX", f"{w}px").replace("HPX", f"{h}px")
    lang = a.get("lang", "kk")
    return f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><style>{css}</style></head><body>{body}</body></html>', w, h


def write_html_block():
    p = ROOT / "posters.html"
    s = p.read_text(encoding="utf-8")
    block = M.gallery_html("")
    if "<!-- academies:begin" in s:
        a, b = s.index("<!-- academies:begin"), s.index("<!-- academies:end -->") + len("<!-- academies:end -->")
        s = s[:a] + block + s[b:]
    else:
        anchor = '      <h2 id="posters">Курс постерлері</h2>'
        assert s.count(anchor) == 1
        s = s.replace(anchor, block + "\n\n" + anchor)
    p.write_text(s, encoding="utf-8")


def write_manifest():
    fp = ROOT / M.MANIFEST
    man = json.loads(fp.read_text(encoding="utf-8")) if fp.exists() else {}
    return fp, man


def main():
    args = sys.argv[1:]
    html_only = "--html" in args
    ids = [x for x in args if not x.startswith("--")] or [a["id"] for a in M.ACADS]
    unknown = [x for x in ids if x not in M.BY_ID]
    if unknown:
        sys.exit(f"белгісіз академия: {unknown}")
    fp, man = write_manifest()
    if not html_only:
        from PIL import Image
        out = ROOT / "assets/img/posters"
        (out / "thumb").mkdir(parents=True, exist_ok=True)
        (ROOT / "assets/img/og").mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as tmp:
            jobs = []
            for aid in ids:
                a = M.BY_ID[aid]
                fx = M.facts(aid)
                for kind, dst in (("v", ROOT / M.POSTER.format(aid)), ("h", ROOT / M.OG.format(aid))):
                    html, w, h = page(a, fx, kind)
                    src = Path(tmp) / f"{aid}-{kind}.html"
                    src.write_text(html, encoding="utf-8")
                    jobs.append({"src": src.as_uri(), "out": str(dst), "w": w, "h": h})
                man[aid] = M.digest(M.poster_inputs(a, fx))
            jf = Path(tmp) / "jobs.json"
            jf.write_text(json.dumps(jobs), encoding="utf-8")
            js = Path(tmp) / "render.js"
            js.write_text(MP.RENDER, encoding="utf-8")
            subprocess.run(["node", str(js), str(jf)], check=True, cwd=ROOT / "tests")
        for aid in ids:
            im = Image.open(ROOT / M.POSTER.format(aid)).convert("RGB")
            im.resize((480, 720), Image.LANCZOS).save(ROOT / M.THUMB.format(aid), "JPEG", quality=84, optimize=True, progressive=True)
            print(aid, f"{(ROOT / M.POSTER.format(aid)).stat().st_size // 1024} КБ, thumb {(ROOT / M.THUMB.format(aid)).stat().st_size // 1024} КБ, og {(ROOT / M.OG.format(aid)).stat().st_size // 1024} КБ")
    else:
        for aid in ids:
            man[aid] = M.digest(M.poster_inputs(M.BY_ID[aid], M.facts(aid)))
    fp.write_text(json.dumps({k: man[k] for k in sorted(man)}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    write_html_block()
    print("posters.html: академиялар блогы жаңартылды;", M.MANIFEST)


if __name__ == "__main__":
    main()
