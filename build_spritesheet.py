"""Xóa nền và căn đều ảnh nhân vật 4x4, xuất spritesheet.png + spritesheet.json cho game.

    py build_spritesheet.py duong/dan/kiem_khach.png

Kết quả nằm ở public/assets/characters/<tên ảnh gốc>/, nên mỗi ảnh có thư mục riêng và không đè lên nhau.
Chạy lại cùng một ảnh thì cập nhật đúng thư mục của ảnh đó. Quy trình đầy đủ: .claude/skills/add-sprite-character.
"""
import argparse
import json
import re
import unicodedata
from collections import deque
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

CHARACTERS_DIR = Path(__file__).resolve().parent / "public" / "assets" / "characters"
FRAME_NAMES = [
    "idle_0", "idle_1", "block", "hit",
    "move_0", "move_1", "move_2", "move_3",
    "attack_0", "attack_1", "attack_2", "attack_3",
    "cast_0", "cast_1", "extra", "empty",
]
PATCH_REPORT_AREA = 100  # Mảng trắng nhỏ hơn mức này (pixel ảnh gốc) hầu như không thấy trong game
REQUIRED_FRAMES = 14  # Hai ô cuối không dùng trong game

# Tỉ lệ viền tối tối thiểu để coi một mảng trắng bị bao kín là nền. Đo trên sheet.png:
# khe nền từ 0.51 trở lên, mắt và răng tối đa 0.48, vệt sáng trên lưỡi kiếm tối đa 0.36.
HOLE_MIN_DARK_RATIO = 0.5
HOLE_DARK_LUMA = 120
HOLE_RING_RADIUS = 2
# Nhận diện khe nền luôn dùng ngưỡng chặt này: với --threshold thấp hơn, lòng trắng mắt lan rộng ra
# và trông giống khe nền; cao hơn, khe lớn bị vỡ vụn thành nhiều đốm nhỏ.
HOLE_CORE_THRESHOLD = 235


def remove_enclosed_white(px, w: int, h: int, is_bg, min_area: int) -> None:
    """Xóa mảng nền trắng bị nhân vật bao kín (khe tay, quai khiên), nơi loang từ viền không tới được.

    Khe nền được bao bởi nét mực tối, còn vệt sáng trên kiếm nằm giữa vùng xám sáng; mắt và răng thì nhỏ
    và ít nét tối hơn. Vì vậy chỉ xóa mảng vừa đủ lớn vừa có viền đủ tối.
    """
    def is_core(x: int, y: int) -> bool:
        r, g, b, a = px[x, y]
        return a > 0 and min(r, g, b) >= HOLE_CORE_THRESHOLD and max(r, g, b) - min(r, g, b) <= 35

    seen = [[False] * w for _ in range(h)]
    for sy in range(h):
        for sx in range(w):
            if seen[sy][sx] or not is_core(sx, sy):
                continue
            seen[sy][sx] = True
            region = [(sx, sy)]
            for cx, cy in region:  # Danh sách dài thêm trong lúc duyệt, dùng như hàng đợi BFS
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx]:
                        if is_core(nx, ny):
                            seen[ny][nx] = True
                            region.append((nx, ny))
            if len(region) < min_area:
                continue

            inside = set(region)
            offsets = range(-HOLE_RING_RADIUS, HOLE_RING_RADIUS + 1)
            ring = {(x + dx, y + dy) for x, y in region for dx in offsets for dy in offsets} - inside
            lumas = [sum(px[x, y][:3]) / 3 for x, y in ring if 0 <= x < w and 0 <= y < h and px[x, y][3] > 0]
            if lumas and sum(luma < HOLE_DARK_LUMA for luma in lumas) / len(lumas) >= HOLE_MIN_DARK_RATIO:
                # Loang tiếp theo --threshold để xóa luôn phần rìa xám nhạt của khe
                for cx, cy in region:
                    r, g, b, _ = px[cx, cy]
                    px[cx, cy] = (r, g, b, 0)
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in inside:
                            if px[nx, ny][3] > 0 and is_bg(*px[nx, ny]):
                                inside.add((nx, ny))
                                region.append((nx, ny))


