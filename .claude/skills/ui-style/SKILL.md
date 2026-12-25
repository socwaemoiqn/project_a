---
name: ui-style
description: Phong cách giao diện chung của cả game (ngọc sẫm, vàng thếp, son sơn mài, nút hình biển hai đầu mây) và cách dùng lại nó cho mọi màn hình. Dùng mỗi khi thêm hoặc sửa bất kỳ phần UI nào - menu, HUD, hộp thoại, bảng, thẻ, nút, thanh máu, túi đồ, shop, hội thoại - để giao diện đồng nhất.
---

# Phong cách giao diện chung

Mẫu chuẩn là màn hình bắt đầu và hộp thoại Ô lưu, Cài đặt (`MenuScreens.tsx`, `Dialog.tsx`). Màn hình mới phải trông như cùng một bộ với chúng. Ngoại lệ: trang dev `#/dev` và panel Debug là công cụ, không cần theo.

## Bộ màu và chất liệu

| Vai trò | Giá trị | Ở đâu |
| --- | --- | --- |
| Chữ chính, chữ phụ | `--text` `#f6efda`, `--muted` `#cfc6a6` | khối `.start-screen, .battle-bar, .stage-bar, .skill-title, .boss-bar, .levelup, .jade-panel` |
| Tên boss, lời cảnh báo boss | `--boss-title` vàng cổ, `--boss-title-shadow` viền sẫm và quầng đỏ máu | khai báo ở `:root` |
| Nhấn, đang chọn, tiêu đề | `--accent` `#f0c763` | như trên |
| Đường kẻ | `--line` `#6d6237` | như trên |
| Viền vàng, viền mờ, nền pill | `--gilt`, `--gilt-soft`, `--pill` | như trên |
| Hạt linh khí, điểm ngọc sáng | `--jade` | như trên |
| Nền bảng | ngọc sẫm `#1a3f3e` xuống `#0f2829`, viền `--gilt` hai lớp, bốn góc mây | class `.jade-panel` kèm component `JadeCorners` (`TitleAssets.tsx`). Đang dùng ở `.dialog`, `.summary`, `.pause-card`, `.dialogue` (khung thoại) |
| Nút thường, đang chọn, chính | `jade.svg`, `jade-lit.svg`, `lacquer.svg` | `src/styles/plaques/` |

## Quy tắc

- [ ] Dùng lại biến màu, biển nút và khung bảng ở trên. Cần dùng ở màn hình khác thì mở rộng selector hoặc đưa biến lên `:root`, không chép giá trị sang chỗ mới.
- [ ] Mỗi màn hình chỉ có một nút chính màu son. Nút xoá trong hộp thoại dùng nền son phẳng (`.danger`).
- [ ] Nút lớn là biển hai đầu mây. Nút nhỏ trong hàng thì phẳng, viền `--line`. Nhãn trạng thái và nút phụ ở chân menu là pill (`--pill`, `--gilt-soft`). Lựa chọn hai phía dùng cụm liền khối như `.lang`.
- [ ] Tinh anh dùng nhãn và viền vàng, boss dùng nền đỏ viền vàng. Lời chú khi trỏ vào hoặc focus dùng lại `.hint`.
- [ ] Hộp thoại mới dùng `Dialog`, đã có sẵn góc mây, nút ✕, Esc và bấm ra ngoài. Các nhóm bên trong cách nhau bằng đường kẻ của `.setting-group`.
- [ ] Chia nội dung trong một bảng thành nhiều trang thì dùng `Tabs` (vạch vàng trượt dưới tab đang mở), không làm kiểu tab thứ hai. Bảng có nhiều món để chọn (túi đồ, shop) theo bố cục của `LoadoutDialog`: lưới thẻ chỉ có hình và tên, mô tả nằm ở một khung chi tiết bên cạnh.
- [ ] Hiệu ứng chỉ dùng `transform` và `opacity`, chạy một lần rồi dừng, và tắt khi `prefers-reduced-motion`. Ngoại lệ là vài chuyển động nền chậm ở menu và bảng Chọn Ải (hạt linh khí, đốm sáng trên đường đi, vòng sáng ở chương đang xem, vệt sáng trên nút chính): không dùng trong trận.
- [ ] Bảng lên cấp và bảng mở rương cố ý không có khung: chúng là nền tối toàn màn hình với các thẻ nổi lên, và luôn giống nhau.
- [ ] Hình vẽ nhỏ dùng chung nằm ở `TitleAssets.tsx`. Dự án không dùng Tailwind.
- [ ] Focus bàn phím phải thấy rõ. Nút hình biển dùng quầng sáng ôm theo dáng, không dùng viền chữ nhật.
- [ ] Màu mang nghĩa trong trận (máu, cảnh báo đòn, loại thẻ) được giữ để dễ đọc, nhưng khung và chữ quanh nó theo bộ màu chung.
- [ ] Kiểu chữ theo skill `ui-fonts`. Không thêm bảng màu, kiểu bo góc hay kiểu nút thứ hai.
- [ ] HUD mép dưới (`BattleBar.tsx`) theo bố cục Grim Dawn: hai cầu viền vàng, ô vuông viền `--gilt`, hồi chiêu quét tròn bằng `--sweep`. Ô mới dùng lại `.battle-slot`.
- [ ] Muốn đổi phong cách thì đổi ở nơi dùng chung cho cả game và cập nhật skill này, không đổi riêng một màn hình.

## Phần chưa theo phong cách này

Panel góc trái lúc mở ra vẫn dùng bộ màu xanh tím cũ ở `:root` (`--panel`, `--line`, `--accent`). Khi làm lại phần nào thì xoá phần đó khỏi đoạn này.

## Kiểm tra

- [ ] Chụp màn hình vừa sửa cạnh màn hình bắt đầu ở 1280x720 và 1920x1080, bằng cả VI và EN. Hai hình phải trông như cùng một game.
