# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Ағылшын тілі A0-C1»: AO17 әдістемесінің автоматты бөлігі (docs/EN-METHOD.md). build.py әр жинақта шақырады.

1. Жоспарды беттерге таратады (tools/en_plan.py): әр сабақ бетінің белгісі («A0 · 3-сабақ»), pager сілтемелері,
   JS-тегі EN_PLAN тұрақтысы (main.js, en-tools.js) және main.js-тегі сабақ саны.
2. «Аралық қайталау» бөлімі: әр дайын сабаққа оқу ретіндегі 1, 3 және 7 сабақ бұрынғы сөздерді қайтарады
   (белсенді еске түсіру + өсіп келе жатқан аралық). Сөздер assets/data/en-vocab-*.js ішіндегі `lesson` өрісі бойынша алынады,
   сондықтан бөлім сөздікпен бірге өзі жаңарады. Таңдау детерминделген (md5): жинақ идемпотентті.

  python3 tools/en_method.py   # build.py-сыз жеке іске қосу
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import en_plan  # noqa: E402

LECT = ROOT / "en" / "lectures"
SOON = "<!-- soon -->"
B0, B1 = "<!-- method:review -->", "<!-- /method:review -->"
GAPS = (1, 3, 7)          # аралықтар: алдыңғы, үш және жеті сабақ бұрынғы (дайын сабақтардың оқу реті бойынша)
LABEL_RE = re.compile(r"\b[ABC][012] · \d+-сабақ")


def title(k):
    return en_plan.entry(k)[2]


def pager_links(k):
    p, n = en_plan.neighbours(k)
    prev_ = (f'<a href="week-{p}.html"><small>Алдыңғы</small>← {en_plan.label(p)}: {title(p)}</a>' if p is not None
             else '<a href="../index.html"><small>Курс беті</small>← Ағылшын тілі курсы</a>')
    next_ = f'<a class="next" href="week-{n}.html"><small>Келесі</small>{en_plan.label(n)}: {title(n)} →</a>' if n is not None else ""
    return prev_, next_


def vocab():
    js = "global.window={};" + "".join(f"require({json.dumps(str(ROOT / f'assets/data/en-vocab-{l}.js'))});" for l in en_plan.LV_IDS) + \
        "process.stdout.write(JSON.stringify(window.CS50KZ_EN_VOCAB))"
    data = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
    by = {}
    for lst in data.values():
        for w in lst:
            if isinstance(w.get("lesson"), int):
                by.setdefault(w["lesson"], []).append(w)
    return by


def _rank(items, salt):
    return sorted(items, key=lambda w: hashlib.md5(f"{salt}:{w['id']}".encode()).hexdigest())


def _js(obj):
    return json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c").replace(">", "\\u003e")


def _blank(w):
    """Мысал сөйлемдегі сөзді «___»-мен алмастырады; болмаса None."""
    word, ex = w.get("w", ""), w.get("ex", "")
    if not re.fullmatch(r"[A-Za-z]{3,}", word) or not ex:
        return None
    m = re.search(rf"\b{word}\b", ex, re.I)
    if not m or "___" in ex:
        return None
    return {"t": ex[:m.start()] + "___" + ex[m.end():], "a": [m.group(0)], "h": w["kz"]}


