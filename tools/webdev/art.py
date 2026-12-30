# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Веб-әзірлеу»: кезең жобаларының нобайы (240x150 SVG). Түсі assets/css/webdev.css ішіндегі .wa-* кластарынан алынады, сондықтан екі режимде де оқылады."""


def r(x, y, w, h, c, rx=2, more=""):
    return f'<rect class="wa-{c}" x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}"{more}/>'


def window(body, bar=True):
    top = '<path class="wa-e" d="M1 20h238"/>' + "".join(f'<circle class="wa-d" cx="{x}" cy="10.5" r="2.6"/>' for x in (12, 21, 30)) + r(46, 6, 110, 9, "p", 4.5) if bar else ""
    return f'<svg class="wd-art" viewBox="0 0 240 150" aria-hidden="true" focusable="false"><rect class="wa-f" x="1" y="1" width="238" height="148" rx="10"/>{top}{body}</svg>'


def lines(x, y, ws, step=8, c="l"):
    return "".join(r(x, y + i * step, w, 3.6, c, 1.8) for i, w in enumerate(ws))


def html():
    """Ауыл мерекесі: тақырып, мәтін, бағдарлама кестесі, тіркелу формасы. Безендірусіз бет."""
    grid = "".join(f'<path class="wa-e" d="M16 {y}h118"/>' for y in (62, 78, 94, 110, 126)) + '<path class="wa-e" d="M16 62v64M58 62v64M134 62v64"/>'
    cells = "".join(r(21, 68 + i * 16, w, 3.6, "t" if i == 0 else "l", 1.8) + r(63, 68 + i * 16, v, 3.6, "t" if i == 0 else "l", 1.8) for i, (w, v) in enumerate(((28, 44), (24, 58), (24, 50), (24, 62))))
    form = "".join(r(152, y, w, 3.6, "l", 1.8) + r(152, y + 7, 72, 13, "i", 2) for y, w in ((32, 26), (60, 34), (88, 22))) + r(152, 114, 44, 14, "c", 3)
    return window(r(16, 30, 84, 8, "t") + lines(16, 44, (112, 96), 8) + grid + cells + form)


def css():
    """Наурыз фестивалі: күндізгі және түнгі жартысы, төменде үш карточка."""
    rays = "".join(f'<path class="wa-s" d="M52 50V{50 - 24}" transform="rotate({a} 52 50)"/>' for a in range(0, 360, 45))
    day = r(10, 28, 220, 52, "y", 6) + '<path class="wa-n" d="M132 28h92a6 6 0 0 1 6 6v40a6 6 0 0 1-6 6h-120z"/>'
    sky = f'{rays}<circle class="wa-g" cx="52" cy="50" r="12"/><path class="wa-g" d="M196 41a13 13 0 1 0 9 22a11 11 0 0 1-9-22z"/>' + "".join(f'<circle class="wa-w" cx="{x}" cy="{y}" r="1.5"/>' for x, y in ((150, 42), (166, 66), (214, 42), (148, 62)))
    cards = "".join(r(x, 90, 66, 48, k, 6) + r(x + 8, 98, 50, 18, c, 4) + r(x + 8, 121, 34, 3.6, t, 1.8) + r(x + 8, 128, 24, 3.6, t, 1.8) for x, k, c, t in ((10, "p", "c", "l"), (87, "p", "g", "l"), (164, "n", "c", "w")))
    return window(day + sky + cards)


def js():
    """Тапсырма тақтасы: үш баған, біреуі орындалған, біреуі орнынан көтерілген."""
    col = lambda x: r(x, 30, 66, 108, "p", 6)  # noqa: E731
    card = lambda x, y, c="i": r(x, y, 54, 22, c, 4) + r(x + 20, y + 6, 26, 3.6, "l", 1.8) + r(x + 20, y + 13, 18, 3.6, "l", 1.8)  # noqa: E731
    box = lambda x, y: r(x, y, 10, 10, "o", 2.5)  # noqa: E731
    tick = lambda x, y: r(x, y, 10, 10, "c", 2.5) + f'<path class="wa-k" d="M{x + 2.4} {y + 5.2}l2 2.1 3.6-4.2"/>'  # noqa: E731
    out = "".join(col(x) + r(x + 6, 37, w, 5, "t", 2) for x, w in ((10, 28), (87, 34), (164, 30)))
    out += card(16, 50) + box(20, 56) + card(16, 78) + box(20, 84) + card(16, 106) + box(20, 112) + card(170, 50) + tick(174, 56) + card(170, 78) + tick(174, 84)
    return window(out + r(93, 50, 54, 22, "h", 4) + f'<g transform="rotate(-7 118 92)">{card(92, 80)}{box(96, 86)}</g><path class="wa-v" d="m140 96 0 15 4-4 3 7 3-1.4-3-6.6 5.4-.4z"/>')


