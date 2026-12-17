# © 2026 AO17 командасы. All Rights Reserved.
"""Академияның бірыңғай құрылымы: Академия → Курс → Модуль → Сабақ → Практика → Тест → Нәтиже.

Пайдаланушы бір академиядан екіншісіне өткенде интерфейсті қайта үйренбеуі үшін әр академия бетінің басында (hero-дан кейін)
бір үлгідегі жолақ тұрады: алты қадам, әрқайсысы сол академияның өз деректерінен шыққан сан мен қысқа түсініктеме және
беттегі (не бар файлдағы) орынға сілтеме. Қадамдардың реті мен атауы барлық академияда бірдей (KEYS), мазмұны әр академияның
өзінікі. Жоқ нәрсені бар деп көрсетпейміз: әр санды академияның генераторы өз тізімінен есептейді.

Қай академияда қосылғаны, қайсысы кезекте - docs/ACADEMY_STRUCTURE.md.
"""
import html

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
