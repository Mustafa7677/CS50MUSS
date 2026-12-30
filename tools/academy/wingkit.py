# © 2026 AO17 командасы. All Rights Reserved.
"""«Бір сабақ - сегіз қанат»: әр сабақтың сегіз форматы (дағды академияларының ортақ қабаты).

Киіз үйдің қабырғасы қанаттардан құралады, сегіз қанат үй - үлкен үй. Сабақ та солай: бір тақырыпты оқушы сегіз жолмен өтеді,
әр өткен жол бір қанатты көтереді, ал тест - шаңырақ.

    r Оқу       мәтін, сызба, тереңірек бөлім, талданған үлгі, қатесі бар жұмыс (skillacad.py-дағы бөлімдер + fig, more, model, bug)
    f Көру      сабақ-фильм: Қызжібек, Төлеген, Бота, сызбалар, қазақша дауыс, ортасында бір болжау сұрағы; «Слайд» режимі - мұғалімге
    a Тыңдау    екі аудио: әңгіме және сұрақ-жауап (сұрақ, үнсіздік, жауап)
    c Комикс    жиі қате туралы төрт кадр (comic.py)
    t Құрал     академияның интерактив құралы (бұрыннан бар) және код зертханасы (lab: браузердегі Python не SQL)
    s Жағдаят   таңдауы мен салдары бар оқиға
    g Ойын      ұлттық ойындар үлгісіндегі ойындар (assets/js/ao-wings-games.js)
    k Карточка  аралықпен қайталау (Лейтнер: 1, 3, 7, 14, 30 күн)
    Тесттен кейін: есеп (num), қолдану сұрақтары (quiz), ағылшынша айту (en), өз сөзіңмен түсіндіру (teach), конспект, дереккөз (src)

Мазмұны: әр сабақ - бір файл, tools/academy/wings/<академия>/<сабақ>.py ішіндегі W = {...} (үлгісі: business/b01.py, finance/f07.py; ережесі: docs/WINGS.md).
Дауыс: tools/make_voice.py -> assets/audio/<академия>/<сабақ>.mp3, уақыт белгілері tools/academy/data/wing_audio.json.
Браузерде: assets/js/ao-wings.js, assets/css/ao-wings.css. Прогресс - академияның өз кілтінде, «fmt» өрісінде (ao17:<id>.fmt):
{"w": {"b01": {"f": уақыты}}, "g": {"b01": {ойын: үздік}}, "srs": {"b01-<ұғым кілті>": {box, due, n}}, "x": емтихан}. Мәтін сақталса да, құрылғыдан шықпайды.
"""
import contextlib
import hashlib
import html
import importlib.util
import io
import json
import re
from pathlib import Path

import comic as CM
import comic_fit as CF
import figs as FG
import kkspeech as KS
import ldepth as LD

ROOT = Path(__file__).resolve().parent.parent.parent
DIR = Path(__file__).resolve().parent / "wings"
E = FG.E   # html.escape және бөлінбейтін сандар
QT = lambda t: E(t) if t.startswith("«") else f"«{E(t)}»"  # noqa: E731  - атау тырнақшадан басталса, қосарланбайды

# (коды, атауы, белгішесі, не береді)
WINGS = [("r", "Оқу", "book-open", "мәтін, сызба, үлгі"), ("f", "Көру", "video", "дауысты сабақ-фильм"), ("a", "Тыңдау", "headphones", "әңгіме мен сұрақ-жауап"),
         ("c", "Комикс", "messages-square", "жиі қате, төрт кадр"), ("t", "Құрал", "wrench", "өз дерегіңмен жұмыс"), ("s", "Жағдаят", "signpost", "таңдау мен салдар"),
         ("g", "Ойын", "dice-5", "ұлттық ойын үлгісінде"), ("k", "Карточка", "layers", "аралықпен қайталау")]
NAME = {w[0]: w[1] for w in WINGS}
WHO = {"N": "Қызжібек", "M": "Төлеген", "B": "Бота"}
MOODS = ("calm", "happy", "think", "wow", "worried", "laugh")
BGS = ("steppe", "night", "yurt", "city", "class", "lab", "market", "space", "office", "sea")
CSS, JS = "assets/css/ao-wings.css", "assets/js/ao-wings.js"
# Маршрут батырмалары (тәртібі ao-wings.js PATHS-пен бірдей) HTML-де дайын тұрады: скрипт кейін қосса, баяу желіде сабақ төмен секіреді. Скриптсіз жасырын (ao-wings.css)
TIME = '<p class="wg-time"><span>Қанша уақытың бар?</span>' + "".join(f'<button type="button" aria-pressed="false" data-path="{i}">{t}</button>' for i, t in enumerate(("3 минут", "10 минут", "Толық"))) + "</p>"
AUDIO_JSON = Path(__file__).resolve().parent / "data" / "wing_audio.json"
AUDIO = json.loads(AUDIO_JSON.read_text(encoding="utf-8")) if AUDIO_JSON.exists() else {}
# HTML: дереккөз бен лицензияға сілтеме - CC BY 4.0 талабы (сабақ, форматтар, хабтың плеері, басты бет)
CREDIT = ('Дауыс жасанды: <a href="https://github.com/IS2AI/Kazakh_TTS">ISSAI KazakhTTS</a> моделі, '
          '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>')

# ---------------------------------------------------------------- мәтін: «{жазылуы|айтылуы}»
SAY = re.compile(r"\{([^{}]+)\|([^{}|]+)\}")   # соңғы сызық бөледі: {|ψ⟩|кет пси} жұмыс істейді
SPOKEN_OK = re.compile(r"^[\u0400-\u04ff\s.,!?:;«»()\-…]+$")
BANNED = re.compile(r"[—–]|INSIDE TECH|Нұрай|Мустафа|Ұстаз|\bИИ\b")


def shown(s):
    """Экрандағы жазылуы: «{CAC|си эй си}» -> «CAC»."""
    return SAY.sub(r"\1", s)


def spoken(s):
    """Дауысталатын түрі: «{h = 3|аш тең үш}, 20%» -> «аш тең үш, жиырма пайыз». Сан, пайыз, теңге, белгілі қысқарту - kkspeech.say."""
    out, i = [], 0
    for m in SAY.finditer(s):
        out += [KS.say(s[i:m.start()]), m.group(2)]
        i = m.end()
    return "".join(out) + KS.say(s[i:])


# ---------------------------------------------------------------- мазмұн
_CACHE = {}


def load(aid):
    """{"b01": W, ...}: tools/academy/wings/<aid>/ қалтасындағы сабақтар."""
    if aid not in _CACHE:
        _CACHE[aid] = {}
        for p in sorted((DIR / aid).glob("*.py")):
            sp = importlib.util.spec_from_file_location(f"wings_{aid}_{p.stem}", p)
            m = importlib.util.module_from_spec(sp)
            sp.loader.exec_module(m)
            _CACHE[aid][p.stem] = m.W
    return _CACHE[aid]


def ids():
    """Мазмұны бар академиялар."""
    return sorted(p.name for p in DIR.iterdir() if p.is_dir() and any(p.glob("*.py")))


def tkey(kk):
    """Ұғымның тұрақты кілті: карточканың кестесі ұғымның орнына емес, атауына байланады."""
    return hashlib.md5(shown(kk).strip().lower().encode("utf-8")).hexdigest()[:6]


def of(S, L):
    return load(S.ID).get(L["id"])


def film_script(w):
    """Фильмнің дауысы: [(кім, айтылатын мәтін)], сахна ретімен."""
    return [(u[0], spoken(u[1])) for sc in w["film"]["sc"] for u in sc["say"]]


def recall_script(w):
    """Сұрақ-жауап аудиосы: [(кім, мәтін, кейінгі үнсіздік секундпен, экрандағы мәтін)]."""
    out = [("N", "Сұрақ пен жауап. Әр сұрақтан кейін аз ғана үнсіздік болады: жауабын дауыстап айтып үлгер.", .9, "Әр сұрақтан кейін үнсіздік болады: жауабын дауыстап айтып үлгер.")]
    for t in w["terms"][:6]:
        q = f"{t[0][:1].upper() + t[0][1:]} деген не?"
        out.append(("N", spoken(q), 4.0, shown(q)))
        out.append(("M", spoken(t[2]), 1.0, shown(t[2])))
    out.append(("N", "Енді осы сабақты бір адамға өз сөзіңмен түсіндіріп көр.", .4, "Енді осы сабақты бір адамға өз сөзіңмен түсіндіріп көр."))
    return out


def digest(lines):
    return hashlib.sha256(json.dumps([list(map(str, x)) for x in lines], ensure_ascii=False).encode("utf-8")).hexdigest()[:12]


def audio_of(aid, lid, w):
    """Дайын дауыс: мәтіні өзгермеген болса ғана. Қайтарады {"f": {...}|None, "q": {...}|None}."""
    a = AUDIO.get(f"{aid}/{lid}") or {}
    out = {}
    for k, script in (("f", film_script(w)), ("q", recall_script(w))):
        x = a.get(k)
        rel = f"assets/audio/{aid}/{lid}{'' if k == 'f' else '-q'}.mp3"
        # мекенжайдағы із: дауыс қайта жазылса, браузер ескі mp3-ті емес, жаңасын алады
        out[k] = {**x, "src": f"{rel}?{hashlib.sha256(f'{x['h']}{x['d']}'.encode()).hexdigest()[:8]}"} if x and x["h"] == digest(script) and (ROOT / rel).exists() else None
    return out