def ts():
    """Шығын есебі: сол жақта жазбалар мен тип белгісі, оң жақта санат бойынша жолақтар."""
    rows = "".join(r(16, y, a, 3.6, "l", 1.8) + r(86, y - 3, 26, 10, "tag", 3) + r(90, y + .2, 18, 3.6, "t", 1.8) for y, a in ((36, 46), (54, 38), (72, 52), (90, 32), (108, 44)))
    bars = "".join(r(136, y, 24, 3.6, "l", 1.8) + r(136, y + 7, w, 9, c, 2) for y, w, c in ((32, 84, "c"), (56, 58, "g"), (80, 40, "a"), (104, 22, "o2")))
    return window(rows + '<path class="wa-e" d="M16 122h96"/>' + r(16, 128, 28, 5, "t", 2) + r(80, 127, 32, 7, "c", 2) + '<path class="wa-e" d="M124 28v110"/>' + bars)


def react():
    """Кітап сөресі: іздеу өрісі, сүзгі, екі сөре. Қайталанатын бөлшектің біреуі белгіленген."""
    top = r(16, 28, 104, 14, "i", 7) + '<circle class="wa-u" cx="25" cy="34.5" r="3.4"/><path class="wa-u" d="m27.6 37.1 2.6 2.6"/>' + r(34, 33.2, 46, 3.6, "l", 1.8) + r(128, 28, 30, 14, "c", 7) + r(163, 28, 30, 14, "p", 7) + r(198, 28, 26, 14, "p", 7)
    one = ((11, 30, "c"), (9, 25, "a"), (13, 34, "g"), (10, 28, "o2"), (9, 32, "c"), (12, 26, "t"), (10, 34, "a"), (13, 29, "g"), (9, 24, "o2"), (11, 33, "c"), (10, 27, "a"), (12, 31, "t"))

    def shelf(y, seq, x=22, skip=()):
        s = ""
        for i, (w, h, c) in enumerate(seq):
            if i not in skip:
                s += r(x, y - h, w, h, c, 1.5)
            x += w + 4
        return s + r(16, y, 208, 4, "sh", 1)
    return window(top + shelf(88, one) + shelf(134, one[5:] + one[:4]) + '<rect class="wa-dash" x="45" y="50" width="21" height="41" rx="4"/>')


def sql():
    """Есеп жобасы: рейтинг кестесі мен үдемелі қосынды сызығы."""
    head = r(16, 30, 96, 13, "c", 3) + "".join(r(x, 34.8, w, 3.6, "w", 1.8) for x, w in ((22, 8), (38, 26), (88, 18)))
    body = "".join(f'<path class="wa-e" d="M16 {y + 11}h96"/>' + r(22, y, 6, 6, "g" if i < 3 else "p", 3) + r(38, y + 1, w, 3.6, "l", 1.8) + r(88, y + 1, v, 3.6, "t", 1.8) for i, (y, w, v) in enumerate(((49, 34, 20), (66, 28, 17), (83, 38, 15), (100, 30, 12), (117, 34, 9))))
    bars = "".join(r(130 + i * 16, 134 - h, 10, h, "o2", 1.5) for i, h in enumerate((18, 26, 14, 30, 22, 34)))
    return window(head + body + '<path class="wa-e" d="M124 28v106h104"/>' + bars + '<path class="wa-r" d="M135 118 151 104 167 96 183 76 199 62 215 38"/>' + "".join(f'<circle class="wa-c" cx="{x}" cy="{y}" r="2.8"/>' for x, y in ((135, 118), (151, 104), (167, 96), (183, 76), (199, 62), (215, 38))))


def full():
    """Сұраудың жолы: браузер - сервер - дерекқор."""
    br = r(12, 44, 62, 62, "i", 5) + '<path class="wa-e" d="M12 56h62"/>' + "".join(f'<circle class="wa-d" cx="{x}" cy="50" r="1.9"/>' for x in (18, 24, 30)) + r(19, 63, 34, 5, "t", 2) + lines(19, 74, (46, 40, 44), 8)
    sv = "".join(r(100, y, 42, 17, "p", 3) + f'<circle class="wa-{c}" cx="108" cy="{y + 8.5}" r="2.4"/>' + r(116, y + 6.7, 18, 3.6, "l", 1.8) for y, c in ((46, "c"), (67, "g"), (88, "c")))
    db = '<path class="wa-p" d="M172 54v42c0 5.500 12.500 10 28 10s28-4.500 28-10V54z"/><path class="wa-e" d="M172 54v42c0 5.500 12.500 10 28 10s28-4.500 28-10V54M172 68c0 5.500 12.500 10 28 10s28-4.500 28-10M172 82c0 5.500 12.500 10 28 10s28-4.500 28-10"/><ellipse class="wa-c" cx="200" cy="54" rx="28" ry="10"/>'
    go = lambda x, y, d: f'<path class="wa-r" d="M{x} {y}h{16 * d}m{-4 * d}-3.500 {4 * d} 3.500{-4 * d} 3.500"/>'  # noqa: E731
    return window(br + sv + db + go(79, 66, 1) + go(95, 86, -1) + go(148, 66, 1) + go(164, 86, -1), bar=False)


ART = {"html": html, "css": css, "js": js, "ts": ts, "react": react, "sql": sql, "full": full}
