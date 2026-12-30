# © 2026 AO17 командасы. All Rights Reserved.
"""Академияның бірыңғай құрылымы: Академия → Курс → Модуль → Сабақ → Практика → Тест → Нәтиже.

Пайдаланушы бір академиядан екіншісіне өткенде интерфейсті қайта үйренбеуі үшін әр академия бетінің басында (hero-дан кейін)
бір үлгідегі жолақ тұрады: алты қадам, әрқайсысы сол академияның өз деректерінен шыққан сан мен қысқа түсініктеме және
беттегі (не бар файлдағы) орынға сілтеме. Қадамдардың реті мен атауы барлық академияда бірдей (KEYS), мазмұны әр академияның
өзінікі. Жоқ нәрсені бар деп көрсетпейміз: әр санды академияның генераторы өз тізімінен есептейді.

Қай академияда қосылғаны, қайсысы кезекте - docs/ACADEMY_STRUCTURE.md.
"""
import html
from pathlib import Path

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731

# (кілт, атауы) - реті өзгермейді
KEYS = [("course", "Курс"), ("module", "Модуль"), ("lesson", "Сабақ"), ("practice", "Практика"), ("test", "Тест"), ("result", "Нәтиже")]
# Ағылшынша оқытылатын академия (Code Exam Academy) үшін сол алты қадам, сол реттен
KEYS_EN = ["Course", "Module", "Lesson", "Practice", "Test", "Result"]
HEAD = {"kk": ("Академияның құрылымы", "Барлық академияда бірдей жол: курс, модуль, сабақ, практика, тест және нәтиже."),
        "en": ("How this academy is built", "The same path in every AO17 academy: course, module, lesson, practice, test and result.")}


def path_html(steps, pre="", lang="kk"):
    """steps: {кілт: (мән, бірлік, түсініктеме, href)}. href '#...' - беттегі якорь, әйтпесе сайт түбірінен жол (pre қосылады)."""
    if [k for k, _ in KEYS] != list(steps):
        raise ValueError(f"құрылымның қадамдары KEYS ретімен болуы керек: {list(steps)}")
    items = []
    names = KEYS_EN if lang == "en" else [n for _, n in KEYS]
    for (k, _), name in zip(KEYS, names):
        value, unit, note, href = steps[k]
        url = href if href.startswith("#") else pre + href
        items.append(f'<li class="ap-{k}"><a href="{E(url)}"><span class="ap-k">{E(name)}</span>'
                     f'<b>{E(value)}</b><span class="ap-u">{E(unit)}</span><small>{E(note)}</small></a></li>')
    head, gi = HEAD[lang]
    return (f'      <nav class="ac-path" id="path" aria-labelledby="h-path"><h2 id="h-path">{head}</h2>'
            f'<p class="ap-gi">{gi}</p>'
            f'<ol>{"".join(items)}</ol></nav>\n')


# ================================================================ академияның басты беті: ортақ бөліктер
# Беттің реті 27 академияда бірдей (skillacad.index_html, academies.page_html): кіріспе, сегіз қанат, маршрут, бекіту, қорытынды
# жоба, сыныпта қолдану, толығырақ, ұқсас академиялар. Стилі - assets/css/ao-wings-hub.css, логикасы - assets/js/ao-wings-hub.js.
HUB_CSS, HUB_JS = "assets/css/ao-wings-hub.css", "assets/js/ao-wings-hub.js"

