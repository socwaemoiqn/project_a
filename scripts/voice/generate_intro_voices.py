"""Tạo giọng đọc của phim mở đầu bằng edge-tts, một file mp3 cho mỗi cảnh trong public/assets/audio/intro/.

    pip install edge-tts
    python scripts/voice/generate_intro_voices.py

Lời đọc, tốc độ và cao độ lấy từ src/data/prologue.json, cùng chỗ với phụ đề, nên sửa lời ở đó rồi chạy lại. Script tự ghi
số giây của từng file vào `voice.seconds`, vì phim chuyển cảnh theo số này.

edge-tts dùng nhờ dịch vụ đọc của trình duyệt Edge, chỉ hợp để thử. Trước khi phát hành game thì tạo lại bằng Azure Speech
(có cùng giọng) hoặc thu giọng thật.
"""
import json
import re
import time
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "src" / "data" / "prologue.json"
OUT_DIR = ROOT / "public" / "assets" / "audio" / "intro"
VOICE = "vi-VN-NamMinhNeural"  # Giọng nam tiếng Việt
BYTES_PER_SECOND = 48_000 / 8  # edge-tts luôn trả về mp3 48 kbit/s
ATTEMPTS = 6  # Dịch vụ thỉnh thoảng ngắt kết nối giữa chừng, gọi lại là được


def speak(text: str, voice: dict, path: Path) -> None:
    """Ghi qua một file tạm, để lần gọi hỏng không để lại file rỗng."""
    draft = path.with_suffix(".tmp")
    for attempt in range(1, ATTEMPTS + 1):
        try:
            edge_tts.Communicate(text, VOICE, rate=voice["rate"], pitch=voice["pitch"]).save_sync(str(draft))
            draft.replace(path)
            return
        except edge_tts.exceptions.EdgeTTSException:
            draft.unlink(missing_ok=True)
            if attempt == ATTEMPTS:
                raise
            time.sleep(attempt * 2)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    source = DATA.read_text(encoding="utf-8")
    for index, (name, scene) in enumerate(json.loads(source)["scenes"].items(), 1):
        path = OUT_DIR / f"intro_{index}.mp3"
        voice = scene["voice"]
        speak(" ".join(scene["vi"]), voice, path)
        seconds = round(path.stat().st_size / BYTES_PER_SECOND, 1)
        # Thay đúng một con số, để file giữ nguyên cách trình bày.
        source = re.sub(rf'("{name}": \{{\s*"voice": \{{[^}}]*"seconds": )[\d.]+', rf"\g<1>{seconds}", source, count=1)
        print(f"{path.name}: {seconds} giây")
    DATA.write_text(source, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
