# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 сызбалары: бір спецификациядан дайын HTML (сабақ мәтініндегі инфографика және сабақ-фильмнің сахнасы).

Сызба - (түрі, деректері) жұбы: ("flow", {"items": [("Мәселе", "search"), ("Сұхбат", "mic"), ("Өнім", "package")], "hi": 1}).
Мәтіні - кәдімгі HTML: іздеу мен экран оқу құралы көреді, телефонда өзі ықшамдалады (контейнер сұраулары, assets/css/ao-wings.css).
Геометрия керек түрлер (ring, cycle, chart, net, candles, sym) ғана SVG. Әр бөлшекте --k (кезегі): фильмде бөлшектер ретімен шығады.
Белгішелер: Lucide (ISC), tools/academy/data/wing_icons.json. Ойдан алынған сан қойылмайды: bars, ring, chart, funnel мәндері
сабақтың өз мысалынан не формуласынан болуы керек (авторға ереже, validate саннан мағына тексере алмайды).

Түрлері мен өрістері (шектері LIM ішінде): SPEC_HELP.
"""
import html
import json
import math
import pathlib
import re

def nb(s):
    """Санның ішінде және сан мен бірлігінің арасында жол бөлінбейді: «12 000 ₸», «25 мин»."""
    s = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", "\u00a0", str(s))
    return re.sub(r"(?<=\d) (?=[₸%°]|(?:мин|сағ|млн|млрд|мың|км|кг|га|см|мм|мс|Гц|кГц|В|А|Вт|кВт)(?![\u0400-\u04ffA-Za-z]))", "\u00a0", s)


E = lambda s: html.escape(nb(s), quote=True)  # noqa: E731
ICONS = json.loads((pathlib.Path(__file__).parent / "data" / "wing_icons.json").read_text(encoding="utf-8"))

SPEC_HELP = """
icon    {"i": белгіше, "t": атауы, "s": қосымша жол}                                   бір үлкен бейне
flow    {"items": [(атауы, белгіше), ...2-5], "hi": индекс}                             тізбек, реттілік
versus  {"a": {"t","i","p": [1-4 тармақ]}, "b": {...}, "win": "a"/"b"/None}             екі жақты салыстыру
cards   {"items": [(атауы, түсіндірме, белгіше), ...2-4]}                               ұғымдар мен түрлер
bars    {"items": [(атауы, сан), ...2-6], "unit": "мин", "hi": индекс}                  сандарды салыстыру
ring    {"items": [(атауы, сан), ...2-5], "mid": "орта жазу"}                           бүтіннің бөліктері (пайызын өзі есептейді)
cycle   {"items": [(атауы, белгіше), ...3-5], "mid": "орта жазу"}                       қайталанатын цикл
stack   {"items": [төменгі қабат, ..., жоғарғы], "pyr": True/False} 3-6                 қабаттар, пирамида
chart   {"lines": [{"t": атауы, "y": [сандар]}, ...1-3], "xs": [сол, оң] не толық тізім, "x": "жыл", "y": "₸", "mark": (индекс, мәтін), "last": False - легендада соңғы мән шықпайды (толқын, қоңырау қисығы)}
grid    {"xl","yl": осьтер, "x": (сол, оң), "y": (төмен, жоғары), "cells": [жоғ-сол, жоғ-оң, төм-сол, төм-оң], "hi": 0-3}
steps   {"items": [(белгі, мәтін), ...3-6]}                                             уақыт сызығы, қадамдар
funnel  {"items": [(атауы, сан), ...3-5], "hi": индекс (жоқ болса соңғысы)}             азаятын ағын
tree    {"root": атауы, "kids": [(атауы, белгіше), ...2-4]}                             бүтін мен бөліктері
net     {"nodes": [...3-7], "edges": [(0, 1), ...], "hi": [индекстер]}                  байланыс желісі
check   {"items": [(мәтін, 1/0), ...2-6]}                                               дұрыс пен бұрыс
formula {"f": "LTV / CAC ≥ 3", "parts": [(белгі, мағынасы), ...1-4]}
code    {"lines": [...1-8], "hi": [жол нөмірлері 0-ден], "out": "шығысы"}
scale   {"a": (атауы, белгіше), "b": (атауы, белгіше), "heavy": "a"/"b"/None}           таразы
quote   {"t": сөз, "by": кім, "i": белгіше}
range   {"l": сол шет, "r": оң шет, "at": 0..1, "t": белгінің жазуы, "zone": (0.3, 0.6) не жоқ}
table   {"head": [2-4 баған атауы], "rows": [[ұяшықтар], ...2-5], "hi": баған индексі}  шағын кесте (ұяшық <= 26 таңба)
candles {"c": [(ашылу, жоғары, төмен, жабылу), ...4-24], "lines": [(баға, "жазуы"), ...0-3], "hi": [индекстер], "y": "₸"}   шам графигі
swatch  {"items": [(атауы, "#мәтін түсі", "#фон түсі"), ...2-4]}                        түс жұптары, контрастын өзі есептейді
ui      {"a": {"t": атауы, "b": [(блок, жазуы), ...3-6]}, "b": {...}, "win": "a"/"b"/None}   екі шағын экран; блок: bar text btn btn2 input err img card tabs
sym     {"k": "mirror"/"rotate"/"shift", "n": 2-12, "t": жазуы}                         ою симметриясы
"""
# Мәтін ұзындығының шегі (таңба): телефон экранына сыюы үшін
LIM = {"label": 28, "desc": 74, "bullet": 40, "quote": 130, "formula": 42, "code": 46, "mid": 14, "sub": 60, "step": 48, "cell": 26, "ui": 24}
UI = ("bar", "text", "btn", "btn2", "input", "err", "img", "card", "tabs")
KINDS = ("icon", "flow", "versus", "cards", "bars", "ring", "cycle", "stack", "chart", "grid", "steps", "funnel", "tree", "net", "check",
         "formula", "code", "scale", "quote", "range", "table", "candles", "swatch", "ui", "sym")


def ico(name, cls="wf-ic"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{ICONS[name]}</svg>'


def num(v):
    """Санды қазақша жазу: 12500 -> 12 500, 1.5 -> 1,5."""
    if isinstance(v, float) and not v.is_integer():
        return f"{v:,.2f}".rstrip("0").rstrip(".").replace(",", "\u00a0").replace(".", ",")
    return f"{int(v):,}".replace(",", "\u00a0")


def _pair(x):
    return (x, None) if isinstance(x, str) else (x[0], x[1] if len(x) > 1 else None)


def _k(i):
    return f' style="--k:{i}"'


def _icon(d):
    return f'<div class="wf-hero wf-k"{_k(0)}>{ico(d["i"])}</div><b class="wf-t wf-k"{_k(1)}>{E(d["t"])}</b>' + (f'<span class="wf-s wf-k"{_k(2)}>{E(d["s"])}</span>' if d.get("s") else "")


def _flow(d):
    out = []
    for i, it in enumerate(d["items"]):
        t, ic = _pair(it)
        hi = " is-hi" if d.get("hi") == i else ""
        out.append(f'<li class="wf-b wf-k{hi}"{_k(i)}><i class="wf-n">{i + 1}</i>{ico(ic) if ic else ""}<span>{E(t)}</span></li>')
    return f'<ol class="wf-row" data-n="{len(d["items"])}">{"".join(out)}</ol>'


def _versus(d):
    out = []
    for j, side in enumerate(("a", "b")):
        s = d[side]
        cls = " is-win" if d.get("win") == side else " is-lose" if d.get("win") else ""
        li = "".join(f"<li>{E(p)}</li>" for p in s["p"])
        out.append(f'<div class="wf-side wf-k{cls}"{_k(j * 2)}><b>{ico(s["i"]) if s.get("i") else ""}{E(s["t"])}</b><ul>{li}</ul></div>')
    return f'{out[0]}<i class="wf-vs wf-k" aria-hidden="true"{_k(1)}></i>{out[1]}'


def _cards(d):
    return f'<ul class="wf-cards" data-n="{len(d["items"])}">' + "".join(
        f'<li class="wf-k"{_k(i)}>{ico(it[2]) if len(it) > 2 and it[2] else ""}<b>{E(it[0])}</b><span>{E(it[1])}</span></li>' for i, it in enumerate(d["items"])) + "</ul>"


def _bars(d):
    mx = max(v for _, v in d["items"]) or 1
    u = d.get("unit", "")
    return '<ul class="wf-bars">' + "".join(
        f'<li class="wf-k{" is-hi" if d.get("hi") == i else ""}" style="--k:{i};--v:{max(v / mx, .012):.3f}"><span>{E(t)}</span><i></i><b>{num(v)}{(chr(160) if u and u not in "%°" else "") + E(u)}</b></li>'
        for i, (t, v) in enumerate(d["items"])) + "</ul>"


def shares(vals):
    """Бүтін пайыздар: қосындысы дәл 100 (қалған бірліктер бөлшегі ең үлкендеріне беріледі)."""
    tot = sum(vals)
    ex = [v * 100 / tot for v in vals]
    out = [math.floor(x) for x in ex]
    for i in sorted(range(len(vals)), key=lambda i: (out[i] - ex[i], i))[:100 - sum(out)]:
        out[i] += 1
    return out


def _ring(d):
    tot, pcs = sum(v for _, v in d["items"]), shares([v for _, v in d["items"]])
    R, C = 74, 2 * math.pi * 74
    segs, leg, off = [], [], 0.0
    for i, (t, v) in enumerate(d["items"]):
        f = v / tot
        segs.append(f'<circle class="wf-seg s{i} wf-k" cx="100" cy="100" r="{R}" style="--k:{i}" stroke-dasharray="{max(f * C - 3, 1):.1f} {C:.1f}" stroke-dashoffset="{-off:.1f}"/>')
        leg.append(f'<li class="wf-k s{i}"{_k(i)}><i></i><span>{E(t)}</span><b>{pcs[i]}%</b></li>')
        off += f * C
    mid = f'<text x="100" y="108" text-anchor="middle">{E(d["mid"])}</text>' if d.get("mid") else ""
    return f'<svg class="wf-ring" viewBox="0 0 200 200" aria-hidden="true">{"".join(segs)}{mid}</svg><ul class="wf-leg">{"".join(leg)}</ul>'


def _cycle(d):
    n = len(d["items"])
    pts = []
    for i in range(n):
        a = -math.pi / 2 + 2 * math.pi * i / n
        pts.append((50 + 37 * math.cos(a), 50 + 37 * math.sin(a)))
    arcs = []
    for i in range(n):
        a0 = -math.pi / 2 + 2 * math.pi * i / n + .42
        a1 = -math.pi / 2 + 2 * math.pi * (i + 1) / n - .42
        if a1 <= a0:
            a0, a1 = a0 - .2, a1 + .2
        x0, y0, x1, y1 = 50 + 37 * math.cos(a0), 50 + 37 * math.sin(a0), 50 + 37 * math.cos(a1), 50 + 37 * math.sin(a1)
        t = a1 + math.pi / 2
        h = [(x1 - 3.4 * math.cos(t + s), y1 - 3.4 * math.sin(t + s)) for s in (.5, -.5)]
        arcs.append(f'<path class="wf-k" style="--k:{i * 2 + 1}" d="M{x0:.1f} {y0:.1f}A37 37 0 0 1 {x1:.1f} {y1:.1f}M{h[0][0]:.1f} {h[0][1]:.1f}L{x1:.1f} {y1:.1f}L{h[1][0]:.1f} {h[1][1]:.1f}"/>')
    items = []
    for i, it in enumerate(d["items"]):
        t, ic = _pair(it)
        items.append(f'<li class="wf-k" style="--k:{i * 2};left:{pts[i][0]:.1f}%;top:{pts[i][1]:.1f}%">{ico(ic) if ic else f"<i class=wf-n>{i + 1}</i>"}<span>{E(t)}</span></li>')
    mid = f'<b class="wf-mid">{E(d["mid"])}</b>' if d.get("mid") else ""
    return f'<div class="wf-orb"><svg viewBox="0 0 100 100" aria-hidden="true">{"".join(arcs)}</svg>{mid}<ol>{"".join(items)}</ol></div>'


def _stack(d):
    n = len(d["items"])
    rows = "".join(f'<li class="wf-k" style="--k:{i};--w:{(1 - (i / n) * .62) if d.get("pyr") else 1:.2f}">{E(t)}</li>' for i, t in enumerate(d["items"]))
    return f'<ol class="wf-lay{" is-pyr" if d.get("pyr") else ""}">{rows}</ol>'


def _chart(d):
    W, H, L, B, T, R = 600, 300, 14, 34, 22, 14
    ys = [v for ln in d["lines"] for v in ln["y"]]
    lo, hi = min(0, min(ys)), max(ys)
    hi = hi if hi > lo else lo + 1
    n = max(len(ln["y"]) for ln in d["lines"])
    X = lambda i: L + (W - L - R) * i / (n - 1)  # noqa: E731
    Y = lambda v: T + (H - T - B) * (1 - (v - lo) / (hi - lo))  # noqa: E731
    g = "".join(f'<line class="wf-gl" x1="{L}" x2="{W - R}" y1="{T + (H - T - B) * q / 4:.1f}" y2="{T + (H - T - B) * q / 4:.1f}"/>' for q in range(5))
    z = f'<line class="wf-z" x1="{L}" x2="{W - R}" y1="{Y(0):.1f}" y2="{Y(0):.1f}"/><text class="wf-zt" x="{L + 4}" y="{Y(0) - 7:.1f}">0</text>' if lo < 0 < hi else ""
    out = [g, z]
    for j, ln in enumerate(d["lines"]):
        p = "M" + "L".join(f"{X(i):.1f} {Y(v):.1f}" for i, v in enumerate(ln["y"]))
        out.append(f'<path class="wf-ln s{j} wf-draw" pathLength="100" style="--k:{j}" d="{p}"/><circle class="wf-end s{j} wf-k" style="--k:{j + 2}" cx="{X(len(ln["y"]) - 1):.1f}" cy="{Y(ln["y"][-1]):.1f}" r="7"/>')
    if d.get("mark"):
        i, t = d["mark"]
        v = d["lines"][0]["y"][i]
        out.append(f'<line class="wf-mk wf-k" style="--k:3" x1="{X(i):.1f}" x2="{X(i):.1f}" y1="{Y(v):.1f}" y2="{H - B}"/><circle class="wf-mk wf-k" style="--k:3" cx="{X(i):.1f}" cy="{Y(v):.1f}" r="8"/>')
    unit = (chr(160) if d.get("y") and d["y"] not in "%₸" else "") + E(d.get("y", ""))
    leg = "".join(f'<li class="s{j}"><i></i><span>{E(ln["t"])}</span>{"" if d.get("last") is False else "<b>" + num(ln["y"][-1]) + unit + "</b>"}</li>' for j, ln in enumerate(d["lines"]))
    mk = f'<li class="is-mk"><i></i><span>{E(d["mark"][1])}</span></li>' if d.get("mark") else ""
    xs = d.get("xs") or ["", ""]
    return (f'<svg class="wf-chart" viewBox="0 0 {W} {H}" aria-hidden="true">{"".join(out)}</svg>'
            f'<p class="wf-ax"><span>{E(xs[0])}</span><em>{E(d.get("x", ""))}</em><span>{E(xs[-1])}</span></p><ul class="wf-leg">{leg}{mk}</ul>')


def _grid(d):
    cells = "".join(f'<li class="wf-k{" is-hi" if d.get("hi") == i else ""}"{_k(i)}>{E(c)}</li>' for i, c in enumerate(d["cells"]))
    return (f'<div class="wf-q"><p class="wf-yl"><span>{E(d["y"][1])}</span><em>{E(d["yl"])}</em><span>{E(d["y"][0])}</span></p><ul>{cells}</ul>'
            f'<p class="wf-xl"><span>{E(d["x"][0])}</span><em>{E(d["xl"])}</em><span>{E(d["x"][1])}</span></p></div>')


def _steps(d):
    return f'<ol class="wf-steps" data-n="{len(d["items"])}">' + "".join(f'<li class="wf-k"{_k(i)}><b>{E(a)}</b><span>{E(b)}</span></li>' for i, (a, b) in enumerate(d["items"])) + "</ol>"


def _funnel(d):
    mx = d["items"][0][1] or 1
    out = []
    for i, (t, v) in enumerate(d["items"]):
        prev = d["items"][i - 1][1] if i else 0
        pc = f'<em>{num(round(100 * v / prev, 1))}%</em>' if i and prev else ""
        hi = " is-hi" if i == d.get("hi", len(d["items"]) - 1) else ""
        out.append(f'<li class="wf-k{hi}" style="--k:{i};--w:{v / mx:.4f}"><span>{E(t)}</span><i></i><b>{num(v)}</b>{pc}</li>')
    return f'<ol class="wf-fun">{"".join(out)}</ol>'


def _tree(d):
    kids = []
    for i, it in enumerate(d["kids"]):
        t, ic = _pair(it)
        kids.append(f'<li class="wf-k"{_k(i + 1)}>{ico(ic) if ic else ""}<span>{E(t)}</span></li>')
    return f'<b class="wf-root wf-k"{_k(0)}>{E(d["root"])}</b><ul class="wf-kids" data-n="{len(kids)}">{"".join(kids)}</ul>'


def _net(d):
    n = len(d["nodes"])
    rx = 218 if n > 5 else 200   # көп түйін: төменгі екеуі бір-біріне тимесін
    pts = [(300 + rx * math.cos(-math.pi / 2 + 2 * math.pi * i / n), 150 + 112 * math.sin(-math.pi / 2 + 2 * math.pi * i / n)) for i in range(n)]
    hi = set(d.get("hi", ()))
    ed = "".join(f'<line class="wf-k{" is-hi" if a in hi and b in hi else ""}" style="--k:{j // 2 + 1}" x1="{pts[a][0]:.0f}" y1="{pts[a][1]:.0f}" x2="{pts[b][0]:.0f}" y2="{pts[b][1]:.0f}"/>' for j, (a, b) in enumerate(d["edges"]))
    nd = "".join(f'<li class="wf-k{" is-hi" if i in hi else ""}" style="--k:{i // 2};left:{pts[i][0] / 6:.1f}%;top:{pts[i][1] / 3:.1f}%">{E(t)}</li>' for i, t in enumerate(d["nodes"]))
    return f'<div class="wf-netb" data-n="{n}"><svg viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">{ed}</svg><ul>{nd}</ul></div>'


def _check(d):
    return '<ul class="wf-chk">' + "".join(
        f'<li class="wf-k {"is-ok" if ok else "is-no"}"{_k(i)}>{ico("check" if ok else "x")}<span>{E(t)}</span></li>' for i, (t, ok) in enumerate(d["items"])) + "</ul>"


def _formula(d):
    parts = "".join(f'<li class="wf-k"{_k(i + 1)}><b>{E(a)}</b><span>{E(b)}</span></li>' for i, (a, b) in enumerate(d["parts"]))
    return f'<p class="wf-f wf-k"{_k(0)}>{E(d["f"])}</p><ul class="wf-parts">{parts}</ul>'


def _code(d):
    hi = set(d.get("hi", ()))
    ln = "".join(f'<span class="wf-k{" is-hi" if i in hi else ""}"{_k(i)}>{E(s) or " "}</span>' for i, s in enumerate(d["lines"]))
    out = f'<p class="wf-out wf-k"{_k(len(d["lines"]))}><i>Шығысы</i>{E(d["out"])}</p>' if d.get("out") else ""
    return f'<pre class="wf-code" translate="no" tabindex="0"><code>{ln}</code></pre>{out}'


def _scale(d):
    h = d.get("heavy")
    s = []
    for j, side in enumerate(("a", "b")):
        t, ic = _pair(d[side])
        s.append(f'<div class="wf-pan p-{side}{" is-hv" if h == side else ""} wf-k"{_k(j)}>{ico(ic) if ic else ""}<span>{E(t)}</span></div>')
    return f'<div class="wf-bal" data-h="{h or "eq"}"><i class="wf-beam" aria-hidden="true"></i>{s[0]}{s[1]}<i class="wf-foot" aria-hidden="true"></i></div>'


def _quote(d):
    return f'<blockquote class="wf-k"{_k(0)}><p>«{E(d["t"])}»</p></blockquote><p class="wf-by wf-k"{_k(1)}>{ico(d.get("i") or "user")}<span>{E(d["by"])}</span></p>'


def _range(d):
    z = f'<i class="wf-zone wf-k" style="--k:1;left:{d["zone"][0] * 100:.0f}%;width:{(d["zone"][1] - d["zone"][0]) * 100:.0f}%"></i>' if d.get("zone") else ""
    at = min(max(d["at"], .04), .96)
    side = " is-r" if at > .62 else " is-l" if at < .38 else ""
    return (f'<div class="wf-rg"><div class="wf-tr">{z}<i class="wf-dot wf-k" style="--k:2;left:{at * 100:.0f}%"></i></div>'
            f'<b class="wf-at wf-k{side}" style="--k:2;--at:{at * 100:.0f}%">{E(d["t"])}</b><p><span>{E(d["l"])}</span><span>{E(d["r"])}</span></p></div>')


def _table(d):
    hi = d.get("hi")
    th = "".join(f'<th scope="col"{" class=is-hi" if hi == j else ""}>{E(c)}</th>' for j, c in enumerate(d["head"]))
    rows = "".join(f'<tr class="wf-k"{_k(i)}>' + "".join((f"<th scope=\"row\">{E(c)}</th>" if j == 0 else f'<td{" class=is-hi" if hi == j else ""}>{E(c)}</td>') for j, c in enumerate(r)) + "</tr>" for i, r in enumerate(d["rows"]))
    return f'<table class="wf-tab" data-n="{len(d["head"])}"><thead><tr>{th}</tr></thead><tbody>{rows}</tbody></table>'


def _ticks(lo, hi, most=4):
    """Шкаланың дөңгелек мәндері: 1, 2, 2,5 не 5 еселік қадам, 2-4 белгі."""
    raw = (hi - lo) / most
    p = 10 ** math.floor(math.log10(raw))
    st = next(k * p for k in (1, 2, 2.5, 5, 10) if k * p >= raw)
    v, out = math.ceil(lo / st) * st, []
    while v <= hi + st * 1e-9:
        out.append(round(v, 6))
        v += st
    return [int(x) if float(x).is_integer() else x for x in out]


def _candles(d):
    ls = list(d.get("lines", ()))
    lv = [v for v, _ in ls]
    lo, hi = min([c[2] for c in d["c"]] + lv), max([c[1] for c in d["c"]] + lv)
    hi = hi if hi > lo else lo + 1
    tk = _ticks(lo, hi)
    W, H, T, B, R = 600, 300, 16, 16, min(236, 24 + 14 * max(len(str(t)) for _, t in ls)) if ls else 10
    L = 14 + 13 * max(len(num(v)) for v in tk)   # баға шкаласының ені
    n = len(d["c"])
    step = (W - L - R) / n
    bw = min(26, step * .62)
    Y = lambda v: T + (H - T - B) * (1 - (v - lo) / (hi - lo))  # noqa: E731
    mark = set(d.get("hi", ()))
    out = [f'<g class="wf-pr"><line x1="{L}" x2="{W - R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}"/><text x="{L - 8}" y="{min(max(Y(v) + 7.5, 18), H - 4):.1f}">{num(v)}</text></g>' for v in tk]
    for i, (o, h, l, c) in enumerate(d["c"]):
        x = L + step * (i + .5)
        up = c >= o
        out.append(f'<g class="wf-k {"is-up" if up else "is-dn"}{" is-hi" if i in mark else ""}" style="--k:{i * 5 // n}"><line x1="{x:.1f}" x2="{x:.1f}" y1="{Y(h):.1f}" y2="{Y(l):.1f}"/>'
                   f'<rect x="{x - bw / 2:.1f}" y="{Y(max(o, c)):.1f}" width="{bw:.1f}" height="{max(2.5, abs(Y(o) - Y(c))):.1f}"/></g>')
    ty, low = {}, -99   # жақын деңгейлердің жазуы бір-біріне мінбейді
    for j in sorted(range(len(ls)), key=lambda j: Y(ls[j][0])):
        ty[j] = low = max(Y(ls[j][0]) + 8, low + 29)
    up = max(0, low - (H - 6))
    for j, (v, t) in enumerate(ls):
        out.append(f'<g class="wf-lv s{j} wf-k" style="--k:{5 + j}"><line x1="{L}" x2="{W - R + 4}" y1="{Y(v):.1f}" y2="{Y(v):.1f}"/><text x="{W - R + 12}" y="{ty[j] - up:.1f}">{E(t)}</text></g>')
    return f'<svg class="wf-cnd" viewBox="0 0 {W} {H}" aria-hidden="true">{"".join(out)}</svg>'


def contrast(a, b):
    """WCAG контраст қатынасы: екі #rrggbb түс."""
    def lum(c):
        v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        v = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
        return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)