# Кіріспедегі уәде: ең көбі екі сөйлем. Толық мәтіні (LEDE, OUTCOME) төменде: қорытынды жоба мен «Толығырақ» бөлімінде.
LEDE = {
    "career": "Бағыт таңдаудан алғашқы өтінімге дейінгі жол. Әр сабақтан қолыңда дайын құжат қалады: түйіндеме, README, сұхбатқа жауап.",
    "business": "Өз ісіңнің идеясын тексеріп, бағасы мен бюджетін есептеп, питчке дейін жеткізесің. Әр сабақтан жобаңның бір бөлігі дайын болып шығады.",
    "global": "Қашықтан жұмыс, фриланс, өз өнімің не шетелде оқу: жолыңды таңдап, құжаттарыңды ағылшынша дайындайсың. Түсіндірмесі қазақша.",
    "design": "Ою мен симметриядан бастап өз дизайн жүйеңе дейін жүресің. Палитраң, қарпің мен торың сабақтан сабаққа жиналып, соңында кодқа дайын токен болады.",
    "research": "Қызығушылығыңды зерттеу сұрағына айналдырып, дерек жинап, статистикамен тексересің. Соңында ғылыми жобаңның паспорты дайын болады.",
    "finance": "Бюджет, жинақ, несие және алаяқтан қорғану: ақша туралы шешімді есеппен қабылдауды үйренесің. Соңында өз қаржы жоспарың дайын болады.",
    "ailit": "1-11 сыныпқа арналған ЖИ сауаттылығы: ойыннан басталып, нейрон мен шифрға дейін барады. Құралдары ешқандай ЖИ қызметіне жүгінбейді.",
    "automation": "Қайталанатын жұмысты алдымен түсініп, сосын автоматтандырасың: картасын сызып, тар жерін тауып, пайдасын есептейсің. Бәрі бір жеткізу компаниясының ішінде өтеді.",
    "mobile": "Бір кодтан Android мен iOS қосымшасын жасайсың: Dart, Flutter, сервердің жауабы, нашар желі және тест. Сабақтан сабаққа бір жоба өседі: «Әдет» трекері.",
    "qa": "Аз тестпен көп ақау ұстауды үйренесің: шекаралық мәндер, шешім кестесі, тәуекел. Барлық сабақта бір өнімді тексересің: «Себет» интернет-дүкені.",
    "world": "Математика, код, қауіпсіздік және ағылшын тілі бір миссияда қатар керек болады. Ойдан алынған банкте, IT компанияда және ауруханада кәсіби шешім қабылдайсың.",
    "agi": "Модель қалай үйренетінін өз қолыңмен көресің: градиенттік түсу, нейрон желісі, attention. Соңғы дағды - деректен артық қорытынды шығармау.",
    "robotics": "Қойма роботының жүйелерін симуляторда өзің баптайсың: шулы сенсор, PID реттегіш, робот қолы, жол табу. Роботы шартты, есебі нақты.",
    "quantum": "Кубиттен Гровер алгоритміне дейін: күй векторын өзің есептеп, тізбегін браузерде іске қосасың. Симулятор - кванттық компьютердің математикалық моделі.",
    "future": "Ойдан алынған қаланың жүйелерін модельдейсің: бағдаршам, күн станциясы, спутник, көл. Әр сабақта шектеулермен шешім таңдайсың.",
    "trading": "Трейдинг - тез баю емес, тәуекелі өлшенетін қиын кәсіп. Графикті оқып, шығынды есептеп, ойын ақшасымен жаттығасың; бұл қаржылық кеңес емес.",
    "stocks": "Акция деген не, қалай бағаланады, алаяқты қалай танисың: ұзақ мерзімді инвестордың әліппесі. Компаниялары шартты, нақты сауда жоқ; бұл қаржылық кеңес емес.",
    "waves": "Домбыраның ішегінен телефондағы жазбаға дейін: әр ұғымды болжап, естіп, есептеп, кодын түзеп үйренесің. Әр сабақтың сегіз өлшемді студиясы бар.",
    "se": "Университеттегі бағдарламалық инженерияның негізгі тақырыптары: Big-O-дан командамен жұмысқа дейін. Әр сабақта терең дәріс, есептер және 3D модель бар.",
    "is": "Университеттегі ақпараттық жүйелердің негізгі тақырыптары: SQL JOIN-нан жүйенің жүктемесіне дейін. Әр сабақта терең дәріс, есептер және 3D модель бар.",
    "ai": "Дерек қалай модельге айналады, модель неге қателеседі? Нейронды 3D-де өз қолыңмен баптап, нәтижесін адал бағалауды үйренесің.",
    "software": "Код жазу - жұмыстың жартысы. Сұраныстың браузерден серверге дейінгі жолын 3D-де көріп, кодыңды тестпен қорғап, жүйені өзің құрастырасың.",
    "security": "Қорғау үшін алдымен шабуылды түсінесің. Цезарь шифрынан ашық кілтке дейін әр тақырыпты 3D-де өзің бұзып, өзің жабасың.",
    "data": "SQL-мен сұрақ қойып, дерекқордың ішін 3D-де көріп, қорытындыңды статистикамен тексересің. Деректің құны - одан шығатын дұрыс шешімде.",
    "cloud": "Код жазылды, енді ол жүктемеде де, сервер құлағанда да жұмыс істеуі керек. Контейнерден инцидентке дейінгі жолды 3D-де өзің басқарасың.",
    "gamedev": "Ойын циклі, физика, камера, жаудың логикасы. Ойынның ішін 3D-де бөлшектеп көріп, өзің қайта жинайсың.",
    "engineering": "Биттен процессорға, датчиктен мотор мен робот қолына дейін. Чиптің ішін және реттегіштің жұмысын 3D-де көріп, өзің баптайсың.",
}
# Сыныптағы 45 минуттың бөлінуі (мұғалімге ұсыныс): қосындысы 45 болуы тексеріледі
CLASS_LAB = (5, 10, 15, 10, 5)


