# Cắt tấm 10 icon Huyền Tinh (lưới 5x2, nền xanh lá hoặc trong suốt) thành public/assets/icons/crystal_<cấp>.webp.
# Lời nhắc vẽ ở .prompt/create-huyen-tinh-icons.md; CrystalIcon dùng ảnh khi HAS_CRYSTAL_ART bật. Dùng lại khâu bỏ mảng vụn của build-gear-icons.py.
"""Cách chạy: uv run --with pillow python scripts/build-crystal-icons.py raw_sprites/crystal_icons.png"""
import importlib.util
import sys
from collections import deque
from pathlib import Path

from PIL import Image

spec = importlib.util.spec_from_file_location('gear_icons', Path(__file__).with_name('build-gear-icons.py'))
gear = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gear)

COLS, ROWS = 5, 2
# Độ "xanh hơn hai kênh kia". Tinh thể ngọc lam cũng ngả xanh, nên chỉ xoá phần nối với mép ảnh (EDGE) hoặc đúng màu nền (PURE).
EDGE, PURE = 45, 120
# Viên cấp 1 chiếm chừng này ô, mỗi cấp to thêm, để cấp cao nhìn hoành tráng hơn mà cấp thấp vẫn đọc được ở cỡ nhỏ.
FIRST, STEP = 0.66, 0.034
WARM = 8


def key_background(image: Image.Image) -> Image.Image:
    """Xoá nền xanh loang từ mép vào và mọi lỗ đúng màu nền; khử ám xanh ở viền."""
    w, h = image.size
    pixels = list(image.getdata())
    excess = [g - max(r, b) for r, g, b, _ in pixels]
    back = bytearray(1 if e >= PURE else 0 for e in excess)
    queue = deque(i for i in range(w * h) if excess[i] >= EDGE and (i < w or i >= w * (h - 1) or i % w in (0, w - 1) or back[i]))
    for i in queue:
        back[i] = 1
    while queue:
        at = queue.popleft()
        x = at % w
        for near in (at - w, at + w, at - 1 if x else -1, at + 1 if x < w - 1 else -1):
            if 0 <= near < w * h and not back[near] and excess[near] >= EDGE:
                back[near] = 1
                queue.append(near)
    # Viền: các điểm cách nền tối đa 2 bước.
    rim = bytearray(back)
    for _ in range(2):
        grown = bytearray(rim)
        for at in range(w * h):
            if rim[at]:
                for near in (at - w, at + w, at - 1, at + 1):
                    if 0 <= near < w * h:
                        grown[near] = 1
        rim = grown
    out = []
    for i, (r, g, b, a) in enumerate(pixels):
        if back[i]:
            out.append((0, 0, 0, 0))
        elif rim[i] and excess[i] > 0:
            out.append((r, max(r, b), b, round(255 * (1 - min(excess[i], EDGE) / EDGE * 0.6))))
        else:
            out.append((r, g, b, a))
    image.putdata(out)
    return image


def main() -> None:
    sheet = Image.open(sys.argv[1]).convert('RGBA')
    if sheet.getchannel('A').getextrema()[0] == 255:
        sheet = key_background(sheet)
    target = Path(__file__).resolve().parent.parent / 'public' / 'assets' / 'icons'
    cw, ch = sheet.width // COLS, sheet.height // ROWS
    for index in range(COLS * ROWS):
        level, x, y = index + 1, index % COLS * cw, index // COLS * ch
        cell = gear.drop_specks(sheet.crop((x, y, x + cw, y + ch)), 0.002)
        item = cell.crop(cell.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())
        # Cấp đỏ, cam, vàng không có màu xanh thật, nên chỗ còn ngả xanh là quầng sáng hoà vào nền: kéo về màu ấm.
        if level >= WARM:
            item.putdata([(r, min(r, g), b, a) for r, g, b, a in item.getdata()])
        side = round(gear.SIZE * (FIRST + STEP * index))
        scale = side / max(item.size)
        item = item.resize((round(item.width * scale), round(item.height * scale)), Image.LANCZOS)
        icon = Image.new('RGBA', (gear.SIZE, gear.SIZE))
        icon.paste(item, ((gear.SIZE - item.width) // 2, (gear.SIZE - item.height) // 2))
        icon.save(target / f'crystal_{level}.webp', quality=92, method=6)
        print(f'crystal_{level}.webp', item.size)
    # Tấm xem trước trên nền sẫm của game, để soát viền.
    if len(sys.argv) > 2:
        preview = Image.new('RGBA', (gear.SIZE * COLS, gear.SIZE * ROWS), (10, 32, 33, 255))
        for index in range(COLS * ROWS):
            preview.alpha_composite(Image.open(target / f'crystal_{index + 1}.webp').convert('RGBA'), (index % COLS * gear.SIZE, index // COLS * gear.SIZE))
        preview.save(sys.argv[2])


if __name__ == '__main__':
    main()
