# Cắt tấm 10 icon Huyền Tinh (lưới 5x2, nền xanh lá hoặc trong suốt) thành public/assets/icons/crystal_<cấp>.webp.
# Lời nhắc vẽ ở .prompt/create-huyen-tinh-icons.md; CrystalIcon dùng ảnh khi HAS_CRYSTAL_ART bật. Dùng lại khâu xoá nền của build-gear-icons.py.
"""Cách chạy: py scripts/build-crystal-icons.py raw_sprites/crystal_icons.png"""
import importlib.util
import sys
from pathlib import Path

from PIL import Image

spec = importlib.util.spec_from_file_location('gear_icons', Path(__file__).with_name('build-gear-icons.py'))
gear = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gear)

COLS, ROWS = 5, 2


def main() -> None:
    sheet = Image.open(sys.argv[1]).convert('RGBA')
    if sheet.getchannel('A').getextrema()[0] == 255:
        sheet = gear.key_green(sheet)
    target = Path(__file__).resolve().parent.parent / 'public' / 'assets' / 'icons'
    cw, ch = sheet.width // COLS, sheet.height // ROWS
    cells = [sheet.crop((i % COLS * cw, i // COLS * ch, i % COLS * cw + cw, i // COLS * ch + ch)) for i in range(COLS * ROWS)]
    # Giữ nguyên tỉ lệ giữa các viên (cấp cao to hơn), chỉ thu cả ô về cỡ icon.
    for level, cell in enumerate(cells, 1):
        cell.thumbnail((gear.SIZE, gear.SIZE), Image.LANCZOS)
        icon = Image.new('RGBA', (gear.SIZE, gear.SIZE))
        icon.paste(cell, ((gear.SIZE - cell.width) // 2, (gear.SIZE - cell.height) // 2))
        icon.save(target / f'crystal_{level}.webp', quality=92, method=6)
        print(f'crystal_{level}.webp')


if __name__ == '__main__':
    main()
