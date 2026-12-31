---
name: boss-upgrade
description: Chuẩn làm hoặc nâng cấp bộ đòn của boss cho đẹp, hoành tráng và khó - âm khí quanh người, hình đòn dựng bằng Blender, đòn thường có nhiều nhịp, tuyệt kỹ nửa máu và tuyệt kỹ cuối. Dùng mỗi khi thêm boss mới, thêm hoặc làm lại đòn của boss, hay người dùng muốn boss "đẹp hơn, hoành tráng hơn, khó hơn".
---

# Nâng cấp bộ đòn của boss

Người dùng chốt ngày 2026-12-31: boss tạo sau này làm theo đúng mức của Đằng Lệ và Thôn Hồn Thú. Làm kèm skill `add-game-content` (dữ liệu, vòng sáng) và `boss-cutscene` (phim giới thiệu).

## Đề xuất trước

Đòn mới là ý tưởng: nêu đề xuất (hiệu ứng quanh người, từng đòn, cách né) và chờ người dùng đồng ý rồi mới làm.

## Một boss phải có đủ

| Phần | Yêu cầu | Mẫu |
| --- | --- | --- |
| Hình | Bảng dáng vẽ riêng (đi, thở, lấy đà, từng kiểu đòn, gầm, choáng), không mượn hình con khác. Chưa có ảnh thì viết prompt vào `.prompt/` | `sprites:poses`, `DRAWN_SPRITES` |
| Âm khí | `shroud` trong `enemies.json`: khói dưới chân, lửa khí, vật bay quanh người, trời tối. Màu theo hệ của boss, không dùng đỏ | `BossShroud` |
| Đòn thường | Ít nhất 4 đòn khác kiểu (gần, xa, khống chế, phủ rộng). Đòn lớn có hai nhịp trở lên (quét rồi bổ, hút rồi chấn động, vòng hồn nhiều lượt) và để lại thứ gì đó trên sàn | `boneWhip`, `soulMaw`, `soulFlags` |
| Nửa máu | Một tuyệt kỹ buộc đổi chỗ đứng liên tục | `skyDevour`, `worldMaw` |
| Gần cạn máu | Tuyệt kỹ cuối (`once: true`, phase `hpRatio` 0.3): gầm, đổi trời, nhiều giai đoạn, có cách phản công (vật đánh vỡ được mở chỗ an toàn hoặc làm boss choáng) | `soulBanner` |
| Hình đòn | Vật lớn (cờ, miệng, cọc, tay, đầu lâu) dựng bằng Blender, có script trong `scripts/blender/`; không chỉ dùng vòng đỏ và hạt | `stone_art.py`, `soul_banner.py` |

## Luật giữ cho công bằng

- Mọi đòn mất máu có cảnh báo trên sàn và một cách né rõ: chạy ra, lách khe, lướt hoặc giữ đỡ.
- Đỡ một luồng liên tục thì tốn linh lực (`holdAgainst`), đủ linh lực thì trụ được trọn đòn.
- Đòn phủ rộng đặt `isExclusive`. `recharge` là đồng hồ chung của cả con: một đòn đặt `recharge` dài thì đòn sau cũng đặt `recharge` sẽ bị bỏ qua.
- Tăng độ khó bằng tốc độ ra đòn và nhiều nhịp, không tăng sát thương nếu người dùng không yêu cầu.

## Mốc số đã dùng (Chương 2)

Máu thật khoảng 30.000 ở bậc Thường lúc boss ra trận, `windup` và `cooldown` ngắn hơn khoảng 25% so với bản đầu. Đây là số người dùng chọn theo đề xuất, chưa đo lại: muốn đo thì xin phép rồi dùng skill `balance-game`.

`maxHp` trong `enemies.json` không phải máu lúc đánh: `DifficultySystem` nhân nó theo thời gian của ải (Chương 2 khoảng 30 tới 40 lần), còn Phòng thử chỉ nhân hệ số lúc mở màn nên hiện thấp hơn nhiều. Muốn đặt máu thật thì đọc `maxHp` của boss ngay trong ải rồi tính ngược.

## Kiểm tra

- Mỗi boss một bài `npm run playtest` đi qua từng đòn, và một hoặc nhiều tình huống `#thu/<mã>` (mỗi mốc máu một tình huống).
- Mở trình duyệt trên máy người dùng chạy demo, chụp màn hình xem lại.