# ---------------------------------------------------------------- шаңырақ: сегіз қанат пен түндік
def _sector(i, r0, r1, gap=.07):
    import math
    a0, a1 = -math.pi / 2 + math.pi / 4 * i + gap, -math.pi / 2 + math.pi / 4 * (i + 1) - gap
    p = lambda r, a: f"{60 + r * math.cos(a):.1f} {60 + r * math.sin(a):.1f}"  # noqa: E731
    return f"M{p(r0, a0)}L{p(r1, a0)}A{r1} {r1} 0 0 1 {p(r1, a1)}L{p(r0, a1)}A{r0} {r0} 0 0 0 {p(r0, a0)}Z"


def ring_svg(cls="wg-ring"):
    seg = "".join(f'<path class="wg-q" data-seg="{w[0]}" d="{_sector(i, 30, 55)}"/>' for i, w in enumerate(WINGS))
    return (f'<svg class="{cls}" viewBox="0 0 120 120" aria-hidden="true">{seg}<g class="wg-top"><circle cx="60" cy="60" r="21"/>'
            f'<path d="M42 52Q60 42 78 52M40 60Q60 50 80 60M52 42Q42 60 52 78M60 40Q50 60 60 80M42 68Q60 78 78 68M68 42Q78 60 68 78"/></g></svg>')


# ---------------------------------------------------------------- сабақ беті
def _film_panel(aid, L, w, au, pre):
    f = w["film"]
    sc = []
    for i, s in enumerate(f["sc"]):
        fig = f'<div class="wg-box">{FG.html_of(s["f"])}</div>' if s.get("f") else ""
        says = "".join(f'<p data-who="{u[0]}" data-mood="{u[2] if len(u) > 2 else _mood(u[1])}"><b>{WHO[u[0]]}:</b> <span>{E(shown(u[1]))}</span></p>' for u in s["say"])
        ask = ""
        if s.get("ask"):
            q, opts, ok, why = s["ask"]
            ask = f'<div class="wv-guess"><b>Болжап көр:</b> {E(q)} ({E(", ".join(opts))})<details><summary>Жауабы</summary>{E(opts[ok])}. {E(why)}</details></div>'
        sc.append(f'<li class="wv-sc" data-bg="{s.get("bg") or f.get("bg") or "steppe"}"><h4>{E(s["h"])}</h4>{fig}{says}{ask}</li>')
    n = f" · {_mmss(au['f']['d'])}" if au["f"] else ""
    return (f'<section class="wg-p" id="wp-f" data-wp="f" aria-labelledby="h-wf"><h3 id="h-wf">Сабақ-фильм: {QT(f["t"])}</h3>'
            f'<p class="wg-l">{len(f["sc"])} сахна{n}. Дауыссыз да түсінікті: сөзі экранда жазылып тұрады.</p>'
            f'<div data-film></div><details class="wv-text" data-film-text open><summary>Фильмнің мәтіні</summary><ol class="wv-list">{"".join(sc)}</ol></details></section>')


def _mood(t):
    t = shown(t).strip()
    return "think" if t.endswith("?") else "happy" if t.endswith("!") else "calm"


def case_steps(c):
    """Жағдаяттың үздік жолындағы қадамдары. Тармақтың қосымша қадамы (ауыр қателіктен кейін ғана ашылады) бұған кірмейді."""
    out, i, S = [], 0, c["steps"]
    while 0 <= i < len(S):
        out.append(S[i])
        o = next((o for o in S[i]["o"] if o[1] == 2), ())
        i = o[3] if len(o) > 3 else i + 1
    return out


def case_way(c):
    """Сабақ жоспары мен кітапханада айтылатын шешім саны; ao-wings-class.js, way() дәл осылай санайды."""
    return len(case_steps(c))


def _mmss(sec):
    sec = int(round(sec))
    return f"{sec // 60}:{sec % 60:02d}"


def _audio_panel(w, au, pre):
    tr = []
    for k, name, lead in (("f", "Әңгіме", "Фильмнің дауысы: жолда, далада, көзді демалдырып тыңдауға."), ("q", "Сұрақ-жауап", "Сұрақ естисің, үнсіздікте өзің жауап бересің, сосын дұрыс жауабын тыңдайсың.")):
        if au[k]:
            tr.append(f'<div class="wa-t" data-track="{k}"><h4>{name}</h4><p>{lead}</p><audio controls preload="none" src="{pre}{au[k]["src"]}"></audio></div>')
    if not tr:
        return ""
    qa = "".join(f'<li data-who="{x[0]}">{E(x[3])}</li>' for x in recall_script(w))
    return (f'<section class="wg-p" id="wp-a" data-wp="a" aria-labelledby="h-wa"><h3 id="h-wa">Тыңдау</h3><div class="wa" data-tracks>{"".join(tr)}</div>'
            f'<details class="wa-text"><summary>Сұрақ-жауаптың мәтіні</summary><ol data-qa>{qa}</ol></details><p class="wg-cr">{CREDIT}.</p></section>')


def _comic_panel(aid, L, w):
    c = w["comic"]
    uid = CM.uid_of(f"{aid}{L['id']}w")
    # телефонда сурет ішіндегі жазу ұсақ шығады: сол мәтін кадрдың астында да жазылады (CSS тек тар экранда көрсетеді)
    art = CM.strip(c, uid, cls="wg-cx").split("</figure>")
    for i, pn in enumerate(c["panels"]):
        if pn.get("prop") and pn["prop"][0] in CM.TEXTY:
            alt = CM.prop_alt(*pn["prop"])
            art[i] += f'<figcaption class="cx-pt" aria-hidden="true">{E((alt[:1].upper() + alt[1:]).replace(" ⏎ ", " / "))}</figcaption>'
    return (f'<section class="wg-p" id="wp-c" data-wp="c" aria-labelledby="h-wc"><h3 id="h-wc">Комикс: {QT(c["t"])}</h3>'
            f'<p class="wg-l">Осы тақырыптағы жиі қате және оның шешуі.</p>{"</figure>".join(art)}</section>')


def _cards_panel(w):
    dl = "".join(f'<div><dt>{E(shown(t[0]))}<span lang="en">{E(t[1])}</span></dt><dd>{E(shown(t[2]))}{f" <em>{E(t[3])}</em>" if len(t) > 3 and t[3] else ""}</dd></div>' for t in w["terms"])
    return (f'<section class="wg-p" id="wp-k" data-wp="k" aria-labelledby="h-wk"><h3 id="h-wk">Карточка: {len(w["terms"])} ұғым</h3>'
            f'<p class="wg-l">Алдымен өзің айт, сосын аудар. Қиынын жиірек, оңайын сирек қайталайсың: 1, 3, 7, 14, 30 күн.</p><div data-cards></div>'
            f'<details class="wk-list" data-terms open><summary>Барлық ұғым бір тізімде</summary><dl>{dl}</dl></details></section>')


def _js_panel(k, title, lead, attr):
    return (f'<section class="wg-p" id="wp-{k}" data-wp="{k}" aria-labelledby="h-w{k}"><h3 id="h-w{k}">{title}</h3><p class="wg-l">{lead}</p>'
            f'<div {attr}><p class="mk-nojs">Бұл бөлім JavaScript қосулы болғанда жұмыс істейді.</p></div></section>')


def hero_html(w):
    """Сабақтың кіріспесіндегі киіз үй: көтерілген қанаттар мен шаңырақ (тест)."""
    return f'<div class="wg-hr">{ring_svg()}<p class="wg-n" data-wg-n aria-live="polite"></p></div>' if w else ""


def stage_html(S, L, pre, read="#s1"):
    """Hero-дан кейінгі форматтар сахнасы. Мазмұны жоқ сабақта бос жол (бет бұрынғыдай қалады). Дауысы жоқ сабақта «Тыңдау» көрсетілмейді."""
    w = of(S, L)
    if not w:
        return ""
    au = audio_of(S.ID, L["id"], w)
    href = {"r": read, "t": "#tool"}
    has = [x for x in WINGS if x[0] != "a" or au["f"] or au["q"]]
    nav = "".join(f'<li><a href="{href.get(k, "#wp-" + k)}" data-wing="{k}">{FG.ico(ic, "wg-ic")}<b>{n}</b><small>{d}</small></a></li>' for k, n, ic, d in has)
    nav += f'<li><a class="is-top" href="#quiz" data-top>{FG.ico("tent", "wg-ic")}<b>Тест</b><small>шаңырағы</small></a></li>'
    cs = w["case"]
    return f"""
      <section class="wg" id="wings" data-wg="{L['id']}" data-aid="{S.ID}" aria-labelledby="h-wings">
        <header class="wg-h"><h2 id="h-wings">Бір сабақ - сегіз қанат</h2>
          <p>Кез келген форматтан баста. Әр аяқталған формат киіз үйдің бір қанатын көтереді, ал тест - шаңырағы. Мұғалімге: <a href="#synyp">сыныпта өткізу</a>.</p>
          {TIME}</header>
        <nav class="wg-nav" aria-label="Сабақтың форматтары"><ul>{nav}</ul></nav>
        <div class="wg-ps">
{_film_panel(S.ID, L, w, au, pre)}
{_audio_panel(w, au, pre)}
{_comic_panel(S.ID, L, w)}
{_js_panel("s", f'Жағдаят: {QT(cs["t"])}', E(cs["role"]), "data-case")}
{_js_panel("g", "Ойын", "Ұлттық ойын үлгісіндегі ойынның бірін таңда. Сұрақтары осы сабақтан, ұпайың осы құрылғыда сақталады.", "data-games")}
{_cards_panel(w)}
        </div>
      </section>"""