def lede(aid, full):
    """Кіріспенің мәтіні; тізімде жоқ жаңа академияда - толық мәтіннің алғашқы екі сөйлемі."""
    import re
    return LEDE.get(aid) or " ".join(re.split(r"(?<=[.!?])\s+", full.strip())[:2])


def _at(name, v):
    return f' {name}="{E(v)}"' if v else ""


def _ico(name, cls="hb-ic"):
    import figs as FG
    return FG.ico(name, cls)


def _num(v):
    import figs as FG
    return FG.num(v)


def mmss(sec):
    sec = int(round(sec))
    return f"{sec // 60}:{sec % 60:02d}"


def ring_defs():
    """Шаңырақтың сегіз бөлігі бір рет сипатталады; сабақ жолдарындағы шағын белгілер соған сілтейді (use)."""
    import wingkit as WK
    return ('<svg class="hb-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>'
            + "".join(f'<path id="hb-q{w[0]}" d="{WK._sector(i, 30, 55, .09)}"/>' for i, w in enumerate(WK.WINGS)) + "</defs></svg>")


def ring_mini(ws):
    """Сабақ жолының белгісі: бар форматтар - қанаттар, ортасы - тест (шаңырақ)."""
    seg = "".join(f'<use href="#hb-q{k}" data-seg="{k}"/>' for k in ws) if ws else '<circle class="hb-r0" cx="60" cy="60" r="46"/>'
    return f'<svg class="hb-ring" viewBox="0 0 120 120" aria-hidden="true" focusable="false">{seg}<circle class="hb-top" cx="60" cy="60" r="20"/></svg>'