def review_block(k, ready, by):
    path = [kk for kk in en_plan.ORDER if kk in ready]   # оқушының нақты жолы: тек дайын сабақтар, жоспар ретімен
    pos = path.index(f"week-{k}")
    src = {}
    for g in GAPS:
        if pos - g >= 0:
            n = int(path[pos - g].split("-")[1])
            if by.get(n):
                src[g] = n
    if not src:
        return ""
    parts = []
    gap1 = src.get(1) if 1 in src else src[min(src)]
    pairs, seen_w, seen_k = [], set(), set()
    for w in _rank(by[gap1], f"m{k}"):
        if w["w"].lower() in seen_w or w["kz"] in seen_k or len(w["kz"]) > 40:
            continue
        seen_w.add(w["w"].lower()); seen_k.add(w["kz"])
        pairs.append([w["w"], w["kz"]])
        if len(pairs) == 6:
            break
    if len(pairs) >= 4:
        parts.append(f'''      <div class="en-ex task" data-type="match" data-id="rv-{k}-match">
        <div class="task-head"><span class="badge easy">Жеңіл</span><h3 id="en{k}-rv1">Қайталау 1. Жақында өткен сөздер</h3></div>
        <p>«{title(gap1)}» сабағының ({en_plan.label(gap1)}) сөздері. Алдымен жауапты ойша айтып көріңіз, сосын сәйкестендіріңіз.</p>
        <script type="application/json" class="en-ex-data">{_js({"pairs": pairs})}</script>
      </div>''')
    items, used = [], set()
    for g in (3, 7):
        if g not in src:
            continue
        got = 0
        for w in _rank(by[src[g]], f"f{k}:{g}"):
            it = _blank(w)
            if not it or it["a"][0].lower() in used:
                continue
            used.add(it["a"][0].lower())
            items.append(it)
            got += 1
            if got == 3:
                break
    if len(items) >= 3:
        names = ", ".join(f"{en_plan.label(src[g])}" for g in (3, 7) if g in src)
        bank = sorted({it["a"][0] for it in items}, key=lambda x: hashlib.md5(f"b{k}{x}".encode()).hexdigest())
        parts.append(f'''      <div class="en-ex task" data-type="fill" data-id="rv-{k}-ctx">
        <div class="task-head"><span class="badge medium">Орташа</span><h3 id="en{k}-rv2">Қайталау 2. Ұмыта бастаған сөздер</h3></div>
        <p>Бұл сөздер бірнеше сабақ бұрын болды ({names}). Сөйлемді толықтырыңыз: кеңес ретінде қазақша мағынасы берілген.</p>
        <script type="application/json" class="en-ex-data">{_js({"bank": bank, "items": items})}</script>
      </div>''')
    if not parts:
        return ""
    return (f'''{B0}
      <h2 id="spaced-review">Аралық қайталау</h2>
      <p>Сөз жадта ұмыта бастаған кезде қайта еске түсірілсе, ұзақ сақталады. Сондықтан бұл бөлім алдыңғы сабақтардың сөздерін өсіп отыратын аралықпен қайтарады: бір, үш және жеті сабақ бұрынғы. Жауапқа қарамай тұрып, алдымен өзіңіз еске түсіріп көріңіз.</p>
''' + "\n".join(parts) + f"\n      {B1}\n\n      ")


def sync_page(k, s, ready, by):
    lab = en_plan.label(k)
    hi = s.find("<body")
    s = LABEL_RE.sub(lab, s[:hi]) + s[hi:]
    s = re.sub(r'(<div class="lecture-head"[^>]*>\s*<div class="num">)[^<]*(</div>)', lambda m: m.group(1) + lab + m.group(2), s, count=1)
    p, n = pager_links(k)
    s = re.sub(r'<nav class="pager">.*?</nav>', lambda _: f'<nav class="pager">\n        {p}\n        {n}\n      </nav>', s, count=1, flags=re.S)
    s = re.sub(re.escape(B0) + r".*?" + re.escape(B1) + r"\s*", "", s, flags=re.S)
    if SOON not in s:
        blk = review_block(k, ready, by)
        if blk:
            i = s.find('<h2 id="exercises">')
            if i < 0:
                raise SystemExit(f"en_method: week-{k}.html ішінде <h2 id=\"exercises\"> жоқ")
            s = s[:i] + blk + s[i:]
    return s


def sync_js():
    by_k = [None] * en_plan.TOTAL
    for k, lv, i in en_plan.js_plan():
        by_k[k] = [lv, i]
    arr = json.dumps(by_k, separators=(",", ":"))
    for rel, kw in (("assets/js/main.js", "const"), ("assets/js/en-tools.js", "var")):
        p = ROOT / rel
        s = p.read_text(encoding="utf-8")
        s2 = re.sub(rf"{kw} EN_PLAN = \[.*?\]; /\* en_plan", f"{kw} EN_PLAN = {arr}; /* en_plan", s, count=1)
        if rel.endswith("main.js"):
            s2 = re.sub(r'(id: "en", name: "English", title: "[^"]*", color: "#[0-9a-f]+", total: )\d+', rf"\g<1>{en_plan.TOTAL}", s2, count=1)
        if "EN_PLAN = " + arr not in s2:
            raise SystemExit(f"en_method: {rel} ішінде EN_PLAN тұрақтысы табылмады")
        if s2 != s:
            p.write_text(s2, encoding="utf-8")


def main():
    sync_js()
    by = vocab()
    pages = {k: (LECT / f"{k}.html") for k in en_plan.ORDER}
    texts = {k: p.read_text(encoding="utf-8") for k, p in pages.items() if p.exists()}
    ready = {k for k, t in texts.items() if SOON not in t}
    n = 0
    for k, s in texts.items():
        s2 = sync_page(int(k.split("-")[1]), s, ready, by)
        if s2 != s:
            pages[k].write_text(s2, encoding="utf-8")
            n += 1
    return n


if __name__ == "__main__":
    print(f"en_method: {main()} бет жаңартылды")
