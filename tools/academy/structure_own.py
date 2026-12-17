# © 2026 AO17 командасы. All Rights Reserved.
"""Бірыңғай құрылым жолағы өз құрылымы бар 8 академияда (structure.py, docs/ACADEMY_STRUCTURE.md).

Бұл академиялардың беті не қолмен жазылған (programming.html, en/, math/, IELTS, SAT), не өз генераторы бар
(CS Universe, Code Exam, Сессия). Сондықтан жолақты build.py соңында, барлық бет жиналған соң қоямыз:
әр сан сол академияның дайын бетінен және сабақ беттерінен есептеледі, әр сілтеме бар файлға не бар якорьге апарады.
Қайта жинағанда ескі жолақ алынып, жаңасы қойылады (идемпотентті).
"""
import html as H
import json
import re
from pathlib import Path

import structure as ST

ROOT = Path(__file__).resolve().parents[2]
OLD = re.compile(r'[ \t]*<nav class="ac-path" id="path".*?</nav>\n?', re.S)


def _read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def _main(html):
    i = html.find('id="main"')
    return html[i:html.find("</main>", i) if "</main>" in html[i:] else len(html)]


def _count(rels, pat):
    return sum(len(re.findall(pat, _read(r))) for r in rels)


def _has_id(rel, anchor):
    return f'id="{anchor}"' in _read(rel)


def _uniq(xs):
    return list(dict.fromkeys(xs))


def _site(page_rel, href):
    """Беттегі салыстырмалы сілтемені сайт түбірінен жолға айналдырады."""
    return (Path(page_rel).parent / href).as_posix() if not href.startswith("#") else href


# ---------------------------------------------------------------- академиялар
def programming():
    rel = "programming.html"
    m = _main(_read(rel))
    lect = _uniq(re.findall(r'<li data-id="[^"]+"><a href="([^"]+)"', m))
    num = lambda k: int(re.search(rf"<!--n:{k}-->(\d+)<!--/n-->", m).group(1))  # noqa: E731
    secs = sum(len([i for i in re.findall(r'<h2 id="([^"]+)"', _read(h)) if i not in ("quiz", "practice", "problem-set", "summary")]) for h in lect)
    first = lect[0]
    return rel, ("before", '<section class="pa-goals-wrap"'), {
        "course": (m.count('<section class="pa-track"'), "курс", "әр тілдің өз маршруты: CS50x, Python, SQL, AI, Web, C++, Java", "#tracks"),
        "module": (len(lect), "лекция", "курс маршрутындағы реті бойынша", "#tracks"),
        "lesson": (secs, "лекция бөлімі", "бірінші лекциядан баста", first),
        "practice": (num("tasks_acode"), "тапсырма", "код браузерде іске қосылып, бірден тексеріледі", first + "#practice"),
        "test": (num("quiz_acode"), "тест сұрағы", "әр лекцияның соңында тест", first + "#quiz"),
        "result": (1, "сертификат", "оқыған курстарыңның сертификаты", "certificate.html"),
    }


def _own_course(slug, result):
    rel = f"{slug}/index.html"
    m = _main(_read(rel))
    lect = _uniq(_site(rel, h) for h in re.findall(r'href="(lectures/week-\d+\.html)"', m))
    first = lect[0]
    return rel, m, lect, first, {
        "practice": (_count(lect, r'class="task-head"'), "жаттығу", "әр сабақта тексерілетін жаттығулар", first + "#exercises"),
        "test": (_count(lect, r'class="question"'), "тест сұрағы", "әр сабақтың соңында тест", first + "#quiz"),
        "result": result,
    }


def english():
    rel, m, lect, first, rest = _own_course("en", (1, "жоба", "IT-ағылшын портфолиоң", "#project"))
    levels = re.findall(r'id="level-([a-z0-9]+)"', m)
    return rel, ("before", "<!-- build:route -->"), {
        "course": (1, "курс", "A0-ден C1-ге дейін бір негізгі маршрут", "#weeks"),
        "module": (len(levels), "деңгей", ", ".join(x.upper() for x in levels), "#weeks"),
        "lesson": (len(lect), "сабақ", "бірінші сабақтан баста", first),
        **rest,
    }


