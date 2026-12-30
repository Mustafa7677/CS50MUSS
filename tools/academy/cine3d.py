# © 2026 AO17 командасы. All Rights Reserved.
# AO17 CS 2-бөлімі (3D зертхана): әр сабақтың кино-түсіндіруі. Қозғалтқышы 1-бөліммен бір (assets/js/academy-cine.js),
# сценарийі сабақтың өз мазмұнынан құрылады (tools/academy/data/inside_lessons.json), сондықтан 160 сабақтың бәрінде бар.
# Құрылымы 1-бөлімнің әдістемесімен бірдей:
#   Сұрақ  - сабақтың «алдымен болжа» сұрағы (жоқ болса - бірінші тест сұрағы): жауапты бермей тұрып жұмбақ қою;
#   Бейне  - бірінші қадамның «Түйсік» бөлімі (тұрмыстағы ұқсастық), жоқ болса - «Идея»;
#   Болжа  - сол сұрақ: фильм тоқтайды, оқушы алдымен өзі таңдайды, сосын түсіндірме;
#   Көр    - әр қадамның «Идеясы»: сахнада қадамның атауы, коды (бар болса) мен негізгі терминдері, астында - субтитр;
#            соңында «Нақты әлемде» - бұл қайда қолданылады;
#   Түйін  - сабақтың қысқаша мазмұны және жиі қате (басқа тест сұрағының қате нұсқасы мен түсіндірмесі).
# Сахна - 640 x 300; мәтіннің негізгісі субтитрде, сахнада тек қысқа белгілер (Mayer: артық мәтін жоқ).
import re

import cine as CN

W, H = CN.W, CN.H
SH, HD, HL, UN, DM = CN.SH, CN.HD, CN.HL, CN.UN, CN.DM


def plain(md):
    """Markdown -> бір жолдық таза мәтін (субтитр үшін)."""
    t = re.sub(r"```.*?```", " ", md or "", flags=re.S)
    t = re.sub(r"^#{1,6} .*$", " ", t, flags=re.M)
    t = re.sub(r"^>.*$", " ", t, flags=re.M)   # «Жиі қате», «Түйін» жолақтары - бөлек ой, абзацтың жалғасы емес
    t = re.sub(r"`([^`]+)`", r"\1", t)
    t = re.sub(r"\*\*(.+?)\*\*", r"\1", t)
    t = re.sub(r"(?<![\w*(])\*([^*\s)][^*]*?)\*(?![\w*])", r"\1", t)
    t = re.sub(r"^\s*[-*]\s+", "", t, flags=re.M)
    t = re.sub(r"^\s*\|.*$", " ", t, flags=re.M)
    return re.sub(r"\s+", " ", t).strip()


def section(body, *names):
    """«## Аты» бөлімінің мәтіні (келесі «## »-ге дейін); бірінші табылғаны."""
    for name in names:
        m = re.search(rf"^## {re.escape(name)}\s*$(.*?)(?=^## |\Z)", body or "", flags=re.M | re.S)
        if m and m.group(1).strip():
            return m.group(1)
    return ""


def first(t, limit):
    return CN._first(t, limit)


def short(t, n):
    t = re.sub(r"\s+", " ", str(t)).strip()
    return t if len(t) <= n else t[:n - 1].rsplit(" ", 1)[0] + "…"


SUFFIX = re.compile(r"(ын|ін|ды|ді|ты|ті|ны|ні|ның|нің|дың|дің|тың|тің|ға|ге|қа|ке|да|де|та|те|дан|ден|тан|тен|нан|нен|мен|бен|пен|емес|керек|ретінде)$")


def terms(md, k=3):
    """Негізгі терминдер: «Идея» бөліміндегі қалың әріппен жазылғандар (қысқасы, қайталанбайтыны)."""
    out = []
    for m in re.findall(r"\*\*(.+?)\*\*", md or ""):
        x = re.sub(r"[`*]", "", m).strip(" .,:;").strip()
        if re.fullmatch(r"[а-яәғқңөұүһі ]+", x) and (len(x) < 5 or SUFFIX.search(x)):   # сөйлем ішіндегі екпін, термин емес
            continue
        if 2 <= len(x) <= 22 and re.search(r"[^\W\d_]", x) and x.lower() not in {o.lower() for o in out}:
            out.append(x)
    return out[:k]


