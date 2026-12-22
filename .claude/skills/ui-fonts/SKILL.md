---
name: ui-fonts
description: Quy tắc font và kiểu chữ của game - chữ trên UI, số liệu thay đổi liên tục, số sát thương vẽ trên canvas, và cách thêm font tự host có đủ dấu tiếng Việt. Dùng khi thêm hoặc đổi font, đặt kiểu chữ cho HUD, hoặc sửa chữ vẽ bằng canvas trong engine.
---

# Font và kiểu chữ

## Hiện trạng

Game chỉ dùng font hệ thống, không tải file font nào. Font được khai báo ở đúng hai nơi:

| Nơi | Dùng cho |
| --- | --- |
| `font-family` ở đầu `src/styles/global.css` | Toàn bộ UI React; nút kế thừa bằng `font: inherit` |
| `ctx.font` trong `paintDigits()` của `src/engine/sandbox/DamageNumbers.ts` | Số sát thương bay |

Canvas không đọc CSS, nên đổi font ở một nơi thì phải xem lại nơi kia.

## Quy tắc

- [ ] Không viết `fontFamily` hay `font-family` trong component. Đặt kiểu chữ bằng class trong `global.css`.
- [ ] Số thay đổi khi đang chơi (HP, tiến trình, combo, FPS) dùng `font-variant-numeric: tabular-nums`, để chữ không nhảy ngang.
- [ ] Chữ trên canvas chỉ vẽ một lần vào atlas. Không gọi `fillText` theo từng frame. Số bay dùng lại pool trong `DamageNumbers`.
- [ ] Atlas hiện chỉ có chữ số 0-9 và tối đa 4 chữ số. Muốn hiện `K`, `+` hay `CRIT` thì phải mở rộng atlas và số ô (`10.0` trong vertex shader, `MAX_DIGITS`).
- [ ] Chữ hiển thị luôn nằm trong `src/data/locale.ts`.

## Thêm font mới

Hỏi người dùng trước, vì việc này thêm dependency và dung lượng tải.

- [ ] Tự host qua npm (ví dụ `@fontsource/<tên>`), không dùng CDN. Game cần chạy được offline.
- [ ] Kiểm tra font có đủ dấu tiếng Việt bằng chuỗi `ắ ệ ữ ổ ỵ Đ`. Nhiều font trang trí và pixel font thiếu các dấu này.
- [ ] Chỉ nạp subset `latin` và `vietnamese`, định dạng woff2, `font-display: swap`, và đúng những độ đậm được dùng. Giữ tổng dung lượng font khoảng 150 KB trở xuống.
- [ ] Giữ `system-ui, sans-serif` làm font dự phòng.
- [ ] Nếu số sát thương dùng font mới: `await document.fonts.load(...)` rồi mới vẽ atlas và đặt `needsUpdate`. Kiểm tra engine đã bị dispose chưa sau khi `await`, vì StrictMode huỷ instance đầu tiên.

## Kiểm tra

- [ ] `npx tsc --noEmit` và `npm run build` đạt.
- [ ] Trong dev server, xem HUD ở cả VI và EN, ở khổ điện thoại, và đánh hình nộm để xem số sát thương.
- [ ] Tab Network không có yêu cầu font nào ra ngoài.