def math():
    subj = len(re.findall(r'id="subj-\d+"', _read("math/index.html")))
    rel, m, lect, first, rest = _own_course("math", (subj, "пән емтиханы", "әр пәннің қорытынды емтиханы", "math/exam.html"))
    groups = re.findall(r'id="group-[a-z]+">([^<]+)</h2>', m)
    return rel, ("before", "<!-- build:route -->"), {
        "course": (len(groups), "бөлім", ", ".join(g.strip() for g in groups), "#weeks"),
        "module": (subj, "пән", "әр пәннің өз сабақтары", "#weeks"),
        "lesson": (len(lect), "сабақ", "нөлден бастасаң, оқу жолымен жүр", "#start"),
        **rest,
    }


def _section_titled(rel, title):
    """CS Universe сабағында тақырыбы берілген бөлімнің якоры (id="s-...")."""
    for sid, h in re.findall(r'id="(s-[a-z])"><h2>(.*?)</h2>', _read(rel)):
        if re.sub(r"<[^>]+>", "", h).strip().endswith(title):
            return sid
    raise ValueError(f"{rel}: «{title}» бөлімі жоқ")


def cs():
    rel = "academy/index.html"
    m = _main(_read(rel))
    ls = _uniq(re.findall(r'href="((?:m|c|s)\d\d/l\d\d\.html)"', m))
    lessons = [f"academy/{x}" for x in ls]
    data = [json.loads(re.search(r'<script type="application/json" id="ac-data">(.*?)</script>', _read(r), re.S).group(1)) for r in lessons]
    levels = [h for h in re.findall(r"<h2>([^<]+)</h2>", m) if h.startswith("Level") or "сатысы" in h]
    first = lessons[0]
    return rel, ("after", "</header>"), {
        "course": (len(levels), "саты", "Foundation, Computer Science Core, Senior", "#tracks"),
        "module": (len(_uniq(x.split("/")[0] for x in ls)), "модуль", "Level I, Level II және Senior модульдері", "#tracks"),
        "lesson": (len(lessons), "сабақ", "бірінші сабақтан баста", first),
        "practice": (sum(len(d["exercises"]) for d in data), "жаттығу", "әр сабақта эксперимент пен жаттығу", f"{first}#{_section_titled(first, 'Жаттығулар')}"),
        "test": (sum(len(d["assessment"]) for d in data), "тест сұрағы", "әр сабақтың соңында бағалау", f"{first}#{_section_titled(first, 'Меңгеруді бағалау')}"),
        "result": (1, "сертификат", "AO17 CS сертификаты", "academy/certificate.html"),
    }


def _guide(slug, result, practice_anchor):
    rel = f"academy/{slug}/index.html"
    m = _main(_read(rel))
    g = m[m.find('id="guide"'):]
    g = g[:g.find("</section>")]
    lessons = _uniq(_site(rel, h) for h in re.findall(r'href="(lesson-[a-z0-9-]+\.html)"', g))
    groups = [H.unescape(x).strip() for x in re.findall(r"<h3[^>]*>([^<]+)</h3>", g)]
    kinds = _uniq(x.split(" · ")[0] for x in groups)
    labs = _uniq(h for h in re.findall(r'href="([a-z0-9-]+\.html)"', m)
                 if not h.startswith("lesson-") and h != "index.html" and h != result[3].split("/")[-1] and not h.endswith("-test.html"))
    return rel, ("after", "</header>"), {
        "course": (1, "курс", "нөлден дайындық курсы", "#guide"),
        "module": (len(groups), "бөлім", ", ".join(kinds), "#guide"),
        "lesson": (len(lessons), "сабақ", "бірінші сабақтан баста", lessons[0]),
        "practice": (len(labs), "зертхана", "әр дағдыға өз зертханасы", practice_anchor),
        "test": (_count(lessons, r'class="gd-q"'), "сұрақ", "әр сабақта көмексіз меңгеру тексерісі", lessons[0]),
        "result": result,
    }


def ielts():
    tests = [f"academy/ielts/{x}" for x in ("reading-test.html", "listening-test.html") if (ROOT / "academy/ielts" / x).exists()]
    return _guide("ielts", (len(tests), "толық сынақ", "Reading пен Listening толық сынағы", tests[0]), "#h-map")


