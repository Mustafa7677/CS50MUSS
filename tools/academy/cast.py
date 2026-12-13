# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 комиксінің кейіпкерлерінің аттары: қойшылар Төлеген мен Қызжібек.

Бұрын кейіпкерлер «Нұрай» (үкілі тақиялы қыз, код `N`) мен «Мустафа» (көк кепкалы ұл, код `M`) деп аталатын. AO17 нұсқасында
олар - қой бағатын жастар: Қызжібек (`N`, бұрынғы Нұрай) мен Төлеген (`M`, бұрынғы Мустафа). Сурет пен кодтар (N, M, nuray, mustafa)
өзгерген жоқ, тек көрінетін аттар ауысты.

INSIDE TECH (3D зертхана) өз репозиторийінде әлі ескі аттарды қолданады, сондықтан tools/sync_inside.py оның бумасына, сабақтары мен
медиасына осы модульді қолданады (rename, rename_bundle). Қазақ тілінің жалғаулары үндестік бойынша өзгереді:
  Нұрайдың -> Қызжібектің, Нұрайға -> Қызжібекке, Нұрай мен -> Қызжібек пен; Мустафаның -> Төлегеннің, Мустафаға -> Төлегенге.
Жұп атаулар пайдаланушы айтқан ретпен жазылады: «Төлеген мен Қызжібек», «Төлеген, Қызжібек және Бота».

Қолдану:  python3 tools/academy/cast.py ФАЙЛ ...      (файлдардағы аттарды ауыстыру)
          python3 tools/academy/cast.py --check ФАЙЛ ... (ескі аттар қалды ма)
"""
import re
import sys

N_OLD, N_NEW = "Нұрай", "Қызжібек"
M_OLD, M_NEW = "Мустафа", "Төлеген"

# Сөздің жалғаулы түрлері (ескі -> жаңа). Ұзыны бірінші тексеріледі.
N_FORMS = {"Нұрайдікімен": "Қызжібектікімен", "Нұрайдың": "Қызжібектің", "Нұрайдан": "Қызжібектен", "Нұрайға": "Қызжібекке",
           "Нұраймен": "Қызжібекпен", "Нұрайды": "Қызжібекті", "Нұрайда": "Қызжібекте", "Нұрай": "Қызжібек"}
M_FORMS = {"Мустафаның": "Төлегеннің", "Мустафаға": "Төлегенге", "Мустафамен": "Төлегенмен", "Мустафаны": "Төлегенді",
           "Мустафада": "Төлегенде", "Мустафадан": "Төлегеннен", "Мустафа": "Төлеген"}
FORMS = {**N_FORMS, **M_FORMS}
FORMS.update({k.upper(): v.upper() for k, v in list(FORMS.items())})

# Жұптар: пайдаланушы айтқан ретпен (Төлеген бірінші). Соңғы аттың жалғауы сақталады.
PAIRS = [
    ("Нұрай, Мустафа және Бота", "Төлеген, Қызжібек және Бота"),
    ("Нұрай, Мустафа және Ұстаз", "Төлеген, Қызжібек және Ұстаз"),
    ("НҰРАЙ · МУСТАФА", "ТӨЛЕГЕН · ҚЫЗЖІБЕК"),
]
PAIR_SUFFIX = [("Нұрай мен Мустафа", "Төлеген мен Қызжібек", "Қызжібек"),
               ("Нұрай не Мустафа", "Төлеген не Қызжібек", "Қызжібек")]

L = "А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё"
WORD = re.compile(rf"(?<![{L}])(" + "|".join(sorted(map(re.escape, FORMS), key=len, reverse=True)) + rf")(?![{L}])")
# «Нұрай мен» -> «Қызжібек пен»: «мен» шылауы қатаң дауыссыздан кейін «пен» болады.
MEN = re.compile(rf"(?<![{L}])Нұрай мен(?![{L}])")
OLD = re.compile(rf"(?<![{L}])(Нұрай|НҰРАЙ|Мустафа|МУСТАФА)")


def _suffix_n(suf):
    """Мустафа-ның жалғауын Қызжібек-ке бейімдеу (ның -> тің, ға -> ке, ...)."""
    return {"": "", "ның": "тің", "ға": "ке", "мен": "пен", "да": "те", "дан": "тен", "ны": "ті"}[suf]


def rename(text):
    for old, new in PAIRS:
        text = text.replace(old, new)
    for old, new, last in PAIR_SUFFIX:
        text = re.sub(rf"(?<![{L}]){re.escape(old)}([{L}]*)", lambda m: new[: -len(last)] + last + _suffix_n(m.group(1)), text)
    text = MEN.sub("Нұрай пен", text)      # кейін WORD «Нұрай» -> «Қызжібек» етеді
    text = WORD.sub(lambda m: FORMS[m.group(1)], text)
    return text


def has_old(text):
    return bool(OLD.search(_decode(text)))


def _decode(s):
    return re.sub(r"\\u(04[0-9A-Fa-f]{2})", lambda m: chr(int(m.group(1), 16)), s)


def _esc(s):
    return "".join(f"\\u{ord(c):04X}" if "Ѐ" <= c <= "ӿ" else c for c in s)


def rename_bundle(js):
    """JS бумасында кириллица \\uXXXX түрінде тұрады: тек атау тұрған жерлерді сол түрде ауыстырамыз (қалғаны өзгермейді)."""
    cyr = r"\\u04[0-9A-Fa-f]{2}"

    def run(m):
        dec = _decode(m.group(0)).replace("\\xB7", "\u00b7")
        new = rename(dec)
        return m.group(0) if new == dec else _esc(new).replace("\u00b7", "\\xB7")

    # кириллица әріптері мен олардың арасындағы бос орын/тыныс белгілері бар үзінділер
    return re.sub(rf"(?:{cyr})(?:{cyr}|[ ,··]|\\xB7)*", run, js)


def main(argv):
    check = argv[:1] == ["--check"]
    files = argv[1:] if check else argv
    bad = []
    for f in files:
        with open(f, encoding="utf-8") as fh:
            t = fh.read()
        if check:
            if has_old(t):
                bad.append(f)
            continue
        t2 = rename_bundle(t) if f.endswith(".js") and "\\u04" in t else rename(t)
        if t2 != t:
            with open(f, "w", encoding="utf-8") as fh:
                fh.write(t2)
            print("cast:", f)
    if bad:
        sys.exit("cast: ескі аттар қалды: " + ", ".join(bad))


if __name__ == "__main__":
    main(sys.argv[1:])