def fig_html(L, w, sec):
    """Мәтін бөлімінен кейінгі сызба(лар): sec - «s1», «s2»..."""
    if not w:
        return ""
    return "".join(f'\n      <figure class="wg-fig"><div class="wg-box">{FG.html_of(spec)}</div><figcaption>{E(cap)}</figcaption></figure>' for at, spec, cap in w["fig"] if at == sec)


def _tables(h, title):
    """Кең кесте телефонда өз ішінде айналады, бетті созбайды. Аймақтың аты - кестенің caption-ы не жақын тақырыбы: әйтпесе экран оқу құралы «Кесте, Кесте» деп қана айтады."""
    h, used = FG.nb(h), {}

    def wrap(m):
        near = re.findall(r"<caption[^>]*>(.*?)</caption>", m.group(0), re.S) or re.findall(r"<h[3-5][^>]*>(.*?)</h[3-5]>", h[:m.start()], re.S)[-1:] or [E(title)]
        name = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", near[0])).strip().rstrip(".:").replace('"', "&quot;")
        used[name] = k = used.get(name, 0) + 1
        return f'<div class="wg-tb" role="region" aria-label="{f"{k}-кесте" if k > 1 else "Кесте"}: {name}" tabindex="0">{m.group(0)}</div>'
    return re.sub(r"<table>.*?</table>", wrap, h, flags=re.S)


def scripts(w):
    return () if not w else (("assets/js/ao17-editor.js",) if w.get("lab") else ()) + (JS,)


def styles(w):
    return () if not w else (("assets/css/ao17-editor.css",) if w.get("lab") else ()) + (CSS,)


def more_html(L, w, h=2):
    """Мәтіннің жалғасы: тереңірек түсіндіру (сабақтың өз бөлімдерінен кейін). h=3: 7 кезеңді сабақтың теория бөлімінің ішінде."""
    if not w:
        return ""
    if h == 3:
        return "".join(f'\n        <div class="wg-x" id="x{i}"><p class="wg-xk">Тереңірек</p><h3>{E(t)}</h3>\n{_tables(b, t)}</div>' for i, (t, b) in enumerate(w["more"], 1))
    return "".join(f'\n      <section class="mk-sec wg-x" id="x{i}" aria-labelledby="h-x{i}"><p class="wg-xk">Тереңірек</p><h2 id="h-x{i}">{E(h)}</h2>\n{_tables(b, h)}\n      </section>' for i, (h, b) in enumerate(w["more"], 1))


def model_html(L, w):
    """Талданған үлгі: дайын жұмыстың үзінділері және әр үзіндінің неге солай екені."""
    if not w:
        return ""
    m = w["model"]
    lang = m.get("lang", "kk")
    at = ' lang="en"' if lang == "en" else ' translate="no"' if lang == "code" else ""
    li = "".join(f'<li><div class="wm-f{" is-code" if lang == "code" else ""}"{at}>{E(f)}</div><p class="wm-n">{E(n)}</p></li>' for f, n in m["parts"])
    lead = f'<p class="mk-ti">{E(m["lead"])}</p>' if m.get("lead") else ""
    return f"""
      <section class="wg-more wg-model" id="model" aria-labelledby="h-model"><h2 id="h-model">Талданған үлгі: {E(m['t'])}</h2>
        {lead}<ol class="wm">{li}</ol>
      </section>"""


def bug_lines(L, w):
    """«Қатені тап» жолдары: өз жолдары не 7 кезеңді сабақтың debug коды."""
    g = w["bug"]
    return g["lines"] if "lines" in g else [x for x in L["debug"][1].split("\n")]


def bug_html(L, w):
    """Қатесі бар жұмыс: оқушы қате жолдарды өзі табады. 7 кезеңді сабақта debug бөлімінің өзінде ашылады (bug_box)."""
    if not w or "lines" not in w["bug"]:
        return ""
    g = w["bug"]
    lead = f'<p class="mk-ti">{E(g["lead"])}</p>' if g.get("lead") else ""
    return f"""
      <section class="wg-more wg-bug" id="bug" aria-labelledby="h-bug"><h2 id="h-bug">Қатені тап: {E(g['t'])}</h2>
        {lead}{bug_box(L, w)}
      </section>"""


def bug_box(L, w, why=True):
    """why=False: беттің өзінде жауабы бар (7 кезеңді сабақтың debug бөлімі), екінші рет жазылмайды."""
    g, ls = w["bug"], bug_lines(L, w)
    li = "".join(f'<li value="{i}">{E(x) or "&#160;"}</li>' for i, x in enumerate(ls, 1))
    ans = "".join(f"<li><b>{n}-жол.</b> {E(y)}</li>" for n, y in g["bad"])
    ans = f"<details><summary>Алдымен өзің тап, сосын қателерін аш</summary><ul>{ans}</ul></details>" if why else ""
    return (f'<div class="wb{" is-code" if g.get("code") or "lines" not in g else ""}" data-bug><p class="wb-n">Мұнда {len(g["bad"])} қате бар. Қате жолдарды белгіле.</p><ol class="wb-l">{li}</ol>{ans}</div>')


def debug_box(L, w):
    """7 кезеңді сабақтың debug бөліміне: сол кодтың үстінде қате іздеу."""
    return bug_box(L, w, False) if w and "lines" not in w["bug"] else ""


def challenge_html(L, w):
    """7 кезеңді сабақтың дербес тапсырмасына: үш кеңес және өзін-өзі бағалау кестесі. Дайын шешім берілмейді."""
    if not w or not w.get("hints"):
        return ""
    hi = "".join(f"<details><summary>{i}-кеңес</summary><p>{E(h)}</p></details>" for i, h in enumerate(w["hints"], 1))
    rows = "".join(f'<tr><th scope="row">{E(r[0])}</th>' + "".join(f"<td>{E(x)}</td>" for x in r[1:]) + "</tr>" for r in w["rubric"])
    return f"""
        <div class="wh"><h3>Тығырыққа тірелсең</h3><p class="mk-ti">Кеңестерді ретімен аш: әрқайсысы бір қадам ғана көрсетеді.</p>{hi}</div>
        <div class="wr"><h3>Жұмысыңды өзің бағала</h3><p class="mk-ti">Әр жолдан жұмысыңа сай келетін деңгейді таңда.</p>
          <div class="wg-tb" role="region" aria-label="Бағалау кестесі" tabindex="0"><table data-rub><thead><tr><th scope="col">Критерий</th><th scope="col">Бастапқы</th><th scope="col">Жақсы</th><th scope="col">Өте жақсы</th></tr></thead><tbody>{rows}</tbody></table></div><p class="wr-s" data-rub-s aria-live="polite"></p></div>"""


def lab_tests(w):
    """Код зертханасының тесттері: күтілетін мәндер үлгі шешімнен (ref) есептеледі. ref бетке шықпайды."""
    lb = w["lab"]
    if lb["lang"] == "sql":
        import sqlite3
        db = sqlite3.connect(":memory:")
        db.executescript(lb["setup"])
        cur = db.execute(lb["ref"])
        return {"cols": len(cur.description), "rows": [list(r) for r in cur.fetchall()], "ord": bool(re.search(r"\border\s+by\b", lb["ref"], re.I))}
    env = {"__name__": "lab"}
    with contextlib.redirect_stdout(io.StringIO()):   # кодтың print жолдары құрастыру журналына шықпайды
        exec(compile(lb["ref"], "ref.py", "exec"), env)  # noqa: S102  (өз мазмұнымыз, сыртқы код емес)
        return [[ex, repr(eval(ex, env)), t] for ex, t in lb["tests"]]  # noqa: S307


def lab_html(L, w):
    """Код зертханасы: браузерде нағыз Python (Pyodide) не SQLite, тесттері бірден тексереді."""
    if not w or not w.get("lab"):
        return ""
    lb = w["lab"]
    hi = "".join(f"<details><summary>{i}-кеңес</summary><p>{E(h)}</p></details>" for i, h in enumerate(lb["hints"], 1))
    what = "SQLite" if lb["lang"] == "sql" else "Python"
    return f"""
      <section class="wg-more wg-lab" id="lab" aria-labelledby="h-lab"><h2 id="h-lab">Код зертханасы: {E(lb['t'])}</h2>
        <p>{E(lb['task'])}</p>
        <div class="wl" data-lab><pre class="pro-code" tabindex="0"><code>{E(lb['starter'])}</code></pre></div>
        <p class="mk-ti">Код осы беттің өзінде, браузеріңдегі нағыз {what} ортасында орындалады. Бірінші іске қосуда орта жүктеледі, ол үшін интернет керек.</p>{hi}
      </section>"""


