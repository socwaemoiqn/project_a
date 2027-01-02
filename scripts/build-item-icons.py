"""Cắt các tấm icon vẽ trên nền hồng tím trong raw_sprites/ thành webp ở public/assets/icons/.

`alchemy_icons.png` (5 cột x 2 hàng): bốn linh dược và sáu viên đan. `misc_icons.png` (4 cột): đan phương, ấn Truy nã,
ấn thử thách chưa đạt và đã đạt. `co_duyen_tu_vi_icons.png` (4 cột x 2 hàng, ô cuối trống): năm thẻ Cơ Duyên và hai tu vi. `yeu_hach.png` là một icon riêng. Quầng sáng pha với nền được tính lại độ trong; dấu sao mờ ở góc dưới phải bị xoá.

Chạy: uv run --with pillow --with numpy python scripts/build-item-icons.py [tên tấm...] (không ghi tên thì cắt mọi tấm)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets/icons'
PURPLE = {'material_u_minh', 'pill_chan_nguyen', 'material_yeu_hach', 'loi_dan'}
SHEETS = {
    'alchemy_icons': (5, 2, [
        'material_huyet_sam', 'material_han_tam', 'material_u_minh', 'material_xich_duong', 'pill_hoi_xuan',
        'pill_tinh_tam', 'pill_cuong_sat', 'pill_kim_cang', 'pill_khinh_than', 'pill_chan_nguyen',
    ]),
    'misc_icons': (4, 1, ['recipe_scroll', 'wanted_seal', 'challenge_seal', 'challenge_seal_done']),
    'yeu_hach': (1, 1, ['material_yeu_hach']),
    'co_duyen_tu_vi_icons': (4, 2, ['pha_dich', 'ho_the', 'cong_minh', 'loi_dan', 'kiem_vuc', 'critChance', 'spirit']),
}

# Quầng sáng vàng và ngọc pha nền hồng thành màu hồng, gỡ nền không trả lại được màu gốc: đổi hẳn sắc (độ, 0..360).
GLOW_HUE = {'ho_the': 42, 'kiem_vuc': 135}


def keyed(path):
    rgb = np.asarray(Image.open(path).convert('RGB'), dtype=np.float32)
    background = np.median(rgb[:20, :20].reshape(-1, 3), axis=0)
    magenta = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
    alpha = np.clip((215 - magenta) / 120, 0, 1)
    # Gỡ phần nền đã pha vào viền và quầng sáng.
    colour = (rgb - (1 - alpha[..., None]) * background) / np.maximum(alpha, 0.2)[..., None]
    height, width = alpha.shape
    alpha[int(height * 0.84):, int(width * 0.945):] = 0
    # Ảnh một icon thì dấu sao nằm sâu hơn vào trong.
    if path.stem == 'yeu_hach':
        alpha[int(height * 0.83):, int(width * 0.83):] = 0
    return Image.fromarray(np.dstack([np.clip(colour, 0, 255), alpha * 255]).astype(np.uint8), 'RGBA')


def despill(cell):
    """Viền và quầng sát nền còn ám hồng: hạ kênh nhỏ hơn trong đỏ và lam xuống bằng xanh lá. Vật màu tím thì giữ."""
    data = np.asarray(cell, dtype=np.float32).copy()
    outside = Image.fromarray(((data[..., 3] < 30) * 255).astype(np.uint8))
    edge = np.asarray(outside.filter(ImageFilter.MaxFilter(45))) > 0
    for channel, other in ((0, 2), (2, 0)):
        pink = edge & (data[..., channel] <= data[..., other]) & (data[..., channel] > data[..., 1])
        data[..., channel][pink] = data[..., 1][pink]
    return Image.fromarray(data.astype(np.uint8), 'RGBA')


def reglow(cell, hue):
    """Đưa các điểm sáng ngả hồng (sắc 270..20 độ) về sắc `hue`. Vật tối như móng vuốt thì giữ."""
    hsv = np.asarray(cell.convert('RGB').convert('HSV')).copy()
    pink = ((hsv[..., 0] >= 192) | (hsv[..., 0] <= 14)) & (hsv[..., 2] > 150)
    hsv[..., 0][pink] = round(hue / 360 * 255)
    out = Image.fromarray(hsv, 'HSV').convert('RGB').convert('RGBA')
    out.putalpha(cell.getchannel('A'))
    return out


def trimmed(cell):
    left, top, right, bottom = cell.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()
    side = round(max(right - left, bottom - top) * 1.06)
    square = Image.new('RGBA', (side, side))
    square.paste(cell.crop((left, top, right, bottom)), ((side - (right - left)) // 2, (side - (bottom - top)) // 2))
    return square


for sheet, (columns, rows, names) in SHEETS.items():
    if len(sys.argv) > 1 and sheet not in sys.argv[1:]:
        continue
    image = keyed(ROOT / f'raw_sprites/{sheet}.png')
    width, height = image.width / columns, image.height / rows
    for index, name in enumerate(names):
        column, row = index % columns, index // columns
        cell = image.crop((round(column * width), round(row * height), round((column + 1) * width), round((row + 1) * height)))
        if name not in PURPLE:
            cell = despill(cell)
        if name in GLOW_HUE:
            cell = reglow(cell, GLOW_HUE[name])
        trimmed(cell).resize((256, 256), Image.LANCZOS).save(OUT / f'{name}.webp', quality=92, method=6)
    print(sheet, len(names))
