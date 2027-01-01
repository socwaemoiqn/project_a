# Lời nhắc vẽ Vương Lâm bạch phát

Hình tóc bạc đang dùng trong game là bản đổi màu tạm. Có ảnh vẽ thì thay. Gửi kèm ảnh gốc làm tham chiếu để giữ đúng nét, dáng, quần áo và cỡ người: `raw_sprites/vuong_lam_pham_nhan.png` và `public/assets/characters/vuong_lam_pham_nhan/figure.webp`.

Phần chung, dán trước mọi lời nhắc dưới đây:

> Same character as the reference image (young cultivator Wang Lin): identical face, body proportions, patched gray-brown robe, blue-gray collar and trousers, cloth headband, straw sandals, iron sword and small round wooden shield, same line style and shading. Only change: his hair is now long, loose and pure silver white (with cool light-gray shadows), reaching the shoulders. Expression colder and older. Eyebrows and eyes stay dark.

| Ảnh | Lưu thành | Lời nhắc thêm |
| --- | --- | --- |
| Bảng 4x4 | `raw_sprites/vuong_lam_bach_phat.png` | Theo `create-image-4x4.md`, nền trắng |
| Chạy 8 dáng | `raw_sprites/vuong_lam_bach_phat_chay.png` | Theo `create-run-8-frames.md`, nền xanh lá |
| Đứng và chém | `raw_sprites/vuong_lam_bach_phat_dung_chem.png` | Theo `create-idle-slash.md`, nền xanh lá |
| Đỡ, trúng đòn, tung chiêu | `raw_sprites/vuong_lam_bach_phat_do_trung_chieu.png` | Theo `create-guard-hit-cast.md`, nền xanh lá |
| Hình đứng lớn | `raw_sprites/vuong_lam_bach_phat_dung.png` | Full body standing front view, arms slightly open, plain white background, same pose as the reference figure |
| Chân dung thoại | `raw_sprites/vuong_lam_bach_phat_chan_dung.png` | Bust portrait, three-quarter view, plain white background |

Sau khi có ảnh, báo Claude gắn vào (`build_spritesheet.py`, `sprites:actions`, `build-story-art.mjs figure` và `portrait`).
