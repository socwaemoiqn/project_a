"""Tạo hình Bạch phát tạm của Vương Lâm: đổi màu mái tóc trên bảng sprite và hình đứng của Phàm Nhân thành trắng bạc.

Dùng tới khi có ảnh vẽ riêng (lời nhắc ở .prompt/create-bach-phat.md). Đầu ra vào public/assets/characters/vuong_lam_bach_phat/.
Chạy: uv run --with pillow --with numpy --with scipy python scripts/build-white-hair.py
"""
import shutil
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent / "public" / "assets" / "characters"
SOURCE = ROOT / "vuong_lam_pham_nhan"
TARGET = ROOT / "vuong_lam_bach_phat"


def dark_pixels(rgba):
    rgb = rgba[..., :3].astype(int)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return (rgba[..., 3] > 40) & (rgb.max(axis=2) < 112) & (b <= r + 8) & (g <= r + 14)


def hair_mask(rgba):
    """Ô sprite: mái tóc là mảng tối đặc cao nhất đủ lớn; thêm phần tóc gáy ở phía sau đầu (nhân vật quay mặt sang phải)."""
    dark = dark_pixels(rgba)
    labels, count = ndimage.label(ndimage.binary_opening(dark, structure=np.ones((5, 5))))
    blobs = [(ys.mean(), index) for index in range(1, count + 1) for ys in [np.nonzero(labels == index)[0]] if len(ys) > 200]
    if not blobs:
        return np.zeros_like(dark)
    main = labels == min(blobs)[1]
    ys, xs = np.nonzero(main)
    width, height = xs.max() - xs.min(), ys.max() - ys.min()
    nape = np.zeros_like(dark)
    nape[ys.min() : ys.max() + int(height * 0.6), max(0, xs.min() - 3) : xs.min() + int(width * 0.4)] = True
    return ndimage.binary_dilation(main, iterations=4, mask=dark) | (nape & dark)


def figure_mask(rgba):
    """Hình đứng: mọi nét tối trong khung đầu, trừ mảng mặt (mắt, mày, miệng). Số đo theo hình gốc rộng 669, cao 1200."""
    height, width = rgba.shape[:2]
    sx, sy = width / 669, height / 1200
    head = np.zeros((height, width), dtype=bool)
    head[0 : int(318 * sy), int(165 * sx) : int(500 * sx)] = True
    ys, xs = np.mgrid[0:height, 0:width]
    # Hai mắt kèm mày, và miệng: (tâm x, tâm y, bán kính x, bán kính y).
    for cx, cy, rx, ry in ((292, 182, 40, 27), (379, 182, 40, 27), (335, 262, 30, 12)):
        head &= ((xs / sx - cx) / rx) ** 2 + ((ys / sy - cy) / ry) ** 2 > 1
    return head & dark_pixels(rgba)


def whiten(rgba, mask):
    lum = rgba[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])
    value = np.clip(70 + lum * 2.1, 0, 248)
    silver = np.stack([value * 0.96, value * 0.98, np.clip(value * 1.04, 0, 255)], axis=-1)
    out = rgba.copy()
    out[..., :3][mask] = silver[mask].astype(np.uint8)
    return out


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    sheet = np.array(Image.open(SOURCE / "spritesheet.png").convert("RGBA"))
    for y in range(0, sheet.shape[0], 256):
        for x in range(0, sheet.shape[1], 256):
            cell = sheet[y : y + 256, x : x + 256]
            if (cell[..., 3] > 40).sum() < 500:
                continue
            sheet[y : y + 256, x : x + 256] = whiten(cell, hair_mask(cell))
    Image.fromarray(sheet).save(TARGET / "spritesheet.png", optimize=True)
    shutil.copyfile(SOURCE / "spritesheet.json", TARGET / "spritesheet.json")

    figure = np.array(Image.open(SOURCE / "figure.webp").convert("RGBA"))
    Image.fromarray(whiten(figure, figure_mask(figure))).save(TARGET / "figure.webp", quality=92)
    print("xong", TARGET)


if __name__ == "__main__":
    main()