def _verdict(r):
    return "кез келген мәтінге" if r >= 4.5 else "тек ірі мәтінге" if r >= 3 else "оқылмайды"


def _swatch(d):
    out = []
    for i, (t, fg, bg) in enumerate(d["items"]):
        r = math.floor(contrast(fg, bg) * 10) / 10
        out.append(f'<li class="wf-k"{_k(i)}><span class="wf-sw" aria-hidden="true"><svg viewBox="0 0 120 60"><rect width="120" height="60" fill="{bg}"/><text x="60" y="41" text-anchor="middle" fill="{fg}">Аа Ққ</text></svg></span><b>{E(t)}</b><span>{num(r)} : 1, {_verdict(r)}</span></li>')
    return f'<ul class="wf-sws" data-n="{len(d["items"])}">{"".join(out)}</ul>'


def _ui(d):
    out = []
    for j, side in enumerate(("a", "b")):
        s = d[side]
        cls = " is-win" if d.get("win") == side else " is-lose" if d.get("win") else ""
        bl = "".join(f'<i class="u-{k}">{E(t)}</i>' for k, t in s["b"])
        out.append(f'<div class="wf-scr wf-k{cls}"{_k(j)}><b>{E(s["t"])}</b><div class="wf-ph">{bl}</div></div>')
    return "".join(out)


