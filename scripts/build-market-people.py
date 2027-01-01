# Xử lý ảnh người qua lại và người bán hàng của Phường thị: tách nền xanh lá, cắt một hàng ảnh thành các khung
# cùng cỡ, căn theo bàn chân và đầu, ghi public/assets/npcs/<mã>.webp (các khung nằm ngang). Dùng bởi MarketPeople;
# số khung khai báo ở WALKERS và VENDORS trong src/data/market.ts, lời nhắc vẽ ở .prompt/create-nguoi-phuong-thi.md.
"""Cách chạy: uv run --with pillow --with numpy python scripts/build-market-people.py <mã> <ảnh> <số khung>"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HEIGHT, PAD = 384, 4
# Độ "xanh hơn hai kênh kia": dưới LOW giữ nguyên, trên HIGH là nền.
LOW, HIGH = 30, 80
# Góc dưới phải có dấu sao mờ của công cụ tạo ảnh (phần của bề ngang và chiều cao), không có hình người ở đó.
MARK = (0.11, 0.13)


def key_green(image: Image.Image) -> np.ndarray:
    pixels = np.array(image.convert('RGB'), dtype=np.int32)
    base = np.maximum(pixels[..., 0], pixels[..., 2])
    excess = pixels[..., 1] - base
    alpha = np.clip((HIGH - excess) * 255 // (HIGH - LOW), 0, 255)
    height, width = alpha.shape
    alpha[int(height * (1 - MARK[1])):, int(width * (1 - MARK[0])):] = 0
    # Chỉ khử ám xanh ở viền, để màu ngọc trên người không bị ngả.
    clear = Image.fromarray(((alpha < 255) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
    edge = (np.array(clear) > 0) & (excess > 0)
    pixels[..., 1][edge] = base[edge]
    return np.dstack([pixels, alpha]).astype(np.uint8)


def split(rgba: np.ndarray, count: int) -> list[np.ndarray]:
    """Cắt ở cột trống nhất quanh mỗi mốc chia đều, rồi cắt sát từng người."""
    solid = rgba[..., 3] > 127
    columns = solid.sum(axis=0)
    width = rgba.shape[1]
    reach = width // (count * 4)
    cuts = [0]
    for index in range(1, count):
        middle = width * index // count
        window = columns[middle - reach:middle + reach]
        empty = np.flatnonzero(window == window.min())
        if window.min() > 0:
            raise SystemExit(f'Frames {index} and {index + 1} overlap')
        cuts.append(middle - reach + int(empty[len(empty) // 2]))
    cuts.append(width)
    frames = []
    for left, right in zip(cuts, cuts[1:]):
        part = rgba[:, left:right]
        rows, cols = np.nonzero(part[..., 3] > 127)
        frames.append(part[rows.min():rows.max() + 1, cols.min():cols.max() + 1])
    return frames


def main() -> None:
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    name, source, count = sys.argv[1], sys.argv[2], int(sys.argv[3])
    frames = split(key_green(Image.open(source)), count)
    # Trục ngang của mỗi khung là tâm cái đầu: nó đứng yên khi chân tay và đồ mang theo đung đưa.
    anchors = [np.nonzero(f[:int(f.shape[0] * 0.35), :, 3] > 127)[1].mean() for f in frames]
    tall = max(f.shape[0] for f in frames)
    half = max(max(a, f.shape[1] - a) for f, a in zip(frames, anchors))
    scale = (HEIGHT - PAD) / tall
    cell = int(half * 2 * scale) + PAD * 2
    sheet = Image.new('RGBa', (cell * count, HEIGHT))
    for index, (frame, anchor) in enumerate(zip(frames, anchors)):
        size = (round(frame.shape[1] * scale), round(frame.shape[0] * scale))
        # Thu nhỏ trên màu đã nhân alpha, để không viền bằng màu nền.
        small = Image.fromarray(frame, 'RGBA').convert('RGBa').resize(size, Image.LANCZOS)
        sheet.paste(small, (index * cell + round(cell / 2 - anchor * scale), HEIGHT - size[1]))
    target = Path(__file__).resolve().parent.parent / 'public' / 'assets' / 'npcs' / f'{name}.webp'
    sheet.convert('RGBA').save(target, 'WEBP', quality=88, method=6)
    print(f'{target.name}: {sheet.width}x{sheet.height}, {target.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