def _num_html(w):
    if not w.get("num"):
        return ""
    li = "".join(f'<li data-ans="{v}" data-tol="{tol}"><p id="h-n{i}">{E(q)}</p><p class="wn-r"><label><span class="mk-sr">Жауабың</span><input type="text" inputmode="decimal" autocomplete="off" aria-describedby="h-n{i}"> {E(unit)}</label></p>'
                 f'<details><summary>Шешуі</summary><p>{E(why)}</p></details></li>' for i, (q, _ex, v, tol, unit, why) in enumerate(w["num"], 1))
    return f"""
        <details class="wg-dt" id="num"><summary><h3>Санап көр</h3><small>{len(w['num'])} есеп</small></summary>
          <p class="mk-ti">Алдымен өзің есепте, сосын шешуімен салыстыр. Калькулятор қолдануға болады.</p><ol class="wn" data-num>{li}</ol></details>"""


def _en_html(w):
    if not w.get("en"):
        return ""
    li = "".join(f'<li><p>{E(q)}</p><details><summary>Үлгі жауап</summary><p lang="en" data-en>{E(a)}</p></details></li>' for q, a in w["en"])
    return f"""
        <details class="wg-dt" id="speak"><summary><h3>Ағылшынша айтып көр</h3><small>{len(w['en'])} сұрақ</small></summary>
          <p class="mk-ti">Жауабыңды дауыстап айт, сосын үлгісімен салыстыр. Үлгіні жаттама: өз мысалыңды қой.</p><ol class="we" data-speak>{li}</ol></details>"""


def src_html(L, w):
    """Сырттан алынған фактілердің дереккөзі және қаралған күні."""
    if not w or not w.get("src"):
        return ""
    li = "".join(f'<li>{E(c)} <a href="{E(u)}" rel="noopener">{E(re.sub(r"^https?://(www[.])?", "", u).split("/")[0])}</a> <small>қаралған күні: {E(d)}</small></li>' for c, u, d in w["src"])
    return f"""
      <section class="mk-rel wg-src" id="src" aria-labelledby="h-src"><h2 id="h-src">Дереккөздер</h2><p class="mk-ti">Заң, салық, баға сияқты деректер өзгеріп тұрады: қолданар алдында ресми беттен қайта қара.</p><ul>{li}</ul></section>"""


def after_quiz_html(S, L):
    """Тесттен кейінгі тереңдету: қолдану сұрақтары, есеп, ағылшынша айту, өз сөзіңмен түсіндіру, конспект. Бәрі жабық тұрады, бетті созбайды."""
    w = of(S, L)
    if not w:
        return ""
    q, pts = w["teach"]
    li = "".join(f"<li>{E(p)}</li>" for p in pts)
    return f"""
      <section class="wg-more wg-after" id="after" aria-labelledby="h-after"><h2 id="h-after">Тесттен кейін: білгеніңді қолдан</h2>
        <p class="mk-ti">Бұл бөлімдер сабақтың аяқталуына әсер етпейді: жаңа жағдайда байқап көруге арналған.</p>
        <details class="wg-dt" id="deep"><summary><h3>Қолданып көр</h3><small>{len(w['quiz'])} сұрақ, әр нұсқаның түсіндірмесі бар</small></summary>
          <div data-deep><p class="mk-nojs">Бұл бөлім JavaScript қосулы болғанда жұмыс істейді.</p></div></details>{_num_html(w)}{_en_html(w)}
        <details class="wg-dt wg-teach" id="teach"><summary><h3>Өз сөзіңмен түсіндір</h3><small>басқаға үйретсең, өзің де ұғасың</small></summary>
          <p>{E(q)}</p>
          <label class="mk-f"><span>Түсіндірмең (тек осы құрылғыда сақталады)</span><textarea rows="4" data-teach></textarea></label>
          <details><summary>Жазып болдың ба? Түсіндірмеңді салыстыр</summary><p>Жауабыңда мыналар бар ма:</p><ul>{li}</ul></details></details>
        <div class="wg-cls" id="synyp" role="group" aria-labelledby="h-synyp"><h3 id="h-synyp">Сабақты сыныпта өткізу</h3>
          <p>Мұғалімге: осы сабақ тақтаға үлкен слайдтармен шығады. Ішінде кіріспе сұрақ, фильм, комикс, жағдаят, топтық ойын мен шығу сұрақтары бар. Оқушылар туралы ештеңе сақталмайды.</p>
          <ul><li><button type="button" class="btn" data-taqta hidden>Тақта режимін ашу</button></li>
            <li><a class="btn secondary" href="../../komekshi.html?lesson={S.ID}/{L['id']}">Сабақ жоспары</a></li>
            <li><button type="button" class="btn secondary" data-sheet hidden>Бір беттік конспект (басып шығару)</button></li></ul></div>
      </section>"""


def _deep(x, f, k=""):
    if isinstance(x, str):
        return f(k, x)
    if isinstance(x, dict):
        return {a: b if a in ("src", "pk", "setup", "starter", "tests") else _deep(b, f, a) for a, b in x.items()}
    if isinstance(x, (list, tuple)):
        return [_deep(b, f, k) for b in x]
    return x


def _terms(w):
    return [[shown(t[0]), t[1], shown(t[2]), t[3] if len(t) > 3 else "", tkey(t[0])] for t in w["terms"]]


