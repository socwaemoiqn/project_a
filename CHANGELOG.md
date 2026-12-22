# Nhật ký thay đổi

Số version hiện ở panel bên trái của game, đọc từ `package.json`. Mục mới nhất nằm trên cùng.

## 0.5.1 - 2026-12-23

- Chuyển ảnh gốc từ `public/assets/raw_sprites` ra `raw_sprites`, để không bị chép vào bản build.

## 0.5.0 - 2026-12-23

- Thêm panel Camera: chỉnh khoảng cách, góc nhìn xuống, góc mở ống kính, độ cao điểm nhìn, tốc độ bám theo và độ rung khi đang chạy.
- Sương mù dời theo khoảng cách camera.
- Số camera mặc định chuyển từ `SandboxEngine.ts` sang `src/data/cameraConfig.ts`.

## 0.4.0 - 2026-12-23

- Thêm nhân vật Bạch Bào, dùng ảnh `vuong_lam_bach_bao`.
- Phàm Nhân dùng lại ảnh áo nâu `vuong_lam_pham_nhan`.
- Xoá thư mục sprite sheet cũ `characters/pham_nhan`.

## 0.3.0 - 2026-12-23

- `build_spritesheet.py` lưu mỗi ảnh vào thư mục riêng theo tên ảnh gốc, không đè lên ảnh trước. Thêm `--preview` và `--clear`.
- Hiện số version trên HUD.
- Thêm skill `add-sprite-character`.

## 0.2.1 - 2026-12-23

- Nhân vật đổi hướng mặt tức thì bằng UV kèm cú nhún ngắn, không còn bị ép mỏng.
- Thêm vùng chết khi đổi hướng mặt.

## 0.2.0 - 2026-12-23

- Hỗ trợ nhân vật dùng sprite sheet 4x4 bên cạnh búp bê giấy.
- Thêm nhân vật Phàm Nhân.

## 0.1.0 - 2026-12-22

- Sandbox nhân vật và chiến đấu 2.5D: Kiếm Tu, Pháp Tu, hình nộm, giao diện Tiên Hiệp.
