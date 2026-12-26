"""Tạo giọng đọc cho các đoạn phim bằng edge-tts, một file mp3 cho mỗi cảnh trong public/assets/audio/.

    pip install edge-tts
    python scripts/voice/generate_film_voices.py co_dam

Tham số là mã phim trong src/data/films.json, ghi được nhiều mã; bỏ trống thì tạo lại mọi phim. Lời đọc, tốc độ và cao độ lấy từ
chính file đó, cùng chỗ với phụ đề, nên sửa lời ở đó rồi chạy lại. Script tự ghi số giây của từng file vào `voice.seconds`, vì phim
chuyển cảnh theo số này.

edge-tts dùng nhờ dịch vụ đọc của trình duyệt Edge, chỉ hợp để thử. Trước khi phát hành game thì tạo lại bằng Azure Speech
(có cùng giọng) hoặc thu giọng thật.
"""
import json
import re
import sys
import time
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "src" / "data" / "films.json"
AUDIO = ROOT / "public" / "assets" / "audio"
VOICE = "vi-VN-NamMinhNeural"  # Giọng nam tiếng Việt
BYTES_PER_SECOND = 48_000 / 8  # edge-tts luôn trả về mp3 48 kbit/s
ATTEMPTS = 6  # Dịch vụ thỉnh thoảng ngắt kết nối giữa chừng, gọi lại là được


def speak(text: str, voice: dict, path: Path) -> None:
    """Ghi qua một file tạm, để lần gọi hỏng không để lại file rỗng."""
    path.parent.mkdir(parents=True, exist_ok=True)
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
    source = DATA.read_text(encoding="utf-8")
    films = json.loads(source)["films"]
    wanted = sys.argv[1:] or list(films)
    unknown = [name for name in wanted if name not in films]
    if unknown:
        sys.exit(f"Unknown film: {', '.join(unknown)}. Choose from {', '.join(films)}.")
    for scene in (scene for name in wanted for scene in films[name]["scenes"]):
        path = AUDIO / f"{scene['sound']}.mp3"
        speak(" ".join(scene["vi"]), scene["voice"], path)
        seconds = round(path.stat().st_size / BYTES_PER_SECOND, 1)
        # Thay đúng một con số, để file giữ nguyên cách trình bày.
        pattern = rf'("sound": "{re.escape(scene["sound"])}",\s*"voice": \{{[^}}]*"seconds": )[\d.]+'
        source, count = re.subn(pattern, rf"\g<1>{seconds}", source, count=1)
        if count != 1:
            sys.exit(f"Could not write the length of {path.name} into films.json")
        print(f"{path.name}: {seconds} giây")
    DATA.write_text(source, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