def data_json(S, L):
    """Браузерге керек дерек (бетке енгізілген JSON): уақыт белгілері, жағдаят, ойын, карточка, қолдану сұрақтары."""
    w = of(S, L)
    if not w:
        return ""
    au = audio_of(S.ID, L["id"], w)
    trk = lambda a: {"src": a["src"], "d": a["d"], "u": a["u"], "pk": a["pk"]} if a else None  # noqa: E731
    ask = next(([i, *s["ask"]] for i, s in enumerate(w["film"]["sc"]) if s.get("ask")), None)
    d = {"id": L["id"], "aid": S.ID, "kk": L["kk"], "ac": S.KK, "film": {"t": w["film"]["t"], "a": trk(au["f"]), "ask": ask}, "rec": trk(au["q"]), "terms": _terms(w),
         "facts": [[a, 1 if b else 0, c] for a, b, c in w["facts"]], "order": w["order"], "sort": w["sort"], "case": w["case"], "quiz": w["quiz"],
         "base": [list(q) for q in L["quiz"]], "bug": {"bad": [list(b) for b in w["bug"]["bad"]]}}
    if w.get("lab"):
        lb = w["lab"]
        d["lab"] = {"lang": lb["lang"], "starter": lb["starter"], "tests": lab_tests(w), **({"setup": lb["setup"]} if lb["lang"] == "sql" else {})}
    d = _deep(d, lambda k, v: v if k in ("src", "pk", "setup", "starter", "tests") else FG.nb(v))
    return ('\n  <script type="application/json" id="wg-data">' + json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>")


# ---------------------------------------------------------------- академия беті
def counts(S):
    """Академия бетіндегі формат сандары: бәрі дайын мазмұннан саналады."""
    W = load(S.ID)
    ws = [(L, W[L["id"]]) for L in S.CC.LESSONS if L["id"] in W]
    if not ws:
        return None
    au = [audio_of(S.ID, L["id"], w) for L, w in ws]
    return {"n": len(ws), "film": len(ws), "aud": sum(bool(a[k]) for a in au for k in "fq"), "min": round(sum(a[k]["d"] for a in au for k in "fq" if a[k]) / 60),
            "panels": sum(len(w["comic"]["panels"]) for _, w in ws), "case": len(ws), "steps": sum(len(w["case"]["steps"]) for _, w in ws),
            "cards": sum(len(w["terms"]) for _, w in ws), "game": sum(len(w["facts"]) + len(w["sort"]["items"]) + len(w["order"]["s"]) + len(w["terms"]) for _, w in ws),
            "quiz": sum(len(L["quiz"]) + len(w["quiz"]) for L, w in ws), "num": sum(len(w.get("num", ())) for _, w in ws), "model": len(ws), "bug": sum(len(w["bug"]["bad"]) for _, w in ws), "lab": sum(1 for _, w in ws if w.get("lab")),
            "fig": sum(len(w["fig"]) + sum(1 for s in w["film"]["sc"] if s.get("f")) for _, w in ws)}


def bank(S):
    """Емтихан мен қайталау беттеріне арналған банк: сабақтың ұғымдары мен сұрақтары."""
    W = load(S.ID)
    out = []
    for L in S.CC.LESSONS:
        w = W.get(L["id"])
        if not w:
            continue
        out.append({"id": L["id"], "kk": L["kk"], "st": L["stage"], "terms": _terms(w), "quiz": [list(q) for q in w["quiz"]], "base": [list(q) for q in L["quiz"]],
                    "facts": [[a, 1 if b else 0, c] for a, b, c in w["facts"]], "num": [[q, v, tol, unit, why] for q, _e, v, tol, unit, why in w.get("num", ())]})
    return {"id": S.ID, "kk": S.KK, "a": S.A1, "a2": S.A2, "stages": [[s[0], s[1]] for s in S.CC.STAGES], "lessons": out} if out else None


def bank_js(S):
    b = bank(S)
    if not b:
        return None
    return ("/* © 2026 AO17 командасы. All Rights Reserved. tools/academy/wingkit.py жасаған файл: қолмен түзетпеңіз. */\n"
            f"(window.AO17Bank = window.AO17Bank || {{}})[{json.dumps(S.ID)}] = " + json.dumps(b, ensure_ascii=False, separators=(",", ":")) + ";\n")


# ---------------------------------------------------------------- тексеру
def _txt(errs, w, name, s, lo, hi):
    if not isinstance(s, str) or not s.strip():
        errs.append(f"{w}: {name} бос")
        return
    n = len(shown(s))
    if not lo <= n <= hi:
        errs.append(f"{w}: {name} {n} таңба, {lo}-{hi} аралығында болуы керек: «{s[:46]}»")


def _say_ok(errs, w, name, s):
    t = spoken(s)
    if not SPOKEN_OK.match(t):
        bad = sorted(set(re.sub(r"[\u0400-\u04ff\s.,!?:;«»()\-…]", "", t)))
        errs.append(f"{w}: {name} дауысталмайтын таңба {bad}: санды сөзбен жаз не {{жазылуы|айтылуы}} қолдан: «{s[:60]}»")


def _strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from _strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from _strings(v)


NUM = re.compile(r"\d[\d \u00a0]*\d(?:,\d+)?|\d+(?:,\d+)?")
TAGS = {"p", "ul", "ol", "li", "b", "i", "em", "code", "table", "thead", "tbody", "tr", "th", "td", "br", "sup", "sub", "small", "h3", "blockquote"}
FIELDS = ("more", "terms", "fig", "film", "comic", "model", "bug", "case", "facts", "order", "sort", "quiz", "teach")
OPTIONAL = ("num", "en", "src", "calc", "given", "lab", "hints", "rubric")
CODE_AIDS = ("agi", "robotics", "quantum", "future", "se", "is")   # тақырыбы кодпен ашылатын академиялар: lab міндетті


def _norm(t):
    """«87,30» мен «87,3» - бір сан."""
    t = re.sub(r"[ \u00a0]", "", str(t))
    return t.rstrip("0").rstrip(",") if "," in t else t


def _fmt(v):
    """Есептелген санның жазылу түрлері: 80829 -> «80829», 13.5 -> «13,5»."""
    return str(int(v)) if float(v).is_integer() else f"{v:.10g}".replace(".", ",")


def _ratio(opts, ok):
    wrong = [len(shown(o)) for i, o in enumerate(opts) if i != ok]
    return len(shown(opts[ok])) / (sum(wrong) / len(wrong))


def _quiz(errs, w, qs, lo, hi):
    if not lo <= len(qs) <= hi:
        errs.append(f"{w}: quiz саны {len(qs)}, {lo}-{hi} керек")
    longest = 0
    for i, q in enumerate(qs, 1):
        try:
            t, opts, ok, why = q
        except (ValueError, TypeError):
            errs.append(f"{w}: quiz {i}: (сұрақ, [нұсқалар], дұрысының индексі, [әр нұсқаның түсіндірмесі]) болуы керек")
            continue
        _txt(errs, w, f"quiz {i} сұрағы", t, 12, 260)
        if not 3 <= len(opts) <= 4 or len(set(opts)) != len(opts) or not isinstance(ok, int) or not 0 <= ok < len(opts):
            errs.append(f"{w}: quiz {i}: 3-4 түрлі нұсқа және дұрысының индексі керек")
            continue
        for o in opts:
            _txt(errs, w, f"quiz {i} нұсқасы", o, 1, 120)
        if not isinstance(why, (list, tuple)) or len(why) != len(opts):
            errs.append(f"{w}: quiz {i}: түсіндірме - әр нұсқаға бір-бірден тізім ({len(opts)} жол)")
        else:
            for y in why:
                _txt(errs, w, f"quiz {i} түсіндірмесі", y, 20, 200)
        r = _ratio(opts, ok)
        longest += len(opts[ok]) == max(map(len, opts)) and len(opts[ok]) > sorted(map(len, opts))[-2]
        if not .7 <= r <= 1.4:
            errs.append(f"{w}: quiz {i}: дұрыс нұсқа қалғандарынан {r:.2f} есе ұзын (0,7-1,4 керек): ұзындығынан жауап көрініп тұр")
    if longest > len(qs) / 2:
        errs.append(f"{w}: quiz: {len(qs)} сұрақтың {longest}-інде дұрыс нұсқа ең ұзыны (жартысынан аспасын)")
    oks = [q[2] for q in qs if len(q) == 4]
    if len(oks) > 3 and len(set(oks)) < 2:
        errs.append(f"{w}: quiz: дұрыс жауаптың бәрі бір орында ({oks[0]})")


def _numbers(errs, p, L, w):
    """Әр сан не сабақта бар, не calc-та есептелген, не given-де шарт ретінде жазылған. 12-ге дейінгі сандар тексерілмейді."""
    flat = lambda x: " | ".join(_strings(x))  # noqa: E731  (бөлгіш: көрші жолдардың сандары бірігіп кетпесін)
    extra = [L.get(k) for k in ("mission", "practice", "challenge", "debug") if L.get(k)] + [w["bug"].get("lines", ""), (w.get("lab") or {})]
    known = {_norm(x) for x in NUM.findall(re.sub(r"&nbsp;", " ", flat([L["body"], L["example"], L["goal"], L["quiz"], L["tool_intro"], L["check"], extra])))}
    known |= {x.replace(".", ",") for x in re.findall(r"\d+\.\d+", flat([L["body"], L["example"], L["quiz"], extra]))}
    known |= {_norm(_fmt(v)) for v in w.get("given", ())}
    env = {"round": round, "min": min, "max": max, "abs": abs, "sum": sum}
    for x in w.get("num", ()):
        if len(x) != 6:
            errs.append(f"{p}: num: (сұрақ, өрнек, жауап, рұқсат етілген ауытқу, бірлік, шешуі) болуы керек")
            continue
        q, ex, v, tol, unit, why = x
        _txt(errs, p, "num сұрағы", q, 20, 240)
        _txt(errs, p, "num шешуі", why, 20, 260)
        got = LD.calc(ex, env)
        if abs(got - v) > max(tol, 1e-9):
            errs.append(f"{p}: num: {ex} = {got}, ал жауабы {v}")
        known |= {_norm(y) for y in NUM.findall(q + " " + why)}
    for ex, v in w.get("calc", ()):
        got = LD.calc(ex, env)
        if abs(got - v) > max(.051, abs(v) * 5e-4):
            errs.append(f"{p}: calc: {ex} = {got}, ал жазылғаны {v}")
        known.add(_norm(_fmt(v)))
    txt = flat([v for k, v in w.items() if k not in ("calc", "given", "num", "src", "film", "comic", "bug", "lab")] + [shown(t) for t in _strings([w["film"], w["comic"]["panels"]])])
    new = sorted({_norm(x) for x in NUM.findall(txt)} - known, key=lambda x: (len(x), x))
    new = [x for x in new if float(x.replace(",", ".")) > 12]
    if new:
        errs.append(f"{p}: дәлелі жоқ сандар: {', '.join(new[:12])}. Сабақта жоқ санды calc-та есепте не given-ге (ойдан қойылған шарт) жаз")


def _html_ok(errs, w, name, h):
    for t in re.findall(r"</?([a-zA-Z0-9]+)", h):
        if t.lower() not in TAGS:
            errs.append(f"{w}: {name}: <{t}> тегіне рұқсат жоқ")
    for t in TAGS - {"br"}:
        if len(re.findall(rf"<{t}\b", h)) != h.count(f"</{t}>"):
            errs.append(f"{w}: {name}: <{t}> жабылмаған")
    if re.search(r"<[a-z0-9]+\s", h):
        errs.append(f"{w}: {name}: тегте атрибут болмайды")


ABSOLUTE = re.compile(r"\b(әрқашан|ешқашан|мүлдем|барлық жағдайда|кез келген жағдайда|бәрі де|ешбір)\b", re.I)
MIXED = re.compile(r"[\u0400-\u04ff][A-Za-z]|[A-Za-z][\u0400-\u04ff]")
CODEY = {"lab", "src", "calc", "given", "num", "en"}   # мәтін емес өрістер: жазу ережесі тексерілмейді


def _style(errs, p, L, w):
    """Жазу ережесі: аралас әріп, нүктелі бөлшек, тік тырнақша, өте ұзын сөйлем, тұжырымның сөзінен танылуы."""
    code = {"model"} if w["model"].get("lang") == "code" else set()
    code |= {"bug"} if w["bug"].get("code") else set()
    for s in _strings({k: v for k, v in w.items() if k not in CODEY | code}):
        t = re.sub(r"<code>.*?</code>", "", s, flags=re.S)
        m = MIXED.search(re.sub(r"\{[^{}]*\}", "", t))
        if m:
            errs.append(f"{p}: қазақ сөзінде латын әрпі аралас: «{t[max(0, m.start() - 14):m.end() + 14]}»")
        m = re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", t)
        if m and not re.search(r"[A-Za-z]\s*$", t[:m.start()]):
            errs.append(f"{p}: бөлшек үтірмен жазылады: «{m.group(0)}» («{t[max(0, m.start() - 20):m.end() + 12]}»)")
        if re.search(r"[“”„]|(?<![=\w])\"(?=[\u0400-\u04ff])", t):
            errs.append(f"{p}: тырнақша «» болуы керек: «{t[:60]}»")
        if re.search(r"[.,;:!?]\s{2,}|\s,|\.\.\.\.", t):
            errs.append(f"{p}: артық бос орын не тыныс белгісі: «{t[:60]}»")
    for sc in w["film"]["sc"]:
        for u in sc["say"]:
            for one in re.split(r"[.!?…]+\s", spoken(u[1])):
                if len(one.split()) > 19:
                    errs.append(f"{p}: реплика сөйлемі {len(one.split())} сөз, 19-дан аспасын: «{one[:60]}»")
    bad, good = [x[0] for x in w["facts"] if not x[1]], [x[0] for x in w["facts"] if x[1]]
    if sum(bool(ABSOLUTE.search(x)) for x in bad) > 2 and not any(ABSOLUTE.search(x) for x in good):
        errs.append(f"{p}: facts: «әрқашан», «ешқашан» сияқты сөз тек бұрыс тұжырымдарда тұр: жауабы сөзінен танылады")
    if bad and good:
        r = (sum(map(len, good)) / len(good)) / (sum(map(len, bad)) / len(bad))
        if not .72 <= r <= 1.4:
            errs.append(f"{p}: facts: дұрыс тұжырымдар бұрысынан {r:.2f} есе ұзын (0,72-1,4 керек)")
    kinds = [s["f"][0] for s in w["film"]["sc"] if s.get("f")]
    for k in set(kinds):
        if kinds.count(k) > 2:
            errs.append(f"{p}: фильмде бір сызба түрі {kinds.count(k)} рет ({k}), екіден аспасын")


def _lab(p, w):
    lb, errs = w["lab"], []
    need = {"lang", "t", "task", "starter", "ref", "hints"} | ({"setup"} if lb.get("lang") == "sql" else {"tests"})
    if lb.get("lang") not in ("py", "sql") or set(lb) != need:
        return [f"{p}: lab өрістері: {', '.join(sorted(need))}; бары: {', '.join(sorted(lb))}"]
    _txt(errs, p, "lab атауы", lb["t"], 4, 70)
    _txt(errs, p, "lab тапсырмасы", lb["task"], 40, 700)
    if len(lb["hints"]) != 3:
        errs.append(f"{p}: lab: 3 кеңес керек")
    for h in lb["hints"]:
        _txt(errs, p, "lab кеңесі", h, 15, 240)
    if max(len(x) for x in lb["starter"].split("\n")) > 78 or lb["starter"].count("\n") > 26:
        errs.append(f"{p}: lab.starter: жол 78 таңбадан, код 27 жолдан аспасын")
    try:
        good = lab_tests(w)
    except Exception as ex:  # noqa: BLE001
        return errs + [f"{p}: lab.ref орындалмады: {type(ex).__name__}: {ex}"]
    if lb["lang"] == "sql":
        if not 1 <= len(good["rows"]) <= 12:
            errs.append(f"{p}: lab: SQL нәтижесі {len(good['rows'])} жол, 1-12 керек")
        return errs
    if not 3 <= len(good) <= 7:
        errs.append(f"{p}: lab: 3-7 тест керек")
    for ex, want, t in good:
        _txt(errs, p, "lab тестінің атауы", t, 6, 90)
        if len(ex) > 160 or len(want) > 200:
            errs.append(f"{p}: lab: тест не күтілетін мән тым ұзын: {ex[:60]}")
        if re.search(r"\d\.\d{9,}", want):
            errs.append(f"{p}: lab: {ex[:50]}: бөлшек санды round(..., n) арқылы салыстыр: {want[:40]}")
        if re.search(r" at 0x|<function|<object", want):
            errs.append(f"{p}: lab: {ex[:50]}: мәні салыстыруға келмейді: {want[:40]}")
    try:   # бастапқы код тесттен өтіп кетпеуі керек
        env, same = {"__name__": "lab"}, 0
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(lb["starter"], "starter.py", "exec"), env)  # noqa: S102
            for ex, want, _ in good:
                try:
                    same += repr(eval(ex, env)) == want  # noqa: S307
                except Exception:  # noqa: BLE001
                    pass
        if same == len(good):
            errs.append(f"{p}: lab.starter барлық тесттен өтіп тұр: оқушыға жұмыс қалмаған")
    except SyntaxError as ex:
        errs.append(f"{p}: lab.starter синтаксисі қате: {ex}")
    except Exception:  # noqa: BLE001  (толтырылмаған код құлауы мүмкін: бұл дұрыс)
        pass
    if re.search(r"\b(input|open|import\s+(numpy|pandas|scipy|requests|os|sys))\b", lb["ref"] + lb["starter"]):
        errs.append(f"{p}: lab: тек стандартты Python (input, open, numpy, pandas жоқ)")
    return errs