def _sym(d):
    m = '<path d="M0 0C4 -14 -2 -30 -16 -30C-28 -30 -30 -16 -20 -13C-13 -11 -10 -20 -16 -21M0 0C10 -10 18 -24 12 -40"/>'   # қарапайым мүйіз өрнегі
    n = int(d["n"])
    if d["k"] == "rotate":
        g = "".join(f'<g class="wf-k" style="--k:{i * 6 // n}"><g transform="translate(150 75) rotate({360 / n * i:.1f}) translate(0 -14) scale(1.05)">{m}</g></g>' for i in range(n)) + '<circle cx="150" cy="75" r="4"/>'
    elif d["k"] == "mirror":
        g = (f'<g class="wf-k" style="--k:0"><g transform="translate(142 122) scale(2.3)">{m}</g></g><line class="wf-axl wf-k" style="--k:1" x1="150" x2="150" y1="8" y2="142"/>'
             f'<g class="wf-k" style="--k:2"><g transform="translate(158 122) scale(-2.3 2.3)">{m}</g></g>')
    else:
        w = 270 / n
        g = "".join(f'<g class="wf-k" style="--k:{i * 6 // n}"><g transform="translate({22 + w * (i + .5):.1f} 105) scale({min(1.5, w / 42):.2f})">{m}</g></g>' for i in range(n))
    return f'<svg class="wf-sym" viewBox="0 0 300 150" aria-hidden="true">{g}</svg><b class="wf-t">{E(d["t"])}</b>'


