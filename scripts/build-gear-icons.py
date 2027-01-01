# Cắt tấm icon trang bị nền xanh lá thành 12 file webp trong public/assets/icons/ (gear_<bộ>_<loại>.webp).
# Nhận tấm lưới 4x3 hoặc 6x2, thứ tự ô theo bộ rồi theo loại (xem .prompt/create-gear-icons.md). Dùng bởi GearIcon.
"""Cách chạy: uv run --with pillow python scripts/build-gear-icons.py raw_sprites/gear_sheet.png [4x3|6x2] [bộ1,bộ2] (bỏ trống là fire,water)"""
import sys
from collections import deque
from pathlib import Path

from PIL import Image

SETS = ('fire', 'water')
SLOTS = ('sword', 'bracer', 'crown', 'robe', 'boots', 'pendant')
SIZE, FILL = 256, 0.92
# Độ "xanh hơn hai kênh kia": dưới LOW giữ nguyên, trên HIGH là nền (gồm cả sao watermark xanh nhạt).
LOW, HIGH = 30, 80


def key_green(image: Image.Image) -> Image.Image:
    """Xoá nền xanh ở mọi chỗ (cả lỗ bên trong vật), mép mềm và khử ám xanh."""
    out = []
    for r, g, b, _ in image.getdata():
        base = max(r, b)
        excess = g - base
        if excess >= HIGH:
            out.append((0, 0, 0, 0))
        elif excess > 0:
            alpha = 255 if excess <= LOW else round(255 * (HIGH - excess) / (HIGH - LOW))
            out.append((r, base, b, alpha))
        else:
            out.append((r, g, b, 255))
    image.putdata(out)
    return image


def drop_specks(cell: Image.Image, share: float = 0.02) -> Image.Image:
    """Bỏ mảng rời quá nhỏ so với mảng lớn nhất (bụi nền, mẩu vật ở ô bên)."""
    w, h = cell.size
    alpha = cell.getchannel('A').tobytes()
    seen = bytearray(w * h)
    parts = []
    for start in range(w * h):
        if seen[start] or alpha[start] < 40:
            continue
        seen[start] = 1
        queue, part = deque([start]), []
        while queue:
            at = queue.popleft()
            part.append(at)
            x = at % w
            for near in (at - w, at + w, at - 1 if x else -1, at + 1 if x < w - 1 else -1):
                if 0 <= near < w * h and not seen[near] and alpha[near] >= 40:
                    seen[near] = 1
                    queue.append(near)
        parts.append(part)
    biggest = max(map(len, parts))
    pixels = cell.load()
    for part in parts:
        if len(part) < biggest * share:
            for at in part:
                pixels[at % w, at // w] = (0, 0, 0, 0)
    return cell


def main() -> None:
    source = Path(sys.argv[1])
    cols, rows = map(int, (sys.argv[2] if len(sys.argv) > 2 else '4x3').split('x'))
    sets = sys.argv[3].split(',') if len(sys.argv) > 3 else SETS
    sheet = key_green(Image.open(source).convert('RGBA'))
    target = Path(__file__).resolve().parent.parent / 'public' / 'assets' / 'icons'
    cw, ch = sheet.width // cols, sheet.height // rows
    for index, (set_id, slot) in enumerate((s, t) for s in sets for t in SLOTS):
        x, y = index % cols * cw, index // cols * ch
        cell = drop_specks(sheet.crop((x, y, x + cw, y + ch)))
        box = cell.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()
        item = cell.crop(box)
        item.thumbnail((round(SIZE * FILL),) * 2, Image.LANCZOS)
        icon = Image.new('RGBA', (SIZE, SIZE))
        icon.paste(item, ((SIZE - item.width) // 2, (SIZE - item.height) // 2))
        icon.save(target / f'gear_{set_id}_{slot}.webp', quality=92, method=6)
        print(f'gear_{set_id}_{slot}.webp', box, (cw, ch))


if __name__ == '__main__':
    main()
