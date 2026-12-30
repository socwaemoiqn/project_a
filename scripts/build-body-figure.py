# Tách nền xanh lá của ảnh thân người (trang Thể Tu) và xuất ra public/assets/ui/body/figure.webp.
# Khung cắt cố định 600x1170 quanh trục giữa x=416 của ảnh gốc 832x1248, vì chỗ các huyệt trong src/data/bodyTree.json tính theo khung này.
# Chạy: python scripts/build-body-figure.py <ảnh gốc>
import sys
from pathlib import Path

from PIL import Image

BOX = (116, 50, 716, 1220)

image = Image.open(sys.argv[1]).convert('RGB')
if image.size != (832, 1248):
    image = image.resize((832, 1248), Image.LANCZOS)
def cut(pixel):
    r, g, b = pixel
    edge = max(r, b)
    alpha = min(max((120 - (g - edge)) / (120 - 45), 0), 1)
    # Khử ám xanh ở mép: xanh lá không được vượt quá mức ngọc nhạt của thân.
    return r, min(g, edge + 30), b, round(alpha * 255)


crop = image.crop(BOX)
# Ngôi sao watermark nằm góc dưới phải của ảnh gốc, ngoài thân người: xoá cả ô đó.
crop.paste((0, 255, 0), (560 - BOX[0] + 100, 1090 - BOX[1], crop.width, 1170 - BOX[1] + 30))
out = Image.new('RGBA', crop.size)
out.putdata([cut(pixel) for pixel in crop.getdata()])
target = Path(__file__).resolve().parent.parent / 'public/assets/ui/body/figure.webp'
target.parent.mkdir(parents=True, exist_ok=True)
out.save(target, quality=90)
print(target, target.stat().st_size)
