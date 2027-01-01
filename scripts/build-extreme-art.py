"""Tách nền năm ảnh vẽ Cực Cảnh trong raw_sprites/ thành webp ở public/assets/extreme/.

Vành, hai con mắt và chữ "Tử" vẽ trên nền xanh lá; lửa vẽ trên nền đen (độ sáng thành độ trong).
Dấu sao mờ ở góc dưới phải bị xoá. Dùng cho ấn và lớp phủ trong src/components/Extreme.tsx.

Chạy: uv run --with pillow --with numpy python scripts/build-extreme-art.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets/extreme'


def load(name):
    pixels = np.asarray(Image.open(ROOT / f'raw_sprites/cuc_canh_{name}.png').convert('RGB'), dtype=np.float32)
    return pixels.copy()


def erase_mark(alpha):
    height, width = alpha.shape
    alpha[int(height * 0.88):, int(width * 0.89):] = 0


def key_green(name):
    rgb = load(name)
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    spill = green - np.maximum(red, blue)
    alpha = np.clip((150 - spill) / 110, 0, 1)
    green -= np.clip(spill, 0, None)
    erase_mark(alpha)
    return rgb, alpha


def key_black(name):
    rgb = load(name)
    alpha = np.clip((rgb.max(axis=2) - 10) / 80, 0, 1)
    rgb = np.clip(rgb / np.maximum(alpha, 0.25)[..., None], 0, 255)
    erase_mark(alpha)
    return rgb, alpha


def image_of(rgb, alpha):
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')


def centred(image, side):
    """Cắt hình vuông cạnh `side` (phần của bề ngang ảnh) quanh tâm, cho các lớp chồng khít nhau."""
    size = round(image.width * side)
    left, top = (image.width - size) // 2, (image.height - size) // 2
    return image.crop((left, top, left + size, top + size))


def tight(image, square=False):
    left, top, right, bottom = image.getchannel('A').point(lambda a: 255 if a > 96 else 0).getbbox()
    if square:
        half = max(right - left, bottom - top) / 2
        x, y = (left + right) / 2, (top + bottom) / 2
        left, top, right, bottom = round(x - half), round(y - half), round(x + half), round(y + half)
    return image.crop((left, top, right, bottom))


def save(image, name, width):
    image.resize((width, round(width * image.height / image.width)), Image.LANCZOS).save(OUT / f'{name}.webp', quality=90, method=6)
    print(name, width)


OUT.mkdir(parents=True, exist_ok=True)
save(centred(image_of(*key_green('vanh')), 0.91), 'ring', 384)
save(tight(image_of(*key_green('mat_toi')), square=True), 'eye_dim', 256)
save(tight(image_of(*key_green('mat_mo')), square=True), 'eye_open', 256)
save(centred(image_of(*key_black('lua')), 0.88), 'flames', 512)
save(tight(image_of(*key_green('tu'))), 'death', 900)
