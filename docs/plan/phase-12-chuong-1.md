# Phase 12: Chương 1 hoàn chỉnh, Phàm nhân cầu đạo

> **Tình trạng ngày 2027-01-02 (bản 0.241.0):** đủ 8 ải, boss, phim và đoạn nối sang Chương 2. Còn hướng dẫn người mới và chơi thử trọn chương. NPC thứ ba và chuỗi nhiệm vụ đã bỏ.

**Mục tiêu:** một chương chơi trọn từ đầu đến cuối, làm mẫu cho các chương sau.

**Cần có trước:** Phase 6 (thiên lôi, boss nhiều giai đoạn), Phase 8 đến 11. Phát triển tiếp từ bản nhỏ ở Phase 8B. **Cỡ:** lớn, chủ yếu là nội dung.

**Phạm vi:** 1 thôn, 3 NPC. Ngày 2026-12-26 người dùng muốn mỗi chương có rất nhiều trận đấu, nên không còn giới hạn 2 map và 1 boss. Danh sách 8 ải đã duyệt, ở [kich-ban-chuong-1.md](kich-ban-chuong-1.md).

## Thảo luận trước khi sửa code

> **Dừng ở đây trước khi sửa code.** Bàn với người dùng từng rủi ro dưới đây cùng mục "Cần chốt", và chỉ bắt đầu khi người dùng đồng ý. Cách làm nằm ở "Thảo luận rủi ro trước khi sửa code" trong [README.md](README.md).

| Rủi ro hoặc phần phức tạp | Ảnh hưởng nếu làm sai | Cần bàn |
| --- | --- | --- |
| Chủ yếu là nội dung: kịch bản, hình, quái, boss | Phạm vi phình ra, khó ước lượng | Nhiều ải dùng chung một sân, làm và phát hành từng ải |
| Kịch bản và tên game chưa chốt | Làm hình xong phải làm lại | Duyệt kịch bản và tên trước khi làm hình |

- [ ] Đã thảo luận với người dùng, và ghi lại quyết định vào file này.

## Checklist theo thứ tự

### 1. Kịch bản
- [x] Người dùng soát phần Chương 1 trong [cot-truyen.md](cot-truyen.md).
- [x] Viết kịch bản: mở đầu, các mốc, thoại NPC, thoại boss, kết chương.
- [x] Người dùng duyệt kịch bản trước khi làm hình.

### 2. Thôn và NPC
- [x] Hoàn thiện thôn nhà của Vương Lâm từ thôn mẫu ở Phase 10.
- ~~Ba NPC. Gợi ý: Tư Đồ Nam (công pháp), thương nhân, người giao nhiệm vụ. Thương nhân nhận thêm việc rèn ở Phase 13.~~ (bỏ ngày 2027-01-02)

### 3. Các ải
- [x] Làm theo danh sách ở [kich-ban-chuong-1.md](kich-ban-chuong-1.md), từng ải một. Ải đầu dạy cách chơi.
- [x] Trận ngắn: hạ tinh anh cuối là thắng, không cần boss.
- [x] Mỗi sân có ít nhất một loại quái riêng.

### 4. Boss chương
- [x] Boss cuối chương là Thanh Mộc Giao Long, đã duyệt ngày 2026-12-26. Boss đã có đủ đòn, còn thiếu lời thoại và ải riêng.

### 5. Hướng dẫn người mới
- [ ] Dạy di chuyển, chém, đỡ, lướt và chiêu ngay trong map 1, từng thứ một. Bỏ qua được.

### 6. Chuỗi nhiệm vụ chính
- ~~Khoảng 5 đến 7 nhiệm vụ nối các mốc truyện.~~ (bỏ ngày 2027-01-02)
- [x] Kết chương: bật Thiên Nghịch Châu theo cốt truyện, mở lối sang Chương 2. Không bắt buộc đã đột phá Trúc Cơ.

### 7. Kiểm tra trọn chương
- [ ] Chơi từ bản lưu trống đến hết chương mà không dùng Debug.
- [ ] Nhờ một người chưa từng chơi thử, ghi lại chỗ bị vướng.
- [ ] Thử trên điện thoại thật.

## Tiêu chí xong

- Chơi trọn chương không gặp lỗi chặn tiến độ.
- Thắng được boss chương mà không phải đánh lại map cũ chỉ để lấy tiền, dù chưa tới tầng cuối của Ngưng Khí.
- Người mới hiểu phải làm gì tiếp theo mà không cần hỏi.
- Người dùng đồng ý với không khí và cốt truyện.

## Cần chốt

| Câu hỏi | Gợi ý |
| --- | --- |
| Boss chương là ai | Thanh Mộc Giao Long. Đồng môn chèn ép là boss giữa chương |
| Cửu U Yêu Vương ở đâu | Boss của Hậu sơn, và là kẻ làm rồng thức dậy |
| Tên game | Đã chốt: Nghịch Trần Giới |

## Backlog của phase

- Map phụ: sơn môn Hằng Nhạc phái.
- Kết truyện khác nhau theo lựa chọn.

## Ghi chú

- Ghi lại công sức làm từng loại nội dung (map, quái, boss, NPC), để ước lượng Chương 2 đến 5.
