---
name: dev-docs-sync
description: Giữ trang dev `#/dev` (tra "muốn chỉnh gì thì sửa ở đâu" và mô tả từng file) khớp với code, bằng cách cập nhật src/dev/file-guides.ts và src/dev/tuning-index.ts. Dùng mỗi khi thêm, đổi tên hoặc xoá file trong src/ hay scripts/, hoặc khi thêm, đổi tên, xoá hay đổi ý nghĩa một hằng số tinh chỉnh (cân bằng, timing, camera, hiệu ứng, âm thanh, phím).
---

# Đồng bộ trang dev

Trang `#/dev` cho người chỉnh game biết muốn đổi một thứ thì sửa file nào, dòng nào. Số dòng, giá trị và cột "Ý nghĩa" (JSDoc) tự đọc từ code. Mô tả file và chỉ mục thì **viết tay**, nên phải sửa cùng lúc với code.

Chạy `npm run dev` rồi mở `http://localhost:5173/#/dev`. Bản build cũng mang theo trang này (nạp riêng khi mở), nên nó xem được trên host và ai có link đều đọc được. Đừng để khoá hay mật khẩu trong `src/`, `scripts/`, `docs/` hay `CHANGELOG.md`.

## Khi nào phải cập nhật

| Thay đổi | Việc phải làm |
| --- | --- |
| Thêm file trong `src/` hoặc `scripts/` | Thêm mục vào `GUIDES` (`src/dev/file-guides.ts`): `summary`, `related`, và `tweaks` nếu file có thứ để chỉnh. File trong `src/data/` bắt buộc có `tweaks`. |
| Đổi tên, di chuyển, xoá file | Sửa key trong `GUIDES`, các `related` trỏ tới nó và hằng số đường dẫn ở đầu `tuning-index.ts`. |
| Thêm hằng số người chỉnh game sẽ đụng tới | Thêm mục vào `TUNING` (`src/dev/tuning-index.ts`), kèm JSDoc ngay trên hằng số. |
| Đổi tên hoặc xoá hằng số | Sửa `symbols` trong `TUNING` và `tweaks` trong `GUIDES`. |
| Đổi đơn vị, công thức hoặc hành vi | Đọc lại `summary`, `tweaks`, `goal`, `note` và JSDoc liên quan. |
| Thêm preset nhân vật | Thêm preset vào `perPreset` trong `tuning-index.ts`. |

Không cần cập nhật khi chỉ đổi giá trị của một con số, hoặc sửa thân hàm mà không đổi ý nghĩa.

## Cách viết

- `goal` viết theo cách người chỉnh game nghĩ: "Bất tử bao lâu sau khi trúng đòn", không phải "iFrames".
- `symbols` chấp nhận bốn dạng: `HIT_STOP_SCALE`, `TRAINING_DUMMY.slash.damage`, `AudioSFX.play` (thành viên của class hoặc interface), `--accent` (biến CSS).
- `note` ghi đơn vị, ràng buộc với số khác, hoặc nơi phải sửa kèm. Không chép giá trị hiện tại vào lời văn vì nó sẽ lỗi thời.
- `tweaks` nêu tên hằng số hoặc hàm cụ thể.
- Chỉ viết điều đã đọc thấy trong code.
- Chữ của trang dev viết thẳng tiếng Việt, không qua `locale.ts`. Không đặt dữ liệu hay luật chơi vào `src/dev/`, và không để code game import `src/dev/` (trừ chỗ nạp riêng trong `main.tsx`).

## Kiểm tra

1. `npm run check:docs` đạt. Lệnh này báo lỗi khi: file thiếu mô tả, mô tả trỏ tới file đã xoá, `related` hỏng, `symbols` không tìm thấy, hoặc `export const` trong `src/data/` chưa có trong `TUNING`. Trang dev cũng hiện các lỗi này ở đầu trang.
2. `npx tsc --noEmit` và `npm run build` đạt.
3. Khi đổi giao diện trang dev, mở trang và bấm thử tìm kiếm, một hằng số và một file.

Lệnh kiểm tra **không** phát hiện được mô tả lỗi thời, hằng số mới nằm ngoài `src/data/`, hay trường mới thêm vào một object đã có trong `TUNING`. Những chỗ đó phải tự rà.