RENDER = {k: globals()["_" + k] for k in KINDS}


def alt(kind, d):
    """Сызбаның сөзбен айтылған қысқа мазмұны (aria-label)."""
    j = lambda xs, s=", ": s.join(str(x) for x in xs)  # noqa: E731
    if kind == "icon":
        return j([d["t"]] + ([d["s"]] if d.get("s") else []), ": ")
    if kind in ("flow", "cycle"):
        return ("Тізбек: " if kind == "flow" else "Цикл: ") + j((_pair(i)[0] for i in d["items"]), ", содан кейін ")
    if kind == "versus":
        return f'Салыстыру: {d["a"]["t"]} ({j(d["a"]["p"])}) және {d["b"]["t"]} ({j(d["b"]["p"])})'
    if kind == "cards":
        return j((f"{i[0]}: {i[1]}" for i in d["items"]), "; ")
    if kind in ("bars", "ring", "funnel"):
        u = d.get("unit", "")
        return j((f"{t}: {num(v)}{' ' if u and u not in '%°' else ''}{u}" for t, v in d["items"]))
    if kind == "stack":
        return "Төменнен жоғары: " + j(d["items"])
    if kind == "chart":
        return "График: " + j((f'{ln["t"]} басы {num(ln["y"][0])}, соңы {num(ln["y"][-1])}' for ln in d["lines"]), "; ")
    if kind == "grid":
        return f'Кесте: {d["xl"]} және {d["yl"]}: ' + j(d["cells"])
    if kind == "steps":
        return j((f"{a}: {b}" for a, b in d["items"]), "; ")
    if kind == "tree":
        return f'{d["root"]}: ' + j(_pair(i)[0] for i in d["kids"])
    if kind == "net":
        return "Желі: " + j(d["nodes"])
    if kind == "check":
        return j((f'{"дұрыс" if ok else "бұрыс"}: {t}' for t, ok in d["items"]), "; ")
    if kind == "formula":
        return f'Формула: {d["f"]}. ' + j((f"{a} - {b}" for a, b in d["parts"]), "; ")
    if kind == "code":
        return "Код мысалы"
    if kind == "scale":
        return f'Таразы: {_pair(d["a"])[0]} және {_pair(d["b"])[0]}'
    if kind == "quote":
        return f'{d["by"]}: «{d["t"]}»'
    if kind == "table":
        return "Кесте: " + j((j(r) for r in d["rows"]), "; ")
    if kind == "candles":
        c = d["c"]
        return f'Шам графигі: {len(c)} шам, басы {num(c[0][0])}, соңы {num(c[-1][3])}' + (", деңгейлер: " + j(f"{t} {num(v)}" for v, t in d["lines"]) if d.get("lines") else "")
    if kind == "swatch":
        return "Түс жұптары: " + j((f"{t}, контрасты {num(math.floor(contrast(a, b) * 10) / 10)} : 1" for t, a, b in d["items"]), "; ")
    if kind == "ui":
        return "Екі экран: " + j((f'{d[x]["t"]} ({j(t for _, t in d[x]["b"] if t)})' for x in ("a", "b")), "; ")
    if kind == "sym":
        return {"mirror": "Айналық симметрия", "rotate": f'Бұру симметриясы, {d["n"]} рет', "shift": f'Параллель көшіру, {d["n"]} рет'}[d["k"]] + f': {d["t"]}'
    return f'{d["l"]} мен {d["r"]} арасы: {d["t"]}'


