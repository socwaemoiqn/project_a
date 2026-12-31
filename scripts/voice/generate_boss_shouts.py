"""Tạo giọng hô tên đòn của boss bằng edge-tts, một file mp3 cho mỗi câu trong public/assets/audio/<mã boss>/.

    uv run --with edge-tts python scripts/voice/generate_boss_shouts.py

Liên quan: câu `shout` trong `lines` của boss ở src/data/locale.ts (chữ hiện lúc hô) và trường `voice` của đòn sevenStar trong src/data/enemies.json (đường file tiếng).
Cũng như giọng phim, edge-tts chỉ hợp để thử; trước khi phát hành thì tạo lại bằng Azure Speech hoặc thu giọng thật.
"""
from pathlib import Path

import time

import edge_tts

AUDIO = Path(__file__).resolve().parents[2] / "public" / "assets" / "audio"
VOICE = "vi-VN-NamMinhNeural"  # Giọng nam, cùng giọng với phim

# file, lời, tốc độ, cao độ
SHOUTS = [
    ("trieu_khoi/that_tinh", "Thất Tinh Kiếm Trận!", "+0%", "-12Hz"),
    # Tiếng hô của người chơi lúc tung sét "Tử" trong Cực Cảnh (src/data/extreme.ts).
    ("cuc_canh/tu", "Tử!", "-35%", "-28Hz"),
]

for name, text, rate, pitch in SHOUTS:
    path = AUDIO / f"{name}.mp3"
    path.parent.mkdir(parents=True, exist_ok=True)
    draft = path.with_suffix(".tmp")
    for attempt in range(1, 7):  # Dịch vụ thỉnh thoảng ngắt kết nối, gọi lại là được
        try:
            edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch, volume="+20%").save_sync(str(draft))
            draft.replace(path)
            break
        except edge_tts.exceptions.EdgeTTSException:
            draft.unlink(missing_ok=True)
            if attempt == 6:
                raise
            time.sleep(attempt * 3)
    print(f"{path.name}: {path.stat().st_size / 6000:.1f} giây")