def validate_lesson(aid, L, w):
    p = f"{aid}/{L['id']}"
    errs = []
    miss = [k for k in FIELDS if k not in w]
    odd = [k for k in w if k not in FIELDS + OPTIONAL]
    if miss or odd:
        return [f"{p}: өріс жоқ: {', '.join(miss)}" if miss else f"{p}: белгісіз өріс: {', '.join(odd)}"]
    for s in _strings({k: v for k, v in w.items() if k != "src"}):
        m = BANNED.search(s)
        if m:
            errs.append(f"{p}: тыйым салынған таңба не атау «{m.group(0)}»: «{s[:60]}»")
    # тереңірек мәтін
    if not 1 <= len(w["more"]) <= 2:
        errs.append(f"{p}: more: 1-2 бөлім керек")
    tot = 0
    for h, b in w["more"]:
        _txt(errs, p, "more тақырыбы", h, 6, 70)
        _html_ok(errs, p, "more", b)
        tot += len(re.sub(r"<[^>]+>", "", b))
    if not 700 <= tot <= 2600:
        errs.append(f"{p}: more мәтіні {tot} таңба, 700-2600 керек")
    if not any(re.search(r"<(table|ol|ul)>", b) for _, b in w["more"]):
        errs.append(f"{p}: more: кемінде бір кесте не тізім керек")
    # талданған үлгі
    md = w["model"]
    _txt(errs, p, "үлгінің атауы", md["t"], 4, 80)
    if md.get("lang", "kk") not in ("kk", "en", "code"):
        errs.append(f"{p}: model.lang: kk, en не code")
    if md.get("lead"):
        _txt(errs, p, "үлгінің кіріспесі", md["lead"], 15, 220)
    if not 4 <= len(md["parts"]) <= 10:
        errs.append(f"{p}: model: 4-10 үзінді керек")
    for f, n in md["parts"]:
        _txt(errs, p, "үлгі үзіндісі", f, 3, 320)
        _txt(errs, p, "үзіндінің түсіндірмесі", n, 12, 170)
    # қатені тап
    g, flow = w["bug"], "debug" in L
    if not flow and "lines" not in g:
        errs.append(f"{p}: bug.lines керек (дайын debug коды жоқ сабақ)")
    else:
        ls = bug_lines(L, w)
        if "lines" in g:
            _txt(errs, p, "bug атауы", g["t"], 4, 70)
            if not 5 <= len(ls) <= 12:
                errs.append(f"{p}: bug: 5-12 жол керек")
            for x in ls:
                _txt(errs, p, "bug жолы", x, 0 if g.get("code") else 3, 150)
        if not 1 <= len(g["bad"]) <= 4 or len({b[0] for b in g["bad"]}) != len(g["bad"]):
            errs.append(f"{p}: bug.bad: 1-4 түрлі қате жол")
        for n, y in g["bad"]:
            if not 1 <= n <= len(ls) or not ls[n - 1].strip():
                errs.append(f"{p}: bug: {n}-жол жоқ не бос (1-ден саналады, барлығы {len(ls)})")
            _txt(errs, p, "қатенің түсіндірмесі", y, 20, 230)
        if len(g["bad"]) > len([x for x in ls if x.strip()]) / 2:
            errs.append(f"{p}: bug: қате жол тым көп: жартысынан аспасын")
    # 7 кезеңді сабақ: кеңес пен бағалау кестесі
    if "challenge" in L:
        if len(w.get("hints", ())) != 3 or len(w.get("rubric", ())) != 4:
            errs.append(f"{p}: 7 кезеңді сабақта hints (3 кеңес) пен rubric (4 жол) міндетті")
        for h in w.get("hints", ()):
            _txt(errs, p, "кеңес", h, 20, 240)
        for r in w.get("rubric", ()):
            if len(r) != 4:
                errs.append(f"{p}: rubric жолы: (критерий, бастапқы, жақсы, өте жақсы)")
            for x in r:
                _txt(errs, p, "rubric ұяшығы", x, 4, 120)
    elif w.get("hints") or w.get("rubric"):
        errs.append(f"{p}: hints пен rubric тек дербес тапсырмасы бар (7 кезеңді) сабаққа")
    # код зертханасы
    if aid in CODE_AIDS and not w.get("lab"):
        errs.append(f"{p}: бұл академияда lab міндетті")
    if w.get("lab"):
        errs += _lab(p, w)
    # ұғымдар
    if not 5 <= len(w["terms"]) <= 8:
        errs.append(f"{p}: terms саны {len(w['terms'])}, 5-8 керек")
    names = [shown(t[0]).lower() for t in w["terms"]]
    if len(set(names)) != len(names):
        errs.append(f"{p}: terms қайталанған")
    for t in w["terms"]:
        if len(t) not in (3, 4):
            errs.append(f"{p}: terms: (ұғым, ағылшынша, анықтама, мысал) болуы керек")
            continue
        _txt(errs, p, "ұғым", t[0], 2, 40)
        _txt(errs, p, "ұғымның ағылшыншасы", t[1], 2, 48)
        _txt(errs, p, f"«{shown(t[0])}» анықтамасы", t[2], 20, 150)
        _say_ok(errs, p, "ұғым", t[0])
        _say_ok(errs, p, f"«{shown(t[0])}» анықтамасы", t[2])
        if len(t) > 3 and t[3]:
            _txt(errs, p, f"«{shown(t[0])}» мысалы", t[3], 4, 130)
        if shown(t[0]).lower() in shown(t[2]).lower():
            errs.append(f"{p}: «{shown(t[0])}» анықтамасында ұғымның өзі тұр: ойында жауабы көрініп қалады")
    # сызбалар
    secs = {f"s{i}" for i in range(1, len(L["body"]) + 1)}
    if not 1 <= len(w["fig"]) <= 3:
        errs.append(f"{p}: fig саны 1-3 болуы керек")
    for at, spec, cap in w["fig"]:
        if at not in secs:
            errs.append(f"{p}: fig орны {at} жоқ, бөлімдер: {', '.join(sorted(secs))}")
        errs += FG.validate(spec, f"{p} fig {at}")
        _txt(errs, p, "сызбаның түсіндірмесі", cap, 12, 200)
    # фильм
    f = w["film"]
    _txt(errs, p, "фильмнің атауы", f["t"], 3, 48)
    if not 6 <= len(f["sc"]) <= 8:
        errs.append(f"{p}: фильмде {len(f['sc'])} сахна, 6-8 керек")
    words = 0
    asks = [i for i, s in enumerate(f["sc"]) if s.get("ask")]
    if len(asks) != 1 or asks[0] in (0, len(f["sc"]) - 1):
        errs.append(f"{p}: фильмде дәл бір болжау сұрағы (ask) болуы керек, бірінші не соңғы сахнада емес")
    for i, s in enumerate(f["sc"], 1):
        ws = f"{p} фильм {i}-сахна"
        _txt(errs, ws, "тақырыбы", s["h"], 4, 52)
        bgk = s.get("bg") or f.get("bg") or "steppe"
        if bgk not in BGS:
            errs.append(f"{ws}: көрініс {bgk} жоқ: {', '.join(BGS)}")
        if s.get("f"):
            errs += FG.validate(s["f"], ws)
        if not 1 <= len(s["say"]) <= 4:
            errs.append(f"{ws}: 1-4 реплика керек")
        for u in s["say"]:
            if u[0] not in WHO or (len(u) > 2 and u[2] not in MOODS):
                errs.append(f"{ws}: кейіпкер N, M, B; көңіл-күй {', '.join(MOODS)}: {u}")
                continue
            _txt(errs, ws, "реплика", u[1], 6, 190)
            _say_ok(errs, ws, "реплика", u[1])
            words += len(spoken(u[1]).split())
        if s.get("ask"):
            q, opts, ok, why = s["ask"]
            _txt(errs, ws, "болжау сұрағы", q, 12, 130)
            _txt(errs, ws, "болжау сұрағының түсіндірмесі", why, 15, 170)
            if not 2 <= len(opts) <= 3 or len(set(opts)) != len(opts) or not 0 <= ok < len(opts):
                errs.append(f"{ws}: ask: 2-3 түрлі нұсқа және дұрысының индексі")
            for o in opts:
                _txt(errs, ws, "болжау нұсқасы", o, 1, 60)
    if not 105 <= words <= 230:
        errs.append(f"{p}: фильмде {words} сөз, 105-230 керек (60-110 секунд)")
    if sum(1 for s in f["sc"] if s.get("f")) < 4:
        errs.append(f"{p}: фильмнің кемінде 4 сахнасында сызба болуы керек")
    if len({u[0] for s in f["sc"] for u in s["say"]}) < 2:
        errs.append(f"{p}: фильмде кемінде екі кейіпкер сөйлесуі керек")
    # комикс
    c = w["comic"]
    _txt(errs, p, "комикстің атауы", c["t"], 3, 48)
    if len(c["panels"]) not in (4, 5, 6):
        errs.append(f"{p}: комиксте 4-6 кадр болуы керек")
    ce = CM.validate(c, f"{p} комикс") + CM.layout_errors(c, f"{p} комикс")
    errs += ce or CF.fit_errors(c, f"{p} комикс", CM.strip)
    for i, pn in enumerate(c["panels"], 1):
        if not 1 <= len(pn.get("say", [])) <= 3:
            errs.append(f"{p} комикс {i}-кадр: 1-3 сөз бұлты керек")
        for _, t in pn.get("say", []):
            if len(t) > 150:
                errs.append(f"{p} комикс {i}-кадр: сөз {len(t)} таңба, шегі 150")
        if len(pn.get("cap") or "") > 60 or len(pn.get("sfx") or "") > 12:
            errs.append(f"{p} комикс {i}-кадр: cap 60, sfx 12 таңбадан аспасын")
        if (pn.get("prop") or ("",))[0] == "stamp":
            errs.append(f"{p} комикс {i}-кадр: stamp заты қолданылмайды (кириллица сыймайды)")
        for ch in pn.get("cast", ()):
            if len(ch) > 3 and ch[3] not in (None, "point", "chin", "up"):
                errs.append(f"{p} комикс {i}-кадр: қимыл {ch[3]} жоқ: point, chin, up")
        for k in (pn.get("fx") or {}).values():
            if k not in ("idea", "q", "sweat", "spark"):
                errs.append(f"{p} комикс {i}-кадр: fx {k} жоқ: idea, q, sweat, spark")
    # жағдаят
    cs = w["case"]
    _txt(errs, p, "жағдаяттың атауы", cs["t"], 3, 56)
    _txt(errs, p, "жағдаяттың рөлі", cs["role"], 20, 300)
    n = len(cs["steps"])
    if not 3 <= n <= 6:
        errs.append(f"{p}: жағдаятта 3-6 қадам керек")
    reach, long2 = {0}, 0
    for i, st in enumerate(cs["steps"], 1):
        _txt(errs, p, f"жағдаят {i}-қадам", st["q"], 15, 320)
        if not 2 <= len(st["o"]) <= 4:
            errs.append(f"{p}: жағдаят {i}-қадам: 2-4 таңдау керек")
        for o in st["o"]:
            _txt(errs, p, f"жағдаят {i}-қадам таңдауы", o[0], 6, 150)
            _txt(errs, p, f"жағдаят {i}-қадам салдары", o[2], 20, 300)
            if o[1] not in (0, 1, 2):
                errs.append(f"{p}: жағдаят {i}-қадам: ұпай 0, 1 не 2")
            nx = o[3] if len(o) > 3 else i
            if nx != -1 and not (i <= nx <= n):
                errs.append(f"{p}: жағдаят {i}-қадам: келесі қадамның индексі {nx} (0-ден саналады, алға ғана, -1 - соңы)")
            elif i - 1 in reach and nx != -1:
                reach.add(nx)
        sc = [o[1] for o in st["o"]]
        if sc.count(2) != 1:
            errs.append(f"{p}: жағдаят {i}-қадамда дәл бір 2 ұпайлық таңдау болуы керек")
            continue
        k = sc.index(2)
        r = _ratio([o[0] for o in st["o"]], k)
        long2 += len(st["o"][k][0]) == max(len(o[0]) for o in st["o"])
        if not .65 <= r <= 1.5:
            errs.append(f"{p}: жағдаят {i}-қадам: үздік таңдау қалғандарынан {r:.2f} есе ұзын (0,65-1,5 керек)")
    if set(range(n)) - reach:
        errs.append(f"{p}: жағдаяттың {sorted(x + 1 for x in set(range(n)) - reach)}-қадамына жол жоқ")
    if long2 > max(1, n / 2):
        errs.append(f"{p}: жағдаят: {n} қадамның {long2}-інде үздік таңдау ең ұзыны")
    if not 3 <= case_way(cs) <= 5:
        errs.append(f"{p}: жағдаяттың үздік жолында {case_way(cs)} шешім, 3-5 керек (сынып режимінің уақыты содан шығады)")
    ends = cs["end"]
    if len(ends) != 3 or [e[0] for e in ends] != sorted((e[0] for e in ends), reverse=True) or ends[-1][0] != 0:
        errs.append(f"{p}: жағдаят соңы: [(ең аз ұпай, атауы, мәтіні)] үшеу, кемімелі, соңғысы 0")
    for e in ends:
        _txt(errs, p, "жағдаят соңының атауы", e[1], 4, 60)
        _txt(errs, p, "жағдаят соңы", e[2], 20, 300)
    if ends[0][0] > 2 * n:
        errs.append(f"{p}: жағдаяттың үздік соңына ұпай жетпейді")
    # тұжырымдар
    fs = w["facts"]
    if not 8 <= len(fs) <= 12:
        errs.append(f"{p}: facts саны {len(fs)}, 8-12 керек")
    for t, ok, why in fs:
        _txt(errs, p, "тұжырым", t, 12, 130)
        _txt(errs, p, "тұжырымның түсіндірмесі", why, 12, 200)
        if ok not in (True, False):
            errs.append(f"{p}: тұжырымның мәні True не False")
    k = sum(1 for x in fs if x[1])
    if not 3 <= k <= len(fs) - 3:
        errs.append(f"{p}: facts: дұрысы {k}, бұрысы {len(fs) - k}: әрқайсысы кемінде 3")
    # реттеу мен сұрыптау
    o = w["order"]
    _txt(errs, p, "реттеу тапсырмасы", o["q"], 10, 140)
    if not 4 <= len(o["s"]) <= 6 or len(set(o["s"])) != len(o["s"]):
        errs.append(f"{p}: order: 4-6 түрлі қадам")
    for s in o["s"]:
        _txt(errs, p, "реттеу қадамы", s, 3, 64)
    st = w["sort"]
    _txt(errs, p, "сұрыптау тапсырмасы", st["q"], 10, 110)
    if not 2 <= len(st["bins"]) <= 4 or len(set(st["bins"])) != len(st["bins"]):
        errs.append(f"{p}: sort: 2-4 түрлі топ")
    for b in st["bins"]:
        _txt(errs, p, "сұрыптау тобы", b, 2, 26)
    if not 8 <= len(st["items"]) <= 12 or len({x[0] for x in st["items"]}) != len(st["items"]):
        errs.append(f"{p}: sort: 8-12 түрлі зат")
    for x in st["items"]:
        _txt(errs, p, "сұрыпталатын зат", x[0], 2, 64)
        _txt(errs, p, "заттың түсіндірмесі", x[2], 8, 130)
    if any(sum(1 for x in st["items"] if x[1] == j) < 2 for j in range(len(st["bins"]))) or any(not 0 <= x[1] < len(st["bins"]) for x in st["items"]):
        errs.append(f"{p}: sort: әр топқа кемінде 2 зат керек")
    # сұрақтар
    _quiz(errs, p, w["quiz"], 4, 6)
    base = {re.sub(r"\W+", "", q[0].lower()) for q in L["quiz"]}
    for q in w["quiz"]:
        if re.sub(r"\W+", "", q[0].lower()) in base:
            errs.append(f"{p}: quiz сұрағы сабақтың тестін қайталайды: «{q[0][:50]}»")
    if len(w.get("num", ())) > 4 or len(w.get("en", ())) > 6:
        errs.append(f"{p}: num 4-тен, en 6-дан аспасын")
    for q, a in w.get("en", ()):
        _txt(errs, p, "en сұрағы", q, 10, 160)
        _txt(errs, p, "en үлгісі", a, 40, 480)
        if re.search(r"[\u0400-\u04ff]", a):
            errs.append(f"{p}: en үлгісінде кириллица бар: «{a[:50]}»")
    for c0, u, d in w.get("src", ()):
        _txt(errs, p, "дереккөздің айтқаны", c0, 10, 170)
        if not re.fullmatch(r"https://[^\s<>\"]+", u) or not re.fullmatch(r"20\d\d-\d\d-\d\d", d):
            errs.append(f"{p}: src: (не айтылған, https://..., 2026-12-29) болуы керек: {u} {d}")
    _txt(errs, p, "teach сұрағы", w["teach"][0], 15, 260)
    if len(w["teach"][1]) != 3:
        errs.append(f"{p}: teach: 3 тірек керек")
    for t in w["teach"][1]:
        _txt(errs, p, "teach тірегі", t, 10, 150)
    if aid == "global" and len(w.get("en", ())) < 3:
        errs.append(f"{p}: жаһандық нарық сабағында en кемінде 3 керек")
    _style(errs, p, L, w)
    _numbers(errs, p, L, w)
    return errs