def html_of(spec, cls=""):
    kind, d = spec
    return f'<div class="wf wf-{kind}{" " + cls if cls else ""}" role="group" aria-label="{E(alt(kind, d))}">{RENDER[kind](d)}</div>'


# ---------------------------------------------------------------- тексеру
def _len(errs, w, name, s, lim):
    if not isinstance(s, str) or not s.strip():
        errs.append(f"{w}: «{name}» бос не мәтін емес")
    elif len(s) > LIM[lim]:
        errs.append(f"{w}: «{name}» {len(s)} таңба, шегі {LIM[lim]}: {s[:50]}")


def _items(errs, w, d, lo, hi, key="items"):
    xs = d.get(key)
    if not isinstance(xs, (list, tuple)) or not (lo <= len(xs) <= hi):
        errs.append(f"{w}: {key} саны {lo}-{hi} болуы керек")
        return []
    return xs


def _ic(errs, w, name):
    if name is not None and name not in ICONS:
        errs.append(f"{w}: белгіше жоқ: {name!r} (tools/academy/data/wing_icons.json)")


def validate(spec, where):
    errs = []
    if not isinstance(spec, (list, tuple)) or len(spec) != 2 or spec[0] not in KINDS or not isinstance(spec[1], dict):
        return [f"{where}: сызба (түрі, деректері) жұбы болуы керек, түрі: {', '.join(KINDS)}"]
    kind, d = spec
    w = f"{where} [{kind}]"
    try:
        if kind == "icon":
            _ic(errs, w, d["i"])
            _len(errs, w, "t", d["t"], "label")
            if d.get("s"):
                _len(errs, w, "s", d["s"], "sub")
        elif kind in ("flow", "cycle"):
            for it in _items(errs, w, d, 2 if kind == "flow" else 3, 5):
                t, ic = _pair(it)
                _len(errs, w, "items", t, "label")
                _ic(errs, w, ic)
        elif kind == "versus":
            for side in ("a", "b"):
                _len(errs, w, side, d[side]["t"], "label")
                _ic(errs, w, d[side].get("i"))
                for p in _items(errs, w + " " + side, d[side], 1, 4, "p"):
                    _len(errs, w, side, p, "bullet")
            if d.get("win") not in ("a", "b", None):
                errs.append(f"{w}: win - a, b не None")
        elif kind == "cards":
            for it in _items(errs, w, d, 2, 4):
                _len(errs, w, "атауы", it[0], "label")
                _len(errs, w, "түсіндірме", it[1], "desc")
                _ic(errs, w, it[2] if len(it) > 2 else None)
        elif kind in ("bars", "ring", "funnel"):
            lo, hi = {"bars": (2, 6), "ring": (2, 5), "funnel": (3, 5)}[kind]
            xs = _items(errs, w, d, lo, hi)
            for t, v in xs:
                _len(errs, w, "items", t, "label")
                if not isinstance(v, (int, float)) or isinstance(v, bool) or v < 0:
                    errs.append(f"{w}: мән теріс емес сан болуы керек: {v!r}")
            if xs and sum(v for _, v in xs) <= 0:
                errs.append(f"{w}: мәндердің бәрі нөл")
            if kind == "funnel" and [v for _, v in xs] != sorted((v for _, v in xs), reverse=True):
                errs.append(f"{w}: воронка мәндері кемімелі болуы керек")
        elif kind == "stack":
            for t in _items(errs, w, d, 3, 6):
                _len(errs, w, "items", t, "bullet")
        elif kind == "chart":
            for ln in _items(errs, w, d, 1, 3, "lines"):
                _len(errs, w, "lines", ln["t"], "label")
                if len(ln["y"]) < 3 or not all(isinstance(v, (int, float)) for v in ln["y"]):
                    errs.append(f"{w}: сызықта кемінде 3 сан болуы керек")
            if len({len(ln["y"]) for ln in d["lines"]}) != 1:
                errs.append(f"{w}: сызықтардың нүкте саны бірдей болуы керек")
            if d.get("mark"):
                _len(errs, w, "mark", d["mark"][1], "bullet")
                if not 0 <= d["mark"][0] < len(d["lines"][0]["y"]):
                    errs.append(f"{w}: mark индексі сызықтан тыс")
        elif kind == "grid":
            for c in _items(errs, w, d, 4, 4, "cells"):
                _len(errs, w, "cells", c, "bullet")
            for k in ("xl", "yl"):
                _len(errs, w, k, d[k], "label")
            if len(d["x"]) != 2 or len(d["y"]) != 2:
                errs.append(f"{w}: x пен y - екі шеткі жазу")
        elif kind == "steps":
            for a, b in _items(errs, w, d, 3, 6):
                _len(errs, w, "белгі", a, "mid")
                _len(errs, w, "мәтін", b, "step")
        elif kind == "tree":
            _len(errs, w, "root", d["root"], "label")
            for it in _items(errs, w, d, 2, 4, "kids"):
                t, ic = _pair(it)
                _len(errs, w, "kids", t, "label")
                _ic(errs, w, ic)
        elif kind == "net":
            n = len(_items(errs, w, d, 3, 7, "nodes"))
            for t in d["nodes"]:
                _len(errs, w, "nodes", t, "mid" if n > 5 else "label")
            if not d["edges"] or any(not (0 <= a < n and 0 <= b < n and a != b) for a, b in d["edges"]):
                errs.append(f"{w}: edges - бар түйіндердің жұптары")
        elif kind == "check":
            for t, ok in _items(errs, w, d, 2, 6):
                _len(errs, w, "items", t, "step")
                if ok not in (0, 1):
                    errs.append(f"{w}: белгі 1 не 0")
        elif kind == "formula":
            _len(errs, w, "f", d["f"], "formula")
            for a, b in _items(errs, w, d, 1, 4, "parts"):
                _len(errs, w, "белгі", a, "label")
                _len(errs, w, "мағынасы", b, "desc")
        elif kind == "code":
            for s in _items(errs, w, d, 1, 8, "lines"):
                if len(s) > LIM["code"]:
                    errs.append(f"{w}: код жолы {len(s)} таңба, шегі {LIM['code']}: {s[:50]}")
        elif kind == "scale":
            for side in ("a", "b"):
                t, ic = _pair(d[side])
                _len(errs, w, side, t, "label")
                _ic(errs, w, ic)
        elif kind == "quote":
            _len(errs, w, "t", d["t"], "quote")
            _len(errs, w, "by", d["by"], "bullet")
            _ic(errs, w, d.get("i"))
        elif kind == "range":
            for k in ("l", "r"):
                _len(errs, w, k, d[k], "label")
            _len(errs, w, "t", d["t"], "bullet")
            if not 0 <= d["at"] <= 1:
                errs.append(f"{w}: at 0 мен 1 арасында")
        elif kind == "table":
            n = len(_items(errs, w, d, 2, 4, "head"))
            for r in _items(errs, w, d, 2, 5, "rows"):
                if len(r) != n:
                    errs.append(f"{w}: жолда {len(r)} ұяшық, баған саны {n}")
                for c in r:
                    _len(errs, w, "ұяшық", c, "cell")
            for c in d["head"][1:]:
                _len(errs, w, "баған", c, "cell")
        elif kind == "candles":
            for c in _items(errs, w, d, 4, 24, "c"):
                if len(c) != 4 or not (c[2] <= min(c[0], c[3]) and c[1] >= max(c[0], c[3])):
                    errs.append(f"{w}: шам (ашылу, жоғары, төмен, жабылу) болуы керек: {c}")
            if len(d.get("lines", ())) > 3:
                errs.append(f"{w}: lines 3-тен аспайды")
            for _v, t in d.get("lines", ()):
                _len(errs, w, "деңгей", t, "mid")
        elif kind == "swatch":
            for t, a, b in _items(errs, w, d, 2, 4):
                _len(errs, w, "атауы", t, "label")
                if not all(re.fullmatch(r"#[0-9a-fA-F]{6}", x) for x in (a, b)):
                    errs.append(f"{w}: түс #rrggbb түрінде болуы керек: {a} {b}")
        elif kind == "ui":
            for side in ("a", "b"):
                _len(errs, w, side, d[side]["t"], "label")
                for k, t in _items(errs, w + " " + side, d[side], 3, 6, "b"):
                    if k not in UI:
                        errs.append(f"{w}: блок {k} жоқ: {' '.join(UI)}")
                    if len(t) > LIM["ui"]:
                        errs.append(f"{w}: блок жазуы {len(t)} таңба, шегі {LIM['ui']}: {t}")
            if d.get("win") not in ("a", "b", None):
                errs.append(f"{w}: win - a, b не None")
        elif kind == "sym":
            _len(errs, w, "t", d["t"], "label")
            if d["k"] not in ("mirror", "rotate", "shift") or not 2 <= d["n"] <= 12:
                errs.append(f"{w}: k - mirror, rotate, shift; n - 2-12")
        hi = d.get("hi")
        if hi is not None and kind in ("flow", "bars", "grid", "table") and not isinstance(hi, int):
            errs.append(f"{w}: hi - бір индекс")
        if not errs:
            html_of(spec)
    except (KeyError, TypeError, ValueError, IndexError) as e:
        errs.append(f"{w}: {type(e).__name__}: {e}")
    return errs


if __name__ == "__main__":
    print(SPEC_HELP)
    print("Белгішелер:", " ".join(sorted(ICONS)))
