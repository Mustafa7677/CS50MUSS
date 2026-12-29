# © 2026 AO17 командасы. All Rights Reserved.
"""Комикс суретінің ішіндегі жазулар өз жақтауына сыя ма? comic.validate тек сөз бұлтын өлшейді, ал бұл - тақта, карточка, тізбек сияқты заттардағы мәтінді.

fit_errors(comic, where, comic.strip) -> қателер тізімі. Әріптің ені сайттың өз қаріптерінен (Inter 800, Unbounded 800) өлшенген, em-нің жүзден бірімен.
"""
import math
import re
import xml.etree.ElementTree as ET

_INTER = {22: ' ', 28: 'ijlі', 29: 'IІ', 35: "',.:·", 36: '!;', 38: '()[]`t', 39: '|', 40: '/\\', 41: 'f', 42: 'r', 44: '1', 46: '°гғ', 47: '-', 48: '_', 49: '^{}', 53: 'зт', 55: '≈≠≤≥', 56: 'L', 57: 's', 58: '*?FzГвҒ', 59: '7"Jakxахя', 60: 'ceеёксьэә', 61: 'EЕЁч', 62: 'ovyблопуөұү', 63: '5', 64: '2bdghnpquийнрқһ', 65: 'PБР', 66: '3689#$BRSВЗЯ', 67: 'Ьң', 68: '&TZ₸Тдц', 69: '04+<=>~«»×÷±€ъ', 71: 'ЧҺ', 72: 'DУ', 73: 'U', 74: 'CKКСЭ', 75: 'GHYЛНПӘҰҮ', 76: 'XХ', 77: 'ANOVАИЙОӨ', 78: 'QҚҢ', 79: 'Ц', 81: 'ф', 83: 'м', 84: 'ФЪы', 86: 'w', 88: '✓шю', 89: '✗Дж', 91: 'щ', 93: 'm↑↓Ы', 94: 'MМ', 99: '⏎', 100: '→←Ш', 103: '%', 104: '@Щ', 105: 'Ю', 106: 'W…', 111: '№Ж'}
_UNBO = {24: ' ', 29: "'", 31: '.', 32: ',|·', 33: 'ijlі', 34: '!:;', 36: 'IІ', 38: '-', 39: '`', 41: '()', 45: '[]', 46: 'ғ', 47: '/\\', 48: '_', 49: '{}°', 53: '"', 54: '1*', 55: '≈≠≤≥', 57: 'r', 58: 'гҒ', 60: 'ә', 61: 'f', 62: '+<=>^t~×÷±өұү', 64: 'қһ', 67: 'Гң', 68: 'т', 71: 'zьҺ', 72: '?', 73: 'з', 74: 'exеёх', 75: 'ӘҰҮ', 76: 'kвкя', 77: '7Lcs«»счӨ', 78: 'F↑↓эҚҢ', 79: 'huv', 80: 'EnoyЕЁнопу', 81: 'б', 82: '5JPZbgpqРЬр', 83: '$TТ', 84: 'adалъ', 85: '23₸Бий', 86: 'RSЗ', 87: '69#Яц', 88: '4KU✓€К', 89: '✗', 90: '8BX…ВХЧ', 92: 'Уд', 94: '0CDYПС', 95: 'HVНЭ', 96: '&', 97: 'GOQО', 98: 'ANА', 99: '⏎', 100: '→←ИЙ', 101: 'Л', 102: 'Ъ', 103: 'Цы', 104: 'м', 106: '@', 108: 'Д', 111: 'ю', 115: 'w', 116: 'Ы', 119: 'жш', 123: 'm', 126: 'MМ', 127: 'щ', 128: 'Ф', 129: 'ф', 131: 'Ю', 132: '%', 137: 'Ш', 138: 'W', 141: 'Ж', 146: 'Щ', 155: '№'}
_TAB = {"I": {c: k / 100 for k, s in _INTER.items() for c in s}, "U": {c: k / 100 for k, s in _UNBO.items() for c in s}}


def text_w(t, family, size, ls=0.0):
    if "Mono" in family:
        return len(t) * (size * .6 + ls)
    tab = _TAB["U" if family.startswith("Unbounded") else "I"]
    return sum(tab.get(c, .9) * size + ls for c in t)


def fit_errors(comic, where, strip):
    """Әр суреттің (үлкен және телефон нұсқасы) әр жазуын ең кіші жақтауымен, сурет шетімен және көрші жазумен салыстырады."""
    errs = []
    root = ET.fromstring(strip(comic, "cfit"))
    n = lambda e, k, d=0.0: float(e.get(k, d))  # noqa: E731
    for i, fig in enumerate(root.iter("figure"), 1):
        for art in (e for e in fig if e.tag == "svg"):
            phone = "cx-art-n" in art.get("class", "")
            for sv in ([s for s in art if s.tag == "svg"] or [art]):
                W = float(sv.get("viewBox").split()[2])
                boxes, texts = [], []
                for e in sv.iter():
                    if e.tag == "rect" and 20 < n(e, "width") < W - 1:
                        boxes.append((n(e, "x"), n(e, "y"), n(e, "x") + n(e, "width"), n(e, "y") + n(e, "height"), None))
                    elif e.tag == "ellipse" and n(e, "rx") > 40 and n(e, "ry") > 40:
                        cx, cy, rx, ry = n(e, "cx"), n(e, "cy"), n(e, "rx"), n(e, "ry")
                        boxes.append((cx - rx, cy - ry, cx + rx, cy + ry, (cx, cy, rx, ry)))
                    elif e.tag == "text":
                        t = "".join(e.itertext())
                        fs, a = n(e, "font-size", 16), e.get("text-anchor", "start")
                        wd = text_w(t, e.get("font-family", "Inter"), fs, n(e, "letter-spacing"))
                        x, y = n(e, "x"), n(e, "y")
                        lo = x - wd / 2 if a == "middle" else x - wd if a == "end" else x
                        texts.append((lo, lo + wd, x, y, fs, t, "rotate" in e.get("transform", "")))
                for lo, hi, x, y, fs, t, rot in texts:
                    ym = y - fs * .35
                    inside = [b for b in boxes if b[0] <= x <= b[2] and b[1] <= ym <= b[3] and b[3] - b[1] < 215]
                    L, R, what = 2, W - 2, "суреттен"
                    if inside and not rot:
                        b = min(inside, key=lambda q: (q[2] - q[0]) * (q[3] - q[1]))
                        L, R, what = b[0] + 1, b[2] - 1, "жақтаудан"
                        if b[4]:
                            cx, cy, rx, ry = b[4]
                            h = rx * math.sqrt(max(0, 1 - ((ym - cy) / ry) ** 2))
                            L, R = cx - h, cx + h
                    over = max(L - lo, hi - R)
                    if over > 1:
                        errs.append(f"{where} {i}-кадр{' (телефон)' if phone else ''}: сурет ішіндегі жазу {what} {over:.0f} бірлік шығып тұр: «{t}»")
                row = sorted(q for q in texts if not q[6])
                for a in range(len(row)):
                    for b in range(a + 1, len(row)):
                        if row[b][0] < row[a][1] - 1 and abs(row[a][3] - row[b][3]) < .6 * min(row[a][4], row[b][4]):
                            errs.append(f"{where} {i}-кадр{' (телефон)' if phone else ''}: екі жазу беттеседі: «{row[a][5]}» / «{row[b][5]}»")
    return list(dict.fromkeys(errs))