def rose_svg(groups):
    """Кіріспедегі шаңырақ: әр бағыт - бір сабақ, әр шеңбер - бір формат. groups: [[(сабақ, форматтары)], ...] модуль бойынша."""
    import math
    n = sum(len(g) for g in groups)
    gap = .11 if len(groups) > 1 else 0
    step = (2 * math.pi - gap * len(groups)) / n
    p = lambda r, a: f"{100 + r * math.cos(a):.1f} {100 + r * math.sin(a):.1f}"  # noqa: E731
    out, a = [], -math.pi / 2 + gap / 2
    pad = min(.03, step * .08)
    for g in groups:
        for lid, ws in g:
            a0, a1 = a + pad, a + step - pad
            a += step
            keys, r0, r1 = ws or "-", 32, 90
            h = (r1 - r0) / len(keys)
            for i, k in enumerate(keys):
                lo, hi = r0 + h * i + .7, r0 + h * (i + 1) - .7
                out.append(f'<path data-c="{lid}.{k}" d="M{p(lo, a0)}L{p(hi, a0)}A{hi:.1f} {hi:.1f} 0 0 1 {p(hi, a1)}L{p(lo, a1)}A{lo:.1f} {lo:.1f} 0 0 0 {p(lo, a0)}Z"/>')
            out.append(f'<path class="hb-cap" data-t="{lid}" d="M{p(95.5, a0)}A95.5 95.5 0 0 1 {p(95.5, a1)}"/>')
        a += gap
    return (f'<svg class="hb-rose" viewBox="0 0 200 200" aria-hidden="true" focusable="false">{"".join(out)}'
            '<g class="hb-kul"><circle cx="100" cy="100" r="22"/><path d="M79.6 92H120.4M78 100H122M79.6 108H120.4M92 79.6V120.4M100 78V122M108 79.6V120.4"/></g></svg>')


def _whole(s):
    """«Big-O-дан», «3D-де» сияқты сызықшалы қысқа сөз жолдың шетінде екіге бөлінбейді."""
    import re
    return re.sub(r"(?<![\w&;-])(?=[\w-]{3,14}(?![\w-]))\w+(?:-\w+)+", r'<span class="hb-w">\g<0></span>', E(s))


def hero_html(kk, en, text, icon, first, facts, prog, film, side):
    """Кіріспе: белгіше, атауы, уәде, батырма, прогресс, төрт дерек, фильм. facts: [(сан, бірлік)]."""
    li = "".join(f"<li><b>{E(v)}</b><span>{E(u)}</span></li>" for v, u in facts)
    return f"""      <header class="acx-hero">
        <div class="acx-hx">
          <svg class="acx-ico" viewBox="0 0 48 48" aria-hidden="true">{icon}</svg>
          <h1>{E(kk)}</h1>
          <p class="acx-en" lang="en">{E(en)}</p>
          <p class="acx-lede">{_whole(text)}</p>
          <div class="acx-cta"><a class="btn gold" href="{E(first)}" data-go>Бірінші сабақтан бастау</a>{film}</div>
          <p class="hb-bar" data-bar hidden><i></i></p>
          <p class="acx-prog" {prog} aria-live="polite"></p>
          <ul class="acx-stats">{li}</ul>
        </div>
{side}
      </header>
"""


def wall_html(title, lead, cells):
    """Форматтар қатары - киіз үйдің кереге қабырғасы. cells: [(коды, белгіше, атауы, сан, бірлік, href)]."""
    li = "".join(f'<li><a href="{E(h)}"{_at("data-f", k)}>{_ico(ic)}<b>{E(name)}</b><span><strong>{_num(v)}</strong> {E(u)}</span><i class="hb-ker" aria-hidden="true"><i></i></i><small data-n></small></a></li>'
                 for k, ic, name, v, u, h in cells)
    return f"""      <section class="hb-wall" id="wings" aria-labelledby="h-wings">
        <h2 id="h-wings">{E(title)}</h2>
        <p class="hb-lead">{lead}</p>
        <ul class="hb-cells" data-n="{len(cells)}">{li}</ul>
      </section>
"""


def stage_html(sid, title, desc, meta, inner):
    """Маршруттың бір модулі: JavaScript-сіз ашық тұрады, скрипт ағымдағысынан басқасын жинайды."""
    return (f'<li class="acx-stage" id="{sid}"><details open><summary><h3>{E(title)}</h3><span class="hb-sd">{E(desc)}</span>'
            f'<span class="hb-sm" data-m>{E(meta)}</span></summary>{inner}</details></li>')