def code_lines(md, k=4, width=32):
    """Қадамның бірінші код блогының алғашқы жолдары (сахнаға сыятындай қысқартылған)."""
    m = re.search(r"```[^\n]*\n(.*?)```", md or "", flags=re.S)
    if not m:
        return []
    lines = [ln.rstrip().replace("\t", "  ") for ln in m.group(1).split("\n") if ln.strip()]
    out = []
    for i, ln in enumerate(lines[:k]):
        room = k - len(out) - (min(k, len(lines)) - i - 1)   # осы жолға берілетін орын: қалған жолдарға бір-бірден
        while room > 1 and len(ln) > width and " " in ln.strip()[:width - 2] and ln.rfind(" ", 0, width) > len(ln) - len(ln.lstrip()):
            cut = ln.rfind(" ", 0, width)
            out.append(ln[:cut])
            ln, room = "    " + ln[cut + 1:].lstrip(), room - 1
        out.append(ln if len(ln) <= width else ln[:width - 1] + "…")
    # SVG мәтіні жолдың басындағы бос орынды жояды: шегініс бөлінбейтін бос орынмен сақталады
    return [re.sub(r"^ +", lambda m: "\u00a0" * len(m.group(0)), ln) for ln in out]


def pick_ask(L):
    """Болжам сұрағы: қадамның «predict» өрісі (оның өзі болжау үшін жазылған), жоқ болса - бірінші тест сұрағы."""
    for s in L["steps"]:
        if s.get("predict"):
            return s["predict"]
    for s in L["steps"]:
        if s.get("quiz"):
            return s["quiz"][0]
    return None


def pick_trap(L, ask):
    """Жиі қате: болжам сұрағынан басқа тест сұрағы - бірінші қате нұсқасы мен дұрыс жауабы, түсіндірмесімен."""
    for s in reversed(L["steps"]):
        for q in s.get("quiz", []):
            if q is ask or q.get("question") == (ask or {}).get("question") or len(q.get("options", [])) < 2:
                continue
            a = q["answer"]
            wrong = next((o for i, o in enumerate(q["options"]) if i != a), None)
            if not wrong:
                continue
            qs = short(plain(q["question"]), 90)
            return {"wrong": f"{qs} Жауап: «{short(plain(wrong), 40)}».", "right": short(f"«{plain(q['options'][a])}». {plain(q.get('explain', ''))}", 150)}
    return None


SZ, CW = 24, 24 * .56 + .2   # сахнадағы ең кіші қаріп: 640 бірлік телефонда ≈330 px-ке сығылады, 24 -> 12 px


def _rows(k, top=66, bottom=240):
    """k жазуды top..bottom аралығына тең орналастыру (ортасынан)."""
    step = min(54, (bottom - top) / k)
    y0 = (top + bottom) / 2 - step * (k - 1) / 2
    return [round(y0 + i * step) for i in range(k)]