def quiz_bias(S):
    """Академия бойынша тест теңгерімі: ең ұзын нұсқа дұрыс болып тұрған сұрақтың үлесі (сабақ тесті мен қолдану сұрақтары)."""
    W = load(S.ID)
    n = bad = 0
    for L in S.CC.LESSONS:
        for q in list(L["quiz"]) + list(W.get(L["id"], {}).get("quiz", ())):
            ls = [len(o) for o in q[1]]
            n += 1
            bad += ls[q[2]] == max(ls) and ls.count(max(ls)) == 1
    return bad, n


def validate(S):
    W = load(S.ID)
    errs = []
    ids = [L["id"] for L in S.CC.LESSONS]
    for k in W:
        if k not in ids:
            errs.append(f"{S.ID}: сабақ {k} жоқ")
    for L in S.CC.LESSONS:
        if L["id"] in W:
            try:
                errs += validate_lesson(S.ID, L, W[L["id"]])
            except (KeyError, TypeError, ValueError, IndexError) as ex:
                errs.append(f"{S.ID}/{L['id']}: құрылымы қате: {type(ex).__name__}: {ex}")
    for name, get in (("фильм", lambda w: w["film"]["t"]), ("комикс", lambda w: w["comic"]["t"]), ("жағдаят", lambda w: w["case"]["t"])):
        seen = {}
        for k, w in W.items():
            t = get(w).strip().lower()
            if t in seen:
                errs.append(f"{S.ID}/{k}: {name} атауы {seen[t]} сабағымен бірдей: «{get(w)}»")
            seen.setdefault(t, k)
    if len(W) == len(ids):   # академия толық болғанда: ұзындығынан жауап табылмасын
        bad, n = quiz_bias(S)
        if bad > n * .42:
            errs.append(f"{S.ID}: {n} сұрақтың {bad}-інде дұрыс нұсқа ең ұзыны ({bad / n:.0%}, шегі 42%): сабақ тестінің нұсқаларын теңестір")
    return errs