def route_html(meta, stages, cls="acx-route"):
    return f"""      <section class="{cls}" id="route" aria-labelledby="h-route">
        <div class="hb-rh"><h2 id="h-route">Маршрут</h2><p class="acx-gi">{E(meta)}</p><button type="button" class="hb-all" data-all hidden>Бәрін ашу</button></div>
        <ol class="acx-stages">{"".join(stages)}</ol>
      </section>
"""


def practice_html(doors, player=""):
    """«Бекіту»: емтихан мен қайталаудың есіктері, астында аудио тізім."""
    return f"""      <section class="hb-pr" id="practice" aria-labelledby="h-practice">
        <h2 id="h-practice">Бекіту</h2>
        <ul class="hb-doors">{doors}</ul>
{player}      </section>
"""


def exam_door(pool):
    """Академия емтиханы (tools/academy/wingexam.py, techexam.py беттері)."""
    return (f'<li><a href="exam.html">{_ico("clipboard-check")}<b>Емтихан</b><span>Қорында {_num(pool)} сұрақ. Соңында қай сабаққа қайта оралу керегі көрінеді.</span></a></li>')


def bank_html(cards, pool, unit="ұғым"):
    return (exam_door(pool)
            + f'<li><a href="review.html">{_ico("layers")}<b>Қайталау</b><span data-due>{_num(cards)} {unit}: ұмыта бастаған кезде қайта сұралады.</span></a></li>')


def player_html(tracks, credit):
    """«Жолда тыңда»: бүкіл академияның аудиосы бір тізімде. tracks: [(кілт, нөмір, сабақ, түрі, секунд, src)]. JavaScript-сіз - файлдарға сілтеме."""
    if not tracks:
        return ""
    tot = round(sum(t[4] for t in tracks) / 60)
    li = "".join(f'<li><a href="{E(src)}" data-tr="{k}" data-d="{d}"><b>{no}. {E(kk)}</b><span>{E(kind)}</span><small>{mmss(d)}</small></a></li>' for k, no, kk, kind, d, src in tracks)
    return f"""        <section class="hb-au" id="audio" data-au aria-labelledby="h-audio">
          <header>{_ico("headphones")}<div><h3 id="h-audio">Жолда тыңда</h3><p>{len(tracks)} бөлім, {tot} минут: сабақтардың әңгімесі мен сұрақ-жауабы. Тоқтаған жеріңнен жалғасады.</p></div></header>
          <div data-ui></div>
          <details class="hb-tl"><summary>Бөлімдер тізімі</summary><ol>{li}</ol></details>
          <p class="hb-cr">{credit}.</p>
        </section>
"""


def class_steps():
    """Тақта режимінің кестесі: {қадам: (атауы, 45 минуттағы салмағы, 20 минуттағы салмағы)}. Көзі біреу - assets/js/ao-wings-class.js, STEPS."""
    import re
    js = (Path(__file__).resolve().parents[2] / "assets/js/ao-wings-class.js").read_text(encoding="utf-8")
    out = {k: (t, int(a), int(b)) for k, t, a, b in re.findall(r'(\w+): \["([^"]+)", (\d+), (\d+)\]', js[js.index("const STEPS = {"):js.index("const ORDER")])}
    if not {"start", "film", "case", "exit", "end"} <= set(out):
        raise ValueError("ao-wings-class.js: STEPS кестесі оқылмады")
    return out