def story(L, lab_name, title):
    steps = L["steps"][:4]
    n = len(steps)
    ask = pick_ask(L)
    xs = [round(110 + i * (420 / max(1, n - 1))) for i in range(n)] if n > 1 else [320]
    props = [CN.text("ttl", 320, 34, short(title, 42), size=SZ, tone="gold")]
    for i in range(1, n):
        props.append(CN.path(f"r{i}", f"M{xs[i - 1] + 22} 268H{xs[i] - 22}", tone="dim"))
    # сабақтың картасы (алдын ала ұйымдастырушы): қадамдар тізім болып тұрады, «Көр» басталғанда нөмірлері төменгі жолға түседі
    ys = _rows(n, 72, 282)
    props += [CN.node(f"n{i}", 60, ys[i], str(i + 1), r=19, size=SZ, tone="acc") for i in range(n)]
    props += [CN.text(f"l{i}", 96, ys[i], short(steps[i]["title"], 38), size=SZ, anchor="start", maxW=530, lines=1) for i in range(n)]
    beats = []
    # Бейне: ұқсастық (Түйсік), сахнада - сабақтың қадамдарының картасы
    b0 = steps[0]["body"]
    analog = plain(section(b0, "Түйсік")) or plain(section(b0, "Идея")) or plain(b0)
    beats.append(CN.b(CN.BE, first(analog, 170), (SH, "ttl", *[f"n{i}" for i in range(n)], *[f"l{i}" for i in range(n)]), mood="happy"))
    if ask:
        why = plain(ask.get("explain", "")) or "Түсіндірмесі сабақтың өзінде."
        beats.append(CN.b(CN.BO, "", ask=(plain(ask["question"]), [short(plain(o), 60) for o in ask["options"]], ask["answer"], first(why, 220))))
    prev = []
    for i, s in enumerate(steps):
        body = s.get("body", "")
        idea = section(body, "Идея") or body
        lines, ts = code_lines(body), [t for t in terms(idea, 4) if t.lower() != s["title"].lower()][:3]
        props.append(CN.chip(f"c{i}", 320, 34, short(s["title"], 38), size=SZ, tone="acc"))
        show = [f"c{i}"]
        if lines:
            w = round(max(len(x) for x in lines) * SZ * .6 + 34)
            top = 74 + (4 - len(lines)) * 18   # код блогы ортада
            left = 640 - 44 - w - 12
            fit = [t for t in ts if len(t) * CW + 26 <= left - 8]
            x0 = 44 if fit else round((640 - w) / 2) + 12
            props.append(CN.code(f"k{i}", x0, top + SZ + 6, lines, size=SZ, w=w))
            show.append(f"k{i}")
            for j, (tm, y) in enumerate(zip(fit, _rows(len(fit)) if fit else [])):
                props.append(CN.chip(f"t{i}{j}", round(44 + w + left / 2), y, tm, size=SZ))
                show.append(f"t{i}{j}")
        elif ts:
            for j, (tm, y) in enumerate(zip(ts, _rows(len(ts)))):
                props.append(CN.chip(f"t{i}{j}", 320, y, tm, size=SZ))
                show.append(f"t{i}{j}")
        else:   # терминсіз, кодсыз қадам: ойдың бірінші сөйлемі
            props.append(CN.text(f"t{i}0", 320, 150, short(first(plain(idea), 120), 120), size=SZ, maxW=560, lines=4))
            show.append(f"t{i}0")
        do = [(UN, *[f"n{k}" for k in range(n)]), (HD, *prev)] if prev else [(HD, "ttl", *[f"l{k}" for k in range(n)])] + [("move", f"n{k}", xs[k], 268) for k in range(n)] + ([(SH, *[f"r{k}" for k in range(1, n)])] if n > 1 else [])
        prev = show
        say = f"{i + 1}-қадам, «{short(s['title'], 60)}». {first(plain(idea), 210)}"
        beats.append(CN.b(CN.KO, re.sub(r":$", ".", say), *do, (SH, *show), (HL, f"n{i}"), mood="happy" if i == n - 1 else None))
    world = next((plain(section(s.get("body", ""), "Нақты әлемде")) for s in reversed(L["steps"]) if section(s.get("body", ""), "Нақты әлемде")), "")
    if world:
        props.append(CN.chip("w", 320, 34, "Нақты әлемде", size=SZ, tone="gold"))
        props.append(CN.text("wt", 320, 150, short(first(world, 130), 130), size=SZ, maxW=560, lines=4))
        beats.append(CN.b(CN.KO, "Нақты әлемде: " + first(world, 220), (HD, *prev), (SH, "w", "wt"), (UN, *[f"n{k}" for k in range(n)])))
    key = short(plain(L.get("summary", "")) or title, 170)
    s = {"hook": short(plain(ask["question"]), 110) if ask else title, "props": props, "beats": beats, "key": key, "kind": "авто"}
    if ask and len(plain(ask["question"])) > 110:
        s["hookSay"] = plain(ask["question"])
    trap = pick_trap(L, ask)
    if trap:
        s["trap"] = trap
    return s


