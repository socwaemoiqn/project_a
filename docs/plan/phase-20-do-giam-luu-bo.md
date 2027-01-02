# Phase 20: Đồ giám có thưởng và lưu bộ mang theo

**Mục tiêu:** thêm lý do hạ nhiều loại quái, và đổi cách chơi mà không phải chỉnh từng món. **Cỡ:** nhỏ.

Người dùng đồng ý đưa vào kế hoạch ngày 2027-01-02. Chi tiết dưới đây là đề xuất của Claude, chưa duyệt.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng theo mục "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Thưởng đồ giám cộng chỉ số | Thêm một lớp sức mạnh phải cân lại | Thưởng chỉ số nhỏ hay chỉ danh hiệu |
| Bộ đã lưu trỏ tới đồ đã bán hoặc đã chuyển | Mặc thiếu đồ mà không biết | Báo món còn thiếu khi đổi bộ |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

- [ ] Đếm số đã hạ từng quái và boss, lưu vào ô lưu.
- [ ] Mốc thưởng khai báo trong `src/data/`, hiện ở Cẩm Nang.
- [ ] Lưu vài bộ chiêu, kỹ năng và trang bị, đổi bằng một nút.