def remove_white_bg_floodfill(img: Image.Image, threshold: int = 235, hole_min_area: int = 22) -> Image.Image:
    """Xóa nền trắng: loang từ 4 cạnh viền, rồi xóa các khe nền bị bao kín (giữ mắt, răng, ánh kiếm)."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    visited = [[False] * w for _ in range(h)]
    q = deque()

    def is_bg(r: int, g: int, b: int, a: int) -> bool:
        if a < 20:
            return True
        return r >= threshold and g >= threshold and b >= threshold and (max(r, g, b) - min(r, g, b) <= 35)

    for x in range(w):
        for y in (0, h - 1):
            if is_bg(*px[x, y]):
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x] and is_bg(*px[x, y]):
                visited[y][x] = True
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        r, g, b, _ = px[cx, cy]
        px[cx, cy] = (r, g, b, 0)
        for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                if is_bg(*px[nx, ny]):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    if hole_min_area > 0:
        remove_enclosed_white(px, w, h, is_bg, hole_min_area)

    # Làm mềm nhẹ viền trắng còn sót sát mép ngoài
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a > 0 and r > 215 and g > 215 and b > 215:
                if any(px[nx, ny][3] == 0 for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                    px[x, y] = (r, g, b, int(a * 0.35))

    return rgba


def slice_grid(path: Path, cols: int, rows: int, threshold: int, hole_min_area: int) -> list[Image.Image | None]:
    img = Image.open(path)
    w, h = img.size
    cw, ch = w / cols, h / rows
    cells = []
    for r in range(rows):
        for c in range(cols):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            cell = remove_white_bg_floodfill(img.crop(box), threshold=threshold, hole_min_area=hole_min_area)
            bbox = cell.getbbox()
            if bbox is None or (bbox[2] - bbox[0] < 8 and bbox[3] - bbox[1] < 8):
                cells.append(None)
            else:
                cells.append(cell.crop(bbox))
    return cells


def clear_hole(frame: Image.Image, x: int, y: int, threshold: int, edge_threshold: int) -> int:
    """Xóa mảng trắng quanh một điểm do người dùng chỉ ra. Trả về số pixel đã xóa."""
    px = frame.load()

    def is_white(cx: int, cy: int) -> bool:
        if not (0 <= cx < frame.width and 0 <= cy < frame.height):
            return False
        r, g, b, a = px[cx, cy]
        return a > 0 and min(r, g, b) >= threshold

    # Điểm chỉ trên ảnh kiểm tra đã thu nhỏ nên có thể lệch vài pixel: bắt đầu từ pixel trắng gần nhất.
    near = [(dx * dx + dy * dy, x + dx, y + dy) for dx in range(-6, 7) for dy in range(-6, 7) if is_white(x + dx, y + dy)]
    if not near:
        return 0
    _, sx, sy = min(near)
    region = [(sx, sy)]
    seen = {(sx, sy)}
    for cx, cy in region:
        for point in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if point not in seen and is_white(*point):
                seen.add(point)
                region.append(point)
    # Gọt viền xám nhạt do khử răng cưa, chỉ sâu vài pixel để không ăn vào hình
    edge = region
    for _ in range(HOLE_RING_RADIUS):
        edge = [(nx, ny) for cx, cy in edge for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1))
                if (nx, ny) not in seen and 0 <= nx < frame.width and 0 <= ny < frame.height
                and px[nx, ny][3] > 0 and min(px[nx, ny][:3]) >= edge_threshold]
        seen.update(edge)
    for cx, cy in seen:
        px[cx, cy] = (*px[cx, cy][:3], 0)
    return len(seen)


def find_white_patches(frame: Image.Image, threshold: int, min_area: int) -> list[tuple[int, int, int]]:
    """Tìm mảng trắng thuần còn lại: (diện tích, x, y), lớn trước. Có thể là nền sót hoặc là vải, tóc trắng."""
    r, g, b, a = frame.split()
    white = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda v: 255 if v >= threshold else 0)
    white = ImageChops.multiply(white, a.point(lambda v: 255 if v > 0 else 0))
    left = {(i % frame.width, i // frame.width) for i, v in enumerate(white.tobytes()) if v}
    patches = []
    while left:
        region = [left.pop()]
        for cx, cy in region:
            for point in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                if point in left:
                    left.remove(point)
                    region.append(point)
        if len(region) >= min_area:
            mx = sum(x for x, _ in region) / len(region)
            my = sum(y for _, y in region) / len(region)
            x, y = min(region, key=lambda q: (q[0] - mx) ** 2 + (q[1] - my) ** 2)
            patches.append((len(region), x, y))
    return sorted(patches, reverse=True)


def parse_hole(text: str) -> tuple[int, int, int]:
    try:
        frame, x, y = (int(part) for part in text.split(","))
    except ValueError:
        raise argparse.ArgumentTypeError("phai co dang FRAME,X,Y, vi du 4,112,130")
    if not 0 <= frame < 16:
        raise argparse.ArgumentTypeError("FRAME phai tu 0 den 15")
    return frame, x, y


def slugify(name: str) -> str:
    """Đổi tên file thành tên thư mục an toàn cho URL: 'Kiếm Khách (2)' -> 'kiem_khach_2'."""
    ascii_name = unicodedata.normalize("NFKD", name.replace("đ", "d").replace("Đ", "D")).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", ascii_name.lower()).strip("_")


def ensure_same_source(meta_path: Path, source: str, name: str) -> None:
    """Dừng lại nếu thư mục đích đang chứa kết quả của một ảnh gốc khác."""
    if not meta_path.exists():
        return
    previous = json.loads(meta_path.read_text(encoding="utf-8")).get("source")
    if previous != source:
        raise SystemExit(f"Thu muc '{name}' dang chua ket qua cua '{previous}', khong phai '{source}'. "
                         "Dung --name de dat ten khac, hoac --force de ghi de.")


def save_preview(sheet: Image.Image, frame_size: int, path: Path, patches: list[tuple[int, int, int, int]]) -> None:
    """Đặt sheet lên nền đậm kèm số frame, để dễ thấy mảng trắng còn sót và frame sai thứ tự.

    Chấm đỏ là các mảng trắng thuần còn lại. Ảnh được phóng to gấp đôi.
    """
    frame_size *= 2
    preview = Image.new("RGBA", (frame_size * 4, frame_size * 4), (150, 40, 130, 255))
    preview.alpha_composite(sheet.resize(preview.size, Image.Resampling.NEAREST))
    draw = ImageDraw.Draw(preview)
    for idx, frame_name in enumerate(FRAME_NAMES):
        x, y = idx % 4 * frame_size, idx // 4 * frame_size
        draw.rectangle((x, y, x + frame_size - 1, y + frame_size - 1), outline=(255, 255, 255, 255))
        draw.text((x + 6, y + 4), f"{idx} {frame_name}", fill=(255, 255, 0, 255))
    for idx, x, y, _ in patches:
        cx, cy = idx % 4 * frame_size + x * 2, idx // 4 * frame_size + y * 2
        draw.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=(255, 0, 0, 255))
    path.parent.mkdir(parents=True, exist_ok=True)
    preview.convert("RGB").save(path)


def main():
    parser = argparse.ArgumentParser(description="Clean & align AI sprite sheets into a uniform 4x4 PNG + JSON.")
    parser.add_argument("source", type=Path,
                        help="Ảnh 4x4; với --mode strips là thư mục chứa move.png, attack.png, actions.png")
    parser.add_argument("--mode", choices=["single", "strips"], default="single",
                        help="'single' = 1 ảnh 4x4 (mặc định) | 'strips' = 3 file move, attack, actions")
    parser.add_argument("--name", help="Tên thư mục xuất. Mặc định lấy theo tên ảnh (hoặc thư mục) gốc")
    parser.add_argument("--out-dir", type=Path, default=CHARACTERS_DIR, help="Thư mục cha chứa mọi nhân vật")
    parser.add_argument("--force", action="store_true", help="Cho phép ghi đè kết quả của một ảnh gốc khác")
    parser.add_argument("--preview", type=Path, help="Lưu thêm ảnh kiểm tra trên nền đậm, có đánh số frame")
    parser.add_argument("--frame-size", type=int, default=256, help="Kích thước mỗi ô vuông (mặc định 256)")
    parser.add_argument("--padding", type=int, default=12, help="Khoảng đệm an toàn quanh ô")
    parser.add_argument("--threshold", type=int, default=235, help="Ngưỡng xóa nền trắng (220-245)")
    parser.add_argument("--hole-min-area", type=int, default=22,
                        help="Diện tích tối thiểu (pixel ảnh gốc) của mảng trắng bị bao kín cần xóa; 0 = tắt")
    parser.add_argument("--clear", type=parse_hole, action="append", default=[], metavar="FRAME,X,Y",
                        help="Xóa thêm mảng trắng tại điểm này; X,Y là pixel trong ô 256x256, lấy từ danh sách script in ra. Dùng được nhiều lần")
    parser.add_argument("--clear-threshold", type=int, default=250,
                        help="Ngưỡng trắng cho --clear. Cao để không lan sang áo trắng")
    args = parser.parse_args()

    source: Path = args.source.resolve()
    if not source.exists():
        raise SystemExit(f"Khong tim thay: {source}")
    name = slugify(args.name or (source.stem if args.mode == "single" else source.name))
    if not name:
        raise SystemExit("Khong tao duoc ten thu muc tu ten anh goc. Dung --name de dat ten.")
    out_dir = args.out_dir / name
    meta_path = out_dir / "spritesheet.json"
    if not args.force:
        ensure_same_source(meta_path, source.name, name)

    # Chuẩn hóa tất cả về lưới 4x4 (16 ô)
    # Row 0: idle_0, idle_1, block_0, hit_0
    # Row 1: move_0, move_1, move_2, move_3
    # Row 2: attack_0, attack_1, attack_2, attack_3
    # Row 3: cast_0, cast_1, extra_0, empty
    grid_frames: list[Image.Image | None] = [None] * 16

    if args.mode == "single":
        cells = slice_grid(source, cols=4, rows=4, threshold=args.threshold,
                           hole_min_area=args.hole_min_area)
        for i in range(min(16, len(cells))):
            grid_frames[i] = cells[i]
    else:
        move_cells = slice_grid(source / "move.png", cols=4, rows=1, threshold=args.threshold,
                                hole_min_area=args.hole_min_area)
        attack_cells = slice_grid(source / "attack.png", cols=4, rows=1, threshold=args.threshold,
                                  hole_min_area=args.hole_min_area)
        action_cells = slice_grid(source / "actions.png", cols=3, rows=2, threshold=args.threshold,
                                  hole_min_area=args.hole_min_area)

        # Row 0: Idle (0,1), Block (2), Hit (3)
        grid_frames[0] = action_cells[0]
        grid_frames[1] = action_cells[1]
        grid_frames[2] = action_cells[2]
        grid_frames[3] = action_cells[3]
        # Row 1: Move
        for i in range(4):
            grid_frames[4 + i] = move_cells[i]
        # Row 2: Attack
        for i in range(4):
            grid_frames[8 + i] = attack_cells[i]
        # Row 3: Cast Skill (12, 13)
        grid_frames[12] = action_cells[4]
        grid_frames[13] = action_cells[5]

    valid = [f for f in grid_frames if f is not None]
    if not valid:
        raise RuntimeError("Không tìm thấy frame nhân vật nào! Kiểm tra lại đường dẫn ảnh đầu vào.")

    missing = [FRAME_NAMES[i] for i in range(REQUIRED_FRAMES) if grid_frames[i] is None]
    if missing:
        raise SystemExit(f"Thieu frame: {', '.join(missing)}. Anh phai la luoi 4x4 dung thu tu.")

    max_w = max(f.width for f in valid)
    max_h = max(f.height for f in valid)
    usable = args.frame_size - args.padding * 2
    scale = usable / max(max_w, max_h)

    for idx, x, y in args.clear:
        frame = grid_frames[idx]
        if frame is None:
            continue
        left = (args.frame_size - max(1, round(frame.width * scale))) // 2
        top = args.frame_size - args.padding - max(1, round(frame.height * scale))
        count = clear_hole(frame, round((x - left) / scale), round((y - top) / scale), args.clear_threshold, args.threshold)
        print(f"--clear {idx},{x},{y}: xoa {count} pixel" + ("" if count else " (khong co mang trang o day)"))

    patches = []
    for idx, frame in enumerate(grid_frames[:REQUIRED_FRAMES]):
        left = (args.frame_size - max(1, round(frame.width * scale))) // 2
        top = args.frame_size - args.padding - max(1, round(frame.height * scale))
        for area, x, y in find_white_patches(frame, args.clear_threshold, PATCH_REPORT_AREA):
            patches.append((idx, round(left + x * scale), round(top + y * scale), area))
    if patches:
        print("Mang trang con lai, xem anh kiem tra roi them --clear cho mang nao la nen:")
        for idx, x, y, area in patches:
            print(f"  --clear {idx},{x},{y}   ({FRAME_NAMES[idx]}, {area} pixel)")

    sheet = Image.new("RGBA", (args.frame_size * 4, args.frame_size * 4), (0, 0, 0, 0))
    for idx, frame in enumerate(grid_frames):
        if frame is None:
            continue
        nw = max(1, round(frame.width * scale))
        nh = max(1, round(frame.height * scale))
        resized = frame.resize((nw, nh), Image.Resampling.LANCZOS)

        col, row = idx % 4, idx // 4
        ox = col * args.frame_size + (args.frame_size - nw) // 2
        oy = row * args.frame_size + (args.frame_size - args.padding - nh)  # Căn chuẩn gót chân chạm cùng đáy!
        sheet.paste(resized, (ox, oy), resized)

    out_dir.mkdir(parents=True, exist_ok=True)
    sheet_path = out_dir / "spritesheet.png"
    sheet.save(sheet_path)

    meta = {
        "image": "spritesheet.png",
        "source": source.name,
        # Tùy chọn đã dùng, để lần sau tạo lại đúng kết quả này
        "build": {
            "threshold": args.threshold,
            "holeMinArea": args.hole_min_area,
            "clear": [",".join(map(str, hole)) for hole in args.clear],
            "clearThreshold": args.clear_threshold,
        },
        "cols": 4,
        "rows": 4,
        "frameWidth": args.frame_size,
        "frameHeight": args.frame_size,
        "animations": {
            "IDLE": {"frames": [0, 1], "fps": 3, "loop": True},
            "BLOCK": {"frames": [2], "fps": 1, "loop": True},
            "HIT": {"frames": [3], "fps": 1, "loop": False},
            "MOVE": {"frames": [4, 5, 6, 7], "fps": 10, "loop": True},
            "ATTACK": {"frames": [8, 9, 10, 11], "fps": 12, "loop": False},
            "CAST_SKILL": {"frames": [12, 13], "fps": 4, "loop": False},
        },
    }
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    if args.preview:
        save_preview(sheet, args.frame_size, args.preview, patches)
        print(f"Anh kiem tra: {args.preview}")
    print(f"Xong! Da xuat: {sheet_path} va {meta_path}")


if __name__ == "__main__":
    main()
