# Nhật ký thay đổi

Số version hiện ở panel bên trái của game, đọc từ `package.json`. Mục mới nhất nằm trên cùng.

## 0.8.0 - 2026-12-23

- Lướt né (Khinh Công) bằng Shift, phím I hoặc nút trên màn hình: lướt xuyên qua bầy quái và bất tử trong thoáng chốc.
- Yêu Lang lấy đà rồi lao thẳng tới, Thạch Ma nhảy lên dậm đất. Cả hai đều có cảnh báo đỏ trên sàn và ngắt được chiêu đang niệm.
- Chém trúng Yêu Lang đang lấy đà thì ngắt được đòn lao. Thạch Ma chỉ bị ngắt khi đòn của bầy bị đỡ trúng.
- Hiện chữ báo đợt mới giữa màn hình, mũi tên chỉ hướng quái ngoài khung hình và viền đỏ khi máu từ 30% trở xuống.

## 0.7.0 - 2026-12-23

- Chiêu có hồi chiêu 4 đến 5 giây tuỳ nhân vật, hiện vòng đếm trên nút. Chiêu bị ngắt khi đang niệm thì không phải hồi.
- Đỡ đòn tốn linh lực. Cạn linh lực thì trận hộ thân vỡ, phải chờ hồi mới đỡ tiếp được. HUD có thanh linh lực.
- Đỡ hoàn hảo: dựng trận đúng lúc đòn tới thì không mất máu, không tốn linh lực, hất văng và làm choáng quái mạnh hơn.
- Nhân vật có vòng sáng dưới chân, và hiện bóng xuyên qua quái khi bị che.

## 0.6.1 - 2026-12-23

- Sửa lỗi quái chạm vào người vẫn ngắt được chiêu trong khoảnh khắc ngay trước lúc chiêu nổ.

## 0.6.0 - 2026-12-23

- Thêm bầy Yêu Ma: Âm Hồn, Yêu Lang và Thạch Ma, tràn vào sân theo từng đợt từ ngoài tầm nhìn. Tối đa 220 con cùng lúc.
- Đòn chém, chiêu và đỡ đòn tác động lên cả bầy. Đỡ trúng thì hất văng và làm choáng quái đứng quanh.
- Quái chạm vào người gây sát thương, nhưng không ngắt được chiêu đang niệm.
- Hình nộm được cất đi, bật lại trong panel Kiểm tra animation. Thêm công tắc bầy quái và nút thả thêm 150 con để thử tải.
- HUD hiện đợt quái, số quái và số đã diệt.
- Thêm nền đất ngoài sân.
- Sửa lỗi bấm vào ô bật tắt rồi nhấn Space thì ô đó đổi lại thay vì tung chiêu.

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