def sat():
    return _guide("sat", (1, "емтихан симуляторы", "Digital SAT форматындағы толық емтихан", "academy/sat/exam.html"), "#h-labs")


def session():
    import session as SS
    rel = "academy/session/index.html"
    m = _main(_read(rel))
    book = m[m.find('class="ss-book"'):]
    controls = re.findall(r"<li><b>([^<]+)</b>", book[:book.find("</ol>")])
    subj = len(SS.math_subjects())
    return rel, ("after", "</header>"), {
        "course": (2, "бағыт", "математика рубежкасы, бағдарламалау рубежкасы", "#h-br"),
        "module": (len(controls), "бақылау", ", ".join(controls), "#h-book"),
        "lesson": (subj + 2, "пән", f"математиканың {subj} пәні, C++ және Java", "academy/session/math.html"),
        "practice": (2, "жаттықтырғыш", "University Exam Lab, математика жаттықтырғышы", "academy/examlab/index.html"),
        "test": (2, "уақытпен сынақ", "математика және бағдарламалау рубежкасы", "academy/session/code.html"),
        "result": (1, "қорытынды баға", "рейтинг × 60% + емтихан × 40%", "#h-calc"),
    }


def codeexam():
    import codeexam as CE
    ls, _ = CE.data()
    rel = "academy/codeexam/index.html"
    lessons = [d for d in ls if d["kind"] != "exam"]
    exams = [d for d in ls if d["kind"] == "exam"]
    first = f"academy/codeexam/{ls[0]['id']}.html"
    st = CE.stats()
    return rel, ("after", "</header>"), {
        "course": (1, "course", "C++ and Java from zero", "#h-map1"),
        "module": (len(CE.MODULES), "modules", ", ".join(t[0] for _m, t, _l in CE.MODULES), "#h-map1"),
        "lesson": (len(lessons), "lessons", "start with lesson 1", first),
        "practice": (sum(k in d for d in ls for k in ("trace", "blanks", "parsons")), "practice stations", "trace, fill the blanks and Parsons in every lesson", first + "#trace"),
        "test": (st["questions"], "exam questions", "an exam station in every lesson", first + "#exam"),
        "result": (len(exams), "module exams", f"pass mark {round(CE.PASS * 100)}%", f"academy/codeexam/{exams[0]['id']}.html"),
    }


ACADEMIES = {"programming": programming, "en": english, "math": math, "cs": cs, "ielts": ielts, "sat": sat, "session": session, "codeexam": codeexam}


def build():
    """Жолақты 8 академияның бетіне қояды. Сілтемелердің бәрі бар файлға және бар якорьге апаруын тексереді."""
    done = []
    for aid, fn in ACADEMIES.items():
        rel, (where, mark), steps = fn()
        for k, (value, unit, _n, href) in steps.items():
            assert isinstance(value, int) and value > 0, f"{aid}.{k}: сан жоқ ({value})"
            target, _, anchor = (rel + href if href.startswith("#") else href).partition("#")
            assert (ROOT / target).exists(), f"{aid}.{k}: {target} жоқ"
            if anchor:
                assert _has_id(target, anchor), f"{aid}.{k}: {target}#{anchor} якоры жоқ"
        html = OLD.sub("", _read(rel))
        nav = ST.path_html(steps, "../" * rel.count("/"), "en" if aid == "codeexam" else "kk")
        i = html.find('id="main"')
        j = html.find(mark, i)
        assert j > 0, f"{aid}: жолақтың орны ({mark}) табылмады"
        if where == "after":
            j += len(mark)
            nav = "\n" + nav.rstrip("\n")
        else:
            nav = nav.lstrip()
            nav = nav + "      "
        html = html[:j] + nav + html[j:]
        (ROOT / rel).write_text(html, encoding="utf-8")
        done.append(rel)
    return done


if __name__ == "__main__":
    for aid, fn in ACADEMIES.items():
        rel, place, steps = fn()
        print(aid, rel, place)
        for k, v in steps.items():
            print("   ", k, v)
