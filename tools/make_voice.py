# © 2026 AO17 командасы. All Rights Reserved.
"""Сабақ-фильмдердің қазақша дауысы: tools/academy/wings/<академия>/<сабақ>.py мәтінінен assets/audio/<академия>/<сабақ>.mp3 және <сабақ>-q.mp3.

    python3 tools/make_voice.py --model <kk_KZ-issai-high.onnx> [академия[/сабақ] ...] [--jobs 3] [--force] [--cache <бума>]
    python3 tools/make_voice.py --check      # мәтіні өзгерген не дауысы жоқ сабақтар (модель керек емес)

Модель: Piper «kk_KZ-issai-high» (ISSAI KazakhTTS деректері, CC BY 4.0; алты дауыс), репозиторийге кірмейді. Керегі: pip install piper-tts, ffmpeg.
--cache: айтылған әр реплика сол бумада сақталады, сондықтан мәтіннің бір сөйлемі өзгерсе, тек сол сөйлем қайта айтылады.
--warm: mp3 жазбай, репликаларды сол бумаға алдын ала айтқызып қояды.
Мәтіні өзгермеген ролик қайта жазылмайды: әр роликтің мәтінінен алынған із (wingkit.digest) tools/academy/data/wing_audio.json ішінде тұр,
бет сол із сәйкес келгенде ғана дауысты көрсетеді. Дауыс жасанды екені сабақ бетінде жазылады.
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import wave
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "academy"))
import wingkit as WK  # noqa: E402

RATE = 22050
# кейіпкер -> (дауыс нөмірі, сөйлеу ұзақтығы, дыбыс биіктігінің көбейткіші)
VOICE = {"N": (3, 1.0, 1.0), "M": (0, 1.0, 1.0), "B": (5, 1.04, 1.16)}
_V = None


def _voice(model):
    global _V
    if _V is None:
        import onnxruntime as ort

        class One(ort.SessionOptions):   # әр процесске бір ағын: қатар жүрген процестер ядроға таласпайды
            def __init__(self):
                super().__init__()
                self.intra_op_num_threads = self.inter_op_num_threads = 1

        ort.SessionOptions = One
        from piper import PiperVoice
        _V = PiperVoice.load(model)
    return _V


def say(model, who, text, cache=None):
    """Бір реплика: сақталған дыбысы болса, сол алынады."""
    import numpy as np
    if not cache:
        return _say(model, who, text)
    key = hashlib.sha256(json.dumps([Path(model).name, who, VOICE[who], text], ensure_ascii=False).encode()).hexdigest()[:32]
    fp = Path(cache) / key[:2] / f"{key}.npy"
    if fp.exists():
        return np.load(fp).astype("float32") / 32000
    x = _say(model, who, text)
    fp.parent.mkdir(parents=True, exist_ok=True)
    tmp = fp.with_suffix(f".{os.getpid()}.tmp.npy")
    np.save(tmp, np.rint(np.clip(x, -1, 1) * 32000).astype("<i2"))
    tmp.replace(fp)
    return np.load(fp).astype("float32") / 32000


def _say(model, who, text):
    """Бір репликаның дыбысы: float32 массив, шеттеріндегі үнсіздігі кесілген, қаттылығы теңестірілген."""
    import numpy as np
    from piper import SynthesisConfig
    spk, length, pitch = VOICE[who]
    t = " ".join(text.replace("«", "").replace("»", "").replace("…", ".").replace(" - ", ", ").split())
    x = np.concatenate([c.audio_float_array for c in _voice(model).synthesize(t, SynthesisConfig(speaker_id=spk, length_scale=length * pitch, noise_scale=.5, noise_w_scale=.6))]).astype("float32")
    if pitch != 1:   # Бота: дауысы сәл жіңішке (қайта үлгілеу), ұзақтығы length_scale арқылы түзетілген
        n = int(len(x) / pitch)
        x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype("float32")
    loud = np.flatnonzero(np.abs(x) > .012)
    if len(loud):
        x = x[max(0, loud[0] - 500):min(len(x), loud[-1] + 1600)]
    rms = float(np.sqrt(np.mean(x[np.abs(x) > .02] ** 2))) if np.any(np.abs(x) > .02) else 1.0
    x = np.tanh(x * (.13 / rms) * 1.05) if rms else x
    f = min(220, len(x) // 4)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    return x


def track(model, lines, gaps, cache=None):
    """Репликалар мен үнсіздіктерден бір жол. Қайтарады (дыбыс, [[басы, соңы], ...])."""
    import numpy as np
    out, at, u = [np.zeros(int(.35 * RATE), "float32")], .35, []
    for (who, text), gap in zip(lines, gaps):
        x = say(model, who, text, cache)
        u.append([round(at, 2), round(at + len(x) / RATE, 2)])
        out += [x, np.zeros(int(gap * RATE), "float32")]
        at += (len(x) + int(gap * RATE)) / RATE
    return np.concatenate(out), u


def peaks(x):
    """Дыбыс толқыны: секундына 12,5 сан (0-9). Бетте толқынды салуға және ауыз қимылына керек."""
    import numpy as np
    k = int(RATE / 12.5)
    e = np.array([np.sqrt(np.mean(x[i:i + k] ** 2)) for i in range(0, len(x), k)])
    m = np.percentile(e, 97) or 1
    return "".join(str(int(min(9, round(9 * v / m)))) for v in e)


def write_mp3(x, fp):
    import numpy as np
    fp.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as t:
        with wave.open(t.name, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(np.rint(np.clip(x, -1, 1) * 32000).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", t.name, "-codec:a", "libmp3lame", "-b:a", "24k", "-ac", "1", "-ar", str(RATE), "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", str(fp)], check=True)


def make(job):
    model, key, want, cache = job
    aid, lid = key.split("/")
    w = WK.load(aid)[lid]
    res = {}
    for k in want:
        if k == "f":
            lines, gaps = WK.film_script(w), []
            for sc in w["film"]["sc"]:
                gaps += [.32] * (len(sc["say"]) - 1) + [.85]
            script = lines
        else:
            script = WK.recall_script(w)
            lines, gaps = [(a, b) for a, b, *_ in script], [g for _, _, g, _ in script]
        x, u = track(model, lines, gaps, cache)
        fp = ROOT / f"assets/audio/{aid}/{lid}{'' if k == 'f' else '-q'}.mp3"
        write_mp3(x, fp)
        res[k] = {"h": WK.digest(script), "d": round(len(x) / RATE, 2), "u": u, "pk": peaks(x)}
    return key, res


def warm(job):
    """Репликаны кэшке айтқызу (mp3 жазылмайды)."""
    say(*job)


def lines_of(w):
    """Сабақтағы барлық реплика: фильм мен 90 секунд."""
    return [tuple(x) for x in WK.film_script(w)] + [(a, b) for a, b, *_ in WK.recall_script(w)]


def todo(only=()):
    """Дауысы жоқ не мәтіні өзгерген роликтер: {кілт: ["f", "q"]}."""
    out = {}
    for aid in WK.ids():
        for lid, w in WK.load(aid).items():
            key = f"{aid}/{lid}"
            if only and aid not in only and key not in only:
                continue
            a = WK.audio_of(aid, lid, w)
            need = [k for k in "fq" if not a[k]]
            if need:
                out[key] = need
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("only", nargs="*")
    ap.add_argument("--model")
    ap.add_argument("--jobs", type=int, default=3)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--cache")
    ap.add_argument("--warm", action="store_true")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    need = todo(set(a.only))
    if a.check:
        for k, v in need.items():
            print("дауыс керек:", k, ",".join(v))
        print(f"дауыс: {len(need)} сабақ қайта жазылуы керек" if need else "дауыс: бәрі мәтінге сай")
        return 1 if need else 0
    if a.force:
        need = {f"{aid}/{lid}": ["f", "q"] for aid in WK.ids() for lid in WK.load(aid) if not a.only or aid in a.only or f"{aid}/{lid}" in a.only}
    if not a.model:
        sys.exit("--model керек (kk_KZ-issai-high.onnx)")
    if a.warm:
        if not a.cache:
            sys.exit("--warm үшін --cache керек")
        say_ = list(dict.fromkeys(x for k in need for x in lines_of(WK.load(k.split("/")[0])[k.split("/")[1]])))
        with ProcessPoolExecutor(a.jobs) as ex:
            for _ in ex.map(warm, [(a.model, who, t, a.cache) for who, t in say_], chunksize=4):
                pass
        print(f"кэште: {len(say_)} реплика")
        return 0
    db = json.loads(WK.AUDIO_JSON.read_text(encoding="utf-8")) if WK.AUDIO_JSON.exists() else {}
    with ProcessPoolExecutor(a.jobs) as ex:
        for i, (key, res) in enumerate(ex.map(make, [(a.model, k, v, a.cache) for k, v in need.items()]), 1):
            db.setdefault(key, {}).update(res)
            WK.AUDIO_JSON.write_text(json.dumps(db, ensure_ascii=False, sort_keys=True, separators=(",", ":")).replace('},"', '},\n"') + "\n", encoding="utf-8")
            print(f"{i}/{len(need)} {key}: " + ", ".join(f"{k} {v['d']} с" for k, v in res.items()), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
