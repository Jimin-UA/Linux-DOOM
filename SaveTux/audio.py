import math
import os
import struct
import wave

OUT_DIR = "audio"
SAMPLE_RATE = 22050
os.makedirs(OUT_DIR, exist_ok=True)


def save_wav(filename: str, samples: list[float], sample_rate: int = SAMPLE_RATE) -> None:
    path = os.path.join(OUT_DIR, filename)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)

        frames = bytearray()
        for s in samples:
            clamped = max(-1.0, min(1.0, s))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wf.writeframes(frames)


def midi_to_hz(m: int) -> float:
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


class OnePoleLPF:
    def __init__(self, cutoff_hz: float, sr: int = SAMPLE_RATE):
        self.y = 0.0
        rc = 1.0 / (2.0 * math.pi * max(20.0, cutoff_hz))
        dt = 1.0 / sr
        self.alpha = dt / (rc + dt)

    def process(self, x: float) -> float:
        self.y += self.alpha * (x - self.y)
        return self.y


def gen_menu_hell() -> None:
    """
    Похмура пекельна петля у стилі Quake (~14 сек, 68 BPM):
    тритоновий суббас, низький індастріал-дрон та рідкісні металеві удари.
    """
    bpm = 68
    beat_sec = 60.0 / bpm
    bars = 4
    beats_per_bar = 4
    total_beats = bars * beats_per_bar
    beat_samples = int(SAMPLE_RATE * beat_sec)

    # Темні прогресії з тритонами (C -> F# -> Eb -> A)
    roots = [36, 42, 39, 33]
    lpf = OnePoleLPF(420)

    p_sub = 0.0
    p_saw1 = 0.0
    p_saw2 = 0.0
    out = []

    for b in range(total_beats):
        bar = b // beats_per_bar
        root = roots[bar]
        f_sub = midi_to_hz(root - 12)
        f_1 = midi_to_hz(root)
        f_2 = midi_to_hz(root + 6)  # тритон

        # Металевий індастріал-удар на 1-шу і 3-тю долю кожного 2-го такту
        has_clang = (bar % 2 == 1) and (b % 4 in (0, 2))

        for s in range(beat_samples):
            t = s / beat_samples
            pulse = 0.65 + 0.35 * math.sin(2.0 * math.pi * (b * beat_sec + s / SAMPLE_RATE) * 0.25)

            p_sub += f_sub / SAMPLE_RATE
            p_saw1 += f_1 / SAMPLE_RATE
            p_saw2 += f_2 / SAMPLE_RATE

            ph1 = p_saw1 % 1.0
            ph2 = p_saw2 % 1.0
            saw1 = 2.0 * ph1 - 1.0
            saw2 = 2.0 * ph2 - 1.0

            sub = 0.32 * math.sin(2.0 * math.pi * p_sub)
            drone = 0.16 * saw1 + 0.12 * saw2

            clang = 0.0
            if has_clang:
                c_env = math.exp(-t * 9.5)
                fm = math.sin(2.0 * math.pi * (f_2 * 3.0) * (s / SAMPLE_RATE))
                clang = 0.34 * math.sin(2.0 * math.pi * (f_2 * 2.0 + fm * 45.0) * (s / SAMPLE_RATE)) * c_env

            filtered = lpf.process(drone + clang) * pulse
            sample = math.tanh((sub + filtered) * 1.35) * 0.85
            out.append(sample)

    save_wav("menu_hell.wav", out)


if __name__ == "__main__":
    gen_menu_hell()
    print(f"Згенеровано {OUT_DIR}/menu_hell.wav")