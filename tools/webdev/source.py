# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Веб-әзірлеу» сабағының бастапқы мәтінін оқитын қатаң талдаушы (tools/webdev/lessons/NN-<slug>.md, пішімі docs/WEBDEV.md-да).

lesson(n, text) -> Lesson: алдыңғы сөзі, бөлімдері, мысалдары, тапсырмалары, тесті және барлық қатесі.
Қате пішіні: «файл:жол [блок] ереже». Бір қате қалғанын жасырмайды: бәрі бірден жиналады.
Файлдардан тек plan.py, terms.py және дерекқорлар тізімін біледі, ештеңе жазбайды (бірлік тест: tests/academy/webdev_test.py).
"""
import html
import re
from html.parser import HTMLParser
from pathlib import Path

from . import plan as P
from . import terms as T

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(__file__).resolve().parent / "lessons"
E = lambda t: html.escape(str(t), quote=False)  # noqa: E731
EA = lambda t: html.escape(str(t), quote=True)  # noqa: E731

LANG = {"html": "html", "css": "css", "js": "javascript", "jsx": "jsx", "ts": "typescript", "tsx": "tsx", "sql": "sql", "json": "json", "svg": "xml", "txt": "plaintext", "vtt": "plaintext"}
FENCE = {**{k: v for k, v in LANG.items() if k not in ("svg", "vtt")}, "bash": "bash", "text": "plaintext"}
KINDS = ("web", "js", "ts", "react", "sql")
VIEWS = ("page", "console", "both")
FILE = re.compile(r"[A-Za-z0-9][\w-]*(?:/[\w-]+)*\.(" + "|".join(LANG) + r")")
LEVEL = {"1": ("easy", "Оңай"), "2": ("medium", "Орта"), "3": ("hard", "Қиын")}
ID = re.compile(r"[a-z][a-z0-9-]{0,29}")
RESERVED = {"main", "goals", "exercises", "quiz", "summary", "terms", "wl-play", "wl-h", "wp-k", "exercises-h", "self"}

# Тексеру көмекшілері: құмсалғыштың ішінде бар функциялар (assets/js/ao-weblab-frame.js). Қалғаны - браузердің өзінікі.
HELPERS = {"$", "$$", "text", "css", "rect", "color", "visible", "click", "type", "press", "check", "select", "submit", "hover", "focus", "wait", "tick", "reload", "eq", "near", "src", "uses",
           "get", "data", "mod", "scheme", "motion"}
BROWSER = set("""Array Boolean Date Error JSON Map Math Number Object Promise RegExp Set String Symbol parseInt parseFloat isNaN isFinite structuredClone matchMedia getComputedStyle
setTimeout clearTimeout setInterval clearInterval fetch alert confirm prompt CustomEvent Event MouseEvent KeyboardEvent InputEvent FormData URL URLSearchParams requestAnimationFrame encodeURIComponent
decodeURIComponent queueMicrotask NodeFilter DOMParser""".split())
WORD_KEYS = {"if", "for", "while", "switch", "catch", "return", "function", "typeof", "await", "async", "of", "in", "new", "void", "do", "else", "case", "throw", "super", "import"}

# ---------------------------------------------------------------- мәтін ережелері
WORDS = [
    (r"\bИИ\b", "«ЖИ» деп жаз"), (r"\bәр түрлі", "«әртүрлі» бірге жазылады"), (r"\bдоступ", "«рұқсат» деп жаз"), (r"\bшрифт", "«қаріп» деп жаз"),
    (r"\bклавиатура", "«пернетақта» деп жаз"), (r"\b(?:мышка|мышь)", "«тінтуір» деп жаз"), (r"\bдәріс", "«лекция» не «сабақ» деп жаз"),
    (r"\b(?:сияды|сияр|сиып|сиса|симайды|сиюы?|сиятын)\b", "«сыю, сыяды, сыймайды» деп жаз"), (r"\bкнопка", "«батырма» деп жаз"), (r"\bтүйме", "«батырма» деп жаз (бүкіл курста бір сөз)"),
    (r"\b(?:ссылка|линк)", "«сілтеме» деп жаз"), (r"\bтекст", "«мәтін» деп жаз"), (r"\bтаблица", "«кесте» деп жаз"), (r"\bпапка", "«бума» деп жаз"), (r"\b(?:тэг|таг)", "«тег» деп жаз"),
    (r"\bпараграф", "«абзац» деп жаз"), (r"\b(?:колонка|столбец)", "«баған» деп жаз"), (r"\b(?:ивент|событие)", "«оқиға» деп жаз"), (r"\bошибка", "«қате» деп жаз"), (r"\bменю\b", "«мәзір» деп жаз"),
    (r"\b(?:иконка|значок)", "«белгіше» деп жаз"), (r"\bстрока", "«жол» не «мәтін» деп жаз"), (r"\bобъектті", "«объектіні» деп жаз"), (r"\b(?:это|что|чтобы|если|или|для|который|можно|нужно)\b", "орысша сөз"),
    (r"әлемдегі ең|ең үздік|ең танымал", "асыра сілтеу: дәлелі жоқ сөз"), (r"\bбаршаға мәлім|\bқұрметті оқырман", "бос сөз: ал да таста"),
]
NAMES = re.compile(r"Нұрай|Мустафа|INSIDE TECH|Ұстаз|Қызжібек|Төлеген|\bБота(?!н)")
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u26FF\u2705\u274C\u2728\u2753-\u2757\uFE0F]")
SIZ = re.compile(r"\b(?:сіз(?:ге|дің|ді|ден|бен|де)?|сіздер\w*)\b|\b(?!(?:теңіз|маңыз|аңыз|қоңыз|доңыз|жалаңыз))\w+(?:ңыз|ңіз)(?:дар|дер)?\b", re.I)
# Латын сөздің соңғы буыны мен дыбысы: қосымшаның үндестігі осыған қарайды (j - жіңішке, z - жуан; u - қатаң, v - ұяң не үнді, x - тексерілмейді)
TAIL = {"HTML": "jv", "CSS": "ju", "SQL": "jv", "JavaScript": "ju", "TypeScript": "ju", "React": "ju", "JS": "ju", "TS": "ju", "JSX": "ju", "TSX": "ju", "URL": "jv", "SVG": "jx", "API": "jx",
        "DOM": "zv", "JSON": "zv", "Flexbox": "zu", "Grid": "jx", "CTE": "jx", "SQLite": "zu", "Vite": "ju", "VS Code": "zu", "GitHub": "zu", "ARIA": "zx", "HTTP": "jx", "HTTPS": "ju", "Python": "zv"}
SUFFIX = re.compile(r"(?<![\w-])(" + "|".join(sorted(TAIL, key=len, reverse=True)) + r")-([а-яәғқңөұүһі]{1,7})\b")


def prose(t):
    """Код пен сілтеме мекенжайы алынған мәтіннің қателері: [(ереже)]."""
    out = []
    if re.search("[—–]", t):
        out.append("ұзын сызықша тұр: « - » жаз")
    if re.search("[\"“”„]", t):
        out.append("тырнақша «…» болуы керек (код болса, `…` ішіне ал)")
    if t.count("«") != t.count("»"):
        out.append("« мен » саны тең емес")
    m = re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", t)
    if m:
        out.append(f"ондық үтір керек: {m.group(0)} → {m.group(0).replace('.', ',')} (нұсқа нөмірі болса, `…` ішіне ал)")
    if re.search(r"\d\s+%", t):
        out.append("пайыз белгісі санға тіркеледі: 3%")
    m = re.search(r"</?[A-Za-z!][^\s>]*", t)
    if m:
        out.append(f"{m.group(0)} код ішінде тұруы керек: `{m.group(0)}`")
    if EMOJI.search(t):
        out.append("эмодзи қолданылмайды")
    for rx, say in WORDS:
        m = re.search(rx, t, re.I if rx[0] != "\\" or "ИИ" not in rx else 0)
        if m:
            out.append(f"«{m.group(0)}»: {say}")
    m = SIZ.search(re.sub("«[^»]*»", "", t))
    if m:
        out.append(f"«{m.group(0)}»: оқушыға «сен» деп жаз")
    for w in re.findall(r"[^\W\d_]+", t):
        if re.search("[A-Za-z]", w) and re.search("[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]", w):
            out.append(f"«{w}»: латын мен кирилл әрпі араласқан")
            break
    for w, s in SUFFIX.findall(t):
        soft, end = TAIL[w]
        v = re.search("[аыоұеіөүэ]", s)
        if v and s not in ("мен", "пен", "бен") and (v.group(0) in "аыоұ") != (soft == "z"):
            out.append(f"«{w}-{s}»: жалғау {'жуан' if soft == 'z' else 'жіңішке'} болуы керек (жеке сөз болса, дефиссіз жаз: «{w} коды»)")
        elif (end == "u" and s[0] in "дгғнмбл") or (end == "v" and s[0] in "ткқп"):
            out.append(f"«{w}-{s}»: жалғаудың бірінші дыбысы {'қатаң (т, к, қ, п)' if end == 'u' else 'ұяң не үнді (д, г, ғ, н, м)'} болуы керек")
    return out


def everywhere(t):
    """Кодқа да, мәтінге де ортақ тыйым."""
    out = []
    m = NAMES.search(t)
    if m:
        out.append(f"«{m.group(0)}» аты қолданылмайды")
    if re.search("[—–]", t):
        out.append("ұзын сызықша тұр: « - » жаз")
    if EMOJI.search(t):
        out.append("эмодзи қолданылмайды")
    return out


# ---------------------------------------------------------------- HTML тексерісі: үлгі шешім мен мысал таза болуы керек
class Tags(HTMLParser):
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.st, self.bad, self.ids = [], [], set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if len(a) != len(attrs):
            self.bad.append((self.getpos()[0], f"<{tag}> тегінде бір атрибут екі рет жазылған"))
        i = a.get("id")
        if i is not None:
            if i in self.ids:
                self.bad.append((self.getpos()[0], f'id="{i}" екі рет тұр'))
            self.ids.add(i)
        if tag == "img" and "alt" not in a:
            self.bad.append((self.getpos()[0], "<img> тегінде alt жоқ"))
        if tag == "html" and not a.get("lang"):
            self.bad.append((self.getpos()[0], "<html> тегінде lang жоқ"))
        if tag not in self.VOID:
            self.st.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in self.VOID:
            self.st.pop()

    def handle_endtag(self, tag):
        if tag in self.VOID:
            return self.bad.append((self.getpos()[0], f"</{tag}>: бұл тег жабылмайды"))
        if not self.st or self.st[-1][0] != tag:
            return self.bad.append((self.getpos()[0], f"</{tag}> артық не ретімен жабылмаған" + (f": алдымен <{self.st[-1][0]}> жабылуы керек" if self.st else "")))
        self.st.pop()


def markup(code):
    """[(жол, қате)]: жабылмаған тег, қайталанған id, alt пен lang."""
    p = Tags()
    p.feed(code)
    p.close()
    return p.bad + [(ln, f"<{t}> жабылмаған") for t, ln in p.st]


# ---------------------------------------------------------------- сабақ
class Lesson:
    def __init__(self, n, text, dbs=(), sources=None):
        self.n, self.text, self.dbs = n, text, set(dbs)
        self.rel = f"tools/webdev/lessons/{P.source(n)}"
        self.sources = sources if sources is not None else {k for k in range(P.TOTAL) if (SRC / P.source(k)).exists()}
        self.errs, self.warns, self.ids, self.keys = [], [], {}, {}   # ids - бөлім мен тақырыпша, keys - мысал, болжау, тапсырма
        self.meta, self.body, self.tasks, self.quiz, self.live, self.predict, self.anchors = {}, [], [], [], [], [], []
        self.warn_boxes, self.sections, self.schemas = 0, [], []
        self.lines = text.split("\n")
        if "\r" in text:
            self.err(1, "файл", "жол соңы CRLF: LF болуы керек")
        for i, s in enumerate(self.lines, 1):
            if "\t" in s:
                self.err(i, "файл", "табуляция тұр: шегініс екі бос орынмен жазылады")
            for x in everywhere(s):
                self.err(i, "мәтін", x)
        at = self.front()
        if at:
            self.parse(at)
            self.finish()

    def err(self, line, where, msg):
        t = (line, f"{self.rel}:{line} [{where}] {msg}")
        if t not in self.errs:
            self.errs.append(t)

    def warn(self, line, where, msg):
        t = (line, f"{self.rel}:{line} [{where}] ескерту: {msg}")
        if t not in self.warns:
            self.warns.append(t)

    # -------------------------------------------------------- алдыңғы сөз
    def front(self):
        L = self.lines
        if L[0].strip() != "---":
            self.err(1, "алдыңғы сөз", "файл «---» жолынан басталуы керек")
            return 0
        end = next((i for i in range(1, len(L)) if L[i].strip() == "---"), 0)
        if not end:
            self.err(1, "алдыңғы сөз", "жабатын «---» жолы жоқ")
            return 0
        one, many, key = {}, {}, None
        for i in range(1, end):
            s = L[i]
            if not s.strip():
                continue
            m = re.match(r"([a-z]+):\s*(.*)$", s)
            if m:
                key, v = m.group(1), m.group(2).strip()
                if key in one or key in many:
                    self.err(i + 1, "алдыңғы сөз", f"«{key}» екі рет тұр")
                if key in ("goals", "terms", "recap"):
                    many[key] = []
                    if v:
                        self.err(i + 1, "алдыңғы сөз", f"«{key}:» жолынан кейін әр тармақ «- » белгісімен жаңа жолда тұрады")
                elif key in ("stage", "title", "lead", "time"):
                    one[key] = (i + 1, v)
                else:
                    self.err(i + 1, "алдыңғы сөз", f"белгісіз кілт «{key}»: stage, title, lead, time, goals, terms, recap қана болады")
            elif s.startswith("- ") and key in many:
                many[key].append((i + 1, s[2:].strip()))
            else:
                self.err(i + 1, "алдыңғы сөз", "түсініксіз жол: «кілт: мән» не «- тармақ» болуы керек")
        for k in ("stage", "title", "lead", "time"):
            if not one.get(k, (0, ""))[1]:
                self.err(1, "алдыңғы сөз", f"«{k}:» жоқ не бос")
        for k, (a, b) in {"goals": (3, 5), "terms": (4, 8), "recap": (4, 7)}.items():
            if k not in many:
                self.err(1, "алдыңғы сөз", f"«{k}:» жоқ")
            elif not a <= len(many[k]) <= b:
                self.err(1, "алдыңғы сөз", f"«{k}»: {len(many[k])} тармақ тұр, {a}-{b} керек")
        want = P.LESSONS[self.n]
        ln, v = one.get("stage", (1, ""))
        if v and v != want[0]:
            self.err(ln, "алдыңғы сөз", f"stage «{v}», жоспарда «{want[0]}»")
        ln, v = one.get("title", (1, ""))
        if v and v != want[2]:
            self.err(ln, "алдыңғы сөз", f"title «{v}», жоспарда «{want[2]}» (tools/webdev/plan.py)")
        ln, v = one.get("time", (1, ""))
        if v and not (v.isdigit() and 10 <= int(v) <= 180):
            self.err(ln, "алдыңғы сөз", "time - минут саны, 10-180")
        ln, v = one.get("lead", (1, ""))
        if len(v) > 320:
            self.err(ln, "алдыңғы сөз", f"lead {len(v)} таңба: 320-дан аспасын")
        self.meta = {k: v for k, (_, v) in one.items()}
        self.meta["time"] = int(self.meta["time"]) if self.meta.get("time", "").isdigit() else 0
        if self.meta.get("lead"):
            self.meta["lead_html"] = self.inline(one["lead"][0], self.meta["lead"], "алдыңғы сөз")
        self.terms = []
        for ln, s in many.get("terms", []):
            c = [x.strip() for x in s.split("|")]
            if len(c) != 3 or not all(c):
                self.err(ln, "terms", "пішімі: «қазақшасы | ағылшыншасы | бір сөйлем түсіндірме»")
                continue
            if c[0].lower() == c[1].lower():
                self.err(ln, "terms", f"«{c[0]}»: екінші бағанға толық ағылшынша атауын жаз (мысалы, HTML | HyperText Markup Language)")
            if re.search("[а-яәғқңөұүһі]", c[1], re.I):
                self.err(ln, "terms", f"«{c[1]}»: екінші баған ағылшынша болуы керек")
            if re.search(r"(?<!\w)" + re.escape(c[0].lower()) + r"(?!\w)", c[2].lower()):
                self.err(ln, "terms", f"«{c[0]}» сөзі өз түсіндірмесінде қайталанған: ойын мен карточкада жауабын айтып қояды")
            if T.clash(c[0], c[1]):
                self.err(ln, "terms", T.clash(c[0], c[1]))
            if len(c[2]) > 200:
                self.err(ln, "terms", f"түсіндірме {len(c[2])} таңба: 200-ден аспасын")
            self.terms.append((c[0], c[1], c[2], ln))
        for k, i in (("қазақшасы", 0), ("ағылшыншасы", 1)):
            seen = set()
            for t in self.terms:
                if t[i].lower() in seen:
                    self.err(t[3], "terms", f"«{t[i]}» {k} екі рет тұр")
                seen.add(t[i].lower())
        self.term_en = {t[1].lower(): t[0] for t in self.terms}
        self.goals = [self.inline(ln, s, "goals") for ln, s in many.get("goals", [])]
        for ln, s in many.get("goals", []):
            if s[-1:] in ".;":
                self.err(ln, "goals", "тармақ нүктесіз жазылады және әрекетпен бітеді («…жасау», «…ажырату»)")
        self.recap = [self.inline(ln, s, "recap") for ln, s in many.get("recap", [])]
        for kz, _en, _d, ln in self.terms:
            for x in prose(kz):
                self.err(ln, "terms", x)
        self.terms = [(kz, en, self.inline(ln, d, "terms"), d) for kz, en, d, ln in self.terms]
        return end + 1

    # -------------------------------------------------------- мәтін ішіндегі белгілер
    def inline(self, ln, t, where, links=True):
        hold = []

        def keep(h):
            hold.append(h)
            return f"\x00{len(hold) - 1}\x00"
        t = re.sub(r"`([^`]+)`", lambda m: keep(f"<code>{E(m.group(1))}</code>"), t)
        if "`" in t:
            self.err(ln, where, "` белгісі жабылмаған")
        if links:
            t = re.sub(r"\[([^\]\x00]*(?:\x00\d+\x00[^\]\x00]*)*)\]\(([^()\s]+)\)", lambda m: keep(self.link(ln, re.sub("\x00(\\d+)\x00", lambda k: hold[int(k.group(1))], self.inline(ln, m.group(1), where, False)), m.group(2), where)), t)
        for x in prose(re.sub("\x00\\d+\x00", "x", t)):
            self.err(ln, where, x)
        t = E(t)

        def bold(m):
            a, b = m.group(1), m.group(2)
            want = T.BY_EN.get(html.unescape(b or "").lower())
            if want and not html.unescape(a).lower().startswith(want.lower()[:-1]):
                self.err(ln, where, T.clash(html.unescape(a), html.unescape(b)))
            if b and html.unescape(b).lower() in getattr(self, "term_en", {}):
                return f'<strong>{a}</strong> (<span class="term-en">{b}</span>)'
            return f"<strong>{a}</strong>" + (f" ({b})" if b else "")
        t = re.sub(r"\*\*(\S(?:.*?\S)?)\*\*(?: \(([^()]+)\))?", bold, t)
        if "**" in t:
            self.err(ln, where, "** белгісі жабылмаған")
        for _ in range(3):
            t = re.sub("\x00(\\d+)\x00", lambda m: hold[int(m.group(1))], t)
        return t

    def link(self, ln, label, href, where):
        m = re.fullmatch(r"week-(\d+)\.html(#[\w-]+)?", href)
        if m:
            k = int(m.group(1))
            if k >= P.TOTAL:
                self.err(ln, where, f"{href}: жоспарда ондай сабақ жоқ (соңғысы week-{P.TOTAL - 1})")
            elif k == self.n:
                self.err(ln, where, f"{href}: сабақ өзіне сілтеме беріп тұр, #бөлім жаз")
            elif k > self.n and not re.search("кейін|алда|келесі|үйренесің|оралам|көресің|өтесің", self.lines[ln - 1], re.I):
                self.warn(ln, where, f"{href} алдағы сабаққа апарады: оқушы оны әлі білмейді")
            if k in self.sources:
                return f'<a href="{EA(href)}">{label}</a>'
            self.warn(ln, where, f"{href} әлі жазылмаған: сілтеме жай мәтін болып шығады")
            return label
        if href.startswith("#"):
            self.anchors.append((ln, href[1:], where))
            return f'<a href="{EA(href)}">{label}</a>'
        if href.startswith("https://"):
            return f'<a href="{EA(href)}" target="_blank" rel="noopener">{label}</a>'
        p = href.split("#")[0].split("?")[0]
        if p.startswith("../") and (ROOT / "webdev/lectures" / p).resolve().is_file():
            return f'<a href="{EA(href)}">{label}</a>'
        self.err(ln, where, f"сілтеме бар бетке апармайды: {href} (week-N.html, #бөлім, ../../бет.html не https://…)")
        return label

    def md(self, rows, where):
        """Markdown-ның шағын бөлігі: абзац, тізім, кесте, код, ### тақырыпша. rows: [(жол, мәтін)]."""
        out, i = [], 0
        item = re.compile(r"(\s*)(?:([-*])|(\d+)[.)])\s+(.*)$")
        while i < len(rows):
            ln, s = rows[i]
            if not s.strip():
                i += 1
            elif s.startswith("```"):
                j = next((k for k in range(i + 1, len(rows)) if rows[k][1].startswith("```")), len(rows))
                if j == len(rows):
                    self.err(ln, where, "``` жабылмаған")
                out.append(self.fence(ln, s[3:].strip(), [x for _, x in rows[i + 1:j]], where))
                i = j + 1
            elif s.startswith("### "):
                if where != "мәтін":
                    self.err(ln, where, "тақырыпша (###) тек сабақ мәтінінде болады, блок ішінде емес")
                m = re.fullmatch(r"### (.*?)(?: \{#([\w-]+)\})?", s)
                hid = m.group(2) or f"{(self.sections or [('s', 0)])[-1][0]}-{len(self.ids) + 1}"
                self.take(ln, hid, where)
                out.append(f'<h3 id="{hid}">{self.inline(ln, m.group(1), where)}</h3>')
                i += 1
            elif s.startswith("|"):
                j = i
                while j < len(rows) and rows[j][1].startswith("|"):
                    j += 1
                out.append(self.table(rows[i:j], where))
                i = j
            elif item.match(s):
                j = i
                while j < len(rows) and rows[j][1].strip() and (item.match(rows[j][1]) or rows[j][1].startswith("  ")):
                    j += 1
                out.append(self.list(rows[i:j], where, item))
                i = j
            elif s.startswith((" ", ">", "#")):
                self.err(ln, where, "түсініксіз жол: бас шегініс, «>» не «#» мәтін басында қолданылмайды")
                i += 1
            else:
                j = i
                while j < len(rows) and rows[j][1].strip() and not rows[j][1].startswith(("```", "|", "### ")) and not item.match(rows[j][1]):
                    j += 1
                out.append(f"<p>{self.inline(ln, ' '.join(x.strip() for _, x in rows[i:j]), where)}</p>")
                i = j
        return "\n".join(out)

    def list(self, rows, where, item):
        base = len(item.match(rows[0][1]).group(1))
        num = bool(item.match(rows[0][1]).group(3))
        items = []
        for ln, s in rows:
            m, ind = item.match(s), len(s) - len(s.lstrip())
            if m and ind == base:
                if bool(m.group(3)) != num:
                    self.err(ln, where, "бір тізімде «-» мен «1.» аралас тұр")
                items.append((ln, [m.group(4)], []))
            elif ind > base and items:
                (items[-1][2] if m or items[-1][2] else items[-1][1]).append((ln, s) if m or items[-1][2] else s.strip())
            else:
                self.err(ln, where, "тізімнің шегінісі бұзылған")
        t = "ol" if num else "ul"
        li = "".join(f"<li>{self.inline(ln, ' '.join(a), where)}{self.list(sub, where, item) if sub else ''}</li>" for ln, a, sub in items)
        return f"<{t}>{li}</{t}>"

    def table(self, rows, where):
        def cells(s):
            s = re.sub(r"`[^`]+`", lambda m: m.group(0).replace("|", "\x01"), s.strip().strip("|"))
            return [c.strip().replace("\x01", "|") for c in s.split("|")]
        if len(rows) < 3 or not re.fullmatch(r"[|:\-\s]+", rows[1][1]):
            self.err(rows[0][0], where, "кесте: бірінші жол - бағандар аты, екіншісі - |---|---|, сосын деректер")
            return ""
        head = cells(rows[0][1])
        body = []
        for ln, s in rows[2:]:
            c = cells(s)
            if len(c) != len(head):
                self.err(ln, where, f"кестеде {len(c)} ұяшық тұр, {len(head)} керек")
            body.append("<tr>" + "".join(f"<td>{self.inline(ln, x, where)}</td>" for x in c) + "</tr>")
        th = "".join(f'<th scope="col">{self.inline(rows[0][0], x, where)}</th>' for x in head)
        return f"<table><thead><tr>{th}</tr></thead><tbody>{''.join(body)}</tbody></table>"

    def fence(self, ln, lang, code, where):
        if lang not in FENCE:
            self.err(ln, where, f"``` белгісінен кейін тіл жазылады: {', '.join(FENCE)}")
        self.code(ln, "", code, where)
        run = " data-norun" if lang == "sql" else ""
        return f'<pre data-lang="{EA(lang)}"{run}><code class="language-{FENCE.get(lang, "plaintext")}">{E(chr(10).join(code))}</code></pre>'

    # -------------------------------------------------------- код
    def code(self, ln, name, code, where, clean=False, broken=False):
        """Бір файлдың мәтіні: жол ұзындығы, сыртқы ресурс; таза болуы керек HTML - тегтер."""
        for k, s in enumerate(code):
            if len(s) > 100:
                self.err(ln + k, where, f"код жолы {len(s)} таңба: 100-ден аспасын")
            if s != s.rstrip():
                self.err(ln + k, where, "жол соңында артық бос орын")
            if re.search(r"""(?:src|srcset|poster)=["']\s*(?:https?:)?//|<link\b[^>]*href=["'](?:https?:)?//|@import|url\(["']?(?:https?:)?//""", s):
                self.err(ln + k, where, "сыртқы файл: құмсалғышта желі жоқ, өз файлыңды не `data:` қолдан")
        t = "\n".join(code)
        if name.endswith(".html") and clean and not broken:
            for k, x in markup(t):
                self.err(ln + k - 1, where, f"{name}: {x}")
            if re.search(r"<html\b", t) and not re.match(r"\s*<!doctype html>", t, re.I):
                self.err(ln, where, f"{name}: толық бет <!DOCTYPE html> жолынан басталады")
        if name.endswith(".css") and clean and not broken:
            c = re.sub(r"/\*.*?\*/|\"[^\"]*\"|'[^']*'", "", t, flags=re.S)
            if c.count("{") != c.count("}"):
                self.err(ln, where, f"{name}: {{ мен }} саны тең емес")

    def parts(self, inner, keys, where):
        """Блоктың «@ кілт: мән» жолдары мен «=== бөлім» бөліктері."""
        at, secs, cur = {}, [], None
        for ln, s in inner:
            if s.startswith("=== "):
                cur = (s[4:].strip(), ln, [])
                secs.append(cur)
            elif cur is not None:
                cur[2].append((ln, s))
            elif s.startswith("@"):
                m = re.match(r"@ ([a-z0-9]+):\s*(.*)$", s)
                if not m or m.group(1) not in keys:
                    self.err(ln, where, f"белгісіз жол «{s.strip()[:40]}»: осы блокта @ {', @ '.join(keys)} ғана болады")
                elif m.group(1) in at:
                    self.err(ln, where, f"@ {m.group(1)} екі рет тұр")
                elif not m.group(2).strip():
                    self.err(ln, where, f"@ {m.group(1)} бос")
                else:
                    at[m.group(1)] = (m.group(2).strip(), ln)
            elif s.strip():
                self.err(ln, where, "«=== бөлім» жолынан бұрын мәтін тұр")
        out = []
        for name, ln, rows in secs:
            while rows and not rows[0][1].strip():
                rows.pop(0)
            while rows and not rows[-1][1].strip():
                rows.pop()
            out.append((re.sub(r"\s+", " ", name), ln, rows))
        seen = set()
        for name, ln, _r in out:
            if name in seen:
                self.err(ln, where, f"«=== {name}» екі рет тұр")
            seen.add(name)
        return at, out

    def spec(self, at, files, where, ln):
        """Мысал мен тапсырмаға ортақ баптаулар: түрі, көрінісі, биіктігі, дерекқоры."""
        ext = {f.rsplit(".", 1)[-1] for f in files}
        kind = at.get("kind", ("", ln))[0] or ("sql" if "sql" in ext else "react" if ext & {"jsx", "tsx"} else "web" if "html" in ext else "ts" if "ts" in ext else "js" if "js" in ext else "web")
        if kind not in KINDS:
            self.err(at["kind"][1], where, f"@ kind: {', '.join(KINDS)} ғана болады")
            kind = "web"
        view = at.get("view", ("", ln))[0]
        if view and view not in VIEWS:
            self.err(at["view"][1], where, f"@ view: {', '.join(VIEWS)} ғана болады")
        if not view:
            view = "console" if kind in ("js", "ts") else "" if kind == "sql" else "page"
        out = {"kind": kind, "view": view}
        for k, lo, hi in (("height", 80, 700), ("w", 280, 1400)):
            if k in at:
                v = at[k][0]
                if not v.isdigit() or not lo <= int(v) <= hi:
                    self.err(at[k][1], where, f"@ {k}: {lo}-{hi} аралығындағы пиксель саны")
                else:
                    out[k] = int(v)
        for k in ("db", "db2"):
            if k in at:
                if at[k][0] not in self.dbs:
                    self.err(at[k][1], where, f"@ {k}: «{at[k][0]}» дерекқоры жоқ (бары: {', '.join(sorted(self.dbs)) or 'жоқ'})")
                out[k] = at[k][0]
        if kind == "sql" and "db" not in out and "db" not in at:
            self.err(ln, where, "SQL үшін «@ db: атауы» керек (бос дерекқор болса, @ db: bos)")
        return out

    def take(self, ln, i, where, box=None):
        box = self.ids if box is None else box
        if not ID.fullmatch(i):
            self.err(ln, where, f"id «{i}»: кіші латын әріптері, сан және дефис, 30 таңбаға дейін")
        elif box is self.ids and (i in RESERVED or i.startswith("t-")):
            self.err(ln, where, f"id «{i}» беттің өзіне керек: басқа ат таңда")
        elif i in box:
            self.err(ln, where, f"id «{i}» қайталанған (алғашқысы {box[i]}-жолда)")
        box.setdefault(i, ln)

    # -------------------------------------------------------- сабақтың денесі
    def parse(self, at):
        L, i, buf, fence = self.lines, at, [], False

        def flush():
            if any(s.strip() for _, s in buf):
                if not self.sections:
                    self.err(buf[0][0], "мәтін", "мәтін бірінші «## Тақырып {#id}» жолынан кейін басталады")
                self.body.append(("html", self.md(buf, "мәтін")))
            buf.clear()
        while i < len(L):
            s, ln = L[i], i + 1
            if fence or s.startswith("```"):
                fence = fence != s.startswith("```")
                buf.append((ln, s))
                i += 1
                continue
            m = re.match(r":::\s*([a-z]*)\s*(.*?)\s*$", s)
            if m:
                flush()
                i += 1
                if not m.group(1):
                    self.err(ln, "блок", "ашылмаған блок жабылып тұр (артық «:::»)")
                    continue
                inner, open_ = [], True
                while i < len(L):
                    if L[i].rstrip() == ":::":
                        open_ = False
                        i += 1
                        break
                    if re.match(r":::\s*[a-z]", L[i]):
                        break
                    inner.append((i + 1, L[i]))
                    i += 1
                if open_:
                    self.err(ln, f"{m.group(1)} {m.group(2)}".strip(), "блок «:::» жолымен жабылмаған")
                self.block(ln, m.group(1), m.group(2), inner)
                continue
            m = re.match(r"(#{1,6})(?!#)\s*(.*)$", s)
            if m and len(m.group(1)) != 3:
                flush()
                h = re.fullmatch(r"## (.+?) \{#([\w-]+)\}\s*", s)
                if not h:
                    self.err(ln, "тақырып", "бөлім тақырыбы «## Атауы {#id}» түрінде жазылады (тақырыпша - ###)")
                else:
                    self.take(ln, h.group(2), "тақырып")
                    self.sections.append((h.group(2), ln))
                    self.body.append(("html", f'<h2 id="{EA(h.group(2))}">{self.inline(ln, h.group(1), "тақырып")}</h2>'))
                i += 1
                continue
            buf.append((ln, s))
            i += 1
        if fence:
            self.err(len(L), "мәтін", "``` жабылмаған")
        flush()

    def block(self, ln, name, arg, inner):
        where = f"{name} {arg}".strip()
        if not self.sections and name not in ("task", "quiz"):
            self.err(ln, where, "блок бірінші «## Тақырып {#id}» жолынан кейін тұруы керек")
        if name in ("note", "warn", "do", "quiz") and arg:
            self.err(ln, where, f"«:::{name}» жолында басқа сөз болмайды")
        if name in ("live", "predict", "task", "schema") and not arg:
            return self.err(ln, where, f"«:::{name} id» түрінде жазылады")
        fn = {"live": self.b_live, "predict": self.b_predict, "task": self.b_task, "quiz": self.b_quiz, "schema": self.b_schema}.get(name)
        if fn:
            return fn(ln, arg, inner, where)
        box = {"note": ("note", "Байқа"), "warn": ("warn", "Жиі қате"), "do": ("tip wd-do", "Өз компьютеріңде")}.get(name)
        if box or name == "deep":
            if not any(s.strip() for _, s in inner):
                self.err(ln, where, "блок бос")
            h = self.md(inner, where)
            self.warn_boxes += name == "warn"
            if box:
                self.body.append(("html", f'<div class="callout {box[0]}">\n<div class="callout-title">{box[1]}</div>\n{h}\n</div>'))
            elif not arg:
                self.err(ln, where, "«:::deep Атауы» түрінде жазылады")
            else:
                self.body.append(("html", f'<details class="wd-deep"><summary>Тереңірек: {self.inline(ln, arg, where)}</summary><div class="details-body">\n{h}\n</div></details>'))
            return None
        return self.err(ln, where, f"белгісіз блок «:::{name}»: live, predict, note, warn, deep, do, schema, task, quiz")

    def files(self, secs, where, prefix=""):
        out = []
        for name, ln, rows in secs:
            f = name[len(prefix):].strip()
            if not FILE.fullmatch(f):
                self.err(ln, where, f"«=== {name}»: файл аты дұрыс емес (мысалы, index.html, style.css, script.js, App.jsx, query.sql)")
                continue
            out.append((f, "\n".join(s for _, s in rows), ln + 1))
        return out

    def b_live(self, ln, arg, inner, where):
        self.take(ln, arg, where, self.keys)
        at, secs = self.parts(inner, ("kind", "note", "view", "height", "w", "db", "error", "broken"), where)
        fs = self.files(secs, where)
        if not fs:
            return self.err(ln, where, "мысалда кемінде бір «=== файл» керек")
        broken = "broken" in at or "error" in at
        for f, c, l0 in fs:
            if not c.strip():
                self.err(l0, where, f"{f} бос")
            self.code(l0, f, c.split("\n"), where, True, broken)
        for k, want in (("error", "expected"), ("broken", "yes")):
            if k in at and at[k][0] != want:
                self.err(at[k][1], where, f"@ {k}: {want} ғана болады")
        if "note" not in at:
            self.err(ln, where, "@ note керек: нені өзгертіп, неге қарау керек")
        x = {"id": arg, "line": ln, "files": fs, "note": self.inline(at["note"][1], at["note"][0], where) if "note" in at else "", "error": "error" in at, **self.spec(at, [f for f, *_ in fs], where, ln)}
        self.live.append(x)
        self.body.append(("live", x))

    def b_predict(self, ln, arg, inner, where):
        self.take(ln, arg, where, self.keys)
        at, secs = self.parts(inner, ("q", "kind", "view", "height", "w", "db", "broken"), where)
        by = {n: (l0, r) for n, l0, r in secs}
        fs = self.files([x for x in secs if x[0] not in ("options", "why")], where)
        for k, say in (("options", "нұсқалар"), ("why", "түсіндірме")):
            if not by.get(k, (0, []))[1]:
                self.err(ln, where, f"«=== {k}» ({say}) жоқ не бос")
        if "q" not in at:
            self.err(ln, where, "@ q: сұрақ керек")
        if not fs:
            self.err(ln, where, "кемінде бір «=== файл» керек")
        for f, c, l0 in fs:
            self.code(l0, f, c.split("\n"), where, True, "broken" in at)
        opts, right = [], []
        for l0, s in by.get("options", (0, []))[1]:
            m = re.match(r"\*(!?)\s+(.*)$", s)
            if not m:
                if s.strip():
                    self.err(l0, where, "нұсқа «* мәтін» не «*! дұрыс жауап» түрінде жазылады")
                continue
            if m.group(1):
                right.append(len(opts))
            opts.append((m.group(2).strip(), l0))
        if opts and not 3 <= len(opts) <= 5:
            self.err(by["options"][0], where, f"{len(opts)} нұсқа тұр, 3-5 керек")
        if opts and len(right) != 1:
            self.err(by["options"][0], where, f"дұрыс жауап («*!») біреу болуы керек, {len(right)} тұр")
        if len({o.lower() for o, _ in opts}) != len(opts):
            self.err(by["options"][0], where, "екі нұсқа бірдей")
        sp = self.spec(at, [f for f, *_ in fs] or ["x.js"], where, ln)
        x = {"id": arg, "line": ln, "files": fs, "q": self.inline(at["q"][1], at["q"][0], where) if "q" in at else "", "right": right[0] if right else 0,
             "opts": [(o, self.option(o, l0, sp, where)) for o, l0 in opts], "why": self.md(by.get("why", (0, []))[1], where), **sp}
        self.predict.append(x)
        self.body.append(("predict", x))

    def option(self, o, ln, sp, where):
        """Консоль шығысы код қарпімен тұрады («\\n» - жаңа жол), қалғаны - кәдімгі мәтін."""
        if sp["view"] == "console" and "`" not in o:
            return f"<code>{E(o).replace(chr(92) + 'n', '<br>')}</code>"
        return self.inline(ln, o, where)

    def b_schema(self, ln, arg, inner, where):
        if any(s.strip() for _, s in inner):
            self.err(ln, where, "«:::schema атауы» блогының іші бос болады: сипаттамасын дерекқордың өзінен алады")
        if arg not in self.dbs:
            return self.err(ln, where, f"«{arg}» дерекқоры жоқ (бары: {', '.join(sorted(self.dbs)) or 'жоқ'})")
        self.schemas.append(arg)
        self.body.append(("schema", arg))

    def b_task(self, ln, arg, inner, where):
        self.take(ln, arg, where, self.keys)
        at, secs = self.parts(inner, ("level", "type", "title", "kind", "view", "db", "db2", "order", "cols", "w", "height"), where)
        for k in ("level", "title"):
            if k not in at:
                self.err(ln, where, f"@ {k} керек")
        lv = at.get("level", ("1", ln))[0]
        if lv not in LEVEL:
            self.err(at["level"][1], where, "@ level: 1 (Оңай), 2 (Орта) не 3 (Қиын)")
            lv = "1"
        tp = at.get("type", ("write", ln))[0]
        if tp not in ("write", "fix"):
            self.err(at["type"][1], where, "@ type: write не fix")
        for k in ("order", "cols"):
            if k in at and at[k][0] != "yes":
                self.err(at[k][1], where, f"@ {k}: yes ғана болады")
        by, fsec = {}, {"start": [], "ref": [], "ro": []}
        for x in secs:
            w = x[0].split(" ", 1)
            if w[0] in fsec and len(w) == 2:
                fsec[w[0]].append(x)
            elif x[0] in ("text", "tests", "hints", "after", "probe", "types"):
                by[x[0]] = (x[1], x[2])
            else:
                self.err(x[1], where, f"белгісіз бөлім «=== {x[0]}»: text, start F, ref F, ro F, tests, hints, after, probe, types")
        fs = {k: self.files(v, where, k + " ") for k, v in fsec.items()}
        start, ref, ro = ({f: (c, l0) for f, c, l0 in fs[k]} for k in ("start", "ref", "ro"))
        sp = self.spec(at, [*start, *ref, *ro] or ["index.html"], where, ln)
        for k in ("text", "hints", "after"):
            if not by.get(k, (0, []))[1]:
                self.err(ln, where, f"«=== {k}» жоқ не бос")
        if not start:
            self.err(ln, where, "«=== start файл» керек (бос файлдан басталса, іші бос қалады)")
        if not ref:
            self.err(ln, where, "«=== ref файл» керек: үлгі шешімсіз тапсырма тексерілмейді")
        for f in ref:
            if f not in start:
                self.err(ref[f][1] - 1, where, f"ref {f}: бастапқы файлдарда (start) жоқ, оқушыда да болмайды")
            elif ref[f][0] == start[f][0]:
                self.err(ref[f][1] - 1, where, f"ref {f} бастапқымен бірдей")
        for f in ro:
            if f in start:
                self.err(ro[f][1] - 1, where, f"{f} әрі start, әрі ro")
        if tp == "fix" and not any(c.strip() for c, _ in start.values()):
            self.err(ln, where, "«Қатесін тап» тапсырмасында бастапқы код бос болмайды")
        for f, (c, l0) in ref.items():
            self.code(l0, f, c.split("\n"), where, True)
        for f, (c, l0) in [*start.items(), *ro.items()]:
            self.code(l0, f, c.split("\n"), where)
        given = "\n".join([s for _, s in by.get("text", (ln, []))[1]] + [c for d in ((start, ro, ref) if tp == "fix" else (start, ro)) for c, _ in d.values()])
        tests = self.tests(by.get("tests", (ln, []))[1], where, "\n".join(c for d in (start, ref, ro) for c, _ in d.values()), given)
        if not tests and sp["kind"] != "sql":
            self.err(ln, where, "«=== tests» жоқ не бос: әр талап тексерілуі керек")
        if len(tests) == 1 and sp["kind"] not in ("sql",):
            self.warn(ln, where, "бір ғана тексеру: әр талапқа жеке тексеру жазған дұрыс")
        if "probe" in by and sp["kind"] != "sql":
            self.err(by["probe"][0], where, "«=== probe» тек SQL тапсырмасында болады")
        if "types" in by and not any(f.endswith((".ts", ".tsx")) for f in start):
            self.err(by["types"][0], where, "«=== types» тек TypeScript файлы бар тапсырмада болады")
        for k in ("db2", "order", "cols"):
            if k in at and sp["kind"] != "sql":
                self.err(at[k][1], where, f"@ {k} тек SQL тапсырмасында болады")
        hints = []
        for l0, s in by.get("hints", (ln, []))[1]:
            if s.startswith("- "):
                hints.append((l0, s[2:].strip()))
            elif s.startswith("  ") and hints:
                hints[-1] = (hints[-1][0], hints[-1][1] + " " + s.strip())
            elif s.strip():
                self.err(l0, where, "кеңес «- » белгісінен басталады")
        if hints and len(hints) != 3:
            self.err(by["hints"][0], where, f"{len(hints)} кеңес тұр, дәл 3 керек: бағыт, құрал, шешімге жақын қадам")
        for l0, s in hints:
            self.inline(l0, s, where)
        after = " ".join(s.strip() for _, s in by.get("after", (ln, []))[1] if s.strip())
        if after:
            self.inline(by["after"][0] + 1, after, where)
        files = [{"n": f, "l": f.rsplit(".", 1)[-1], "s": start[f][0], **({"r": ref[f][0]} if f in ref else {})} for f in start] + [{"n": f, "l": f.rsplit(".", 1)[-1], "s": ro[f][0], "ro": 1} for f in ro]
        t = {"id": arg, "line": ln, "level": int(lv), "type": tp, "title": self.inline(at["title"][1], at["title"][0], where) if "title" in at else "", "plain": at.get("title", ("", 0))[0],
             "text": self.md(by.get("text", (ln, []))[1], where), "files": files, "tests": tests, "hints": [s for _, s in hints], "after": after, **sp,
             **{k: 1 for k in ("order", "cols") if k in at}, **{k: "\n".join(s for _, s in by[k][1]) for k in ("probe", "types") if k in by}}
        self.tasks.append(t)

    def tests(self, rows, where, code, given):
        """«- атауы @w360 :: өрнек» жолдары. Екі бос орынмен басталған жол алдыңғысын жалғастырады."""
        out = []
        for ln, s in rows:
            if s.startswith("  ") and out:
                out[-1]["c"] += "\n" + s[2:]
            elif s.startswith("- "):
                if " :: " not in s:
                    self.err(ln, where, "тексеру «- атауы :: өрнек» түрінде жазылады")
                    continue
                name, c = s[2:].split(" :: ", 1)
                m = re.search(r"\s@w(\d+)$", name)
                out.append({"n": re.sub(r"\s@w\d+$", "", name).strip(), "c": c.strip(), **({"w": int(m.group(1))} if m else {}), "_": ln})
            elif s.strip():
                self.err(ln, where, "тексеру «- » белгісінен басталады, жалғасы екі бос орынмен жазылады")
        names, seen = set(re.findall(r"[A-Za-z_$][\w$]*", code)), set()
        told = lambda x: re.search(r"(?<![\w-])" + re.escape(x) + r"(?![\w-])", given)  # noqa: E731
        for t in out:
            ln = t.pop("_")
            self.inline(ln, t["n"], where)
            if t["n"] in seen:
                self.err(ln, where, f"«{t['n']}» тексеруі екі рет тұр")
            seen.add(t["n"])
            c = t["c"]
            if not c:
                self.err(ln, where, f"«{t['n']}»: тексеру өрнегі бос")
            bare = re.sub(r"`(?:\\.|[^`\\])*`|\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'", '""', re.sub(r"(?:(?<=[(,=&|!?:\s])|^)/(?![/*])(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\\n])+/[a-z]*", '""', c))
            own = set(re.findall(r"(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)", bare)) | set(re.findall(r"([A-Za-z_$][\w$]*)\s*=>", bare))
            for x in re.findall(r"[({,\[]\s*([A-Za-z_$][\w$]*)(?=[^()]*\)\s*=>)", bare):
                own.add(x)
            for f in re.findall(r"(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(", bare):
                if f not in HELPERS | BROWSER | WORD_KEYS | own | names:
                    self.err(ln, where, f"«{t['n']}»: белгісіз көмекші {f}() (бары: {' '.join(sorted(HELPERS))})")
            # Салыстыру (=== < > eq near) өтпесе, қозғалтқыш «Қазір … Керегі …» дейді. Қалған жағдайда хабарды автор жазады
            if c and not re.search(r"""(?:\|\||\?\?|\breturn|\bError\(|[?:])\s*["'`]""", c) and not re.search(r"[!=]==?|[<>]|\b(?:eq|near)\(", bare.replace("=>", "")):
                self.warn(ln, where, f"«{t['n']}»: өтпесе, оқушы не жетіспейтінін білмейді. Соңына || \"хабар\" қос")
            # Тексерілетін класс, id және data- атрибуты шартта не берілген кодта аталуы керек: әйтпесе оқушы оны білмейді
            for _q, sel in re.findall(r"""\$\$?\(\s*(["'`])(.*?)\1""", c):
                plain = re.sub(r"\[\s*([\w-]+)[^\]]*\]", r"[\1", sel)
                for sig, nm in re.findall(r"([.#\[])([A-Za-z_][\w-]*)", re.sub(r":[\w-]+(?:\([^)]*\))?", "", plain)):
                    if not told(nm):
                        self.err(ln, where, f"«{t['n']}»: {sig}{nm}{']' if sig == '[' else ''} шартта да, бастапқы кодта да аталмаған")
                for nm in re.findall(r"(?:^|[\s>+~,(])([a-z][a-z0-9]*)", plain):
                    if not told(nm):
                        self.warn(ln, where, f"«{t['n']}»: <{nm}> тегі шартта да, бастапқы кодта да аталмаған")
        return out

    def b_quiz(self, ln, _arg, inner, where):
        if self.quiz:
            return self.err(ln, where, "тест блогы біреу ғана болады")
        cur, fence = None, None
        for l0, s in inner:
            if fence is not None:
                if s.startswith("```"):
                    cur["code"] = self.fence(fence[0], fence[1], fence[2], where)
                    fence = None
                else:
                    fence[2].append(s)
                continue
            m = re.match(r"(\d+)\.\s+(.*)$", s)
            if m:
                if int(m.group(1)) != len(self.quiz) + 1:
                    self.err(l0, where, f"сұрақ нөмірі {m.group(1)}, {len(self.quiz) + 1} болуы керек")
                cur = {"q": m.group(2).strip(), "line": l0, "o": [], "a": [], "e": "", "code": ""}
                self.quiz.append(cur)
                continue
            if not s.strip():
                continue
            if cur is None:
                self.err(l0, where, "тест «1. Сұрақ?» жолынан басталады")
                continue
            m = re.match(r"([a-z])\)\s+(.*)$", s)
            if s.startswith("```"):
                if cur["o"]:
                    self.err(l0, where, "код сұрақ пен нұсқалардың арасында тұрады")
                fence = (l0, s[3:].strip(), [])
            elif m:
                if m.group(1) != "abcd"[len(cur["o"]):][:1]:
                    self.err(l0, where, "нұсқалар a) b) c) d) ретімен жазылады, төртеу ғана")
                t = m.group(2).strip()
                if t.endswith(" !"):
                    cur["a"].append(len(cur["o"]))
                    t = t[:-2].strip()
                cur["o"].append((t, l0))
            elif s.startswith(">"):
                cur["e"] = (cur["e"] + " " + s[1:].strip()).strip()
                cur["eline"] = cur.get("eline", l0)
            elif not cur["o"]:
                cur["q"] += " " + s.strip()
            else:
                self.err(l0, where, "түсініксіз жол: «a) нұсқа» не «> түсіндірме» болуы керек")
        if fence is not None:
            self.err(fence[0], where, "``` жабылмаған")
        for i, q in enumerate(self.quiz, 1):
            w = f"quiz {i}-сұрақ"
            if len(q["o"]) != 4:
                self.err(q["line"], w, f"{len(q['o'])} нұсқа тұр, 4 керек")
            if len(q["a"]) != 1:
                self.err(q["line"], w, f"дұрыс жауап («нұсқа !») біреу болуы керек, {len(q['a'])} тұр")
            if not q["e"]:
                self.err(q["line"], w, "«> түсіндірме» жоқ")
            if len({o.lower() for o, _ in q["o"]}) != len(q["o"]):
                self.err(q["line"], w, "екі нұсқа бірдей")
            q["qh"] = self.inline(q["line"], q["q"], w)
            q["oh"] = [self.inline(l0, o, w) for o, l0 in q["o"]]
            q["eh"] = self.inline(q.get("eline", q["line"]), q["e"], w)
            q["right"] = q["a"][0] if q["a"] else 0
        if len({q["q"].lower() for q in self.quiz}) != len(self.quiz):
            self.err(ln, where, "екі сұрақ бірдей")

    # -------------------------------------------------------- сан мен тепе-теңдік
    def finish(self):
        proj, last = self.n in P.PROJECTS, len(self.lines)

        def need(have, lo, hi, what, line=1):
            if not lo <= have <= hi:
                self.err(line, "құрам", f"{what}: {have} тұр, {lo}-{hi} керек" if lo != hi else f"{what}: {have} тұр, {lo} керек")
        for ln, a, where in self.anchors:
            if a not in self.ids and a not in RESERVED and not (a.startswith("t-") and a[2:] in {t["id"] for t in self.tasks}):
                self.err(ln, where, f"#{a}: осы сабақта ондай id жоқ")
        need(len(self.sections), 2 if proj else 4, 6, "бөлім (## тақырып)")
        need(len(self.live), 1 if proj else 4, 7, "тірі мысал (:::live)")
        need(len(self.predict), 0 if proj else 2, 3, "болжау (:::predict)")
        need(len(self.tasks), 4 if proj else 6, 6 if proj else 8, "тапсырма (:::task)", last)
        need(len(self.quiz), 5 if proj else 8, 8, "тест сұрағы", last)
        if not self.warn_boxes:
            self.err(1, "құрам", "кемінде бір «Жиі қате» (:::warn) керек")
        lv = [t["level"] for t in self.tasks]
        if not proj and len(lv) >= 6:
            if lv != sorted(lv):
                self.err(self.tasks[0]["line"], "құрам", f"тапсырмалар оңайдан қиынға қарай тұрады, қазір {', '.join(map(str, lv))}")
            for k, c in ((1, 2), (2, 2), (3, 1)):
                if lv.count(k) < c:
                    self.err(self.tasks[0]["line"], "құрам", f"{LEVEL[str(k)][1]} деңгейлі тапсырма {lv.count(k)}, кемінде {c} керек")
            if not any(t["type"] == "fix" for t in self.tasks):
                self.err(self.tasks[0]["line"], "құрам", "кемінде бір «Қатесін тап» тапсырмасы (@ type: fix) керек")
        a = [q["right"] for q in self.quiz]
        if len(a) >= 5:
            top = max("abcd", key=lambda c: a.count("abcd".index(c)))
            if a.count("abcd".index(top)) > (3 if len(a) >= 7 else 2):
                self.err(self.quiz[0]["line"], "quiz", f"дұрыс жауаптың {a.count('abcd'.index(top))}-і «{top}» әрпінде: әріптер шамамен тең бөлінсін ({' '.join('abcd'[x] for x in a)})")
            if len(set(a)) < (4 if len(a) >= 8 else 3):
                self.err(self.quiz[0]["line"], "quiz", f"дұрыс жауаптар {len(set(a))} әріпте ғана: барлық әріп қолданылсын ({' '.join('abcd'[x] for x in a)})")
            if any(a[i] == a[i + 1] == a[i + 2] for i in range(len(a) - 2)):
                self.err(self.quiz[0]["line"], "quiz", "қатар тұрған үш сұрақтың жауабы бір әріпте")
            long_ = sum(1 for q in self.quiz if len(q["o"]) == 4 and all(len(q["o"][q["right"]][0]) > 1.25 * len(o[0]) for i, o in enumerate(q["o"]) if i != q["right"]))
            if long_ * 2 > len(a):
                self.err(self.quiz[0]["line"], "quiz", f"{long_} сұрақта дұрыс жауап ең ұзын нұсқа: оқушы мәтінді оқымай-ақ табады")
        self.errs.sort()


def load(n, dbs=(), sources=None):
    return Lesson(n, (SRC / P.source(n)).read_text(encoding="utf-8"), dbs, sources)
