"""© 2026 AO17 командасы. «Киберауыл» 1-серияның музыкасы мен дыбыс эффекттері (синтез, сыртқы үлгісіз).

Домбыра үні шертпе ішекті модельдеу (Karplus-Strong) арқылы алынады. Уақыттар EPISODES.md-дегі 1-серия кестесімен бірдей.
Қолданылуы: python3 tools/kiberaul_audio.py <шығыс.wav> [дыбыстау.wav]
Дыбыстау файлы берілсе, музыка сөйлеу кезінде бәсеңдетіледі (ducking).
"""
import sys
import wave

import numpy as np

SR = 48000
DUR = 40.0
rng = np.random.default_rng(17)


def buf():
    return np.zeros(int(SR * DUR))


def put(track, start, sig, gain=1.0):
    i = int(start * SR)
    j = min(len(track), i + len(sig))
    if j > i:
        track[i:j] += sig[: j - i] * gain


def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    return e * np.exp(-t / max(r, 1e-4))


def pluck(freq, dur=1.2, bright=0.5, decay=0.996):
    """Karplus-Strong: шуды кешіктіру сызығымен сүзгілеп, ішек үнін аламыз."""
    n = int(SR * dur)
    p = max(2, int(SR / freq))
    line = rng.uniform(-1, 1, p)
    # дыбыстың «шерту» нүктесі: жоғары жиілікті сәл әлсірету
    line = (1 - bright) * np.convolve(line, [0.5, 0.5], "same") + bright * line
    out = np.empty(n)
    for i in range(n):
        v = line[i % p]
        out[i] = v
        line[i % p] = decay * 0.5 * (v + line[(i + 1) % p])
    return out * env(n, 0.001, dur * 0.6)


NOTE = {"D3": 146.83, "E3": 164.81, "F#3": 185.0, "G3": 196.0, "A3": 220.0, "B3": 246.94, "C4": 261.63,
        "D4": 293.66, "E4": 329.63, "F#4": 369.99, "G4": 392.0, "A4": 440.0}
_cache = {}


def dombyra(note, dur=0.9, bright=0.55):
    k = (note, dur, bright)
    if k not in _cache:
        # домбыраның екі ішегі: әуен + кварта төмен бурдон
        _cache[k] = pluck(NOTE[note], dur, bright)
    return _cache[k]


def riff(track, start, bars, bpm=116, gain=0.5):
    """Күй рухындағы өз әуеніміз: «тақ-тақ-тұқ» ырғақ, D миксолидиан."""
    beat = 60 / bpm
    melody = ["D4", "D4", "E4", "F#4", "E4", "D4", "C4", "A3", "D4", "E4", "F#4", "A4", "G4", "F#4", "E4", "D4"]
    rhythm = [0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25, 0.5]
    t, idx = start, 0
    for _ in range(bars):
        for r in rhythm:
            put(track, t, dombyra(melody[idx % len(melody)]), gain)
            put(track, t, dombyra("D3", 0.7, 0.35), gain * 0.45)          # бурдон
            t += r * beat * 2
            idx += 1
    return t


def chord(track, start, notes, gain=0.6, spread=0.025):
    for i, n in enumerate(notes):
        put(track, start + i * spread, dombyra(n, 2.6, 0.5), gain)


def sweep(f0, f1, dur, shape="sine"):
    n = int(SR * dur)
    f = np.geomspace(f0, f1, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) if shape == "sine" else np.sign(np.sin(ph))
    return s


def noise(dur, lp=0.0):
    x = rng.uniform(-1, 1, int(SR * dur))
    if lp:
        a = lp
        y = np.empty_like(x)
        acc = 0.0
        for i, v in enumerate(x):
            acc = acc + a * (v - acc)
            y[i] = acc
        x = y / (np.abs(y).max() + 1e-9)
    return x


def bell(freq, dur=1.6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * freq * m * t) * w * np.exp(-t * d)
            for m, w, d in [(1, 1, 2.5), (2.76, 0.5, 4), (5.4, 0.3, 7), (8.9, 0.15, 11)])
    return s * env(n, 0.001, 10)


def beep(freq, dur=0.09):
    n = int(SR * dur)
    return np.sign(np.sin(2 * np.pi * freq * np.arange(n) / SR)) * env(n, 0.002, dur) * 0.6


