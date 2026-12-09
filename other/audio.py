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


def gen_minigame_bgm() -> None:
    """
    8-бітна музична скринька у стилі міні-ігор FNaF 2/3 (~12.8 сек, Am).
    Середньо-високий діапазон (A3 - E5), щоб було чітко чути без сабвуфера.
    """
    bpm = 112
    step_sec = (60.0 / bpm) / 2.0  # восьмі ноти
    step_samples = int(SAMPLE_RATE * step_sec)

    # Мелодія скриньки (MIDI-ноти A4-E5, None = пауза)
    melody = [
        69, 72, 76, 72, 77, 76, 72, None,
        68, 71, 76, 71, 74, 72, 71, None,
        69, 72, 76, 81, 79, 76, 72, None,
        74, 72, 71, 69, 68, None, 64, None,
        69, 72, 76, 72, 77, 76, 72, None,
        68, 71, 76, 71, 74, 72, 71, None,
        72, 74, 76, 77, 76, 74, 72, 71,
        69, None, 64, None, 69, None, None, None,
    ]

    # Акомпанемент (A3 - E4, добре читається на будь-яких динаміках)
    bass = [
        57, None, 64, None, 57, None, 64, None,
        56, None, 64, None, 56, None, 64, None,
        57, None, 64, None, 57, None, 64, None,
        50, None, 57, None, 52, None, 56, None,
        57, None, 64, None, 57, None, 64, None,
        56, None, 64, None, 56, None, 64, None,
        53, None, 60, None, 52, None, 59, None,
        57, None, 52, None, 57, None, None, None,
    ]

    p_mel = 0.0
    p_bass = 0.0
    cur_mel = 0.0
    cur_bass = 0.0
    out = []

    for idx in range(len(melody)):
        if melody[idx] is not None:
            cur_mel = midi_to_hz(melody[idx])
        if bass[idx] is not None:
            cur_bass = midi_to_hz(bass[idx])

        for s in range(step_samples):
            t = s / step_samples

            m_val = 0.0
            if cur_mel > 0:
                p_mel += cur_mel / SAMPLE_RATE
                # Дзвінкий тембр скриньки (основний тон + 2-га гармоніка)
                env_m = math.exp(-t * 4.5)
                tone = math.sin(2.0 * math.pi * p_mel) + 0.35 * math.sin(4.0 * math.pi * p_mel)
                m_val = tone * 0.28 * env_m

            b_val = 0.0
            if cur_bass > 0:
                p_bass += cur_bass / SAMPLE_RATE
                env_b = math.exp(-t * 3.0)
                sq = 1.0 if (p_bass % 1.0) < 0.5 else -1.0
                b_val = sq * 0.14 * env_b

            # Легке 8-бітне квантування
            mix = round((m_val + b_val) * 24.0) / 24.0
            out.append(max(-0.9, min(0.9, mix)))

    save_wav("minigame_bgm.wav", out)


if __name__ == "__main__":
    gen_minigame_bgm()
    print(f"Згенеровано {OUT_DIR}/minigame_bgm.wav")