def schedule(have, sec, steps):
    """45 минуттың жоспары: [(қадам, атауы, минут)]. ao-wings-class.js-тегі picks пен schedule-дің дәл өзі, екеуінің сәйкестігін
    tests/academy/wings-class.test.js тексереді. sec - фильмнің ұзақтығы, steps - жағдаяттың шешім саны."""
    T = class_steps()
    ks = [k for k in T if k in have and not (k == "tool" and "model" in have)]
    out, left, rest = {}, 45, [k for k in ks if k != "film"]
    if "film" in ks:
        out["film"] = max(1, min(-(-(sec or 90) // 60) + 2, 15))
        left -= out["film"]
    if "case" in ks:
        need = int(1 + (steps or 4) * (T["case"][1] - 1) / 4 + .5)
        rest.remove("case")
        out["case"] = max(1, min(left - len(rest), max(need, int(left * need / (need + sum(T[k][1] for k in rest)) + .5))))
        left -= out["case"]
    al = sum(T[k][1] for k in rest)
    raw = [(k, left * T[k][1] / al) for k in rest]
    out.update((k, max(1, int(v))) for k, v in raw)
    d = left - sum(out[k] for k in rest)
    by = sorted(raw, key=lambda x: (-(x[1] % 1), -x[1]))
    for i in range(max(d, 0)):
        out[by[i % len(by)][0]] += 1
    return [(k, T[k][0], int(out[k])) for k in ks]


def class_html(lead, steps, mins, foot):
    """«Сыныпта қолдану»: 45 минуттың жоспары. steps: [(атауы, не істейміз, href)]."""
    if sum(mins) != 45 or len(mins) != len(steps):
        raise ValueError("сабақ жоспарының қосындысы 45 минут болуы керек")
    li = "".join(f'<li><p class="hb-mn"><b>{m}</b> мин</p><h3><a href="{E(h)}">{E(t)}</a></h3><p>{E(d)}</p></li>' for (t, d, h), m in zip(steps, mins))
    bar = "".join(f'<i style="flex-grow:{m}"></i>' for m in mins)
    return f"""      <section class="hb-class" id="class" aria-labelledby="h-class">
        <h2 id="h-class">Сыныпта қолдану: 45 минут</h2>
        <p class="hb-lead">{lead}</p>
        <p class="hb-tline" aria-hidden="true">{bar}</p>
        <ol class="hb-plan">{li}</ol>
        <p class="hb-foot">{foot}</p>
      </section>
"""


def fold(title, inner, sid=""):
    return f'<details class="hb-dt"{_at("id", sid)}><summary>{E(title)}</summary><div class="hb-db">{inner}</div></details>\n'


def folds_html(items):
    return f"""      <section class="hb-more" id="more" aria-labelledby="h-more">
        <h2 id="h-more">Толығырақ</h2>
{"".join(items)}      </section>
"""


_ENTRIES = []


def related(aid, k=4):
    """Сол бағыттағы келесі академиялар (тізімнің соңына жетсе, басынан): registry.DIRECTION_OF_ID."""
    import registry as RG
    if not _ENTRIES:
        _ENTRIES.extend(RG.entries())
    g = RG.DIRECTION_OF_ID.get(aid)
    same = [e for e in _ENTRIES if RG.DIRECTION_OF_ID.get(e["id"]) == g]
    i = next((j for j, e in enumerate(same) if e["id"] == aid), -1)
    out = (same[i + 1:] + same[:max(i, 0)])[:k]
    # бағытында екеу ғана қалатын «Қаржы» академияларына ең жақыны қосылады: бизнес те ақшаны есептейді
    return out + [e for e in _ENTRIES if len(out) < 3 and g == "money" and e["id"] == "business"]


def related_html(aid, pre, tail=""):
    import re
    es = related(aid)
    li = "".join(f'<li><a href="{pre}{E(e["href"] + "index.html" if e["href"].endswith("/") else e["href"])}" style="--a:{e["a"]};--a2:{e["a2"]}"><svg viewBox="0 0 48 48" aria-hidden="true">{e["icon"]}</svg>'
                 f'<b>{E(e["kk"])}</b><span>{re.sub(r"(?<=[^\s>]) (?=<b>)", ", ", re.sub(r"<!--.*?-->", "", e["facts"]))}</span></a></li>' for e in es)
    return f"""      <nav class="acx-others" aria-labelledby="h-others"><h2 id="h-others">Ұқсас академиялар</h2>
        <ul>{li}</ul>{tail}
        <p class="hb-foot"><a href="{pre}academies.html">Барлық академиялар</a></p></nav>
"""
