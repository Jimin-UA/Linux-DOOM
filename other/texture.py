import os
import math
import random
from PIL import Image, ImageDraw

OUT_DIR = "texture"
SIZE = 64
os.makedirs(OUT_DIR, exist_ok=True)

rng = random.Random(1996)


def clamp_byte(v):
    return max(0, min(255, int(v)))


def make_blood_text_texture(size=64):
    """Кривава текстура для заповнення шрифту в стилі Quake."""
    img = Image.new("RGB", (size, size), (92, 12, 10))
    px = img.load()

    for y in range(size):
        for x in range(size):
            wave = math.sin(x * 0.22 + y * 0.08) * 14 + math.cos(y * 0.31 - x * 0.11) * 10
            grain = rng.randint(-12, 12)
            r = clamp_byte(138 + wave + grain)
            g = clamp_byte(18 + wave * 0.25 + grain * 0.3)
            b = clamp_byte(14 + wave * 0.2 + grain * 0.3)
            px[x, y] = ((r // 8) * 8, (g // 8) * 8, (b // 8) * 8)

    # Безшовні вертикальні патьоки крові
    for _ in range(18):
        dx = rng.randint(0, size - 1)
        start_y = rng.randint(0, size - 1)
        length = rng.randint(14, 42)
        for step in range(length):
            yy = (start_y + step) % size
            xx = (dx + int(math.sin(step * 0.35))) % size
            px[xx, yy] = (clamp_byte(192 - step), 16, 16)
            px[(xx + 1) % size, yy] = (clamp_byte(72 - step // 2), 8, 8)

    # Верхній відблиск для читабельності літер
    for x in range(size):
        for y in range(6):
            r, g, b = px[x, y]
            boost = (6 - y) * 9
            px[x, y] = (clamp_byte(r + boost), clamp_byte(g + boost // 3), clamp_byte(b + boost // 4))

    return img


def make_hell_bg_texture(size=64):
    """Безшовна пекельна кладка з лавовими тріщинами для фону меню."""
    img = Image.new("RGB", (size, size), (24, 10, 10))
    px = img.load()

    for y in range(size):
        for x in range(size):
            n = (
                math.sin(x * 2 * math.pi / size * 2) * 8
                + math.cos(y * 2 * math.pi / size * 2) * 8
                + math.sin((x + y) * 2 * math.pi / size * 3) * 6
            )
            j = rng.randint(-7, 7)
            r = clamp_byte(38 + n + j)
            g = clamp_byte(15 + n * 0.3 + j * 0.4)
            b = clamp_byte(14 + n * 0.25 + j * 0.4)
            px[x, y] = ((r // 4) * 4, (g // 4) * 4, (b // 4) * 4)

    block = 16
    for by in range(0, size, block):
        offset = (block // 2) if ((by // block) % 2 == 1) else 0
        for bx in range(0, size, block):
            x0 = (bx + offset) % size
            y0 = by
            for i in range(block):
                px[(x0 + i) % size, y0] = (64, 24, 20)
                px[(x0 + i) % size, (y0 + block - 1) % size] = (12, 4, 4)
                px[x0, (y0 + i) % size] = (56, 20, 18)
                px[(x0 + block - 1) % size, (y0 + i) % size] = (12, 4, 4)

    cracks = [
        [(0, 15), (12, 15), (16, 19), (16, 31), (32, 31)],
        [(32, 47), (44, 47), (48, 52), (48, 63)],
        [(48, 0), (48, 11), (56, 15), (63, 15)],
    ]
    for path in cracks:
        for i in range(len(path) - 1):
            x1, y1 = path[i]
            x2, y2 = path[i + 1]
            steps = max(abs(x2 - x1), abs(y2 - y1), 1)
            for s in range(steps + 1):
                cx = int(x1 + (x2 - x1) * s / steps) % size
                cy = int(y1 + (y2 - y1) * s / steps) % size
                px[cx, cy] = (184, 44, 16)
                px[(cx + 1) % size, cy] = (112, 20, 12)

    return img


if __name__ == "__main__":
    make_blood_text_texture(SIZE).save(os.path.join(OUT_DIR, "text.png"))
    make_hell_bg_texture(SIZE).save(os.path.join(OUT_DIR, "hell_bg.png"))
    print("Готово! Збережено texture/text.png та texture/hell_bg.png")