def guide(L):
    """SAT пен IELTS оқулығының фильмі (tools/guide_build.py): Сұрақ, Болжа, Әдіс (қадамдар), Мысал (шарт, шешімі, қақпан), Түйін.
    Реті tools/guide_film.py-дағыдай, сахнасы басқаша: әр сәтте бір ғана ой, жазулар бір-біріне мінбейді, телефонда да оқылады."""
    pl = lambda t: re.sub(r"([(«])\s+", r"\1", re.sub(r"\s+([.,;!?»)])", r"\1", CN._plain(t)))  # noqa: E731  (тег орнындағы бос орын тыныс белгісінен бұрын қалмайды)
    cut = lambda t, k: short(first(pl(t), k), k)  # noqa: E731
    pr, steps, w = L["hook"]["predict"], L["method"]["steps"][:5], L["worked"][0]
    n = len(steps)
    xs = [round(90 + i * (460 / max(1, n - 1))) for i in range(n)]
    ys = _rows(n, 66, 290)
    props = [CN.text("ttl", 320, 34, short(L["title"], 44), size=SZ, tone="gold", maxW=620, lines=1)]
    props += [CN.path(f"r{i}", f"M{xs[i - 1] + 22} 268H{xs[i] - 22}", tone="dim") for i in range(1, n)]
    props += [CN.node(f"n{i}", 60, ys[i], str(i + 1), r=18, size=SZ, tone="acc") for i in range(n)]
    props += [CN.text(f"l{i}", 96, ys[i], short(pl(x["name"]), 38), size=SZ, anchor="start", maxW=530, lines=1) for i, x in enumerate(steps)]
    ns = [f"n{i}" for i in range(n)]
    beats = [CN.b(CN.BO, "", (SH, "ttl", *ns, *[f"l{i}" for i in range(n)]), ask=(pr["q"], pr["options"], pr["answer"], pl(pr["why"])))]
    prev = ["ttl", *[f"l{i}" for i in range(n)]]
    for i, x in enumerate(steps):
        props += [CN.chip(f"c{i}", 320, 34, short(pl(x["name"]), 38), size=SZ, tone="acc"),
                  CN.text(f"m{i}", 320, 150, cut(x["text"], 125), size=SZ, maxW=570, lines=4)]
        do = [(HD, *prev), (UN, *ns)] + ([("move", f"n{k}", xs[k], 268) for k in range(n)] + ([(SH, *[f"r{k}" for k in range(1, n)])] if n > 1 else []) if not i else [])
        prev = [f"c{i}", f"m{i}"]
        beats.append(CN.b("Әдіс", f"{i + 1}-қадам: {x['name']}. {pl(x['text'])}", *do, (SH, *prev), (HL, f"n{i}"), mood="happy" if i == n - 1 else None))
    ws = [pl(x) for x in w["steps"]][:6]
    props += [CN.text("wt", 320, 62, cut(w["task"], 125), size=SZ, maxW=590, lines=3), CN.path("wl", "M60 118H580", tone="dim"),
              CN.text("ws", 320, 176, short(ws[0], 125), size=SZ, maxW=580, lines=3),
              CN.cells("lad", 320 - len(ws) * 23, 246, [str(i + 1) for i in range(len(ws))], cw=46, ch=36, size=SZ),
              CN.chip("wa", 320, 158, short(pl(w["answer"]), 40), size=SZ, tone="good"),
              CN.text("wtr", 320, 234, "Қақпан: " + short(pl(w["trap"]), 112), size=SZ, maxW=590, lines=3, tone="bad")]
    beats.append(CN.b("Мысал", "Енді әдісті нақты есепте көрейік. Шарт: " + pl(w["task"]), ("clear",), (SH, "wt", "wl")))
    for i, x in enumerate(ws):
        beats.append(CN.b("Мысал", f"{i + 1}-қадам. {x}", (SH, "ws", "lad"), ("text", "ws", short(x, 125)), ("mark", "lad", i)))
    beats.append(CN.b("Мысал", "Жауап: " + pl(w["answer"]), (HD, "ws"), (SH, "wa"), (HL, "wa"), mood="wow"))
    beats.append(CN.b("Мысал", "Қақпан: " + pl(w["trap"]), (HD, "lad"), (UN, "wa"), (SH, "wtr"), mood="think"))
    hook, t0 = pl(L["hook"]["text"]), L["traps"][0]
    st = CN.story(short(first(hook, 110), 110), props, beats, short(first(pl(L["summary"][0]), 170), 170), (short(pl(t0["wrong"]), 120), short(pl(t0["fix"]), 140)), hookSay=first(hook, 300))
    return {**st, "kind": "авто"}


def validate(lid, s):
    """1-бөлімнің тексерісі (реквизит сахнада, әрекеттер белгілі) және 2-бөлімнің талабы: болжам сұрағы бар."""
    errs = CN.validate(lid, s)
    if not any(bt.get("ask") for bt in s["beats"]):
        errs.append(f"{lid} cine: болжам сұрағы жоқ")
    return errs