def build(vo=None):
    music, sfx = buf(), buf()
    # 0.0-0.8: құлаған заттың ысқырығы, 0.8: соқтығыс
    put(sfx, 0.0, sweep(2200, 260, 0.8) * np.linspace(0.2, 1, int(0.8 * SR)), 0.35)
    put(sfx, 0.8, noise(0.5, 0.08) * env(int(0.5 * SR), 0.002, 0.12), 1.0)          # «шлеп»
    put(sfx, 0.8, np.sin(2 * np.pi * 55 * np.arange(int(0.6 * SR)) / SR) * env(int(0.6 * SR), 0.002, 0.18), 0.9)
    put(sfx, 0.85, noise(1.6) * env(int(1.6 * SR), 0.05, 0.5), 0.18)                # майдың шыжылы
    put(sfx, 0.9, sweep(90, 45, 1.2) * env(int(1.2 * SR), 0.05, 0.6), 0.35)          # баяу қозғалыстағы «уу-уум»
    # 2.0-6.0: сериал тақырыбы
    riff(music, 2.0, 2, gain=0.55)
    # 6.0-8.0: Бөрік жүктеледі
    for i, f in enumerate([660, 880, 990, 1320]):
        put(sfx, 7.0 + i * 0.11, beep(f), 0.4)
    put(sfx, 6.0, sweep(120, 600, 1.2) * env(int(1.2 * SR), 0.3, 0.8), 0.18)
    # 8-25: фондағы жеңіл әуен
    riff(music, 8.0, 6, bpm=116, gain=0.2)
    put(sfx, 10.6, bell(820), 0.45)                                                  # ожаудың «дың»
    for i in range(6):
        put(sfx, 14.25 + i * 0.07, beep(1400 + 220 * (i % 3), 0.04), 0.25)          # мақал жүктелуде
    put(sfx, 17.5, sweep(700, 350, 0.35) * env(int(0.35 * SR), 0.01, 0.3), 0.2)     # «?»
    put(sfx, 19.85, noise(0.12, 0.3) * env(int(0.12 * SR), 0.001, 0.04), 0.7)       # маңдайға шапалақ
    put(sfx, 22.0, sum(bell(f, 1.8) for f in (1320, 1760, 2210)) / 3, 0.35)         # голограмма «дзиң»
    # 25.0: музыка үзіледі, глитч, төмен гул
    put(sfx, 25.0, (np.round(noise(0.7) * 4) / 4) * np.repeat(rng.integers(0, 2, 70), int(0.01 * SR))[: int(0.7 * SR)], 0.4)
    t = np.arange(int(10.5 * SR)) / SR
    drone = (np.sin(2 * np.pi * 55 * t) + 0.6 * np.sin(2 * np.pi * 55.7 * t) + 0.3 * np.sin(2 * np.pi * 110.4 * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.25 * t))
    put(sfx, 25.6, drone * np.minimum(1, t / 1.0) * np.minimum(1, (10.5 - t) / 1.0), 0.11)
    put(sfx, 31.0, noise(4.5, 0.02) * np.sin(np.linspace(0, np.pi, int(4.5 * SR))), 0.5)   # жел
    put(sfx, 33.5, noise(0.25) * (rng.uniform(0, 1, int(0.25 * SR)) > 0.85), 0.5)          # шытырлау
    # 35.5-40: соңғы аккорд
    chord(music, 36.4, ["D3", "A3", "D4", "F#4", "A4"], 0.55)
    put(music, 36.4, noise(3.0, 0.05) * env(int(3 * SR), 1.2, 1.2), 0.12)

    if vo is not None:
        # сөйлеу кезінде музыка 9 дБ төмендейді
        e = np.abs(vo)
        k = int(0.15 * SR)
        e = np.convolve(e, np.ones(k) / k, "same")
        duck = 1 - 0.65 * np.clip(e / (e.max() * 0.08 + 1e-9), 0, 1)
        music *= duck
        sfx *= 0.6 + 0.4 * duck
        mix = music + sfx + vo * 1.0
    else:
        mix = music + sfx
    mix = np.tanh(mix * 1.2) / np.tanh(1.2)
    mix *= 0.89 / (np.abs(mix).max() + 1e-9)
    # кішкене стерео кеңдігі: эффекттерді сәл жылжыту
    right = np.roll(mix, int(0.0006 * SR))
    return np.stack([mix, right], 1)


def read_wav(path):
    with wave.open(path) as w:
        n, ch, sr = w.getnframes(), w.getnchannels(), w.getframerate()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64) / 32768
    if ch > 1:
        x = x.reshape(-1, ch).mean(1)
    if sr != SR:
        idx = np.arange(0, len(x), sr / SR)
        x = np.interp(idx, np.arange(len(x)), x)
    out = buf()
    out[: min(len(out), len(x))] = x[: len(out)]
    return out


def main():
    out = sys.argv[1]
    vo = read_wav(sys.argv[2]) if len(sys.argv) > 2 else None
    st = build(vo)
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())
    print("wav:", out)


if __name__ == "__main__":
    main()
