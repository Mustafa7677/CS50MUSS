#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""Математика: «Бір ұғым, бес түсіндіру» - түсіндіру тәсілін ауыстырғыш (docs/EXPLANATION-STANDARD.md, 8-бөлім).

Сабақтың басты ұғымы бір сұрақпен беріледі («Туынды деген не?»), оған бес түрлі жауап бар. Оқушы өзіне ыңғайлысын таңдайды,
таңдауы есте қалады (assets/js/ao-lens.js, localStorage кілті ao17:lens) және келесі сабақта да сол тәсілмен ашылады:
  simple    Өте қарапайым   формуласыз, бір күнделікті мысалмен
  analogy   Ұқсастық        таныс нәрсемен салыстыру
  engineer  Инженерлік      компьютерде қалай есептеледі: жуықтау, қате, код
  math      Математикалық   дәл анықтама және негізгі қасиеттер
  uni       Университеттік  тереңірек теория, жалпылау, шекаралық мысалдар
Бұл - «Тереңдікті таңдаңыз» навигаторының (tools/math_depth.py) серігі: навигатор сабақтың қай бөлімін оқитынды таңдатады,
ауыстырғыш бір ұғымды қалай түсіндіретінді таңдатады.

Дерек: tools/math_lens/<slug>/l<k>.py, ішінде LENS = dict(q, lenses, same, v):
  q       басты сұрақ
  lenses  {id: dict(text=[абзацтар], code=Python коды (міндетті емес), out=кодтың дәл шығысы, check=(сұрақ, жауап))}
  same    бес түсіндірудің ортақ өзегі (бір сөйлем)
  v       [(lhs, rhs), ...] - мәтіндегі әр есептелетін нәтиже sympy-мен тексеріледі (lhs - rhs = 0)
Мәтінде TeX $...$ және **қалың** (HTML-ді генератор экрандайды). code бар болса, ол іске қосылады және шығысы out-пен
дәл салыстырылады: бетте көрінетін сандар кодтың шын нәтижесі.

  python3 tools/math_lens.py            # беттерге енгізу (тексерістермен)
  python3 tools/math_lens.py --check    # беттер сәйкес пе және тексерістер өте ме (өзгертпейді)

