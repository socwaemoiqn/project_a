# Phase 14: Luyện đan, pháp bảo và bộ trang bị

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** luyện đan đã làm (0.211.0 tới 0.214.0), bộ trang bị đã làm ở 9B. **Còn pháp bảo và nguyên liệu riêng từng ải, người dùng giữ lại.** Không còn phải chờ Phase 11. Các ô về công thức còn mở là phần cho pháp bảo.

**Mục tiêu:** có lý do đánh lại map cũ, và có nhiều cách chuẩn bị trước ván hơn.

**Cần có trước:** Phase 11 (shop, nhiệm vụ), Phase 12 (Chương 1 đã chơi trọn). Không phụ thuộc Phase 13 và 15. **Cỡ:** vừa.

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Thêm hai nguồn sức mạnh: pháp bảo và bộ trang bị | Vượt trần sức mạnh, phải đo lại mọi map | Lấy phần nào từ trần sức mạnh |
| Nguyên liệu bắt đánh lại map cũ | Thành cày cuốc nhàm chán | Số lần đánh lại chấp nhận được cho một công thức |
| Đan dược mang vào ván | Thành món bắt buộc trước mỗi boss | Tác dụng nhỏ đến mức nào thì vẫn đáng dùng |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Nguyên liệu
- [ ] Mỗi map rơi nguyên liệu riêng, thêm vào bảng rơi của Phase 9B, dùng cho luyện đan và rèn pháp bảo.

### 2. Luyện đan và rèn pháp bảo
- [ ] Công thức khai báo trong dữ liệu, dùng nguyên liệu rơi riêng ở từng map để có lý do đánh lại map cũ.
- [x] Luyện đan: chọn trước một viên đan mang vào ván. Lý Mộ Uyển nhận việc này từ Chương 4.
- [ ] Rèn pháp bảo từ nguyên liệu của boss.
- [ ] Màn hình công thức ghi rõ còn thiếu gì và lấy ở map nào. Dùng lại màn hình danh sách của Phase 9B.

### 3. Bộ trang bị
- [x] (Làm sớm ở Phase 9B) Bộ trang bị: mặc đủ số món thì có hiệu ứng thêm. Bắt đầu với 2 bộ. Phần tăng chỉ số nằm trong phần trang bị của trần sức mạnh ở Phase 9A.

## Tiêu chí xong

- Thêm một công thức hoặc một bộ mới chỉ bằng dữ liệu, khi hiệu ứng thuộc kiểu đã có.
- Chế tạo đi qua cửa giao dịch của Phase 9A: thiếu nguyên liệu thì không mất gì.
- Đo lại các map với đan dược, pháp bảo và bộ trang bị mạnh nhất.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Pháp bảo nằm ở đâu trên người | Dùng ô ngọc bội sẵn có. Thêm ô thứ tư thì phải chia lại trần sức mạnh |
| Ai luyện đan trước Chương 4 | Tư Đồ Nam, nếu phase này làm trước Chương 4 |

## Backlog của phase

- Pháp bảo có kỹ năng chủ động.

## Ghi chú

- Hợp làm gần Chương 4, khi Lý Mộ Uyển xuất hiện và đã có nhiều map để lấy nguyên liệu.
