"""© 2026 AO17 командасы. «Киберауыл» 1-серияның қазақша дыбыстауы (уақытша нұсқа: ашық TTS моделі).

Модель: Piper, kk_KZ-issai-high (ISSAI KazakhTTS деректерімен оқытылған, 6 дауыс). Модель репоға салынбайды, оны жергілікті жүктеу керек:
  pip install piper-tts
  https://huggingface.co/rhasspy/piper-voices/tree/main/kk/kk_KZ/issai/high
Қолданылуы: python3 tools/kiberaul_voice.py <модель.onnx> <шығыс.wav>
Кәсіби дыбыстаушы жазған файлдар болса, олар осы кестедегі уақыттарға қойылады (BIBLE.md, 7-бөлім).
"""
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

SR = 48000
DUR = 40.0

# кейіпкер: (Piper дауысы, сөйлеу қарқыны, дауыс биіктігі, ffmpeg эффектісі)
VOICES = {
    "Айбар": (0, 0.88, 1.30, "highpass=f=120"),
    "Бөрік": (1, 0.95, 1.06, "flanger=delay=1.5:depth=1.5:speed=0.6,aecho=0.7:0.5:14:0.3"),
    "Апа": (3, 1.0, 0.96, "lowshelf=g=2:f=200"),
    "Тұман": (5, 1.12, 1.0, "lowpass=f=6000,aecho=0.8:0.7:70|140:0.35|0.22"),
}

# уақыт (басы, соңы) EPISODES.md пен pilot/scene.html субтитрлерімен бірдей
LINES = [
    (0.5, 2.6, "Айбар", "Апа! Аспаннан бірдеңе түсті!"),
    (7.3, 10.4, "Бөрік", "Сәлем, адамзат! Мен Бөрікпін. Жасанды интеллектпін."),
    (10.45, 14.0, "Апа", "Жасанды болсаң да, қазанға рұқсатсыз түспейді!"),
    (14.2, 16.9, "Бөрік", "Мақал жүктелді. Қонақ келсе, құт келеді."),
    (16.9, 19.5, "Бөрік", "Мен қонақпын. Құтты қайда қоямын?"),
    (19.8, 22.4, "Айбар", "Ол мақал ғой! Сөзбе-сөз емес."),
    (22.4, 25.0, "Айбар", "Жүр, үйретейін."),
    (26.0, 28.5, "Тұман", "Сәлеметсіздер ме. Мен Тұманмын."),
    (28.5, 31.0, "Тұман", "Енді ешкімге ойланудың қажеті жоқ."),
    (32.0, 35.5, "Апа", "Ой, балам... Бұл жақсылыққа емес."),
]


def read(path):
    with wave.open(path) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768


def synth(model, who, text, room, tmp):
    spk, length, pitch, fx = VOICES[who]
    raw = os.path.join(tmp, "raw.wav")
    subprocess.run([sys.executable, "-m", "piper", "-m", model, "-s", str(spk), "--length-scale", str(length), "-f", raw],
                   input=text.encode(), check=True, capture_output=True)
    sr = 22050

    def fx_run(tempo):
        out = os.path.join(tmp, "fx.wav")
        chain = f"asetrate={int(sr * pitch)},aresample={SR},atempo={tempo / pitch:.4f},{fx},silenceremove=start_periods=1:start_threshold=-45dB"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af", chain, "-ac", "1", out], check=True)
        return read(out)

    x = fx_run(1.0)
    need = room - 0.15
    if len(x) / SR > need:                       # сыймаса, сәл жылдамдатамыз (ең көбі 1.35 есе)
        x = fx_run(min(1.35, (len(x) / SR) / need))
    return x


def main():
    model, out = sys.argv[1], sys.argv[2]
    track = np.zeros(int(SR * DUR))
    with tempfile.TemporaryDirectory() as tmp:
        for a, b, who, text in LINES:
            x = synth(model, who, text, b - a, tmp)
            x = x / (np.abs(x).max() + 1e-9) * 0.8
            i = int((a + 0.05) * SR)
            j = min(len(track), i + len(x))
            track[i:j] += x[: j - i]
            print(f"{a:5.1f}-{b:5.1f} {who}: {len(x) / SR:.2f} с")
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(track, -1, 1) * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    main()