Блок <!--lens-->…<!--/lens--> ішінде, «Қысқаша еске салу» (h2#prereq) алдында тұрады: бұл орынды басқа қабаттар
(math_easy_inject, math_explain, math_depth) пайдаланбайды, сондықтан іске қосу реті нәтижені өзгертпейді.
"""
import html
import importlib.util
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import math_plan as P  # noqa: E402

SRC = ROOT / "tools" / "math_lens"
LECT = ROOT / "math" / "lectures"
OPEN, CLOSE = "<!--lens-->", "<!--/lens-->"
STRIP = re.compile(re.escape(OPEN) + r".*?" + re.escape(CLOSE) + r"\n?[ \t]*", re.S)
ANCHOR = '<h2 id="prereq"'

# id, атауы, кімге (қойындының астындағы түсініктеме). Реті - қарапайымнан тереңге; JS те осы id-лерді біледі.
LENSES = [("simple", "Өте қарапайым", "Формуласыз, бір мысалмен"),
          ("analogy", "Ұқсастық", "Таныс нәрсемен салыстыру"),
          ("engineer", "Инженерлік", "Компьютерде қалай есептеледі"),
          ("math", "Математикалық", "Дәл анықтама мен қасиеттер"),
          ("uni", "Университеттік", "Тереңірек теория мен жалпылау")]
IDS = [i for i, _, _ in LENSES]


def md(t):
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(t, quote=False))


def _load(path):
    spec = importlib.util.spec_from_file_location(f"math_lens_{path.parent.name}_{path.stem}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.LENS


def _strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from _strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from _strings(v)


def check(L, name):
    errs = []
    if not L.get("q") or not L["q"].endswith("?"):
        errs.append("q: басты сұрақ керек (сұрақ белгісімен аяқталады)")
    lz = L.get("lenses") or {}
    if list(lz) != IDS:
        errs.append(f"lenses: дәл осы бес тәсіл, осы ретпен керек: {', '.join(IDS)} (бар: {', '.join(lz)})")
    for lid, d in lz.items():
        tx = d.get("text") or []
        if not (2 <= len(tx) <= 4):
            errs.append(f"{lid}.text: 2-4 абзац керек")
        if sum(len(p) for p in tx) < 300:
            errs.append(f"{lid}.text: тым қысқа (300 таңбадан кем) - түсіндіру толық болсын")
        tr = d.get("check")
        if not (isinstance(tr, tuple) and len(tr) == 2 and all(tr)):
            errs.append(f"{lid}.check: (сұрақ, жауап) керек")
        if ("code" in d) != ("out" in d):
            errs.append(f"{lid}: code пен out бірге беріледі")
        if lid == "engineer" and "code" not in d:
            errs.append("engineer: Python коды (code, out) керек - инженер есептеп көрсетеді")
    if not L.get("same"):
        errs.append("same: бес түсіндірудің ортақ өзегі керек")
    if len(L.get("v") or []) < 3:
        errs.append("v: кемінде 3 sympy тексерісі керек (мәтіндегі сандар мен формулалар)")
    for s in _strings({k: v for k, v in L.items() if k != "v"}):
        if s.replace(r"\$", "").count("$") % 2:
            errs.append(f"жұп емес $: {s[:60]}")
        if "&lt;" in s or "&gt;" in s or "&amp;" in s:
            errs.append(f"HTML мнемоникасы жазылмайды (генератор өзі экрандайды): {s[:60]}")
        for m in re.finditer(r"\$([^$]+)\$", s):
            if re.search(r"[әғқңөұүһіА-Яа-яЁё]", m.group(1)):
                errs.append(f"TeX ішінде кирилл әрпі: ${m.group(1)[:40]}$")
    if errs:
        raise SystemExit(f"{name}: " + "; ".join(errs))
    return L


def verify(L, name):
    try:
        import sympy as sp
    except ImportError:
        raise SystemExit("math_lens: sympy орнатылмаған (pip install sympy)")
    ns = {k: getattr(sp, k) for k in dir(sp) if not k.startswith("_")}
    for s in "x y t h a b".split():
        ns[s] = sp.Symbol(s, real=True)
    ns["n"], ns["k"] = sp.Symbol("n", positive=True, integer=True), sp.Symbol("k", integer=True)
    safe = {"__builtins__": {}}
    bad = []
    for lhs, rhs in L["v"]:
        try:
            dd = sp.simplify(sp.sympify(eval(lhs, safe, ns)) - sp.sympify(eval(rhs, safe, ns)))
            ok = dd.is_zero_matrix is True if isinstance(dd, sp.MatrixBase) else dd == 0
        except Exception as e:  # noqa: BLE001
            ok, lhs = False, f"{lhs} (қате: {e})"
        if not ok:
            bad.append(f"{name} v: {lhs} ≠ {rhs}")
    # код: бетте көрінетін шығыс - кодтың шын шығысы (бос ортада, 20 секунд ішінде)
    for lid, d in L["lenses"].items():
        if "code" not in d:
            continue
        try:
            r = subprocess.run([sys.executable, "-I", "-c", d["code"]], capture_output=True, text=True, timeout=20)
            got = r.stdout if r.returncode == 0 else f"(қате: {r.stderr.strip().splitlines()[-1:]})"
        except subprocess.TimeoutExpired:
            got = "(20 секундтан асты)"
        if got.strip() != d["out"].strip():
            bad.append(f"{name} {lid}.code: шығысы {got.strip()!r}, ал out = {d['out'].strip()!r}")
    return bad


def block(L, key):
    tabs, panels = [], []
    for i, (lid, title, sub) in enumerate(LENSES):
        d = L["lenses"][lid]
        tid, pid = f"lens-{lid}-tab", f"lens-{lid}"
        sel = "true" if i == 0 else "false"
        tabs.append(f'<button type="button" role="tab" id="{tid}" aria-controls="{pid}" aria-selected="{sel}" tabindex="{0 if i == 0 else -1}" data-lens="{lid}">'
                    f'<span class="ao-lens-name">{title}</span><span class="ao-lens-sub">{sub}</span></button>')
        body = "\n".join(f"          <p>{md(p)}</p>" for p in d["text"])
        code = ""
        if "code" in d:
            code = (f'\n          <pre class="ao-lens-code no-math" tabindex="0" role="region" aria-label="Python коды"><code>{html.escape(d["code"].strip(), quote=False)}</code></pre>'
                    f'\n          <p class="ao-lens-out-k">Шығысы:</p>\n          <pre class="ao-lens-out no-math" tabindex="0" role="region" aria-label="Кодтың шығысы"><samp>{html.escape(d["out"].strip(), quote=False)}</samp></pre>')
        q, a = d["check"]
        panels.append(f'''        <div class="ao-lens-panel" role="tabpanel" id="{pid}" aria-labelledby="{tid}" data-lens="{lid}" tabindex="0">
          <h3 class="ao-lens-h">{title}: {sub[0].lower() + sub[1:]}</h3>
{body}{code}
          <details class="ao-lens-try"><summary>Өзіңізді тексеріңіз: {md(q)}</summary><p>{md(a)}</p></details>
          <p class="ao-lens-next" hidden><button type="button" class="btn secondary" data-lens-next>Келесі түсіндіру</button></p>
        </div>''')
    return f'''{OPEN}<section class="ao-lens" aria-labelledby="lens" data-key="{key}">
        <link rel="stylesheet" href="../../assets/css/ao-lens.css">
        <h2 id="lens">Бір ұғым, бес түсіндіру</h2>
        <p class="ao-lens-q"><b>{md(L["q"])}</b> Бір сұраққа бес түрлі жауап: өзіңізге түсінікті тәсілді таңдаңыз. Таңдауыңыз есте қалады, келесі сабақтар да сол тәсілмен ашылады. Түсінбесеңіз, басқа тәсілге ауысыңыз: бір ұғымды әртүрлі қырынан көру - терең түсінудің ең сенімді жолы.</p>
        <div class="ao-lens-tabs" role="tablist" aria-label="Түсіндіру тәсілі" hidden>{"".join(tabs)}</div>
{chr(10).join(panels)}
        <p class="ao-lens-same"><b>Бесеуінің ортақ өзегі.</b> {md(L["same"])}</p>
        <script defer src="../../assets/js/ao-lens.js"></script>
      </section>{CLOSE}
      '''


def inject(page, L, key, name):
    page = STRIP.sub("", page)
    i = page.find(ANCHOR)
    if i < 0:
        raise SystemExit(f"{name}: орын табылмады: {ANCHOR}")
    return page[:i] + block(L, key) + page[i:]


def main():
    chk = "--check" in sys.argv
    stale, bad, n = [], [], 0
    for si, sb in enumerate(P.SUBJECTS):
        slug = sb[1]
        if not (SRC / slug).is_dir():
            continue
        for k in range(1, len(sb[7]) + 1):
            f = SRC / slug / f"l{k}.py"
            if not f.exists():
                continue
            name = f"{slug}/l{k}.py"
            L = check(_load(f), name)
            bad += verify(L, name)
            p = LECT / f"week-{P.STARTS[si] + k - 1}.html"
            old = p.read_text(encoding="utf-8")
            new = inject(old, L, p.stem, name)
            n += 1
            if new != old:
                if chk:
                    stale.append(p.name)
                else:
                    p.write_text(new, encoding="utf-8")
    if bad:
        raise SystemExit("math_lens: тексеріс құлады:\n  " + "\n  ".join(bad))
    if chk and stale:
        raise SystemExit(f"math_lens: беттер ескірген {stale} - python3 tools/math_lens.py іске қосыңыз")
    print(f"math_lens: {n} сабақ" + (" сәйкес" if chk else ""))


if __name__ == "__main__":
    main()