MODS = {"global": "global_", "future": "futuresys", "se": "uni_se", "is": "uni_is"}   # академия -> модулі (қалғандарының аты бірдей)


def show(S, lid):
    """Сабақтың өзін жай мәтінмен шығару: форматтың авторы алдымен осыны оқиды."""
    L = next(x for x in S.CC.LESSONS if x["id"] == lid)
    t = lambda h: html.unescape(re.sub(r"[ \t]+", " ", re.sub(r"<[^>]+>", "", re.sub(r"</(?:p|li|tr|h\d|pre|div|ol|ul|table)>|<br ?/?>", "\n", re.sub(r"</t[dh]>", " | ", h))))).strip()  # noqa: E731
    n = [x["id"] for x in S.CC.LESSONS].index(lid) + 1
    out = [f"# {S.KK} ({S.ID}), {lid}, {n}-сабақ / {len(S.CC.LESSONS)}: {L['kk']} ({L['en']})", f"Мақсаты: {t(L['goal'])}"]
    k = 0
    for sec in L["body"]:
        k += 1
        out.append(f"\n## s{k}. {t(sec[0])}\n{t(sec[1])}")
    out.append("\n## Мысал\n" + "\n".join(t(x) for x in _strings(L["example"])))
    if L.get("mission"):
        out += ["\n## Миссия\n" + "\n".join(t(x) for x in _strings(L["mission"])), "\n## Жаттығу\n" + "\n".join("- " + t(x) for x in _strings(L["practice"])),
                "\n## Дербес тапсырма (дайын шешімі ешқашан берілмейді)\n" + "\n".join("- " + t(x) for x in _strings(L["challenge"]))]
        intro, code, ans = L["debug"]
        out.append("\n## Debug\n" + t(intro) + "\n" + "\n".join(f"{i:>2}  {x}" for i, x in enumerate(code.split("\n"), 1)) + "\nЖауабы: " + t(ans))
    out.append(f"\n## Құралы: {L['tool_title']}\n" + t(L["tool_intro"]))
    out.append("\n## Сабақ тесті")
    for q in L["quiz"]:
        out.append(t(q[0]) + "\n" + "\n".join(f"  {'+' if i == q[2] else '-'} {t(o)}" for i, o in enumerate(q[1])) + "\n  Түсіндірме: " + " ".join(t(x) for x in _strings(q[3:])))
    out.append("\n## Өзін тексеру\n" + "\n".join("- " + t(x) for x in _strings(L["check"])))
    return "\n".join(out)


def _cli(a):
    """Бір академияны ғана импорттайды: көрші академияның жартылай жазылған файлы тексеруді құлатпайды."""
    import importlib
    import sys
    sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "tools" / "academy")]
    if a and a[0] == "show":
        S = importlib.import_module(MODS.get(a[1], a[1]))
        print("\n\n".join(show(S, x) for x in a[2:] or [L["id"] for L in S.CC.LESSONS]))
        return 0
    if not a or any((DIR / x).is_dir() or x in MODS for x in a[1:]):
        jobs = [(x, None) for x in a or ids()]
    else:
        jobs = [(a[0], set(a[1:]) or None)]
    bad = 0
    for aid, only in jobs:
        S = importlib.import_module(MODS.get(aid, aid))
        _CACHE[aid], es = {}, []
        for p in sorted((DIR / aid).glob("*.py")):   # файлдар бір-бірінен бөлек оқылады
            try:
                sp = importlib.util.spec_from_file_location(f"wings_{aid}_{p.stem}", p)
                m = importlib.util.module_from_spec(sp)
                sp.loader.exec_module(m)
                _CACHE[aid][p.stem] = m.W
            except Exception as ex:  # noqa: BLE001
                es.append(f"{aid}/{p.stem}: файл оқылмады: {type(ex).__name__}: {ex}")
        es += [e for e in validate(S)]
        es = [e for e in es if not only or any(f"/{i}" in e for i in only) or "/" not in e.split(":")[0]]
        have = [L["id"] for L in S.CC.LESSONS if L["id"] in _CACHE[aid]]
        bad += len(es)
        bd, nn = quiz_bias(S)
        print(f"{aid}: {len(have)} / {len(S.CC.LESSONS)} сабақ" + ("" if es else " - таза") + f" (дұрыс нұсқа ең ұзыны: {bd} / {nn})")
        for e in es:
            print("  ", e)
    return 1 if bad else 0


if __name__ == "__main__":
    # тексеру: wingkit.py business [b01 b02]; сабақтың мәтінін оқу: wingkit.py show business b01
    import sys
    sys.exit(_cli(sys.argv[1:]))
